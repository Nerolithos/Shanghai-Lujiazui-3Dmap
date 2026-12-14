// Test real pointer and WASD input against the app. Project a known, dry
// ground point into the current view rather than relying on magic pixels.
import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const url=process.env.MAP_URL||'http://127.0.0.1:5175/'
const folder=new URL('../.test-output/skywalk/',import.meta.url)
await mkdir(folder,{recursive:true})
const errors=[]
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  for(const touch of [false,true]){
    const page=await browser.newPage({viewport:touch?{width:393,height:852}:{width:1440,height:900},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log('error',m.text())}})
    const starting=new URL(url);starting.searchParams.set('qa','1')
    await page.goto(starting.href)
    await page.waitForSelector('#app[data-ready=true]',{timeout:60000})
    await page.waitForSelector('#loader',{state:'hidden'})
    const state=()=>page.evaluate(()=>window.__ljz.state())
    const capture=async name=>page.screenshot({path:new URL(name+'.png',folder).pathname})
    const ui=async name=>page.locator('[data-go='+name+']')[touch?'tap':'click']()
    await ui('atlas')
    const projected=()=>page.evaluate(()=>{
      const {camera}=window.__ljz
      const p=camera.position.clone().set(120,.18,280).project(camera)
      return {x:(p.x+1)*innerWidth*.5,y:(1-p.y)*innerHeight*.5}
    })
    const p=await projected()
    console.log('atlas screen',touch,p)
    if(!touch){
      await page.mouse.move(p.x,p.y);await page.mouse.down()
      await page.mouse.move(p.x+35,p.y+15,{steps:5});await page.mouse.move(p.x,p.y,{steps:5});await page.mouse.up()
      assert.equal((await state()).mode,'atlas')
      await ui('atlas')
      const dest=await projected()
      await page.mouse.click(dest.x,dest.y)
    } else {
      const session=await page.context().newCDPSession(page)
      const gesture=(type,...xs)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:p.y,id}))})
      await gesture('touchStart',p.x);await gesture('touchMove',p.x+40);await gesture('touchMove',p.x);await gesture('touchEnd')
      assert.equal((await state()).mode,'atlas')
      await gesture('touchStart',p.x,p.x-55);await gesture('touchMove',p.x,p.x-95);await gesture('touchEnd')
      assert.equal((await state()).mode,'atlas')
      await ui('atlas')
      const dest=await projected()
      await page.touchscreen.tap(dest.x,dest.y)
    }
    const landed=await state()
    console.log('landed',touch,landed.walk)
    assert.equal(landed.mode,'walk')
    assert.ok(Math.hypot(landed.walk[0]-120,landed.walk[1]+280)<(touch?10:2))
    await ui('skywalk')
    const entry=await state()
    assert.equal(entry.position[1],1.83)
    await capture(touch?'mobile':'approach')
    if(!touch) {
      await page.keyboard.down('w')
      await page.waitForFunction(()=>window.__ljz.state().position[1]>4.6,null,{timeout:12000})
      await page.keyboard.up('w')
      const half=await state()
      await capture('steps')
      await page.keyboard.down('w')
      await page.waitForFunction(()=>window.__ljz.state().skywalk?.id==='w48876367',null,{timeout:12000})
      await page.waitForTimeout(400)
      await page.keyboard.up('w')
      const top=await state()
      assert.ok(Math.abs(top.position[1]-10.65)<.02)
      await capture('top')
      await page.keyboard.down('s')
      await page.waitForFunction(()=>window.__ljz.state().position[1]<1.85,null,{timeout:16000})
      await page.waitForTimeout(300)
      await page.keyboard.up('s')
      const bottom=await state()
      console.log('walk heights',entry.position[1],half.position[1],top.position[1],bottom.position[1])
      assert.equal(bottom.position[1],1.83)
      assert.equal(bottom.skywalk,null)
      assert.equal(await page.evaluate(()=>window.__ljz.renderer.getContext().getError()),0)
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
