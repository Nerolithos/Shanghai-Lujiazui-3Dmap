// 银城中路 200 号 · SIADR + Nikken, 2000, 226 m, 53 floors.
// https://www.siadr.com/projectdetails/5d9efb43e4d1cc023747fd7d/
// Site and spindle axis measured from w164957811 / w164957792.
// Rib spacing, saddle elevations, logo and entrance reconstructed from photos.
import * as T from 'three'

const mix=(a,b,t)=>a+(b-a)*t
const point=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const lift=([x,,z],h)=>[x,h,z]
const turn=([x,h,z],i)=>[[x,h,z],[-z,h,x],[-x,h,-z],[z,h,-x]][i]
const stone=0xe7d4ba, side=0xa08e7c, bronze=0x706053, white=0xf7f1e6
const C=new T.Color()

// One batch per substrate; corners of masonry, ledges and fins are actual folds.
function batch(group,name,m) {
  const p=[],c=[],uv=[],ix=[]
  function quad(a,b,d,e,tint,u=0,v=1) {
    const j=p.length/3
    C.setHex(tint)
    for(const x of [a,b,d,e]){p.push(...x);c.push(C.r,C.g,C.b)}
    uv.push(u,a[1],v,b[1],v,d[1],u,e[1])
    ix.push(j,j+1,j+2,j,j+2,j+3)
  }
  function done() {
    const g=new T.BufferGeometry()
    for(const [k,data,size] of [['position',p,3],['color',c,3],['uv',uv,2]])
      g.setAttribute(k,new T.Float32BufferAttribute(data,size))
    g.setIndex(ix)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,m)
    mesh.name=name
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  return {quad,done}
}

function curtain(night) {
  const mat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x7c9fad,shininess:36})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.bocNight=night
    shader.vertexShader='varying vec2 bocUv;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbocUv=uv;')
    shader.fragmentShader='varying vec2 bocUv; uniform float bocNight;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec2 p = vec2(bocUv.x,bocUv.y/4.06);
        vec2 phase=abs(fract(p+.5)-.5);
        vec2 dx=max(fwidth(p),vec2(.0001));
        vec2 bar=(1.-smoothstep(vec2(.017),vec2(.017)+dx,phase))*(1.-smoothstep(.12,.72,dx));
        float joint=max(bar.x,bar.y);
        vec3 r=reflect(-normalize(vViewPosition),normal);
        float sky=smoothstep(-.35,.38,r.y+.15);
        float band=pow(1.-abs(sin(6.*r.x+2.*r.z+.23)),3.);
        float spandrel=smoothstep(.045,.085,phase.y);
        float room=fract(sin(dot(floor(p*vec2(.25,1.)),vec2(37.8,135.1)))*4937.2);
        vec3 bounce=mix(vec3(.027,.059,.096),vec3(.18,.37,.51),sky);
        outgoingLight=outgoingLight*.68+(bounce*(.24+.31*band)+vec3(.085)*joint)*(1.-.9*bocNight);
        outgoingLight*=mix(.69,1.,spandrel);
        outgoingLight+=bocNight*vec3(.68,.48,.26)*smoothstep(.66,.91,room)*spandrel*(1.-joint);
        #include <opaque_fragment>`)
  }
  return mat
}

// Horizontal sections. Upper facade is a two-arc lens, NOT a circular barrel.
// Local coordinates run from the south-west to the north-east spindle tip.
function lens(t,y,d=0){
  const a=(2*t-1)*(32+d), b=(19.2+d)*(1-Math.pow(Math.abs(2*t-1),2.28))+1.2
  return [(a+b)*Math.SQRT1_2,y,(b-a)*Math.SQRT1_2]
}
function wall(q,a,b,h,k,color,u=0,v=1){
  q(a,b,lift(b,k),lift(a,h),color,u,v)
}
export function buildBocDetail(record={}) {
  const root=new T.Group(),night={value:0}
  root.name='中银大厦 · Bank of China Tower'
  const [x,y]=record.xy??[-150.9883,337.5435]
  root.position.set(x,0,-y)
  root.rotation.y=-Math.atan2(32.4416,68.1252)
  const tower=new T.Group()
  tower.position.set(6.04,0,5.51)
  root.add(tower)
  const masonry=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const trim=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0xffc584,emissiveIntensity:0})
  const shell=batch(tower,'Limestone · bronze · parapets',masonry)
  const windows=batch(tower,'Unitised silver-blue glass',curtain(night))
  const lamps=batch(tower,'Crown screens · light wells',trim)
  const q=shell.quad,g=windows.quad,l=lamps.quad
  function strip(a,b,h,k,col,fn=q){wall(fn,a,b,h,k,col)}
  // A recessed six-storey banking hall and the projecting north apron.
  for(let i=0;i<4;i++){
    const w=i%2?31.65:37.55,d=i%2?37.55:31.65
    const B=(u,h,z=0)=>{
      const [x,,y]=turn([u,h,d+z],i)
      return [x-6.04,h,y-5.51]
    }
    const fascia=(a,b,lo,hi,z,col,fn=q)=>strip(B(a,lo,z),B(b,lo,z),hi,hi,col,fn)
    wall(g,B(-w,0,-.65),B(w,0,-.65),21,21,0x365365,0,40)
    for(let j=0;j<21;j++){
      const u=mix(-w+.55,w-.55,j/20)
      fascia(u-.38,u+.38,0,20,0,stone)
      for(const s of [-.38,.38])strip(B(u+s,0),B(u+s,0,-.75),20,20,side)
    }
    for(const h of [0,5.8,9.6,13.4,17.2,20]){
      fascia(-w,w,h,h+.56,0,stone)
      fascia(-w,w,h+.56,h+.68,0,bronze)
      q(B(-w,h),B(w,h),B(w,h,-.75),B(-w,h,-.75),side)
    }
    q(B(-w,20.69),B(w,20.69),B(w,20.69,-.8),B(-w,20.69,-.8),stone)
    if(i===0)q(B(-w,20.35),B(w,20.35),B(w,20.35,-2*d),B(-w,20.35,-2*d),0x837e73)
    if(i===2||i===3){
      fascia(-12,12,5.05,5.6,.3,bronze)
      fascia(-12,12,5.19,5.31,.32,white,l)
      q(B(-12,5.6,.3),B(12,5.6,.3),B(12,5.6,-1),B(-12,5.6,-1),stone)
      for(let a=-8;a<=8;a+=2)fascia(a-.07,a+.07,0,5.05,-.53,0xc8b287)
    }
  }
  // Vanishing rib lengths follow two high shoulders and two low corners.
  // Square faces terminate on mitred joints, connected to the spindle by
  // a ruled fan of sloped, silvery triangular glazing.
  for(let i=0;i<4;i++){
    const F=(x,y,d=0)=>turn([x,y,24.3+d],(4-i)%4)
    const top=u=>mix(145,105,i%2?1-u:u)
    const arc=(u,d=0)=>{
      const t=(i%2?u+1: u)/2
      return turn(lens(t,145-22*Math.sin(Math.PI*t),d),i<2?0:2)
    }
    for(let j=0;j<32;j++){
      const u=j/32,v=(j+1)/32
      const a=F(mix(-24.3,24.3,u),top(u)),b=F(mix(-24.3,24.3,v),top(v))
      wall(g,lift(a,20.2),lift(b,20.2),a[1],b[1],0x243340,j,j+1)
      const A=arc(u),B=arc(v)
      g(a,b,B,A,0x8eafbb,j,j+1)
      q(a,b,lift(b,b[1]+.6),lift(a,a[1]+.6),white)
      const r=point(a,b,.055),s=point(A,B,.055)
      q(a,r,s,A,0x8399a4)
      for(let z=1;z<6;z++){
        const t=z/6
        q(point(a,A,t),point(b,B,t),point(b,B,t+.007),point(a,A,t+.007),0x788994)
      }
    }
    // Continuous limestone rake: cover rib heads so the skyline reads
    // as one diagonal, with the dark underside visible from street level.
    const coping=(u,offset,z)=>F(mix(-24.3,24.3,u),top(u)+offset,z)
    for(const [a,b,tint] of [[-.05,1,white],[1,1.2,bronze],[1.2,1.55,stone]]){
      q(coping(0,a,1.18),coping(1,a,1.18),coping(1,b,1.18),coping(0,b,1.18),tint)
    }
    for(const t of [-.05,1.55]){
      q(coping(0,t,1.18),coping(1,t,1.18),coping(1,t,-.1),coping(0,t,-.1),t<0?side:white)
      const corner=1
      const z=corner?1:-1
      const p=coping(corner,t,1.18)
      const other=turn([z*25.48,p[1],24.3],(4-i)%4)
      const center=coping(corner,t,0)
      q(p,other,center,point(center,p,.5),stone)
      if(t<0)strip(p,other,p[1]+1.6,p[1]+1.6,white)
    }
    for(let j=0;j<=18;j++){
      const x=-23.75+47.5*j/18,h=top((x+24.3)/48.6)
      const w=(j===0||j===18) ? .5 : .71
      const low=i%2?j<2:j>16
      if(low&&j!==0&&j!==18)continue
      const ribs=low ? .27 : 1.1
      const a=F(x-w,20,ribs),b=F(x+w,20,ribs)
      strip(a,b,h,h,stone)
      for(const s of [-w,w])strip(F(x+s,20,-.06),F(x+s,20,ribs),h,h,side)
      strip(F(x-w,20,ribs+.02),F(x-w+.12,20,ribs+.02),h,h,white)
      q(lift(a,h),lift(b,h),F(x+w,h,0),F(x-w,h,0),white)
      for(let j=25;j<h;j+=4.06)strip(F(x-w,j,ribs+.016),F(x+w,j,ribs+.016),j+.044,j+.044,side)
    }
    // Full-height curtain spans continue behind the saddle to avoid any cracks.
    for(let j=0;j<32;j++){
      const u=j/32,v=(j+1)/32
      const L=(t,h,d)=>lift(arc(t,d),h)
      wall(g,L(u,99,0),L(v,99,0),210,210,0x31698b,j,j+1)
      strip(L(u,209.7,.1),L(v,209.7,.1),210.4,210.4,0xbcc9ca)
      strip(L(u,210,-.54),L(v,210,-.54),219,219,0x3f4446)
      if(j%2===0){
        strip(L(u,210,.48),L(u+.013,210,.48),219,219,stone,l)
        strip(L(u,210,.48),L(u,210,-.56),219,219,side)
      }
      for(const h of [218.4,219.2])strip(L(u,h,.8),L(v,h,.8),h+.36,h+.36,bronze)
      q(L(u,219.22,.8),L(v,219.22,.8),L(v,219.22,-.7),L(u,219.22,-.7),white)
      q(L(u,218.6,0),L(v,218.6,0),[0,218.6,0],[0,218.6,0],0x5c666b)
    }
  }
  for(const i of [0,2]){
    const A=turn(lens(0,99),i),B=turn(lens(1,99),2-i)
    strip(A,B,219,219,0x546775)
    // narrow vertical reveal and service mast at each tip
    for(const d of [0,.54]){
      const a=turn([-22.9-d,188,22.9+d],i)
      const b=turn([-23.08-d,188,22.72+d],i)
      strip(a,b,220,220,white)
      for(let h=189;h<220;h+=2)strip(a.map((v,k)=>k===1?h:v),lift(A,h),h+.11,h+.11,bronze)
    }
    const mast=turn([-23.4,219,23.4],i)
    strip(mast,[mast[0]+.16,219,mast[2]],226,226,white)
    strip(mast,[mast[0],219,mast[2]+.16],226,226,bronze)
  }
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas')
    canvas.width=1024;canvas.height=192
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#fff9e9';ctx.strokeStyle='#af3136';ctx.lineWidth=16
    ctx.beginPath();ctx.arc(95,96,74,0,Math.PI*2);ctx.stroke()
    ctx.strokeRect(64,66,62,60)
    ctx.fillStyle='#af3136'
    for(const y of [22,126])ctx.fillRect(87,y,16,44)
    ctx.fillStyle='#fff9e9';ctx.font='bold 154px KaiTi, STKaiti, serif'
    ctx.textBaseline='middle'
    Array.from('中国银行').forEach((c,i)=>ctx.fillText(c,210+i*204,101))
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const sign=batch(tower,'Crown lettering',new T.MeshBasicMaterial({map,alphaTest:.3,side:T.DoubleSide}))
    for(const i of [0,2])for(let j=0;j<24;j++){
      const at=(u,h)=>turn(lens(.32+u*.36,h,1.04),i)
      const a=j/24,b=(j+1)/24
      sign.quad(at(a,211.2),at(b,211.2),at(b,217.2),at(a,217.2),white,a,b)
    }
    sign.done()
    const u=tower.children.at(-1).geometry.attributes.uv
    for(let j=0;j<u.count;j++)u.setY(j,j%4>=2?1:0)
  }
  shell.done(); windows.done();lamps.done()
  root.userData.setNight=(value,neon=0)=>{
    night.value=value
    trim.emissiveIntensity=.27*value+.49*neon
  }
  return root
}
