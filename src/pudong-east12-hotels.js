// Metric X/Z, Y up. Each mass has a separately articulated street and roof line.
import * as T from 'three'
const {sin,cos,PI,hypot}=Math
const ring=r=>r.map(([x,y])=>[x,-y])
function workshop(){
 const root=new T.Group(), bins=new Map(), tones=new Map()
 function quad(k,c,a,b,d,e){
  if(!bins.has(k))bins.set(k,{p:[],rgb:[]})
  if(!tones.has(c))tones.set(c,new T.Color(c).toArray())
  const {p,rgb}=bins.get(k)
  for(const v of e?[a,b,d,a,d,e]:[a,b,d]){p.push(...v);rgb.push(...tones.get(c))}
 }
 function edge(a,b){
  const w=hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/w,v=(b[1]-a[1])/w
  const at=(x,y,z)=>[a[0]+u*x+v*z,y,a[1]+v*x-u*z]
  function strip(k,c,x,y,l,h,z,back){
   quad(k,c,at(x,y,z),at(x+l,y,z),at(x+l,y+h,z),at(x,y+h,z))
   if(back===undefined)return
   for(const i of [x,x+l])quad(k,c,at(i,y,z),at(i,y+h,z),at(i,y+h,back),at(i,y,back))
   for(const j of [y,y+h])quad(k,c,at(x,j,z),at(x+l,j,z),at(x+l,j,back),at(x,j,back))
  }
  return {w,at,strip}
 }
 function body(points,y,h,c,paint){
  let a=points.slice()
  if(T.ShapeUtils.isClockWise(a.map(([x,z])=>new T.Vector2(x,z))))a.reverse()
  const top=a.map(([x,z])=>[x,h,z])
  for(const t of T.ShapeUtils.triangulateShape(a.map(([x,z])=>new T.Vector2(x,z)),[]))quad(0,c,...t.map(i=>top[i]))
  a.forEach((p,i)=>{
   const q=a[(i+1)%a.length],s=edge(p,q)
   if(s.w<.01)return
   s.strip(0,c,0,y,s.w,h-y,0)
   paint?.(s,i,p,q)
  })
  return a
 }
 function finish(){
  const lamps=[]
  for(const [k,{p,rgb}] of bins){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
   g.computeVertexNormals()
   const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:[.75,.23,.39,.26][k],metalness:[.07,.36,.52,.24][k]})
   const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;root.add(o)
   lamps.push([k,m])
  }
  root.userData.setNight=(n,g=1)=>{for(const [k,m] of lamps){
   m.emissive.setHex([0x241d16,0x1a2b40,0xffcb85,0xffc087][k]);m.emissiveIntensity=n*[.085,.22,.08+.48*g,.46][k]
  }}
  return root
 }
 return {quad,body,edge,finish}
}
function inset(a,f){const x=a.reduce((s,v)=>s+v[0],0)/a.length,z=a.reduce((s,v)=>s+v[1],0)/a.length;return a.map(([u,v])=>[x+(u-x)*f,z+(v-z)*f])}
function canopy({w,strip},y,d){
 const l=Math.min(16,w*.75),x=(w-l)/2
 strip(0,0x3d3833,x,y,l,.39,d,0)
 strip(2,0xffdfa1,x,y+.04,l,.084,d+.02)
 for(const i of [x+.51,x+l-.78])strip(0,0x856746,i,0,.28,y,d-.35,d-.61)
 for(let i=0;i<5;i++)strip(1,0x243c47,x+l*i/5,.05,l/5-.1,y-.06,.28)
}
function mandarin(r){
 const {body,quad,finish}=workshop()
 for(const [index,part] of [r,...r.other_outlines].entries()){
  const h=index?45:103, n=index?12:24
  const pts=body(ring(part.outline),0,h-1,0x4b6774,(s,i)=>{
   const {w,strip,at}=s,m=Math.max(1,Math.round(w/2.08)),step=w/m
   for(let j=0;j<m;j++){
    const x=j*step
    strip(0,0xaac3c9,x,0,.103,h-1,.34,0)
    for(let f=0;f<n;f++){
     const y=5+f*(h-6)/n
     strip((j+Math.floor(f/3)*5)%11<2?3:1,[0x527b94,0x456c82,0x7899ae,0x607e97][(i*3+j+Math.floor(f/4))%4],x+.1,y,step-.12,(h-6)/n-.22,.08)
    }
    strip(0,0xd0d9db,x,h-3,.088,3,.37,.04)
   }
   for(let f=0;f<n;f++)strip(0,0x2c495b,0,5+f*(h-6)/n,w,.095,.16)
   strip(2,0xa7bfc2,0,h-1.2,w,.17,.29,0)
   strip(1,0x315267,0,.2,w,4.65,.041)
   if(w>19)canopy(s,4.54,2.95)
   if(!index&&w>22){
    for(let j=-5;j<=5;j++){
     const P=(t,d)=>at(w/2+sin(t)*d,h-10+cos(t)*d,.57)
     quad(2,0xf6ede3,P(j*.205-.09,.7),P(j*.205-.09,5),P(j*.205+.09,5),P(j*.205+.09,.7))
    }
   }
  })
  body(inset(pts,.76),h-1,h-.12,0x42535c)
  if(!index)for(const [x,z] of [[211,-910],[237,-881]]){
   for(let k=-2;k<=2;k++)body([[x+k*1.8,z],[x+k*1.8+1.6,z+.5],[x+k*1.8+1.2,z+2],[x+k*1.8-.4,z+1.5]],h-.9,h-.1,0x547256)
  }
  body(inset(pts,.46),h-.12,h,0x93a9ae)
 }
 return finish()
}
function kempinski(r){
 const {body,finish,quad}=workshop()
 const pt=(x,z)=>[-70.46+x*.834-z*.552,-781.978+x*.552+z*.834]
 function curtain(s,h,n,base=0){
  const {w,strip}=s,m=Math.max(1,Math.round(w/2.09)),b=w/m
  for(let i=0;i<m;i++){
   const x=i*b
   strip(0,0x658697,x,base,.079,h-base,.2,.017)
   for(let f=0;f<n;f++){
    const y=base+f*(h-base)/n
    strip((Math.floor(f/2)+i*3)%13<2?3:1,[0x275063,0x336474,0x254455,0x315865][(Math.floor(i/2)+f%2)%4],x+.08,y,b-.085,(h-base)/n-.18,.075)
   }
  }
  for(let f=0;f<n;f++)strip(0,0x213647,0,base+f*(h-base)/n,w,.134,.158)
 }
 body(ring(r.outline),0,21,0x354758,(s,i,p,q)=>{
  curtain(s,20.65,5);s.strip(2,0xcca574,0,20.68,s.w,.21,.29,0)
 })
 const main=[[-23,-29],[-17,-36],[-5,-40],[9,-40],[20,-35],[22,-25],[22,15],[7,15],[7,19],[-21,19],[-21,9],[-23,9]].map(v=>pt(...v))
 const a=body(main,0,119.6,0x203d4a,(s,i)=>{
  curtain(s,119.3,29,1)
  s.strip(0,0x172936,0,20,.49,99.6,.32,0)
  s.strip(2,0xcfa98b,0,119.36,s.w,.17,.2,0)
  if(s.w>12)for(let j=1;j<5;j++)s.strip(0,0x172939,j*s.w/5,111.4,1.72,1.07,.28)
 })
 const arc=Array.from({length:21},(_,j)=>pt(3+20*cos(j*PI/20),-23-22*sin(j*PI/20)))
 body(arc,0,117.7,0x2c515c,s=>curtain(s,117.6,29))
 body(inset(a,.59),119.6,120,0x77848a)
 const porch=Array.from({length:17},(_,j)=>pt(15*cos(j*PI/16),48+6*sin(j*PI/16)))
 body(porch,5.48,6.1,0x9b795a,s=>s.strip(2,0xf9d89c,0,5.59,s.w,.15,.05))
 for(const side of [-1,1])for(const d of [-1,1]){
  const v=(x,y,z)=>{let [a,b]=pt(x,y);return[a,z,b]}
  quad(0,0xa09a8b,v(8*side,50,0),v(8*side+.49,50,0),v(8*side+3*d+.49,50,5.59),v(8*side+3*d,50,5.59))
 }
 return finish()
}
function riverWing(r){
 const {body,quad,finish}=workshop()
 const a=body(ring(r.outline),0,97,0xe1ceb5,(s,i)=>{
  const {strip,w}=s,n=Math.floor((w-2.5)/3.15)
  if(n<1)return
  const u=(w-2.5)/n
  for(let j=0;j<n;j++){
   const x=1.25+j*u
   for(let f=0;f<23;f++){
    const y=f<4?f*5:20+(f-4)*4
    const h=f<4?4.33:2.89,d=f<4?.19:.36
    strip((Math.floor(f/3)+j)%8===1?3:1,0x4d6269,x+d,y+.55,u-d*2,h,.04)
    strip(0,0xaeb2a6,x+u/2,y+.53,.078,h,.1)
    strip(0,0xf5e9cf,x+d-.12,y+.41,u-d*2+.24,.15,.23,.012)
   }
   if(j%2===0)strip(0,0xf5e8cc,x,20,.27,76,.29,.02)
  }
  for(const y of [5,16,19.74,84,95.7,96.37])strip(2,0xffe6b3,0,y,w,.29,.53,0)
  for(const x of [0,w-.65])strip(0,0xeadabb,x,0,.65,96.91,.28,0)
  if(w>28)canopy(s,4.95,3.04)
 })
 const upper=inset(a,.69)
 body(inset(a,.93),97,98,0x375457)
 for(let i=0;i<a.length;i++){
  const j=(i+1)%a.length
  const p=(q,h)=>[q[0],h,q[1]]
  quad(0,0x476859,p(a[i],98),p(a[j],98),p(upper[j],106),p(upper[i],106))
 }
 body(upper,105.78,106.34,0x577469)
 return finish()
}
export const hotelEntries=[
 {id:'r12898502',name:'上海浦东文华东方酒店',aliases:['文华东方酒店','Mandarin Oriental Pudong'],height:103,facadeNormal:[-.46,-.89],build:mandarin,source:'https://www.mandarinoriental.com/en/shanghai/pudong/gallery'},
 {id:'w967281056',name:'上海凯宾斯基大酒店',aliases:['Grand Kempinski Hotel Shanghai','凯宾斯基酒店'],height:120,facadeNormal:[-.55,.83],build:kempinski,source:'https://www.kempinski.com/en/grand-kempinski-hotel-shanghai/gallery'},
 {id:'w281580982',name:'浦东香格里拉酒店·浦江楼',aliases:['浦江楼','香格里拉浦江楼','Pudong Shangri-La River Wing'],height:106.34,facadeNormal:[-.88,-.45],build:riverWing,source:'https://www.shangri-la.com/-/media/Shangri-La/shanghai_pudongshangrila/MSR/Service-Directory.pdf#page=1'},
].map(e=>({...e,parts:[]}))
