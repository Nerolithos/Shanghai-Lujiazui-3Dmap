// npm run build && LJZ_URL=http://127.0.0.1:4317 node tests/metro-browser.mjs
// Browser integration only: the QA handle is read for assertions, never used
// to teleport a player, to skip an entrance, or to accelerate a journey.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {stations,lines,destinationsFrom} from '../src/metro-route.js'

const server=process.env.LJZ_URL?null:await createServer({server:{host:'127.0.0.1',port:5279,strictPort:true}})
await server?.listen()
const url=new URL(process.env.LJZ_URL||server.resolvedUrls.local[0])
url.searchParams.set('qa','1')
const out=process.env.LJZ_CAPTURE_DIR||'.test-output/metro-network'
await mkdir(out,{recursive:true})
const errors=[]
// Optional: LJZ_METRO_ROUTE=9:11 runs a specific itinerary without redoing
// the 13 stop exterior sweep; LJZ_METRO_NIGHT=1 tests after-dark legibility.
const route=process.env.LJZ_METRO_ROUTE?.split(':').map(Number)
if(route)assert.ok(route.length===2&&destinationsFrom(route[0]).includes(route[1]))
const variants=process.env.LJZ_MOBILE_ONLY==='1'?[true]:process.env.LJZ_DESKTOP_ONLY==='1'?[false]:[false,true]
let browser
try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']})
  for(const mobile of variants){
    const page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1320,height:816},
      deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text())}})
    await page.goto(url.href)
    await page.waitForSelector('#app[data-ready=true]',{timeout:75000})
    await page.waitForSelector('#loader',{state:'hidden'})
    const prefix=(mobile?'mobile':'desktop')+(route?'-'+route.join('-'):'')
    if(process.env.LJZ_METRO_NIGHT==='1')await page.fill('#time','1260')
    const touch=mobile?await page.context().newCDPSession(page):null
    const snap=async name=>{
      const data=await page.evaluate(()=>{
        const a=window.__ljz,r=a.renderer,s=a.state(),q=a.metro.state()
        return {pos:s.position,xy:s.xy,station:q?.station,phase:q?.phase,s:q?.s,interior:!!a.metro.interior,
          tris:s.triangles,draws:s.draws,gl:r.getContext().getError()}
      })
      console.log(prefix,name,JSON.stringify(data))
      assert.equal(data.gl,0)
      if(data.interior){assert.ok(data.draws<=56);assert.ok(data.tris<=145000)}
      await page.screenshot({path:out+'/'+prefix+'-'+name+'.jpg',quality:88})
      return data
    }
    const press=async id=>mobile?page.locator(id).tap():page.locator(id).click()
    const watch=async (condition,timeout=19000)=>{
      await page.waitForFunction(condition,null,{timeout})
    }
    const walk=async (condition,timeout=19000)=>{
      if(mobile){
        const pad=await page.locator('#touchpad').boundingBox()
        assert.ok(pad)
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',
          touchPoints:[{x:pad.x+pad.width*.5,y:pad.y+9,id:1}]})
      }else{await page.keyboard.down('Shift');await page.keyboard.down('w')}
      try{await watch(condition,timeout)}
      catch(e){await snap('error');throw e}
      finally{if(mobile)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else{await page.keyboard.up('w');await page.keyboard.up('Shift')}}
    }
    const visit=async i=>{
      await press('#metro')
      assert.equal(await page.locator('#metro-picker [data-station]').count(),stations.length)
      await press('#metro-lines [data-line="'+stations[i].line+'"]')
      assert.equal(await page.locator('#metro-picker [data-station]:visible').count(),lines[stations[i].line].stops.length)
      await press('#metro-picker [data-station="'+i+'"]')
      // Allow street details to finish their distance fade after a jump.
      await page.waitForTimeout(430)
      const p=await page.evaluate(()=>window.__ljz.state().xy)
      const a=stations[i]
      assert.ok(Math.hypot(p[0]-a.x,p[1]-a.y)<15,'street arrival '+a.theme)
    }
    const startSamples=()=>page.evaluate(()=>{
      window.__metroTrace=[]
      function next(){
        if(!window.__metroTrace)return
        const a=window.__ljz
        window.__metroTrace.push(a.camera.position.toArray())
        requestAnimationFrame(next)
      }
      next()
    })
    const verifySamples=async ({drop=true}={})=>{
      const xyz=await page.evaluate(()=>{const s=window.__metroTrace;window.__metroTrace=null;return s})
      assert.ok(xyz.length>24)
      const ys=xyz.map(p=>p[1]),delta=xyz.slice(1).map((p,i)=>Math.hypot(...p.map((v,k)=>v-xyz[i][k])))
      assert.ok(Math.max(...delta)<1.75,'teleport / displacement '+Math.max(...delta).toFixed(3))
      assert.ok((ys.at(-1)-ys[0])*(drop?-1:1)>4,'did not traverse the physical staircase')
    }
    if(!mobile&&!route){
      await press('[data-go="atlas"]')
      await watch(()=>window.__ljz.scene.getObjectByName('上海地铁 · 真实入口')?.children.length===13)
      const visible=await page.evaluate(()=>{
        const a=window.__ljz,entrances=a.scene.getObjectByName('上海地铁 · 真实入口')
        return entrances.visible&&entrances.children.every(o=>o.visible&&o.children.length>=2)
      })
      assert.ok(visible,'all thirteen physical street models must remain in the atlas')
      await snap('atlas')
      for(const {i} of stations.filter(a=>a.i!==2)){
        await visit(i)
        await snap('street-'+i)
        await startSamples()
        await walk(()=>window.__ljz.metro.state()?.s>14.6)
        await verifySamples()
        const begin=await snap('stair-'+i)
        assert.equal(begin.station,i)
        await press('[data-go="atlas"]')
        await watch(()=>!window.__ljz.metro.state())
      }
    }
    const [source,dest]=route??(mobile?[1,4]:[2,3])
    await visit(source)
    await snap('01-entrance')
    await startSamples()
    await walk(()=>window.__ljz.metro.state()?.s>25.7)
    await verifySamples()
    await snap('02-concourse')
    await walk(()=>window.__ljz.metro.state()?.s>60.5)
    await snap('03-platform')
    if(mobile||route)await press('[data-destination="'+dest+'"]')
    await walk(()=>window.__ljz.metro.state()?.s>69.3)
    await watch(()=>window.__ljz.metro.state()?.phase==='docked')
    await snap('04-open')
    const panel=await page.locator('#metro-panel').boundingBox(),views=await page.locator('#views').boundingBox()
    assert.ok(panel&&views)
    assert.ok(panel.x+panel.width<=views.x||views.x+views.width<=panel.x||
      panel.y+panel.height<=views.y||views.y+views.height<=panel.y,'metro panel overlaps camera controls')
    assert.equal(await page.locator('#metro-destinations button').count(),destinationsFrom(source).length)
    if(mobile)await press('#metro-action')
    else await walk(()=>window.__ljz.metro.state()?.onboard)
    await watch(()=>window.__ljz.metro.state()?.phase==='riding')
    await watch(()=>window.__ljz.metro.state()?.progress>.17)
    await snap('05-cabin')
    const seq=lines[stations[source].line].stops
    const step=Math.sign(seq.indexOf(dest)-seq.indexOf(source))
    for(let i=seq.indexOf(source)+step;;i+=step){
      const stop=seq[i]
      await page.waitForFunction(d=>{const q=window.__ljz.metro.state();return q?.station===d&&q.phase==='landed'},stop,{timeout:85000})
      if(stop===dest)break
      await snap('06-intermediate-'+stop)
    }
    await snap('07-arrival')
    await press('#metro-action')
    await watch(()=>window.__ljz.metro.state()?.onboard===false)
    await walk(()=>window.__ljz.metro.state()?.s<33)
    await snap('08-exit-hall')
    await startSamples()
    await walk(()=>!window.__ljz.state().local&&window.__ljz.camera.position.y>1.60,22000)
    await verifySamples({drop:false})
    const end=await snap('09-street')
    assert.ok(Math.hypot(end.xy[0]-stations[dest].x,end.xy[1]-stations[dest].y)<20)
    // The return-to-street prompt selects the connecting line, but never
    // teleports into its concourse. Both station exteriors remain walk-ins.
    const transfer=stations.find(a=>a.name===stations[dest].name&&a.line!==stations[dest].line)
    if(transfer){
      await press('#metro')
      assert.equal(await page.locator('#metro-lines [aria-pressed=true]').getAttribute('data-line'),String(transfer.line))
      const gate='#metro-picker [data-station="'+transfer.i+'"]'
      assert.ok(await page.locator(gate).isVisible())
      await press(gate)
      await watch(()=>!window.__ljz.metro.state()&&!window.__ljz.state().local)
      const area=await snap('10-transfer-street')
      assert.ok(Math.hypot(area.xy[0]-transfer.x,area.xy[1]-transfer.y)<15)
      await startSamples()
      await walk(()=>window.__ljz.metro.state()?.s>14.6)
      await verifySamples()
      assert.equal((await snap('11-transfer-steps')).station,transfer.i)
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server?.close()
}
