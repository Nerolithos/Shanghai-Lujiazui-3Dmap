import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {airframe,dimensions} from '../src/airframe.js'
import {airportPaths} from '../src/airport-paths.js'
import {createAirTraffic} from '../src/air-traffic.js'

const map={origin:[121.5005,31.2375],meters_per_degree:[95266.74548293,110873.55522232]}
test('two finite silhouettes, correct span and length, bounded geometry',()=>{
  for(const wide of [false,true])for(const detail of [false,true]){
    const g=airframe(wide,detail)
    g.computeBoundingBox()
    const d=g.boundingBox.getSize(new T.Vector3())
    assert.ok(Math.abs(d.z-dimensions[+wide].length)<.001)
    assert.ok(Math.abs(d.x-dimensions[+wide].span)<.001)
    assert.ok(g.index.count/3<=(detail?7500:500))
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    g.dispose()
  }
})
test('illustrative terminal sector altitude and roll remain within the design envelope',()=>{
  const paths=airportPaths(map)
  let n=0,sum=0,turns=0
  for(let t=0;t<1200;t++)for(const point of paths(t)){
    assert.ok(Math.abs(point.bank)<.381)
    if(Math.abs(point.bank)>.1)turns++
    if(Math.hypot(point.x,point.z)>=8000)continue
    assert.ok(point.y>2750&&point.y<4300)
    sum+=point.y;n++
  }
  assert.ok(n>500&&turns>100)
  assert.ok(sum/n>3500&&sum/n<3700)
})
function rig(){
  let now=1797233021501
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(73,1.6,.22,6750)
  const air=createAirTraffic(scene,map,null,()=>assert.fail('unexpected request'),()=>now)
  const state={mode:'walk',local:false,yaw:0,pitch:0}
  const nav={state:()=>state,look:(yaw,pitch)=>Object.assign(state,{yaw,pitch})}
  const step=(ms=0)=>{now+=ms;air.update(camera,1,state.mode)}
  air.useRunways();step()
  return {scene,camera,air,state,nav,step}
}
test('spotter only upgrades one target; never duplicates it; restores lens on timeout',()=>{
  const {scene,camera,air,nav,step}=rig()
  const far=scene.getObjectByName('Airliners · ground track')
  assert.equal(far.count,4)
  assert.equal(far.parent.children.length,2)
  assert.ok(air.look(nav,camera))
  step(750)
  const detail=scene.getObjectByName('Airliner · long haul')
  assert.ok(detail.visible&&air.stats.spotting)
  assert.equal(far.count,3)
  assert.ok(camera.zoom>10&&camera.near>1)
  const before=detail.matrix.clone()
  step(500)
  assert.ok(!detail.matrix.equals(before))
  const projected=new T.Vector3().setFromMatrixPosition(detail.matrix).project(camera)
  assert.ok(Math.hypot(projected.x,projected.y)<.001)
  step(20000)
  assert.equal(far.count,air.stats.count)
  assert.equal(detail.visible,false)
  assert.equal(camera.zoom,1)
  assert.equal(camera.near,.22)
  air.dispose()
  assert.equal(scene.children.length,0)
})
test('spotter exits on mode, indoor, orientation and data-source changes',()=>{
  for(const change of ['mode','indoor','turn','source']){
    const {camera,air,state,nav,step}=rig()
    assert.ok(air.look(nav,camera))
    step(800)
    if(change==='mode'){state.mode='atlas';camera.near=1.8}
    if(change==='indoor'){state.local=true;camera.near=.045}
    if(change==='turn')state.pitch+=1
    if(change==='source')air.replay()
    step(100)
    assert.equal(air.stats.spotting,false)
    assert.equal(camera.zoom,1)
    assert.equal(camera.near,change==='mode'?1.8:change==='indoor'?.045:.22)
    if(change==='indoor')assert.equal(air.look(nav,camera),false)
    air.dispose()
  }
})
test('24 aircraft share a far batch and a bounded position-light buffer',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(73,1.6,.22,6750)
  const now=1797233021501
  const ac=Array.from({length:40},(_,i)=>({seen_pos:0,lat:31.25,lon:121.5+i*.001,
    track:72,gs:240,alt_geom:8600,category:'A3'}))
  const air=createAirTraffic(scene,map,null,()=>Response.json({now,ac}),()=>now)
  await air.setEnabled(true);air.update(camera,1,'walk')
  assert.equal(air.stats.count,24)
  const lights=scene.getObjectByName('Airliner lights').geometry
  assert.ok(lights.drawRange.count>=72&&lights.drawRange.count<=lights.attributes.position.count)
  assert.ok(lights.attributes.color.getX(0)>0&&lights.attributes.color.getY(1)>0)
  air.dispose()
})
