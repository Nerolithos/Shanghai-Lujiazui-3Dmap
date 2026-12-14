import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3, Vector3} from 'three'
import {createMemorial, memorialIds} from '../bund/memorial.js'
import {createGround} from '../src/geography.js'
import join from '../bund/data/two-banks.json' with {type:'json'}

test('the monument preserves the three OSM footprints and corrects the 24 m massing',()=>{
  const {record,group}=createMemorial()
  assert.equal(record.height_m,60)
  assert.equal(record.year,1994)
  assert.deepEqual([record,...record.other_outlines].map(v=>v.outline),
    memorialIds.map(id=>join.buildings[id].outline))
  const [shafts,island]=group.children
  const bounds=new Box3().setFromObject(island).getSize(new Vector3())
  assert.ok(Math.abs(bounds.x-56)<.01 && Math.abs(bounds.z-56)<.01)
  const p=shafts.geometry.attributes.position
  // Detect three distinct cap centres, and test them against the plan axes.
  const tops=[]
  for(let i=0;i<p.count;i++)if(p.getY(i)===60)tops.push([group.position.x+p.getX(i),-group.position.z-p.getZ(i)])
  for(const id of memorialIds){
    const [a,b,,d,e]=join.buildings[id].outline
    const center=a.map((v,i)=>(v+b[i])*.5*.87+(d[i]+e[i])*.5*.13)
    assert.ok(tops.some(([x,z])=>Math.hypot(x-center[0],z-center[1])<1.49))
  }
})

test('terrace blocks pedestrians except through the southwest gate',()=>{
  const {record,group}=createMemorial()
  const g=createGround({bounds:join.bounds,buildings:[record],water:[]})
  const at=(r,t)=>[group.position.x+r*Math.cos(t),-group.position.z-r*Math.sin(t)]
  const gate=Math.atan2(6.45,-16.7)
  for(const radius of [19,21,24,27,29])assert.ok(g.walkable(...at(radius,gate)))
  for(const direction of [0,1,2,3,4,5])assert.ok(g.blocked(...at(24,direction)))
  assert.equal(g.blocked(...at(24,0),6),false)
  assert.equal(g.blocked(...at(24,0),1,record.id),false)
})

test('two indexed granite batches, finite normals and night lighting; no degenerate triangles',()=>{
  const {group}=createMemorial({night:{value:.8}})
  assert.equal(group.children.length,2)
  let total=0
  for(const mesh of group.children){
    const {attributes:{position:p,normal:n,flood,uv},index}=mesh.geometry
    assert.equal(flood.count,p.count)
    assert.equal(uv.count,p.count)
    assert.ok(flood.array.some(v=>v>1))
    const a=new Vector3(),b=new Vector3(),c=new Vector3()
    for(let i=0;i<n.count;i++)assert.ok(a.fromBufferAttribute(n,i).length()>.999)
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(p,index.getX(i))
      b.fromBufferAttribute(p,index.getX(i+1))
      c.fromBufferAttribute(p,index.getX(i+2))
      assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-13)
    }
    total+=index.count/3
  }
  assert.ok(total<23000)
})
