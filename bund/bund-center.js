// Bund Center / The Westin Bund Center Shanghai, John Portman & Associates.
// Office plan: https://www.bundcenter.com/images/floor/floorHB.jpg (42F, 2,616 m²).
// Two hotel wings: https://www.bundcenter.com/about_bci/ . Crown Ø58 m,
// three sets of petals: https://www.chinaqw.com/news/2005/1018/68/2395.shtml
// Detail: BCI 2024 annual report cover and three street/night photographs.
// These are interpreted sections, not a survey. Both OSM heights are retained.
import * as T from 'three'
import { heritageMaterial, metricUV } from './materials.js'

export const OFFICE='w10726438', WESTIN='w325216963'
const tau=Math.PI*2, white=0xe3ddd0, trim=0xf5efdf, frame=0x81888c, dark=0x36414e
const green=[.14,.30,.225], ivory=[.55,.61,.52], gold=[1.8,.88,.20], amber=[1,.49,.125]
const scale=(a,s)=>a.map(x=>x*s)
const glass=[0x354257,0x3c4c62,0x46566a,0x48586c,0x404c60]
const point=(x=0,z=0,r=0)=>{
  const c=Math.cos(r),s=Math.sin(r)
  return (u,y,v)=>[x+c*u+s*v,y,z-s*u+c*v]
}
function batch(root,night){
  const batches=new Map()
  // Store the night wash on the architectural surfaces. No second overlapping
  // window grid; ordinary mesh colours and textures survive static GLB export.
  function face(kind,col,lit,a,b,c,d){
    if(!batches.has(kind))batches.set(kind,{pos:[],rgb:[],lux:[],index:[]})
    const {pos,rgb,lux,index}=batches.get(kind), n=pos.length/3
    const tint=new T.Color(col)
    for(const p of d?[a,b,c,d]:[a,b,c]){
      pos.push(...p);rgb.push(tint.r,tint.g,tint.b)
      if(night)lux.push(...(lit||[0,0,0]))
    }
    index.push(n,n+1,n+2)
    if(d)index.push(n,n+2,n+3)
  }
  function finish(){
    for(const [kind,{pos,rgb,lux,index}] of batches){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      g.setIndex(index);g.computeVertexNormals()
      const m=heritageMaterial(0xffffff,kind==='crown'?'metal':kind).clone()
      m.vertexColors=true;m.side=T.DoubleSide
      m.name=root.name+' · '+kind
      if(kind==='glass'){m.metalness=.19;m.roughness=.27}
      if(kind==='crown'){m.metalness=.30;m.roughness=.42}
      metricUV(g,m)
      if(night){
        g.setAttribute('wash',new T.Float32BufferAttribute(lux,3))
        m.onBeforeCompile=shader=>{
          shader.uniforms.bcNight=night
          shader.vertexShader='attribute vec3 wash; varying vec3 vWash;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\nvWash=wash;')
          shader.fragmentShader='uniform float bcNight; varying vec3 vWash;\n'+shader.fragmentShader.replace(
            '#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += vWash*bcNight*(0.43+0.57*texture2D(map,vMapUv).g);')
        }
      }
      const mesh=new T.Mesh(g,m)
      mesh.name=kind==='crown'?'外滩中心 · 莲瓣冠顶':m.name
      mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
    }
  }
  // A return at each side gives jambs, reveals and ledges their own silhouette.
  function wall(p){
    return (x,w,y,h,z,depth,col=white,light=null,kind='granite')=>{
      const l=x-w/2,r=x+w/2
      const a=p(l,y,z),b=p(r,y,z),c=p(r,y+h,z),d=p(l,y+h,z)
      face(kind,col,light,a,b,c,d)
      if(!depth)return
      const e=p(l,y,z-depth),f=p(r,y,z-depth),g=p(r,y+h,z-depth),i=p(l,y+h,z-depth)
      const shade=light?scale(light,.55):null
      face(kind,col,shade,e,a,d,i);face(kind,col,shade,b,f,g,c)
      face(kind,col,shade,d,c,g,i);face(kind,col,shade,e,f,b,a)
      if(y<.01)face(kind,col,shade,f,e,i,g)
    }
  }
  return {face,wall,finish}
}

// Window lights vary in small contiguous suites, with dark plant floors.
// The paired dark bays alternate a 3-storey tall frame and a short upper frame.
function studio(B,p,seed){
  const panel=B.wall(p)
  return (x,w,y,h,z,i,n=1,shaft=false)=>{
    const key=Math.floor(x*.43)+seed*19+13*i
    const mode=Math.abs(Math.imul(key^(key<<9),0x632be59b)>>>12)%14
    const light=mode<3&&i!==14&&i!==28?(mode===0?scale(amber,.34):scale(ivory,.50)):null
    panel(x,w,y,h,z,0,glass[Math.abs(key)%5],light,'glass')
    if(n>1){
      for(let j=1;j<n;j++)panel(x+w*(j/n-.5),shaft?.105:.066,y,h,z+.02,0,frame)
    }
    if(shaft)panel(x,w,y+h*.68,.064,z+.034,0,frame)
  }
}

function office(B,H){
  const top=H-47, step=(top-12)/34
  // Trace the proprietor's stepped plan: three projecting bays per elevation,
  // two inset strips, short corner returns, four diagonal chamfers.
  const half=26.6,back=half-1.77,edge=21.6
  for(let k=0;k<4;k++){
    const p=point(0,0,k*tau/4),s=B.wall(p),win=studio(B,p,k)
    s(0,edge*2,0,top,back,0,0xbcbab1,scale(green,.19))
    for(const side of [-1,1]){
      const u=side*10.25
      s(u,6.34,0,top+1.15,half,1.84,white,green)
      s(side*5.51,3.12,0,top-.2,back+.06,0,dark,null,'glass')
      s(side*15.19,3.35,0,top,back+.06,0,dark,null,'glass')
      s(side*18.83,4.4,0,top-.4,back+.42,.47,white,scale(green,.77))
      for(const X of [7.34,13.16])s(side*X,.44,0,top+2.2,half+.14,.3,trim,scale(ivory,.53))
      for(let i=0;i<34;i++){
        const y=12+i*step
        win(side*5.55,2.87,y+.20,step-.38,back+.12,i)
        win(side*15.08,2.93,y+.20,step-.38,back+.12,i)
        win(side*18.8,2.53,y+.62,step-.98,back+.46,i,2)
        const inset=i%4===3||i%4===0?.62:.13
        win(u,4.32,y+inset,step-inset-(i%4<2?.1:.46),half+.045,i,3,true)
        if(i%4===0||i%4===3)s(u,4.82,y+.25,.24,half+.16,.19,trim,scale(ivory,.49))
        else s(u,4.32,y,.15,half+.05,0,dark)
      }
    }
    s(0,7.94,0,top-.8,half,1.89,white,scale(green,1.18))
    for(let i=0;i<34;i++){
      for(const x of [-1.65,0,1.65])win(x,1.38,12+step*i+.49,step-.91,half+.043,i)
    }
    for(const side of [-1,1]){
      s(side*3.42,.94,0,top,half+.28,.43,trim,scale(ivory,.58))
      s(side*2.67,.26,0,top,half+.13,.15,white,green)
    }
    const bevel=point((back+edge)/2,(back+edge)/2,tau/8)
    const q=(u,y,v)=>{const [x,,z]=bevel(u,y,v);return p(x,y,z)}
    const cut=B.wall(q),bay=studio(B,q,2*k+1)
    cut(0,(back-edge)*Math.SQRT2+.05,0,top+.2,0,0,white,scale(green,.86))
    for(let i=0;i<34;i++)bay(0,2.41,12+i*step+.59,step-1.04,.04,i)
    // White corner pinnacles, with narrow shadow joints.
    cut(0,3.68,top-.1,5.1,.1,3.6,white,scale(ivory,.87))
    cut(0,2.96,top+4.98,.19,.16,3.7,trim,ivory)
    s(0,42.8,0,11.92,half+.57,2.7,white,scale(green,.34))
    for(let i=-5;i<=5;i++){
      win(i*3.71,3.13,.32,7.85,half+.63,i,3,true)
      win(i*3.71,3.13,8.77,2.04,half+.63,i+13,3)
    }
    s(0,43,11.48,.65,half+1,1.18,trim,green)
    s(0,43,7.93,.53,half+1.21,1.54,trim,green)
    // Octagonal transfer storeys taper to the cylindrical lantern.
    const c=B.wall(p)
    c(0,19,top,17.4,22.6,0,dark,null,'glass')
    c(0,9.32,top-.73,16.2,24.09,2.37,white,scale(green,1.36))
    win(0,6.98,top+.22,3.64,24.15,11,3,true)
    win(0,7.6,top+5.0,9.65,24.15,19,3,true)
    c(0,7.6,top+8.3,.135,24.19,0,frame,green)
    for(const sign of [-1,1]){
      c(sign*8.1,5.7,top-.43,12.9,22.92,3.19,trim,scale(ivory,.8))
      win(sign*8.1,3.8,top+6.43,4.13,22.99,10,2,true)
    }
    const diag=point(0,0,k*tau/4+tau/8)
    const f=B.wall(diag),pane=studio(B,diag,k+20)
    f(0,19,top,17.47,22.6,0,white,green)
    pane(0,16.7,top+.28,14.5,22.69,12,8,true)
    for(let j=1;j<4;j++)f(0,16.7,top+.28+j*3.61,.135,22.75,0,frame,scale(green,.32))
    for(const j of [-1,1])f(j*8.48,1.16,top,15.2,22.99,.57,trim,ivory)
    f(0,18.6,top+15.43,1.86,22.69,.0,dark)
    for(const r of [p,diag]){
      const rim=B.wall(r)
      rim(0,19.55,top+17.28,.85,23.42,2.05,trim,ivory)
      rim(0,19.56,top+18.13,.23,23.53,2.12,frame,green)
      B.face('granite',frame,null,r(-9.58,top+18.14,23),r(9.58,top+18.14,23),[0,top+18.14,0])
    }
    const corner=p(0,top,0)
    for(const [a,b] of [[[0,back],[edge,back]],[[edge,back],[back,edge]],[[back,edge],[back,0]]]){
      B.face('granite',0x99968f,null,p(a[0],top,a[1]),p(b[0],top,b[1]),corner)
    }
  }
  lotus(B,H)
}

function lotus(B,H){
  const base=H-28.7,ledge=H-14.9
  const polar=(t,y,r)=>[Math.sin(t)*r,y,Math.cos(t)*r]
  function band(y,z,r,s,col,light){
    for(let i=0;i<80;i++){
      const a=i*tau/80,b=(i+1)*tau/80
      B.face('crown',col,light,polar(a,y,r),polar(b,y,r),polar(b,z,s),polar(a,z,s))
    }
  }
  // Exposed drums, narrow balustrades, opaque plant screen and projecting rings.
  band(base,ledge,17.86,17.86,0x536173,scale(amber,.52))
  band(ledge,ledge,18.3,.05,frame,null)
  for(const r of [6,12,17.25])band(ledge+.065,ledge+.065,r,r-.18,0xa4adb2,scale(amber,.33))
  for(let j=0;j<16;j++){
    const p=point(0,0,tau*j/16)
    B.face('crown',0x9aa4af,null,p(-.055,ledge+.08,0),p(.055,ledge+.08,0),
      p(.055,ledge+.08,17.9),p(-.055,ledge+.08,17.9))
  }
  for(let i=0;i<80;i++){
    const p=point(0,0,tau*i/80)
    B.wall(p)(0,i%5===0?.94:.13,base,13.97,i%5===0?18.96:18.07,i%5===0?1.25:.24,
      i%5===0?trim:0xa7adba,i%5===0?gold:amber,'crown')
  }
  for(const [h,r,w] of [[-.05,19,.76],[2.5,18.12,.32],[9.72,18.4,.54],[12.79,19.03,.95]]){
    band(base+h,base+h+w,r,r,trim,gold)
    band(base+h+w,base+h+w,r,17.72,frame,amber)
    band(base+h,base+h,r,17.72,frame,amber)
  }
  // Broad outer sails, intermediate filigree, then the short overlapping
  // petals. Both the edge track and branching ribs follow the curved fold.
  const ribs=[-1,-.93,-.57,-.49,-.065,.065,.49,.57,.93,1]
  for(const [offset,radius,rise,span] of [[.5,23.6,7.8,.83],[0,26.3,11.3,.93],[.5,29,14.9,1.06]]){
    for(let i=0;i<16;i++){
      const angle=(i+offset)*tau/16
      function blade(u,t){
        const width=span*(1-t**1.7)
        const fold=(1-u*u)*t*(1-t)
        return polar(angle+u*width*tau/32,ledge+rise*(1.39*t-.39*t*t)+1.58*fold,
          18.4+(radius-18.4)*(.32*t+.68*t*t)+1.48*fold)
      }
      for(let j=0;j<8;j++){
        const t=j/8,s=(j+1)/8
        for(let k=0;k<ribs.length-1;k++){
          const u=ribs[k],v=ribs[k+1],isRib=k%2===0
          const color=isRib?(k===0||k===8?0x5d6570:0x8994a1):u<0?0xced3d6:0xe9e6de
          const light=isRib?scale(gold,1.48):scale(amber,1.06-t*.82)
          B.face('crown',color,light,blade(u,t),blade(v,t),blade(v,s),j===7?null:blade(u,s))
        }
        for(const side of [-1,1]){
          const a=blade(side,t),b=blade(side,s),lift=([x,y,z])=>[x,y-.37,z]
          B.face('crown',0x434b55,gold,a,b,lift(b),lift(a))
        }
      }
    }
  }
}

// Resolve the H-shaped OSM outline into two separate 26-level hotels and
// a low, covered central court. Heights are geometric, not floor numbering.
function hotel(B,row){
  const pts=row.rings[0],H=row.height
  const [x,z]=pts[0],theta=Math.atan2(pts[1][0]-x,pts[1][1]-z)-Math.PI/2
  const plan=point(x,z,theta)
  const path=pts.map(([u,v])=>[(u-x)*Math.cos(theta)-(v-z)*Math.sin(theta),
    (u-x)*Math.sin(theta)+(v-z)*Math.cos(theta)])
  const start=path[1][0],end=path[4][0],gap=end-start,mid=(end+start)/2
  const base=16.7,rows=23,dy=(H-base-3.3)/rows
  for(const [first,last] of [[0,1],[4,5]]){
    const [a,front]=path[first],b=path[last][0],width=b-a,depth=front-path[first?6:11][1]
    for(let n=0;n<4;n++){
      const rotate=point((a+b)/2,front-depth/2,n*tau/4)
      const uv=(u,y,v)=>{const [X,,Z]=rotate(u,y,v);return plan(X,y,Z)}
      const s=B.wall(uv),win=studio(B,uv,n+first)
      const r=(n%2?width:depth)*.5,w=n%2?depth:width
      const count=n%2?13:6,pitch=(w-2.2)/count
      s(0,w,0,H-.54,r,0,white,scale(green,n===0?.34:.19))
      for(let j=0;j<count;j++){
        const col=(j-(count-1)/2)*pitch
        for(let i=0;i<rows;i++){
          win(col,pitch*.73,base+i*dy+.44,dy*.66,r+.04,i)
        }
        win(col,pitch*.76,.47,6.9,r+.07,j,2,true)
        win(col,pitch*.87,9.11,4.26,r+.07,j+2,2,true)
      }
      for(const j of [0,count/2,count]){
        s(pitch*(j-count/2),j===count/2?1.51:.89,0,H-.13,r+.38,.41,trim,scale(green,.84))
      }
      for(const h of [7.7,14.45,base-1,H-3.4,H-.68]){
        s(0,w+.24,h,.59,r+.48,.62,trim,scale(green,.61))
      }
      for(let j=0;j<count;j++){
        s((j-(count-1)/2)*pitch,pitch*.74,H-2.7,1.9,r+.05,0,0x979593,scale(green,.21))
      }
      B.face('granite',0x969591,null,uv(-w/2,H-.18,r),uv(w/2,H-.18,r),uv(0,H-.18,0))
    }
  }
  // Hotel concourse and glazed roof spanning the recess behind the canopy.
  const s=B.wall(plan),win=studio(B,plan,9),outside=path[2][1],inside=path[9][1]
  const depth=outside-inside
  s(mid,gap,0,20,outside,depth,white,scale(amber,.14))
  const rear=(u,h,d)=>plan(mid-u,h,inside-d)
  B.wall(rear)(0,gap,0,20,0,0,white,scale(green,.23))
  for(let j=0;j<10;j++)studio(B,rear,12)((j-4.5)*gap/10,gap/10-.5,1,16,.1,j,3,true)
  for(let i=-5;i<=5;i++){
    win(mid+i*gap/11,gap/11-.32,.43,8.11,outside+.11,i,2,true)
    s(mid+i*gap/11,gap/11-.31,9.04,4.52,outside+.11,0,0x56707a,amber,'glass')
  }
  for(const i of [-2,-1,1,2])s(mid+i*(gap/4-.83),1.58,0,14.11,outside+1.54,2.19,trim,amber)
  s(mid,gap,13.13,4.15,outside+2.11,2.88,trim,scale(amber,.18))
  s(mid,gap,17.27,.41,outside+2.33,2.96,frame,amber)
  for(let j=0;j<12;j++){
    const u=start+j*gap/12,v=u+gap/12
    const panel=(x,t)=>plan(x,20+2.58*Math.sin(t*Math.PI),outside-depth*t)
    const strut=(x,t)=>{const pt=panel(x,t);pt[1]+=.08;return pt}
    for(let i=0;i<10;i++){
      const t=i/10,f=(i+1)/10
      B.face('glass',0x94b5bf,scale(amber,.26),panel(u,t),panel(v,t),panel(v,f),panel(u,f))
      B.face('granite',trim,ivory,strut(u,t),strut(u+.095,t),strut(u+.095,f),strut(u,f))
    }
  }
  // Fan-shaped portico with visible radial steel fins.
  function fan(t,q,y){
    return plan(mid+q*Math.sin(t)*gap*.42,y,outside+.55+q*Math.cos(t)*9.41)
  }
  for(let i=0;i<36;i++){
    const a=tau*(i/72-.25),b=a+tau/72
    B.face('glass',0x93b2bc,amber,fan(a,0,9.44),fan(a,1,10.93),fan(b,1,10.93))
    B.face('metal',0xa69778,amber,fan(a,0,9.44),fan(a,1,10.93),fan(a,1,10.15),fan(a,0,8.76))
    B.face('metal',0xc5c1a7,gold,fan(a,1,10.93),fan(b,1,10.93),fan(b,1,10.54),fan(a,1,10.54))
  }
}

export function makeBundCenter(row,night){
  const group=new T.Group(),B=batch(group,night)
  group.name=row.name
  group.userData={osm_id:row.id,buildingId:row.id,height:row.height}
  if(row.id===OFFICE){
    const [a,b,c]=row.rings[0]
    group.position.set((a[0]+c[0])/2,0,(a[1]+c[1])/2)
    group.rotation.y=Math.atan2(a[1]-b[1],b[0]-a[0])
    office(B,row.height)
  }else hotel(B,row)
  B.finish()
  return group
}
