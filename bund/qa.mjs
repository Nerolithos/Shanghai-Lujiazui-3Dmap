import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.argv[2]||'/tmp/bund-atlas/captures';
const url=process.env.BUND_URL||'http://127.0.0.1:5174/';
await mkdir(out,{recursive:true});
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']});
const errs=[], warnings=[];
try{
 const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());if(m.type()==='warning')warnings.push(m.text());});
 await p.goto(url);
 await p.waitForFunction(()=>window.bund?.entries.length>100,null,{timeout:30000});
 await p.waitForFunction(()=>window.bund.renderer.info.render.calls>0);
 const proof=await p.evaluate(()=>{const a=window.bund;return {count:a.entries.length,detailed:a.entries.filter(e=>e.detailed).length,model:a.model.buildings.length,water:a.model.water.children.length,calls:a.renderer.info.render.calls,triangles:a.renderer.info.render.triangles,glError:a.renderer.getContext().getError(),origins:a.data.origin,features:a.entries.filter(e=>e.detailed).map(e=>[e.id,e.number,e.name])}});
 assert.equal(proof.glError,0);assert.ok(proof.water>=1);
 if(process.env.PREFLIGHT!=='1')assert.equal(proof.detailed,25,'all 25 addressed renderings must be present');
 await p.screenshot({path:out+'/river.png'});
 await p.getByRole('button',{name:'鸟瞰',exact:true}).click();
 await p.waitForFunction(()=>!window.bund.isMoving()&&window.bund.camera.position.y>1000);
 await p.screenshot({path:out+'/atlas.png'});
 await p.getByRole('button',{name:'沿街',exact:true}).click();
 await p.waitForFunction(()=>!window.bund.isMoving()&&window.bund.camera.position.y<18);
 await p.screenshot({path:out+'/street.png'});
 if(process.env.PREFLIGHT!=='1'){
  const query=p.locator('#query');
  await query.fill('海关');
  const button=p.locator('#list button').first();
  await button.click();await p.waitForFunction(()=>document.querySelector('#feature-name').textContent.includes('海关'));
  await p.waitForFunction(()=>!window.bund.isMoving()&&window.bund.camera.position.y>42);
  await p.screenshot({path:out+'/customs.png'});
  for(const [term,file] of [['汇丰','bank'],['沙逊','peace']]){
   await query.fill(term);
   const buttons=p.locator('#list button');
   if(await buttons.count()){
    await buttons.first().click();
    await p.waitForFunction(()=>!window.bund.isMoving());
    await p.screenshot({path:out+'/'+file+'.png'});
   }
  }
  const toggle=p.getByRole('checkbox',{name:/显示缺高建筑/});
  await toggle.uncheck();
  assert.equal(await p.evaluate(()=>window.bund.model.placeholders.visible),false);
  await toggle.check();
  await p.locator('#time').fill('18.1');await p.waitForFunction(()=>document.querySelector('.light output').textContent==='18:06');
 }
 const m=await b.newPage({viewport:{width:390,height:780},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await m.goto(url);await m.waitForFunction(()=>window.bund?.entries.length>100);
 await m.screenshot({path:out+'/mobile.png'});
 assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth),390);
 proof.errors=errs;proof.warnings=warnings;
 await writeFile(out+'/proof.json',JSON.stringify(proof,null,2));console.log(proof);
 assert.deepEqual(errs,[]);
}finally{await b.close()}
