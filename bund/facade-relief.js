import * as T from 'three';

function addQuad(target,a,b,c,d){
 target.push(...a,...b,...c,...a,...c,...d)
}
function geom(positions){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();return g;
}
export function surround(A,x,y,zOuter,zBack,outer,inner,color,backColor){
 const o=outer.getPoints(11),i=inner.getPoints(11);
 const sill=(Math.max(...o.map(v=>v.y))-Math.max(...i.map(v=>v.y)))*.44;
 o.forEach(v=>{v.y-=sill;});
 if(o.length!==i.length)throw new Error('Incompatible profile loops');
 const ring=[],returns=[];
 for(let j=1;j<o.length;j++){
  const a=o[j-1],b=o[j],d=i[j-1],c=i[j];
  if(a.distanceToSquared(b)<1e-9)continue;
  const v=(p,z)=>[x+p.x,y+p.y,z];
  addQuad(ring,v(a,zOuter),v(b,zOuter),v(c,zOuter),v(d,zOuter));
  addQuad(returns,v(d,zOuter),v(c,zOuter),v(c,zBack),v(d,zBack));
  addQuad(ring,v(b,zOuter),v(a,zOuter),v(a,zOuter-.085),v(b,zOuter-.085));
 }
 for(const [arr,c] of [[ring,color],[returns,backColor]])if(arr.length){
  const g=geom(arr); A.add(g,0,0,0,c,'limestone');g.dispose();
 }
}
function cuts(shape,y){
 if(y<shape.low||y>=shape.high)return null;
 const q=[];
 const pts=shape.points;
 for(let j=1;j<pts.length;j++){
  const a=pts[j-1],b=pts[j];
  if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y))q.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
 }
 if(q.length<2)return null;
 return [Math.min(...q),Math.max(...q)];
}
// Tessellate a first-row elevation skin with actual openings. Intersections
// rather than blind polygon holes are used so hand-authored overlapping trims or
// paired arched bays cannot invalidate the envelope (the site body stays OSM).
export function installSkin(A,w,h,openings,bands,def){
 const depth=.198;
 const left=-w*.4999,right=w*.4999;
 const regions=[0,h];
 const holes=openings.map(({points,x,y})=>{
  const q=points.map(p=>({x:x+p.x,y:y+p.y}));
  return {points:q,low:Math.min(...q.map(p=>p.y)),high:Math.max(...q.map(p=>p.y))};
 });
 const levels=new Set(regions);
 for(const p of holes)for(const q of p.points)if(q.y>0&&q.y<h)levels.add(+q.y.toFixed(4));
 for(const b of bands){if(b.lo>0)levels.add(b.lo);if(b.hi<h)levels.add(b.hi);}
 const ys=[...levels].sort((a,b)=>a-b);const mats=new Map();
 for(let j=1;j<ys.length;j++){
  const y0=ys[j-1],y1=ys[j],mid=(y0+y1)/2;
  if(y1-y0<.0002)continue;
  const ink=bands.find(b=>b.lo<=mid&&mid<b.hi);
  const base=ink?.color??def.palette.stone, kind=ink?.kind??'stone', key=base+kind;
  if(!mats.has(key))mats.set(key,{color:base,kind,vertices:[]});
  const verts=mats.get(key).vertices;
  const margin=Math.min(.00001,(y1-y0)/100);
  const list=holes.map(o=>{
   const midcut=cuts(o,mid);if(!midcut||midcut[1]<=left||midcut[0]>=right)return null;
   const lo=cuts(o,y0+margin)??midcut, hi=cuts(o,y1-margin)??midcut;
   return {mid:midcut,lo,hi}
  }).filter(Boolean).sort((a,b)=>a.mid[0]-b.mid[0]);
  const groups=[];
  for(const x of list){
   const p=groups.at(-1);
   if(p&&p.mid[1]>=x.mid[0]){
    for(const k of ['lo','hi','mid']){p[k][0]=Math.min(p[k][0],x[k][0]);p[k][1]=Math.max(p[k][1],x[k][1]);}
   } else groups.push(x);
  }
  const C=(x)=>Math.max(left,Math.min(right,x));let s0=left,s1=left;
  for(const entry of [...groups,{lo:[right,right],hi:[right,right]}]){
   const z0=C(entry.lo[0]),z1=C(entry.hi[0]);
   if(z0>=s0&&z1>=s1&&(z0-s0)+(z1-s1)>.001)addQuad(verts,[s0,y0,depth],[z0,y0,depth],[z1,y1,depth],[s1,y1,depth]);
   s0=Math.max(s0,C(entry.lo[1]));s1=Math.max(s1,C(entry.hi[1]));
  }
 }
 for(const [_,m] of mats)if(m.vertices.length){const g=geom(m.vertices);A.add(g,0,0,0,m.color,m.kind);g.dispose();}
}
export function molding(A,x,y,z,w,h,d,color){
 const cross=[[-.50,0],[-.50,.42],[-.38,.49],[-.15,.67],[-.08,.98],[.12,.98],[.19,.76],[.34,.72],[.46,.56],[.50,0]];
 const p=[];let prev;
 for(const [dy,dz] of cross){
  if(prev){
   const yy0=y+prev[0]*h,yy1=y+dy*h,zz0=z+prev[1]*d,zz1=z+dz*d;
   addQuad(p,[x-w/2,yy0,zz0],[x+w/2,yy0,zz0],[x+w/2,yy1,zz1],[x-w/2,yy1,zz1]);
  }
  prev=[dy,dz];
 }
 const g=geom(p);A.add(g,0,0,0,color,'limestone');g.dispose();
}
export function classicalColumn(A,x,y,z,r,h,color,{fluted=false,ornate=false,material='limestone'}={}){
 if(h<.3||r<.01)return;
 const count=fluted?72:24, rings=fluted?11:7;
 // Entasis starts at the plinth, with actual fluting scooped between stone arrises.
 const vertices=[], idx=[];
 for(let j=0;j<=rings;j++) {
  const t=j/rings, taper=1-.15*t+.032*Math.sin(Math.PI*t);
  for(let k=0;k<=count;k++){
   const a=k/count*Math.PI*2, groove=fluted?Math.pow(.5+.5*Math.cos(18*a),2.3)*.105*Math.sin(Math.PI*clamp01(t)*.94):0;
   const off=r*(taper-groove);
   vertices.push(Math.sin(a)*off,h*t,Math.cos(a)*off);
   if(j>0&&k>0){const a0=(j-1)*(count+1)+k-1,b=a0+1,c=a0+count+1,d=c+1;idx.push(a0,b,d,a0,d,c);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);g.computeVertexNormals();
 A.add(g,x,y,z,color,material);g.dispose();
 for(const [ys,rs] of [[y+.12,1.14],[y+.22,1.05],[y+h-.15,.95],[y+h-.06,1.07]]){
  const trim=new T.TorusGeometry(r*rs,r*.105,6,24);trim.rotateX(Math.PI/2);A.add(trim,x,ys,z,color,material);trim.dispose();
 }
 if(ornate){
  // Four capitals occupy each visible shoulder rather than the old spherical crest.
  for(const ax of [-1,1]) for(const lift of [0,.15]){
   const ring=new T.TorusGeometry(r*(.23-lift*.28),r*.067,6,16);
   A.add(ring,x+ax*r*.65,y+h-.20-lift*r,z+r*.82,color,material);ring.dispose();
  }
 }
}
const clamp01=x=>Math.max(0,Math.min(1,x));
