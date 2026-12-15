// Measured plan edges, interpreted elevations. See docs/puxi-north63.md.
import * as T from 'three'
import {heritageMaterial,metricUV} from './materials.js'
const cream=0xe6d6bd,white=0xf4ead9,gray=0xa89885,iron=0x3d3936,gold=0xbb9157,red=0x963f2c,green=0x436f66
const glass=['#374956','#47606d','#334452','#526775']
const pi=Math.PI
function studio(record){
 const group=new T.Group(),bins=new Map(),p=record.rings[0].slice(0,-1)
 group.name=record.name
 let ox=0,oz=0,c=1,s=0
 function axes(x,z,angle=0){ox=x;oz=z;c=Math.cos(angle);s=Math.sin(angle)}
 function add(color,g,x,y,z,rz=0,rx=0){
  const key=typeof color==='string'?'glass':color===red?'slate':color===green?'copper':'ashlar'
  if(!bins.has(key))bins.set(key,{v:[],rgb:[]})
  const {v,rgb}=bins.get(key),k=new T.Color(color)
  g.rotateX(rx).rotateZ(rz).translate(x,y,z)
  const a=g.attributes.position
  for(let i=0;i<(g.index?.count??a.count);i++){
   const j=g.index?.getX(i)??i,u=a.getX(j),d=a.getZ(j)
   v.push(ox+c*u-s*d,Math.max(0,a.getY(j)),oz+s*u+c*d);rgb.push(k.r,k.g,k.b)
  }
  g.dispose()
 }
 function box(k,x,y,z,w,h,d,a=0){add(k,new T.BoxGeometry(w,h,d),x,y,z,a)}
 function cyl(k,x,y,z,r,h,t=r,n=12){add(k,new T.CylinderGeometry(t,r,h,n),x,y,z)}
 function mass(k,y,h,scale=1){
  axes(0,0)
  const x=p.reduce((a,b)=>a+b[0],0)/p.length,z=p.reduce((a,b)=>a+b[1],0)/p.length
  const shape=new T.Shape(p.map(([u,v])=>new T.Vector2((u-x)*scale,-(v-z)*scale)))
  add(k,new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}),x,y,z,0,-pi/2)
 }
 function edge(i){
  let [x,z]=p[i],[X,Z]=p[(i+1)%p.length]
  if(T.ShapeUtils.area(p.map(v=>new T.Vector2(...v)))>0){[x,X]=[X,x];[z,Z]=[Z,z]}
  axes((x+X)/2,(z+Z)/2,Math.atan2(Z-z,X-x));return Math.hypot(X-x,Z-z)
 }
 function ledge(w,y,k=cream,d=.45){box(gray,0,y-.15,.1,w,.18,d);box(k,0,y,d*.35,w+.08,.18,d+.15)}
 function sash(x,y,w,h,i,arch=false,z=0){
  const r=w*.5,H=arch?h-r:h,mid=y-h/2+H/2
  box(iron,x,mid,z+.05,w+.16,H+.14,.13)
  box(glass[Math.abs(i)%4],x,mid,z+.13,w,H,.06)
  box(iron,x,mid,z+.18,.06,H,.055)
  box(iron,x,mid+H*.23,z+.18,w,.07,.06)
  box(cream,x,y-h/2-.1,z+.14,w+.38,.17,.38)
  if(arch){
   const Y=mid+H/2
   add(glass[i%4],new T.CircleGeometry(r,16,0,pi),x,Y,z+.12)
   add(gray,new T.RingGeometry(r,r+.18,16,1,0,pi),x,Y,z+.2)
   for(let j=1;j<6;j++){const a=j*pi/6;box(iron,x+r*.5*Math.cos(a),Y+r*.5*Math.sin(a),z+.19,r,.05,.04,a)}
   box(cream,x,Y+r+.08,z+.22,.28,.33,.19)
  }
 }
 function rail(x,y,w,d){
  box(gray,x,y,d/2,w+.15,.23,d+.12)
  for(const t of [.21,.85,1])box(iron,x,y+t,d,w,.055,.06)
  const n=Math.ceil(w/.22)
  for(let j=0;j<=n;j++)box(iron,x-w/2+w*j/n,y+.55,d,.04,.95,.04)
  for(const k of [-1,1])box(iron,x+k*w/2,y+1,d/2,.06,.06,d)
 }
 function col(x,z,y,h,r){
  cyl(cream,x,y+h/2,z,r,h,r*.84,20)
  for(const [dy,f] of [[0,1.36],[.22,1.22],[.39,1.06],[h-.54,1.07],[h-.32,1.26],[h-.12,1.4]])cyl(white,x,y+dy+.07,z,r*f,.15)
 }
 function finish(){
  for(const [kind,{v,rgb}] of bins){
   const g=new T.BufferGeometry(),m=heritageMaterial(0xffffff,kind).clone()
   m.vertexColors=true;m.side=T.DoubleSide
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.computeVertexNormals();metricUV(g,m)
   const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
  }
  return group
 }
 return {axes,box,cyl,mass,edge,ledge,sash,rail,col,finish,add,p}
}
function post(r){
 const {mass,edge,ledge,box,col,cyl,sash,axes,add,finish}=studio(r)
 mass(0xb9a58b,0,23.7);mass(gray,23.7,.35)
 for(const i of [0,1,3,4,5]){
  const w=edge(i),n=i===4?1:Math.round(w/4.35),step=w/n
  for(const y of [3.2,19.1,19.55,20.55,23.55])ledge(w,y,cream,y===19.55?1.4:.82)
  for(let j=0;j<n;j++){
   const x=(j+.5)*step-w/2
   if(i!==4){
    sash(x,1.61,2,1.72,j)
    for(let f=0;f<3;f++)sash(x,5.99+5.18*f,step*.74,4.58,j+f)
    col(x-step/2+.18,.7,3.34,15.55,.61)
   }
   sash(x,22.01,2.1,1.47,j)
  }
 }
 edge(4)
 for(let j=0;j<9;j++)box(gray,0,.13+j*.24,2.15-j*.2,7.2-j*.12,.26,4.35-j*.4)
 sash(0,6.8,4.5,9.4,0,true)
 for(const a of [-1,1])col(a*2.97,.57,2.17,6.66,.46)
 box(iron,0,9.07,.81,7.5,.68,1.65)
 for(let t=-1;t<=1;t++)sash(t*2.3,15.59,1.79,3.41,t+2)
 for(let j=0;j<8;j++)box(cream,0,13.22,.7,7.9,.09,.06+j*.09)
 const a=Math.atan2(-.885,.466)
 axes(-904,-989,a)
 for(const [y,w,h] of [[24,12,.8],[24.5,11,.4],[28.1,9.1,7],[31.7,9.6,.39],[32.1,8.6,.47]])box(cream,0,y,0,w,h,w)
 for(let f=0;f<4;f++){
  axes(-904,-989,a+f*pi/2)
  add(iron,new T.CircleGeometry(1.9,40),0,28.2,4.57)
  add(white,new T.CircleGeometry(1.69,40),0,28.2,4.59)
  for(let i=0;i<12;i++){const q=i*pi/6;box(iron,1.43*Math.cos(q),28.2+1.43*Math.sin(q),4.64,.25,.09,.055,q)}
  for(const q of [.62,2.72])box(iron,.65*Math.cos(q),28.2+.65*Math.sin(q),4.67,1.38,.11,.06,q)
  for(const t of [-1,1])col(3.5*t,4.55,24.8,6.43,.46)
 }
 cyl(iron,0,35,0,3.1,5.6,3.1,8)
 for(let i=0;i<8;i++)col(3.47*Math.cos(i*pi/4),3.47*Math.sin(i*pi/4),32.35,5.44,.37)
 for(const [y,b,t,h] of [[38,4.8,4,.5],[38.75,4,2.5,1],[40,2.5,.83,1.5],[41,.84,.63,.58],[43,.085,.085,4]])cyl(green,0,y,0,b,h,t,8)
 return finish()
}
function consulate(r){
 const {mass,edge,ledge,box,col,cyl,sash,axes,rail,finish,add}=studio(r)
 mass(white,0,13.2);mass(red,13.2,1.24);mass(red,14.44,1,.94)
 for(let i=0;i<8;i++){
  const w=edge(i);ledge(w,7.9,cream);ledge(w,13.2,white)
  if(w<4)continue
  const n=Math.round(w/3.55)
  for(let j=0;j<n;j++){
   const x=(j+.5)*w/n-w/2
   sash(x,4.95,w/n*.63,4.15,j,true)
   sash(x,10.36,1.46,2.73,j)
   if(j%2===0)sash(x,14.08,.74,1.04,j,true)
  }
 }
 axes(-389,-917,.1)
 box(red,0,16.03,0,41,3,16)
 for(const t of [-1,1]){add(red,new T.BoxGeometry(41,.32,11.43),0,16.83,t*5.05,0,.46*t);box(white,t*12,18.5,1,1,3,1)}
 box(red,0,19.32,0,41,.2,.42)
 edge(1)
 for(const t of [-1,1])col(t*2,1,7.92,5,.27)
 rail(0,7.89,5,1.35)
 for(let i=0;i<12;i++)box(white,0,13.4+i*.35,.2,7-i*.49,.37,.42)
 axes(-403,-918,.1)
 box(white,0,18,0,5.4,6,5.4)
 cyl(white,0,22,0,2.88,2.6,2.64,8)
 for(let i=0;i<8;i++)col(2.71*Math.cos(i*pi/4),2.71*Math.sin(i*pi/4),20.87,2.46,.11)
 cyl(green,0,24.02,0,3,1.6,2.17,8);cyl(green,0,25.76,0,2.17,1.9,.32,8)
 cyl(iron,0,28.51,0,.06,4)
 for(const [i,k] of [white,0x294878,red].entries())box(k,1.1,30.22-i*.39,0,2.2,.39,.04)
 return finish()
}
function bellagio(r){
 const {mass,edge,ledge,box,col,cyl,sash,axes,rail,finish}=studio(r)
 mass(0xc2ac8d,0,19.5);mass(gray,19.5,.32)
 for(let i=0;i<=10;i++){
  const w=edge(i);ledge(w,5.3);ledge(w,18.95)
  if(w<2.5)continue
  const n=Math.round(w/3.85)
  for(let j=0;j<n;j++){
   const x=(j+.5)*w/n-w/2
   sash(x,2.8,2.52,4.56,j)
   sash(x,12,2.46,10.15,j)
   box(gold,x,10,.23,2.5,.17,.21)
   if(i===4)col(x-1.77,1.12,5.48,13.27,.52)
   else box(cream,x-1.73,12,.28,.48,12.81,.72)
  }
 }
 axes(-777,-1027,-.085)
 for(let j=-3;j<=3;j++){
  const W=14.42,X=j*W,D=Math.abs(j)%2===1?0:-2.4
  box(cream,X,30.25,D-10,W,21,20)
  box(gray,X,40.84,D-10,W,.32,20)
  for(let k=-1;k<=1;k++){
   const x=X+k*4.49
   for(let f=0;f<5;f++)sash(x,21.75+4.12*f,2.58,3.01,f+k+1,false,D)
   box(white,x-1.92,30.57,D+.26,.51,21.85,.67)
   box(gold,x-1.92,41.43,D+.24,.32,.71,.49)
  }
  box(cream,X,41.16,D-10,W+.14,.34,20.31)
  if(D)rail(X,19.81,W-.32,1.7)
 }
 axes(-721,-1033)
 cyl(cream,0,21.35,0,6,3.65,5.64,10)
 for(let j=0;j<12;j++)col(Math.cos(j*pi/6)*4.4,Math.sin(j*pi/6)*4.4,23,4.24,.19)
 cyl(gold,0,27.67,0,5.22,.98,4.21);cyl(cream,0,28.75,0,4.21,1.18,.6)
 return finish()
}
function shamei(r){
 const {mass,edge,ledge,box,col,cyl,sash,axes,rail,finish}=studio(r)
 mass(0x958778,0,22.45);mass(gray,22.45,.4)
 for(const i of [0,1,4,5]){
  const w=edge(i),n=Math.round(w/3.87)
  for(const y of [6.3,18.4,21.7,22.3])ledge(w,y)
  for(let j=0;j<n;j++){
   const x=(j+.5)*w/n-w/2
   sash(x,3.22,2.43,5.44,j,true)
   for(let f=0;f<4;f++){
    const y=8.32+f*3.96
    sash(x,y,1.77,3.02,j+f)
    if(f<3&&(j%3!==1||i===4))rail(x,y-1.48,2.45,1.03)
   }
   if(j%3===0){col(x-1.75,.36,6.55,11.6,.37);box(cream,x-1.75,20,.27,.67,3.1,.57)}
  }
 }
 axes(-800.42,-582.52)
 cyl(0xb6a894,0,11.4,0,4.69,22.8,4.69,36)
 for(let j=0;j<5;j++){
  axes(-800.42,-582.52,-1.55+j*.64)
  sash(0,3.15,2.09,5.74,j,false,4.69)
  for(let f=0;f<4;f++)sash(0,8.39+3.98*f,1.67,2.93,j+f,false,4.69)
  if(j<4)col(1.43,4.54,6.3,12.01,.37)
 }
 for(const y of [6.3,10.31,14.28,18.4,22.35])cyl(gray,0,y,0,5.37,.28,5.4,36)
 cyl(gray,0,24,0,3.67,2.48,3.46,28)
 axes(-822,-588,-.22);box(gray,0,24,0,15,2.32,7)
 return finish()
}
function guanglu(r){
 const {mass,edge,ledge,box,sash,axes,rail,finish,p}=studio(r)
 mass(0xd6c7a7,0,31.1);mass(gray,31.1,.25)
 for(let i=0;i<p.length;i++){
  const w=edge(i)
  for(const y of [4.75,12.77,30.75])ledge(w,y,white,.93)
  if(w<3)continue
  const n=Math.max(1,Math.round(w/3.12))
  for(let j=0;j<n;j++){
   const x=(j+.5)*w/n-w/2
   sash(x,2.4,w/n*.69,4.13,j)
   for(let f=0;f<7;f++)sash(x,6.85+3.59*f,w/n*.63,2.61,j+f)
   box(cream,x-w/n*.47,21.78,.23,.26,17.42,.51)
   for(let f=0;f<5;f++)box(gray,x,15.88+3.59*f,.09,1.24,.29,.2)
  }
  if(i===7||i===8){rail(0,4.98,w,1.45);rail(0,26.98,w,1.05)}
 }
 for(const [x,z,angle,h] of [[-706,-868,-2,13],[-697,-841,.01,6]]){
  axes(x,z,angle)
  for(let j=0;j<3;j++){
   const w=8-j*2.42
   box(cream,0,31.22+h*(j+.5)/3,0,w,h/3,w)
   for(const t of [-1,1]){
    box(white,t*w*.42,31.3+h*(j+.5)/3,0,.44,h/3+.49,w+.61)
    box(iron,t*w*.19,31.2+h*(j+.5)/3,w/2,.54,h/3-.68,.12)
   }
  }
 }
 return finish()
}
export const northEntries=[
 ['w11629370','上海邮政总局大楼',post,45,['上海邮政博物馆','北苏州路276号','General Post Office']],
 ['w24476069','俄罗斯驻上海总领事馆',consulate,30.51,['俄罗斯领事馆','黄浦路20号','Russian Consulate']],
 ['w744266710','上海苏宁宝丽嘉酒店',bellagio,41.79,['宝丽嘉酒店','Bellagio Shanghai']],
 ['w446937294','沙美大楼',shamei,25.24,['沙美银行','Shamei Building']],
 ['w293504471','光陆大楼',guanglu,44.54,['光陆大戏院','曙光剧场','Capitol Theatre']]
].map(([id,name,build,height,aliases],i)=>({
  id,name,build,height,aliases,
  source:[
    'https://www.shhk.gov.cn/xwzx/002006/20210129/a2000687-bb3c-440b-b275-ac7d3a581107.html',
    'https://commons.wikimedia.org/wiki/File:Russian_Consulate_General_in_Shanghai.jpg',
    'https://www.mgmhospitality.com/cn/bellagioshanghai/index',
    'https://sh.people.com.cn/n2/2025/0911/c134768-41348868.html',
    'https://lhsr.sh.gov.cn/ywdt/20241011/2ea69631-8c89-48ef-b03e-882968ad9734.html',
  ][i],
  facadeNormal:[[.76,.65],[-.26,.97],[.15,.99],[.77,.63],[-.81,-.59]][i],
}))
