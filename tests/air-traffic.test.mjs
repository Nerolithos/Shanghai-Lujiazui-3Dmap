import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {filterFlights} from '../src/air-filter.js'
import {createAirTraffic,projectFlight} from '../src/air-traffic.js'

const reference=1797233021501
const map={origin:[121.5005,31.2375],meters_per_degree:[95266.74548293,110873.55522232]}
const row={type:'adsb_icao',dbFlags:0,t:'A320',flight:'CES1234 ',hex:'123456',r:'test',
  category:'A3',seen_pos:1,lat:31.2375,lon:121.5005,alt_geom:8202,alt_baro:7900,
  gs:240,track:90,geom_rate:600,baro_rate:0}
const sample={now:reference,ac:[row]}
const match=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-4)
test('relay strips identifiers and skips restricted, stale, unidentified and non-airliner returns',()=>{
  const invalid=[{dbFlags:1},{dbFlags:4},{dbFlags:8},{flight:''},{type:'mlat'},{alt_baro:'ground'},
    {t:'GLF5'},{gs:0},{track:360},{seen_pos:60},{category:'A1'},{lat:2},{track:null},{alt_geom:null,alt_baro:null}]
  const safe=filterFlights({now:reference/1000,ac:[row,...invalid.map(r=>({...row,...r}))]})
  assert.equal(safe.ac.length,1)
  assert.equal(safe.now,reference)
  for(const key of ['flight','r','hex','t','dbFlags'])assert.ok(!(key in safe.ac[0]))
})
test('position uses true ground course, metres, knots, vertical rate and actual position age',()=>{
  const east=projectFlight(row,map,reference,reference+1000)
  match(east.x,2*240*1852/3600);match(east.y,(8202+20)*.3048);match(east.z,0)
  assert.equal(east.geom,true)
  const north=projectFlight({...row,track:0,alt_geom:null},map,reference,reference)
  match(north.x,0);match(north.z,-240*1852/3600);match(north.y,7900*.3048)
  assert.equal(north.geom,false)
  assert.equal(projectFlight(row,map,reference,reference+36000),null)
})
test('opt-in only; movement independent of lighting; stale reports never freeze or repeat',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(74,1,.25,6750)
  let now=reference,requests=0
  const traffic=createAirTraffic(scene,map,{},async path=>{
    assert.equal(path,'/api/flights');requests++
    return Response.json(filterFlights(sample))
  },()=>now)
  traffic.update(camera,0,'walk')
  assert.equal(requests,0)
  await traffic.setEnabled(true)
  traffic.update(camera,1,'walk')
  const plane=scene.getObjectByName('Airliners · ground track'),m=new T.Matrix4()
  plane.getMatrixAt(0,m)
  const x=m.elements[12]
  now+=1000;traffic.update(camera,0,'walk');plane.getMatrixAt(0,m)
  match(m.elements[12]-x,240*1852/3600)
  const direction=new T.Vector3(0,0,-1).transformDirection(m)
  assert.ok(direction.x>.99&&direction.y>0)
  assert.equal(traffic.stats.count,1)
  now+=36000;traffic.update(camera,1,'walk')
  assert.equal(traffic.stats.count,0);assert.equal(traffic.stats.status,'stale')
  assert.equal(plane.parent.visible,false)
  traffic.dispose();assert.equal(scene.children.length,0)
})
test('empty snapshot, failed service and quota limit are separate states',async()=>{
  for(const [response,status] of [[Response.json({now:reference,ac:[]}),'empty'],[new Response('',{status:503}),'unavailable'],[new Response('',{status:429}),'limit']]){
    const air=createAirTraffic(new T.Scene(),map,null,async()=>response,()=>reference)
    await air.setEnabled(true);air.update(new T.PerspectiveCamera(),0,'walk')
    assert.equal(air.stats.status,status);assert.equal(air.stats.count,0)
    air.dispose()
  }
})
import {reports,replayAt,duration} from '../src/air-replay.js'
test('licensed historical replay: exact fixes, independent clock, no fallback, no network',()=>{
  assert.equal(reports.length,55);assert.equal(duration,100350)
  for(const [i,row] of reports.entries()){
    const [timestamp,lat,lon,alt,gs,track]=row
    const fix=replayAt(timestamp-reports[0][0]).ac[0]
    for(const [v,ref] of [[fix.lat,lat],[fix.lon,lon],[fix.alt_geom,alt],[fix.gs,gs],[fix.track,track]])match(v,ref)
    if(!i)continue
    const [last,y,x]=reports[i-1],dt=(timestamp-last)/1000
    assert.ok(dt>0&&dt<=12.36)
    const dx=(lon-x)*95267,dn=(lat-y)*110874
    const speed=Math.hypot(dx,dn)/dt
    assert.ok(speed>140&&speed<200)
    assert.ok(Math.abs(track-Math.atan2(dx,dn)*180/Math.PI)<14)
  }
  let time=reference,calls=0
  const air=createAirTraffic(new T.Scene(),map,{},()=>calls++,()=>time)
  const camera=new T.PerspectiveCamera(73,1,.22,6750)
  air.replay();air.update(camera,1,'tower')
  assert.equal(air.stats.status,'replay')
  assert.equal(air.stats.observed,reports[0][0])
  const a=air.stats.nearest
  time+=5000;air.update(camera,0,'tower')
  assert.ok(air.stats.nearest.x>a.x&&air.stats.nearest.y<a.y)
  assert.equal(air.stats.status,'replay')
  time+=duration;air.update(camera,0,'tower')
  assert.equal(air.stats.status,'off')
  assert.equal(calls,0)
  air.dispose()
})
test('local runway paths are separate from observed flights; refresh failure restores local motion',async()=>{
  let now=reference,calls=0
  const air=createAirTraffic(new T.Scene(),map,{},async()=>{calls++;return Response.json({now,ac:[]})},()=>now)
  const camera=new T.PerspectiveCamera(73,1,.22,6750)
  air.useRunways();air.update(camera,0,'walk')
  assert.equal(air.stats.enabled,false);assert.equal(air.stats.mode,'runways');assert.equal(air.stats.count,4)
  const p=air.stats.nearest
  now+=1000;air.update(camera,0,'walk')
  assert.ok(Math.hypot(air.stats.nearest.x-p.x,air.stats.nearest.z-p.z)>110)
  assert.equal(calls,0)
  await air.setEnabled(true);air.update(camera,1,'walk')
  assert.equal(air.stats.status,'empty');assert.equal(air.stats.mode,'runways')
  assert.equal(air.stats.geom+air.stats.baro,0)
  air.replay();air.update(camera,1,'walk')
  assert.equal(air.stats.mode,'replay');assert.equal(air.stats.count,1)
  now+=duration+1000;air.update(camera,1,'walk');air.update(camera,1,'walk')
  assert.equal(air.stats.enabled,false);assert.equal(air.stats.mode,'runways')
  air.dispose()
})

import {airportPaths,thresholds} from '../src/airport-paths.js'
test('airport paths: continuous climb or descent, aligned runway end and no altitude jumps mid-leg',()=>{
  const routes=airportPaths(map)
  const start=routes(0)
  assert.ok(start.some(p=>Math.hypot(p.x,p.y,p.z)<6000&&p.z<0))
  const endpoints=new Set()
  let previous=start
  for(let seconds=1;seconds<=700;seconds++){
    const points=routes(seconds)
    points.forEach((p,i)=>{
      const [name,lon,lat,bearing]=thresholds[i]
      const a=previous[i]
      assert.equal(p.airport,name)
      assert.ok((i%2?p.climb:-p.climb)>0)
      assert.ok(p.track>=0&&p.track<360&&p.y>0)
      const step=Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z)
      if(step>500){
        assert.ok(a.visible<.1&&p.visible<.1)
        const endpoint=i%2?p:a
        assert.ok(Math.abs(endpoint.track-bearing)<.1)
        const x=(lon-map.origin[0])*map.meters_per_degree[0]
        const z=(map.origin[1]-lat)*map.meters_per_degree[1]
        assert.ok(Math.hypot(endpoint.x-x,endpoint.z-z)<166)
        endpoints.add(name)
      }else assert.ok(Math.abs(step-p.speed)<10)
    })
    previous=points
  }
  assert.equal(endpoints.size,4)
})
