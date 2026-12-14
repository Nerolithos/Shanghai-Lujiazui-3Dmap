// Coordinates are metres east/north. Use the source export's OSM centrelines,
// widths and levels; the 9 m deck is an illustrative elevation, not a survey.
import * as T from 'three'
import { createWaibaiduWalk } from './waibaidu-walk.js'

const RING='w48876367', ACCESS='w166125936'
const atGrade=.18, clearance=.28, cell=12
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const lerp=(a,b,t)=>a+(b-a)*t
const point=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
const key=(x,y)=>Math.floor(x/cell)*1e4+Math.floor(y/cell)
const cache=new WeakMap()
const match=(p,q)=>dist(p,q)<.025
function intersect(segment,x,y) {
  const {a,v,len}=segment
  const u=(x-a[0])*v[0]+(y-a[1])*v[1]
  const d=clamp(u,0,len)
  const off=Math.abs((x-a[0])*v[1]-(y-a[1])*v[0])
  return {gap:Math.hypot(off,u-d),s:segment.start+d,along:u,off}
}
function pathAt(r,s) {
  const seg=r.parts.find(p=>p.start+p.len>=s)||r.parts.at(-1)
  const t=clamp((s-seg.start)/seg.len,0,1)
  return point(seg.a,seg.b,t)
}
function level(r,s) {
  if(!r.steps)return r.h
  return lerp(r.h,atGrade,clamp((s-r.flat)/(r.len-r.flat),0,1))
}
function project(r,x,y) {
  let best
  for(const p of r.parts){
    const a=intersect(p,x,y)
    if(!best||a.gap<best.gap)best=a
  }
  return {...best,h:level(r,best.s)}
}
export function skywalkNetwork(map) {
  if(cache.has(map))return cache.get(map)
  const lines=[],bins=new Map(),pillars=[]
  // West-bank road metadata has a separate bridge model. These two GLB
  // objects only contain pedestrian paths from the original Pudong export.
  for(const road of map.roads||[]){
    if(!road.walk||!road.bridge||!road.points?.length||road.points[0][0]<-1096)continue
    const pts=road.points.filter((p,i,a)=>!i||dist(p,a[i-1])>.01)
    // This stair's mapped foot coincides with a building edge. End a
    // little earlier on the same axis, leaving a walkable bottom landing.
    if(road.id==='w104441056'){
      const end=pts.at(-1),before=pts.at(-2)
      pts[pts.length-1]=point(end,before,1.85/dist(end,before))
    }
    const r={id:road.id,pts,parts:[],len:0,half:road.width/2,h:road.deck_m,
      steps:road.class==='steps'&&road.end_m<1,closed:match(pts[0],pts.at(-1)),flat:0}
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],len=dist(a,b)
      r.parts.push({a,b,len,v:[(b[0]-a[0])/len,(b[1]-a[1])/len],start:r.len})
      r.len+=len
    }
    if(!r.parts.length)continue
    lines.push(r)
    for(const {a,b} of r.parts){
      const margin=r.half+1
      for(let i=Math.floor((Math.min(a[0],b[0])-margin)/cell);i<=Math.floor((Math.max(a[0],b[0])+margin)/cell);i++)
        for(let j=Math.floor((Math.min(a[1],b[1])-margin)/cell);j<=Math.floor((Math.max(a[1],b[1])+margin)/cell);j++){
          const k=i*1e4+j
          if(!bins.has(k))bins.set(k,new Set())
          bins.get(k).add(r)
        }
    }
  }
  const nearby=(x,y)=>bins.get(key(x,y))||[]
  for(const r of lines){
    if(r.steps){
      const links=lines.filter(a=>!a.steps&&Math.abs(a.h-r.h)<.1&&a.pts.some(p=>match(p,r.pts[0])))
      // The old mesh ran diagonally downward from the *middle* of the
      // destination deck: the last steps were buried in concrete. Maintain a
      // common landing until the staircase exits the entire upper footprint.
      for(let d=0;d<r.len*.48;d+=.08){
        const p=pathAt(r,d)
        if(!links.some(a=>project(a,...p).gap<a.half+.42))break
        r.flat=d+.08
      }
      continue
    }
    if(r.h<2)continue
    let last=-40
    for(const seg of r.parts){
      const n=Math.ceil(seg.len/(r.id===RING?30:28))
      for(let j=0;j<n;j++){
        const s=seg.start+seg.len*j/n
        if(s-last<19 || (r.closed?r.len-s<15:s<5||s>r.len-5))continue
        const [x,y]=pathAt(r,s)
        if(lines.some(a=>a.steps&&project(a,x,y).gap<a.half+.7))continue
        pillars.push({x,y,radius:r.id===RING?.84:.51,h:r.h,axis:seg.v})
        last=s
      }
    }
  }
  const network={lines,pillars,nearby}
  cache.set(map,network)
  return network
}

export function createSkywalk(map,ground){
  const {lines,nearby,pillars}=skywalkNetwork(map)
  const waibaidu=createWaibaiduWalk(map)
  const approach=lines.find(r=>r.id===ACCESS)
  const start=approach?.pts.at(-1),v=approach?.parts.at(-1).v
  const entrance=start?{xy:[start[0]+v[0]*3,start[1]+v[1]*3],bearing:Math.atan2(-v[0],-v[1])*180/Math.PI,lookUp:17}:null
  function underpass(x,y){
    if(!ground.walkable(x,y))return false
    if(pillars.some(s=>(s.x-x)**2+(s.y-y)**2<(s.radius+.27)**2))return false
    for(const a of nearby(x,y)){
      if(!a.steps)continue
      const hit=project(a,x,y)
      if(hit.gap<=a.half+.10&&hit.h>atGrade+.22&&hit.h<2.63)return false
    }
    return true
  }
  function surface(x,y,prior) {
    if(!ground.covered(x,y))return null
    const west=waibaidu.surface(x,y,prior)
    if(west&&!ground.blocked(x,y,west.h+.15))return west
    const h=prior?.h??atGrade
    let next=null
    for(const r of nearby(x,y)){
      if(r.h<2)continue
      const a=project(r,x,y)
      const remaining=r.len-a.s
      if(a.gap>r.half-clearance)continue
      if(!prior && (!r.steps || remaining>.42 || a.h>atGrade+.26))continue
      if(prior && Math.abs(h-a.h)>.31)continue
      // Step off the lower end to grade. Do not let the segment's rounded
      // distance test extend a floating floor beyond an open deck end.
      if(!r.closed&&a.s===0&&a.along<-.025)continue
      if(!r.closed&&remaining<.01&&a.along>r.parts.at(-1).len+.015)continue
      if(a.h<atGrade+.014&&remaining<.045)continue
      if(ground.blocked(x,y,a.h+.15))continue
      const candidate={id:r.id,h:a.h,s:a.s,stairs:r.steps&&a.s>r.flat}
      if(next===null||next.h<candidate.h)next=candidate
    }
    if(next)return next
    if(h>atGrade+.23||!underpass(x,y))return null
    return false // valid street; null denotes a blocked step
  }
  function street(x,y){
    const start=ground.nearest(x,y)
    if(underpass(...start))return start
    for(let r=.4;r<20;r+=.4)for(let k=0;k<40;k++){
      const a=k*Math.PI/20, u=start[0]+r*Math.cos(a),v=start[1]+r*Math.sin(a)
      if(underpass(u,v))return [u,v]
    }
    return start
  }
  return {surface,street,entrance,underpass}
}

// A single static batch per finish. Access openings are cut before grouping;
// no invisible full-width rail passes through a junction.
export function buildSkywalk(map){
  const {lines,nearby,pillars}=skywalkNetwork(map)
  const group=new T.Group();group.name='Pudong • traversable skywalks'
  const blocks=new Map()
  const world=(p,h)=>[p[0],h,-p[1]]
  function quad(col,a,b,c,d){
    let dst=blocks.get(col)
    if(!dst){dst=[];blocks.set(col,dst)}
    dst.push(...a,...b,...c,...a,...c,...d)
  }
  function tube(col,a,b,r,n=5){
    const u=new T.Vector3(...a),v=new T.Vector3(...b)
    const d=v.clone().sub(u).normalize()
    const e=new T.Vector3(Math.abs(d.y)>.95?1:0,Math.abs(d.y)>.95?0:1,0)
    const f=d.clone().cross(e).normalize()
    e.crossVectors(f,d).normalize()
    const offset=i=>e.clone().multiplyScalar(r*Math.cos(i*2*Math.PI/n)).addScaledVector(f,r*Math.sin(i*2*Math.PI/n))
    let j=offset(0)
    for(let i=1;i<=n;i++){
      const k=offset(i)
      quad(col,u.clone().add(j).toArray(),u.clone().add(k).toArray(),v.clone().add(k).toArray(),v.clone().add(j).toArray())
      j=k
    }
  }
  for(const r of lines){
    const ring=r.id===RING,thick=ring?1.04:r.h>2?.72:.35
    const stations=[...r.parts.map(p=>p.start),r.len]
    if(r.steps){
      const n=Math.ceil((r.h-atGrade)/.168)
      for(let j=0;j<n;j++)stations.push(r.flat+(r.len-r.flat)*j/n)
      stations.sort((a,b)=>a-b)
    }
    const path=stations.filter((s,i,a)=>i===0||s-a[i-1]>.002)
    const lift=r.steps?.016:ring?.008:0
    let prev
    const sections=path.map((s,i)=>{
      const p=pathAt(r,s)
      const before=pathAt(r,i===0&&r.closed?r.len-.01:Math.max(0,s-.01))
      const after=pathAt(r,i===path.length-1&&r.closed?.01:Math.min(r.len,s+.01))
      const l=dist(before,after)||1
      const w=[(before[1]-after[1])/l,(after[0]-before[0])/l]
      const side=t=>[p[0]+t*w[0],p[1]+t*w[1]]
      return {s,h:level(r,s)+lift,side}
    })
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i],len=b.s-a.s
      const h=(a.h+b.h)*.5
      const L=a.side(r.half),R=a.side(-r.half),U=b.side(r.half),V=b.side(-r.half)
      quad(r.h<1?0xa5927a:0xdedbd2,world(L,h),world(R,h),world(V,h),world(U,h))
      if(prev!=null&&Math.abs(prev-h)>.001){
        // In a low approach view the treads disappear behind each riser.
        // Carry the pale nosing around the lip above a recessed dark strip.
        const lip=prev-.20*(prev-h),shadow=prev-.34*(prev-h)
        quad(0xe8d59d,world(L,prev),world(R,prev),world(R,lip),world(L,lip))
        quad(0x4b7879,world(L,lip),world(R,lip),world(R,shadow),world(L,shadow))
        quad(0x929c9d,world(L,shadow),world(R,shadow),world(R,h),world(L,h))
      }
      prev=h
      quad(0x7b888b,world(L,a.h-thick),world(U,b.h-thick),world(V,b.h-thick),world(R,a.h-thick))
      for(const sign of [-1,1]){
        const l=a.side(sign*r.half),u=b.side(sign*r.half)
        quad(0xb8c7c6,world(l,h),world(u,h),world(u,b.h-thick),world(l,a.h-thick))
        if(!r.steps||Math.abs(a.h-b.h)<.02)tube(0x61908c,world(l,a.h-thick+.12),world(u,b.h-thick+.12),.07)
        // Probe only along the edge of the actual strip, not the centreline.
        const cuts=Math.max(1,Math.ceil(len/.29)), parts=[]
        let open=-1
        for(let j=0;j<=cuts;j++){
          const t=(j+.5)/cuts
          const [x,y]=point(l,u,t)
          const z=lerp(a.h,b.h,t)
          let join=false
          for(const other of nearby(x,y)){
            if(other===r)continue
            const q=project(other,x,y)
            if(q.gap<other.half+.14 && Math.abs(q.h-z)<.30){join=true;break}
          }
          if(!join&&j<cuts){if(open<0)open=j}
          else if(open>=0){parts.push([open/cuts,j/cuts]);open=-1}
        }
        for(const [p,q] of parts){
          const pos=(t,y)=>world(point(l,u,t),lerp(a.h,b.h,t)+y)
          for(const [z,d,tint] of [[.115,.105,0xb2c3bf],[.60,.028,0x8baba8],[1.11,.048,0x4b7879]])
            tube(tint,pos(p,z),pos(q,z),d,4)
          const count=Math.ceil((q-p)*len/2.9)
          for(let k=0;k<count;k++){
            const t=lerp(p,q,k/count)
            if(r.steps&&Math.floor((a.s+t*len)/2.25)===Math.floor((a.s+t*len-len)/2.25))continue
            tube(0x7c9394,pos(t,.1),pos(t,1.12),.042,4)
          }
        }
      }
      if(r.steps&&Math.abs(a.h-b.h)>.05){
        const first=point(L,U,.80),last=point(R,V,.80)
        quad(0xe8d59d,world(first,h+.004),world(last,h+.004),world(V,h+.004),world(U,h+.004))
      }
    }
  }
  for(const {x,y,h,radius,axis} of pillars){
    const ceiling=h-(radius>.6?1.04:.72)
    tube(0xb1bbae,[x,0,-y],[x,ceiling,-y],radius,12)
    for(const k of [-1,1])tube(0xb7beb6,[x,ceiling-1.96,-y],[x-axis[1]*k*1.48,ceiling,-y-axis[0]*k*1.48],radius*.42,6)
  }
  for(const [color,positions] of blocks){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals()
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,name:'Ink • '+color.toString(16).toUpperCase()}))
    mesh.name='Skywalk · '+color.toString(16);mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}
export function prepareSkywalk(model,map){
  const originals=model.children.filter(n=>/^(Connecting walkways|w48876367)/.test(n.userData.name||n.name))
  if(originals.length!==2)throw new Error('无法识别原始步行天桥模型')
  const deck=buildSkywalk(map)
  for(const n of originals)n.visible=false
  model.add(deck);deck.updateMatrixWorld(true)
  const ring=map.roads.find(r=>r.id===RING)
  if(ring){ring.name='陆家嘴环形天桥';ring.aliases=['陆家嘴天桥','步行天桥','明珠环','Lujiazui pedestrian bridge','Lujiazui skywalk']}
  return deck
}
