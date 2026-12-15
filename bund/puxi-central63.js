// Five independently photo-interpreted elevations. Outline coordinates are in the Bund frame.
// Use façade-local +z towards the street; side returns use their own OSM bearings.
import * as T from 'three'
import { heritageMaterial, metricUV } from './materials.js'
const pale=0xe6d7bd, ash=0xb49f83, ivory=0xf3ebdb, iron=0x383a3b, bronze=0x775638
const brick=0xb56949, ochre=0xbb916e, smoke=0x674443
function atelier(record,H,wall,face,design,night){
  const loop=record.rings[0].slice(0,-1),n=loop.length
  const cx=loop.reduce((s,p)=>s+p[0]/n,0),cz=loop.reduce((s,p)=>s+p[1]/n,0)
  const group=new T.Group(),bins=new Map()
  group.name=record.name;group.position.set(cx,0,cz)
  let frame,span
  function edge(i,j=(i+1)%n){
    let [x,z]=loop[i], [u,v]=loop[j]
    const X=(x+u)/2-cx,Z=(z+v)/2-cz
    span=Math.hypot(u-x,v-z)
    const flip=((u-x)*Z-(v-z)*X)>0?1:-1,a=(u-x)*flip/span,b=(v-z)*flip/span
    frame=new T.Matrix4().set(a,0,-b,X,0,1,0,0,b,0,a,Z,0,0,0,1)
    return span
  }
  const col=new Map()
  function put(c,geo,x,y,z,rot=0){
    geo.rotateZ(rot).translate(x,y,z).applyMatrix4(frame)
    const kind=typeof c==='string'?'glass':c===brick||c===ochre||c===smoke?'brick':c===iron||c===bronze?'metal':'limestone'
    if(!bins.has(kind))bins.set(kind,{p:[],c:[]})
    if(!col.has(c))col.set(c,new T.Color(c))
    const {r,g,b}=col.get(c),bin=bins.get(kind),p=geo.attributes.position
    for(let k=0;k<(geo.index?.count??p.count);k++){
      const i=geo.index?.getX(k)??k
      bin.p.push(p.getX(i),p.getY(i),p.getZ(i));bin.c.push(r,g,b)
    }
    geo.dispose()
  }
  const box=(c,x,y,z,w,h,d,a=0)=>put(c,new T.BoxGeometry(w,h,d),x,y,z,a)
  const shaft=(c,x,y,z,r,h)=>put(c,new T.CylinderGeometry(r*.9,r,h,16),x,y,z)
  const trim=(y,h=.15,d=.25,c=pale)=>box(c,0,y,d*.46,span+.04,h,d)
  function pane(x,y,w,h,z=0,t=0){
    box(iron,x,y,z+.04,w,h,.095)
    box(['#738b98','#465964','#64747b'][Math.abs(t)%3],x,y,z+.097,w-.12,h-.12,.03)
    box(bronze,x,y,z+.13,.074,h,.055)
    box(bronze,x,y+h*.22,z+.13,w,.066,.053)
    box(pale,x,Math.max(.048,y-h/2-.048),z+.103,w+.16,.096,.25)
  }
  function panel(c,points,z,d){
    const sh=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
    put(c,new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),0,0,z)
  }
  function arch(x,y,r,z,c,point=false){
    const p=Array.from({length:17},(_,i)=>{
      let a=i*Math.PI/16
      return [x+r*Math.cos(a),y+r*Math.sin(a)*(point?1.4-.5*Math.abs(Math.cos(a)):1)]
    })
    panel('#253940',p,z,.09)
    for(let i=1;i<p.length;i++){
      const [x1,y1]=p[i-1],[x2,y2]=p[i]
      box(i===8||i===9?ivory:c,(x1+x2)/2,(y1+y2)/2,z+.14,Math.hypot(x1-x2,y1-y2)+.018,.16,.22,Math.atan2(y2-y1,x2-x1))
    }
    box(iron,x,y+r*.48,z+.125,.07,r,.06)
  }
  // Retain concavities, cut corners and true roof perimeter, not a bounding-box substitute.
  frame=new T.Matrix4()
  const shape=new T.Shape(loop.map(([x,z])=>new T.Vector2(x-cx,cz-z)))
  put(wall,new T.ExtrudeGeometry(shape,{depth:H,bevelEnabled:false}).rotateX(-Math.PI/2),0,0,0)
  put(0x958d81,new T.ShapeGeometry(shape).rotateX(-Math.PI/2),0,H+.012,0)
  for(let i=0;i<n;i++){
    let W=edge(i)
    if(W<.3)continue
    box(ash,0,H+.22,-.08,W,.44,.19);box(pale,0,H+.47,-.08,W+.05,.075,.26)
    if(face.includes(i))continue
    const rows=Math.max(2,Math.floor(H/3.85)),cols=Math.floor(W/3.8)
    trim(.55,1.1,.1,ash);trim(H-.22,.2,.26)
    for(let k=0;k<cols;k++)for(let j=0;j<rows;j++)
      pane(((k+.5)/cols-.5)*W,(j+.56)*H/rows,1.42,1.95,0,k+j)
  }
  edge(face[0])
  design({box,shaft,pane,trim,arch,panel,edge,W:span,H})
  // Recessed letter panels are vector strokes, not image decals or platform fonts.
  edge(face[0])
  const alphabet={
    L:[[0,1,0,0],[0,0,1,0]],Y:[[0,1,.5,.5],[1,1,.5,.5],[.5,.5,.5,0]],
    C:[[0,1,1,1],[0,1,0,0],[0,0,1,0]],E:[[0,1,1,1],[0,1,0,0],[0,0,1,0],[0,.5,.7,.5]],
    U:[[0,1,0,0],[0,0,1,0],[1,0,1,1]],M:[[0,0,0,1],[0,1,.5,.45],[.5,.45,1,1],[1,1,1,0]],
    R:[[0,0,0,1],[0,1,1,1],[1,1,1,.5],[1,.5,0,.5],[.43,.5,1,0]],
    A:[[0,0,.5,1],[.5,1,1,0],[.23,.42,.77,.42]],
    S:[[1,1,0,1],[0,1,0,.5],[0,.5,1,.5],[1,.5,1,0],[1,0,0,0]]
  }
  function lettering(word,y,z,size){
    for(let i=0;i<word.length;i++)for(const [a,b,c,d] of alphabet[word[i]]){
      const x=(i-word.length/2+.5)*size*1.19
      box(iron,x+(a+c-1)*size*.375,y+(b+d-1)*size*.5,z,Math.hypot((c-a)*.75,d-b)*size+.016,.1*size,.05,Math.atan2(d-b,(c-a)*.75))
    }
  }
  if(design===lyceum)lettering('LYCEUM',4.03,1.29,.26)
  if(design===museum)lettering('RAS',26.31,.844,.54)
  if(design===whiteaway&&typeof document!=='undefined'){
    edge(6)
    const el=document.createElement('canvas');el.width=1024;el.height=160
    const ctx=el.getContext('2d')
    ctx.fillStyle='#162936';ctx.fillRect(0,0,1024,160)
    ctx.fillStyle='#ffdf98';ctx.textAlign='center';ctx.font='bold 112px serif'
    ctx.fillText('惠 羅 公 司',512,123,932)
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const g=new T.PlaneGeometry(6.75,1.08).translate(0,4.31,.77).applyMatrix4(frame)
    group.add(new T.Mesh(g,new T.MeshBasicMaterial({map})))
  }
  for(const [kind,{p,c}] of bins){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals()
    const m=heritageMaterial(0xffffff,kind).clone()
    m.vertexColors=true;metricUV(g,m)
    if(kind==='glass'&&night){
      m.onBeforeCompile=s=>{s.uniforms.centralNight=night
        s.fragmentShader='uniform float centralNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += centralNight*vec3(.29,.155,.066)*(.4+vColor.g*4.);')}
    }
    const obj=new T.Mesh(g,m);obj.castShadow=kind!=='glass';obj.receiveShadow=true
    group.add(obj)
  }
  return group
}
function lyceum({box,pane,arch,trim,W,H}){
  // Flush pale end wings, central brick clockless campanile and quoin blocks.
  trim(2.21,4.42,.22,ash)
  for(const side of [-1,1]){
    box(side===-1?pale:ochre,side*8.93,13.45,.085,12.2,18.1,.19)
    for(let i=0;i<4;i++){
      const x=side*(4.65+i*2.77)
      pane(x,2.08,2.61,3.94,.26,i)
      for(let j=0;j<6;j++)pane(x,6.02+j*3.33,2.08,j===5?1.55:2.34,j===5?0:.2,i+j)
    }
    box(iron,side*8.98,3.9,.87,11.8,.17,1.48)
    for(let i=0;i<5;i++)box(iron,side*(3.28+2.85*i),4.1,.91,.075,1.57,.08,-.32)
  }
  for(let y of [4.5,18.6,21.65,24.7,25.09])trim(y,.22,y>24?.65:.32)
  box(ochre,0,14,0,5.65,28,1.76)
  for(let s of [-1,1])for(let i=0;i<45;i++)box(pale,2.57*s,4.7+i*.51,.95,i%2?.53:.78,.45,.28)
  for(let i=0;i<5;i++)pane(0,6+i*4.19,1.21,1.9,.89,i)
  box(ash,0,2.24,1.01,5.86,4.48,.4);pane(0,1.86,1.89,3.6,1.23)
  for(let s of [-1,1])pane(1.98*s,2.14,.78,1.65,1.23)
  for(let y of [4.41,20.65,27.52,27.89,32.47,32.8])box(pale,0,y,-1.88,6.4,.22,6.6)
  box(pale,0,30,-1.88,5.25,4.72,5.39)
  pane(0,29.24,1.74,2.1,.84);arch(0,30.27,.88,.86,ash)
  for(let x of [-2.34,-1.86,1.86,2.34])box(ivory,x,30,.89,.26,4.09,.28)
  box(ash,0,H+1,-9,3,2,3.8)
}
function missions({box,pane,trim,arch,W,H,panel}){
  trim(2.58,5.16,.25,pale)
  for(let side of [-1,1])pane(side*6.7,2.43,8.4,3.72,.26)
  pane(0,2.16,3.35,4.1,.3)
  for(let s of [-1,1])for(let i=0;i<3;i++)box(ash,s*(1.88+i*.17),2.44,.44,.13,4.88,.42)
  box(pale,0,4.88,.58,4.65,.52,1.38)
  for(let i=-7;i<=7;i++){
    const x=i*1.5,t=Math.abs(i),y=t<3?31.64:t<6?29.21:26.3
    box(brick,x,5+(y-5)/2,.025,1.48,y-5,.15)
    for(let j=0;j<(t<3?7:t<6?7:6);j++){
      if(t>=3&&j===6&&t>=6)continue
      pane(x,6.44+j*3.41,1.09,2.18,.13,j+i)
      if(t<3&&j===6)arch(x,28.04,.53,.18,ash,true)
    }
    for(let s of [-1,1]){
      box(smoke,x+s*.68,(y+5)/2,.29,.169,y-5,.56)
      box(ash,x+s*.68,y,.34,.185,.44,.58)
      box(smoke,x+s*.68,y+.34,.24,.16,.4,.28)
    }
    panel(smoke,[[x-.66,y-.6],[x,y+.01],[x+.66,y-.6]],-.12,.48)
  }
  box(smoke,0,29,-5.16,8.25,6.58,10.27)
  box(smoke,0,33.57,-5.76,7.34,3.01,9.12)
  for(let i=-2;i<=2;i++){
    pane(i*1.4,33.54,1.14,1.38,-1.18)
    box(ochre,i*1.4+.65,33.69,-1.19,.17,3.18,.45)
  }
  box(ash,0,35.16,-5.76,7.55,.22,9.38)
  for(let s of [-1,1])box(smoke,s*6.38,H+1.61,-5.37,4.46,3.22,10.59)
}
function apartments({box,pane,trim,arch,shaft,panel,W,H}){
  trim(2.4,4.8,.24,brick)
  for(const s of [-1,1]){
    const cx=s*8.74
    box(ivory,cx,10.17,.12,11.18,10.84,.27)
    panel(ivory,[[cx-5.49,H],[cx,H+4.28],[cx+5.49,H]],-4.18,4.54)
    for(let sign of [-1,1])box(0x665649,cx+sign*2.75,H+2.19,-1.99,7.11,.16,4.65,-sign*.664)
    for(let k of [-1,1]){
      box(ash,cx+k*2.75,H+2.12,.37,7.11,.18,.25,-k*.664)
      box(brick,cx+k*5.53,10.47,.28,.38,11.1,.36)
    }
    for(let i=0;i<4;i++){
      const x=s*(4.73+i*2.59)
      pane(x,2.26,1.76,2.74,.25,i)
      box(iron,x,3.56,.86,2.06,.18,1.3)
      box(iron,x,3.38,1.46,2.06,.29,.09)
      for(let j=0;j<3;j++){
        pane(x,[6.89,10.65,14.1][j],1.34,j===2?1.29:2.21,.29,i+j)
        box(brick,x,[5.67,9.41,13.34][j],.47,1.73,.19,.37)
      }
      box(brick,x,8.55,.35,1.12,1.03,.14)
      box(ochre,x,8.55,.45,.7,.61,.15)
    }
    for(let x of [2.01,2.6]){
      shaft(ivory,s*x,2.28,.51,.185,4.38)
      for(let y of [.31,4.19])box(pale,s*x,y,.5,.52,.38,.56)
    }
  }
  box(brick,0,10.1,.085,5.9,10.71,.18)
  pane(0,2.15,3.65,4.18,.29)
  box(pale,0,4.55,.39,6.15,.72,.91)
  pane(0,6.77,3.37,2.61,.24);pane(0,9.87,3.22,1.67,.24)
  arch(0,10.73,1.61,.32,ochre)
  pane(0,14.1,3.3,1.38,.25)
  for(let y of [4.91,12.83,15.37])trim(y,.2,.58,brick)
  box(ash,0,H+1.26,-13,10,2.52,9)
  for(let i=-3;i<=3;i++)box(iron,i*1.29,H+2.6,-13,.09,.15,9.05)
}
function museum({box,pane,arch,trim,panel,H}){
  trim(2.25,4.5,.4,ash)
  for(let s of [-1,1]){
    box(0xd4b996,s*4.79,12.37,.1,2.76,24.74,.29)
    box(pale,s*3.44,12.43,.38,.4,24.86,.67)
    box(ash,s*2.43,14.55,.04,.79,19.84,.19)
    for(let j=0;j<4;j++)pane(s*2.49,7.46+j*4.44,.6,2.95,.14)
    pane(s*4.73,21.92,.6,1.72,.24)
    for(let i=0;i<2;i++){
      const r=i?.74:.96
      panel(i?'#2f393b':ivory,Array.from({length:8},(_,k)=>[s*4.43+r*Math.cos((k+.5)*Math.PI/4),2.32+r*Math.sin((k+.5)*Math.PI/4)]),.42+i*.1,.11)
    }
    box(bronze,s*4.43,2.32,.66,.075,1.51,.08)
  }
  box(pale,0,13.48,.38,3.85,26.96,.82)
  pane(0,2.22,3.21,4.22,.87)
  for(let j=0;j<4;j++)pane(0,7.36+j*4.46,1.78,2.9,.84,j)
  arch(0,22.2,.9,.95,ash)
  for(let y of [4.64,9.83,25.19,26.94])box(ivory,0,y,.68,5.41,.21,y===25.19?.63:1.71)
  for(let i=-7;i<=7;i++)box(bronze,.32*i,5.17,1.42,.15,.78,.14,i%2?.38:-.38)
  box(pale,0,25.59,-4.06,6.56,2.66,8.11)
  box(ash,0,H+1.1,-19.2,9.63,2.2,14.16)
  for(let i=-3;i<=3;i++)box('#44535a',i*1.15,H+2.23,-19.2,1.07,.1,12.6)
}
function whiteaway({box,pane,trim,edge,H,panel}){
  for(let [i,j,cols] of [[0,1,5],[1,2,3],[2,3,3],[3,4,5],[4,5,1],[5,6,6],[6,7,1],[7,0,9]]){
    let w=edge(i,j),a=w/cols
    trim(2.48,4.96,.46,iron)
    trim(4.99,.18,.72,bronze)
    for(const y of [3.74,4.87])box(bronze,0,y,.62,w,.083,.18)
    for(let k=0;k<cols;k++){
      let x=(k+.5)*a-w/2
      pane(x,1.88,a-.25,3.64,.48,k)
      for(let j=-1;j<=1;j++){
        box(bronze,x+j*a*.29,1.91,.654,.055,3.5,.07)
        box(pale,x+j*a*.29,3.53,.697,.1,.108,.07)
      }
      for(let row=0;row<4;row++){
        const y=6.99+row*3.53
        const sw=Math.min(2.89,a*.61)
        pane(x,y,sw,2.12,.13,row+k)
        for(let sign of [-1,1]){
          box(ash,x+sign*(sw/2+.096),y,.14,.17,2.27,.31)
          box(bronze,x+sign*sw*.26,y,.27,.048,2.11,.09)
        }
        box(ochre,x,y+1.34,.14,a*.63,.32,.26)
      }
    }
    for(let k=0;k<=cols;k++){
      const x=k*a-w/2
      box(ochre,x,11.9,.17,.68,13.84,.51)
      box(pale,x,12.3,.42,.21,14.63,.23)
      for(let s of [-1,1])box(bronze,x+s*.21,12.07,.437,.063,14.26,.07)
      panel(ash,[[x-.29,H-.08],[x,H+.66],[x+.29,H-.08]],.05,.36)
    }
    if(i===6)for(let k=-5;k<=5;k++)box(pale,k*.17,18.43-Math.abs(k)*.063,.55,.13,1.15,.13,-k*.209)
  }
  edge(6)

  for(let i=0;i<3;i++)box(ash,0,H+.68+i*1.23,-16,15-i*2,1.36,13-i*2)
  for(let i=-4;i<=4;i++)box(iron,i*1.28,H+3.84,-16,.18,.3,7.16)
}
export const centralEntries=[
 ['w446934758','亚洲文会大楼',24.4,27.045,pale,[3],museum,['虎丘路20号','上海外滩美术馆','Rockbund Art Museum','RAM'],[-.995,.104],'https://www.historic-shanghai.com/wp-content/uploads/2022/07/Royal-Asiatic-Society-RAS-old.jpg'],
 ['w446934760','圆明园公寓',15.55,20.0,brick,[1],apartments,['圆明园路115号','Yuanmingyuan Apartments'],[.992,-.128],'https://english.shanghai.gov.cn/cmsres/bc/bc990f1aa2dd47f98333eb0ddc91a72e/c81e728d9d4c2f636f067f89cc14862c.jpg'],
 ['w446934740','真光大楼',25.95,35.28,smoke,[5],missions,['圆明园路209号','China Baptist Publication Society'],[.996,-.087],'https://sghexport.shobserver.com/html/baijiahao/2021/06/18/463443.html'],
 ['w446934736','兰心大楼',24.93,32.91,ochre,[0],lyceum,['圆明园路185号','Lyceum Building','Lyceum Apartments'],[.994,-.108],'https://w.atwiki.jp/youxiujianzhu/pages/105.html'],
 ['w380339984','惠罗公司',18.87,22.86,ochre,[0,1,2,3,4,5,6,7],whiteaway,['惠罗大楼','南京东路100号','Whiteaway Laidlaw'],[-.28,.96],'https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20260608/63f56cbd7e4f4db98596c464942434d7.html'],
].map(([id,name,H,height,wall,face,design,aliases,facadeNormal,source])=>({id,name,height,aliases,facadeNormal,source,
  build:(r,{night}={})=>atelier(r,H,wall,face,design,night)}))
