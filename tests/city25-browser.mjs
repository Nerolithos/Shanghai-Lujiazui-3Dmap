// MAP_URL=http://127.0.0.1:4173/ node tests/city25-browser.mjs
// Real app, real search and renderer. Camera positions below are relative to
// the selected parcel; the shortened names are only for this proof directory.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {city25Entries} from '../src/city25.js'
const url=new URL(process.env.MAP_URL||'http://127.0.0.1:4173/')
url.searchParams.set('qa','1')
const out=new URL('../.test-output/city25/',import.meta.url)
await mkdir(out,{recursive:true})
const cameras=JSON.parse(await readFile(new URL('city25-cameras.json',import.meta.url)))
const include=process.env.CITY25_IDS?.split(',')
const entries=city25Entries.filter(e=>!include||include.includes(e.build.name))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))))
const records=[]
async function capture(page,entry,view,suffix=''){
  const id=entry.id,name=entry.build.name
  const position=await page.evaluate(({id,view,suffix})=>{
    const q=window.__ljz,b=q.map.buildings.find(a=>a.id===id),h=b.height_m
    const [yaw,d,eyeY,targetFraction,fov,dx=0,dz=0,t=14.4]=view
    const x=b.xy[0]+dx,z=-b.xy[1]+dz,target=[x,h*targetFraction,z]
    const eye=[x+Math.sin(yaw)*d,eyeY,z+Math.cos(yaw)*d]
    q.search.clearSelection();q.setTime(suffix==='-night'?20.35:t)
    q.camera.position.fromArray(eye);q.camera.lookAt(...target);q.camera.fov=fov
    q.camera.updateProjectionMatrix();q.camera.updateMatrixWorld()
    return {eye,target,fov}
  },{id,view,suffix})
  await settle(page)
  const state=await page.evaluate(()=>{
    const q=window.__ljz,{draws,triangles,assets:{city25}}=q.state()
    return {gl:q.renderer.getContext().getError(),draws,triangles,active:city25.activeDetails}
  })
  assert.equal(state.gl,0,id)
  await page.screenshot({path:new URL(name+suffix+'.jpg',out).pathname,type:'jpeg',quality:93})
  records.push({id,name,suffix,...position,...state})
}
async function test(mobile){
  const page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1060,height:846},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)})
  page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log('SHADER',e.text())}})
  await page.goto(url.href)
  await page.locator('#app[data-ready=true]').waitFor({timeout:70000})
  await page.locator('#loader').waitFor({state:'hidden'})
  await page.evaluate(()=>{const q=window.__ljz;q.go('atlas');q.setWeather('clear')})
  await settle(page)
  const atlas=await page.evaluate(()=>{const {draws,triangles,assets:{city25,anchors}}=window.__ljz.state();return {draws,triangles,city25,anchors}})
  console.log(mobile?'Mobile':'Desktop','atlas',atlas.draws,atlas.triangles,atlas.city25.activeDetails)
  assert.equal(atlas.city25.items.length,25)
  assert.equal(atlas.anchors,4)
  assert.ok(atlas.city25.activeDetails>0,'western façades retain relief in the atlas')
  for(const entry of entries){
    const {id,name,build}=entry
    await page.locator('#map-search').fill(name)
    const row=page.locator('.lz-hit').first()
    await row.click({timeout:5000})
    await settle(page)
    const got=await page.evaluate(()=>{
      const q=window.__ljz,selected=q.search.getSelection()
      return {id:selected?.id,mode:q.state().mode,parts:q.scene.getObjectByName('Search • selection').children.length,gl:q.renderer.getContext().getError()}
    })
    if(got.id!==id){console.log('SEARCH_FAIL',name,id,got.id);errors.push('Search '+name+' → '+got.id)}
    else{
      assert.equal(got.mode,'focus');assert.ok(got.parts>0)
      assert.equal(got.gl,0,id)
    }
    if(mobile)continue
    const mask=await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
    const view=cameras[build.name]
    await capture(page,entry,view.day)
    if(view.night)await capture(page,entry,view.night,'-night')
    if(view.street)await capture(page,entry,view.street,'-street')
    await mask.evaluate(el=>el.remove())
    console.log(name,id,'·',got.parts)
  }
  await page.close()
  assert.deepEqual(errors,[])
}
async function gallery(names,suffix,caption,batch){
  const page=await browser.newPage({viewport:{width:1500,height:760}})
  const imgs=[]
  for(const key of names){
    const e=city25Entries.find(e=>e.build.name===key)
    const bytes=await readFile(new URL(key+suffix+'.jpg',out))
    imgs.push('<figure><img src="data:image/jpeg;base64,'+bytes.toString('base64')+'"><figcaption>'+e.name+'</figcaption></figure>')
  }
  if(batch===3){
    for(const [k,caption] of [['icbc','工银大厦 · 屋顶'],['insurance','中国保险大厦 · 雨棚']]){
      const bytes=await readFile(new URL(k+'-street.jpg',out))
      imgs.push('<figure><img src="data:image/jpeg;base64,'+bytes.toString('base64')+'"><figcaption>'+caption+'</figcaption></figure>')
    }
  }
  await page.setContent('<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{background:#eeeae1;color:#232d33;font:20px system-ui,sans-serif;margin:0;padding:21px 28px}h1{margin:0 0 18px;font:600 30px "Songti SC",serif;letter-spacing:.06em}main{display:grid;grid-template-columns:repeat(3,1fr);gap:13px}figure{margin:0;background:#fefdf7}img{width:100%;display:block}figcaption{padding:7px 11px}footer{margin-top:15px;color:#5c6869;font-size:15px}</style><h1>'+caption+'</h1><main>'+imgs.join('')+'</main><footer>上海 · 黄浦江两岸　|　浏览器实景渲染　·　地图数据 © OpenStreetMap contributors</footer>')
  await page.screenshot({path:new URL('Shanghai-'+batch+'.jpg',out).pathname,type:'jpeg',quality:92,fullPage:true})
  await page.close()
}
try{
  if(!process.env.CITY25_GALLERY_ONLY){
    await test(false)
    if(!process.env.CITY25_DESKTOP_ONLY)await test(true)
    const path=new URL('views.json',out)
    const prior=include&&process.env.CITY25_MERGE?JSON.parse(await readFile(path,'utf8')).filter(e=>!include.includes(e.name)):[]
    await writeFile(path,JSON.stringify([...prior,...records],null,2))
  }
  if(!include||process.env.CITY25_MERGE){
    const ordered=['astor','signal','mosque','sansui','yangshan','wanhua','stage','fosun','chen','aquarium','ifc','apple','shipyard','pier','insurance','cfic','jasper','taiping','seng','times','icbc','life','chartered','regent','world']
    for(const [j,first] of [0,9,18].entries())await gallery(ordered.slice(first,first+9),'',['江岸与豫园','商业与日常','金融街的轮廓'][j],j+1)
    for(const [suffix,title] of [['night','夜景'],['street','街道与屋顶']]){
      const group=ordered.filter(x=>cameras[x][suffix])
      if(group.length)await gallery(group,'-'+suffix,title,suffix)
    }
  }
}finally{await browser.close()}
