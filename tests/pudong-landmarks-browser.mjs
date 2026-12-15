import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const root=process.env.MAP_URL||'http://127.0.0.1:4190'
const out=new URL('../.test-output/pudong-landmarks/',import.meta.url)
await mkdir(out,{recursive:true})
const city=[
  {name:'浦东发展银行大厦',id:'w525709287',file:'spdb',angles:[124,232],shot:[[817,72,221],[679,90,45],48]},
  {name:'上海信息大楼',id:'w164972435',file:'information',angles:[140,330],shot:[[790,100,286],[547,139,-3],52]},
  {name:'中银大厦',id:'w164957811',file:'boc',angles:[122,292],shot:[[-71.13,90,-113.23],[-148,112,-330],63]},
  {name:'交银金融大厦',id:'w164971470',file:'bocom',angles:[107,275],shot:[[207,138,-323],[-103,131,-421],53]},
]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})

async function run(options, label) {
  const page=await browser.newPage({...options,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(root+'/?qa=1')
  await page.locator('#app[data-ready=true]').waitFor({timeout:45000})
  const afterFrames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const initial=await page.evaluate(()=>window.__ljz.state().assets.pudong)
  assert.deepEqual(initial.slice(0,4).map(e=>e.id),city.map(e=>e.id))
  let mask
  let maxDraws=0,maxTriangles=0
  for(const target of city){
    const field=page.locator('#search input')
    await field.fill(target.name)
    await page.locator('[role=option]').filter({hasText:target.name}).first().click()
    await afterFrames()
    const highlighted=await page.evaluate(({name,id})=>{
      const q=window.__ljz, stats=q.state()
      const pick=q.scene.getObjectByName('Search • selection')
      const detail=q.scene.getObjectByProperty('name','Pudong · individually crafted landmarks')
      return {selection:stats.selection,faces:pick.children.length,items:detail.children.filter(x=>x.userData.osmId===id).length}
    },target)
    assert.equal(highlighted.selection,target.name)
    assert.ok(highlighted.faces>0)
    assert.equal(highlighted.items,1)
    if(label!=='desktop'){
      const gl=await page.evaluate(()=>window.__ljz.renderer.getContext().getError())
      assert.equal(gl,0)
      continue
    }
    await page.evaluate(()=>window.__ljz.search.clearSelection())
    for(const [i,bearing] of target.angles.entries()){
      await page.evaluate(({id,bearing,i,shot})=>{
        const q=window.__ljz, r=q.map.buildings.find(b=>b.id===id)
        q.setTime(i?20.2:13.5)
        q.nav.update=()=>{}
        const a=bearing*Math.PI/180,d=r.height_m*(i?1.50:1.28)
        const [x,z]=[r.xy[0],-r.xy[1]]
        q.camera.position.set(x+d*Math.sin(a),r.height_m*(i?.67:.34),z-d*Math.cos(a))
        q.camera.lookAt(x,r.height_m*.50,z)
        q.camera.fov=55
        if(!i&&shot){
          q.camera.position.fromArray(shot[0])
          q.camera.lookAt(...shot[1])
          q.camera.fov=shot[2]
        }
        q.camera.updateProjectionMatrix()
      },{id:target.id,bearing,i,shot:target.shot})
      await afterFrames()
      mask=await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
      await page.screenshot({path:new URL(target.file+(i?'-night':'-day')+'.jpg',out).pathname,quality:91,type:'jpeg'})
      await mask.evaluate(el=>el.remove())
      const state=await page.evaluate(()=>{
        const q=window.__ljz
        const {draws,triangles}=q.state()
        return {draws,triangles,gl:q.renderer.getContext().getError()}
      })
      assert.equal(state.gl,0)
      assert.ok(state.draws<360,'draw budget: '+state.draws)
      maxDraws=Math.max(maxDraws,state.draws);maxTriangles=Math.max(maxTriangles,state.triangles)
    }
  }
  assert.deepEqual(errors,[])
  console.log(label,JSON.stringify({initial,maxDraws,maxTriangles}))
  await page.close()
}

async function contactSheet(){
  const page=await browser.newPage({viewport:{width:1400,height:1580}})
  const blocks=[]
  for(const {name,file} of city){
    const bytes=await readFile(new URL(file+'-day.jpg',out))
    blocks.push(`<figure><img src="data:image/jpeg;base64,${bytes.toString('base64')}" alt="${name}"><figcaption>${name}</figcaption></figure>`)
  }
  await page.setContent(`<!doctype html><html lang="zh-Hans"><meta charset="utf-8">
  <style>*{box-sizing:border-box}body{margin:0;padding:35px 44px;background:#ebece7;color:#202c2d;font:17px system-ui,sans-serif}
  h1{font-weight:600;letter-spacing:.06em;font-size:33px;margin:0 0 8px}p{color:#536568;margin:0 0 23px}
  main{display:grid;grid-template-columns:1fr 1fr;gap:22px}figure{margin:0;background:#f9f9f4}
  img{width:100%;height:650px;object-fit:cover;display:block}figcaption{border-top:1px solid #bbc9c7;padding:13px 16px;font-size:19px;letter-spacing:.06em}</style>
  <h1>陆家嘴・四栋独立精修</h1><p>上海三维地图 · 本地实机截图</p><main>${blocks.join('')}</main></html>`)
  await page.screenshot({path:new URL('Pudong-Landmarks.jpg',out).pathname,quality:92,type:'jpeg',fullPage:true})
  await page.close()
}

try{
  await run({viewport:{width:1050,height:1000}},'desktop')
  await run({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true},'touch')
  await contactSheet()
}finally{await browser.close()}
