import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {puxiEntries} from '../src/waterfront.js'
const root=new URL('../.test-output/puxi-22/',import.meta.url)
await mkdir(root,{recursive:true})
const cameraFile=new URL('puxi-twenty-two-cameras.json',import.meta.url)
const views=JSON.parse(await readFile(cameraFile,'utf8'))
const url=new URL(process.env.MAP_URL||'http://127.0.0.1:4210/')
url.searchParams.set('qa','1')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
const targets=process.env.PUXI_IDS?.split(',').filter(Boolean)
const entries=targets?puxiEntries.filter(x=>targets.includes(x.id)):puxiEntries
const shot=async(page,id)=>{
  await settle(page)
  await page.screenshot({path:new URL(id+'.jpg',root).pathname,type:'jpeg',quality:90})
}
try{
  for(const mobile of process.env.PUXI_GALLERY_ONLY?[]:[false,true]){
    const errors=[],page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1100,height:780},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.goto(url.href)
    await page.waitForSelector('#app[data-ready=true]',{timeout:65000})
    await page.waitForSelector('#loader',{state:'hidden'})
    await settle(page)
    const sample=()=>page.evaluate(()=>{
      const {draws,triangles,quality}=window.__ljz.state()
      return {draws,triangles,quality}
    })
    const initial=await sample()
    console.log(mobile?'mobile initial':'desktop initial',initial)
    for(const place of ['bund','atlas']){
      await page.evaluate(place=>window.__ljz.go(place),place)
      await settle(page)
      console.log(mobile?'mobile':'desktop',place,await sample())
    }
    for(const {id,name} of entries){
      await page.locator('#map-search').fill(name)
      await page.locator('.lz-hit').first().click()
      await settle(page)
      const check=await page.evaluate(()=>{
        const q=window.__ljz
        return {id:q.search.getSelection()?.id,mode:q.state().mode,gl:q.renderer.getContext().getError(),
          draws:q.renderer.info.render.calls,highlight:q.scene.getObjectByName('Search • selection').children.length}
      })
      assert.equal(check.id,id,name);assert.equal(check.mode,'focus')
      assert.equal(check.gl,0,name);assert.ok(check.highlight>0,name)
      console.log(mobile?'mobile':'desktop',id,name,check.draws)
      if(!mobile){
        const style=await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
        const view=views[id]
        await page.evaluate(view=>{
          const q=window.__ljz
          q.search.clearSelection();q.setTime(view?.time??14.2)
          if(view){q.nav.update=()=>{};q.camera.position.fromArray(view.eye);q.camera.lookAt(...view.target);q.camera.fov=view.fov;q.camera.updateProjectionMatrix()}
        },view)
        await shot(page,id)
        if(view?.alternate){
          await page.evaluate(v=>{const q=window.__ljz;q.setTime(v.time??14.2);q.camera.position.fromArray(v.eye);q.camera.lookAt(...v.target);q.camera.fov=v.fov;q.camera.updateProjectionMatrix()},view.alternate)
          await shot(page,id+'-alternate')
        }
        await style.evaluate(e=>e.remove())
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  if(!targets){
    const proof=await browser.newPage({viewport:{width:1500,height:1000}})
    const sheets=[entries.slice(0,2),...Array.from({length:4},(_,i)=>entries.slice(2+i*5,7+i*5))]
    for(let i=0;i<sheets.length;i++){
      const imgs=[]
      for(const {id,name} of sheets[i])for(const suffix of i===0?['','-alternate']:['']){
        const file=await readFile(new URL(id+suffix+'.jpg',root)).catch(()=>null)
        if(file)imgs.push(`<figure><img src="data:image/jpeg;base64,${file.toString('base64')}"><figcaption>${name}${suffix?' · 第二视角':''}</figcaption></figure>`)
      }
      await proof.setContent(`<!doctype html><meta charset=utf-8><style>
      *{box-sizing:border-box}body{background:#eeece5;color:#272b26;margin:0;padding:30px 38px;font:19px system-ui,sans-serif}
      h1{margin:0 0 15px;font-size:31px;letter-spacing:.04em}main{display:grid;grid-template-columns:repeat(${i===0?2:3},1fr);gap:13px}
      figure{background:#fffdf7;margin:0}img{width:100%;height:auto;aspect-ratio:1100/780;display:block}
      figcaption{padding:8px 12px}footer{margin-top:18px;font-size:15px;color:#5c665e}
      </style><h1>浦西 · ${i===0?'南京东路两处地标':'建筑细化  ／  '+i}</h1>
      <main>${imgs.join('')}</main><footer>本地网页实机　·　地图数据 © OpenStreetMap contributors</footer>`)
      await proof.screenshot({path:new URL('Puxi-'+i+'.jpg',root).pathname,fullPage:true,type:'jpeg',quality:92})
    }
  }
}finally{await browser.close()}
