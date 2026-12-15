import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {pudongLandmarks} from '../src/pudong-landmarks.js'

const preview=process.env.MAP_URL||'http://127.0.0.1:4210'
const out=new URL('../.test-output/nine-landmarks/',import.meta.url)
await mkdir(out,{recursive:true})
// Fixed world-coordinate cameras can be overridden without changing any map data.
const views=[
  ['w165792123','上海中心大厦','tower',[-495,390,652],[74,316,216],58],
  ['w376075961','金茂大厦','jinmao',null,null,52],
  ['w803292747','浦东美术馆','museum',[-921,18,-323],[-849,15,-304],45],
  ['w164968674','国金中心南塔','ifc-south',[-593,121,-295],[-351,126,-120],53],
  ['w423304682','国金中心北塔','ifc-north',[-455,130,-402],[-257,130,-177],53],
  ['r12980923','上海银行大厦','shanghai-bank',[95,125,-215],[-22,126,-485],53],
  ['w164970992','震旦国际大楼','aurora',[-720,103,148],[-499,91,107],54],
  ['w520990202','花旗集团大厦','citi',[-583,90,360],[-442,90,187],57],
  ['w1274074066','上海证券大厦','exchange',[513,68,-36],[599,57,-84],69],
]
const override=process.env.NINE_CAMERAS&&JSON.parse(process.env.NINE_CAMERAS)
test('nine landmark exteriors, four decks and west landscape in production Chrome',async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
  try{
    const page=await browser.newPage({viewport:{width:970,height:860},reducedMotion:'reduce'})
    const faults=[]
    page.on('pageerror',x=>faults.push(x.message))
    page.on('console',x=>{if(x.type()==='error')faults.push(x.text())})
    await page.goto(preview+'/?qa=1')
    await page.waitForSelector('#app[data-ready=true]',{timeout:60000})
    await page.waitForSelector('#loader',{state:'hidden',timeout:10000})
    for(const [site,height] of [['tower',561],['jinmao',340.1],['swfc',474],['pearl',351]]){
      await page.locator('[data-go='+site+']').click()
      assert.equal(await page.evaluate(()=>window.__ljz.state().position[1]),height)
      if(site==='tower'||site==='jinmao'){
        const id=site==='tower'?'w165792123':'w376075961'
        assert.equal(await page.evaluate(id=>window.__ljz.scene.getObjectByName('Pudong · individually crafted landmarks').children.find(x=>x.userData.osmId===id).visible,id),false)
      }
    }
    await page.locator('[data-go=walk]').click()
    const start=await page.evaluate(()=>window.__ljz.state())
    assert.equal(start.assets.anchors,4)
    assert.equal(start.assets.pudong.length,pudongLandmarks.length)
    const field=page.locator('#map-search')
    for(const [id,name] of views) {
      await field.fill(name)
      await page.locator('.lz-hit').first().click()
      const got=await page.evaluate(()=>{
        const q=window.__ljz, selected=q.search.getSelection()
        return {id:selected.id,n:q.scene.getObjectByName('Search • selection').children.length}
      })
      assert.equal(got.id,id,name);assert.ok(got.n>0,name)
    }
    await page.evaluate(()=>{
      const q=window.__ljz;q.search.clearSelection();q.nav.update=()=>{}
    })
    await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
    const quality=[]
    for(const [id,name,file,eye,target,fov] of [...views,['west','外滩路灯与行道树','west',
      [-1429.44745,1.83,335.46],[-1436.6,3.72,324.05],72]]){
      const camera=override?.[file]
      await page.evaluate(({id,eye,target,fov})=>{
        const q=window.__ljz,m=q.map.buildings.find(x=>x.id===id)
        if(!eye) {
          const [x,z]=[m.xy[0],-m.xy[1]],h=id==='w1274074066'?123:m.height_m
          const g=q.nav.ground
          let best=Infinity
          for(let j=0;j<32;j++)for(const altitude of [.4,.6,.82]){
            const a=(j+4)*Math.PI/16,d=Math.max(145,h*1.43)
            const p=[x+d*Math.cos(a),h*altitude,z+d*Math.sin(a)]
            let hits=0
            for(const f of [.075,.28,.56,.81,.97])for(let k=1;k<=32;k++){
              const t=k/32,y=h*f*(1-t)+p[1]*t
              if(g.blocked(x*(1-t)+p[0]*t,-z*(1-t)-p[2]*t,y,id))hits+=(f<.3?2:1)
            }
            const score=hits+.7*Math.abs(altitude-.46)+.002*j
            if(score<best){best=score;eye=p}
          }
          target=[x,h*.52,z]
        }
        q.camera.position.fromArray(eye);q.camera.lookAt(...target)
        q.camera.fov=fov??54;q.camera.updateProjectionMatrix()
        q.setTime(id==='west'?20.4:13.8)
      },{id,eye:camera?.[0]??eye,target:camera?.[1]??target,fov:camera?.[2]??fov})
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      await page.screenshot({path:new URL(file+'.jpg',out).pathname,type:'jpeg',quality:90})
      const s=await page.evaluate(()=>{
        const q=window.__ljz;return {gl:q.renderer.getContext().getError(),...q.state()}
      })
      assert.equal(s.gl,0,name)
      if(id==='west'){
        assert.ok(s.street.west.trees>500&&s.street.west.lamps>150)
        assert.ok(s.street.west.night>.9)
      }
      quality.push({name,draws:s.draws,triangles:s.triangles,...(id==='west'?{west:s.street.west}:{})})
    }
    const content=[]
    for(const [,name,file] of views){
      const jpeg=await readFile(new URL(file+'.jpg',out))
      content.push(`<figure><img src="data:image/jpeg;base64,${jpeg.toString('base64')}"><figcaption>${name}</figcaption></figure>`)
    }
    for(const [file,eye,target,fov] of [
      ['tower-entry',[108,4,290],[78,6,258],41],
      ['jinmao-entry',[85,4,92],[85,5,73],45],
    ]){
      await page.evaluate(({eye,target,fov})=>{
        const q=window.__ljz;q.setTime(14)
        q.camera.position.fromArray(eye);q.camera.lookAt(...target)
        q.camera.fov=fov;q.camera.updateProjectionMatrix()
      },{eye,target,fov})
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      await page.screenshot({path:new URL(file+'.jpg',out).pathname,type:'jpeg',quality:91})
    }
    console.log(JSON.stringify({landmarks:start.assets.pudong.slice(7,16),quality}))
    assert.deepEqual(faults,[])
    const sheet=await browser.newPage({viewport:{width:1512,height:1800}})
    await sheet.setContent(`<!doctype html><meta charset=utf-8><style>
      *{box-sizing:border-box}body{margin:0;padding:30px 37px;background:#edf0e9;color:#1a302d;font:18px system-ui,sans-serif}
      h1{font-size:31px;font-weight:600;margin:0 0 6px;letter-spacing:.07em}p{margin:0 0 20px;color:#507067}
      main{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}figure{margin:0;background:#fafaf4}
      img{width:100%;height:470px;display:block;object-fit:cover}figcaption{padding:12px 15px}
      </style><h1>浦江两岸・九座地标</h1><p>上海三维地图 · 独立建模实机</p><main>${content.join('')}</main>`)
    await sheet.screenshot({path:new URL('Shanghai-Nine-Landmarks.jpg',out).pathname,type:'jpeg',quality:91,fullPage:true})
  }finally{await browser.close()}
},{timeout:210000})
