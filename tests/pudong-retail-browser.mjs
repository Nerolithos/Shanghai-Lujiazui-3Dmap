import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const url=process.env.MAP_URL||'http://127.0.0.1:4210'
const dest=new URL('../.test-output/pudong-retail/',import.meta.url)
await mkdir(dest,{recursive:true})
const profiles=[
  {title:'上海环球金融中心 · 塔身',id:'w10691100',file:'swfc',eye:[-185,323,-270],target:[242,254,102],fov:55},
  {title:'环球金融中心 · 商场入口',id:'w10691100',file:'swfc-retail',eye:[198,7,62],target:[222,7,66],fov:61},
  {title:'正大广场 · 陆家嘴一侧',id:'w40779113',file:'superbrand-east',eye:[-392,19,-306],target:[-452,19,-215],fov:60},
  {title:'正大广场 · 滨江一侧',id:'w40779113',file:'superbrand-west',eye:[-742,10,-119],target:[-638,21,-118],fov:53},
  {title:'中国平安金融大厦 · 塔身',id:'w520990201',file:'pingan',eye:[-520,120,-320],target:[-238,100,-447],fov:51},
  {title:'中国平安金融大厦 · 柱廊',id:'w520990201',file:'pingan-base',eye:[-312,17,-501],target:[-263,16,-470],fov:49},
]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
const faults=page=>{
  const out=[]
  page.on('pageerror',e=>out.push(e.message))
  page.on('console',m=>{if(m.type()==='error')out.push(m.text())})
  return out
}
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
async function wait(page){
  await page.goto(url+'/?qa=1')
  await page.locator('#app[data-ready=true]').waitFor({timeout:55000})
  await page.locator('#loader').waitFor({state:'hidden',timeout:15000})
}
async function audit(page) {
  await page.locator('[data-go=swfc]').click()
  await settle(page)
  const inspect=()=>page.evaluate(()=>{
    const q=window.__ljz, group=q.scene.getObjectByName('Pudong · individually crafted landmarks')
    const swfc=group.children.find(e=>e.userData.osmId==='w10691100')
    return {height:q.state().position[1],tower:swfc.viewpointHide.visible,retail:swfc.podium.visible}
  })
  assert.deepEqual(await inspect(),{height:474,tower:false,retail:true})
  await page.locator('[data-go=walk]').click()
  assert.deepEqual(await inspect(),{height:1.83,tower:true,retail:true})
  await page.evaluate(()=>window.__ljz.nav.go('atlas'))
  for(const [term,name] of [
    ['上海环球金融中心','上海环球金融中心'],['正大广场','正大广场'],['平安金融大厦','中国平安金融大厦'],
  ]){
    await page.locator('#map-search').fill(term)
    await page.locator('.lz-hit').filter({hasText:name}).first().click()
    await settle(page)
    const state=await page.evaluate(()=>{
      const q=window.__ljz
      return {name:q.state().selection,mode:q.state().mode,gl:q.renderer.getContext().getError(),
        picks:q.scene.getObjectByName('Search • selection').children.length}
    })
    assert.equal(state.name,name)
    assert.equal(state.mode,'focus')
    assert.ok(state.picks>0)
    assert.equal(state.gl,0)
  }
}
async function shoot(page, entry, night=false){
  await page.evaluate(({eye,target,fov,night})=>{
    const q=window.__ljz
    q.search.clearSelection()
    q.nav.update=()=>{}
    q.setTime(night?20.3:13.7)
    q.camera.position.fromArray(eye);q.camera.lookAt(...target)
    q.camera.fov=fov;q.camera.updateProjectionMatrix()
  },{...entry,night})
  await settle(page)
  await page.screenshot({path:new URL(entry.file+(night?'-night':'')+'.jpg',dest).pathname,type:'jpeg',quality:91})
  const state=await page.evaluate(()=>{
    const {state,renderer}=window.__ljz
    return {draws:state().draws,triangles:state().triangles,gl:renderer.getContext().getError()}
  })
  assert.equal(state.gl,0)
  return state
}
async function makeSheet(){
  const page=await browser.newPage({viewport:{width:1472,height:1610}})
  const blocks=[]
  for(const p of profiles){
    const bytes=await readFile(new URL(p.file+'.jpg',dest))
    blocks.push(`<figure><img src="data:image/jpeg;base64,${bytes.toString('base64')}" alt=""><figcaption>${p.title}</figcaption></figure>`)
  }
  await page.setContent(`<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;padding:32px 43px;background:#eceee9;color:#183133;font:17px system-ui,sans-serif}
  h1{font-weight:600;letter-spacing:.05em;font-size:32px;margin:0 0 7px}p{color:#536568;margin:0 0 21px}
  main{display:grid;grid-template-columns:1fr 1fr;gap:18px}figure{margin:0;background:#f8f9f4}
  img{width:100%;height:432px;object-fit:cover;display:block}figcaption{border-top:1px solid #bdd0cb;padding:11px 15px;font-size:18px;letter-spacing:.045em}
  </style><h1>浦东・三处地标独立精修</h1><p>上海三维地图 · 本地实机截图</p><main>${blocks.join('')}</main></html>`)
  await page.screenshot({path:new URL('Pudong-Retail-and-Landmarks.jpg',dest).pathname,type:'jpeg',quality:93,fullPage:true})
  await page.close()
}
try{
  let page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'})
  let errors=faults(page)
  await wait(page)
  await audit(page)
  await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
  for(const p of profiles){console.log(p.file,await shoot(page,p));await shoot(page,p,true)}
  assert.deepEqual(errors,[])
  await page.close()
  page=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  errors=faults(page)
  await wait(page)
  await audit(page)
  assert.deepEqual(errors,[])
  await page.close()
  await makeSheet()
}finally{await browser.close()}
