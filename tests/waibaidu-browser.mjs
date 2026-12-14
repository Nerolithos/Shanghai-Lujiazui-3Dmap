import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {chromium} from 'playwright-core'
const out=new URL('../.test-output/waibaidu/',import.meta.url)
await fs.mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
try {
  const page=await browser.newPage({viewport:{width:1320,height:780},reducedMotion:'reduce'})
  const errors=[]
  await page.routeWebSocket('**/*',()=>{}) // Isolate the screenshots from Vite hot reloads.
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,450))})
  await page.goto((process.env.MAP_URL||'http://127.0.0.1:5183')+'/?qa',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.__ljz,{},{timeout:60000})
  await page.addStyleTag({content:'body *{visibility:hidden!important}#city{visibility:visible!important}'})
  for(const [name,from,to,hour,fov] of [
    ['day',[-34,18,94],[0,3,0],10,45],
    ['inside',[-56,1.68,.15],[-33,3.6,0],13,65],
    ['timber',[-49,1.82,8.4],[-32,3,6.5],11,61],
    ['night',[-33,10,97],[0,3,0],21,46],
  ]){
    await page.evaluate(({from,to,hour,fov})=>{
      const {nav,camera,scene,setTime}=window.__ljz
      const bridge=scene.getObjectByName('外白渡桥｜Waibaidu Bridge')
      if(!bridge)throw Error('Bridge object missing')
      const local=a=>bridge.localToWorld(camera.position.clone().fromArray(a))
      nav.update=()=>{
        camera.position.copy(local(from));camera.lookAt(local(to))
        camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
      }
      setTime(hour)
    },{from,to,hour,fov})
    await page.waitForTimeout(700)
    await page.screenshot({path:new URL(name+'.png',out).pathname})
    const info=await page.evaluate(()=>({gl:window.__ljz.renderer.getContext().getError(),night:window.__ljz.state().night}))
    assert.equal(info.gl,0)
    assert.equal(info.night>.55,hour>=20)
    console.log(name,info)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
