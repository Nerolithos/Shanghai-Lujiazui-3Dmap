import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import {stations,stationWalkable} from '../src/metro-route.js'
import {entryPlan,entryCoords,entryCut,entryVector,inward,enterAt,entryEnd,entryProfile,entryProjection,entrySample,worldHeight,grade} from '../src/metro-access-layout.js'
import {subtractPrism,carveMetroGround} from '../src/metro-carve.js'
import {mapFoundation,bankFinish} from '../src/bank-ground.js'

test('thirteen geo-referenced entrance frames are rigid in all six directions',()=>{
  assert.equal(stations.length,13)
  for(const a of stations){
    for(const x of [-2.49,0,2.49])for(const s of [-8,0,.4,2,4.15,14.05,61]){
      const [E,N]=entryPlan(a,x,s)
      const [u,v]=entryCoords(a,E,N)
      assert.ok(Math.abs(x-u)<1e-10&&Math.abs(s-v)<1e-10)
      const Y=entryProjection(a)
      const q=new THREE.Vector3(x,16,-s).applyAxisAngle(new THREE.Vector3(0,1,0),Y.angle).add(new THREE.Vector3(...Y.position))
      assert.ok(Math.hypot(E-q.x,N+q.z)<1e-10)
    }
    const w=inward(a)*Math.PI/180
    const [dx,ds]=entryVector(a,Math.sin(w),Math.cos(w))
    assert.ok(Math.abs(dx)<1e-12&&Math.abs(ds-1)<1e-12)
  }
})

test('continuous street grade, first stairs and second flight align and never pop',()=>{
  for(const a of stations){
    const p=entryProfile(a),ys=[]
    for(let i=0;i<280;i++){
      const s=-p.front+(entryEnd+p.front)*i/279
      assert.equal(entrySample(a,0,s).h,worldHeight(a,s))
      ys.push(enterAt(a,0,s)[1])
    }
    assert.ok(Math.abs(ys[0]-1.83)<1e-10)
    assert.ok(Math.abs(ys.at(-1)+3.17)<1e-10)
    assert.ok(Math.max(...ys.slice(1).map((y,i)=>Math.abs(y-ys[i])))<.04)
    assert.equal(entrySample(a,1.69,7.8),false)
    assert.equal(entrySample(a,3.28,7.8),false)
    assert.equal(stationWalkable(0,entryEnd+.001),true)
  }
})

function area(poly){
  let n=0
  for(let i=0;i<poly.length;i++){
    const [x,y]=poly[i],[a,b]=poly[(i+1)%poly.length]
    n+=x*b-y*a
  }
  return Math.abs(n)*.5
}
test('metro excavation subtracts a convex region and keeps disconnected pieces without cracks',()=>{
  const square=[[-4,-7],[4,-7],[4,7],[-4,7]]
  const planes=[p=>2+p[0],p=>2-p[0],p=>3+p[1],p=>3-p[1]]
  const {cut,outside}=subtractPrism(square,planes)
  assert.equal(cut,true);assert.equal(outside.length,4)
  assert.equal(outside.reduce((sum,x)=>sum+area(x),0),112-24)
  assert.ok(outside.every(h=>h.some(v=>planes.some(f=>f(v)<0))))
  const elsewhere=[[7,7],[8,7],[8,8],[7,8]]
  assert.deepEqual(subtractPrism(elsewhere,planes),{cut:false,outside:[elsewhere]})
})

test('a real cut ray misses only the stair opening; upper structures and original buffers survive',()=>{
  const a=stations[0],[x,y]=entryPlan(a,0,6),m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide})
  const scene=new THREE.Scene(),make=(name,h)=>{
    const g=new THREE.PlaneGeometry(140,100);g.rotateX(-Math.PI/2)
    const o=new THREE.Mesh(g,m);o.name=name;o.position.set(x,h,-y);scene.add(o);return o
  }
  const surface=make('- / infrastructure',grade),roof=make('- / infrastructure',2.7)
  const g=surface.geometry,high=roof.geometry
  const cut=carveMetroGround(scene,[a])
  assert.deepEqual(cut.stats,{meshes:1,clipped:2})
  assert.notEqual(surface.geometry,g);assert.equal(roof.geometry,high)
  assert.ok(surface.geometry.getAttribute('uv').count>g.getAttribute('uv').count)
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0))
  function cast(x,s){
    const [u,v]=entryPlan(a,x,s)
    ray.ray.origin.set(u,1,-v)
    return ray.intersectObject(surface).length
  }
  assert.equal(cast(0,5),0)
  assert.equal(cast(-entryCut.half-.2,5)>0,true)
  assert.equal(cast(0,entryCut.start-.2)>0,true)
  assert.equal(cast(0,entryCut.end+.2)>0,true)
  cut.dispose()
  assert.equal(surface.geometry,g)
  assert.equal(cast(0,5)>0,true)
})

test('the shared seabed stays open at the second stair of every western portal',()=>{
  for(const a of stations.filter(v=>v.theme==='waves'||v.i>=5)){
    const [x,y]=entryPlan(a,0,16)
    const scene=new THREE.Scene(),base=mapFoundation([x-48,y-37,x+55,y+67],bankFinish())
    scene.add(base)
    const seabed=base.getObjectByName('- / infrastructure')
    const cast=(u,s)=>{
      const [X,Y]=entryPlan(a,u,s)
      const ray=new THREE.Raycaster(new THREE.Vector3(X,-4.6,-Y),new THREE.Vector3(0,-1,0))
      return ray.intersectObject(seabed).length
    }
    scene.updateMatrixWorld(true)
    assert.ok(cast(0,16)>0)
    const carve=carveMetroGround(scene,[a])
    assert.ok(carve.stats.meshes>0)
    assert.equal(cast(0,16),0)
    assert.ok(cast(4.2,16)>0&&cast(0,26)>0)
    carve.dispose()
    assert.ok(cast(0,16)>0)
  }
})
