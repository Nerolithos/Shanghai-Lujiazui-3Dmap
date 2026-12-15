import * as THREE from 'three'
import { addFrontRoof } from './front-roofs.js'
import { sassoonStreet, palaceStreet, palaceCorners } from './nanjing.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import {heritageMaterial as mat, metricUV, kindFor} from './materials.js'
import {installSkin, surround, molding, classicalColumn} from './facade-relief.js'

const cube=new THREE.BoxGeometry(1,1,1)
const sphere=new THREE.SphereGeometry(1,12,7)
const mergeBuckets=(group,buckets) => {
  for(const {material, geometries} of buckets.values()){
    if(!geometries.length) continue
    const mesh=new THREE.Mesh(mergeGeometries(geometries),material)
    mesh.castShadow = true; mesh.receiveShadow = true
    group.add(mesh)
    for(const g of geometries) g.dispose()
  }
}
class Workshop {
  constructor(group){this.group=group;this.buckets=new Map();this.openings=[];this.stoneCourses=[]}
  add(geom,gx,gy,gz,color,kind='stone',sx=1,sy=1,sz=1,ry=0) {
    if([gx,gy,gz,sx,sy,sz,ry].some(v=>!Number.isFinite(v)) || Math.min(sx,sy,sz)<=0)return
    let g=geom.index?geom.toNonIndexed():geom.clone()
    g.scale(sx,sy,sz); if(ry)g.rotateY(ry)
    g.translate(gx,gy,gz)
    const material=mat(color,kind)
    metricUV(g,material);
    if(!this.buckets.has(material)) this.buckets.set(material,{material,geometries:[]})
    this.buckets.get(material).geometries.push(g)
  }
  b(x,y,z,w,h,d,c,k='stone'){
    // Some hand-authored historic records use broad flat glazing rather than the
    // window helper (curtain wall, loggia, or inset shopfront). Reserve its opening
    // before placing the skin so shallow panes don't vanish behind the masonry.
    if(this.facadeHeight&&k==='glass'&&w>.36&&h>.32&&d<.35&&z+d*.5>=.033&&z+d*.5<.233&&z-d*.5>-.12&&y-h*.5>=0&&y+h*.5<=this.facadeHeight+.12)
      this.openings.push({points:pathArch(w,h,'flat').getPoints(),x,y:y-h*.5});
    this.add(cube,x,y,z,c,k,w,h,d)
  }
  ball(x,y,z,w,h,d,c,k){this.add(sphere,x,y,z,c,k,w,h,d)}
  cylinder(x,y,z,rt,rb,h,c,k='stone',n=12,ry=0){
    if(h<=0)return
    const g=new THREE.CylinderGeometry(rt,rb,h,n,1)
    this.add(g,x,y,z,c,k,1,1,1,ry);g.dispose()
  }
  shape(x,y,z,s,c,k='stone',depth=0) {
    const g=depth?new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:14}):new THREE.ShapeGeometry(s,14)
    this.add(g,x,y,z,c,k);g.dispose()
  }
  line(a,b,th,c,k='stone'){
    const v0=new THREE.Vector3(...a),v1=new THREE.Vector3(...b),dir=v1.clone().sub(v0), len=dir.length()
    if(len<1e-5)return
    const g=new THREE.CylinderGeometry(th,th,len,6)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()))
    const mid=v0.add(v1).multiplyScalar(.5)
    this.add(g,...mid.toArray(),c,k);g.dispose()
  }
  finish(){mergeBuckets(this.group,this.buckets)}
}
function pathArch(w,h,type='round'){
  const p=new THREE.Shape(), r=w/2
  p.moveTo(-r,0); p.lineTo(r,0)
  if (type==='flat') {p.lineTo(r,h);p.lineTo(-r,h)}
  else if(type==='goth') {const base=h-w*.72;p.lineTo(r,base);p.quadraticCurveTo(r,base+w*.37,0,h);p.quadraticCurveTo(-r,base+w*.37,-r,base)}
  else { const rise=Math.min(w/2,h*.43)*(type==='segment'?.45:1);
    p.lineTo(r,h-rise);p.quadraticCurveTo(r,h,0,h);p.quadraticCurveTo(-r,h,-r,h-rise)
  }
  p.closePath();return p
}
const mix=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t).getHex()
const seq=(n,spread=.86)=>Array.from({length:n},(_,i)=>n===1?0:spread*(i/(n-1)-.5))
function recipeSurface(A,w,h,depth,def,side=false) {
  const {stone,trim,base,glass,metal,brick}=def.palette
  const W=n=>w*n
  const H=n=>h*n
  const bol=(x,y,z,u,v,d,c=trim,k='stone')=>A.b(W(x),H(y),z,W(u),H(v),d,c,k)
  function bands(levels=[.09,.22,.82,.96,1],palette=null) {
    levels.forEach((n,i)=>{
      const p=palette?.[i] || ((n>.91)?trim:mix(stone,trim,.58))
      const thick=Math.min(n>.93?.62:n<.125?.44:.34,(n>.93?.024:.013)*h)
      // An ogee edge catches a narrow highlight rather than looking like stacked slabs.
      molding(A,0,H(n),.183,w*(n>.93?1.012:1.002),thick,n>.93?.58:.33,p)
      if(n>.966)for(const u of seq(Math.min(35,Math.floor(w/1.68)),.96)){
        bol(u,n-.022,.37,Math.min(.012,.34/w),Math.min(.012,.30/h),.24,p)
      }
    })
  }
  function masonry(lo,hi,n,accent=base,quoin=true) {
    const raw=kindFor(accent);
    const kind=raw==='brick'?'brick':raw==='granite'?'granite':'ashlar';
    A.stoneCourses.push({lo:H(lo),hi:H(hi),color:accent,kind});
    // Real corner quoins remain, but mortar joints are now at material scale.
    if(quoin)for(const u of [-.476,.476])for(let i=0;i<Math.min(n,13);i++){
      const v=lo+(i+.5)*(hi-lo)/Math.min(n,13);
      bol(u,v,.235,Math.min(i%2?.057:.040,1.11/w),Math.min(.024,(hi-lo)/n*.56),.14,i%2?accent:mix(accent,trim,.15),kind)
    }
  }
  function win(u,bottom,wu,hu,type='flat',o={}){
    if(wu*w<.28 || hu*h<.42)return
    const x=W(u),y=H(bottom),aw=Math.min(wu*w,hu*h*.89),ah=H(hu)
    const frame=Math.min(.225,Math.max(.09,aw*.077));const z=o.z??.17
    const front=Math.max(.314,z+.175),glassZ=Math.max(.061,z-.102)
    const aperture=pathArch(aw,ah,type),outer=pathArch(aw+frame*2,ah+frame*2.04,type)
    // Insets keep their actual depth. The relief shell is cut at the nominal
    // façade, not at special raised bays, so the OSM body still holds its outline.
    A.openings.push({points:aperture.getPoints(12),x,y})
    surround(A,x,y,front,glassZ+.011,outer,aperture,o.frame??trim,mix(o.frame??trim,stone,.52))
    // Reflected sky in the upper panes; a limited palette keeps batches stable.
    const shade=[.10,.19,.28,.37][Math.floor((1+Math.sin(x*1.27+y*.77))*1.99)]
    const glassColor=o.glass??mix(glass,0x8596a5,shade)
    A.shape(x,y,glassZ,aperture,glassColor,o.infill?'stone':o.door?'wood':'glass')
    if(o.door){
      // Joinery/bronze furniture is legible at pavement distance, without inventing signage.
      const paneH=ah*.245, paneW=aw*.30;
      for(const side of [-1,1]){
        const px=x+side*aw*.245;
        A.b(px,y+paneH*.70,glassZ+.034,paneW,paneH,.049,mix(glassColor,0x625044,.23),'wood');
        A.b(px,y+ah*.42,glassZ+.037,paneW,ah*.19,.042,mix(glassColor,0x322b25,.52),'wood');
        A.b(x+side*aw*.062,y+ah*.345,glassZ+.08,.042,Math.min(.22,ah*.075),.08,0x937450,'metal');
      }
    }
    if(!o.infill){
      const bar=o.mullion??(o.door?metal:mix(metal,stone,.42)), head=type==='flat'?.95: .87;
      // Deep timber/metal sash, transom and interior glazing behind the sill.
      const sash=Math.min(.096,Math.max(.046,aw*.046));
      if(!side && !o.door && type==='flat' && ah>1.4){
        // A shadow rebate and a narrow fanlight, inside the existing masonry cut.
        A.b(x,y+ah-.064,glassZ+.026,aw,.128,.03,0x22262a,'wood')
        A.b(x,y+ah*.81,glassZ+.045,aw,.052,.036,bar,'metal')
      }
      A.b(x,y+ah*head*.5,glassZ+.030,sash,ah*head,.035,bar,'metal')
      A.b(x,y+ah*(type==='flat'?.57:.59),glassZ+.037,aw,.061,.042,bar,'metal')
      if(o.dbl)for(const k of [-.29,.29])A.b(x+aw*k,y+ah*head*.43,glassZ+.032,sash*.72,ah*head*.86,.036,bar,'metal')
    }
    molding(A,x,y-.075,front-.05,aw+frame*3.2,.18,.12,o.frame??trim)
    if(o.key) A.b(x,y+ah+frame*.79,front+.041,frame*1.45,frame*1.83,.13,trim)
    // Fanlights terminate on the same quadratic as the aperture. Short radial
    // joints articulate the archivolt while retaining the masonry opening.
    if(type==='round'&&aw>1.32&&!o.infill&&def.address!=='12'){
      const rise=Math.min(aw*.5,ah*.43),spring=y+ah-rise
      const bar=o.mullion??metal
      A.b(x,spring,glassZ+.073,aw,.078,.042,bar,'metal')
      for(const sign of [-1,1])for(const t of [.26,.56,.81]){
        const px=sign*aw*.5*(2*t-t*t),py=rise*(1-t*t)
        A.line([x,spring,glassZ+.075],[x+px,spring+py,glassZ+.075],.022,bar,'metal')
        const len=Math.hypot(px,py),scale=1+frame*.90/len
        A.line([x+px,spring+py,front+.007],[x+scale*px,spring+scale*py,front+.007],.014,base)
      }
    }
    if(o.balcony) rail(u,bottom-.011,wu*1.39,.45,o.z??0)
    if(o.pediment) pediment(u,bottom+hu+.009,wu*1.34,.040,o.pediment,.35)
  }
  function row(n,y,width,wh,type='flat',o={}){
    const positions=Array.isArray(n)?n:seq(n,o.spread??.83)
    positions.forEach((j,i)=>win(j,y,width,wh,type,{...o,balcony:o.balcony===true || o.balconies?.includes(i),pediment:Array.isArray(o.pediment)?o.pediment[i % o.pediment.length]:o.pediment}))
  }
  function rail(u,y,wu,dep=.91,z=0){
    const width=W(wu),ys=H(y),x=W(u),level=Math.min(.94,h*.062),pz=z+dep*.81;
    const railType=['6','7','17','19','26','28','29'].includes(def.address)?'iron':'stone';
    bol(u,y,z+.43,wu,.016,dep,trim);
    const n=Math.max(4,Math.min(48,Math.floor(width/(railType==='iron'?.34:.55))));
    const colr=railType==='iron'?metal:trim;
    if(railType==='iron'){
      for(const a of seq(n,width*.94)) {
       A.line([x+a,ys+.10,pz],[x+a,ys+level,pz],.019,colr,'metal');
       if(n<30)A.line([x+a-.09,ys+level*.53,pz],[x+a+.09,ys+level*.65,pz],.013,colr,'metal')
      }
      A.b(x,ys+level,pz,width,.088,.108,colr,'metal')
    }else{
      const r=Math.min(.124,width/n*.31);
      const curve=[[.67,0],[.90,.05],[.75,.11],[.57,.19],[.92,.38],[.96,.52],[.73,.68],[.59,.78],[.75,.91],[.91,.96],[.91,1]];
      const g=new THREE.LatheGeometry(curve.map(([rx,t])=>new THREE.Vector2(rx*r,t*level)),10);
      for(const a of seq(n,width*.94))A.add(g,x+a,ys+.084,pz,colr,'limestone');
      g.dispose();molding(A,x,ys+level+.04,pz-.083,width,.18,.195,trim);
    }
    if(dep>.6)for(const u0 of [-wu*.49,wu*.49])bol(u+u0,y+.025,z+.45,.012,.03,.70,colr,railType==='iron'?'metal':'stone')
  }
  function col(u,bottom,high,rFraction=.021,o={}){
    const x=W(u),y=H(bottom),h_=H(high),r=Math.max(.14,W(rFraction)),z=o.z??.50;
    const c=o.color??trim, stoneKind=o.stoneKind??(def.address==='12'&&o.fluted?'marble':'limestone')
    const ww=r*(o.square?2.08:2.38)
    A.b(x,y+.075,z,ww,.15,ww,c,stoneKind)
    if(o.square){
      A.b(x,y+h_*.5,z,r*1.81,h_,r*1.64,c,stoneKind)
      for(const sign of [-1,1])A.b(x+sign*r*.82,y+h_*.5,z+r*.728,r*.14,h_*.94,r*.19,c,stoneKind)
    } else classicalColumn(A,x,y,z,r,h_,c,{...o,material:stoneKind})
    A.b(x,y+h_+.052,z,ww*1.06,.12,ww*.98,c,stoneKind)
  }
  function pediment(u,y,wu,rise,type='triangle',z=.32,color=trim) {
    const ww=W(wu), rr=H(rise), p=new THREE.Shape()
    p.moveTo(-ww*.5,0);p.lineTo(ww*.5,0)
    if(type==='curve') {p.quadraticCurveTo(0,rr*1.78,-ww*.5,0)}
    else {p.lineTo(0,rr);p.lineTo(-ww*.5,0)}
    A.shape(W(u),H(y),z,p,color,'stone',.23)
    A.b(W(u),H(y)-.095,z+.18,ww*1.032,.19,.39,mix(color,stone,.34))
    if (type==='triangle'){
      A.line([W(u)-ww*.51,H(y),z+.31],[W(u),H(y)+rr+.02,z+.31],.08,color)
      A.line([W(u)+ww*.51,H(y),z+.31],[W(u),H(y)+rr+.02,z+.31],.08,color)
    }
  }
  function plaque(u,y,wu=.26,hu=.04,c=base){
    bol(u,y,.36,wu,hu,.34,c)
    molding(A,W(u),H(y+hu*.46),.452,W(wu),.14,.10,trim);
    molding(A,W(u),H(y-hu*.46),.452,W(wu),.12,.10,trim)
  }
  function windowGrilles(positions,bottom,hu,colorr=metal) {
    positions.forEach(u=>{
      for(const v of [-.022,-.011,0,.011,.022])bol(u+v,bottom+hu*.45,.42,.004,hu*.82,.070,colorr,'metal')
      for(const xx of [.31,.66])bol(u,bottom+hu*xx,.441,.062,.007,.060,colorr,'metal')
    })
  }
  function axisWall(y,ww,hh,z=.12,c=base,x=0){bol(x,y,z,ww,hh,z*2,c)}
  function stairs(y,u=.0,wu=.25,levels=4){
    for(let i=0;i<levels;i++)A.b(W(u),y+(i+1)*.10,1.26-i*.24,W(wu)+i*.16,.20*(i+1),.52,base)
  }
  function finials(u,y,n,spread,z=.25){
    for(const x of seq(n,spread)){
      const f=W(u+x),k=H(y)
      A.b(f,k+.17,z,.40,.34,.36,trim)
      A.cylinder(f,k+.52,z,.13,.27,.48,trim,'stone',10)
      A.ball(f,k+.86,z,.17,.17,.17,trim)
    }
  }
  function pilasters(pos,y,hu,width=.016,o={}){
    for(const p of pos)col(p,y,hu,width,{square:true,...o})
  }
  function archDoor(u,width=.22,y=.035,h=.27,o={}){ win(u,y,width,h,'round',{key:true,dbl:true,glass:def.palette.door,door:true,...o}) }
  function mansard(y,width,dep,height,opts={}){
    const x=W(opts.x??0),fz=opts.z??-dep*.51, start=H(y), lower=opts.color??def.palette.roof
    hip(A,x,start,fz,W(width),dep,height,lower,.76,.70)
    if(opts.dormers) for(const u of seq(opts.dormers,width*.78)){
      const dx=x+W(u),d=dep*.46;
      A.b(dx,start+height*.41,fz+d,Math.max(1.05,W(width)*.069),height*.52,1.05,trim)
      A.shape(dx,start+height*.27,fz+d+.56,pathArch(.88,height*.35,'segment'),glass,'glass')
      const a=new THREE.Shape();a.moveTo(-.73,0);a.lineTo(.73,0);a.lineTo(0,height*.19);a.closePath()
      A.shape(dx,start+height*.65,fz+d+.54,a,trim,'stone',.21)
    }
  }
  return {A,w,h,depth,def,side,W,H,bands,masonry,win,row,rail,col,pediment,plaque,windowGrilles,axisWall,stairs,finials,pilasters,archDoor,mansard,stone,trim,base,glass,metal,brick}
}
function hip(A,x,y,z,w,d,h,c,taperX=0,taperZ=.14) {
  const topW=w*taperX,topD=d*taperZ
  const pts=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],
    [-topW/2,h,-topD/2],[topW/2,h,-topD/2],[topW/2,h,topD/2],[-topW/2,h,topD/2]]
  const g=new THREE.BufferGeometry()
  const tri=[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7,4,5,6,4,6,7]
  // reverse outer winding for upward roof normals
  const coords=[]
  for(let i=0;i<tri.length;i+=3) coords.push(...pts[tri[i]],...pts[tri[i+2]],...pts[tri[i+1]])
  g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(coords.length*2/3).fill(0),2))
  g.computeVertexNormals()
  A.add(g,x,y,z,c);g.dispose()
}
function kiosk(S,x,z,y,w,d,h,style='cap'){
  const {A,trim,stone,glass,def}=S,roof=def.palette.roof
  A.b(x,y+h*.49,z,w,h*.98,d,stone)
  A.b(x,y+.12,z,w*1.14,.24,d*1.14,trim)
  A.b(x,y+h*.90,z,w*1.14,.27,d*1.14,trim)
  for(const j of [-.22,.22]){
    A.shape(x+j*w,y+h*.34,z+d*.504,pathArch(w*.23,h*.37,style==='goth'?'goth':'round'),glass,'glass')
  }
  if(style==='dome'){
    A.ball(x,y+h*.94,z,w*.59,h*.56,d*.59,roof)
    A.cylinder(x,y+h*1.55,z,.08,.21,h*.33,trim,'stone',10)
  }else if(style==='goth'){
    hip(A,x,y+h*.98,z,w*1.06,d*1.06,h*.88,roof,0,0)
    A.cylinder(x,y+h*1.93,z,0,.13,.42,trim)
  }else {
    hip(A,x,y+h*.98,z,w*1.08,d*1.08,h*.48,roof,.46,.37)
  }
}

const scholarly='https://built-heritage.springeropen.com/articles/10.1186/BF03545672'
const chronicle='https://www.shanghai.gov.cn/shanghai/newshanghai/%E4%B8%8A%E6%B5%B7%E9%80%9A%E5%BF%97.pdf#page=149'
const peaceSource='https://www.shanghai.gov.cn/nw5827/20200905/0001-5827_632318.html'
const customsSource='https://www.shanghai.gov.cn/nw4411/20250929/222f09ea1ab4462592c433197d1d5330.html'
const hotelSource='https://www.peninsula.com/en/-/media/news-room/about-us/psh_fact_sheet_gold_04fhr.pdf'
const consulateSource='https://english.shanghai.gov.cn/en-CityTour/20240528/4559e38664c84d06a5860c0323a73fe8.html'
const palette=(stone,trim,base,roof,glass=0x2a3b3e,extra={})=>({stone,trim,base,roof,glass,metal:0x343630,door:0x34322a,...extra})
const defs=[]
const record=(address,osmId,name,nameEn,year,style,facadeHeight,appearance,p,build,renderOpts={})=>defs.push({id:address,address,osmId,name,nameEn,year,style,facadeHeight,appearance,palette:p,build,...renderOpts,sources:renderOpts.sources??[scholarly,chronicle]})
record('1','w178410323','亚细亚大楼','Asia Building',1916,'巴洛克与古典折衷',30,
 '深色锈石基座、三跨回廊与两翼层叠女儿墙',
 palette(0xbeb49f,0xe2d7bf,0x897766,0x70695f),S=>{
 const {A,w,h,trim,base,stone,bands,masonry,row,archDoor,rail,stairs,col,pediment}=S
 A.b(0,h*.137,.03,w,h*.274,.065,base);masonry(.02,.268,11,base,false)
 masonry(.28,.605,15,stone,false);bands([.025,.272,.607,.899,.974])
 const wings=[-.415,-.304,.304,.415],core=[-.147,0,.147]
 for(const u of [-.36,.36]){
   A.b(u*w,h*.49,.09,w*.266,h*.978,.22,stone)
   for(let j=0;j<20;j++)A.b(u*w,h*(.029+j*.029),.206,w*.266,.044,.026,j<9?base:0x988d7c)
   A.b(u*w,h+.48,-2.7,w*.267,.96,5.8,stone)
   pediment(u,1.026,.267,.051,'curve',.23)
   for(const dx of [-.097,.097])col(u+dx,.632,.248,.009,{square:true,z:.46})
 }
 for(const [y,hh,t] of [[.036,.088,'flat'],[.156,.093,'round'],[.308,.108,'flat'],[.463,.109,'flat'],[.655,.113,'flat'],[.79,.081,'flat']])
   row(wings,y,.051,hh,t,{z:.39,frame:y<.27?base:trim,key:t==='round',pediment:y===.655?['curve','triangle']:null})
 for(const y of [.326,.467,.654,.775])row(core,y,.107,.105,y===.467?'round':'flat',{dbl:true})
 for(const u of [-.22,-.074,.074,.22])col(u,.615,.269,.012,{fluted:true,z:.95})
 for(const y of [.307,.454,.628,.765])rail(0,y,.445,.89)
 for(const u of [-.153,.153])row([u-.029,u+.029],.05,.045,.177,'round',{frame:base})
 archDoor(0,.077,.035,.184);stairs(0,0,.146);pediment(0,.226,.168,.069,'triangle',.66)
 for(const u of [-.062,.062])col(u,.024,.2,.012,{z:.84,color:base})
 },{side:{bays:7,floors:6,arched:true},heightAbove:2.14})
record('2','w178410325','上海总会大楼','Shanghai Club',1911,'英式新古典主义',29.6,
 '六柱五间、双圆窗入口、三联顶窗与双端开敞塔亭',
 palette(0xcac5ba,0xede8db,0xa8a096,0x676760),S=>{
 const {A,w,h,stone,trim,glass,bands,masonry,row,col,archDoor,rail,pediment}=S
 masonry(.012,.277,10,stone,false);bands([.026,.284,.714,.77,.957])
 const center=seq(5,.444)
 row(center,.331,.068,.15,'flat',{pediment:'curve',balcony:true})
 row(center,.552,.069,.115,'flat')
 for(const u of seq(6,.556))col(u,.29,.411,.013,{fluted:true,ornate:true,z:1.03})
 rail(0,.285,.57,1.53)
 for(const u of center)row([u-.029,u,u+.029],.803,.019,.087,'round')
 for(const sign of [-1,1]){
   const u=sign*.393,x=u*w
   row([sign*.214],.08,.041,.155)
   for(const [r,c,z] of [[.99,trim,.21],[.73,glass,.31]])A.ball(sign*.109*w,h*.206,z,r,r,.15,c)
   for(const [y,hh,t] of [[.031,.046,'flat'],[.108,.147,'round'],[.342,.157,'flat'],[.557,.103,'flat'],[.797,.122,'round']])
     S.win(u,y,.114,hh,t,{dbl:true,key:t==='round',pediment:y===.342?'triangle':null})
   rail(u,.323,.149,.8);pediment(u,.933,.208,.069)
   const r=w*.069,z=-3.8
   for(const [dy,rad,th] of [[.27,1.23,.54],[4.44,1.21,.41],[4.74,1.09,.22]])A.cylinder(x,h+dy,z,r*rad,r*rad,th,trim,'stone',24)
   for(let i=0;i<8;i++){
     const a=i*Math.PI/4+Math.PI/8,dx=x+Math.cos(a)*r,dz=z+Math.sin(a)*r
     A.cylinder(dx,h+2.46,dz,.23,.29,4.04,stone);A.ball(dx,h+4.03,dz,.39,.29,.39,trim)
   }
   A.ball(x,h+4.76,z,r,1.88,r,stone);A.cylinder(x,h+6.86,z,.04,.19,1.13,trim)
 }
 for(const u of [-.102,0,.102])archDoor(u,.058,.009,.126)
 for(const u of [-.148,-.049,.049,.148])col(u,.005,.115,.007,{z:1.14})
 A.b(0,h*.125,1,w*.33,.24,2.14,stone);pediment(0,.13,.124,.05,'triangle',1.88)
 },{side:{bays:5,floors:4,arched:true},heightAbove:7.43})
record('3','w178408816','有利大楼','Union Building',1916,'新文艺复兴 / 巴洛克',29,
 '三层通高石柱、中央小阳台与北端八角灯亭',
 palette(0xb9afa0,0xded5c3,0x908679,0x625c55),S=>{
 const {A,w,h,trim,stone,bands,masonry,row,archDoor,rail,col}=S
 masonry(0,.203,9);bands([.03,.204,.73,.783,.973])
 const axes=seq(7,.81)
 row(axes.filter(u=>Math.abs(u)>.02),.052,.079,.134,'round',{key:true})
 archDoor(0,.101,.018,.166)
 for(const y of [.242,.4,.567,.828])row(axes,y,.072,.111,'flat',{dbl:true})
 for(const u of seq(8,.945))col(u,.208,.501,.014,{fluted:true,ornate:true,z:.53})
 for(const u of seq(8,.945))col(u,.786,.169,.009,{square:true,z:.37})
 for(const y of [.229,.392,.552,.815])rail(0,y,.142,.99)
 const x=w*.402,z=-3.4,r=2.22
 for(const [dy,k,t] of [[.41,1.21,.82],[1.15,1.08,.69],[5.69,1.17,.46],[6.11,1.04,.42]])
   A.cylinder(x,h+dy,z,r*k,r*k,t,stone,'stone',8,Math.PI/8)
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4+Math.PI/8,dx=x+Math.cos(a)*r,dz=z+Math.sin(a)*r
   A.cylinder(dx,h+3.47,dz,.185,.25,4.15,trim);A.ball(dx,h+5.22,dz,.32,.26,.32,trim)
 }
 A.ball(x,h+6.27,z,r,1.61,r,S.def.palette.roof);A.cylinder(x,h+8.23,z,.045,.26,1.18,trim)
 },{side:{bays:11,floors:5,arched:true},heightAbove:8.82})
record('5','w178408821','日清大楼','Nisshin Building',1925,'日式近代建筑与古典基座',25,
 '双端拱门、方壁柱与双山花阁层',
 palette(0xc2beb3,0xe0dbce,0x969490,0x646360),S=>{
 const {A,w,h,trim,bands,masonry,row,col,pediment,win}=S
 masonry(.012,.34,11,S.base,false);bands([.035,.348,.771,.808,.977])
 for(const u of [-.327,.327]){
   win(u,.025,.148,.181,'flat',{glass:S.def.palette.door})
   A.b(u*w,h*.215,.65,w*.241,.27,1.5,trim)
   win(u,.241,.174,.092,'round',{dbl:true,key:true})
   win(u,.849,.18,.09,'segment',{dbl:true})
   pediment(u,.98,.321,.076);S.rail(u,.82,.24,.72)
   A.cylinder(u*w,h+3,-1.1,.035,.05,4.8,S.metal,'metal')
 }
 for(const y of [.087,.235,.38,.516,.651,.865])
   row([-.082,.082],y,.101,y===.865?.067:.092,y===.087?'segment':'flat',{balcony:y===.235})
 for(const y of [.38,.516,.651])for(const u of [-.327,.327])row([u-.047,u+.047],y,.063,.094)
 for(const u of [-.427,-.214,.214,.427])col(u,.356,.402,.026,{square:true,ornate:true,z:.57})
 },{side:{bays:6,floors:6,arched:true},heightAbove:5.4})
record('6','w178408827','中国通商银行大楼','Imperial Bank of China',1897,'哥特复兴',16.3,
 '浅灰石面、三拱门廊与五座尖山墙',
 palette(0xbdb9b2,0xe0dbd0,0x89847f,0x514d48,0x333638),S=>{
 const {A,w,h,trim,stone,bands,row,pilasters}=S
 bands([.034,.313,.594,.903,.988])
 const bays=[-.35,-.188,0,.188,.35]
 hip(A,0,h,-5,w*.845,10,3.25,S.def.palette.roof,.95,.04)
 pilasters([-.431,-.269,-.111,.111,.269,.431],.018,.974,.009,{z:.37})
 for(const u of bays){
   const main=u===0,ww=main?.216:.148,hh=main?5.51:3.68,x=u*w
   for(const y of [.061,.379,.668]){
     const n=main?(y===.668?4:3):2
     row(seq(n,main?.143:.053).map(v=>v+u),y,main&&n===4?.034:.039,.168,y===.061?'round':y===.379?'segment':'flat',{frame:trim})
   }
   const p=new THREE.Shape();p.moveTo(-ww*w/2,0);p.lineTo(ww*w/2,0);p.lineTo(0,hh);p.closePath()
   A.shape(x,h,.04,p,stone,'stone',.23)
   for(const s of [-1,1]){
     A.line([x+s*ww*w*.5,h,.38],[x,h+hh,.38],.13,trim)
     A.cylinder(x+s*ww*w*.5,h+.47,.29,.055,.2,1.43,trim)
   }
   A.cylinder(x,h+hh+.21,.3,.045,.18,1.05,trim)
   const span=main?.046:.025
   for(const v of main?[-1,0,1]:[-1,1])S.win(u+v*span,1.018,.031,main&&v===0?.145:.091,'goth',{z:.47})
 }
 for(const u of [-.074,0,.074])S.archDoor(u,.057,.006,.246,{z:.57})
 },{side:{bays:5,floors:3,arched:true,kind:'goth'},heightAbove:6.25})
record('7','w178408810','大北电报公司大楼','Great Northern Telegraph',1907,'法式复兴',22.5,
 '两侧弧冠、分组窗楣、铁栏与中央雨篷',
 palette(0xbab3a7,0xdcd4c4,0x989085,0x565a58),S=>{
 const {A,w,h,trim,stone,metal,bands,masonry,row,pediment,col,win}=S
 masonry(.01,.268,10,stone,false);bands([.046,.276,.484,.723,.968])
 const inner=seq(5,.4)
 row(inner,.035,.075,.166,'flat',{dbl:true})
 for(const y of [.313,.548,.783])row(inner,y,.053,.122,'flat',{pediment:y===.313?'triangle':null})
 for(const u of [-.358,.358]){
   win(u,.048,.139,.144,'segment',{dbl:true,key:true})
   for(const y of [.316,.546,.785])row([u-.059,u,u+.059],y,.036,.123,'flat')
   for(const v of [-.108,.108]){
     col(u+v,.281,.427,.013,{ornate:true,z:.59})
     col(u+v,.734,.222,.012,{ornate:true,z:.48})
   }
   A.ball(u*w,h-.48,-3.49,3.51,2.97,3.6,S.def.palette.roof)
   pediment(u,.969,.252,.123,'curve',.47,stone)
   pediment(u,.965,.212,.088,'curve',.75,trim)
   A.ball(u*w,h*1.003,1.03,.61,.67,.24,stone)
   A.cylinder(u*w,h+2.96,-3.49,.05,.18,1.19,metal,'metal')
 }
 for(const u of seq(6,.5))col(u,.481,.228,.008,{z:.35})
 for(const u of [-.244,-.081,.081,.244])col(u,.012,.214,.01,{z:1.37})
 A.b(0,h*.23,.88,w*.515,.33,1.9,trim);pediment(0,.241,.172,.067,'curve',1.57)
 for(const y of [.287,.739]){
   A.b(0,h*y,.57,w*.492,.16,1.04,stone)
   for(const t of seq(38,.48))A.b(t*w,h*y+.49,1.04,.043,.97,.044,metal,'metal')
   A.b(0,h*y+.97,1.04,w*.489,.083,.086,metal,'metal')
 }
 },{side:{bays:5,floors:4,arched:true},heightAbove:3.56})
record('9','w178408820','轮船招商局大楼','China Merchants Steam Navigation',1901,'砖石廊式新文艺复兴',13,
 '浅色石砌首层、红砖双层柱廊、双端三角山花',
 palette(0xa46049,0xe3d4ba,0xb2a393,0x684b40),S=>{
 const {A,w,h,trim,stone,bands,masonry,row,archDoor,rail,col,pediment}=S
 A.b(0,h*.165,.033,w,h*.33,.073,0xc8bbab)
 masonry(.018,.322,9,S.base,false);bands([.032,.328,.631,.949,.992])
 row([-.38,-.191,.191,.38],.051,.113,.205,'round',{key:true,dbl:true})
 archDoor(0,.103,.025,.212,{z:.58});S.plaque(0,.271,.194,.048)
 for(const t of [-.087,.087])col(t,.007,.245,.012,{square:true,z:.49})
 for(const y of [.389,.703]){
   row(seq(5,.741),y,.086,.179,y===.389?'round':'flat',{frame:S.base})
   for(const u of seq(6,.925))for(const v of [-.015,.015])col(u+v,y-.058,.283,.009,{z:1.29,ornate:true})
   rail(0,y-.047,.962,1.77)
   A.b(0,(y+.223)*h,.929,w*.989,.245,1.86,trim)
 }
 for(const u of [-.37,.37]){
   pediment(u,.998,.265,.143,'triangle',1.15)
   pediment(u,1.005,.187,.095,'triangle',1.43,S.base)
   A.ball(u*w,h+ .49,1.74,.33,.33,.1,trim)
 }
 hip(A,0,h,-5.72,w*.968,11.16,1.71,S.def.palette.roof,.63,.13)
 },{side:{bays:5,floors:3,arched:true},heightAbove:1.86})

// Relief reconstructed from the riverfront and elevated looking-north views.
// Undercuts painted in a cooler stone keep their relief at city-scale shadow resolution.
function cornice(A,x,y,z,width,trim,base,pitch=.79){
 const count=Math.max(2,Math.floor(width/pitch))
 A.b(x,y-.24,z,width,.39,.29,mix(base,0x393332,.51))
 for(const u of seq(count,width-pitch*.68)) A.b(x+u,y-.22,z+.219,pitch*.46,.41,.50,trim)
 molding(A,x,y+.09,z,width+.23,.39,.66,trim)
}
function roofStandard(A,x,y,z){
 A.cylinder(x,y+.24,z,.19,.22,.48,0x978a72)
 A.cylinder(x,y+2,z,.025,.043,4,0x817254,'metal')
 const cloth=new THREE.Shape()
 cloth.moveTo(0,0);cloth.bezierCurveTo(-.47,.22,-.68,-.19,-1.39,.04)
 cloth.lineTo(-1.31,-.75);cloth.bezierCurveTo(-.85,-.91,-.48,-.54,0,-.77)
 cloth.closePath();A.shape(x,y+3.79,z,cloth,0xa62622,'wood',.025)
}
const bundCentralRef='https://whlyj.sh.gov.cn/gqfc/20250221/db645ed1893344389e44078b95440bdd.html'
record('12','r2380996','汇丰银行大楼','HSBC Building',1923,'纪念性新古典主义',29.0,
 '双翼七轴、三券入口、六柱与双层多边形鼓座、浅穹和塔灯',
 palette(0xbcb3a4,0xd3cabc,0x968a78,0xa59e93,0x303638),S=>{
 const {A,w,h,trim,base,stone,glass,bands,masonry,row,archDoor,col,stairs,pilasters}=S
 masonry(0,.275,13,mix(base,stone,.59),false);masonry(.275,1,22,stone,false)
 cornice(A,0,.798*h,.37,w,trim,base,.88)
 // Four stepped attic pavilions interrupt the fine paired balustrades.
 for(const sign of [-1,1]){
   for(const u of [.163,.449]){
     const x=u*w*sign
     A.b(x,.89*h,-1.51,5.53,5.06,3.65,stone,'ashlar')
     for(const dx of [-1.32,0,1.32]) {
       A.b(x+dx,.88*h,.35,1.12,2.39,.13,glass,'glass')
       A.b(x+dx,.895*h,.44,1.14,.077,.064,base)
     }
     for(const dx of [-2.25,2.25])A.b(x+dx,.88*h,.51,.47,3.82,.64,trim)
     cornice(A,x,h*.947,.62,5.49,trim,base,.59)
     roofStandard(A,x,h,-.3)
   }
   for(const u of [.194,.411]){
     for(const dx of [-.47,.47])A.b(u*w*sign+dx,h*.893,.249,.17,h*.17,.27,trim)
     A.b(u*w*sign,h*.973,.33,1.19,.28,.48,trim)
   }
   for(const u of seq(33,15.6))A.b(sign*w*.302+u,h*.82,.62,.135,.77,.15,trim)
   A.b(sign*w*.302,h*.832,.61,16.18,.14,.25,trim)
 }
 bands([.032,.262,.299,.764,.797,.956,.999])
 const wings=[.163,.226,.265,.304,.343,.382,.449].flatMap(x=>[-x,x])
 const port=[-.071,0,.071]
 row(wings.filter(x=>Math.abs(x)<.4),.045,.018,.116)
 row(wings,.19,.017,.046)
 for(const u of [...port,-.449,.449])archDoor(u,Math.abs(u)<.1?.040:.03,.03,.201,{dbl:true,z:.34})
 row(wings,.344,.017,.111)
 row(wings,.514,.017,.082);row(wings,.646,.017,.082)
 for(const u of wings){
   A.b(u*w,h*.476,.32,2.21,.19,.64,trim)
   for(const s of [-1,1]) A.b(u*w+s*.79,h*.461,.285,.22,.34,.41,base)
 }
 row(wings.filter(x=>Math.abs(x)>.2&&Math.abs(x)<.4),.84,.016,.063)
 pilasters([-.477,-.411,-.193,-.129,.129,.193,.411,.477],.3,.45,.008,{z:.17})
 for(const u of [-.10,-.046,-.025,.025,.046,.10])col(u,.296,.461,.0093,{ornate:true,z:1.31,fluted:true})
 for(const u of wings) {
   const x=u*w
   for(const y of [.514,.646]){
     molding(A,x,h*(y+.086),.33,1.94,.22,.29,trim)
     A.b(x,h*(y-.008),.35,1.85,.136,.44,base)
   }
   A.b(x,h*.465,.39,2.14,.185,.52,base)
   molding(A,x,h*.481,.46,2.4,.22,.35,trim)
 }
 cornice(A,0,h*.798,2.34,w*.228,trim,base,.77)
 for(const u of port){
   const x=u*w
   for(const side of [-1,1])A.b(x+side*1.38,h*.516,.31,.38,12.63,.52,base)
   for(const y of [.443,.59,.731])molding(A,x,h*y,.36,2.34,.33,.39,trim)
 }
 // Permanent shade inside the deep loggia in the absence of local shadow maps.
 for(const u of port) {
   const x=u*w, edge=u===0?2.89:2.95
   for(const sign of [-1,1]) A.b(x+sign*(edge+.77)/2,15.1,.211,edge-.77,12.85,.018,0x84786a,'ashlar')
   for(const [low,top] of [[.297,.337],[.429,.482],[.574,.626],[.718,.737]])
     A.b(x,h*(low+top)/2,.211,1.54,h*(top-low),.018,0x84786a,'ashlar')
 }
 for(const y of [.337,.482,.626]) row(port,y,.018,.092)
 for(const [y,dy,d] of [[.265,.049,2.43],[.293,.014,2.64],[.766,.048,2.52],[.801,.016,2.69]])A.b(0,h*y,d*.49,w*.228,h*dy,d,trim)
 A.b(0,h*.265,2.46,10.92,.94,.11,0x263537,'metal')
 for(const y of [-.435,.435])A.b(0,h*.265+y,2.54,10.91,.049,.06,0xbb965b,'metal')
 for(const u of port) {
   for(const sign of [-1,1])A.b(u*w+sign*1.935,2.74,.38,.36,4.02,.35,trim,'ashlar')
   for(let j=0;j<13;j++){
     const a=Math.PI*(j+.5)/13
     const g=new THREE.BoxGeometry(.475,.42,.268)
     g.rotateZ(a-Math.PI*.5)
     A.add(g,u*w+1.92*Math.cos(a),4.84+1.92*Math.sin(a),.435,j%2?stone:trim)
     g.dispose()
   }
 }
 stairs(0,0,.197,6)
 for(const i of [-1,1]){
   A.b(i*w*.107,.43,3.45,1.95,.86,1.35,base)
   A.ball(i*w*.107,1.14,3.58,.53,.52,.64,0x655444,'metal')
   A.ball(i*w*.107,1.55,3.94,.29,.31,.33,0x655444,'metal')
 }
 // Drum visible width: ~18% in street perspective, ~21% from across river.
 const R=w*.102, dz=-10, y0=h-3.24, ap=R*Math.cos(Math.PI/8)
 const ring=(y,r,d,c)=>A.cylinder(0,y0+y,dz,r,r,d,c,'stone',8,Math.PI/8)
 ring(5.98,R,12,stone)
 for(const [y,dr,t] of [[.19,.44,.38],[1.34,.16,.2],[6.03,.23,.41],[6.34,.39,.21],[10.99,.15,.23],[11.71,.39,.42],[12.13,.55,.23]])ring(y,R+dr,t,trim)
 for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   const block=(x,y,z,b,t,d,c,k='stone')=>A.add(cube,Math.cos(a)*x+Math.sin(a)*(ap+z),y0+y,dz+Math.cos(a)*(ap+z)-Math.sin(a)*x,c,k,b,t,d,a)
   for(const x of [-1.54,0,1.54]){
     block(x,3.61,.056,1.23,3.86,.151,glass,'glass')
     block(x,3.61,.15,.054,3.86,.061,base,'metal')
     block(x,4.43,.15,1.23,.07,.064,base,'metal')
   }
   for(const x of [-2.36,-.77,.77,2.36]){
     block(x,3.61,.24,.34,4.28,.53,trim)
     block(x,5.68,.34,.55,.24,.72,trim)
   }
   for(const x of [-2.78,2.78]){
     block(x,8.77,.25,.96,4.47,.55,trim)
     block(x,10.76,.28,1.18,.42,.84,trim)
     block(x,12.42,.15,.83,.94,.83,trim)
   }
   block(0,10.53,.28,3.34,.38,.71,base)
   for(const q of [-1,1])block(q*1.22,8.92,.27,.34,3.26,.61,trim)
   block(0,8.92,.1,1.82,2.46,.26,glass,'glass')
   block(0,8.92,.26,.08,2.46,.08,trim)
   block(0,9.26,.26,1.82,.09,.08,trim)
   block(0,7.53,.49,4.86,.26,1.12,trim)
   block(0,8.44,1,4.98,.15,.26,trim)
   for(let j=-6;j<=6;j++)block(j*.37,8,.99,.11,.8,.14,trim)
 }
 const r=w*.081, rise=5.55
 const shell=new THREE.SphereGeometry(1,48,16,0,2*Math.PI,0,Math.PI/2)
 A.add(shell,0,y0+12.16,dz,S.def.palette.roof,'stone',r,rise,r);shell.dispose()
 for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   const p=t=>[Math.sin(a)*Math.cos(t)*r,y0+12.17+rise*Math.sin(t),dz+Math.cos(a)*Math.cos(t)*r]
   for(let k=0;k<9;k++)A.line(p(k*.14),p((k+1)*.14),.045,trim)
 }
 for(const [y,rt,rb,hh,c] of [[17.51,2.49,2.73,.4,trim],[18,2.28,2.28,.77,glass],[18.46,2.76,2.82,.22,base],[18.97,.74,2.74,.85,base],[20,.63,.78,1.47,trim],[21.995,.065,.094,2.67,base]])A.cylinder(0,y0+y,dz,rt,rb,hh,c,c===glass?'glass':'stone',32)
 for(let j=0;j<12;j++)A.cylinder(2.31*Math.sin(j*Math.PI/6),y0+18,dz+2.31*Math.cos(j*Math.PI/6),.12,.14,.82,trim)
 },{side:{bays:11,floors:5},heightAbove:20.09,sources:[scholarly,bundCentralRef,'https://www.pipcn.net/research/201012/14594.htm']})

function clockFace(A,center,turn,diam,c){
 const x=center[0],y=center[1],z=center[2],f=new THREE.Group()
 f.position.set(x,y,z);f.rotation.y=turn;A.group.add(f)
 const B=new Workshop(f),r=diam/2
 const disk=(rad,centerZ,cc)=>{
   const g=new THREE.CylinderGeometry(rad,rad,.075,42);g.rotateX(Math.PI/2)
   B.add(g,0,0,centerZ,cc);g.dispose()
 }
 disk(r+.31,.08,c);disk(r+.07,.14,0x272e2b);disk(r,.197,0xf4e4b5)
 for(let i=0;i<60;i++){
  const a=i/60*Math.PI*2,l=i%5===0?.31:.115,d=i%5===0?.060:.028
  B.line([Math.sin(a)*(r-.10),Math.cos(a)*(r-.10),.256],[Math.sin(a)*(r-.10-l),Math.cos(a)*(r-.10-l),.256],d,0x39342b,'metal')
  if(i%5===0){
   const numeral=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'][i/5]
   const stroke=(x0,y0,x1,y1)=>{
     const point=(x,y)=>[x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a),.265]
     B.line(point(x0,r-.49+y0),point(x1,r-.49+y1),.043,0x312c25,'metal')
   }
   Array.from(numeral).forEach((ch,j)=>{
     const t=(j-(numeral.length-1)/2)*.27
     if(ch==='I')stroke(t,0,t,-.56)
     else for(const sign of [-1,1])stroke(t+sign*.117,0,t-(ch==='X'?sign*.117:0),-.56)
   })
   const m=a-.055,n=a+.055
   B.line([Math.sin(m)*(r-.48),Math.cos(m)*(r-.48),.26],[Math.sin(n)*(r-.48),Math.cos(n)*(r-.48),.26],.037,0x2b2822,'metal')
  }
 }
 for(const [a,l,th] of [[.653,r*.58,.094],[5.22,r*.79,.067]])B.line([-.12,-.16,.31],[Math.sin(a)*l,Math.cos(a)*l,.31],th,0x343028,'metal')
 B.ball(0,0,.29,.16,.16,.08,0x594b35,'metal');B.finish()
}
record('13','w178407318','江海关大楼','Shanghai Customs House',1927,'古典基座与方形钟塔',39.5,
 '石砌主楼四柱门廊、分层方钟塔、四面浅色表盘、上部柱廊与旗杆',
 palette(0xa9a69a,0xcec7b3,0x7f7d74,0x6c6c63),S=>{
 const {A,w,h,trim,base,stone,glass,bands,masonry,row,archDoor,col,plaque,stairs,pilasters}=S
 masonry(0,.235,12);bands([.04,.227,.341,.811,.86,.889])
 const axes=[-.202,-.101,0,.101,.202]
 row(axes,.259,.044,.068)
 for(const u of axes){
   // Continuous bronze spandrels behind four vertically aligned steel sashes.
   A.b(u*w,h*.579,.211,w*.059,h*.444,.024,0x494441,'metal')
   for(const sign of [-1,1]) {
     A.b(u*w+sign*w*.033,h*.579,.32,.208,h*.448,.39,trim)
     A.b(u*w+sign*w*.025,h*.579,.266,.073,h*.444,.093,base)
   }
   for(let j=0;j<4;j++) S.win(u,.362+j*.111,.043,.079,'flat',{frame:base,z:.35,dbl:true})
 }
 cornice(A,0,h*.884,.42,w,trim,base,1.16)
 masonry(.235,1,48,stone,false)
 for(let j=-22;j<=22;j++){
   A.b(j*.78,h*.84,.4,.28,1.25,.58,trim)
   A.b(j*.78,h*.856,.45,.49,.165,.62,trim)
 }
 for(const u of [-.405,.405]){
   const x=u*w
   cornice(A,x,h*1.028,.58,w*.191,trim,base,.71)
   for(const s of [-1,1])A.b(x+s*2.489,h*.963,.42,.53,4.76,.51,trim,'ashlar')
 }
 for(const u of [-.27,-.159,.159,.27])A.b(u*w,h*.944,.27,.51,4.48,.47,trim)
 for(const u of [-.405,.405]){
   A.b(u*w,h*.974,-3.43,w*.189,h*.185,7.45,stone)
   A.b(u*w,h*1.046,-3.43,w*.201,.38,7.83,trim)
   S.win(u,.925,.044,.084,'round',{z:.55,key:true})
   S.pediment(u,1.01,.084,.023,'curve',.69)
 }
 row([-.214,-.107,0,.107,.214],.909,.052,.06)
 A.b(0,h*.115,.046,w*.49,h*.204,.11,0x292926,'glass')
 for(const u of [-.207,-.069,.069,.207])col(u,.02,.183,.019,{z:.97,fluted:true})
 A.b(0,h*.213,.93,w*.548,.87,2.27,trim)
 stairs(0,0,.53,5)
 const z=-9.0,W=9.15,D=9.15
 A.b(0,(56+h)/2,z,W,56-h,D,stone,'ashlar')
 cornice(A,0,46.49,z+D*.5,W*1.61,trim,base,1.17)
 cornice(A,0,56.4,z+D*.5,W*1.12,trim,base,1.38)
 for(const sign of [-1,1]){
   A.b(sign*3.88,52.12,z+D*.5,.83,6.55,.67,trim,'ashlar')
   for(const level of [44.87,45.42,47.32]) A.b(sign*5.92,level,z,3.19,.26,D+.57,base)
 }
 for(const y of [h+.6,46.6,48.45,55.77,56.48]) A.b(0,y,z,W+.96,.49,D+.96,trim)
 for(const sign of [-1,1]){
   A.b(sign*5.85,(h+47)/2,z,3.1,47-h,D,stone)
   A.b(sign*5.85,46.7,z,3.52,.56,D+.33,trim)
   for(const u of [-2.35,0,2.35]){
     A.b(u,52.17,z+sign*4.583,1.24,6.25,.08,glass,'glass')
     A.b(sign*4.583,52.17,z+u,.08,6.25,1.24,glass,'glass')
     for(let k=-2;k<3;k++){
       A.b(u,52.17+k,z+sign*4.652,1.24,.083,.09,base,'metal')
       A.b(sign*4.652,52.17+k,z+u,.09,.083,1.24,base,'metal')
     }
   }
 }

 A.b(0,61.6,z,W*1.04,10.65,D*1.04,stone)
 A.b(0,57.05,z,W*1.16,.45,D*1.16,trim)
 A.b(0,67.15,z,W*1.17,.56,D*1.17,trim)
 A.b(0,67.71,z,W*1.09,.55,D*1.09,base)
 let r=6.05
 for(const [i,pos] of [[0,[0,61.72,z+D*.525]],[1,[W*.525,61.72,z]],[2,[0,61.72,z-D*.525]],[3,[-W*.525,61.72,z]]])clockFace(A,pos,i*Math.PI*.5,r,trim)
 // Recessed dark bell chamber, not a second solid stone cube.
 A.b(0,69.49,z,W*.65,3.48,D*.65,0x373531,'metal')
 A.b(0,68.29,z,W*.79,.6,D*.79,trim)
 for(const u of [-.32,-.199,.199,.32]){
  A.b(u*W,69.74,z+D*.372,.63,2.68,.60,trim)
  A.b(u*W,69.74,z-D*.372,.63,2.68,.60,trim)
  A.b(-W*.371,69.74,z+u*D,.60,2.68,.63,trim)
  A.b(W*.371,69.74,z+u*D,.60,2.68,.63,trim)
 }
 A.b(0,71.12,z,7.43,.42,7.43,trim)
 A.cylinder(0,72.66,z,2.64,2.75,2.79,0x4d5247,'copper',8,Math.PI/8)
 for(let i=0;i<8;i++) A.cylinder(2.71*Math.sin(i*Math.PI/4+.393),72.66,z+2.71*Math.cos(i*Math.PI/4+.393),.195,.25,2.79,base)
 A.cylinder(0,74.46,z,1.75,2.955,1.16,base,'copper',8,Math.PI/8)
 A.cylinder(0,75.04,z,1.87,1.94,.28,trim,'stone',8,Math.PI/8)
 A.cylinder(0,76.6,z,.053,.071,2.9,0x4c4d43,'metal')
 A.b(.98,77.35,z,1.97,1.13,.05,0xb04434)
 },{side:{bays:5,floors:6},extra:['w178407323','w178407326','w178407328','w178407330','w178407333'],heightAbove:38.55,sources:[scholarly,customsSource]})
record('14','w178405872','交通银行大楼','Bank of Communications',1948,'近代装饰艺术',26,
 '八列竖窗、青黑石框铜格入口、装饰艺术阶冠',
 palette(0xc0bebb,0xd9d6cf,0x79786d,0x68675d),S=>{
 const {A,w,h,trim,base,row,win}=S
 const pos=[-.407,-.301,-.216,-.052,.052,.216,.301,.407]
 A.b(0,h*.055,.082,w,.11*h,.19,0x32343a,'metal')
 for(const u of pos){
   if(Math.abs(u)>.1)win(u,.159,.056,.135,'flat',{dbl:true})
   for(const y of [.393,.53,.666,.801])win(u,y,Math.abs(u)>.38?.032:.057,.075,'flat',{dbl:true})
 }
 for(const u of [-.442,-.364,-.259,-.143,-.097,0,.097,.143,.259,.364,.442]){
   const top=Math.abs(u)<.15?1.158:Math.abs(u)>.409?1.062:1
   A.b(w*u,h*(top+.104)/2,.25,.42,h*(top-.104),.55,trim)
   A.b(w*u,h*(top+.104)/2,.548,.144,h*(top-.104),.083,base)
 }
 A.b(0,h*1.073,-3.4,w*.315,h*.158,6.85,S.stone)
 A.b(0,h*1.195,-3,w*.22,h*.119,6.12,trim)
 A.b(0,h*1.278,-2.4,w*.122,h*.072,4.94,trim)
 for(const y of [1.012,1.132])row([-.052,.052],y,.023,.094,'flat',{z:.18})
 A.cylinder(0,h*1.355,-1,.042,.052,3,base,'metal')
 A.b(0,h*.18,.534,w*.325,h*.36,.49,0x273139,'metal')
 A.b(0,h*.146,.815,w*.218,h*.289,.123,0x151e21,'glass')
 for(let i=-3;i<=3;i++)A.b(i*.645,h*.201,.941,.115,h*.161,.14,0xb1a16e,'metal')
 A.b(0,h*.108,.925,w*.23,.25,.24,base)
 for(let j=-2;j<=2;j++)A.b(j*.95,h*.325,.877,.47,.52,.14,0xb5934e,'metal')
 },{side:{bays:6,floors:6},heightAbove:12.34,sources:[scholarly,'https://commons.wikimedia.org/wiki/File:China_Bank_of_Communications_Building_Shanghai.jpg']})

record('15甲','w178405874','外滩国际大楼 · 原外滩公共服务中心','Bund International Building',null,'当代补建 / 石框玻璃',24,
 '九开间浅色石格、三跨通高入口、退台顶层',
 palette(0xc8c0b2,0xdfd9cd,0xa79987,0x777873,0x36474b),S=>{
 const {A,w,h,stone,trim,base,glass,bands}=S
 bands([.028,.273,.455,.635,.824,.967])
 for(let i=-4;i<=4;i++){
   const x=i*w*.106
   A.b(x,h*.901,.018,w*.061,h*.062,.102,0x383632,'glass')
   for(let j=0;j<=3;j++){
     if(Math.abs(i)<2&&j<3)continue
     const bot=[.037,.293,.478,.65][j],t=j===0?.211:.146
     A.b(x,h*(bot+t/2),.032,w*.056,h*t,.118,glass,'glass')
     A.b(x,h*(bot+t/2),.12,.072,h*t,.079,base,'metal')
     A.b(x,h*(bot+t*.791),.119,w*.056,.096,.083,base,'metal')
   }
 }
 for(let i=-4;i<=5;i++){
   const x=(i-.5)*w*.106,lo=Math.abs(i-.5)<1.5?.635:.009
   A.b(x,h*(lo+.825)/2,.213,w*.045,h*(.825-lo),.459,trim)
 }
 A.b(0,h*.213,.35,w*.245,h*.38,.15,glass,'glass')
 for(const k of [-1,1])A.b(k*w*.144,h*.225,.568,w*.04,h*.44,1.18,stone)
 A.b(0,h*.431,.556,w*.329,h*.043,1.19,stone)
 A.b(0,h*.366,.453,w*.235,h*.073,.103,0x5b5244,'metal')
 for(let j=-2;j<=2;j++)A.b(j*.89,h*.366,.521,.482,.512,.067,trim)
 A.b(0,h+1.5,-8,w*.69,3,8,stone)
 },{side:{bays:6,floors:5},heightAbove:3,sources:[scholarly,'https://www.thepaper.cn/newsDetail_forward_19192093']})
record('15','w178405875','华俄道胜银行大楼','Russo–Chinese Bank',1903,'法国古典主义',19.65,
 '三联券与两翼三角窗楣、双巨柱、金属坡屋顶和方形采光亭',
 palette(0xd4cabb,0xe3d5bd,0xa5927a,0x6e7678),S=>{
 const {A,w,h,bands,masonry,row,archDoor,col,pediment,stairs,trim,base,stone}=S
 masonry(0,.211,8);bands([.039,.204,.777,.873,.917])
 row([-.37,-.196,.196,.37],.048,.072,.133)
 archDoor(0,.127,.034,.174);stairs(0,0,.165,5)
 row([-.365,-.166,0,.166,.365],.263,.07,.192,'round',{key:true,dbl:true})
 row([-.365,.365],.582,.064,.132)
 row([-.166,0,.166],.539,.112,.193,'segment',{dbl:true})
 for(const u of [-.365,.365])pediment(u,.46,.097,.046,'triangle',.55)
 for(const a of [-.084,.084])col(a,.202,.551,.016,{ornate:true,z:1.03})
 S.pilasters([-.47,-.25,.25,.47],.2,.559,.016,{z:.44})
 for(const u of [-.166,0,.166])S.rail(u,.484,.115,.44,.07)
 for(const u of [-.059,.059])col(u,.024,.173,.008,{z:.99})
 pediment(0,.202,.167,.058,'triangle',1.21)
 for(const x of [-.36,.36,0]){
   A.b(w*x,h*.97,.12,3.67,1.56,.71,stone)
   pediment(x,1.011,.111,.039,'triangle',.47)
 }
 const d=Math.min(S.depth*.77,21),z=-d*.55
 hip(A,0,h-.37,z,w*.98,d,3.35,S.def.palette.roof,.34,.44)
 A.b(0,h+4.33,z,w*.343,3.2,d*.45,trim)
 for(let i=-2;i<=2;i++){
   A.b(i*w*.065,h+4.29,z+d*.226,w*.051,1.53,.093,S.glass,'glass')
   A.b(i*w*.065,h+4.29,z+d*.229,.071,1.53,.099,base)
 }
 hip(A,0,h+5.94,z,w*.375,d*.49,2.17,S.def.palette.roof,.036,.04)
 A.cylinder(0,h+8.55,z,.09,.28,1.18,base)
 },{side:{bays:5,floors:3,arched:true},heightAbove:9.14,sources:[scholarly,bundCentralRef]})
record('16','w1196704496','台湾银行大楼','Bank of Taiwan',1924,'古典柱式与近代日式',25.7,
 '四根通高圆柱与三开间矩形窗、深檐和折线山墙',
 palette(0xc8c1ae,0xe3d8c3,0xa69379,0x7a6d5e),S=>{
 const {A,w,h,trim,base,bands,row,win,col,stairs}=S
 bands([.055,.084,.358,.366,.56,.604,.696,.749,.925])
 row([-.302,.302],.132,.113,.099,'flat',{dbl:true})
 win(0,.086,.148,.141,'flat',{dbl:true,z:.35});stairs(0,0,.213,7)
 for(const [y,t] of [[.432,.092],[.614,.074],[.801,.073]]){
   row([-.302,.302],y,.101,t,'flat',{dbl:true})
   win(0,y,.14,t,'flat',{dbl:true})
 }
 for(const u of [-.441,-.151,.151,.441]){
    col(u,.079,.473,.033,{ornate:true,z:1.15})
    for(let j=-3;j<=3;j++)A.line([u*w+j*.143,h*.51,1.62],[u*w+j*.18,h*.537,1.71],.065,trim)
 }
 for(const [y,t,d] of [[.573,.044,2.31],[.598,.009,2.52],[.724,.032,2.68],[.742,.009,2.94]])A.b(0,y*h,d*.48,w*1.009,t*h,d,trim)
 for(let j=-24;j<=24;j++) A.b(j*.36,h*.702,2.1,.162,.24,.41,base)
 S.pediment(0,.996,1,.04,'triangle',.021)
 A.cylinder(0,h+4.56,-.75,.039,.067,9.13,base,'metal')
 A.b(-1.02,h+8.13,-.75,2,1.27,.035,0xb54436)
 },{side:{bays:7,floors:4},heightAbove:9.13,sources:[scholarly,bundCentralRef,'https://commons.wikimedia.org/wiki/File:China_Merchant_Bank_et_AIA.jpg']})

// Bund streetscape: dimensions below are photo-derived proportions rather than survey data.
function upperIron(S,x,y,width,z=.76) {
 const {A,w,h,metal,trim}=S
 A.b(x*w,y*h,.40,width*w,.17,.90,trim)
 for(const u of seq(Math.ceil(width*w/.21),width))A.b((u+x)*w,y*h+.54,z,.038,.96,.042,metal,'metal')
 for(const l of [.18,.79,1.02])A.b(x*w,y*h+l,z,width*w,.044,.062,metal,'metal')
}
record('17','w1196704497','字林西报大楼','North China Daily News / AIA',1924,'高层古典与巴洛克',34.5,
 '中央双窗、端部竖框、挑檐上深色敞廊与两端小塔',
 palette(0xb9afa0,0xd7cdb9,0x8b8173,0x61594d),S=>{
 const {A,w,h,bands,masonry,row,archDoor,pilasters,trim,stone,base}=S
 masonry(0,.208,11);bands([.032,.189,.215,.791,.827,.984])
 archDoor(0,.194,.017,.138); row([-.37,-.19,.19,.37],.041,.102,.104,'flat',{dbl:true})
 for(let j=0;j<5;j++){
   const y=.245+j*.114
   row([-.384,-.207,.207,.384],y,.085,.073,'flat',{frame:stone})
   row([-.048,.048],y,.071,.073,'flat',{frame:trim})
   A.b(0,h*(y-.008),.22,w*.192,.12,.43,trim)
 }
 pilasters([-.471,-.297,.297,.471],.218,.56,.018,{z:.28,color:trim})
 for(const u of seq(14,.963)){
   A.b(u*w,.789*h,.38,.27,.78,.56,trim)
   A.b(u*w,.802*h,.46,.36,.19,.75,trim)
 }
 A.b(0,h*.824,.39,w*1.045,.32,1.08,trim)
 row([-.394,-.214,-.13,.13,.214,.394],.855,.064,.107,'round',{frame:base})
 for(const u of [-.376,.376]){
   A.b(u*w,.899*h,.16,2.86,4.53,.36,base)
   S.win(u,.852,.088,.098,'round',{z:.53,key:true})
   kiosk(S,u*w,-1.51,h,2.30,2.48,2.82,'cap')
 }
 upperIron(S,0,.839,.57)
 },{side:{bays:8,floors:7},heightAbove:5})
// Both banks have just two free-standing giant columns. The outer jambs are rectangular.
function upperBank(S,japan){
 const {A,w,h,bands,masonry,row,win,col,trim,stone,base,metal,stairs}=S
 const outer=[-.382,.382], inner=[-.174,0,.174], bottom=japan?.202:.243, ent=japan?.796:.714
 masonry(0,bottom,japan?9:11,base,false);bands([.029,bottom,ent,ent+.043,.981])
 row(outer,.037,.082,bottom-.079,'flat',{dbl:true,key:true})
 if(japan)row(inner,.016,.124,bottom-.042,'flat',{dbl:true})
 else win(0,.017,.116,.197,'flat',{dbl:true,z:.31})
 stairs(0,0,japan?.48:.161,3)
 for(const x of inner){
   A.b(x*w,h*(bottom+ent)/2,.09,w*.129,h*(ent-bottom),.19,0x423f3c,'metal')
   const n=japan?4:2, pitch=(ent-bottom)/n
   for(let i=0;i<n;i++){
     const y=bottom+i*pitch
     for(const u of [-.037,0,.037])win(x+u,y+.014,.032,pitch*.70,'flat',{z:.24,frame:metal,mullion:0x716556})
     A.b(x*w,(y+pitch*.88)*h,.25,w*.119,pitch*h*.17,.09,0x504943,'metal')
     for(const dx of [-.033,0,.033])A.b((x+dx)*w,(y+pitch*.88)*h,.308,.37,.17,.032,0x72634c,'metal')
   }
 }
 for(const u of [-.087,.087]){
   col(u,bottom+.006,ent-bottom-.018,.022,{ornate:true,z:.96,fluted:japan})
   for(const sx of [-1,1]){
     const g=new THREE.TorusGeometry(.185,.059,6,16)
     A.add(g,w*u+sx*.539,h*ent-.48,1.56,trim);g.dispose()
   }
 }
 for(const x of [-.265,.265]){
   A.b(x*w,h*(bottom+ent)*.5,.29,w*.053,h*(ent-bottom),.63,stone)
   for(const y of [bottom+.013,ent-.011])A.b(x*w,h*y,.38,w*.064,.39,.81,trim)
 }
 for(const u of outer){
   win(u,bottom+.049,.077,japan?.125:.18,'flat',{dbl:true,key:true})
   upperIron(S,u,bottom+.044,.113)
   S.pediment(u,bottom+(japan?.187:.239),.116,.033)
   for(const dir of [-1,1])A.b((u+dir*.033)*w,h*(bottom+.026),.395,.25,.68,.58,trim)
 }
 if(japan){
   for(let i=0;i<3;i++)row(outer,.452+.117*i,.067,.078)
   row([-.381,.381],.853,.073,.072)
   row([-.158,0,.158],.847,.109,.081,'flat',{dbl:true})
   for(const x of seq(11,.977))A.b(w*x,h*.997,.15,.40,.72,.46,trim)
   S.pediment(0,.993,.245,.034,'curve')
 }else{
   row(outer,.536,.071,.11)
   row([-.37,-.177,-.117,-.029,.029,.117,.177,.37],.793,.043,.114)
   for(const x of [-.073,.073])A.b(x*w,h*.842,.31,.68,3.95,.44,trim)
   A.b(0,h+.97,-5.5,w*.508,1.94,9,stone)
   for(const x of seq(6,.43))A.b(x*w,h+.98,-.95,1.12,1.15,.16,S.glass,'glass')
   S.pediment(0,1.083,.528,.065,'triangle',-1.13)
   A.b(0,h*bottom,.65,w*.166,.36,1.41,trim)
 }
 for(const x of seq(34,.968))A.b(w*x,h*(ent+.026),.41,.25,.34,.64,trim)
}
record('18','w1196704498','麦加利银行大楼','Chartered Bank / Bund 18',1923,'意大利古典复兴',24.1,
 '横缝基座、双爱奥尼柱、铁艺侧阳台与后退山花',
 palette(0xb6ac9f,0xd3c8b7,0x8a8277,0x655d53,0x354046),S=>upperBank(S,false),{side:{bays:8,floors:5},heightAbove:3.6})
record('19','w177998982','汇中饭店 · 和平饭店南楼','Palace Hotel / Swatch Art Peace Hotel',1906,'红砖文艺复兴',28,
 '红砖与浅石券对比、南京路回转立面、分层角亭、铁艺长阳台',
 palette(0x92513f,0xddccb1,0xa28b77,0x654b41,0x383332,{brick:0x92513f}),S=>{
 const {A,h,w,stone,trim,bands,masonry,row,archDoor,pediment,pilasters}=S
 masonry(0,.255,11,S.base,false);bands([.041,.264,.431,.60,.768,.936,1])
 archDoor(0,.195,.019,.16);row([-.33,.33],.051,.13,.157,'round',{key:true})
 row([-.34,-.086,.086,.34],.292,.105,.115,'flat',{key:true})
 for(const y of [.46,.625,.791])row([-.328,-.09,.09,.328],y,.113,.105,y>.7?'round':'segment',{key:true})
 for(const y of [.426,.765])upperIron(S,0,y,.96)
 pediment(0,.934,.43,.08,'curve')
 pilasters([-.456,-.218,.218,.456],.269,.668,.015,{color:trim,z:.21})
 },{side:{bays:15,floors:6,arched:true,street:'north',special:'Palace'},heightAbove:2.88,sources:[scholarly,'https://www.swatchgroup.com/en/companies-brands/landmarks/swatch-art-peace-hotel']})
record('20','r2376366','和平饭店北楼 · 沙逊大厦','Fairmont Peace Hotel / Sassoon House',1929,'装饰艺术派',46.2,
 '三组各三竖窗、首层三大券、退台和分片铜绿锥顶',
 palette(0xb8a58a,0xd5c2a5,0x918470,0x347361,0x303739),S=>{
 const {A,w,h,stone,trim,base,glass,bands,masonry,row}=S
 masonry(.01,.167,10,base,false); bands([.025,.168,.944,.994])
 const axes=[-.291,0,.291]
 row(axes,.023,.192,.121,'round',{dbl:true,key:true})
 for(const x of axes){
   for(const t of [-.071,0,.071]){
     A.b(w*(x+t),h*.55,.071,.98,h*.742,.143,base)
     for(let i=0;i<8;i++)S.win(x+t,.192+i*.094,.048,.057,'flat',{z:.20,frame:stone})
   }
   for(const dx of [-.117,.117])A.b(w*(x+dx),h*.56,.18,.22,h*.769,.42,trim)
 }
 upperIron(S,0,.846,.247)
 const z=-11.6,T=w*.98,d=21.7
 for(const [y,H,W,D] of [[0,6.25,T,d],[6.25,5.68,T*.905,d*.9]]){
   A.b(0,h+y+H/2,z,W,H,D,stone)
   A.b(0,h+y+H,z,W+.68,.37,D+.68,trim)
   for(const dir of [-1,1])for(const u of seq(9,.802)){
     A.b(u*W,h+y+H*.51,z+dir*(D/2+.05),.98,H*.587,.167,glass,'glass')
     A.b(dir*(W/2+.05),h+y+H*.51,z+u*D,.167,H*.587,1.04,glass,'glass')
     A.b(u*W,h+y+H*.55,z+dir*(D/2+.142),.066,H*.54,.06,base,'metal')
   }
 }
 const y=h+12.14,r=T*.466,s=d*.462
 hip(A,0,y,z,r*2,s*2,17.58,S.def.palette.roof,.018,.018)
 for(const k of [-1,1])for(const u of seq(15,2)){
   A.line([k*r,y,z+u*s],[k*r*.018,y+17.58,z+u*s*.018],.045,0x548574,'metal')
   A.line([u*r,y,z+k*s],[u*r*.018,y+17.58,z+k*s*.018],.045,0x548574,'metal')
 }
 A.cylinder(0,76.45,z,.066,.27,1.10,0xa68c5c,'metal')
 },{side:{bays:16,floors:9,arched:true,street:'south',special:'Sassoon'},heightAbove:30.8,sources:[scholarly,peaceSource,'https://j.eastday.com/p/1599532987025258'],heightSource:'Shanghai municipal government: 77m total'})
record('23','w177995050','中国银行大楼','Bank of China Building',1937,'装饰艺术与中式屋顶',51.7,
 '五轴通高深窗带、双翼、方门套、层叠窄檐与低坡青瓦顶',
 palette(0xbcb4a3,0xd5c9b1,0x908574,0x405550,0x2a3943),S=>{
 const {A,w,h,stone,trim,base,glass,bands,masonry,row,win}=S
 masonry(0,.169,10,base,false);bands([.027,.164])
 S.stairs(0,0,.451,6)
 for(const x of [-.177,-.069,.069,.177])A.b(x*w,h*.088,.51,.78,h*.151,1.02,trim)
 for(const y of [.02,.091])row([-.122,0,.122],y,.078,.054,'flat',{dbl:true})
 A.b(0,.169*h,.45,.413*w,.94,1.05,trim)
 for(const x of [-.47,-.35,.35,.47])A.b(x*w,h*.507,.22,.51,h*.963,.49,stone)
 for(const x of seq(5,.384)){
   A.b(x*w,h*.577,.079,1.67,h*.788,.163,0x54544e,'metal')
   A.b((x-.043)*w,h*.577,.145,.31,h*.801,.315,trim)
   for(let i=0;i<11;i++)win(x,.19+i*.0715,.052,.047,'flat',{z:.215,frame:base})
 }
 for(let i=0;i<13;i++)row([-.403,-.271,.271,.403],.041+i*.074,.044,.046,'flat',{frame:stone})
 const ww=w*.704,z=-10.4,d=19.9,c=S.def.palette.roof
 A.b(0,h+2.21,z,ww,4.44,d,stone)
 for(const x of seq(5,.545)){
   const Y=h+(Math.abs(x)>.24?.82:1.75)
   A.b(x*ww,Y,z+d/2+.052,1.22,1.51,.111,glass,'glass')
   A.b(x*ww,Y+1.012,z+d/2+.105,1.94,.29,.29,trim)
 }
 for(const [y,f] of [[4.2,1.04],[4.72,1.08],[5.34,1.15]])A.b(0,h+y,z,ww*f,.27,d*f,trim)
 for(const x of seq(27,1.083))A.b(x*ww,h+4.97,z+d*.543,.27,.59,1.41,base)
 hip(A,0,h+5.51,z,ww*1.19,d*1.19,2.34,c,.745,.068)
 for(const u of seq(61,1.18))A.line([u*ww,h+5.51,z+d*.595],[u*ww*.745,h+7.85,z+d*.041],.052,0x62746b)
 A.b(0,h+7.91,z,ww*.96,.33,1.71,c)
 },{side:{bays:5,floors:13},heightAbove:8.08})
record('24','w177993356','横滨正金银行大楼','Yokohama Specie Bank',1924,'纪念性新古典主义',24.4,
 '两根巨柱、三扇方门、竖窗与深檐女儿墙',
 palette(0xb8b2a7,0xd7cdbb,0x938878,0x6a665d),S=>upperBank(S,true),{side:{bays:10,floors:6},heightAbove:.72})
record('26','w177931019','扬子保险大楼','Yangtze Insurance Building',1920,'紧凑新古典',25.1,
 '五开间、拱窗铁艺通廊、上下双层方窗与双侧屋顶阁',
 palette(0xb7aea0,0xd5c9b6,0x817867,0x5a5952),S=>{
 const {A,h,w,bands,masonry,row,trim,base,stone,glass}=S
 const xs=[-.346,-.133,0,.133,.346]
 masonry(.015,.369,16,base,false);bands([.041,.182,.372,.827,.96])
 row([-.352,.352],.012,.127,.14,'flat',{dbl:true})
 row([-.127,0,.127],.031,.088,.11)
 row(xs,.215,.084,.121,'round',{key:true})
 upperIron(S,0,.196,.95)
 for(const y of [.403,.543,.681])row(xs,y,.078,.093,y>.67?'round':'flat',{mullion:base,key:y>.67})
 for(const x of [-.455,-.239,.239,.455]){
   S.col(x,.38,.421,.022,{square:true,z:.31,ornate:true})
   A.ball(w*x,h*.786,.79,.42,.45,.26,trim)
 }
 for(const x of seq(19,.965))A.b(x*w,h*.813,.44,.24,.44,.74,base)
 row([-.347,.347],.854,.086,.077)
 row([-.115,0,.115],.849,.089,.084,'flat',{frame:base})
 for(const x of [-.355,.355]){
   A.b(w*x,h+.89,-2.62,4.5,1.87,5.9,stone)
   A.b(w*x,h+1.88,-2.62,4.88,.22,6.37,trim)
   for(const dx of [-.69,.69])A.b(w*x+dx,h+.82,.36,1.16,1.54,.15,glass,'glass')
   upperIron(S,x,1.08,.227)
 }
 upperIron(S,0,.961,.484)
 },{side:{bays:5,floors:6},heightAbove:3.07})

// Returns and garden wings are separate OSM edges, not extensions of the principal plane.
function returnBay(S,x,z,width,angle=0){
 const g=new THREE.Group()
 S.A.group.add(g); g.position.set(x,0,z);g.rotation.y=angle
 const B=new Workshop(g)
 return recipeSurface(B,width,S.h,S.depth,S.def)
}
record('27','w177930855','怡和洋行大楼','Jardine Matheson Building',1922,'布杂与古典复兴',28.5,
 '九券开间、四根通高柱、石砌转角与浅色后加层',
 palette(0xb9ac98,0xd6cbb7,0x938777,0x746e63,0x334449),S=>{
 const {A,w,h,stone,trim,bands,masonry,row,col,rail,archDoor,pilasters,plaque}=S
 masonry(.012,.343,15);bands([.043,.34,.363,.722,.756,.866,.986])
 row([-.436,-.327,-.218,-.109,.109,.218,.327,.436],.051,.067,.258,'round',{key:true,dbl:true})
 archDoor(0,.074,.017,.292)
 row([-.436,-.327,-.218,-.109,.109,.218,.327,.436],.016,.061,.021)
 for(const y of [.385,.503,.621,.785,.90]){
  for(const u of seq(9,.872)) row([u-.018,u+.018],y,.026,y>.77?.066:.079,'flat',{frame:y>.77?0xe7deca:trim})
 }
 for(const u of [-.1635,-.0545,.0545,.1635])col(u,.36,.36,.015,{ornate:true,fluted:true,z:1.05})
 pilasters([-.478,-.272,.272,.478],.36,.36,.013,{z:.46})
 rail(0,.343,.472,1.50); plaque(0,.315,.117,.024)
 for(const u of seq(55,.966)) A.b(u*w,h*.736,.57,.32,.31,.45,trim)
 A.b(0,h*.758,.56,w*1.02,.39,1.34,trim)
 A.b(0,h*.875,.005,w,.232*h,.052,0xe4dbc8)
 A.b(0,h+.365,-5.5,w*.33,.73,10,stone)
 A.b(0,h+.765,-5.5,w*.345,.16,10.24,trim)
 const C=returnBay(S,w*.5+3.06,-3.96,9.05,.916)
 C.masonry(.01,.34,15);C.bands([.043,.34,.363,.722,.756,.866,.986])
 C.archDoor(0,.45,.02,.29)
 for(const y of [.385,.503,.621,.785,.90])C.row([-.106,.106],y,.145,.07)
 C.pilasters([-.362,.362],.36,.36,.06,{z:.63});C.A.finish()
 },{side:{bays:7,floors:6,arched:true,street:'north'},heightAbove:.85})
record('28','w177930858','格林邮船大楼','Glen Line Building',1922,'新文艺复兴与新古典',26.4,
 '暖色面砖、中央三联窗、弧形山花与阶梯式船桥塔顶',
 palette(0xbc997d,0xd4bda1,0x927963,0x746050,0x414541),S=>{
 const {A,w,h,stone,trim,bands,masonry,row,rail,win,pediment,base}=S
 masonry(.012,.179,11);bands([.027,.184,.354,.767,.806,.973])
 for(const u of [-.373,.373])win(u,.028,.115,.125,'round',{key:true})
 row([-.063,.063],.015,.095,.136,'segment',{dbl:true,glass:0x302823})
 const bays=[-.376,-.127,0,.127,.376]
 for(const y of [.214,.386,.528,.667,.844])row(bays,y,.081,.083,'flat',{frame:0xcdb39a})
 for(const y of [.193,.35,.497,.635,.778]){
  A.b(0,h*y,.52,.39*w,.22,1.16,trim)
  if(y===.193||y===.35)rail(0,y,.383,.95)
 }
 for(const u of [-.21,-.064,.064,.21])S.col(u,.201,.565,.011,{square:true,z:.41,color:trim})
 for(const u of seq(19,.96))A.b(w*u,.798*h,.57,.33,.41,.68,trim)
 A.b(0,h+1.08,-3.55,w*.415,2.16,7.44,stone)
 win(0,1.008,.109,.069,'round',{z:.34,key:true})
 pediment(0,1.071,.425,.064,'curve',.41)
 A.b(0,h+3.13,-3.75,w*.305,2.05,5.22,base)
 for(const u of seq(3,.18))A.b(u*w,h+3.45,-1.12,.92,.76,.14,0x494035,'glass')
 A.b(0,h+4.22,-3.75,w*.339,.24,5.61,trim)
 hip(A,0,h+4.34,-3.75,w*.326,5.5,1.26,base,.68,.68)
 },{side:{bays:9,floors:6,arched:true,street:'south'},heightAbove:5.6})
record('29','w177930859','东方汇理银行大楼','Banque de l’Indochine',1911,'法式古典',20.5,
 '五开间、四座高券窗、正中雕饰门楣、三座弧形窗冠和双端凸檐',
 palette(0xb89d82,0xd6c0a3,0x917861,0x675e56,0x354142),S=>{
 const {A,w,h,trim,base,bands,masonry,row,col,win,rail,pediment}=S
 masonry(.014,.396,16);bands([.033,.132,.395,.438,.865,.914,.964])
 row([-.382,-.192,.192,.382],.134,.101,.232,'round',{key:true,dbl:true})
 row([-.382,-.192,.192,.382],.023,.084,.065,'segment')
 win(0,.014,.109,.239,'flat',{dbl:true,glass:0x302821})
 for(const u of [-.078,.078])col(u,.012,.25,.013,{ornate:true,z:.61})
 pediment(0,.26,.195,.102,'curve',.60)
 A.ball(0,h*.305,1.02,.46,.63,.27,trim)
 for(const u of seq(5,.764)){
  win(u,.476,.080,.172,'flat',{pediment:'curve'})
  win(u,.731,.077,.089)
  A.b(u*w,h*.46,.4,w*.126,.17,.83,trim)
 }
 for(const u of [-.285,-.096,.096,.285])col(u,.441,.424,.022,{ornate:true,fluted:true,z:.73})
 S.pilasters([-.467,.467],.438,.432,.016,{z:.41})
 rail(0,.966,.539,.81)
 for(const u of [-.383,.383]){
  A.b(w*u,h*.984,-.36,w*.227,1.61,2.11,base)
  A.b(w*u,h*1.029,-.36,w*.24,.29,2.34,trim)
  for(const t of seq(7,.18))A.ball((u+t)*w,h*.994,.747,.182,.18,.14,trim)
 }
 },{side:{bays:9,floors:3,arched:true},heightAbove:1.1})
record('32','w177929888','上海半岛酒店','The Peninsula Shanghai',2009,'当代装饰艺术复兴',33,
 '双翼与退进中庭，石灰色竖向墩带、深铜色窗框、暖金檐线',
 palette(0xb3a18d,0xd8c7ab,0x92816e,0x797269,0x3d464b),S=>{
 const {A,w,h,stone,trim}=S
 const wing=T=>{
  T.bands([.024,.972])
  for(const u of [-.406,-.145,.145,.406]){
   const narrow=Math.abs(u)>.3, width=narrow?.067:.137
   T.win(u,.031,width,.13,'flat',{dbl:!narrow,frame:0x806f5c})
   for(const y of [.205,.294,.383,.472,.561,.65,.739,.828,.913]){
    const high=y>.8
    T.win(u,y,width,high?.062:.059,'flat',{dbl:!narrow,mullion:0x453f37,frame:0x776a5c})
    if(!narrow&&high)T.A.b(u*T.w,h*.902,.214,width*T.w,.64,.052,0x393632,'metal')
   }
   T.A.b(u*T.w,h*.18,.31,.32,.27,.35,0x826443,'metal')
  }
  for(const sign of [-1,1]){
   T.A.b(sign*T.w*.321,h*.586,.28,.049*T.w,h*.803,.66,stone)
   T.A.b(sign*T.w*.412,h*.797,.35,.178*T.w,.13,.82,0xf3c483,'metal')
  }
  T.A.b(0,.98*h,.37,T.w,.14,.85,0xf3c483,'metal')
 }
 wing(S)
 for(const [x,z,l,a] of [[-38.088,4.737,19.04,-.02965],[-18.318,-6.547,16.52,-.01915]]){
  const T=returnBay(S,x,z,l,a);wing(T);T.A.finish()
 }
 A.b(0,h+1.04,-8,w*.78,2.08,13,stone)
 A.b(0,h+2.19,-8,w*.81,.22,13.4,trim)
 },{side:{bays:8,floors:8},extra:['w177929849'],heightAbove:2.3,sources:[scholarly,hotelSource]})
record('33','w160152535','英国领事馆旧址 · 外滩源壹号','Former British Consulate',1873,'英式文艺复兴券廊住宅',10.2,
 '中央五跨外廊与两翼各四窗、灰色坡顶、砖烟囱及庭园双向台阶',
 palette(0xbca990,0xdbc6a8,0x93806b,0x635b56,0x2b312d),S=>{
 const {A,w,h,base,trim,rail}=S
 const wing=(T,n,mid)=>{
  T.bands([.043,.474,.505,.94,.986])
  T.masonry(.048,.47,14,base,false)
  const bays=seq(n,1-1/n)
  T.row(bays,mid?.132:.103,(mid?.59:.45)/n,mid?.29:.287,mid?'round':'flat',{dbl:true,frame:0xcab69a})
  T.row(bays,.565,.56/n,.328,'round',{key:true,dbl:true})
  for(const p of seq(n+1,.975))T.col(p,.51,.42,.011,{square:true,z:.405})
  for(const u of seq(3*n,.95))T.A.b(u*T.w,.937*h,.52,.155,.33,.49,base)
 }
 wing(S,5,true)
 A.b(0,.068*h,2.08,w*.95,.136*h,4.24,base)
 A.b(0,.131*h,2.08,w*.966,.16,4.31,trim)
 rail(0,.134,.916,.61,3.75)
 for(const sign of [-1,1]){
  const T=returnBay(S,sign<0?-16:15.271,sign<0?-4.41:-4.624,sign<0?11.85:10.27,sign<0?.003:-.046)
  wing(T,4,false);T.A.finish()
  for(let k=0;k<8;k++)A.b(sign*(w*.477+.17+k*.34),.081*(8-k),2.1,.353,.162*(8-k),3.32,trim)
 }
 const roof=S.def.palette.roof
 hip(A,-.43,h,-14.23,42.64,20.1,3.27,roof,.59,.014)
 hip(A,0,h,-5.2,w*1.048,11.2,2.31,roof,.58,.05)
 for(const x of [-13.3,13.3])hip(A,x,h,-25.65,13.2,33.1,2.62,roof,.02,.66)
 for(const x of [-14,-6,6,14]){
  A.b(x,h+3.1,-13.55,1.18,2.44,.91,base)
  A.b(x,h+4.34,-13.55,1.39,.21,1.12,trim)
 }
 },{side:{bays:11,floors:2,arched:true},heightAbove:4.5,sources:[scholarly,consulateSource]})

function signedArea(ring){
 let a=0
 for(let i=0;i<ring.length;i++){const [x,z]=ring[i],[xx,zz]=ring[(i+1)%ring.length];a+=x*zz-z*xx}
 return a/2
}
function cleanRing(ring) {
 const out=[]
 for(const v of ring) if(v.length===2&&v.every(Number.isFinite)&&(!out.length||Math.hypot(v[0]-out.at(-1)[0],v[1]-out.at(-1)[1])>.015))out.push(v)
 if(out.length>2&&Math.hypot(out[0][0]-out.at(-1)[0],out[0][1]-out.at(-1)[1])<.015)out.pop()
 return out
}
function sides(ring) {
 const orient=Math.sign(signedArea(ring)) || 1
 return ring.map((a,i)=>{
  const b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
  return {a,b,l,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,nx:orient*dz/l,nz:-orient*dx/l}
 }).filter(e=>e.l>1.6)
}
function frontEdge(ring){
 const e=sides(ring), xmax=Math.max(...ring.map(p=>p[0]))
 const candidates=e.filter(v=>v.nx>.57&&v.x>xmax-16).sort((a,b)=>b.l-a.l)
 if(!candidates.length)return e.sort((a,b)=>(b.nx+.02*b.l)-(a.nx+.02*a.l))[0]
 const v=candidates[0], tx=v.nz,tz=-v.nx
 let lo=-v.l/2,hi=v.l/2
 // OSM often splits a straight frontage with redundant nodes.
 for(let k=0;k<4;k++)for(const o of candidates.slice(1)){
   if(v.nx*o.nx+v.nz*o.nz<.959||Math.abs((o.x-v.x)*v.nx+(o.z-v.z)*v.nz)>.73)continue
   const ax=(o.a[0]-v.x)*tx+(o.a[1]-v.z)*tz,bx=(o.b[0]-v.x)*tx+(o.b[1]-v.z)*tz
   if(Math.min(ax,bx)>hi+1.25||Math.max(ax,bx)<lo-1.25)continue
   lo=Math.min(lo,ax,bx);hi=Math.max(hi,ax,bx)
 }
 return {...v,l:hi-lo,x:v.x+(lo+hi)*tx*.5,z:v.z+(lo+hi)*tz*.5}
}
function footprintGeometry(rings,h){
 const rs=rings.map(cleanRing).filter(p=>p.length>=3)
 if(!rs.length)return null
 const path=(r,P)=>{const p=new P();p.moveTo(r[0][0],-r[0][1]);for(const a of r.slice(1))p.lineTo(a[0],-a[1]);p.closePath();return p}
 const shape=path(rs[0],THREE.Shape)
 rs.slice(1).forEach(r=>shape.holes.push(path(r,THREE.Path)))
 const g=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:1})
 g.rotateX(-Math.PI/2)
 return g
}
function shell(group,feature,height,palette,y=0,roofOverride){
 const geom=footprintGeometry(feature.rings,height)
 if(!geom)return
 const walls=mat(palette.stone);metricUV(geom,walls);
 const mesh=new THREE.Mesh(geom,[mat(roofOverride??mix(palette.roof,palette.stone,.37)),walls])
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='OSM footprint wall and rooftop'
 mesh.position.y=y;group.add(mesh)
}
function towardsFront(ring,e,threshold){
 const r=cleanRing(ring),out=[]
 const evaluate=([x,z])=>threshold+(x-e.x)*e.nx+(z-e.z)*e.nz
 for(let i=0;i<r.length;i++){
   const a=r[i],b=r[(i+1)%r.length],da=evaluate(a),db=evaluate(b)
   if(da>=0)out.push(a)
   if((da>=0)!==(db>=0)){const t=da/(da-db);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])])}
 }
 return out
}
function streetSideRecipe(S,style){
 if(style.special==='Palace')return palaceStreet(S)
 if(style.special==='Sassoon')return sassoonStreet(S)
 const {w,bands,masonry,row,base,stone,trim}=S
 const bays=Math.min(style.bays??8,Math.max(3,Math.round(w/2.9))), floors=style.floors??4
 const pitch=.754/Math.max(1,floors-1),width=Math.min(.091,.59/bays)
 masonry(0,.212,10,base,true)
 masonry(.212,.954,20,stone,false)
 bands([.024,.211,.953,.995])
 row(bays,.039,width*1.18,.145,style.arched?(style.kind==='goth'?'goth':'round'):'flat',{dbl:true,key:true,spread:.89})
 for(let j=0;j<floors-1;j++){
   const y=.225+j*pitch
   row(bays,y+pitch*.115,width,pitch*.60,'flat',{frame:j===0?trim:stone,spread:.89})
 }
}
function sideFrames(b,front,d){
 const es=sides(b)
 let keep=es.filter(v=>Math.abs(v.nz)>.70&&v.l>7.1)
 if(d.side?.street){
   const wanted=d.side.street==='north'?-1:1
   let one=keep.filter(a=>a.nz*wanted>.63).sort((a,b)=>b.l-a.l)[0]
   if (!one) return []
   if(d.side.special) return [one,...keep.filter(a=>a!==one&&a.l>26&&a.nz*wanted>.63)]
   return [one]
 }
 // At corner addresses do the side with an open cross street first, otherwise
 // still elevate one return. Rear wings follow OSM but do not get duplicate front orders.
 const ends=['1','3','9','12','13','23','24','32','33']
 if(ends.includes(d.address)) return keep.sort((a,b)=>b.l-a.l).slice(0,2)
 const one=keep.sort((a,b)=>b.l-a.l)[0]
 return one?[one]:[]
}
function putSurface(group,edge,h,depth,d,recipe){
 const face=new THREE.Group()
 face.name='Individually modeled street elevation'
 face.position.set(edge.x+d.outset*edge.nx,0,edge.z+d.outset*edge.nz)
 face.rotation.y=Math.atan2(edge.nx,edge.nz);group.add(face)
 const a=new Workshop(face);a.facadeHeight=h
 recipe(recipeSurface(a,edge.l,h,depth,d))
 installSkin(a,edge.l,h,a.openings,a.stoneCourses,d)
 a.finish()
 return face
}
export const bundBuildings=defs.map(({build,palette,side,...d})=>({ ...d, height:d.facadeHeight+(d.heightAbove||0), modeled:true }))
export function makeFrontline(data,{detailRoofs=true}={}){
 const group=new THREE.Group();group.name='Bund · individually authored waterfront elevations'
 const handled=new Set(), entries=[], missing=[]
 const byId=new Map(data.buildings.map(b=>[b.id,b]))
 for(const d0 of defs) {
   const b=byId.get(d0.osmId)
   if(!b){missing.push(d0.address);continue}
   const d={...d0,outset:.024}
   const h=d.facadeHeight
   const body=new THREE.Group();body.name=d.address+' · '+d.name;group.add(body)
   const ring=cleanRing(b.rings[0])
   if(ring.length<3){missing.push(d.address);group.remove(body);continue}
   const e=frontEdge(ring)
   if(!e || e.l<1){missing.push(d.address);group.remove(body);continue}
   const depth=Math.max(5,...ring.map(p=>-(p[0]-e.x)*e.nx-(p[1]-e.z)*e.nz))
   if(d.address==='20'){
     const bulk=35.8, transition=43, rooftop=0x8e8a7d
     shell(body,b,bulk,d.palette,0,rooftop)
     const topRing=towardsFront(ring,e,transition)
     // The upper riverfront shoulder does not extend over the entire hotel block.
     const retainedHoles=b.rings.slice(1).filter(r=>r.every(p=>transition+(p[0]-e.x)*e.nx+(p[1]-e.z)*e.nz>0.2))
     if(topRing.length>=3)shell(body,{rings:[topRing,...retainedHoles]},h-bulk,d.palette,bulk,rooftop)
   }else shell(body,b,h,d.palette,0,d.address==='19'?0x978c78:undefined)
   for(const id of d.extra??[]){
     const extra=byId.get(id)
     if(!extra)continue
     shell(body,extra,extra.height,d.palette);handled.add(id)
     const outer=cleanRing(extra.rings[0])
     if(d.address==='13'){
       // These five mapped wings overlap the Customs footprint and are not
       // independent modern blocks. Unify the stone and dress only the exposed
       // faces; the tall central frontage and clock-tower remain untouched.
       const wings=d.extra.map(id=>cleanRing(byId.get(id)?.rings[0]||[]))
       const internal=(x,z,r)=>r.reduce((inside,a,i)=>{
         const b=r[(i+1)%r.length]
         return ((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])?!inside:inside
       },false)
       for(const e of sides(outer)){
         if(e.l<4 || internal(e.x+.45*e.nx,e.z+.45*e.nz,ring)||wings.some(w=>internal(e.x+.45*e.nx,e.z+.45*e.nz,w)))continue
         const riverReturn=e.nx>.9 && ['w178407330','w178407333'].includes(id)
         // Take the outer facing only to the main cornice, not the OSM annex volume.
         putSurface(body,e,riverReturn?h*.811:extra.height,e.l,d,S=>{
           if(riverReturn){
             // The surveyed corner returns project ~1m, and hide the two outside bays.
             // Continue the central cadence in absolute metres on those projections.
             const u=id==='w178407330'?.032:-.074
             const x=u*S.w
             S.masonry(0,9.28/S.h,12,S.base,false)
             S.masonry(9.28/S.h,1,31,S.stone,false)
             S.bands([1.58/S.h,8.97/S.h,13.47/S.h])
             S.win(u,10.23/S.h,1.6/S.w,2.69/S.h)
             S.A.b(x,23.02,.207,2.14,17.76,.014,0x494441,'metal')
             for(const sign of [-1,1])S.A.b(x+sign*1.2,23.02,.32,.21,17.76,.39,S.trim)
             for(let j=0;j<4;j++) {
               const lo=14.299+j*4.3845
               S.win(u,lo/S.h,1.56/S.w,Math.min(3.12,S.h-lo-.22)/S.h,'flat',{frame:S.base,z:.35,dbl:true})
             }
             S.A.b(0,31.97,.22,S.w,.24,.72,S.trim)
             for(const sign of [-1,1])S.win(sign*.215,1.45/S.h,1.13/S.w,4.81/S.h,'flat',{dbl:true})
             return
           }
           S.masonry(0,.22,10);S.bands([.04,.21,.79,.952,.992])
           const count=Math.min(3,Math.max(1,Math.round(e.l/2.45)))
           for(const y of [.26,.39,.52,.65,.81])S.row(count,y,.125,.073,'flat',{frame:S.base,spread:.70})
         })
       }
     }else{
       for(const side of sides(outer).filter(k=>Math.abs(k.nz)>.65&&k.l>10))
         putSurface(body,side,extra.height,depth,d,S=>streetSideRecipe(S,{bays:9,floors:10}))
     }
   }
   putSurface(body,e,h,depth,d,d.build)
   if(d.side)for(const side of sideFrames(ring,e,d)){
     const low=d.address==='20';const height=low?35.8:h
     putSurface(body,side,height,depth,d,S=>streetSideRecipe(S,low?{...d.side,floors:8}:d.side))
   }
   if(d.address==='19'){
     const corners=new Workshop(body);palaceCorners(corners,ring,d);corners.finish()
   }
   if(d.address==='20'){
     // Dress the 10.4m shoulder only where the upper volume survived clipping.
     const retained=towardsFront(ring,e,43)
     for(const edge of sides(retained)){
       if(edge.nx>.91||edge.l<4)continue
       const upper=putSurface(body,edge,h-35.8,depth,d,S=>{
         S.masonry(0,1,11,S.stone,false);S.bands([.03,.92,.99])
         const n=Math.max(1,Math.round(edge.l/3.6))
         for(const y of [.103,.538])S.row(n,y,.51/n,.285,'flat',{dbl:true,spread:1-1/n})
       })
       upper.position.y=35.8
     }
     // The river and shopping-street fronts meet at two chamfered bays.
     for(const edge of sides(ring)){
       if(edge.nx<.60||edge.nx>.91||edge.x< -503)continue
       putSurface(body,edge,35.8,depth,d,S=>{
         S.masonry(0,.22,10,S.base,false);S.bands([.018,.215,.232,.941,.992])
         S.win(0,.014,.67,.16,'round',{dbl:true,key:true})
         for(let j=0;j<6;j++)S.win(0,.255+j*.115,.43,.078,'flat',{dbl:true})
       })
     }
   }
   const roof=detailRoofs?addFrontRoof({
     body,building:b,ring,edge:e,height:h,depth,palette:d.palette,address:d.address,byId,
   }):null
   const actualBox=new THREE.Box3().setFromObject(body)
   const top=+actualBox.max.y.toFixed(2)
   const entry={id:d.address,address:d.address,osmId:b.id,usedExactFootprint:true,extra:d.extra??[],
     name:d.name,nameEn:d.nameEn,year:d.year,style:d.style,appearance:d.appearance,
     sources:d.sources,height:top,facadeHeight:h,...(roof?{roof}:{}),
     heightSource:d.heightSource??'visual interpretation; not surveyed',
     sourceOSMHeight:b.height,sourceOSMHeightKind:b.heightSource,
     center:[e.x,0,e.z],front:[e.x,0,e.z],frontage:e.l, direction:[e.nx,e.nz],approximateFacade:true
   }
   body.userData=entry;entries.push(entry);handled.add(b.id)
 }
 group.userData={coverage:entries.length,missing}
 return {group,handled,entries,missing}
}
