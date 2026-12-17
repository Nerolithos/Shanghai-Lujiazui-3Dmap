// Render every authored district asset in the real Three.js scene. No test
// facades or offline substitutions; a per-asset image is an inspection aid.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {preview} from 'vite'

const server=process.env.LJZ_URL?null:await preview({build:{outDir:process.env.LJZ_DIST||'dist'},preview:{port:Number(process.env.LJZ_PORT||5298),host:'127.0.0.1',strictPort:true}})
const url=new URL(process.env.LJZ_URL||server.resolvedUrls.local[0]);url.searchParams.set('qa','1')
const out=process.env.LJZ_CAPTURE_DIR||'.test-output/nanjing70-inspection'
await mkdir(out,{recursive:true})
const chrome=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const errors=[]
try{
  const page=await chrome.newPage({viewport:{width:800,height:660},deviceScaleFactor:1,reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.goto(url.href)
  await page.waitForSelector('#app[data-ready=true]',{timeout:95000})
  await page.waitForSelector('#loader',{state:'hidden'})
  await page.evaluate(()=>{const q=window.__ljz;q.go('atlas');q.setTime(15.4);q.setWeather('clear')})
  await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
  const data=await page.evaluate(()=>window.__ljz.street70.models.map(({entry})=>({id:entry.id,name:entry.name})))
  if(process.env.LJZ_EXPECT)assert.equal(data.length,+process.env.LJZ_EXPECT)
  await page.evaluate(()=>{
    const q=window.__ljz
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
    window.__inspectionBlocks=q.map.buildings.filter(r=>r.xy[0]<-1410).map(r=>({
      id:r.id,x:r.xy[0],y:r.xy[1],h:r.height_m,p:r.outline,
      range:Math.max(...r.outline.map(p=>dist(p,r.xy)))
    }))
  })
  const rows=[]
  for(const {id,name} of data){
    if(process.env.LJZ_IDS&&!process.env.LJZ_IDS.split(',').includes(id))continue
    const view=await page.evaluate(id=>{
      const q=window.__ljz,m=q.street70.models.find(m=>m.entry.id===id)
      const {maxY}=m.box
      const r=m.source,entry=m.entry
      const authored=entry.inspectionCamera??(id==='w414733139'?{eye:[-2141,5.1,-204.8],target:[-2152.24,7.8,-199.42],fov:84}:null)
      if(authored){
        const {eye,target,fov}=authored
        q.camera.position.fromArray(eye);q.camera.lookAt(...target);q.camera.fov=fov
        q.camera.updateProjectionMatrix();q.camera.updateMatrixWorld()
        return {eye,target,vis:'authored'}
      }
      const [a,b]=entry.facadeNormal??[.25,.97], [x,y]=r.xy
      const p=r.outline
      const span=p.map(v=>(v[0]-x)*-b+(v[1]-y)*a),face=p.map(v=>(v[0]-x)*a+(v[1]-y)*b)
      const w=Math.max(...span)-Math.min(...span),front=Math.max(...face)
      const f=Math.min(front-2,front*.76), tx=x+a*f,ty=y+b*f
      const goalY=Math.max(4,maxY*.43)
      function blocked(px,py,pz){
        for(const g of blocks){
          if(g.h<py||Math.hypot(g.x-px,g.y-pz)>g.range+.2)continue
          let hit=false
          for(let k=0,j=g.p.length-1;k<g.p.length;j=k++){
            const [u,v]=g.p[k],[s,t]=g.p[j]
            if((v>pz)!==(t>pz)&&px<(s-u)*(pz-v)/(t-v)+u)hit=!hit
          }
          if(hit)return true
        }
        return false
      }
      const ideal=Math.min(155,Math.max(w*.93,maxY*.90,15))
      const skip=new Set([entry.id,...(entry.extraIds??[])])
      const blocks=window.__inspectionBlocks.filter(g=>!skip.has(g.id)&&Math.hypot(g.x-tx,g.y-ty)<g.range+ideal*2+15)
      let best=null
      for(const angle of [0,.16,-.16,.40,-.40,.7,-.7,1,-1])for(const ratio of [1.2,1,.82,.65,.50,.35,.23]){
        const d=Math.max(6,ideal*ratio)
        const nx=a*Math.cos(angle)-b*Math.sin(angle),ny=a*Math.sin(angle)+b*Math.cos(angle)
        const px=tx+nx*d,py=ty+ny*d
        const h=Math.max(3.6,gol(maxY)*ratio)
        if(blocked(px,h,py))continue
        let vis=0
        for(const offset of [-.24,0,.24])for(const ym of [.14,.43,.76]){
          const u=tx-b*w*offset,v=ty+a*w*offset,ey=maxY*ym
          let sight=true
          for(let t=0;t<.985;t+=Math.min(.08,1.1/d)){
            if(blocked(px+(u-px)*t,h+(ey-h)*t,py+(v-py)*t)){sight=false;break}
          }
          if(sight)vis++
        }
        const score=vis*5-Math.abs(angle-.15)*1.9-Math.abs(ratio-.93)*3
        if(!best||score>best.score)best={px,py,h,score,ratio,vis}
      }
      function gol(v){return Math.min(66,Math.max(5,v*.29))}
      const {px,py,h,ratio,vis}=best??{px:tx+a*ideal,py:ty+b*ideal,h:gol(maxY),ratio:1,vis:0}
      q.camera.position.set(px,h,-py)
      q.camera.lookAt(tx,goalY,-ty)
      q.camera.fov=Math.max(49,Math.min(108,58/ratio));q.camera.updateProjectionMatrix();q.camera.updateMatrixWorld()
      return {eye:q.camera.position.toArray(),target:[tx,goalY,-ty],vis}
    },id)
    await page.waitForFunction(id=>{
      const m=window.__ljz.street70.models.find(m=>m.entry.id===id)
      return m?.cache?.load>.995&&m.cache.b.visible
    },id,{timeout:7000})
    await page.waitForTimeout(225)
    const counts=await page.evaluate(id=>{
      const q=window.__ljz,m=q.street70.models.find(m=>m.entry.id===id)
      return {base:m.cache.a,relief:m.cache.t,g:q.renderer.getContext().getError()}
    },id)
    assert.equal(counts.g,0,id)
    await page.screenshot({path:`${out}/${id}.jpg`,type:'jpeg',quality:82})
    rows.push({id,name,...view,...counts})
  }
  await page.close()
  assert.deepEqual(errors,[])
  await writeFile(out+'/views.json',JSON.stringify(rows,null,2)+'\n')
  const gallery=await chrome.newPage({viewport:{width:1380,height:1050}})
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
  for(let i=0;i<rows.length;i+=12){
    const parts=await Promise.all(rows.slice(i,i+12).map(async r=>'<figure><img src="data:image/jpeg;base64,'+(await readFile(out+'/'+r.id+'.jpg')).toString('base64')+'"><figcaption>'+esc(r.name)+'</figcaption></figure>'))
    await gallery.setContent('<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box}body{margin:24px;background:#efeae0;color:#293033;font:16px system-ui}main{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}figure{margin:0;background:#faf6ef}img{width:100%;display:block;aspect-ratio:1.36;object-fit:cover}figcaption{padding:8px 10px}header{font:28px "Songti SC",serif;margin-bottom:14px}footer{opacity:.55;margin-top:12px}</style><header>南京路与浦西 · 建筑实机检查 '+(i+1)+'–'+Math.min(i+12,rows.length)+'</header><main>'+parts.join('')+'</main><footer>浏览器实时渲染 · 地理数据 © OpenStreetMap contributors</footer>')
    await gallery.screenshot({path:out+'/contact-'+String(i/12+1).padStart(2,'0')+'.jpg',type:'jpeg',quality:88,fullPage:true})
  }
  console.log(JSON.stringify({images:rows.length,glErrors:errors.length,out}))
}finally{
  await chrome.close()
  if(server)await new Promise(resolve=>server.httpServer.close(resolve))
}
