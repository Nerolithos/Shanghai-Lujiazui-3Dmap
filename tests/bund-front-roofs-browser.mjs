import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const out=new URL('../.test-output/bund-twelve-roofs/',import.meta.url)
await mkdir(out,{recursive:true})
const url=process.env.MAP_URL||'http://127.0.0.1:4210'
const addresses=['1','2','3','12','13','14','17','19','20','23','32','33']
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
const captures=[]
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
async function verify(page,shoot) {
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',x=>{if(x.type()==='error')errors.push(x.text())})
  await page.goto(url+'/?qa=1')
  await page.waitForSelector('#app[data-ready=true]',{timeout:65000})
  await page.waitForSelector('#loader',{state:'hidden',timeout:15000})
  const stats=await page.evaluate(()=>window.__ljz.state().assets)
  assert.equal(stats.waterfront.heritage,25)
  assert.equal(stats.waterfront.independentRoofs,12)
  assert.equal(stats.buildings,2704)
  for(const n of (shoot?addresses:['12','19','32','33'])){
    await page.locator('#map-search').fill('外滩'+n+'号')
    await page.locator('.lz-hit').first().click()
    await settle(page)
    assert.equal(await page.evaluate(()=>window.__ljz.search.getSelection().address),n)
    if(!shoot)continue
    const info=await page.evaluate(n=>{
      const q=window.__ljz,m=q.map.buildings.find(b=>b.address===n)
      q.search.clearSelection();q.nav.update=()=>{}
      q.setTime(14.2)
      const hull=[m.outline,...(m.other_outlines||[]).map(o=>o.outline)].flat()
      const x=hull.map(p=>p[0]),y=hull.map(p=>p[1])
      const cx=(Math.min(...x)+Math.max(...x))/2,cy=(Math.min(...y)+Math.max(...y))/2
      const size=Math.max(Math.max(...x)-Math.min(...x),Math.max(...y)-Math.min(...y),26)
      const [nx,ny]=m.facadeNormal
      const z=m.height_m*.77
      q.camera.position.set(cx+nx*size*.54+ny*size*.34,z+size*1.01,-cy-ny*size*.54+nx*size*.34)
      q.camera.lookAt(cx,z*.96,-cy)
      q.camera.fov=51
      if(n==='23'){
        q.camera.position.set(-1395,111,-403)
        q.camera.lookAt(-1441,46,-450)
        q.camera.fov=44
      }
      q.camera.updateProjectionMatrix()
      return {name:m.name,size}
    },n)
    const style=await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
    await settle(page)
    await page.screenshot({path:new URL('Bund-'+n+'.jpg',out).pathname,type:'jpeg',quality:89})
    const gl=await page.evaluate(()=>window.__ljz.renderer.getContext().getError())
    assert.equal(gl,0)
    captures.push({n,...info})
    await style.evaluate(e=>e.remove())
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try{
  await verify(await browser.newPage({viewport:{width:1000,height:760},reducedMotion:'reduce'}),true)
  await verify(await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),false)
  const gallery=await browser.newPage({viewport:{width:1560,height:1270}})
  const sections=[]
  for(const {n,name} of captures){
    const jpg=await readFile(new URL('Bund-'+n+'.jpg',out))
    sections.push(`<figure><img src="data:image/jpeg;base64,${jpg.toString('base64')}" alt=""><figcaption><b>${n}</b>${name}</figcaption></figure>`)
  }
  await gallery.setContent(`<!doctype html><meta charset=utf-8><style>
  *{box-sizing:border-box}body{padding:30px 38px;margin:0;background:#e8ebe4;color:#19352f;font:18px system-ui,sans-serif}
  h1{font-size:35px;letter-spacing:.065em;margin:0 0 8px;font-weight:610}p{margin:0 0 23px;color:#516864}
  main{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}figure{margin:0;background:#f8f8ed}
  img{width:100%;height:350px;object-fit:cover;display:block}figcaption{padding:11px 10px;font-size:16px}
  b{font-size:14px;color:#416b60;border-right:1px solid #c3cfc5;margin-right:10px;padding-right:10px}small{display:block;margin-top:20px;color:#506961}</style>
  <h1>外滩屋顶・十二栋</h1><p>浦江两岸三维地图 · 网页实机俯视</p><main>${sections.join('')}</main><small>地图底图 © OpenStreetMap contributors · 屋顶为参考照片重建</small>`)
  await gallery.screenshot({path:new URL('Bund-Twelve-Roofs.jpg',out).pathname,type:'jpeg',quality:92,fullPage:true})
  console.log(JSON.stringify(captures))
}finally{await browser.close()}
