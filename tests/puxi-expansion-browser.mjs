// Example: LJZ_DIST=/tmp/ljz-puxi-final node tests/puxi-expansion-browser.mjs
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {preview} from 'vite'

const server=process.env.LJZ_URL?null:await preview({build:{outDir:process.env.LJZ_DIST||'dist'},preview:{port:5290,host:'127.0.0.1',strictPort:true}})
const url=new URL(process.env.LJZ_URL||server.resolvedUrls.local[0])
url.searchParams.set('qa','1')
const out=process.env.LJZ_CAPTURE_DIR||'.test-output/puxi-expansion'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']})
const landmarks=[['七重天','w160895636'],['永安百货','w51317420'],['先施','w490267531'],['第一食品','w490266387'],['第一百货','w490270437']]
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1400,height:900},
      deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.goto(url.href)
    await page.waitForSelector('#app[data-ready=true]',{timeout:75000})
    await page.waitForSelector('#loader',{state:'hidden'})
    const gl=()=>page.evaluate(()=>window.__ljz.renderer.getContext().getError())
    const snap=name=>page.screenshot({path:out+'/'+(mobile?'mobile-':'desktop-')+name+'.jpg',type:'jpeg',quality:86})
    await page.locator('[data-go="atlas"]').click()
    await page.waitForTimeout(160)
    const frame=await page.evaluate(()=>{
      const a=window.__ljz,base=a.scene.getObjectByName('Two banks · shared physical base')
      const lands=a.scene.getObjectByName('浦西西拓 · 公共绿地和人行路径')
      const m=base?.getObjectByName('Map foundation bottom')
      m?.geometry.computeBoundingBox()
      const b=m?.geometry.boundingBox
      return {terrain:b?[b.min.x,b.max.x,m.position.y]:null,lands:lands?.children.length,mode:a.state().mode}
    })
    assert.equal(frame.mode,'atlas')
    assert.ok(frame.terrain&&Math.abs(frame.terrain[0]+3115.2226)<.01&&Math.abs(frame.terrain[1]-1095.5676)<.01&&frame.terrain[2]===-15)
    assert.ok(frame.lands>1)
    assert.equal(await gl(),0)
    await snap('atlas')
    const plot=await page.evaluate(()=>{
      const {map,camera}=window.__ljz
      const r=map.roads.find(r=>r.id==='w27041875')
      const near=r.points.findLast(x=>x[0]>-2850)
      const at=camera.position.clone().set(near[0],0,-near[1]).project(camera)
      return {x:(at.x+1)*innerWidth*.5,y:(1-at.y)*innerHeight*.5,near}
    })
    if(mobile)await page.touchscreen.tap(plot.x,plot.y)
    else await page.mouse.click(plot.x,plot.y)
    await page.waitForFunction(()=>window.__ljz.state().mode==='walk')
    const walk=await page.evaluate(()=>window.__ljz.state().xy)
    assert.ok(walk[0]<-2600)
    assert.ok(Math.hypot(walk[0]-plot.near[0],walk[1]-plot.near[1])<15)
    await snap('street-arrival')
    const f=page.locator('#map-search')
    await f.fill('南京路步行街')
    await page.locator('.lz-hit').first().click()
    const road=await page.evaluate(()=>{
      const a=window.__ljz,r=a.search.getSelection()
      return {name:r.name,parts:r.roads.length,outline:a.scene.getObjectByName('Search • selection').children.length}
    })
    assert.equal(road.name,'南京路步行街');assert.equal(road.parts,4);assert.ok(road.outline>0)
    await f.fill('世纪广场')
    await page.locator('.lz-hit').first().click()
    const square=await page.evaluate(()=>{
      const a=window.__ljz;const model=a.square
      return {kind:a.search.getSelection()?.kind,stats:model.userData.stats,siteWalls:a.map.siteWalls.filter(w=>w.id.startsWith('century'))}
    })
    assert.equal(square.kind,'place')
    assert.ok(square.stats.triangles>8500&&square.stats.triangles<30000&&square.stats.draws<=9)
    assert.ok(square.stats.trees>8)
    assert.ok(square.siteWalls.some(w=>w.id==='century-kaleidoscope'&&w.height_m===23.9))
    assert.equal(await gl(),0)
    await snap('century-square')
    for(const [name,id] of landmarks){
      await f.fill(name)
      await page.locator('.lz-hit').first().click()
      const r=await page.evaluate(()=>window.__ljz.search.getSelection()?.id)
      assert.equal(r,id,name)
      assert.equal(await gl(),0)
    }
    await page.evaluate(()=>{const a=window.__ljz;a.setTime(21);a.setWeather('clear')})
    await page.waitForTimeout(180)
    await snap('department-store-night')
    assert.equal(await page.evaluate(()=>window.__ljz.promenade.replaced.size),5)
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{
  await browser.close()
  if(server)await new Promise(r=>server.httpServer.close(r))
}
