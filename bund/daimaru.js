// Shanghai New World Daimaru · Nanjing / Jiangxi chamfer, OSM in west metres.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { heritageMaterial, metricUV } from './materials.js'

export const daimaruEntry={
  id:'w378107236',name:'上海新世界大丸百货（新丸中心）',year:2015,yearKind:'开业',
  floors:7,height:41.2,facadeNormal:[.94,-.34],build:buildDaimaru,
  aliases:['新世界大丸百货','南京东路228号','大丸百货','新世界新丸中心','上海新世界新丸中心 NEW ONE','NEW ONE','Shanghai New World Daimaru'],
  source:'https://www.newworldnewone.com/5about/company.asp'
}

export function buildDaimaru(record,{night}={}){
  const r=record.rings[0],root=new T.Group(),bins=new Map()
  root.name='Daimaru · 南京东路与江西中路'
  const cream=0xf1dfbf, ivory=0xffefd2,sand=0xc2a984,dark=0x372f31,brass=0xb38a56
  const stone=heritageMaterial(0xffffff,'ashlar').clone()
  const glass=heritageMaterial(0xffffff,'glass').clone()
  const metal=heritageMaterial(0xffffff,'metal').clone()
  for(const m of [stone,glass,metal])m.vertexColors=true
  if(night){
    for(const [mat,c] of [[glass,'vec3(.47,.24,.078)'],[stone,'vec3(.133,.059,.018)']]){
      mat.customProgramCacheKey=()=> 'daimaru:'+c
      mat.onBeforeCompile=s=>{
        s.uniforms.dmNight=night
        s.fragmentShader='uniform float dmNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += dmNight * '+c+' * vColor.r;')
      }
    }
  }
  let basis=new T.Matrix4()
  function put(g,c,mat=stone){
    g.applyMatrix4(basis)
    if(mat.vertexColors){
      metricUV(g,mat)
      const tint=new T.Color(c),rgb=new Float32Array(g.attributes.position.count*3)
      for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i)
      g.setAttribute('color',new T.BufferAttribute(rgb,3))
    }
    if(!bins.has(mat))bins.set(mat,[])
    bins.get(mat).push(g.index?g.toNonIndexed():g)
  }
  const block=(x,y,z,w,h,d,c,m,angle=0)=>put(new T.BoxGeometry(w,h,d).rotateZ(angle).translate(x,y,z),c,m)
  const line=(x,y,z,w,h,c,m=metal)=>put(new T.PlaneGeometry(w,h).translate(x,y,z),c,m)
  const shape=new T.Shape(r.slice(0,-1).map(([u,v])=>new T.Vector2(u,-v)))
  put(new T.ExtrudeGeometry(shape,{depth:36.6,bevelEnabled:false}).rotateX(-Math.PI/2),sand)
  function pane(x,y,w,h,z,n,k,c){
    block(x,y,z,w+.17,h+.2,.12,dark,metal)
    line(x,y,z+.07,w,h,c,glass)
    for(let j=1;j<n;j++)line(x+w*(j/n-.5),y,z+.085,.072,h,dark)
    for(let j=1;j<k;j++)line(x,y+h*(j/k-.5),z+.09,w,.075,dark)
  }
  function arch(x,cy,radius,z,c,m,depth,width,n){
    for(let j=0;j<n;j++){
      const angle=(j+.5)*Math.PI/n
      block(x+Math.cos(angle)*radius,cy+Math.sin(angle)*radius,z,width,2*(radius+width*.38)*Math.tan(Math.PI/(2*n))-.018,depth,j%4?c:c===cream?ivory:c,m,angle)
    }
  }
  function portal(w,tall){
    const R=w*.31,Y=tall?23:11.25
    const cap=Y+R
    block(0,cap/2,.083,R*2,cap,.14,cream)
    put(new T.CircleGeometry(R,32,0,Math.PI).translate(0,Y,.174),0x355262,glass)
    pane(0,Y/2+.06,R*2,Y-.12,.105,6,tall?9:5,0x3e525b)
    for(let i=1;i<10;i++){
      const a=i*Math.PI/10
      block(R*.49*Math.cos(a),Y+R*.49*Math.sin(a),.212,R*.98,.062,.06,dark,metal,a)
    }
    for(const [offset,depth,width,c,m] of [[-.05,.28,.21,brass,metal],[.29,.34,.47,sand,stone],[.93,.61,.88,cream,stone],[1.45,.75,.16,ivory,stone]]){
      arch(0,Y,R+offset,depth/2+.06,c,m,depth,width,23)
      for(const s of [-1,1])block(s*(R+offset),Y/2,depth/2+.06,width,Y,depth,c,m)
    }
    block(0,cap+1,.83,1.17,2.05,.37,ivory)
    for(const s of [-1,1])block(s*.62,cap+1,.76,.1,1.98,.33,sand,stone,-s*.12)
    for(const s of [-1,1]){
      block(s*(R-.38),2.9,.68,.59,5.8,.75,brass,metal)
      block(s*(R-.38),.46,.69,.85,.92,.93,dark,metal)
      block(s*(R+2),3.1,.67,.39,1.84,.39,brass,metal)
      block(s*(R+2),3.1,.94,.25,1.5,.19,ivory,glass)
    }
    for(const s of [-1,0,1])pane(s*R*.56,2.02,R*.52,3.78,.36,2,1,0x604737)
    block(0,6.04,2,w*.89,.42,4,dark,metal)
    block(0,6.27,2,w*.9,.097,4.06,brass,metal)
    for(let j=-6;j<=6;j++)block(j*w*.065,5.79,2,.09,.11,3.8,brass,metal)
    if(!tall){
      const h=34-cap
      block(0,34-h/2,.18,w*.78,h,.24,ivory)
      block(0,34-h/2,.34,w*.73,h-.67,.18,dark,metal)
      line(0,34-h/2,.45,w*.71,h-.98,0x68172c,glass)
      // Original seasonal rose rosettes rather than reproducing campaign artwork.
      for(const [x,y,size] of [[-3,20.6,2.33],[2.8,23,1.87],[3,30,1.33],[-4,27,1.26]]){
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4
          put(new T.CircleGeometry(1,10).scale(.53*size,.27*size,1).rotateZ(a+.21).translate(x+Math.cos(a)*size*.55,y+Math.sin(a)*size*.55,.475+i*.003),i%2?0xb4374b:0x8a183b,glass)
        }
      }
      if(typeof document!=='undefined'){
        const cv=document.createElement('canvas');cv.width=512;cv.height=128
        const ctx=cv.getContext('2d');ctx.font='bold 72px serif';ctx.textAlign='center'
        ctx.fillStyle='#ffedcc';ctx.fillText('新世界大丸百货',256,88,488)
        const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
        put(new T.PlaneGeometry(w*.58,2.34).translate(0,26.6,.52),0,new T.MeshBasicMaterial({map,transparent:true}))
      }
    }
  }
  function elevation(a,b,n,kind){
    const [x,z]=a,[u,v]=b,L=Math.hypot(u-x,v-z)
    basis.makeRotationY(Math.atan2(z-v,u-x)).setPosition((x+u)/2,0,(v+z)/2)
    const pitch=L/n
    for(const [y,h,d,c] of [[.39,.78,.46,dark],[13.2,.63,.83,ivory],[13.78,.17,1,sand],[14,.23,.86,cream],[34.68,.55,.62,cream],[35.15,.32,.92,dark],[35.57,.51,1.18,ivory],[36.05,.33,.62,sand],[36.61,.83,.46,cream],[37.14,.24,.65,ivory]]){
      if(kind==='corner'&&y<25)continue
      block(0,y,d/2-.04,L+.4,h,d,c)
    }
    if(kind==='corner'){basis.multiply(new T.Matrix4().makeTranslation(0,0,.15));portal(L,false);return}
    for(let i=0;i<n;i++){
      const X=pitch*(i+.5)-L/2
      if(kind==='east'&&Math.abs(X)<pitch*.95)continue
      const tone=[0x3e627c,0x45627a,0x516d7a,0x394e64][i%4]
      block(X,24.16,.036,pitch-.08,20.38,.13,cream)
      for(const y of [16.47,21.86,27.36]){
        for(const s of [-1,1]){
          const cx=X+pitch*.212*s
          pane(cx,y,pitch*.31,4.18,.18,2,4,tone)
          block(cx,y-2.18,.31,pitch*.36,.19,.42,ivory)
          if(y>27){
            block(cx,y+2.22,.32,pitch*.37,.31,.54,ivory)
            block(cx,y+2.49,.28,.4,.55,.42,sand)
          }
        }
      }
      pane(X,32.16,pitch*.76,3.06,.18,5,3,tone)
      for(const s of [-1,1]){
        const p=X+s*(pitch/2-.21)
        block(p,24.14,.23,.42,20.33,.5,ivory)
        for(const y of [14.35,29.82,34.21])block(p,y,.34,.56,.26,.66,cream)
      }
      const shop=[0x425952,0x563735,0x302c2d,0x485767][Math.floor(i/2)%4]
      pane(X,6.56,pitch-.87,12.05,.1,3,2,shop)
      block(X,6.35,.37,pitch-.69,1.09,.6,dark,metal)
      line(X,6.4,.69,pitch*.57,.055,brass)
      for(const s of [-1,1]){
        const p=X+s*(pitch/2-.24)
        block(p,6.53,.41,.49,12.91,.88,cream)
        block(p,12.47,.61,.63,.4,1.1,ivory)
        block(p,.62,.53,.62,1.24,1.14,sand)
        line(X+s*pitch*.24,2.58,.27,.52,3.9,0x947452,glass)
      }
      if(i%3===0)block(X,5.86,1.1,pitch-.91,.15,2.19,brass,metal)
    }
    if(kind==='east')portal(pitch*2,true)
  }
  elevation(r[1],r[2],7);elevation(r[2],r[3],7)
  elevation(r[3],r[5],1,'corner')
  elevation(r[5],r[6],10,'east')
  elevation(r[6],r[7],1);elevation(r[7],r[8],11)
  // Flat western section is the map cut, not a fictional new frontage.
  basis.makeRotationY(.35).setPosition(-891,0,-319)
  block(0,37.05,0,53,.93,37,sand)
  block(0,38,0,49,1.1,33,dark,metal)
  for(let i=-8;i<=8;i++){
    const x=i*2.8,a=-i*.042,y=41.03-.00745*x*x
    block(x,y-.16,0,2.99,.17,31,0x6296a4,glass,a)
    block(x,y,0,.15,.19,31,ivory,metal)
    for(let j=-5;j<=5;j++)block(x,y,j*2.98,3,.1,.094,ivory,metal,a)
  }
  for(const s of [-1,1]){
    for(let i=-8;i<=8;i++){
      const x=i*2.8,h=2.44-.00745*x*x
      block(x,38.45+h/2,s*15.34,2.83,h,.19,0x355666,glass)
      block(x,38.45+h/2,s*15.47,.09,h,.14,brass,metal)
    }
    for(const z of [19.7,20.46]){
      block(0,37.12,s*z,60,.58,.57,0x8b897e,metal)
      for(let k=-5;k<=5;k++)block(k*5.6,37.12,s*z,.09,.69,.68,brass,metal)
    }
    for(let k=-2;k<=2;k++)block(k*14,37.08,s*22.9,.57,.54,5,0x8b897e,metal)
    block(s*34,38.3,s*16,8,3.4,9,cream)
    block(s*34,40.04,s*16,8.45,.22,9.5,sand)
    for(let j=0;j<5;j++)block(s*34,38.5+j*.18,s*16+4.53,5.7,.13,.2,dark,metal)
  }
  for(const s of [-1,1])for(let i=-2;i<=2;i++){
    const x=i*14,z=s*28
    block(x,37.15,z,9,1.15,5.9,sand)
    for(let k=-1;k<=1;k++){
      const cyl=new T.CylinderGeometry(1.22,1.22,.35,14).translate(x+k*2.71,37.88,z)
      put(cyl,dark,metal)
      for(let j=-2;j<=2;j++)block(x+k*2.71,38.08,z+j*.41,2.13,.055,.063,brass,metal)
    }
  }
  for(const [m,pieces] of bins){
    const mesh=new T.Mesh(mergeGeometries(pieces),m)
    mesh.name='Daimaru · '+m.name
    mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh)
  }
  root.userData.osm_id=record.id
  return root
}
