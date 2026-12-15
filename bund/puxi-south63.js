// Local +Z faces south, +X east. Each eave is lofted from its own ridge
// to the turned-up corners, rather than a scaled box with a roof texture.
import * as T from 'three'
import {heritageMaterial,metricUV} from './materials.js'
const tile=0x41474c,cap=0x707574,red=0x922f21,tea=0x793221,oak=0x502d23,
  white=0xf4edda,gold=0xd9a34a,grit=0xb5aa94,black=0x282827,glass=0x3a535e
const {sin,cos,PI}=Math
function craft(record,desc,night) {
  const root=new T.Group(),bins=new Map()
  root.name=desc.name
  const [cx,cz,angle]=desc.axis
  root.position.set(cx,0,cz);root.rotation.y=angle
  let local=(x,y,z)=>[x,y,z]
  function quad(c,a,b,d,e) {
    const kind=c===tile||c===cap?'slate':c===glass?'glass':c===oak||c===tea||c===red?'wood':'limestone'
    if(!bins.has(kind))bins.set(kind,{p:[],rgb:[]})
    const {p,rgb}=bins.get(kind),col=new T.Color(c)
    for(const v of [a,b,d,d,e,a]){p.push(...local(...v));rgb.push(col.r,col.g,col.b)}
  }
  function box(c,x,y,z,w,h,d){
    const q=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>[x+i*w/2,y-h/2,z+j*d/2])
    const t=q.map(([a,b,k])=>[a,b+h,k])
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(c,q[i],q[j],t[j],t[i])}
    quad(c,...t);quad(c,...q.reverse())
  }
  function round(c,x,y,z,r,h,rt=r,n=12){
    const at=(i,b)=>[x+(b?rt:r)*sin(i*2*PI/n),y+b*h,z+(b?rt:r)*cos(i*2*PI/n)]
    for(let i=0;i<n;i++)quad(c,at(i,0),at(i+1,0),at(i+1,1),at(i,1))
  }
  function face(x,z,a,draw){
    const prior=local
    local=(u,y,v)=>prior(x+u*cos(a)+v*sin(a),y,z-u*sin(a)+v*cos(a))
    draw();local=prior
  }
  function plaque(text,x,y,z,w,h,vertical=false) {
    box(black,x,y,z,w,h,.14)
    for(const s of [-1,1]){
      box(gold,x+s*(w/2-.055),y,z+.08,.045,h,.03)
      box(gold,x,y+s*(h/2-.055),z+.08,w,.045,.03)
    }
    if(typeof document==='undefined')return
    const cv=document.createElement('canvas');cv.width=Math.round(w*88);cv.height=Math.round(h*88)
    const ctx=cv.getContext('2d');ctx.fillStyle='#ebc577';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold '+Math.min(vertical?cv.width*.83:cv.height*.81,vertical?cv.height/text.length:cv.width/text.length)+'px serif'
    if(vertical)Array.from(text).forEach((v,i)=>ctx.fillText(v,cv.width/2,cv.height*(i+.5)/text.length))
    else ctx.fillText(text,cv.width/2,cv.height/2)
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
    const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,alphaTest:.3}))
    const p=local(x,y,z+.11),q=local(x,y,z+1)
    label.position.set(...p);label.rotation.y=Math.atan2(q[0]-p[0],q[2]-p[2]);root.add(label)
  }
  function roof(x,z,y,w,d,h,ridge,lift=.9){
    for(let side=0;side<4;side++)face(x,z,side*PI/2,()=>{
      const u=(side%2?d:w)/2,v=(side%2?w:d)/2
      const end=side%2?0:ridge/2,back=side%2?ridge/2:0
      const at=(s,t,b=0)=>[s*(end+(u-end)*t),y+h*(1-t)**1.6+lift*t*t*s**6+b,back+(v-back)*t]
      const count=Math.ceil(u*2.7)
      for(let i=0;i<count;i++){
        const s=2*i/count-1,j=s+2/count
        for(let k=0;k<6;k++){
          const t=k/6,l=(k+1)/6
          quad(i%4?tile:0x474b4e,at(s,t),at(j,t),at(j,l),at(s,l))
          quad(cap,at(s,t,.035),at(s+.14/count,t,.035),at(s+.14/count,l,.035),at(s,l,.035))
          if(!i)quad(cap,at(s,t,.04),at(s,t,.27),at(s,l,.27),at(s,l,.04))
        }
        quad(oak,at(s,1),at(j,1),at(j,1,-.24),at(s,1,-.24))
        quad(tea,at(s,1,-.24),at(j,1,-.24),at(j,.61,-.34),at(s,.61,-.34))
      }
    })
    box(cap,x,y+h+.14,z,ridge+.12,.32,.36)
    for(const s of [-1,1])for(let k=0;k<4;k++)box(cap,x+s*(ridge/2+.13*k),y+h+.22+.073*k*k,z,.21,.39,.36)
  }
  function gallery(x,z,w,d,y,h,n,m,c,balcony=false){
    box(oak,x,y+h/2,z,w,h,d)
    for(let side=0;side<4;side++)face(x,z,side*PI/2,()=>{
      const width=side%2?d:w,depth=(side%2?w:d)/2,bays=side%2?m:n,p=width/bays
      for(let i=0;i<=bays;i++){
        const a=-width/2+i*p
        round(c,a,y,depth+.36,.145,h,.12,8)
        round(grit,a,y,depth+.36,.205,.29,.18,8)
        for(let k=0;k<3;k++)box(k===1?gold:c,a,y+h-.63+k*.18,depth+.37,.44+k*.32,.16,.54+.38*k)
        if(i===bays)continue
        const b=a+p/2
        box(glass,b,y+h*.51,depth+.03,p-.27,h*.66,.07)
        for(let j=1;j<6;j++)box(c,a+j*p/6,y+h*.52,depth+.09,.06,h*.72,.08)
        for(const j of [.25,.69,.81])box(c,b,y+h*j,depth+.1,p,.075,.1)
        if(balcony){
          for(let j=0;j<6;j++)box(c,a+j*p/6,y+.56,depth+.81,.07,.94,.07)
          for(const j of [.18,.77,1.01])box(c,b,y+j,depth+.81,p,.085,.12)
        }
      }
      box(c,0,y+h-.26,depth+.37,width+.53,.29,.41)
      box(gold,0,y+h-.32,depth+.59,width,.045,.055)
    })
  }
  function lantern(x,y,z){
    round(gold,x,y-.64,z,.06,.48)
    round(0xc24422,x,y-.42,z,.19,.42,.4);round(0xc24422,x,y,z,.4,.42,.19)
    round(gold,x,y+.42,z,.16,.085);round(black,x,y+.505,z,.023,.34)
  }
  function arch(c,x,y,z,r){
    const p=(i,R)=>[x+R*cos(i*PI/20),y+R*sin(i*PI/20),z]
    for(let i=0;i<20;i++)quad(c,p(i,r),p(i+1,r),p(i+1,0),p(i,0))
  }
  if(desc.key==='tea'){
    for(let i=-2;i<=2;i++)for(const j of [-1,1])round(grit,i*3,0,j*3,.26,.81)
    box(grit,0,.85,0,13.65,.33,8)
    gallery(0,0,12.45,6.65,1,3.52,6,3,tea)
    roof(0,0,4.52,15.4,9.55,1.99,7.1,1.08)
    box(tea,0,4.98,0,12.56,.22,7.5)
    gallery(0,0,10.58,5.46,5.1,3.32,5,3,red,true)
    roof(0,0,8.45,13.9,8.43,3.18,6.44,1.47)
    for(const s of [-1,1]){lantern(2.18*s,3.27,3.98);lantern(4.26*s,7.41,3.63)}
    plaque('湖心亭',0,3.68,3.98,2.39,.73)
  }
  if(desc.key==='temple'){
    for(let i=0;i<4;i++)box(grit,0,.12+i*.22,0,26.35-i*.43,.24,13.1-i*.4)
    gallery(0,-.5,23.83,9.45,.88,7.2,7,3,red)
    for(let i=-3;i<=3;i++){
      round(red,i*3.4,1,5.32,.24,6.57);round(grit,i*3.4,.89,5.32,.42,.47,.32)
      lantern(i*3.4,6.04,5.81)
      for(let j=0;j<4;j++)box(j%2?gold:oak,i*3.4,6.69+j*.26,5.24,.59+j*.42,.19,.83+.36*j)
    }
    box(red,0,7.85,5,24.42,.41,1.21)
    roof(0,0,8.1,28.3,15,5.53,18.6,1.38)
    for(const s of [-1,1])for(let j=0;j<11;j++){
      const x=s*(3+j*.53),y=13.93+.24*sin(j*.94)
      round(j%2?cap:grit,x,y,0,.27,.38,.16,8)
    }
    round(gold,0,13.76,0,.49,1.15,.07)
    plaque('城隍殿',0,6.5,5.96,3.27,1.29)
  }
  if(desc.key==='guild'){
    box(grit,0,.14,0,19.07,.28,30.97)
    for(const s of [-1,1])face(s*7.42,0,s*PI/2,()=>{
      box(white,0,2.5,0,29.8,4.56,4.05)
      roof(0,0,4.82,30.1,4.66,1.49,26.5,.26)
      for(let k=-4;k<=4;k++)box(oak,k*2.8,2.22,-2.1,1.33,2.88,.22)
    })
    gallery(0,-10.9,17.67,7.76,.28,5.44,5,2,oak)
    roof(0,-10.9,5.75,19.83,9.66,3.37,14,.43)
    gallery(0,1.65,14.8,4.26,.28,4.54,5,2,tea)
    roof(0,1.65,4.83,16.75,6.53,2.79,13,.32)
    box(white,0,3.12,12.7,18.83,5.89,5.23)
    for(const i of [-1,0,1]){
      const x=i*4.57,r=i?1.11:1.34
      for(const [c,b,t] of [[grit,.3,15.4],[black,0,15.52]]){
        box(c,x,1.72,t,2*(r+b),3.01,.12);arch(c,x,3.22,t+.08,r+b)
      }
      box(oak,x,1.68,15.65,.058,3,.1)
      for(const s of [-1,1])round(gold,x+s*.22,1.66,15.7,.075,.2)
    }
    plaque('滬南錢業公所',0,5.39,15.55,4.48,.91)
    roof(0,12.66,6.14,19.76,6.43,2.1,15.82,.43)
  }
  if(desc.key==='restaurant'){
    box(white,0,8.7,0,33.85,17.4,47.88)
    for(let j=0;j<4;j++)face(0,0,j*PI/2,()=>{
      const w=j%2?47.88:33.85,d=j%2?16.925:23.94,n=j%2?13:9
      for(let i=0;i<n;i++){
        const x=w*((i+.5)/n-.5)
        box(oak,x-w/n/2,8.68,d+.09,.32,17.36,.26)
        for(let k=0;k<4;k++){
          const y=2.15+4.19*k
          box(tea,x,y,d+.12,3.23,3.41,.26)
          box(glass,x,y,d+.26,2.96,3.11,.08)
          for(const u of [-.98,-.49,0,.49,.98])box(oak,x+u,y,d+.33,.075,3.14,.08)
          for(const t of [-.89,.9,1.23])box(oak,x,y+t,d+.32,3,.059,.12)
        }
        if(i%2===0)lantern(x,3.42,d+1.07)
      }
      for(let k=1;k<=4;k++)box(tea,0,k*4.2,d+.18,w,.37,.5)
    })
    roof(0,0,4.43,37,51.1,2.17,20,.86)
    roof(0,0,13,36.64,50.72,2.59,21,.99)
    face(0,0,PI/2,()=>roof(0,0,17.53,51.66,37.7,5.46,25,1.51))
    face(-16.98,-21.9,-PI/2,()=>plaque('上海老飯店',0,10.97,1.02,1.98,9.91,true))
    face(0,0,PI,()=>{plaque('上海老飯店',0,5.89,.01+24.73,8,1.57);roof(0,23.96,6.86,10.6,4.23,2.24,6,.98)})
  }
  if(desc.key==='exchange'){
    const pts=record.rings[0].slice(0,-1).map(([a,b])=>[a-cx,b-cz])
    for(const [i,p] of pts.entries()){
      const q=pts[(i+1)%pts.length],u=q[0]-p[0],v=q[1]-p[1],w=Math.hypot(u,v)
      face((p[0]+q[0])/2,(p[1]+q[1])/2,PI-Math.atan2(v,u),()=>{
        box(grit,0,12.49,-.21,w+.12,24.98,.42)
        if(w<4)return
        for(const [y,h,b] of [[.51,1,.29],[5.31,.48,.48],[5.84,.16,.34],[20.01,.51,.57],[20.52,.14,.42],[24.3,.29,.6],[24.86,.33,.81]])box(white,0,y,0,w+.22,h,b)
        const n=Math.round(w/3.38),sp=w/n
        for(let k=0;k<n;k++){
          const x=sp*(k+.5)-w/2
          for(let j=0;j<6;j++){
            const y=j?7.51+(j-1)*3.52:2.5
            box(white,x,y,.06,2.14,2.91,.18);box(glass,x,y,.175,1.82,2.62,.09)
            box(oak,x,y,.24,.081,2.65,.075);box(oak,x,y+.55,.24,1.89,.08,.073)
            box(white,x,y-1.45,.26,2.34,.14,.49)
            if(!j)arch(glass,x,y+1.27,.24,.91)
          }
          if(i===2||k%3===0){
            round(white,x-sp/2,5.71,.12,.38,13.95,.3)
            for(const y of [5.99,19.26,19.54])box(white,x-sp/2,y,.13,.93,.23,1.03)
            for(const s of [-1,1])round(grit,x-sp/2+s*.29,19.11,.52,.17,.22)
          }
        }
        if(i===2){box(oak,0,2.71,.31,5.01,5.42,.38);box(black,0,5.54,1.61,7.14,.21,3.81)}
      })
      quad(cap,[0,24.63,0],[p[0],24.63,p[1]],[q[0],24.63,q[1]],[0,24.63,0])
    }
    const x=-4,z=33
    round(grit,x,.01,z,4.14,26.5,4.14,32)
    for(let k=0;k<12;k++)face(x,z,k*PI/6,()=>{
      for(let i=0;i<6;i++)box(glass,0,2.66+i*4.06,4.04,1.43,2.43,.16)
      round(white,.92,24.97,4.05,.15,3.17)
    })
    for(const y of [5.41,20.13,24.71,26.32,28.14])round(white,x,y,z,4.46,.41,4.46,32)
    round(black,x,26.5,z,3.77,1.66,3.77,32)
    for(let j=0;j<16;j++)round(tile,x,28.55+4.4*sin(j*PI/32),z,4.2*cos(j*PI/32),4.4*(sin((j+1)*PI/32)-sin(j*PI/32)),4.2*cos((j+1)*PI/32),32)
    round(grit,x,32.91,z,.52,1.14,.13)
  }
  for(const [kind,{p,rgb}] of bins){
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geom.computeVertexNormals()
    const mat=heritageMaterial(0xffffff,kind).clone()
    mat.vertexColors=true;mat.side=T.DoubleSide;metricUV(geom,mat)
    if(kind==='glass'&&night)mat.onBeforeCompile=s=>{
      s.uniforms.southNight=night;s.fragmentShader='uniform float southNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=southNight*vec3(.42,.22,.074);')
    }
    const mesh=new T.Mesh(geom,mat);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
  }
  return root
}
const sources={'w325227693': 'https://english.shanghai.gov.cn/en-CultureHeritage/20251028/ed891dffdfb14193ad6368aad5aaf5ad.html',
  'w428202603': 'https://www.sohu.com/a/839392015_120823584',
  'w228035332': 'https://www.getyourguide.com/zh-cn/shanghai-l178/shanghai-yu-garden-city-god-temple-river-cruise-tour-t1095412/',
  'w228035340': 'https://taptrip.jp/img/241925/',
  'w389702055': 'https://500px.com.cn/community/v2/graphic/detail/ce11afb93256485197486eaa351a88e3'}
const normals={exchange:[.692,.722],restaurant:[-.061,-.998],guild:[.054,.999],temple:[.207,.978],tea:[.188,.982]}
export const southEntries=[
 ['exchange','w325227693','上海自然博物馆旧馆',[-740,443,0],34.05,['华商纱布交易所','延安东路260号']],
 ['tea','w228035340','湖心亭',[-293.33,980.3,.189],12.70,['湖心亭茶楼','Huxinting']],
 ['temple','w228035332','城隍殿',[-247.25,1016.72,.209],14.91,['城隍庙','City God Hall']],
 ['guild','w389702055','沪南钱业公所',[-202.52,774.11,.054],10.19,['沪南钱业会馆']],
 ['restaurant','w428202603','上海老饭店',[-391.33,886.21,.061],24.06,['上海老飯店','Shanghai Old Restaurant']]
].map(([key,id,name,axis,height,aliases])=>({key,id,name,axis,height,aliases,source:sources[id],facadeNormal:normals[key],build(r,{night}={}){return craft(r,this,night)}}))
