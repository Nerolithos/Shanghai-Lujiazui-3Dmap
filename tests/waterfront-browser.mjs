import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {chromium} from 'playwright-core'
const origin=process.env.MAP_URL||'http://127.0.0.1:5175'
const out=new URL('../.test-output/two-banks/',import.meta.url)
await fs.mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(origin+'/?qa',{waitUntil:'domcontentloaded'});await page.locator('#app[data-ready=true]').waitFor({timeout:45000})
  const snap=async name=>page.screenshot({path:new URL(name+'.png',out).pathname})
  const stable=async()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const state=async()=>page.evaluate(()=>window.__ljz.state())
  await page.locator('[data-go=atlas]').click();await stable()
  await snap('atlas-final')
  assert.equal((await state()).assets.buildings,1437)
  assert.equal((await state()).assets.waterfront.heritage,25)
  const visibility=await page.evaluate(()=>{
    const groups=window.__ljz.scene.children.filter(x=>x.name.includes('batched heritage'))
    return {count:groups[0].children.length,meshCount:groups[0].children.filter(x=>x.geometry.attributes.position.count>0).length}
  });assert.equal(visibility.count,visibility.meshCount)
  await page.locator('[data-go=bund]').click();await stable()
  assert.equal((await state()).mode,'walk');assert.ok((await state()).position[0]<-1200)
  await snap('bund-final')
  const before=(await state()).walk
  await page.keyboard.down('KeyW');await page.waitForTimeout(480);await page.keyboard.up('KeyW')
  const moved=(await state()).walk
  assert.ok(Math.hypot(moved[0]-before[0],moved[1]-before[1])>.5)
  const input=page.locator('#search input')
  await input.fill('浦发银行');await page.keyboard.press('Enter');await stable()
  assert.match((await state()).selection,/汇丰/)
  assert.match(await page.locator('.lz-annotations').innerText(),/1923/)
  const measured=await page.evaluate(()=>({overlay:window.__ljz.scene.children.find(x=>x.name==='Search • selection').children.length,
    gl:window.__ljz.renderer.getContext().getError()}))
  assert.ok(measured.overlay>0);assert.equal(measured.gl,0)
  await snap('bank-final')
  await input.fill('中山东一路');await page.keyboard.press('Enter');await stable()
  assert.equal((await state()).selection,'中山东一路')
  await page.locator('[data-go=tower]').click();await stable()
  assert.equal((await state()).position[1],561)
  await page.evaluate(()=>{window.__ljz.setWeather('rain');window.__ljz.setTime(20)})
  await page.waitForTimeout(650);assert.equal((await state()).weather.mode,'rain')
  await snap('tower-rain-final')
  assert.deepEqual(errors,[])
  const mobile=await browser.newPage({viewport:{width:390,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  await mobile.goto(origin+'/?qa',{waitUntil:'domcontentloaded'});await mobile.locator('#app[data-ready=true]').waitFor({timeout:45000})
  await mobile.locator('[data-go=bund]').click()
  assert.equal(await mobile.locator('[data-go=bund]').getAttribute('aria-pressed'),'true')
  await mobile.waitForTimeout(550)
  await mobile.screenshot({path:new URL('mobile-final.png',out).pathname})
  console.log(JSON.stringify({assets:(await state()).assets,traffic:(await state()).traffic,visibility,gl:measured.gl,webErrors:errors,walkDelta:moved.map((x,i)=>x-before[i])}))
}finally{await browser.close()}
