import { westGrades } from './west-bridge-grades.js'
import { installPedestrianMall } from './nanjing.js'
import * as T from 'three';
import {createWaibaidu,waibaiduWays} from './waibaidu.js'
import { wallTop, roofcraft } from './roofcraft.js'
import { heritageMaterial, metricUV } from './materials.js';

export const colorSeed = s => Array.from(String(s)).reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0)|0,31)>>>0;
const flat = (hex, roughness=.9) => new T.MeshStandardMaterial({color:hex,roughness});
const trim = (r) => r.length>3 && r[0][0]===r.at(-1)[0] && r[0][1]===r.at(-1)[1] ? r.slice(0,-1) : r;
function path(pts, Type=T.Path) {
 const shape=new Type(); trim(pts).forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();return shape;
}
export function poly(rings,height=0) {
 const s=path(rings[0],T.Shape);s.holes=rings.slice(1).map(r=>path(r));
 const g=height ? new T.ExtrudeGeometry(s,{depth:height,steps:1,bevelEnabled:false,curveSegments:1}) : new T.ShapeGeometry(s,1);
 g.rotateX(-Math.PI/2);return g;
}
const ground=flat('#bcb6a5'), seawall=flat('#968e7e'), roads=flat('#7d8285'), minor=flat('#a09c90'), main=flat('#626a71'), watermat=flat('#537b85',.57);
const tones=['#bebbb0','#b4ae9f','#d0c4ab','#a3a6a8','#c4c2bd','#bba48b','#b4b3a1'].map((c,i)=>heritageMaterial(c,['limestone','ashlar','limestone','granite','limestone','terracotta','limestone'][i]));
const caps=['#cecbc0','#b7b4a9','#a8a59e','#c1c1b6','#c4bbb0','#b1a8a0','#cfcdc5'].map(c=>heritageMaterial(c,'granite'));
export function approxWidth(kind, tags={}) {
 const explicit=Number.parseFloat(tags.width);if(Number.isFinite(explicit)&&explicit>=1&&explicit<65)return explicit;
 return ({motorway:19,trunk:16,primary:14,secondary:9,tertiary:7,residential:6,unclassified:5.5,service:3.4,footway:2.2,pedestrian:4.5,cycleway:2.5,steps:1.7,living_street:4.3,path:1.2})[kind]||3.5;
}
function ribbon(line, width, y, height=0) {
 const pos=[], idx=[]; const pts=line.filter((p,i)=>!i||Math.hypot(p[0]-line[i-1][0],p[1]-line[i-1][1])>.04);
 function side(a,b){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return [-dz/l,dx/l];}
 for(let i=0;i<pts.length;i++){
  const [x,z]=pts[i], left=side(pts[Math.max(0,i-1)],pts[i===0?1:i]),right=side(pts[i===pts.length-1?i-1:i],pts[Math.min(pts.length-1,i+1)]);
  const sx=left[0]+right[0],sz=left[1]+right[1], m=Math.hypot(sx,sz)||1, w=Math.min(width*.78,width*.5/Math.max(.55,(sx*right[0]+sz*right[1])/m));
  const level=Array.isArray(y)?y[i]:y;
  pos.push(x+sx/m*w,level,z+sz/m*w,x-sx/m*w,level,z-sz/m*w);
  if(i){const n=(i-1)*2;idx.push(n,n+2,n+1,n+1,n+2,n+3)}
 }
 // Close the deck underside and both fascias without another draw call.
 if(height>0){
  const n=pos.length/3,faces=idx.length;
  for(let i=0;i<n;i++)pos.push(pos[3*i],Math.max(-.015,pos[3*i+1]-height),pos[3*i+2]);
  for(let j=0;j<faces;j+=3)idx.push(n+idx[j+2],n+idx[j+1],n+idx[j]);
  const side=(a,b)=>idx.push(b,a,n+a,b,n+a,n+b);
  for(let i=0;i<n-2;i+=2){side(i,i+2);side(i+3,i+1)}
  side(1,0);side(n-2,n-1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const finiteRing=r=>Array.isArray(r)&&r.length>2&&r.every(p=>Number.isFinite(p?.[0])&&Number.isFinite(p?.[1]));
const goodRings=r=>Array.isArray(r)&&r.length&&r.every(finiteRing);
function mesh(g,m,ys=0){const o=new T.Mesh(g,m);o.position.y=ys;o.receiveShadow=true;return o}
function mergeTriangleParts(parts) {
 if(!parts.length)return null;
 const arrays={position:[],normal:[],uv:[]};
 for(const geo of parts){
  const g=geo.index?geo.toNonIndexed():geo;
  for(const key of Object.keys(arrays)){const v=g.getAttribute(key);if(v)for(const a of v.array)arrays[key].push(a);}
  if(g!==geo)g.dispose();geo.dispose();
 }
 const g=new T.BufferGeometry(); for(const k of ['position','normal'])g.setAttribute(k,new T.Float32BufferAttribute(arrays[k],3));
 if(arrays.uv.length===arrays.position.length/3*2)g.setAttribute('uv',new T.Float32BufferAttribute(arrays.uv,2));
 return g;
}
export function createContext(data,{skip=new Set(),frontline=null,preview=true,drawGround=true,drawWater=true,roadIds=null,addTree=null,night=null,massingHidden=new Set(),roofExclusions=new Set(),bridgeGrades=null}={}) {
 const g=new T.Group();g.name='The Bund - OSM context and heritage façades';
 const outline=Array.isArray(data.boundary?.[0]?.[0])?data.boundary:[data.boundary];
 if(drawGround&&goodRings(outline))g.add(mesh(poly(outline,.6),ground,-.6));
 const dryPolys=Array.isArray(data.land)?data.land:[];
 for(const row of dryPolys)if(drawGround&&goodRings(row.rings))g.add(mesh(poly(row.rings),ground,.006));
 const tex=new T.Group();tex.name='Huangpu and Suzhou Creek';
 const waters=(data.water||[]).filter(x=>goodRings(x.rings));
 // All water meshes sit above the ground-grade envelope; floors below street elevation remain graphical only.
 for(const row of drawWater?waters:[]){
  const o=mesh(poly(row.rings),watermat,.035);o.name=row.name||'Open water';o.userData.water=true;tex.add(o);
 }
 if(tex.children.length)g.add(tex);
 const rs=new Map();
 const grades=bridgeGrades??westGrades(data.roads.filter(r=>!roadIds||roadIds.has(r.id)),data.boundary,(data.water||[]).filter(w=>w.tags?.water==='river'));
 const hasWaibaidu=data.roads?.some(r=>r.id==='w27498117');
 for(const row of data.roads||[]) {
  if(roadIds&&!roadIds.has(row.id))continue;
  if(waibaiduWays.has(row.id)&&hasWaibaidu)continue;
  if(!Array.isArray(row.line)||row.line.length<2)continue;
  const profile=grades.get(row.id),line=profile?.line??row.line;
  const kind=row.kind||'service', tags=row.tags||{};
  if(tags.tunnel==='yes'||tags.location==='underground')continue;
  const foot=/footway|path|steps|pedestrian|cycleway/.test(kind);
  const cls=foot?'path':/primary|trunk|motorway/.test(kind)?'main':'minor';
  const levels=Number(tags.layer)||0;
  const y=tags.bridge==='yes'?(1.15+Math.max(0,levels)*1.65):foot?.100:cls==='main'?.122:.110;
  const widths=approxWidth(kind,tags);
  const rowKey=cls;
  if(!rs.has(rowKey))rs.set(rowKey,[]);
  const depth=profile ? (foot ? .13 : .48) : 0;
  rs.get(rowKey).push(ribbon(line,widths,profile?.heights??y,depth));
  if(cls==='main'){
   if(!rs.has('mark'))rs.set('mark',[]);
   let phase=(colorSeed(row.id)%12);
   for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let d=phase;d+2.0<l;d+=12){const at=t=>[a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l];const h=profile?.heights;
      const height=t=>h?h[i-1]+(h[i]-h[i-1])*t/l+.008:y+.008;
      rs.get('mark').push(ribbon([at(d),at(d+2.0)],.15,[height(d),height(d+2)]));}
    phase=(phase-l%12+12)%12;
   }
  }
 }
 const mats={path:minor,main,minor:roads,mark:flat('#cfc5a2')};for(const [k,v]of rs){const m=mesh(mergeTriangleParts(v),mats[k]);m.name=k+' road surfaces';g.add(m);}
 const rows=new T.Group(); rows.name='OSM buildings';
 const buildings=[], cityBatches=new Map(), placeholders=new T.Group();
 placeholders.name="Background buildings without mapped height or storeys";
 for(const row of data.buildings||[]){
  const id=String(row.id);
  if(skip.has(id)||(row.osmType&&skip.has(row.osmType[0]+id))||!goodRings(row.rings))continue;
  const h=Number(row.height);if(!Number.isFinite(h)||h<.9)continue;
  const j=colorSeed(id)%tones.length;
  const g=poly(row.rings,wallTop(row));metricUV(g,tones[j],(colorSeed(row.id)>>>8)%17);
  const o=mesh(g,[caps[j],tones[j]]);
  o.castShadow=h>=8;o.name=row.name||('OSM '+id);o.userData={building:true,id,name:row.name||null,height:h,heightSource:row.heightSource||row.height_source||'',tags:row.tags||{}};buildings.push(o);
  if(massingHidden.has(id))continue; // retain the collision/selection source, not its rendering
  if(!preview)rows.add(o);
  else for(const part of o.geometry.groups){
   const mat=o.material[part.materialIndex], geom=new T.BufferGeometry();
   for(const key of ['position','normal','uv']){
    const attr=o.geometry.getAttribute(key);if(!attr)continue;
    const n=attr.itemSize;geom.setAttribute(key,new T.Float32BufferAttribute(attr.array.slice(part.start*n,(part.start+part.count)*n),n));
   }
   const approximate=String(row.heightSource||'').startsWith('illustrative:');
   const key=mat.uuid+':'+approximate;
   if(!cityBatches.has(key))cityBatches.set(key,{mat,approximate,parts:[]});
   cityBatches.get(key).parts.push(geom);
  }
 }
 for(const {mat,approximate,parts} of cityBatches.values()){
  const o=mesh(mergeTriangleParts(parts),mat);o.castShadow=true;(approximate?placeholders:rows).add(o);
 }
 if(preview)rows.add(placeholders);
 const craftedRoofs=roofcraft(data.buildings.filter(b=>!skip.has(b.id)&&!roofExclusions.has(b.id)),g,night);
 g.add(rows);decorate(data,g,addTree,night);if(frontline)g.add(frontline);
 return {group:g,water:tex,buildings,placeholders,roadMeshes:rs,craftedRoofs};
}

// Landscape strips follow the mapped west bank. Plant spacing and small
// structures are visual interpretation, not an inventory of individual trees.
function decorate(data,g,addTree,night) {
 installPedestrianMall(data,g);
 const river=(data.water||[]).find(w=>String(w.id).startsWith('w71118583'))||(data.water||[])[0];
 const bank=river?.rings?.[0];
 if(bank?.length>10){
  const line=[];
  for(let z=-790;z<272;z+=6){
   const xs=[];for(let i=0;i<bank.length;i++){
    const a=bank[i],b=bank[(i+1)%bank.length];
    if((a[1]<=z&&b[1]>z)||(b[1]<=z&&a[1]>z))xs.push(a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));
   }
   if(xs.length>=2)line.push([Math.min(...xs)-3.3,z]);
  }
  if(line.length>3){
   const pathMat=flat('#c1b5a2'), edge=flat('#ddd1b9'), lawn=flat('#96997b');
   const strips=new T.Group();strips.name='Riverside promenade - interpreted streetscape';
   strips.add(mesh(ribbon(line,6.5,.145),pathMat));
   strips.add(mesh(ribbon(line.map(([x,z])=>[x+2.1,z]),.75,.46),edge));
   for(let i=5;i<line.length-6;i+=11){
    // Small planted bays leave clear gaps at promenades and access paths.
    strips.add(mesh(ribbon(line.slice(i,i+6).map(([x,z])=>[x-11,z]),5.6,.19),lawn));
   }
   const bark=flat('#786b51');
   const foliage=['#71664a','#777e58','#576d57','#6a7751'].map(c=>flat(c));
   const pieces=new Map(), sourceTrunk=new T.CylinderGeometry(.14,.22,1,7);
   const sourceLeaves=new T.IcosahedronGeometry(1,1);
   const stamp=(geo,m,x,y,z,sx,sy,sz)=>{
    if(!pieces.has(m))pieces.set(m,[]);
    const copy=geo.clone();copy.scale(sx,sy,sz).translate(x,y,z);pieces.get(m).push(copy);
   };
   for(let i=5;i<line.length-6;i+=3){
    const [x,z]=line[i]; const n=colorSeed('westbank'+i);
    if(n%9===0)continue;
    const h=4.6+(n%27)*.07,r=h*.30;const xx=x-11+((n>>8)&3)*.4;
    if(Math.hypot(xx+338.178,z+750.797)<28)continue; // memorial plaza
    if(addTree){addTree(xx,z,h,n%8,n);continue;}
    stamp(sourceTrunk,bark,xx,(h*.66)/2,z,1,h*.66,1);
    stamp(sourceLeaves,foliage[n%4],xx,h*.81,z,r,r*.84,r*.93);
    stamp(sourceLeaves,foliage[(n+1)%4],xx+r*.52,h*.68,z-r*.20,r*.64,r*.65,r*.55);
   }
   for(const [mat,p] of pieces){const m=mesh(mergeTriangleParts(p),mat);m.castShadow=true;strips.add(m);}
   sourceTrunk.dispose();sourceLeaves.dispose();g.add(strips);
  }
 }
 const bridge=createWaibaidu(data.roads||[],night)
 if(bridge)g.add(bridge)
}
