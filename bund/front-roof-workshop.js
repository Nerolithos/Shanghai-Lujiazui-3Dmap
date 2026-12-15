// Building-specific roof plans supply all dimensions. This module only
// transforms, clips/test-fits and batches metric construction primitives.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const textures=new Map()
function roofTexture(kind){
  if(!['tile','slate','copper','zinc','gravel'].includes(kind))return null
  if(textures.has(kind))return textures.get(kind)
  const bytes=new Uint8Array(96*96*4)
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){
    const i=(y*96+x)*4
    const grain=((Math.imul(x+5,912931)^Math.imul(y+7,996107))>>>12)%17
    const row=y%8, col=(x+Math.floor(y/8)*6)%12
    let a=222+grain
    if(kind==='tile'||kind==='slate'){
      a-=row===0?28:row===1?13:0
      a-=col===0?23:col===1?7:0
      if(kind==='tile')a-=8*(1+Math.cos(col*Math.PI/6))
    }else if(kind==='copper'||kind==='zinc'){
      const seam=x%16
      a-=seam===0?50:seam===1?17:0
      if(seam===2)a+=16
      a-=Math.abs(Math.sin(x*.84+y*.2))*(kind==='copper'?16:6)
    }else a-=grain%5===0?29:0
    bytes[i]=bytes[i+1]=bytes[i+2]=Math.max(0,Math.min(255,a))
    bytes[i+3]=255
  }
  // Power-of-two isn't required in WebGL 2. Mip filtering removes roof
  // seam moiré in the citywide atlas, while retaining oblique close detail.
  const t=new T.DataTexture(bytes,96,96)
  t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  textures.set(kind,t)
  return t
}
const clean=r=>r?.filter((p,i,a)=>!i||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>1e-5)||[]
export function makeRoofWorkshop({body,building,ring,edge,address}){
  const group=new T.Group()
  group.name='Bund Roof '+address
  group.userData.roofAddress=address
  const bins=new Map()
  const world=(x,b,y)=>new T.Vector3(edge.x+x*edge.nz-b*edge.nx,y,edge.z-x*edge.nx-b*edge.nz)
  const local=([x,z])=>[(x-edge.x)*edge.nz-(z-edge.z)*edge.nx,-(x-edge.x)*edge.nx-(z-edge.z)*edge.nz]
  const loops=[ring,...(building.rings?.slice(1)||[])].map(r=>clean(r).map(local))
  const contains=(ring,x,y)=>ring.reduce((hit,p,i)=>{
    const q=ring[(i+1)%ring.length]
    return (p[1]>y)!==(q[1]>y)&&x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1])+p[0]?!hit:hit
  },false)
  function inside(x,b,margin=0) {
    if(!contains(loops[0],x,b)||loops.slice(1).some(r=>contains(r,x,b)))return false
    if(margin<=0)return true
    return loops.every(r=>r.every((p,i)=>{
      const q=r[(i+1)%r.length],dx=q[0]-p[0],dy=q[1]-p[1],d=dx*dx+dy*dy||1
      const t=T.MathUtils.clamp(((x-p[0])*dx+(b-p[1])*dy)/d,0,1)
      return Math.hypot(x-p[0]-t*dx,b-p[1]-t*dy)>=margin
    }))
  }
  function add(g,col,kind) {
    g.clearGroups()
    const k=kind+':'+col
    if(!bins.has(k))bins.set(k,{col,kind,items:[]})
    bins.get(k).items.push(g)
  }
  function box(x,b,y,w,d,h,color,mat='stone'){
    if(Math.min(w,d,h)<=0)return
    const p=world(x,b,y+h/2)
    const g=new T.BoxGeometry(w,h,d)
    g.rotateY(Math.atan2(edge.nx,edge.nz))
    g.translate(p.x,p.y,p.z)
    add(g,color,mat)
  }
  function surface(tris,color,mat){
    const pos=[],uv=[]
    for(const [p,q,r] of tris)for(const v of [p,q,r]){
      pos.push(v.x,v.y,v.z)
      uv.push(v.x*.16,v.z*.16)
    }
    if(!pos.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(Array.from({length:pos.length/3},(_,i)=>i))
    g.computeVertexNormals()
    add(g,color,mat)
  }
  const up=(a,b,c)=>(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b]
  function slab(points,y,color,mat='roof'){
    const r=clean(points)
    if(r.length<3)return
    surface(T.ShapeUtils.triangulateShape(r.map(p=>new T.Vector2(...p)),[]).map(([a,b,c])=>
      up(...[a,b,c].map(i=>world(...r[i],y)))),color,mat)
  }
  function hip(x,b,y,w,d,h,color,ridge=.65,mat='roof'){
    if(Math.min(w,d,h)<=0)return
    const w2=w/2,d2=d/2,elong=w>=d
    const f=Math.max(0,Math.min(.97,ridge))
    const e=[world(x-w2,b-d2,y),world(x+w2,b-d2,y),world(x+w2,b+d2,y),world(x-w2,b+d2,y)]
    const a=world(x-(elong?w2*f:0),b-(elong?0:d2*f),y+h)
    const c=world(x+(elong?w2*f:0),b+(elong?0:d2*f),y+h)
    const tris=elong?[up(e[0],e[1],c),up(e[0],c,a),up(e[1],e[2],c),up(e[2],e[3],a),up(e[2],a,c),up(e[3],e[0],a)]
      :[up(e[0],e[1],a),up(e[1],e[2],c),up(e[1],c,a),up(e[2],e[3],c),up(e[3],e[0],a),up(e[3],a,c)]
    surface(tris,color,mat)
  }
  function rail(a,b,w,color,mat='metal'){
    const A=world(...a),B=world(...b),v=B.clone().sub(A)
    if(w<=0||v.lengthSq()<1e-8)return
    const g=new T.BoxGeometry(w,v.length(),w)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
    g.translate(...A.add(B).multiplyScalar(.5))
    add(g,color,mat)
  }
  function finish(){
    if(group.parent)return group
    for(const {col,kind,items} of bins.values()){
      const stone=kind==='stone',glass=kind==='glass',metal=['metal','zinc','copper'].includes(kind)
      const material=new T.MeshStandardMaterial({color:col,side:T.DoubleSide,map:roofTexture(kind),
        roughness:stone?.88:glass?.27:metal?.44:.74,metalness:metal?.35:glass?.19:0})
      const mesh=new T.Mesh(mergeGeometries(items),material)
      for(const g of items)g.dispose()
      mesh.name='Roof · '+kind
      mesh.castShadow=true;mesh.receiveShadow=true
      group.add(mesh)
    }
    body.add(group)
    return group
  }
  const quad=(a,b,c,d,col,kind='roof')=>surface([[a,b,c],[a,c,d]].map(t=>t.map(v=>world(...v))),col,kind)
  return {world,box,hip,rail,slab,quad,inside,local,finish}
}
