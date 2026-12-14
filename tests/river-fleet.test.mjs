import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {riverCourse,createRiverFleet} from '../src/river-fleet.js'
import {contains} from '../src/geography.js'

const read=path=>readFileSync(new URL(path,import.meta.url))
const map=JSON.parse(read('../assets/provenance.json'))
map.water=JSON.parse(read('../bund/data/two-banks.json')).rivers.map(r=>({...r,class:'river'}))
const onWater=(x,y)=>map.water.some(w=>contains(w.outline,x,y)&&!w.holes.some(h=>contains(h,x,y)))

test('full Huangpu circuit stays afloat, including turning hull corners and wake edges',t=>{
  const course=riverCourse(map)
  assert.ok(course.clearance>43)
  assert.ok(!riverCourse({...map,water:[]}))
  const pier={outline:[[-115,-930],[-115,-921],[-112,-921],[-112,-930]]}
  assert.ok(!riverCourse({...map,docks:[...map.docks,pier]}))
  let tightest=Infinity,prev=course.pose(-1)
  for(let i=0;i<course.length;i+=1) {
    const {x,y,dx,dy}=course.pose(i)
    assert.ok(Math.hypot(x-prev.x,y-prev.y)<1.02)
    assert.ok(dx*prev.dx+dy*prev.dy>.993)
    prev={x,y,dx,dy}
    for(const a of [-39,39])for(const b of [-20,20])assert.ok(onWater(x+dx*a-dy*b,y+dy*a+dx*b))
    for(let j=1;j<=4;j++) {
      const other=course.pose(i+j*course.length/9)
      tightest=Math.min(tightest,Math.hypot(x-other.x,y-other.y))
    }
  }
  assert.ok(tightest>86)
  t.diagnostic(JSON.stringify({length:course.length,minToBank:course.clearance,minCentreSpacing:tightest}))
})

test('real barge and riverbus meshes travel bow first, with moving wakes and no static duplicates',async()=>{
  const b=read('../assets/Lujiazui.glb')
  const n=b.readUInt32LE(12),json=JSON.parse(b.toString('utf8',20,20+n))
  json.scenes=[{nodes:json.nodes.flatMap((node,i)=>/Riverbus|Cargo Barge|River currents/.test(node.name)?[i]:[])}]
  json.scene=0
  const data=Buffer.from(JSON.stringify(json))
  const subset=Buffer.concat([b.subarray(0,20),data,Buffer.alloc((4-data.length%4)%4,32),b.subarray(20+n)])
  subset.writeUInt32LE(subset.length,8);subset.writeUInt32LE(subset.length-b.length+n,12)
  const {scene:model}=await new GLTFLoader().parseAsync(subset.buffer.slice(subset.byteOffset,subset.byteOffset+subset.byteLength),'')
  model.updateMatrixWorld(true)
  const scene=new T.Scene(),fleet=createRiverFleet(scene,model,map)
  assert.equal(fleet.stats.count,9)
  assert.equal(fleet.stats.staticWakesReplaced,1)
  assert.equal(model.children.filter(o=>o.userData.trafficSource).length,10)
  assert.deepEqual(fleet.group.children.map(o=>o.count),[3,6,1])
  const m=new T.Matrix4()
  const previous=fleet.group.children.slice(0,2).map(o=>o.instanceMatrix.array.slice())
  fleet.update(.1,1)
  for(const [index,mesh] of fleet.group.children.slice(0,2).entries()){
    assert.ok(mesh.geometry.attributes.lamp.array.some(x=>x>1))
    mesh.geometry.computeBoundingBox()
    assert.ok(Math.abs(mesh.geometry.boundingBox.max.x-(index===0?39:17))<.1)
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,m)
      const x=m.elements[12]-previous[index][j*16+12],z=m.elements[14]-previous[index][j*16+14]
      assert.ok(x*m.elements[0]+z*m.elements[2]>.55)
      assert.ok(Math.abs(m.elements[13]-map.water_z)<.045)
    }
  }
  const wakes=fleet.group.children[2].geometry.attributes.position
  const before=wakes.array.slice()
  fleet.setEnabled(false);fleet.update(.1,1)
  assert.ok(!fleet.group.visible)
  assert.deepEqual(before,wakes.array)
  fleet.setEnabled(true);fleet.update(.1,0)
  assert.notDeepEqual(before,wakes.array)
  for(let i=0;i<wakes.count;i++)assert.ok(onWater(wakes.getX(i),-wakes.getZ(i)))
})
