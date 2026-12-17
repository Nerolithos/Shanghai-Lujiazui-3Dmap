// Real Chrome app (not isolated asset renders).
// MAP_URL=http://127.0.0.1:4277/ node tests/nanjing-promenade-browser.mjs
import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const names=[
 ['wing','w51317420','永安百货',[-2542,3.35,-9.5],[-2551,19,26],94,[-2508,46,-51],[-2548,22,43],65],
 ['sincere','w490267531','上海时装商店',[-2538,3.2,11],[-2584,19,-8],92,[-2546,49,26],[-2591,20,-14],68],
 ['sun-sun','w490266387','第一食品商店',[-2652,2.5,37],[-2695,17,20],90,[-2668,39,61],[-2701,20,15],77],
 ['dah-sun','w490270437','第一百货',[-2912,6.8,114],[-2884,20,64],82,[-2944,61,118],[-2889,24,59],67],
 ['seventh','w160895636','七重天大厦',[-2433,8,21],[-2481,37,61],88,[-2411,62,21],[-2481,39,59],71],
]
const places=[
 ['golden-band',[-2634,1.81,28],[-2559,5.2,10],78],
 ['east-extension',[-1821,1.8,-266.1],[-1695,4.9,-311],73],
 ['overview',[-2533,259,275],[-2220,14,-127],65]
];
const filters=process.env.NANJING_IDS?.split(',')
const namesToTest=filters?names.filter(([key])=>filters.includes(key)):names;
const placesToTest=filters?places.filter(([key])=>filters.includes(key)):places;
const url=new URL(process.env.MAP_URL||'http://127.0.0.1:4277/');
url.searchParams.set('qa','1')
const root=new URL('../.test-output/nanjing-promenade/',import.meta.url)
await mkdir(root,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
const settle=page=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
const errors=[],measurements=[]
function observe(page){
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 page.on('console',e=>{if(e.type()==='error'){console.error(e.text());errors.push(e.text())}})
}
async function shoot(page,key,view,aim,fov,hour){
 const position=await page.evaluate(({view,aim,fov,hour})=>{
   const q=window.__ljz;
   q.search.clearSelection();q.setWeather('clear');q.setTime(hour)
   q.camera.position.fromArray(view)
   q.camera.lookAt(...aim)
   q.camera.fov=fov
   q.camera.updateProjectionMatrix()
   q.camera.updateMatrixWorld()
   return q.camera.position.toArray()
 },{view,aim,fov,hour})
 await settle(page)
 const state=await page.evaluate(()=>{
   const q=window.__ljz,s=q.state(),{draws,triangles}=s;
   return {gl:q.renderer.getContext().getError(),draws,triangles,
     active:s.assets.promenade.activeDetails,time:s.time,
     position:q.camera.position.toArray()};
 })
 assert.equal(state.gl,0,key);assert.ok(state.draws>0&&state.triangles>100)
 assert.deepEqual(state.position,position,key+' camera changed')
 await page.screenshot({path:new URL(key+'.jpg',root).pathname,type:'jpeg',quality:92});
 measurements.push({key,view,aim,fov,hour,...state})
}
async function joinGallery(keys,filename,title){
 if(!keys.length)return
 const p=await browser.newPage({viewport:{width:1392,height:800}})
 const html=[];
 for(const [k,caption] of keys){
   const bytes=await readFile(new URL(k+'.jpg',root))
   html.push('<figure><img src="data:image/jpeg;base64,'+bytes.toString('base64')+'"/><figcaption>'+caption+'</figcaption></figure>');
 }
 await p.setContent('<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:26px;background:#efebe2;color:#292e31;font:19px system-ui}h1{margin:0 0 16px;font:650 28px Songti SC,serif}main{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}figure{margin:0;background:#fffcf5}img{width:100%;display:block}figcaption{padding:7px 11px;font-size:16px}footer{margin-top:15px;color:#555;font-size:13px}</style><h1>'+title+'</h1><main>'+html.join('')+'</main><footer>实机 WebGL 渲染　·　© OpenStreetMap contributors</footer>')
 await p.screenshot({path:new URL(filename+'.jpg',root).pathname,fullPage:true,type:'jpeg',quality:91});
 await p.close()
}
async function test(mobile){
 const page=await browser.newPage({viewport:mobile?{width:393,height:852}:{width:1100,height:825},
  deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
 observe(page);
 await page.goto(url.href)
 await page.locator('#app[data-ready=true]').waitFor({timeout:95000})
 await page.locator('#loader').waitFor({state:'hidden'})
 const proof=await page.evaluate(()=>{const q=window.__ljz;q.go('atlas');return q.state().assets.promenade})
 assert.equal(proof.items.length,5)
 for(const [key,id,label,eye,aim,fov,up,target,roofFov] of namesToTest){
   await page.locator('#map-search').fill(label);
   await page.locator('.lz-hit').first().click({timeout:8000})
   await settle(page);
   const selection=await page.evaluate(()=>{
     const q=window.__ljz;
     return {id:q.search.getSelection()?.id,highlight:q.scene.getObjectByName('Search • selection').children.length,mode:q.state().mode}
   })
   assert.equal(selection.id,id,label);assert.equal(selection.mode,'focus');assert.ok(selection.highlight,label)
   if(!mobile){
     const hide=await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
     await shoot(page,key,eye,aim,fov,13.6);
     if(!process.env.NANJING_DAY_ONLY){
       await shoot(page,key+'-roof',up,target,roofFov,13.6);
       await shoot(page,key+'-night',eye,aim,fov,20.3);
     }
     await hide.evaluate(e=>e.remove())
   }
   console.log(mobile?'mobile':'desktop',id,selection.id,selection.highlight);
 }
 if(!mobile){
   await page.evaluate(()=>{
     document.activeElement?.blur();
     window.__ljz.go('walk',{xy:[-1936,219.4],bearing:64.2,lookUp:1,streetOnly:true,quiet:true});
   });
   await settle(page)
   const start=await page.evaluate(()=>window.__ljz.state().walk);
   assert.ok(start[0]<-1930,'Henan crossing west sidewalk')
   try {
     await page.keyboard.down('Shift');await page.keyboard.down('w');
     await page.waitForFunction(()=>window.__ljz.state().walk[0]>-1901,{},{timeout:15000})
   } finally {await page.keyboard.up('w');await page.keyboard.up('Shift')}
   const end=await page.evaluate(()=>{
     const q=window.__ljz;return {xy:q.state().walk,position:q.state().position,gl:q.renderer.getContext().getError()}
   });
   assert.ok(end.xy[0]-start[0]>32&&end.position[1]<2.05&&end.gl===0)
   console.log('Henan crossing on foot',start.map(n=>n.toFixed(2)),end.xy.map(n=>n.toFixed(2)));
 }
 if(!mobile){
   await page.evaluate(()=>window.__ljz.go('atlas'));await settle(page)
   const hide=await page.addStyleTag({content:'#app > :not(#city){visibility:hidden!important}'})
   for(const [key,eye,aim,fov] of placesToTest){
     await shoot(page,key,eye,aim,fov,13.6)
     if(key!=='overview'&&!process.env.NANJING_DAY_ONLY)await shoot(page,key+'-night',eye,aim,fov,20.3)
   }
   await hide.evaluate(e=>e.remove())
 }
 await page.close()
}
try{
 await test(false)
 if(!process.env.NANJING_DESKTOP_ONLY)await test(true)
 assert.deepEqual(errors,[])
 await writeFile(new URL('views.json',root),JSON.stringify(measurements,null,2));
 if(!filters){
   const primary=names.map(([key,id,caption])=>[key,caption]);
   const titles={'golden-band':'西段 · 红花岗岩金带','east-extension':'东段 · 外滩方向','overview':'南京东路与黄浦江'};
   await joinGallery([...primary,...places.map(([key])=>[key,titles[key]])],'Nanjing-day','南京东路 · 四大百货与步行街')
   if(!process.env.NANJING_DAY_ONLY){
     await joinGallery(primary.map(([key,t])=>[key+'-roof',t+' · 屋顶']),'Nanjing-roofs','南京东路 · 屋顶与街角')
     await joinGallery([...primary.slice(0,4),...places.slice(0,2).map(([key])=>[key,titles[key]])]
      .map(([key,t])=>[key+'-night',t]),'Nanjing-night','南京东路 · 临街照明')
   }
 }
}finally{await browser.close()}
