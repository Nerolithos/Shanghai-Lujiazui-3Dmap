// OSM metres in Bund-local coordinates. References and uncertainty: docs/puxi-mid63.md
import * as T from 'three'
import { heritageMaterial,metricUV } from './materials.js'
const buff=0xe2c9a8,white=0xf5e4c6,red=0xa2513b,iron=0x332e2a,brass=0x9b7949,slate=0x524c4a
const {sin,cos,PI,hypot}=Math
function studio(record,night){
 const root=new T.Group(), bins=new Map()
 root.name=record.name;root.userData.buildingId=record.id
 const ring=record.rings[0].slice(0,-1)
 function tri(c,...pts){
  const kind=typeof c==='string'?'glass':c===red?'brick':c===slate?'slate':'limestone'
  if(!bins.has(kind))bins.set(kind,{v:[],rgb:[]})
  const {v,rgb}=bins.get(kind),col=new T.Color(c)
  for(const p of pts){v.push(...p);rgb.push(col.r,col.g,col.b)}
 }
 function q(c,a,b,d,e){tri(c,a,b,d,d,e,a)}
 function edge(a,b,n=1){
  const L=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
  const p=(x,y,z)=>[a[0]+u*x+n*v*z,y,a[1]+v*x-n*u*z]
  function box(c,x,y,z,w,h,d=.08){
   const A=p(x-w/2,y,z),B=p(x+w/2,y,z),C=p(x+w/2,y+h,z),D=p(x-w/2,y+h,z)
   const E=p(x-w/2,y,z-d),F=p(x+w/2,y,z-d),G=p(x+w/2,y+h,z-d),H=p(x-w/2,y+h,z-d)
   q(c,A,B,C,D);q(c,A,E,F,B);q(c,B,F,G,C);q(c,C,G,H,D);q(c,D,H,E,A)
   if(d>1)q(c,E,H,G,F)
  }
  function arch(c,x,y,r,z,t=.18,rise=r){
   const pt=(i,k)=>p(x+(r+k)*cos(i*PI/14),y+(rise+k)*sin(i*PI/14),z)
   for(let j=0;j<14;j++){
    q(c,pt(j,0),pt(j,t),pt(j+1,t),pt(j+1,0))
    tri('#253442',p(x,y,z-.01),pt(j,0),pt(j+1,0))
   }
   box(white,x,y+rise-.04,z+.05,.19,t+.1,.1)
  }
  function sash(x,y,w,h,i,z=0){
   box(iron,x,y,z+.039,w+.11,h+.12)
   box(['#3c4549','#495961','#29383f','#514c43'][i%4],x,y+.09,z+.062,w-.09,h-.09)
   box(iron,x,y+h*.7,z+.099,w,.052)
   box(iron,x,y,z+.093,.053,h)
   box(buff,x,y-.08,z+.18,w+.28,.12,.2)
  }
  return {L,p,box,arch,sash}
 }
 function shell(poly,lo,hi,c,cb,top=slate){
  const sign=Math.sign(poly.reduce((s,[x,z],i)=>s+x*poly[(i+1)%poly.length][1]-z*poly[(i+1)%poly.length][0],0))
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],f=edge(a,b,sign)
   q(c,[a[0],lo,a[1]],[b[0],lo,b[1]],[b[0],hi,b[1]],[a[0],hi,a[1]])
   cb?.(f,i)
  }
  for(const ix of T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(...p)),[]))tri(top,...ix.map(i=>[poly[i][0],hi,poly[i][1]]))
 }
 function round(x,z,y,h,r,t,c,N=20){
  const pt=(i,s,v)=>[x+s*cos(i*2*PI/N),v,z+s*sin(i*2*PI/N)]
  for(let i=0;i<N;i++){
   q(c,pt(i,r,y),pt(i+1,r,y),pt(i+1,t,y+h),pt(i,t,y+h))
   if(t)tri(c,pt(i,t,y+h),pt(i+1,t,y+h),[x,y+h,z])
  }
 }
 function finish(){
  for(const [kind,{v,rgb}] of bins){
   const g=new T.BufferGeometry(),m=heritageMaterial(0xffffff,kind).clone()
   m.vertexColors=true;m.side=T.DoubleSide
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.computeVertexNormals();metricUV(g,m)
   if(kind==='glass'&&night){
    m.onBeforeCompile=s=>{s.uniforms.uMidNight=night;s.fragmentShader='uniform float uMidNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vec3(.56,.31,.12)*uMidNight*smoothstep(.036,.10,vColor.r);\n#include <opaque_fragment>')}
    m.customProgramCacheKey=()=> 'mid-glass63'
   }
   const mesh=new T.Mesh(g,m);mesh.castShadow=kind!=='glass';mesh.receiveShadow=true;root.add(mesh)
  }
  return root
 }
 return {ring,shell,round,edge,finish,tri,q}
}
// The sisters really do share a design, but not a plan. Follow each actual concave
// street arc; use separate, straight chords for the recessed central vestibules.
function corner(r,{night},k){
 const {ring,shell,finish,edge}=studio(r,night)
 const {axis,arc,landing,H,tiers,skin}= [
  {axis:[-713,23],arc:[4,12],landing:[7,10],H:49.98,tiers:[[8,1],[3,.82],[2,.58],[1,.39]],skin:0xb19173},
  {axis:[-699,70],arc:[8,16],landing:[11,14],H:45.5,tiers:[[8,1],[3,.84],[2,.61],[1,.43]],skin:0xb6987a},
  {axis:[-746,84],arc:[10,16,0,3],landing:[13,16],H:58.5,tiers:[[8,1],[3,.8],[5,.55],[1,.45],[1,.36]],skin:0xafa18f}
 ][k]
 const isBank=k===2,N=isBank?18:14, pitch=(H-5.3)/(N-1),level=j=>j===0?0:5.1+(j-1)*pitch
 let base=0
 for(const [count,scale] of tiers){
  const hull=ring.map(p=>p.map((x,i)=>axis[i]+(x-axis[i])*scale)),hi=level(base+count)
  shell(hull,level(base),hi,skin,({L,box,sash,arch},i)=>{
   const curve=(i>=arc[0]&&i<=arc[1])||(isBank&&i<=3)
   const bays=Math.max(1,Math.round(L/(isBank?2.18:2.62))),step=L/bays
   box(buff,L/2,hi-.21,.19,L+.055,.2,.23)
   box(slate,L/2,hi-.35,.103,L,.09,.13)
   if(!base){
    box(isBank?0x796c5c:0xb99d7f,L/2,.05,.04,L,4.98)
    box(iron,L/2,.13,.18,L,.41,.2)
    box(buff,L/2,4.79,.33,L,.25,.39)
   }
   for(let j=0;j<bays;j++){
    const x=(j+.5)*step,w=step*(curve ? .64 : .56)
    if(step<.73)continue
    if(!base){
     sash(x,.6,w,3.59,j)
     if(curve&&!isBank)arch(buff,x,3.88,w/2,.15,.12,.47)
     box(buff,x-step*.46,.05,.35,step*.135,4.71,.42)
    }
    const pier=isBank?0xddd0ba:0xc6ab8a
    const y0=level(Math.max(1,base))
    if(isBank)box(0x524a41,x,y0,.042,w+.17,hi-y0-.39)
    if(curve||isBank){
     box(pier,x-step*.46,y0,.29,step*.14,hi-y0-.06,.31)
     box(buff,x-step*.46,y0,.36,.07,hi-y0-.01,.1)
    }
    for(let row=Math.max(1,base);row<base+count;row++){
     const y=level(row)+pitch*.21
     sash(x,y,w,pitch*.57,(row>>1)+j+i,isBank?.08:0)
     if(isBank)for(let b=-1;b<=1;b++)box(brass,x+b*w*.24,y-.57,.18,.068,.36)
     if(curve&&row===11&&!isBank)arch(buff,x,y+pitch*.56,w/2,.2,.12,.46)
    }
    if(base+count===N)box(buff,x-step*.44,hi-pitch,.34,.2,pitch+.2,.43)
   }
  })
  base+=count
 }
 const [a,b]=landing,s=Math.sign(ring.reduce((t,[x,z],i)=>t+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0))
 const {box,L}=edge(ring[a],ring[b],s)
 box(iron,L/2,.03,.57,L,4.57,1.06)
 for(let j=0;j<4;j++){
  const x=(j+.5)*L/4
  box('#403931',x,.16,.62,L*.21,3.1)
  box(brass,x,.17,.7,.042,3.13)
  box(brass,x+.11,1.25,.79,.049,.72,.11)
 }
 box(isBank?iron:buff,L/2,3.62,1.87,L+.72,.21,2.1)
 box(brass,L/2,3.84,1.87,L+.55,.072,2.1)
 for(let j=-3;j<=3;j++)box(brass,L/2+j*.44,4,.69,.19,.37)
 return finish()
}
function tradingHouse(r,{night},amp){
 const {shell,round,ring,finish,q,tri,edge}=studio(r,night)
 const top=amp?15.7:14.4
 shell(ring,0,top,red,({L,p,box,arch,sash},i)=>{
  for(const y of [.38,4.08,8.06,12.02,top-.29]){
   box(buff,L/2,y,.22,L+.13,.19,.28);box(white,L/2,y+.19,.29,L+.18,.082,.35)
  }
  if(L<3)return
  const front=i===(amp?1:0),n=front?(amp?9:10):Math.round(L/3.23),d=L/n
  for(let j=0;j<n;j++){
   const x=d*(j+.5),main=front&&j===(amp?4:9)
   if(main){
    box(red,x,.04,.39,d+.61,top+1.23,1.17)
    box(buff,x,top+1.26,.65,d+1.17,.42,.88)
    box(iron,x,.08,.44,1.99,2.68)
    arch(buff,x,2.73,1,.53,.24)
    for(const sign of [-1,1]){
     const [X,,Z]=p(x+sign*1.25,0,.65)
     round(X,Z,.19,3.42,.173,.142,buff);round(X,Z,3.61,.24,.27,.27,white)
    }
   }
   for(let k=main?1:0;k<4;k++){
    const y=k*3.96+.96,w=d*(amp&&k===2?.81:.58),h=k===3?1.18:2.17
    const z=main?.42:0
    if(!amp&&front&&k<3){
     box(buff,x-d/2,y-.81,.38,.26,3.35,.47)
     arch(buff,x,y+1.94,d*.44,.43,.15,k===0?.87:.62)
    }
    sash(x,y,w,h,k+j,z)
    if(amp&&k===2)box(iron,x,y,z+.12,.08,h)
    if(main||(!amp&&k===0)||amp&&k===2)arch(main?white:buff,x,y+h,w/2,z+.17,.13,k===0?.28:.53)
    if(amp&&front&&k===1&&[1,7].includes(j)){
     arch(buff,x,y+h+.02,w*.57,.28,.22,.65)
     for(const t of [-1,1])box(buff,x+t*w*.63,y-.11,.27,.21,h+.22,.31)
    }
    if(amp&&front&&k===2)for(const t of [-1,1])box(buff,x+t*w*.22,y,.17,.085,h,.2)
    if(front&&amp&&[0,3,5,8].includes(j)){
     box(red,x+(j<4?-1:1)*d*.42,.14,.28,.43,top-.14,.38)
     box(buff,x+(j<4?-1:1)*d*.42,top-.32,.32,.56,.41,.45)
    }
    if(front&&k===1&&!main){
     box(white,x,y-.21,.35,w+.3,.17,.4)
     for(let l=-3;l<=3;l++)box(buff,x+w*l/7,y,.22,.062,.48)
     box(white,x,y+.46,.28,w+.26,.07,.19)
    }
   }
   if(front&&[1,n-2].includes(j)){
    const gable=(w,y,h,z,c)=>tri(c,p(x-w,y,z),p(x+w,y,z),p(x,y+h,z))
    gable(d,top-.51,2.72,.51,buff);gable(.85*d,top-.51,2.29,.54,red)
    sash(x,top-.48,1,.85,1,.56)
    q(slate,p(x-d,top-.51,.51),p(x,top+2.21,.51),p(x,top+2.21,-5),p(x-d,top-.51,-5))
    q(slate,p(x+d,top-.51,.51),p(x,top+2.21,.51),p(x,top+2.21,-5),p(x+d,top-.51,-5))
   }
  }
  if(L>10){
   const e=Math.min(3.6,L*.22)
   q(slate,p(0,top,0),p(L,top,0),p(L-e,top+1.44,-e),p(e,top+1.44,-e))
   for(let t=4;t<L-3;t+=7)box(red,t,top,-1.62,.82,2.11,1.18)
  }
 })
 const [x,z]=amp?[-643.07,-607.94]:[-670.29,-450.75],R=amp?2.22:2.55
 round(x,z,.05,top+.32,R,R,red,32)
 for(let i=0;i<10;i++){
  const pt=j=>[x+R*cos(j*PI/5),z+R*sin(j*PI/5)]
  const {sash,L}=edge(pt(i),pt(i+1))
  for(let j=0;j<4;j++)sash(L/2,1.02+3.91*j,.84,j===3?1.16:1.97,i+j,.15)
 }
 for(let y=4;y<=top+1;y+=4)round(x,z,y,.18,R+.19,R+.19,buff,32)
 if(amp)round(x,z,top+.37,.25,R+.28,R+.26,buff)
 else{
  round(x,z,top+.37,6.02,R+.44,.08,slate,32)
  round(x,z,top+6.39,1.04,.087,.044,brass)
 }
 return finish()
}
export const midEntries=[
 ['w232498681','都城饭店',49.98,['新城饭店','江西中路180号','Hotel Metropole'],14,'https://www.thepaper.cn/newsDetail_forward_16351193'],
 ['w380340010','福州大楼',45.5,['汉弥尔登大楼','汉弥尔顿大楼','江西中路170号','Hamilton House'],14,'https://www.thepaper.cn/newsDetail_forward_16351193'],
 ['w447017703','建设大厦',58.5,['建设大楼','江西中路181号','Development Building'],18,'https://thirdpage.thepaper.cn/h5/jrtt/31155355'],
 ['w380339971','安培洋行大楼',17.91,['圆明园路97号','Ampire Building'],4,'https://davidchipperfield.com/projects/rockbund-project'],
 ['w494081643','仁记洋行大楼',21.83,['滇池路100号','Gibb Livingston'],4,'https://web.chinamshare.com/shhpdst/tzypc/dacl/26944871.shtml']
].map(([id,name,height,aliases,floors,source],i)=>({id,name,height,aliases,floors,source,build:(r,ctx)=>i<3?corner(r,ctx,i):tradingHouse(r,ctx,i===3)}))
