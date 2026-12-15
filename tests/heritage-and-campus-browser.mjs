import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const url=process.env.MAP_URL||'http://127.0.0.1:4210',out=new URL('../.test-output/campus-and-heritage/',import.meta.url)
await mkdir(out,{recursive:true})
const presets=[
  {file:'school',term:'东昌中学',id:'w1427522331',title:'东昌中学 · 校门与校舍',eye:[937,32,-32],target:[958,7,34],fov:54},
  {file:'track',term:'栖霞路34号',id:'w1427522331',title:'东昌中学 · 跑道与足球场',eye:[1130,129,204],target:[1021,5,90],fov:53},
  {file:'ftc',term:'九江路69号',id:'w380339956',title:'外滩 FTC · 古象大楼',eye:[-1555.7,6,-233],target:[-1553.25745,13,-215.76],fov:95},
  {file:'trinity',term:'圣三一大教堂',id:'w292718778',title:'圣三一堂',eye:[-1717,46,-52.25],target:[-1782,17,-106],fov:53},
  {file:'union',term:'新天安堂',id:'w11636804',title:'原新天安堂',eye:[-1599.25,25,-902.25],target:[-1588,14,-846],fov:52},
  {file:'joseph',term:'洋泾浜天主堂',id:'w446934320',title:'若瑟堂（洋泾浜天主堂）',eye:[-1365,36,569],target:[-1416,13,539],fov:53},
]
const cameras=process.env.PLACE_CAMERAS&&JSON.parse(process.env.PLACE_CAMERAS)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
try{
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1050,height:800},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',x=>{if(x.type()==='error')errors.push(x.text())})
    await page.goto(url+'/?qa=1')
    await page.waitForSelector('#app[data-ready=true]',{timeout:65000})
    await page.waitForSelector('#loader',{state:'hidden'})
    for(const v of presets){
      await page.locator('#map-search').fill(v.term)
      await page.locator('.lz-hit').first().click()
      await settle(page)
      const checked=await page.evaluate(()=>{
        const q=window.__ljz
        return {id:q.search.getSelection()?.id,mode:q.state().mode,
          parts:q.scene.getObjectByName('Search • selection').children.length,gl:q.renderer.getContext().getError()}
      })
      assert.equal(checked.id,v.id,v.term);assert.equal(checked.mode,'focus');assert.ok(checked.parts>0);assert.equal(checked.gl,0)
      if(mobile)continue
      const view=cameras?.[v.file]
      await page.evaluate(({eye,target,fov})=>{
        const q=window.__ljz
        q.search.clearSelection();q.setTime(14.1)
        q.nav.update=()=>{}
        if(eye){q.camera.position.fromArray(eye);q.camera.lookAt(...target);q.camera.fov=fov}
        q.camera.updateProjectionMatrix()
      },{eye:view?.[0]||v.eye,target:view?.[1]||v.target,fov:view?.[2]||v.fov})
      const style=await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
      await settle(page)
      await page.screenshot({path:new URL(v.file+'.jpg',out).pathname,type:'jpeg',quality:89})
      await style.evaluate(x=>x.remove())
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  const page=await browser.newPage({viewport:{width:1450,height:1640}})
  const children=[]
  for(const v of presets){
    const b=await readFile(new URL(v.file+'.jpg',out))
    children.push(`<figure><img alt="" src="data:image/jpeg;base64,${b.toString('base64')}"><figcaption>${v.title}</figcaption></figure>`)
  }
  await page.setContent(`<!doctype html><meta charset=utf-8><style>
  *{box-sizing:border-box}body{margin:0;background:#e8ece5;color:#18382f;padding:31px 42px;font:19px system-ui,sans-serif}
  h1{font-size:36px;margin:0 0 8px;letter-spacing:.06em}p,small{color:#456359}p{margin:0 0 19px}
  main{display:grid;grid-template-columns:1fr 1fr;gap:15px}figure{margin:0;background:#f9f9f2}
  img{width:100%;height:470px;object-fit:cover;display:block}figcaption{padding:11px 13px}
  small{display:block;margin-top:15px}</style><h1>浦江两岸・街区细化</h1><p>东昌中学 · 外滩 FTC · 三座教堂</p>
  <main>${children.join('')}</main><small>网页实机 · 地图数据 © OpenStreetMap contributors</small>`)
  await page.screenshot({path:new URL('Campus-and-Bund-Heritage.jpg',out).pathname,type:'jpeg',quality:92,fullPage:true})
  console.log('Six captures; desktop and simulated touch search, geometry selection and WebGL passed.')
}finally{await browser.close()}
