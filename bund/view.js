import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createContext} from './map.js';
import {makeFrontline} from './facades.js';

const $=s=>document.querySelector(s);
const status=$('#loading');
const stage=$('#stage');
const scene=new T.Scene();
const fog=new T.Color('#c3d0ca');scene.background=fog;scene.fog=new T.FogExp2(fog,.00043);
const camera=new T.PerspectiveCamera(41,1,1.1,4600);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.90;
stage.append(renderer.domElement);
const pmrem=new T.PMREMGenerator(renderer);
const environment=new RoomEnvironment();
scene.environment=pmrem.fromScene(environment,.065).texture;
scene.environmentIntensity=.56;
environment.dispose();pmrem.dispose();
const orbit=new OrbitControls(camera,renderer.domElement);
orbit.enableDamping=true;orbit.dampingFactor=.10;orbit.minDistance=13;orbit.maxDistance=2300;orbit.maxPolarAngle=Math.PI/2-.008;
const hemi=new T.HemisphereLight('#e0edf0','#a19a89',1.32);scene.add(hemi);
const sun=new T.DirectionalLight('#ffe7c5',3.15);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.22;sun.shadow.bias=-.00022;
Object.assign(sun.shadow.camera,{left:-680,right:680,top:790,bottom:-790,near:65,far:2600});
sun.target.position.set(-330,0,-90);scene.add(sun,sun.target);
const base=new T.Mesh(new T.PlaneGeometry(16000,16000),new T.MeshStandardMaterial({color:'#bbb8a9',roughness:.98}));
base.rotation.x=-Math.PI/2;base.position.y=-.74;base.receiveShadow=true;scene.add(base);
const waterUniforms={tick:{value:0},sunWarm:{value:0},viewDir:{value:new T.Vector3(1,1,-1)}};
const waterShader=new T.ShaderMaterial({uniforms:waterUniforms,side:T.FrontSide,vertexShader:`
varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`
varying vec3 wp; uniform float tick,sunWarm;uniform vec3 viewDir;
float wave(vec2 p,vec2 v,float f,float speed){return sin(dot(p,v)*f-tick*speed);}
void main(){
 vec2 p=wp.xz; vec3 eye=normalize(cameraPosition-wp);
 float k=wave(p,vec2(.82,.57),.24,.29)+.6*wave(p,vec2(-.27,.96),.41,.41)+.12*wave(p,vec2(.93,-.4),.68,.61);
 float stripe=.5+.5*sin(p.x*.016+p.y*.041+k*.4);
 float angle=pow(1.-max(0.,eye.y),3.5);
 vec3 c=mix(vec3(.116,.235,.24),vec3(.49,.59,.57),angle*.75)+k*.004+stripe*.012;
 vec3 spec=reflect(-normalize(viewDir),normalize(vec3(.027*sin(p.x*.21+tick*.28),1.,.035*sin(p.y*.26+k*.13))));
 c+=vec3(.98,.70,.41)*pow(max(0.,dot(spec,eye)),26.)*(.19+.12*sunWarm);
 float d=distance(cameraPosition,wp);c=mix(c,vec3(.54,.63,.6),1.-exp(-d*d*.00000013));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
const cityLightAnchor=new T.Vector3(-330,0,-90);
function configureShadow(center=null,span=null){
 sun.target.position.copy(center??cityLightAnchor);
 const a=span??780;
 Object.assign(sun.shadow.camera,{left:-a,right:a,top:a,bottom:-a});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.normalBias=.018+a*.00026;
 solar(Number($('#time').value));
}
function solar(t){
 const rad=(t-12)/12*Math.PI, alt=Math.max(.10,Math.cos(rad)*.75);
 const warm=T.MathUtils.clamp(Math.abs(t-12)/6,0,1), dir=new T.Vector3(Math.sin(rad+.64),alt,-.55+Math.sin(rad)*.34).normalize();
 // Keep the afternoon wash on the street facade; the time control is illustrative, not a historical sun reconstruction.
 dir.x=Math.max(dir.x,.21);dir.normalize();
 sun.position.copy(sun.target.position).addScaledVector(dir,920);
 sun.color.set('#fff6eb').lerp(new T.Color('#ffd4a0'),warm*.62);
 sun.intensity=3.08-warm*.32;hemi.intensity=1.16-warm*.13;
 fog.set('#c7d9dd').lerp(new T.Color('#d0cab5'),warm*.32);
 renderer.shadowMap.needsUpdate=true;scene.fog.color.copy(fog);waterUniforms.sunWarm.value=warm;waterUniforms.viewDir.value.copy(dir);
 const minutes=Math.round(t*60), out=$('.light output');out.textContent=`${Math.floor(minutes/60)}:${String(minutes%60).padStart(2,'0')}`;
}
$('#time').addEventListener('input',e=>solar(Number(e.target.value)));solar(Number($('#time').value));
let transit=null;
const profiles={
 river:{p:[625,300,320],t:[-389,15,-122],fov:38},
 street:{p:[-355,15,-223],t:[-475,15,-223],fov:45},
 atlas:{p:[-81,1060,-34],t:[-270,0,-25],fov:55}
};
function move(p,t,instant=false,fov=camera.fov){
 if(instant){camera.position.fromArray(p);orbit.target.fromArray(t);camera.fov=fov;camera.updateProjectionMatrix();orbit.update();return}
 transit={a:performance.now(),p0:camera.position.clone(),t0:orbit.target.clone(),p:new T.Vector3(...p),t:new T.Vector3(...t),f0:camera.fov,fov};
}
document.querySelectorAll('.mode button').forEach(btn=>btn.addEventListener('click',()=>{
 document.querySelectorAll('.mode button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 const q=profiles[btn.dataset.mode];configureShadow();move(q.p,q.t,false,q.fov);
}));
orbit.addEventListener('start',()=>{transit=null});
function resize(){
 const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;
 if(w>=850)camera.setViewOffset(w,h,Math.round(w*.075),0,w,h);else camera.clearViewOffset();
 camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);resize();
const picker=new T.Raycaster();let start=null, objs=[], byId=new Map(), areaById=new Map(), selected=null, highlight=null, entries=[];
const label=$('#callout');
function boxFor(o){return new T.Box3().setFromObject(o)}
function select(row,focus=false){
 selected=row;
 if(highlight){scene.remove(highlight);highlight.geometry.dispose();highlight.material.dispose();highlight=null}
 if(!row){label.hidden=true;return}
 const group=row.object, box=boxFor(group);
 const ctr=box.getCenter(new T.Vector3()),front=row.front;
 row.marker=front?new T.Vector3(front[0],box.max.y+3.1,front[2]):ctr.clone().setY(box.max.y+4);
 const ring=areaById.get(row.osmId||row.id)?.rings?.[0];
 if(ring?.length>2){
  const geom=new T.BufferGeometry().setFromPoints(ring.map(([x,z])=>new T.Vector3(x,.31,z)));
  highlight=new T.LineLoop(geom,new T.LineBasicMaterial({color:'#81ba94',transparent:true,opacity:.96,depthWrite:false}));
  highlight.renderOrder=6;scene.add(highlight);
 }
 $('#feature-kicker').textContent=row.number?('中山东一路 '+row.number+' 号'+(row.year?' · '+row.year:'')+(row.style?' · '+row.style:'')):row.detailed?'沿江首排 · 逐栋重建':'街区模型 · OSM';
 $('#feature-name').textContent=row.name||'未命名建筑';
 const details=row.summary||row.description||row.appearance||row.notes||row.features;
 $('#feature-text').textContent=Array.isArray(details)?details.join(' · '):(typeof details==='string'?details:(row.detailed?'独立立面与屋顶建模。细部比例为重建估计。':'使用 OSM 轮廓挤出建模。'));
 const h=Number(row.height??group.userData.height),hs=String(row.heightSource||group.userData.heightSource||'');
 const heightText=hs.startsWith('osm:height')||hs.includes('explicit')?'OSM 高度':hs.includes('municipal government')?'上海市公开资料':hs.includes('levels')?'按 OSM 楼层估算':hs.includes('estimate')||hs.includes('fallback')||hs.includes('default')||hs.includes('untagged')?'缺高，占位估算':row.detailed?'模型估高':'';
 $('#feature-meta').textContent=[row.detailed?'逐栋建模':'实测轮廓 / 挤出',Number.isFinite(h)?(`约 ${Math.round(h)} m · ${heightText}`):''].filter(Boolean).join('  /  ');
 label.textContent=row.name||'建筑';label.hidden=false;
 document.querySelectorAll('#list button').forEach(b=>b.setAttribute('aria-current',String(b.dataset.id===String(row.id))));
 if(focus){
  const s=box.getSize(new T.Vector3());
  configureShadow(new T.Vector3(ctr.x,12,ctr.z),Math.max(155,s.length()*1.42));
  if(row.front&&row.direction){
   const [x, ,z]=row.front,[dx,dz]=row.direction;
   const r=Math.max(65,(row.frontage||s.z)*1.24,s.y*1.89);
   const shift=r*.22;
   move([x+dx*r+dz*shift,Math.max(19,s.y*.66+7),z+dz*r-dx*shift],[x,Math.max(12,s.y*.47),z],false,42);
  }else{
   const r=Math.max(73,s.x*1.1,s.z*1.25,s.y*1.9);
   move([ctr.x+r,Math.max(18,ctr.y*.85+11),ctr.z+r*.31],[ctr.x,Math.max(12,ctr.y*.85),ctr.z],false,40);
  }
 }
}
function queryRows(){
 const query=$('#query').value.trim().toLowerCase().replace(/[\s号]/g,'');
 const rows=query?entries.filter(e=>[e.name,e.nameEn,e.number,e.id,e.alias].join(' ').toLowerCase().replace(/[\s号]/g,'').includes(query)):entries.filter(e=>e.detailed);
 const list=$('#list');list.replaceChildren();
 if(!rows.length){const p=document.createElement('p');p.textContent='没找到匹配建筑';list.append(p)}
 for(const row of rows.slice(0,45)){
  const b=document.createElement('button');b.type='button';b.dataset.id=String(row.id);
  const num=document.createElement('span'),nm=document.createElement('span');
  num.textContent=row.number||'·';nm.textContent=row.name||'未命名建筑';b.append(num,nm);b.addEventListener('click',()=>select(row,true));
  b.setAttribute('aria-current',String(selected?.id===row.id));list.append(b);
 }
}
$('#query').addEventListener('input',queryRows);$('#clear').addEventListener('click',()=>{$('#query').value='';queryRows();$('#query').focus()});
$('#query').addEventListener('keydown',e=>{if(e.key==='Enter')$('#list button')?.click();if(e.key==='Escape'){$('#query').value='';queryRows();}});
renderer.domElement.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY]});
renderer.domElement.addEventListener('pointerup',e=>{
 if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return;
 const b=renderer.domElement.getBoundingClientRect();picker.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),camera);
 for(const hit of picker.intersectObjects(objs,true)){
  for(let o=hit.object;o;o=o.parent)if(byId.has(o.uuid)){const r=byId.get(o.uuid);if(!$('#placeholders').checked&&String(r.heightSource||'').startsWith('illustrative:'))break;select(r);return}
 }
});
function frame(t){
 if(transit){
  const a=Math.min(1,(t-transit.a)/850), k=a*a*(3-2*a);
  camera.position.lerpVectors(transit.p0,transit.p,k);orbit.target.lerpVectors(transit.t0,transit.t,k);camera.fov=T.MathUtils.lerp(transit.f0,transit.fov,k);camera.updateProjectionMatrix();
  if(a>=1)transit=null;
 }
 orbit.update(); waterUniforms.tick.value=t/1000;
 if(selected?.marker){
  const p=selected.marker.clone().project(camera); const w=stage.clientWidth,h=stage.clientHeight;
  label.hidden=p.z<0||p.z>1||Math.abs(p.x)>.95||Math.abs(p.y)>.93;
  label.style.left=((p.x+1)*w/2)+'px';label.style.top=((1-p.y)*h/2)+'px';
 }
 renderer.render(scene,camera);
}
async function init() {
 const response=await fetch(new URL('./data/bund-osm.json', import.meta.url));
 if(!response.ok)throw Error('地理数据未找到');const data=await response.json();
 areaById=new Map(data.buildings.map(r=>[r.id,r]));
 const fine=makeFrontline(data);
 const skip=new Set(Array.from(fine.handled||[],String));const model=createContext(data,{skip,frontline:fine.group});scene.add(model.group);
 model.water.children.forEach(m=>{m.material=waterShader;m.receiveShadow=false});
 for(const o of model.buildings){const row={...o.userData,object:o,detailed:false};entries.push(row);byId.set(o.uuid,row);objs.push(o)}
 for(const o of fine.group.children){
  const ud=o.userData||{};
  const linked=(fine.entries||[]).find(r=>r.object===o||String(r.id)===String(ud.id||ud.osmId)||r.name===o.name);
  if(o.type!=='Group'&&!linked)continue;
  const row={...ud,...linked,object:o,detailed:true};row.id=row.id||row.osmId||o.uuid;row.name=row.name||o.name;row.number=row.number||row.address||row.no;
  entries.push(row);byId.set(o.uuid,row);objs.push(o);
 }
 const num=v=>Number.parseFloat(String(v||'').replace(/^\D+/,''))||999;
 entries.sort((a,b)=>Number(b.detailed)-Number(a.detailed)||num(a.number)-num(b.number)||String(a.id).localeCompare(String(b.id)));
 const untagged=model.buildings.filter(o=>String(o.userData.heightSource).startsWith('illustrative:')).length;
 $('#placeholder-count').textContent=untagged+' 栋 · 占位';
 $('#placeholders').addEventListener('change',e=>{model.placeholders.visible=e.target.checked;renderer.shadowMap.needsUpdate=true;});
 queryRows();
 const q=profiles.river;move(q.p,q.t,true,q.fov);status.hidden=true;
 renderer.setAnimationLoop(frame);
 window.bund={scene,camera,renderer,entries,data,fine,model,select,profiles,orbit,isMoving:()=>Boolean(transit)};
}
init().catch(e=>{status.textContent='无法载入：'+e.message;console.error(e)});
