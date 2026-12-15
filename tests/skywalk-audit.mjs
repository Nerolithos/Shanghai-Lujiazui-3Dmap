import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1190,height:690}})
  await page.goto(new URL('/?qa=1',process.env.MAP_URL||'http://127.0.0.1:5248/').href)
  await page.waitForFunction(()=>!!window.__ljz,null,{timeout:60000})
  const report=await page.evaluate(async()=>{
    const {map,renderer}=window.__ljz
    const {createGround}=await import('/src/geography.js')
    const {skywalkNetwork,createSkywalk}=await import('/src/skywalk.js')
    const ground=createGround(map),walk=createSkywalk(map,ground)
    const {routes,hidden,trimmed}=skywalkNetwork(map)
    const failures=[],boundary=[],missing=[]
    for(const r of routes){
      const points=r.parts.flatMap(p=>Array.from({length:Math.ceil(p.len/.16)},(_,i)=>p.a.map((v,k)=>v+.16*i*p.v[k])))
      points.push(r.pts.at(-1))
      for(const end of [0,-1]){
        const p=r.pts.at(end)
        if(!ground.covered(...p)){boundary.push(r.id);continue}
        if(r.closed||r.steps&&end===-1)continue
        if(!routes.some(q=>q!==r&&q.pts.some((t,i)=>Math.hypot(p[0]-t[0],p[1]-t[1])<.025&&Math.abs((q.steps&&i?q.middle?.h??.18:q.h)-r.h)<.025)))missing.push([r.id,p])
      }
      for(const dir of [1,-1]){
        let prior=r.steps&&dir<0?false:{h:r.h}
        if(dir<0)points.reverse()
        for(const p of points){
          if(!ground.covered(...p))continue
          prior=walk.surface(...p,prior)
          if(prior===null){failures.push([r.id,dir,p]);break}
        }
      }
    }
    return {hidden,trimmed:trimmed.length,access:routes.filter(r=>r.access).length,original:routes.filter(r=>!r.access).length,boundary,missing,failures,gl:renderer.getContext().getError()}
  })
  console.log(JSON.stringify(report))
  assert.deepEqual(report.failures,[])
  assert.deepEqual(report.missing,[])
  assert.equal(report.gl,0)
}finally{await browser.close()}
