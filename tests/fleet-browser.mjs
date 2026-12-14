import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const url=process.env.MAP_URL||'http://127.0.0.1:4190'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
async function run(viewport,mobile){
 const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
 const errors=[]
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url+'/?qa=1')
 await p.locator('#app[data-ready=true]').waitFor({timeout:60000})
 const snapshot=()=>p.evaluate(()=>{
   const l=__ljz, r=l.traffic.root, state=l.state()
   const m=r.getObjectByName('Traffic / TaxiLake')
   const local=r.getObjectByName('Traffic glass / TaxiLake')
   return {types:state.traffic.types,templates:state.traffic.templates,draws:state.draws,triangles:state.triangles,
     seen:state.traffic.detailed,cabins:state.traffic.glass,rendersGlass:local.material.transparent,
     lights:r.getObjectByName('Traffic / lights').visible,
     last:m.instanceMatrix.array.slice(12,15).join(','),gl:l.renderer.getContext().getError()}
 })
 const day=await snapshot()
 assert.ok(day.templates>=11&&day.types.bus>12&&day.types.taxi>55&&day.types.car>200)
 assert.equal(day.lights,false);assert.equal(day.gl,0)
 await p.evaluate(()=>{
   const l=__ljz, m=l.traffic.root.getObjectByName('Traffic / TaxiLake')
   l.setTime(20.5)
   const at=l.camera.matrixWorld.clone()
   const curve=m.geometry.getAttribute('approach')
   for(let i=0;i<m.count;i++){
     if(curve.getX(i)<.9)continue
     m.getMatrixAt(i,at);break
   }
   const target=l.camera.position.clone().setFromMatrixPosition(at)
   l.camera.position.copy(target).add(l.camera.position.clone().set(3.5,2.2,4.9))
   l.camera.lookAt(target);l.camera.updateProjectionMatrix()
 })
 await p.waitForFunction(()=>__ljz.state().traffic.glass>0)
 await p.waitForTimeout(300)
 const night=await snapshot()
 assert.equal(night.lights,true);assert.equal(night.rendersGlass,true)
 assert.ok(night.cabins>0&&night.seen<=52)
 assert.notEqual(night.last,day.last)
 assert.equal(night.gl,0)
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({mobile,day,night}))
 await p.close()
}
try{
 await run({width:1360,height:880},false)
 await run({width:393,height:852},true)
}finally{await browser.close()}
