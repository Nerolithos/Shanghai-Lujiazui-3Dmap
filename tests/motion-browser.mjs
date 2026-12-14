import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import {chromium} from 'playwright-core'
const out=new URL('../.test-output/rect-motion/',import.meta.url)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
try {
  const page=await browser.newPage({viewport:{width:1360,height:900},reducedMotion:'reduce'})
  const errors=[]; let seen=0
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('pageerror',e=>errors.push(e.message))
  // Explicit test-only fixture: ordinary passenger type, close enough to see
  // from the Bund. This synthetic live fixture is not used in production.
  await page.route('**/api/flights',r=>{
    seen++
    return r.fulfill({json:{now:Date.now(),ac:[{lat:31.245,lon:121.512,gs:234,track:75,
      category:'A3',seen_pos:.25,alt_geom:6400,geom_rate:128}]}})
  })
  const root=process.env.MAP_URL||'http://127.0.0.1:5175'
  await page.goto(root+'/?qa=1')
  await page.locator('#app[data-ready=true]').waitFor({timeout:60000})
  const state=()=>page.evaluate(()=>window.__ljz.state())
  const snap=name=>page.screenshot({path:new URL(name+'.png',out).pathname})
  assert.equal((await state()).air.enabled,false)
  assert.equal(seen,0)
  const runway=(await state()).air
  assert.equal(runway.mode,'runways')
  assert.ok(runway.count>=2)
  assert.ok(runway.nearest.airport)
  await page.waitForTimeout(300)
  assert.notEqual((await state()).air.nearest.x,runway.nearest.x)
  await page.locator('[data-go=atlas]').click()
  await page.waitForTimeout(450)
  await snap('rectangle')
  await page.locator('[data-go=bund]').click()
  await page.evaluate(()=>{
    const {camera}=window.__ljz
    camera.position.set(-1240,5,-142)
    camera.lookAt(-260,80,-10)
    camera.fov=52;camera.updateProjectionMatrix()
  })
  const vessel=()=>page.evaluate(()=>window.__ljz.fleet.vessels[0].s)
  const before=await vessel()
  await page.waitForTimeout(800)
  assert.ok(await vessel()>before+.8)
  assert.equal((await state()).fleet.count,9)
  await snap('river')
  await page.locator('#layers').click()
  assert.equal(await page.getByRole('link',{name:'虹桥航班 ↗'}).getAttribute('href'),'https://zh.flightaware.com/live/airport/ZSSS')
  await page.locator('#river-traffic').uncheck()
  assert.equal(await page.evaluate(()=>window.__ljz.fleet.group.visible),false)
  await page.locator('#river-traffic').check()
  assert.equal(await page.evaluate(()=>window.__ljz.fleet.group.visible),true)
  await page.locator('#air-traffic').check()
  await page.waitForFunction(()=>window.__ljz.state().air.status==='live'&&window.__ljz.state().air.count>0,{}, {timeout:9000})
  const a=(await state()).air
  assert.equal(a.count,1);assert.equal(a.enabled,true);assert.equal(a.status,'live')
  assert.equal(seen,1)
  assert.equal(a.geom,1)
  assert.ok(Math.abs(a.nearest.y-6400*.3048)<2)
  await page.waitForTimeout(310)
  const later=(await state()).air.nearest
  assert.ok(later.x>a.nearest.x+8 && later.z<a.nearest.z-1)
  assert.ok(later.y>a.nearest.y)
  await page.locator('#air-look').click()
  assert.ok((await state()).pitch>15)
  await page.locator('#air-traffic').uncheck()
  await page.waitForFunction(()=>!window.__ljz.state().air.enabled)
  await page.locator('#air-replay').click()
  await page.waitForFunction(()=>window.__ljz.state().air.status==='replay')
  const replay=(await state()).air
  assert.equal(replay.count,1)
  assert.equal(replay.geom+replay.baro,1)
  assert.ok(replay.observed<Date.now()-86400000)
  assert.equal(seen,1)
  await page.locator('#air-replay[aria-pressed=true]').waitFor()
  await snap('flight-replay')
  await page.locator('#air-replay').click()
  await page.waitForFunction(()=>window.__ljz.state().air.status!=='replay')
  assert.equal(await page.evaluate(()=>window.__ljz.renderer.getContext().getError()),0)
  assert.deepEqual(errors,[])
  const s=await state()
  console.log(JSON.stringify({flightFixture:a,fleet:s.fleet,assets:s.assets,draws:s.draws,quality:s.quality}))
} finally { await browser.close() }
