import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stations,lines,destinationsFrom,worldAt,localAt,entranceNear,streetBarrier,createJourney,tracks,getLeg,travelSign,defaultDestination,durationFor,trackPosition,trainS,tripSecs,edge,heightAt,stationWalkable} from '../src/metro-route.js'
import {entryPlan,entryProfile,entrySample,nearNewPortal} from '../src/metro-access-layout.js'
import {createGround} from '../src/geography.js'
import {createSkywalk} from '../src/skywalk.js'

const east=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)))
const west=JSON.parse(readFileSync(new URL('../bund/data/two-banks.json',import.meta.url)))
const merged={...east,bounds:west.bounds,domain:west.domain,buildings:[...east.buildings,...Object.values(west.buildings).map(v=>({...v,height_m:25}))]}
const ground=createGround(merged),walk=createSkywalk(merged,ground)

test('both Exit 7 anchors match local WGS84 conversion, approaches are walkable',()=>{
  for(const a of stations.slice(0,2)){
    const xy=[(a.lon-east.origin[0])*east.meters_per_degree[0],(a.lat-east.origin[1])*east.meters_per_degree[1]]
    assert.ok(Math.hypot(xy[0]-a.x,xy[1]-a.y)<.01)
    for(let d=a.approach;d>=a.mouth-.12;d-=.1){
      const p=worldAt(a,0,d),[u,z]=localAt(a,...p)
      assert.ok(Math.abs(u)<1e-5&&Math.abs(z-d)<1e-5)
      assert.equal(walk.surface(...p,false),false,a.name+' approach @ '+d)
      assert.equal(streetBarrier(...p),false)
    }
    assert.equal(entranceNear(...worldAt(a,0,a.mouth-.1)).enter,true)
    assert.equal(entranceNear(...worldAt(a,0,a.approach)),null)
    assert.equal(streetBarrier(...worldAt(a,a.i?4.1:2.7,0)),true)
  }
})
test('both directional alignments stay within the atlas and preserve route length',()=>{
  for(let i=0;i<2;i++){
    const r=tracks[i]
    assert.ok(r.length>1450&&r.length<1475)
    assert.deepEqual(trackPosition(i,0),r.path[0])
    assert.deepEqual(trackPosition(i,1),r.path.at(-1))
    for(let j=0;j<=200;j++)assert.ok(ground.covered(...trackPosition(i,j/200)))
  }
})
test('stairs meet both levels, gates, walls and pillars block lateral clipping',()=>{
  assert.equal(heightAt(1),16)
  assert.equal(heightAt(26),6)
  assert.equal(heightAt(59),0)
  for(let s=1;s<73;s+=.07){
    assert.ok(stationWalkable(0,s))
    assert.ok(Math.abs(heightAt(s)-heightAt(s+.07))<.036)
  }
  for(const [x,s] of [[.8,33],[1.7,19],[4.56,64],[13.68,64],[7.05,30],[10,56],[21,68],[0,74]])assert.ok(!stationWalkable(x,s))
})
function tick(j,t){for(let k=0;k<Math.ceil(t*60);k++)j.update(1/60)}
test('a sprint cannot enter the track or board while either door is closed',()=>{
  const j=createJourney()
  j.move(0,125);assert.ok(j.state.s<edge);assert.ok(!j.state.onboard)
  assert.equal(j.useDoor(),false)
  tick(j,5.8);j.move(0,2);assert.ok(j.state.s<edge)
  tick(j,1);j.move(1.8,0);j.move(0,3);assert.ok(j.state.s<edge)
  j.move(-1.8,0);j.move(0,2.1);assert.ok(j.state.onboard)
  j.move(0,-2.7);tick(j,10);assert.equal(j.state.phase,'docked')
})
test('E at an open train threshold continues boarding instead of reversing',()=>{
  const j=createJourney()
  j.move(0,70);tick(j,7)
  j.move(0,3.24)
  assert.ok(!j.state.onboard&&j.state.s>edge+.3)
  assert.ok(j.useDoor());tick(j,1)
  assert.equal(j.state.phase,'boarding')
  assert.ok(j.state.onboard&&j.state.s>trainS-.05)
})

test('walk in, board, travel, return on the other track, leave via stairs',()=>{
  for(const origin of [0,1]){
    const j=createJourney(origin),q=j.state
    j.move(0,70);tick(j,7);assert.equal(q.phase,'docked')
    for(const i of [origin,1-origin]){
      assert.ok(j.useDoor());tick(j,6.7)
      assert.equal(q.phase,'riding');assert.equal(q.doors,0)
      j.move(0,-100);assert.ok(q.s>trainS-1.1)
      tick(j,tripSecs+2);assert.equal(q.phase,'landed');assert.equal(q.station,1-i)
      assert.ok(j.useDoor());tick(j,2);assert.equal(q.phase,'docked');assert.equal(q.onboard,false)
    }
    j.move(0,-90);assert.ok(q.exit)
  }
})

test('the IFC flight stays clear of Exit 7; no front or side teleports',async()=>{
  const {skywalkNetwork}=await import('../src/skywalk.js')
  const a=stations[0]
  const flight=skywalkNetwork(merged).routes.find(r=>r.id==='w328910842:access0')
  assert.ok(flight)
  for(const p of flight.parts)for(let v=0;v<=p.len;v+=.12){
    const [u,d]=localAt(a,p.a[0]+v*p.v[0],p.a[1]+v*p.v[1])
    assert.ok(u>7.6+flight.half||Math.abs(d)>7.4)
  }
  for(const exit of stations.slice(0,2)){
    assert.equal(entranceNear(...worldAt(exit,7,exit.mouth)),null)
    assert.equal(entranceNear(...worldAt(exit,0,exit.mouth-3)),null)
  }
})

test('construct and release all thirteen distinct station scenes, including tunnel, atlas and all finite mesh data',async t=>{
  // Canvas drawing is exercised on Chrome by metro-browser.mjs. Use a no-op
  // 2D context here so the geometry constructor is also checked by Node CI.
  const realDocument=globalThis.document
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},
    {get:(o,k)=>o[k]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>{if(realDocument)globalThis.document=realDocument;else delete globalThis.document})
  const {buildStation}=await import('../src/metro-station.js')
  function inspect(root,triLimit){
    let tris=0,geos=0,disposed=0
    const maps=new Set()
    root.traverse(o=>{
      if(!o.isMesh)return
      const geo=o.geometry
      for(const att of Object.values(geo.attributes))assert.ok(att.array.every(Number.isFinite))
      assert.ok(geo.index.array.every(i=>i<geo.attributes.position.count))
      geos++
      tris+=geo.index.count/3
      geo.addEventListener('dispose',()=>disposed++)
      if(o.material.map)maps.add(o.material.map)
    })
    assert.ok(maps.size<=2)
    assert.ok(geos>3 && geos<46)
    assert.ok(tris<triLimit,tris+' triangles')
    return ()=>assert.equal(disposed,geos)
  }
  for(const {i:station} of stations){
    const q={station,leg:getLeg(station,defaultDestination(station)),phase:'waiting',progress:0,doors:0}
    const {scene,update,dispose}=buildStation(q)
    const verify=inspect(scene,95000)
    update({...q,phase:'riding',progress:.76})
    dispose();verify()
  }
})

test('four eligible lines serve seven station names and thirteen distinct platforms, without single-stop lines',()=>{
  assert.deepEqual(Object.keys(lines),['2','8','10','14'])
  const expected={
    2:['人民广场','南京东路','陆家嘴','浦东南路'],
    8:['人民广场','大世界'],
    10:['天潼路','南京东路','豫园'],
    14:['大世界','豫园','陆家嘴','浦东南路']
  }
  for(const [id,line] of Object.entries(lines)){
    assert.deepEqual(line.stops.map(i=>stations[i].name),expected[id])
    assert.deepEqual(line.display.slice(1,-1),expected[id])
    assert.ok(line.stops.every(i=>stations[i].line===Number(id)))
  }
  assert.equal(new Set(stations.map(s=>s.name)).size,7)
  assert.equal(new Set(stations.map(s=>s.theme)).size,13)
  assert.equal(new Set(Object.values(lines).flatMap(l=>l.stops)).size,13)
  assert.deepEqual(stations.map(s=>defaultDestination(s.i)).slice(0,5),[1,0,3,2,0])
  assert.deepEqual(stations.find(s=>s.name==='天潼路').lines,[10])
  for(const s of stations){
    assert.ok(ground.covered(s.x,s.y))
    assert.equal(s.color,lines[s.line].color)
  }
})

test('all eighteen directed track legs are inside the city and indexed by their two endpoints',()=>{
  assert.equal(tracks.length,18)
  for(const [i,t] of tracks.entries()){
    assert.equal(getLeg(t.from,t.to),i)
    assert.ok(getLeg(t.to,t.from)>=0)
    assert.equal(stations[t.from].line,stations[t.to].line)
    assert.match(t.osm,/^w\d+$/)
    for(let j=0;j<=100;j++)assert.ok(ground.covered(...trackPosition(i,j/100)))
  }
})

function testJourney(origin,destination){
  const j=createJourney(origin,{x:0,s:12.1})
  assert.equal(j.state.s,12.1)
  assert.ok(j.selectDestination(destination))
  j.move(0,58)
  tick(j,7)
  assert.equal(j.state.phase,'docked')
  assert.ok(j.useDoor())
  tick(j,7)
  assert.equal(j.state.phase,'riding')
  return j
}

test('each directed leg can be boarded, landed and exited without crossing lines',()=>{
  for(const leg of tracks){
    const j=testJourney(leg.from,leg.to)
    assert.equal(j.state.leg,getLeg(leg.from,leg.to))
    tick(j,durationFor(j.state.leg)+2)
    assert.equal(j.state.phase,'landed')
    assert.equal(j.state.station,leg.to)
    assert.ok(j.useDoor())
    tick(j,2)
    assert.equal(j.state.onboard,false)
    assert.equal(j.state.target,leg.from)
    j.move(0,-90)
    assert.equal(j.state.exit,true)
  }
  assert.equal(createJourney(0).selectDestination(3),false)
})

test('14 through service dwells at the middle station and resumes along the correct second leg both ways',()=>{
  for(const [origin,destination] of [[1,4],[4,1]]){
    const j=testJourney(origin,destination),q=j.state
    assert.equal(q.target,0)
    tick(j,durationFor(q.leg)+2)
    assert.equal(q.phase,'landed')
    assert.equal(q.station,0)
    assert.equal(j.selectDestination(0),false)
    assert.ok(q.onboard&&q.doors===1)
    tick(j,10)
    assert.equal(q.phase,'riding')
    assert.equal(q.leg,getLeg(0,destination))
    assert.equal(q.target,destination)
    tick(j,durationFor(q.leg)+2)
    assert.equal(q.station,destination)
    assert.equal(q.phase,'landed')
  }
})

test('leaving the train at the middle stop preserves a valid next destination before reboarding',()=>{
  const j=testJourney(1,4),q=j.state
  tick(j,durationFor(q.leg)+2)
  assert.ok(j.useDoor());tick(j,2)
  assert.equal(q.station,0)
  assert.equal(q.target,4)
  assert.equal(q.leg,getLeg(0,4))
  assert.ok(j.selectDestination(1))
  assert.equal(q.leg,getLeg(0,1))
})


test('all added entrances have dry public approaches, signed positions and unobstructed stair centres',()=>{
  for(const a of stations.slice(5)){
    const [lon,lat]=a.raw??[a.lon,a.lat]
    assert.ok(Math.hypot((lon-a.lon)*east.meters_per_degree[0],(lat-a.lat)*east.meters_per_degree[1])<7.5)
    assert.ok(/^n\d+$/.test(a.entrance)||a.entrance==='photo:Dashijie_6')
    for(let s=-a.approach;s<14;s+=.10){
      const p=entryPlan(a,0,s)
      assert.ok(ground.covered(...p))
      if(s<-entryProfile(a).front)assert.equal(walk.surface(...p,false),false,a.theme+' at '+s)
      else assert.ok(entrySample(a,0,s),a.theme+' stair at '+s)
      assert.ok(nearNewPortal(...p,.001))
    }
    assert.equal(nearNewPortal(...entryPlan(a,20,1)),false)
  }
  for(const a of stations.slice(0,5))assert.equal(nearNewPortal(a.x,a.y),false)
})

test('twelve western directed rail cuts retain source relations, distinct stop nodes and way IDs',()=>{
  const added=tracks.slice(6)
  assert.equal(added.length,12)
  for(const leg of added){
    assert.match(leg.relation,/^r\d+$/)
    assert.equal(leg.nodes.length,2)
    assert.ok(leg.nodes.every(n=>/^n\d+$/.test(n)))
    assert.notEqual(leg.nodes[0],leg.nodes[1])
    assert.ok(leg.ways.every(w=>/^w\d+$/.test(w)))
    assert.equal(leg.ways.length,stations[leg.from].line===8?2:1)
    assert.ok(leg.length>640&&leg.length<1900)
    for(const p of leg.path)assert.ok(p.every(Number.isFinite))
  }
})

test('all 32 directed station pairs can be ridden, with continuous same-direction tracks, dwell and walk-out',()=>{
  let count=0
  for(const {stops} of Object.values(lines))for(const start of stops){
    for(const end of destinationsFrom(start)){
      const j=testJourney(start,end),q=j.state
      const step=Math.sign(stops.indexOf(end)-stops.indexOf(start))
      for(let n=stops.indexOf(start);stops[n]!==end;n+=step){
        const leg=getLeg(stops[n],stops[n+step])
        assert.equal(q.leg,leg)
        assert.equal(q.phase,'riding')
        assert.equal(travelSign(q.leg),step)
        tick(j,durationFor(leg)+2)
        assert.equal(q.phase,'landed')
        assert.equal(q.station,stops[n+step])
        assert.equal(q.doors,1)
        const stop=tracks[leg].path.at(-1),xy=j.mapPosition()
        assert.ok(Math.hypot(stop[0]-xy[0],stop[1]-xy[1])<1e-6)
        if(q.station!==end){
          tick(j,4)
          assert.equal(q.phase,'landed')
          assert.ok(q.onboard)
          tick(j,6)
          assert.deepEqual(tracks[q.leg].path[0],stop)
        }
      }
      assert.ok(j.useDoor());tick(j,2)
      assert.equal(q.onboard,false)
      j.move(0,-90)
      assert.equal(q.exit,true)
      count++
    }
  }
  assert.equal(count,32)
})
