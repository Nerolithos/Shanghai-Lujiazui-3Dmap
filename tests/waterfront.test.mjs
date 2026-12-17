import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createGround,contains,bundOrigin,origin} from '../src/geography.js'
import {createIndex} from '../src/search-index.js'
import {trafficRoutes} from '../src/traffic.js'
import {createWaterfront,assembleMap,twoBanks,westXY} from '../src/waterfront.js'
const east=JSON.parse(fs.readFileSync(new URL('../assets/provenance.json',import.meta.url)))
const west=createWaterfront()
const map=assembleMap(east,west)
const index=createIndex(map)
test('both banks preserve footprints, without rescaling or duplicate IDs',()=>{
  assert.equal(map.buildings.length,new Set(map.buildings.map(b=>b.id)).size)
  assert.equal(map.buildings.length,2704)
  assert.equal(west.stats.heritage,25)
  assert.ok(west.stats.craftedRoofs>=60)
  assert.equal(west.stats.context,2040)
  assert.equal(map.roads.length,east.roads.length+1243)
  assert.ok(west.stats.backgroundBatches>0)
  assert.ok(Math.abs(westXY([0,0])[0]+952.66745)<.001)
  assert.equal(twoBanks.stats.wet_overlap_m2,0)
  assert.ok(twoBanks.stats.seam_m>1000)
  const bank=index.search('浦发银行')[0];assert.ok(bank.name.includes('汇丰'))
  assert.equal(bank.year,1923)
  const node=west.buildingNodes.get(bank.id)
  assert.equal(node.userData.osmId,bank.id)
  assert.equal(node.userData.address,'12')
  assert.ok(Math.abs(node.userData.center[0]+twoBanks.dx-bank.xy[0])<45)
  assert.equal(index.search('中山东一路')[0].kind,'road')
  assert.equal(index.search('上海中芯')[0].id,'w165792123')
})
test('both walk starts are on dry mapped land, and inland coordinates are retained',()=>{
  const ground=createGround(map)
  assert.ok(ground.walkable(origin.x,origin.y))
  assert.ok(ground.walkable(...ground.nearest(bundOrigin.x,bundOrigin.y)))
  assert.ok(ground.blocked(-1110,130))
  assert.ok(map.water.some(w=>w.class==='river'&&contains(w.outline,-1110,130)))
  const [x0,y0,x1,y1]=map.bounds
  assert.equal(map.domain.length,1)
  assert.equal(map.domain[0].outline.length,5)
  assert.equal(map.domain[0].holes.length,0)
  for(const x of [x0+5,x1-5])for(const y of [y0+5,y1-5])assert.ok(ground.covered(x,y))
  assert.ok(ground.covered(-1850,-800))
  assert.ok(!ground.covered(x0-1,-800))
  const eastIds=new Set(east.roads.map(r=>r.id))
  assert.equal(new Set(west.roads.map(r=>r.id)).size,west.roads.length)
  assert.ok(west.roads.every(r=>!eastIds.has(r.id)))
  assert.equal(west.records.filter(b=>b.seamOf).length,16)
  for(const tail of west.records.filter(b=>b.seamOf)){
    const full=map.buildings.find(b=>b.id===tail.seamOf)
    assert.equal(full.height_m,tail.height_m)
    assert.ok(full.other_outlines.some(o=>o.outline===tail.outline))
  }
  for(const v of [-1,1]){
    const within=({xy:[x,y]})=>x < -1100&&v*y>880
    assert.ok(west.records.filter(within).length>10)
    assert.ok(west.roads.some(r=>r.points.some(xy=>within({xy}))))
  }
})
test('combined traffic runs on west and east road networks without joining across water',()=>{
  const routes=trafficRoutes(map)
  assert.ok(routes.some(r=>r.pts.every(p=>p.x < -1120)))
  assert.ok(routes.some(r=>r.pts.every(p=>p.x > -800)))
  assert.ok(!routes.some(r=>!r.bridge&&r.pts.some(p=>p.x < -1220)&&r.pts.some(p=>p.x > -800)))
})

test('verified landmark elevations and detailed spans are discoverable without duplicate building records',()=>{
  for(const [name,id,height] of [
    ['上海大厦','w488961017',76.7],
    ['华东电力大楼','w378107140',126],
    ['人民英雄纪念塔','w524424604',60],
  ]){
    const hit=index.search(name)[0]
    assert.equal(hit.id,id)
    assert.equal(hit.height_m,height)
    assert.ok(west.buildingNodes.get(id))
  }
  assert.equal(index.search('外白渡桥')[0].kind,'road')
  assert.ok(!map.buildings.some(b=>b.id==='w524424600'||b.id==='w524424597'))
  const bridge=map.roads.find(r=>r.id==='w27498117')
  assert.equal(bridge.width,11.2)
  assert.equal(bridge.deck_m,2.8)
  assert.equal(map.roads.find(r=>r.id==='w144960887').end_m,bridge.deck_m)
  // Five of the 60 earlier profile models now have individual replacements.
  const replaced=['w378107140','w378107236','w232498681','w380340010','w447017703']
  for(const id of replaced)assert.equal(west.buildingNodes.get(id)?.userData.buildingId,id)
  assert.ok(west.stats.towers+replaced.length>=60)
})
