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
  assert.equal(map.buildings.length,1029)
  assert.equal(west.stats.heritage,25)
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
  assert.ok(!ground.covered(-1850,-800))
})
test('combined traffic runs on west and east road networks without joining across water',()=>{
  const routes=trafficRoutes(map)
  assert.ok(routes.some(r=>r.pts.every(p=>p.x < -1120)))
  assert.ok(routes.some(r=>r.pts.every(p=>p.x > -800)))
  assert.ok(!routes.some(r=>!r.bridge&&r.pts.some(p=>p.x < -1220)&&r.pts.some(p=>p.x > -800)))
})
