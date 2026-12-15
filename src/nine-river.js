// Three unrelated silhouettes. Plan axes and setbacks from assets/provenance.json.
// Photo sources and limitations: docs/nine-river.md. Geometry authored here.
import * as T from 'three'

export const riverEntries=[
  {id:'w164970992',name:'震旦国际大楼',parts:['w520990198','w520990199','w520990200'],build:aurora},
  {id:'w520990202',name:'花旗集团大厦',parts:['w164970991','w446935273'],build:citi},
  {id:'w1274074066',name:'上海证券交易所',parts:['w153273252','w1573409046','w1573409047','w1573409048','w965047351'],build:exchange}
]

const alloy=0xb6c4cb, white=0xe5e6db, steel=0x708296, dark=0x33414e, lobby=0x294854

function studio(name,X,Z,angle,light){
  const group=new T.Group()
  group.name=name
  const night={value:0},neon={value:0}
  const A=Math.cos(angle), B=Math.sin(angle)
  const toWorld=([x,h,z])=>[X+x*A-z*B,h,Z+x*B+z*A]
  const local=([x,y])=>[(x-X)*A+(-y-Z)*B,(X-x)*B+(-y-Z)*A]
  const color=new T.Color(),batches=[]
  function layer(label,mat){
    const p=[],c=[],uv=[],idx=[]
    function quad(a,b,d,e,tint,tex=[0,0,1,1]){
      const j=p.length/3,[u,v,s,t]=tex
      color.setHex(tint)
      for(const point of [a,b,d,e]){p.push(...toWorld(point));c.push(...color.toArray())}
      uv.push(u,v,s,v,s,t,u,t);idx.push(j,j+1,j+2)
      if(a!==e && (a[0]!==e[0]||a[1]!==e[1]||a[2]!==e[2]))idx.push(j,j+2,j+3)
    }
    batches.push(()=>{
      if(!idx.length)return
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('color',new T.Float32BufferAttribute(c,3))
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      g.setIndex(idx);g.computeVertexNormals()
      const m=new T.Mesh(g,mat);m.name=label;m.castShadow=m.receiveShadow=true;group.add(m)
    })
    return quad
  }
  const opts={side:T.DoubleSide,vertexColors:true}
  const solid=layer('Shell, section returns and reveals',new T.MeshLambertMaterial(opts))
  const trim=new T.MeshLambertMaterial({...opts,emissive:light,emissiveIntensity:0})
  const glow=layer('Grazing light',trim)
  const panes=new T.MeshPhongMaterial({...opts,specular:0x7796a1,shininess:46})
  const glass=layer('Reflective curtain wall',panes)
  panes.onBeforeCompile=s=>{
    s.uniforms.rNight=night;s.uniforms.rNeon=neon
    s.vertexShader='varying vec2 bay;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbay=uv;')
    s.fragmentShader='varying vec2 bay;uniform float rNight,rNeon;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 px=max(fwidth(bay),vec2(.0001)), w=fract(bay);
      vec2 line=(1.-smoothstep(vec2(.015),px+.015,abs(fract(bay+.5)-.5)))*(1.-smoothstep(.1,.8,px));
      float bar=max(line.x,line.y), room=smoothstep(.13,.19,w.y)*(1.-smoothstep(.78,.86,w.y));
      vec3 dir=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sky=smoothstep(-.25,.34,dir.y);
      float streak=pow(1.-abs(sin(5.*dir.x+3.*dir.z)),4.);
      float groupId=fract(sin(dot(floor(bay*vec2(.18,1.)),vec2(19.65,77.76)))*4093.);
      vec3 skyColor=mix(vec3(.028,.049,.065),vec3(.31,.42,.53),sky);
      outgoingLight=(outgoingLight*(.74+.19*room)+skyColor*(.21+.45*streak)*(1.-rNight))*(1.-mix(.41,.105,smoothstep(.26,.58,diffuseColor.r))*bar);
      float ceiling=smoothstep(.62,.74,w.y);
      float gold=smoothstep(.32,.61,diffuseColor.r);
      outgoingLight+=rNight*(1.-.75*rNeon*gold)*(1.-bar)*room*mix(vec3(.41,.29,.17),vec3(.68,.79,.85),ceiling)*smoothstep(.55,.88,groupId);
      float ribbon=.5+.5*cos(.55*bay.x+.35*bay.y+.08*bay.y*sin(.2*bay.x));
      outgoingLight+=rNeon*diffuseColor.rgb*(.12+.29*streak);
      outgoingLight+=rNeon*gold*mix(vec3(.19,.019,.003),vec3(.85,.36,.026),ribbon)*(1.-.44*bar);
      #include <opaque_fragment>`)
  }
  function wall(q,[x,z],[u,v],lo,hi,tint,tex){
    q([x,lo,z],[u,lo,v],[u,hi,v],[x,hi,z],tint,tex)
  }
  function poly(points,lo,hi,tint,q=solid,bays=2,levels=1){
    points.forEach((p,i)=>{
      const b=points[(i+1)%points.length]
      wall(q,p,b,lo,hi,tint,[0,0,Math.max(1,Math.round(Math.hypot(b[0]-p[0],b[1]-p[1])/bays)),levels])
    })
    const triangles=T.ShapeUtils.triangulateShape(points.map(p=>new T.Vector2(...p)),[])
    for(const h of [lo,hi])for(const tri of triangles){
      const [a,b,c]=tri.map(i=>[points[i][0],h,points[i][1]])
      solid(a,b,c,c,h===lo?dark:steel)
    }
  }
  function box(x,y,z,w,h,d,tint,q=solid,levels=1){
    poly([[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]],y-h/2,y+h/2,tint,q,1.65,levels)
  }
  // Rectangular members cut to the diagonal, including a visible top and side.
  function beam(x,y,u,v,z,width,depth,tint,q=solid){
    const r=width/2/Math.hypot(x-u,y-v),a=(v-y)*r,b=(x-u)*r
    const edge=(d)=>[[x+a,y+b,d],[u+a,v+b,d],[u-a,v-b,d],[x-a,y-b,d]]
    const f=edge(z+depth/2),g=edge(z-depth/2)
    q(...f,tint);solid(...g,tint)
    f.forEach((p,i)=>{const j=(i+1)%4;solid(p,g[i],g[j],f[j],steel)})
  }
  function lettering(text,ink,width,base,height,curve,tag=false){
    if(typeof document==='undefined')return
    const can=document.createElement('canvas');can.width=1024;can.height=256
    const ctx=can.getContext('2d');if(!ctx)return
    ctx.fillStyle=ink;ctx.font='bold 188px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.translate(512,130);ctx.scale(990/ctx.measureText(text).width,1);ctx.fillText(text,0,0)
    if(tag){
      ctx.strokeStyle='#d92d34';ctx.lineWidth=14;ctx.beginPath();ctx.arc(0,27,132,Math.PI*1.22,Math.PI*1.78);ctx.stroke()
    }
    const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace
    const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.34})
    const sign=layer(text,m)
    for(let i=0;i<24;i++){
      const a=i/24,b=(i+1)/24
      const p=(t,h)=>{const [x,z]=curve((t-.5)*width);return [x,h,z]}
      sign(p(a,base),p(b,base),p(b,base+height),p(a,base+height),white,[a,0,b,1])
    }
  }
  const finish=()=>{
    batches.forEach(f=>f())
    group.userData.setNight=(n,k=0)=>{night.value=n;neon.value=n*k;trim.emissiveIntensity=n*(.18+.75*k)}
    return group
  }
  return {box,wall,poly,beam,solid,glow,glass,local,finish,lettering}
}

function aurora(){
  const {box,poly,wall,solid,glow,glass,local,finish,lettering}=studio('震旦 · bronze sail',-475.1,110.39,1.43,0xff943e)
  const arc=(t,r=48)=>[r*Math.sin(t),r*Math.cos(t)]
  const sweep=(lo,hi,r,tint,q=solid,n=1)=>{
    const f=i=>arc(-.58+1.16*i/36,r)
    for(let i=0;i<36;i++)wall(q,f(i),f(i+1),lo,hi,tint,[i,0,i+1,n])
  }
  function wedge(lo,hi,r,tint,q=solid,n=1){
    const a=arc(-.58,r),b=arc(.58,r),o=[0,0]
    sweep(lo,hi,r,tint,q,n)
    for(const p of [a,b])wall(q,o,p,lo,hi,tint,[0,0,30,n])
    for(let i=0;i<36;i++){
      const [x,z]=arc(-.58+i*1.16/36,r),[u,v]=arc(-.58+(i+1)*1.16/36,r)
      solid([0,hi,0],[x,hi,z],[u,hi,v],[0,hi,0],steel)
      solid([0,lo,0],[u,lo,v],[x,lo,z],[0,lo,0],dark)
    }
  }
  const cream=0xe4be91, ochre=0xae7648
  // The two stone service cores step back from the curved advertising wall.
  for(const outline of [
    [[-481.5,-122.3],[-476.28,-122.8],[-475.08,-110.39],[-505.92,-126.36],[-498.4,-127.08],[-499.11,-134.57],[-488.45,-135.59],[-487.73,-128.13],[-482.11,-128.66]],
    [[-491.99,-79.22],[-492.61,-85.72],[-502.48,-85.45],[-475.08,-110.39],[-473.51,-94.13],[-479.17,-93.59],[-478.57,-87.36],[-484.05,-86.84],[-483.39,-80.04]]
  ]){
    const points=outline.map(local)
    poly(points,0,159.8,0xb59059,glass,1.65,37)
    for(const [x,z] of points)box(x,80,z,.66,159.6,.64,cream)
    for(let i=0;i<=9;i++){
      const h=17+i*15.7
      poly(points.map(([x,z])=>[x*1.01,z*1.01]),h,h+.42,cream)
    }
  }
  wedge(0,17,46.9,ochre)
  sweep(1.2,15.6,47,0x483c34,glass,3)
  for(let i=0;i<=18;i++){
    const t=-.58+i*1.16/18
    for(const [lo,hi,r,w,c] of [[0,2,48,.024,ochre],[2,14.4,48,.015,cream],[14.4,15.5,48.4,.022,cream]]){
      poly([arc(t-w,r),arc(t+w,r),arc(t+w,r-1.8),arc(t-w,r-1.8)],lo,hi,c)
    }
  }
  for(const [h,r] of [[.2,48.5],[1,48.3],[5.1,48.1],[15.4,48.3],[16,48.6],[17.2,49]])wedge(h,h+.38,r,cream,glow)
  wedge(17.6,155,47.85,0xd9a642,glass,32)
  for(let i=0;i<=32;i++){
    const h=17.6+i*137.4/32
    sweep(h,h+.53,48,0x917659)
    sweep(h+.53,h+.66,48.04,0xf5d783,glow)
    sweep(h+1.75,h+1.84,48,0xecc86d)
  }
  // Deep open crown recess, exposed structural posts and separate fascia.
  wedge(155,165,45.9,0x3f3931,glass,2)
  for(let i=-16;i<=16;i++){
    const [x,z]=arc(i*.035,47.75)
    box(x,160,z,i%4===0?.59:.15,10,.43,cream)
  }
  for(const h of [155,159.7,164.5])wedge(h,h+.49,48.2,cream,glow)
  wedge(165,185,48,0xd5af6c,glass,12)
  for(let j=0;j<22;j++)sweep(165+j*.91,165.11+j*.91,48.09,cream)
  lettering('震 旦','#ae223d',34,167,16,x=>arc(x/48,48.3))
  for(const s of [-1,1]){
    const [x,z]=arc(s*.58)
    lettering('AURORA','#aa1934',37,169,11,u=>{
      const f=.5-u*s/48;return [x*f+s*.23,z*f-.17]
    })
  }
  box(0,4.6,50,10,.29,5.1,cream)
  for(const x of [-4,4])box(x,2.28,51.9,.27,4.56,.27,ochre)
  return finish()
}

function citi(){
  const {box,poly,wall,glass,glow,local,lettering,finish}=studio('花旗 · floating glass lantern',-441.64,187.3,.837,0x94deff)
  const pad=[[-408.47,-189.97],[-356.57,-143.16],[-400.37,-97.13],[-486.49,-171.88],[-474.88,-184.55],[-440.93,-154.1]].map(local)
  poly(pad,0,8.2,0x456979,glass,2,2)
  poly(pad.map(([x,z])=>[x*1.008,z*1.008]),7.85,8.25,alloy,glow)
  for(let i=0;i<pad.length;i++){
    const [x,z]=pad[i],[a,b]=pad[(i+1)%pad.length],n=Math.ceil(Math.hypot(a-x,b-z)/5)
    for(let j=0;j<n;j++)box(x+(a-x)*j/n,4,z+(b-z)*j/n,.42,8,.42,steel)
  }
  box(0,6,0,41,12,42,lobby,glass,3)
  for(const s of [-1,1])for(let i=-3;i<=3;i++){
    box(i*6.7,7,s*22,1.05,14,1.05,alloy)
    box(s*21,7,i*6.7,1.05,14,1.05,alloy)
  }
  box(0,11.6,2,46,1,48,steel)
  box(0,89,0,45.4,154,47.1,0x4a7f91,glass,37)
  for(let i=0;i<=37;i++){
    const y=12+154*i/37
    box(0,y,0,46.1,.37,47.8,steel)
    box(0,y+.3,0,46.26,.13,47.98,i%5===0?white:alloy,i%5===0?glow:undefined)
    for(const s of [-1,1]){
      box(s*22.8,y+1.11,0,.27,.14,47.4,alloy)
      box(0,y+1.11,s*23.66,45.55,.14,.28,alloy)
    }
  }
  // Offset double skins turn opposite corners, breaking the regular floor stack.
  for(const s of [-1,1]){
    const z=s*24.08
    wall(glass,[-22.8*s,z],[15.3*s,z],99.7,166.1,0x6e9fac,[0,0,24,16])
    wall(glass,[s*23.32,-23.78*s],[s*23.32,10*s],12,99.35,0x486a80,[0,0,22,21])
    for(let i=0;i<=16;i++)box(-3.75*s,99.7+i*4.15,z,38.4,.24,.34,alloy)
    for(let i=0;i<=21;i++)box(23.32*s,12+i*4.155,-6.89*s,.37,.23,34,alloy)
    for(const x of [-22.8,15.3])box(x*s,132.9,z,.5,66.4,.72,steel)
    box(-3.75*s,99.5,z,38.65,.43,.87,white,glow)
    box(s*22.89,89.1,s*23.63,.61,154,.6,steel)
  }
  box(0,172.9,0,46.6,14,48.1,0x739797,glass,3)
  for(const s of [-1,1]){
    for(let i=-15;i<=15;i++){
      box(i*1.53,173,s*24.17,.17,13.6,.41,alloy)
      box(s*23.38,173,i*1.57,.41,13.6,.17,alloy)
    }
    lettering('citi','#fffefa',12.1,172,7.5,x=>[s*(14.7+x),s*24.55],true)
    lettering('花旗集团大厦','#fffefa',24,172.6,5.3,x=>[-23.75*s,(x-5)*s])
  }
  for(const y of [166.1,175.9,179.76])box(0,y,0,47,.42,48.85,alloy,glow)
  box(0,179.7,0,33,.41,34,dark)
  for(let i=-6;i<=6;i++)box(2.35*i,179.95,0,.52,.1,30,steel)
  return finish()
}

function exchange(){
  const {box,beam,wall,poly,solid,glass,glow,lettering,finish}=studio('上证 · suspended trading bridge',598.65,-84.02,1.069,0xffddb1)
  // Front X-truss is four square-ish panels across, two deep at each pier.
  // The skyline height includes the aerial; do not extrude 180 m office slabs.
  const pane=0x36567b
  for(const s of [-1,1]){
    box(s*48.75,54.5,0,18.3,109,35.38,pane,glass,26)
    box(s*48.75,111.5,-1,16.4,5,30,alloy)
    box(s*48.75,114.6,-1,14.7,1.2,27,steel)
    for(let i=0;i<13;i++){
      box(s*58.3,4.15+i*8.3,0,.7,.55,36,alloy)
      box(s*48.75,111,-13+i*2,16.65,.34,.25,steel)
    }
    for(let i=-4;i<=4;i++)box(s*58.25,54.5,i*4.25,.57,109,.52,alloy)
  }
  box(0,88,0,79.5,32,34.9,pane,glass,7)
  box(0,71.8,0,80,1.5,36.8,white)
  box(0,105,0,80,2,35.9,alloy)
  for(let i=-9;i<=9;i++)box(i*4.1,70.9,0,.39,.45,35.6,steel)
  for(const s of [-1,1]){
    for(let i=-3;i<=3;i++){
      const x=i*18.1
      box(x,i*i>=4?54:89,s*18.85,1.24,i*i>=4?108:34,2.45,alloy)
      box(x,i*i>=4?54:89,s*20.11,.4,i*i>=4?108:34,.14,white,glow)
    }
    for(let k=-3;k<3;k++){
      const l=k*18.1,r=l+18.1
      const legs=k===-3||k===2
      for(let i=legs?0:4;i<6;i++){
        const y=3+i*17
        beam(l,y,r,y+17,19.01*s,1.06,1.42,white,glow)
        beam(r,y,l,y+17,19.16*s,1.06,1.57,white,glow)
        box(l+9.05,y+8.5,19.88*s,1.81,1.77,.55,white,glow)
        box(l+9.05,y,18.46*s,18.1,1.13,2.1,alloy)
        for(let j=1;j<4;j++)box(l+9.05,y+j*4.25,17.85*s,18.1,.35,.48,alloy)
        for(let j=1;j<5;j++)box(l+j*3.62,y+8.5,17.95*s,.22,17,.5,alloy)
      }
    }
    box(0,105,18.8*s,115,1.43,2.4,white,glow)
  }
  // Bowed hall faces the plaza, with a deep concourse and recessed air gap.
  const arc=(x,r=1)=>[x,17.9+r*(14.2*(1-(x/43)**2))]
  const bow=(r)=>[...Array.from({length:25},(_,i)=>arc((i-12)*3.5,r)),[41,-16],[-41,-16]]
  poly(bow(.77),0,17,lobby,glass,2,3)
  poly(bow(1),17,41,0x54718a,glass,2,6)
  for(const [h,d] of [[16,3.3],[23,2.2],[31,1.6],[38.6,2.7]])poly(bow(1.06),h,h+d,alloy)
  for(let i=-12;i<=12;i++){
    const [x,z]=arc(i*3.5,1.02)
    if(i%2===0)box(x,8,z-1.14,.73,16,1.04,alloy)
    box(x,30,z,.28,19.9,.49,white)
    if(i===12)continue
    for(const h of [19.6,25.8,33.1,41.45])wall(glow,arc(x,1.09),arc(x+3.5,1.09),h,h+.32,white)
  }
  box(0,6.6,31.6,28,1.87,6,steel)
  lettering('上海证券大厦   SHANGHAI STOCK EXCHANGE BUILDING','#ffffff',24,5.83,1.52,x=>[x,34.66])
  for(let i=-3;i<=3;i++)box(i*2.4,2.9,29.05,.21,5.8,.37,alloy)
  for(let i=0;i<3;i++)box(0,.1+.2*i,32,25-2*i,.2,10-1.2*i,alloy)
  for(let i=-8;i<=8;i++)box(i*4.18,41.52,1,.54,.65,28,steel)
  // Laced and telescoping rooftop mast.
  for(let i=0;i<12;i++){
    const y=106+4*i,r=1.5-.104*i,t=r-.104
    for(const s of [-1,1]){
      beam(-27+r*s,y,-27+t*s,y+4,0,.28,.32,white)
      beam(-27-r*s,y,-27+t*s,y+4,0,.13,.17,steel)
    }
    box(-27,y,0,2*r,.19,.71,white)
  }
  box(-27,167,0,.28,26,.28,white)
  return finish()
}

export { studio as riverStudio }
