import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {twelvePudongLandmarks} from '../src/pudong-landmarks.js'
const url=new URL(process.env.MAP_URL||'http://127.0.0.1:4210/')
url.searchParams.set('qa','1')
const root=new URL('../.test-output/pudong-east12/',import.meta.url)
await mkdir(root,{recursive:true})
const views=JSON.parse(await readFile(new URL('pudong-east12-cameras.json',import.meta.url),'utf8'))
const ids=process.env.EAST12_IDS?.split(',').filter(Boolean)
const entries=ids?twelvePudongLandmarks.filter(x=>ids.includes(x.id)):twelvePudongLandmarks
assert.ok(entries.length,'no registered buildings')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))

async function capture(page,id,view,time,suffix=''){
  const snapped=await page.evaluate(({id,view,time})=>{
    const q=window.__ljz, b=q.map.buildings.find(e=>e.id===id)
    const [x,north]=b.xy,z=-north,h=b.height_m
    q.search.clearSelection();q.setTime(time)
    let {eye,target,fov}=view||{}
    if(!eye){
      // Approximate stock occluders only. The explicit camera file overrides
      // this photo candidate when reviewed sight lines work better.
      const face=b.facadeNormal||[-1,0], goal=Math.atan2(face[1],face[0])
      let lowest=Infinity
      const test=[.12,.32,.52,.76,.94]
      for(let j=0;j<32;j++)for(const pitch of [.45,.66,.95])for(const away of [1.44,1.7]){
        const a=goal+j*Math.PI/16,d=Math.max(105,h*away)
        const ax=Math.cos(a),az=Math.sin(a)
        const p=[x+d*ax,h*pitch,z+d*az]
        let risk=(1-Math.cos(a-goal))*2.3+Math.abs(pitch-.59)*1.2
        if(q.nav.ground.blocked(p[0],-p[2],p[1],id))risk+=200
        for(const f of test)for(let k=3;k<=30;k++){
          const t=k/31
          if(q.nav.ground.blocked(x*(1-t)+p[0]*t,-z*(1-t)-p[2]*t,h*f*(1-t)+p[1]*t,id))risk+=(f<=.32?2:1)
        }
        if(risk<lowest){lowest=risk;eye=p}
      }
      target=[x,h*.48,z];fov=52
    }
    q.camera.position.fromArray(eye);q.camera.lookAt(...target);q.camera.fov=fov
    q.camera.updateProjectionMatrix();q.camera.updateMatrixWorld()
    return {eye,target,fov}
  },{id,view,time})
  await settle(page)
  const state=await page.evaluate(()=>{
    const q=window.__ljz,{draws,triangles}=q.state()
    return {gl:q.renderer.getContext().getError(),draws,triangles}
  })
  assert.equal(state.gl,0,id)
  await page.screenshot({path:new URL(id+suffix+'.jpg',root).pathname,type:'jpeg',quality:92})
  return {...snapped,...state}
}

try{
  if(!process.env.EAST12_GALLERY_ONLY)for(const mobile of [false,true]){
    const faults=[],page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1160,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
    page.on('pageerror',e=>faults.push(e.message))
    page.on('console',e=>{if(e.type()==='error')faults.push(e.text())})
    await page.goto(url.href)
    await page.locator('#app[data-ready=true]').waitFor({timeout:65000})
    await page.locator('#loader').waitFor({state:'hidden'})
    for(const [site,height] of [['tower',561],['swfc',474],['jinmao',340.1],['pearl',351]]){
      await page.locator('[data-go='+site+']').click()
      assert.equal(await page.evaluate(()=>window.__ljz.state().position[1]),height)
    }
    await page.evaluate(()=>window.__ljz.go('atlas'))
    await settle(page)
    const overall=await page.evaluate(()=>{
      const q=window.__ljz,s=q.state(),city=q.scene.getObjectByName('Pudong · individually crafted landmarks')
      return {draws:s.draws,triangles:s.triangles,anchors:s.assets.anchors,ids:city.children.map(c=>c.userData.osmId)}
    })
    assert.equal(overall.anchors,4)
    assert.equal(overall.ids.length,28)
    console.log(mobile?'mobile atlas':'desktop atlas',overall.draws,overall.triangles)
    for(const {id,name} of entries){
      await page.locator('#map-search').fill(name)
      await page.locator('.lz-hit').first().click()
      await settle(page)
      const checked=await page.evaluate(()=>{
        const q=window.__ljz
        return {id:q.search.getSelection()?.id,mode:q.state().mode,parts:q.scene.getObjectByName('Search • selection').children.length,gl:q.renderer.getContext().getError()}
      })
      assert.equal(checked.id,id,name);assert.equal(checked.mode,'focus')
      assert.ok(checked.parts>0,name);assert.equal(checked.gl,0,name)
      const view=views[id]
      if(!mobile){
        const mask=await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
        console.log(id,name,JSON.stringify(await capture(page,id,view,view?.time||14.3)))
        if(view?.night)console.log(id,'night',JSON.stringify(await capture(page,id,view.night,view.night.time||20.4,'-night')))
        await mask.evaluate(el=>el.remove())
      }
    }
    assert.deepEqual(faults,[])
    console.log(mobile?'Mobile pass':'Desktop pass',entries.length)
    await page.close()
  }
  if(!ids){
    const proof=await browser.newPage({viewport:{width:1512,height:900}})
    const night=entries.filter(v=>views[v.id]?.night)
    const sets=[entries.slice(0,6),entries.slice(6),night]
    for(let k=0;k<sets.length;k++){
      if(!sets[k]?.length)continue
      const cells=[]
      for(const {id,name} of sets[k]){
        const jpeg=await readFile(new URL(id+(k===2?'-night':'')+'.jpg',root))
        cells.push(`<figure><img src="data:image/jpeg;base64,${jpeg.toString('base64')}"><figcaption>${name}</figcaption></figure>`)
      }
      await proof.setContent(`<!doctype html><meta charset=utf-8><style>
      *{box-sizing:border-box}body{margin:0;padding:26px 36px;background:#edf0eb;color:#25322c;font:19px system-ui,sans-serif}
      h1{margin:0 0 16px;font-size:33px;letter-spacing:.04em}main{display:grid;grid-template-columns:repeat(${k===2?2:3},1fr);gap:15px}
      figure{margin:0;background:#fffdf8}img{width:100%;aspect-ratio:1160/900;display:block}figcaption{padding:9px 13px}
      footer{margin-top:15px;font-size:15px;color:#5c665e}</style>
      <h1>浦东沿江十二栋　·　${k===2?'夜景':(k===0?'Ⅰ':'Ⅱ')}</h1><main>${cells.join('')}</main>
      <footer>本地网页实机　·　地图数据 © OpenStreetMap contributors</footer>`)
      await proof.screenshot({path:new URL('Pudong-River-'+k+'.jpg',root).pathname,type:'jpeg',quality:92,fullPage:true})
    }
  }
}finally{await browser.close()}
