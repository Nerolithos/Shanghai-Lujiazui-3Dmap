import {chromium} from 'playwright-core';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const url=process.env.BUND_URL||'http://127.0.0.1:5174/';
const out=process.argv[2]||'.test-output/bund/inspection';
const choice=(process.env.BUND_ADDRESSES||'').split(',').filter(Boolean);
const views=process.env.BUND_VIEWS?.split(',')||['front','oblique','roof'];
await mkdir(out,{recursive:true});
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']});
try{
 const p=await b.newPage({viewport:{width:1000,height:735},deviceScaleFactor:1});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.goto(url);await p.waitForFunction(()=>window.bund?.fine.entries.length===25);
 const records=await p.evaluate(()=>window.bund.fine.entries.map(({id,name,osmId,front,direction,frontage,height,facadeHeight})=>({id,name,osmId,front,direction,frontage,height,facadeHeight})));
 const targets=records.filter(x=>!choice.length||choice.includes(x.id));
 await p.evaluate(()=>{for(const x of document.querySelectorAll('.identity,#inspector,.mode,.bottom,.top-fade,#callout'))x.style.display='none';const c=window.bund.camera;c.clearViewOffset();c.updateProjectionMatrix()});
 for(const entry of targets)for(const v of views){
  const r=process.env.BUND_MATCH_HSBC==='1'&&entry.id==='12'?{...entry,height:47,frontage:83.05}:entry;
  const row=await p.evaluate(async({r,v})=>{
   const a=window.bund;
   const {camera,orbit,renderer,scene}=a;
   const [x,,z]=r.front,[nx,nz]=r.direction;
   const h=r.height,w=r.frontage,d=Math.max(31,1.28*w,1.8*h);
   const shift=v==='oblique'?d*.52:v==='roof'?d*.11:0, altitude=v==='front'?h*.57:v==='oblique'?h*.61:h*1.72+24;
   const target=v==='roof'?[x-nx*w*.18,h*.50,z-nz*w*.18]:[x,h*.46,z];
   orbit.target.set(...target);
   camera.fov=36;
   camera.position.set(x+nx*(v==='roof'?d*.60:d)+nz*shift,altitude,z+nz*(v==='roof'?d*.60:d)-nx*shift);
   // Match the shadow box to the building for audit captures, not to the city-wide extent.
   const sun=scene.children.find(o=>o.isDirectionalLight);
   const l=sun.position.clone().sub(sun.target.position);
   sun.target.position.set(x,12,z);sun.position.copy(sun.target.position).add(l);
   const span=Math.max(118,1.55*w);
   Object.assign(sun.shadow.camera,{left:-span,right:span,bottom:-span,top:span});
   sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.022+span*.00022;
   camera.updateProjectionMatrix();orbit.update();
   renderer.shadowMap.needsUpdate=true;
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const e=renderer.getContext().getError();
   return {address:r.id,view:v,error:e,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
  },{r,v});
  assert.equal(row.error,0);
  await p.screenshot({path:out+'/'+r.id+'-'+v+'.jpg',type:'jpeg',quality:89});
 }
 await writeFile(out+'/shots.json',JSON.stringify({targets,views,errors},null,2));
 assert.deepEqual(errors,[]);
 console.log(targets.length,'buildings x',views.length,'views; all local WebGL screenshots');
}finally{await b.close()}
