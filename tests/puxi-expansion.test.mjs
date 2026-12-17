import test from 'node:test'
import assert from 'node:assert/strict'
import east from '../assets/provenance.json' with {type:'json'}
import west from '../bund/data/bund-osm.json' with {type:'json'}
import {twoBanks,createWaterfront,assembleMap} from '../src/waterfront.js'
import {createGround,contains} from '../src/geography.js'
import {createIndex} from '../src/search-index.js'
import {centurySquareSite,createCenturySquare} from '../src/nanjing-century-square.js'
import {chooseInlandParks,addInlandPlaces} from '../src/puxi-inland.js'

const map=addInlandPlaces(assembleMap(east,createWaterfront())), index=createIndex(map), ground=createGround(map)
test('new Puxi extent is a continuous full-width rectangle, while the origin and original Euler axes stay unchanged',()=>{
  assert.deepEqual(map.origin,east.origin)
  assert.ok(Math.abs(east.origin[0]+map.bounds[0]/east.meters_per_degree[0]-121.4678)<1e-7)
  assert.deepEqual(map.bounds.slice(1),east.bounds.slice(1))
  assert.equal(map.area_km2,8.87)
  assert.equal(map.domain.length,1)
  assert.equal(map.domain[0].outline.length,5)
  assert.equal(twoBanks.stats.wet_overlap_m2,0)
  assert.ok(west.snapshot_urls.length>=4)
})
test('one map search covers the entire official pedestrian street from Xizang Road to the Bund',()=>{
  for(const query of ['南京路步行街','南京东路']){
    const hit=index.search(query)[0]
    assert.equal(hit.kind,'road')
    assert.equal(hit.name,'南京路步行街')
    assert.equal(hit.roads.length,4)
    assert.ok(hit.roads.every(r=>r.walk))
    assert.ok(hit.roads.reduce((m,r)=>m+r.length_m,0)>1500)
    const positions=hit.roads.flatMap(r=>r.points)
    assert.ok(Math.min(...positions.map(x=>x[0]))<-2890)
    assert.ok(Math.max(...positions.map(x=>x[0]))>-1460)
  }
  for(const road of index.search('南京路步行街')[0].roads){
    for(let i=1;i<road.points.length;i++){
      const a=road.points[i-1],b=road.points[i],steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2))
      for(let j=0;j<=steps;j++){
        const p=a.map((v,k)=>v+(b[k]-v)*j/steps)
        assert.ok(ground.walkable(...p),'non-walkable centerline sample: '+road.id+' @ '+p)
      }
    }
  }
  for(const id of ['w51317420','w490267531','w490266387','w490270437'])
    assert.ok(map.buildings.some(b=>b.id===id),id+' storefront parcel must exist')
})
test('park polygons are georeferenced and stay within dry land in the new sheet',()=>{
  const greens=chooseInlandParks()
  const park=greens.find(row=>row.name==='人民公园')
  assert.ok(park)
  assert.ok(greens.length>20)
  const ring=park.rings[0].map(([x,z])=>[x+twoBanks.dx,twoBanks.dy-z])
  assert.ok(ring.every(([x,y])=>x>=map.bounds[0]-.005&&x<=map.bounds[2]+.005&&y>=map.bounds[1]-.005&&y<=map.bounds[3]+.005))
  assert.ok(ring.some(p=>twoBanks.westGround.some(a=>contains(a.outline,...p)&&!a.holes.some(h=>contains(h,...p)))))
})

test('Century Square and People’s Park are searchable areas, not fake streets or buildings',()=>{
  assert.equal(index.search('世纪广场')[0]?.kind,'place')
  assert.equal(index.search('人民公园')[0]?.kind,'place')
  assert.ok(map.places.every(p=>contains(p.outline,...p.xy)&&!p.holes.some(h=>contains(h,...p.xy))),'search viewpoint aims at its own plaza or park polygon')
  assert.ok(!map.roads.some(r=>r.id==='w137191767'))
  assert.ok(!chooseInlandParks().some(p=>p.id==='w137191767'),'dedicated model owns all its detailed vegetation')
})

test('the Century Square model has an independently built core, and its open plaza remains walkable',()=>{
  const {siteWalls,...core}=centurySquareSite
  const g=createGround({...map,siteWalls:[core,...siteWalls]})
  const [headX,headY]=[-2367,-24]
  assert.ok(contains(core.outline,headX,headY))
  assert.equal(g.walkable(headX,headY),false)
  const place=map.places.find(p=>p.id===core.id)
  assert.ok(g.walkable(...place.xy),'public plaza not blocked by overall footprint')
  const square=createCenturySquare(map), geo=square.userData.stats
  assert.ok(geo.triangles>8500&&geo.triangles<30000&&geo.draws<=9&&geo.trees>8)
})
