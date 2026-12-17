// npm run build && node tests/scene-budget-browser.mjs
// Optional comparison: pass the previous dist with LJZ_DIST, write its JSON
// via LJZ_REPORT, then run the revised dist with LJZ_BASELINE set to that JSON.
// Do not run other browser stress tests while sampling.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server=await preview({build:{outDir:process.env.LJZ_DIST||'dist'},preview:{
  port:Number(process.env.LJZ_PORT||4298),host:'127.0.0.1',strictPort:true
}})
const baseline=process.env.LJZ_BASELINE?JSON.parse(readFileSync(process.env.LJZ_BASELINE,'utf8')):null
const results={}
let browser
try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?
    ['--enable-gpu','--use-angle=metal']:['--enable-gpu']})
  for(const device of ['desktop','mobile']){
    const mobile=device==='mobile'
    const page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1440,height:900},
      hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.goto(server.resolvedUrls.local[0]+'?qa=1')
    await page.waitForSelector('#app[data-ready=true]',{timeout:75000})
    const resources=await page.evaluate(()=>Object.fromEntries(performance.getEntriesByType('resource')
      .filter(r=>r.decodedBodySize>0).map(({name,decodedBodySize})=>[new URL(name).pathname,decodedBodySize])))
    const bytes=Object.values(resources).reduce((a,b)=>a+b,0)
    const views={}
    for(const mode of ['walk','bund','atlas','tower']){
      await page.evaluate(m=>{
        const app=window.__ljz
        app.setWeather('clear');app.setTime(14);app.go(m,{reset:true})
      },mode)
      await page.waitForTimeout(1800)
      views[mode]=await page.evaluate(()=>new Promise(resolve=>{
        let first=0,prev=0
        const frames=[]
        function tick(t){
          if(!first)first=t
          if(prev)frames.push(t-prev)
          prev=t
          if(t-first<2800){requestAnimationFrame(tick);return}
          frames.sort((a,b)=>a-b)
          const {quality,draws,triangles}=window.__ljz.state()
          resolve({medianMs:+frames[Math.floor(frames.length*.5)].toFixed(2),
            p95Ms:+frames[Math.floor(frames.length*.95)].toFixed(2),
            fps:+(frames.length*1e3/(t-first)).toFixed(1),quality,draws,triangles})
        }
        requestAnimationFrame(tick)
      }))
    }
    results[device]={views,resources,bytes,errors}
    await page.close()
  }
  console.log(JSON.stringify(results,null,2))
  if(process.env.LJZ_REPORT)writeFileSync(process.env.LJZ_REPORT,JSON.stringify(results,null,2)+'\n')
  for(const [device,r] of Object.entries(results)){
    assert.deepEqual(r.errors,[])
    assert.equal(Object.keys(r.resources).filter(s=>/(metro-interior|metro-train|metro-station)-/.test(s)).length,0,
      device+': underground geometry must not be downloaded at street startup')
    if(!baseline)continue
    const b=baseline[device]
    assert.ok(r.bytes<=b.bytes*1.025,device+': boot bytes increased by more than 2.5%')
    for(const [mode,v] of Object.entries(r.views)){
      assert.ok(v.triangles<=b.views[mode].triangles*1.12,device+'/'+mode+': >12% extra visible triangles')
      assert.ok(v.draws<=b.views[mode].draws*1.25,device+'/'+mode+': >25% extra draw calls')
      // Frame timing is recorded, not asserted: it is sensitive to host load.
    }
  }
}finally{
  if(browser)await browser.close()
  await new Promise(r=>server.httpServer.close(r))
}
