import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {registerStreetEntries,applyStreetEntries,createStreetLayer,streetInkAtlas} from '../src/nanjing70-layer.js'
import {GLASS} from '../src/city25/fabric.js'

const outline=(x,y)=>[[x-12,y-8],[x+12,y-8],[x+12,y+8],[x-12,y+8],[x-12,y-8]]
const record=(id,x,y)=>({id,name:'原公示名 '+id,xy:[x,y],outline:outline(x,y),height_m:21,material:'stone'})
const fixture=(id,extraIds=[])=>({id,name:'独立模型 '+id,extraIds,height:34,refs:['https://example.com/refs'],aliases:['地标 '+id],build(a){
  a.box(0,0,23,15,0,34,0xf0af99)
  a.detail(()=>a.box(0,7.7,12,.5,2.5,5.5,0x54546e,GLASS))
  a.sign('Store '+id,0,7.7,5,3.1,4)
}})

test('one unit per authored parcel, with associated outlines retained and no competing model IDs',()=>{
  assert.throws(()=>registerStreetEntries([fixture('x'),fixture('y',['x'])]),/Duplicate/)
  assert.throws(()=>registerStreetEntries([fixture('x')],new Set(['x'])),/Duplicate/)
  assert.throws(()=>registerStreetEntries(Array.from({length:71},(_,i)=>fixture('x'+i))),/70/)
  const old=[record('x',0,0),record('annex',25,0),record('unrelated',38,0)]
  const registry=registerStreetEntries([{...fixture('x',['annex']),excludeAliases:['原公示名 x']}])
  assert.throws(()=>applyStreetEntries(old.slice(1),registry),/Missing independently modeled/)
  assert.throws(()=>applyStreetEntries(old.slice(0,1),registry),/Missing associated parcel/)
  const changed=applyStreetEntries(old,registry)
  assert.deepEqual(changed[0].outline,old[0].outline)
  assert.equal(changed[0].height_m,34)
  assert.deepEqual(changed[0].aliases,['地标 x'])
  assert.equal(changed[1].partOf,'x')
  assert.equal(changed[1].height_m,21)
  assert.equal(changed[2],old[2])
})

test('full geometry loads in the camera view at any distance and is retained after departure',()=>{
  const entries=Array.from({length:70},(_,i)=>fixture('b'+i))
  const registry=registerStreetEntries(entries)
  const r=entries.map((e,i)=>record(e.id,(i%14)*52,Math.floor(i/14)*45))
  const model=createStreetLayer({buildings:applyStreetEntries(r,registry)},registry)
  const camera=new T.PerspectiveCamera(65,1,.25,10000)
  camera.position.set(0,1500,0)
  camera.lookAt(0,1500,1)
  model.update(camera,0,12)
  assert.equal(model.stats.count,70);assert.equal(model.stats.resident,0)
  assert.ok(model.stats.farDraws<22)
  assert.ok(model.stats.farTriangles<1700)
  camera.position.set(338,2400,-90)
  camera.lookAt(338,0,-90)
  for(let i=0;i<100;i++)model.update(camera,1,22)
  assert.equal(model.stats.active,70)
  assert.equal(model.stats.resident,70)
  assert.equal(model.stats.queued,0)
  assert.ok(model.models.every(({cache})=>cache?.alpha.value===1&&cache.d.visible))
  const before=model.models[0].cache
  camera.position.set(338,2400,-90)
  camera.lookAt(338,2400,-91)
  model.update(camera,0,12)
  assert.equal(model.stats.active,0)
  assert.equal(model.stats.resident,70)
  assert.equal(model.models[0].cache,before)
  assert.deepEqual(model.stats.errors,[])
})

test('a mapped station entrance remains open in the merged distant facade',()=>{
  const r=record('gate',12,27)
  const e={...fixture('gate'),proxy(a){
    // The modeled frontage leaves a pedestrian opening under the lintel.
    a.box(-7,0,10,15,0,21,0xa89b85)
    a.box(7,0,10,15,0,21,0xa89b85)
    a.box(0,0,4,15,3.8,21,0xa89b85)
  }}
  const layer=createStreetLayer({buildings:[r]},registerStreetEntries([e]))
  const wall=layer.root.children[0]
  wall.updateMatrixWorld(true)
  const ray=new T.Raycaster(new T.Vector3(12,1.8,-60),new T.Vector3(0,0,1))
  assert.equal(ray.intersectObject(wall).length,0)
  ray.ray.origin.y=5
  assert.ok(ray.intersectObject(wall).length)
})

test('compact sign atlas has predictable UV spacing and independent labels',()=>{
  const a=streetInkAtlas()
  const regs=Array.from({length:240},(_,i)=>a.index('物件 '+i))
  assert.equal(new Set(regs.map(a=>String(a))).size,240)
  assert.equal(a.index('物件 0'),regs[0])
  assert.ok(regs.flat().every(u=>u>0&&u<1))
})
