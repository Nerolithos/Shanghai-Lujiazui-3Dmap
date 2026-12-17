// Check a complete tranche through the real preview in Chrome/Metal.
// LJZ_EXPECT=70 LJZ_URL=http://127.0.0.1:4317/ node tests/nanjing70-browser.mjs
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {preview} from 'vite'

const server=process.env.LJZ_URL?null:await preview({build:{outDir:process.env.LJZ_DIST||'dist'},preview:{port:Number(process.env.LJZ_PORT||5296),host:'127.0.0.1',strictPort:true}})
const url=new URL(process.env.LJZ_URL||server.resolvedUrls.local[0]);url.searchParams.set('qa','1')
const output=process.env.LJZ_CAPTURE_DIR||'.test-output/nanjing70'
await mkdir(output,{recursive:true})
const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const results={}
try{
  for(const phone of [false,true]){
    const key=phone?'touch':'desktop'
    const page=await chrome.newPage({viewport:phone?{width:393,height:852}:{width:1440,height:940},hasTouch:phone,isMobile:phone,
      deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.goto(url.href)
    await page.waitForSelector('#app[data-ready=true]',{timeout:95000})
    await page.waitForSelector('#loader',{state:'hidden'})
    const initial=await page.evaluate(()=>{
      const q=window.__ljz,s=q.state(),resources=performance.getEntriesByType('resource')
      const underground=resources.filter(r=>/metro-(station|train|interior)-/.test(r.name))
      return {baked:s.assets.street70,underground:underground.length,
        bytes:resources.reduce((sum,r)=>sum+r.decodedBodySize,0),
        data:q.street70.models.map(({entry,box,source})=>({id:entry.id,name:entry.name,
          aliases:entry.aliases??[],xy:source.xy,box}))}
    })
    assert.deepEqual(initial.baked.errors,[])
    assert.equal(initial.underground,0,'underground is not downloaded on city load')
    if(process.env.LJZ_EXPECT)assert.equal(initial.baked.count,Number(process.env.LJZ_EXPECT))
    assert.equal(initial.data.length,initial.baked.count)
    const atlas=page.locator('[data-go="atlas"]');await atlas.click()
    await page.waitForFunction(()=>{
      const {street70}=window.__ljz
      return street70.stats.resident===street70.stats.count&&!street70.stats.queued&&street70.models.filter(m=>m.cache).every(m=>m.cache.alpha.value===1&&m.cache.d.visible)
    })
    const atlasProof=await page.evaluate(()=>{
      const q=window.__ljz,m=q.street70.models
      const c=document.querySelector('#mini'),r=c.getBoundingClientRect(),[l,s,e,n]=q.map.bounds
      const canvasRatio=c.width/c.height,mapRatio=(e-l)/(n-s)
      const depth=[[l,s],[l,n],[e,s],[e,n]].map(([x,y])=>q.camera.position.clone().set(x,0,-y).project(q.camera).z)
      let click
      const original=q.nav.toGround
      q.nav.toGround=(x,y)=>{click=[x,y]}
      const [u,v]=[.28,.68]
      c.onclick({clientX:r.left+r.width*u,clientY:r.top+r.height*v})
      q.nav.toGround=original
      return {canvasRatio,mapRatio,displayRatio:r.width/r.height,clickError:Math.hypot(click[0]-(l+(e-l)*u),click[1]-(n-(n-s)*v)),
        distant:m.filter(x=>x.cache?.alpha.value===1&&q.camera.position.distanceTo(x.bounds.getCenter(q.camera.position.clone()))>650).length,
        depth,gl:q.renderer.getContext().getError()}
    })
    assert.equal(atlasProof.distant,70,JSON.stringify(atlasProof))
    assert.ok(atlasProof.depth.every(z=>z<1&&z> -1),JSON.stringify(atlasProof))
    assert.equal(atlasProof.gl,0)
    assert.ok(Math.abs(atlasProof.canvasRatio/atlasProof.mapRatio-1)<.015)
    assert.ok(Math.abs(atlasProof.displayRatio/atlasProof.canvasRatio-1)<.01)
    assert.ok(atlasProof.clickError<2)
    await page.screenshot({path:`${output}/${key}-atlas.jpg`,type:'jpeg',quality:90})
    const report=results[key]={boot:initial.bytes,baked:initial.baked,atlasProof,locations:[]}
    for(const [name,x,z,bearing] of [['west',-2814,-57,92],['center',-2508,16,65],['east',-1962,204,67]]){
      await page.evaluate(([x,z,bearing])=>{
        const q=window.__ljz;q.search.clearSelection();q.setTime(20.3);q.setWeather('clear')
        q.go('walk',{xy:[x,z],bearing,lookUp:9,streetOnly:true,quiet:true})
      },[x,z,bearing])
      await page.waitForTimeout(1200)
      const loc=await page.evaluate(async ()=>{
        const q=window.__ljz,r=q.renderer.getContext()
        await new Promise(resolve=>requestAnimationFrame(resolve))
        const started=performance.now(),ts=[]
        await new Promise(resolve=>{
          let last=0
          const tick=t=>{if(last)ts.push(t-last);last=t
            if(t-started>1400)resolve();else requestAnimationFrame(tick)}
          requestAnimationFrame(tick)
        })
        ts.sort((a,b)=>a-b)
        const s=q.state()
        return {elapsedMs:ts[Math.min(ts.length-1,Math.floor(ts.length*.95))],frameCount:ts.length,xy:s.walk,
          g:r.getError(),draws:s.draws,triangles:s.triangles,lod:{...s.assets.street70}}
      })
      assert.equal(loc.g,0)
      assert.ok(loc.lod.resident<=70&&loc.lod.activeTriangles<=810000)
      assert.deepEqual(loc.lod.errors,[])
      report.locations.push({name,...loc})
      await page.screenshot({path:`${output}/${key}-${name}.jpg`,type:'jpeg',quality:90})
    }
    if(initial.data.length){
      const sample=initial.data.find(d=>(d.aliases??[]).some(a=>a.length>=4))??initial.data[0]
      const f=page.locator('#map-search');await f.fill(sample.name)
      const hit=page.locator('.lz-hit').filter({hasText:sample.name}).first()
      await hit.click()
      const hitId=await page.evaluate(()=>window.__ljz.search.getSelection()?.id)
      assert.equal(hitId,sample.id)
    }
    if(!phone){
      const search=await page.evaluate(()=>{
        const q=window.__ljz,f=document.getElementById('map-search')
        const missing=[]
        for(const m of q.street70.models){
          f.value=m.entry.name;f.dispatchEvent(new Event('input',{bubbles:true}))
          const row=[...document.querySelectorAll('.lz-hit')].find(r=>r.querySelector('span')?.textContent===m.entry.name)
          row?.click()
          if(q.search.getSelection()?.id!==m.entry.id)missing.push(m.entry.id+' '+m.entry.name)
        }
        q.search.clearSelection()
        return missing
      })
      assert.deepEqual(search,[],'each independent model must be a searchable, canonical parcel')
    }
    if(process.env.LJZ_ROUTE){
      const route=await page.evaluate(()=>{
        const wanted=new Set(['w177993351','w226657316','w27041875'])
        const lines=window.__ljz.map.roads.filter(r=>wanted.has(r.id)).map(r=>{
          const p=r.points
          return p[0][0]<p.at(-1)[0]?p:p.toReversed()
        }).sort((a,b)=>b[0][0]-a[0][0])
        const out=[]
        for(const p of lines){
          let gap=0
          for(let i=1;i<p.length;i++){
            const [x,y]=p[i-1],dx=p[i][0]-x,dy=p[i][1]-y,len=Math.hypot(dx,dy)
            for(;gap<len;gap+=42)out.push([x+dx*gap/len,y+dy*gap/len,Math.atan2(dx,dy)*180/Math.PI])
            gap-=len
          }
        }
        return out
      })
      assert.ok(route.length>22)
      report.corridor=await page.evaluate(async route=>{
        const q=window.__ljz
        const info={samples:0,maxTriangles:0,maxResident:0,maxSnap:0,g:0,errors:[]}
        for(const [x,y,bearing] of route){
          q.go('walk',{xy:[x,y],bearing,streetOnly:true,quiet:true})
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done)))))
          const {lod,s}={s:q.state(),lod:q.street70.stats}
          info.maxTriangles=Math.max(info.maxTriangles,lod.activeTriangles)
          info.maxResident=Math.max(info.maxResident,lod.resident)
          info.maxSnap=Math.max(info.maxSnap,Math.hypot(x-s.walk[0],y-s.walk[1]))
          info.g||=q.renderer.getContext().getError();info.samples++
        }
        info.errors=[...q.street70.stats.errors]
        return info
      },route)
      assert.equal(report.corridor.g,0)
      assert.ok(report.corridor.maxResident<=70&&report.corridor.maxTriangles<=810000)
      assert.deepEqual(report.corridor.errors,[])
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  await writeFile(output+'/verification.json',JSON.stringify(results,null,2)+'\n')
  console.log(JSON.stringify(results,null,2))
}finally{
  await chrome.close()
  if(server)await new Promise(resolve=>server.httpServer.close(resolve))
}
