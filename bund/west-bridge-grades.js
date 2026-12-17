// Station profiles for the local Bund extract. OSM centrelines, illustrative
// elevations. Only shared OSM vertices are junctions, never 2D crossings.
import {waibaiduWays} from './waibaidu.js'
const creek=new Set(['w144965773','w177594560','w1467932122','w1467932126','w1467932127','w1467932132'])
const raised=new Map([
  ['w178702239',[0,1]],['w178702243',[0,1]], // original end + elevated split
  ['w9832672',[1]],['w178489249',[1]],['w178487029',[0]],['w178487030',[0]],
  ['w760475690',[1]],['w165791698',[0,1]],['w428186449',[0]], // 积玉水廊
  ['w341360159',[0,1]], // 九曲桥 centre to 湖心亭 threshold over the pond
])
const highDeck=4.45,floor=.122
const highway=r=>/^(?:trunk|motorway)(?:_link)?$/.test(r.kind)
const bridge=r=>r.tags?.bridge==='yes'&&!waibaiduWays.has(r.id)&&r.tags.tunnel!=='yes'&&r.line.length>=2
const tier=r=>Number(r.tags?.layer)||0
const key=p=>p.join(',')
const smooth=t=>t*t*(3-2*t)
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const point=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const interp=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)))
export function westGrade(r, options={}){
  if(!bridge(r))return null
  const link=highway(r), wet=options.wet??creek.has(r.id)
  const land=link ? floor : /^(?:secondary|tertiary|residential)$/.test(r.kind) ? .110 : .10
  const seats=new Set(options.raised??raised.get(r.id)??[])
  const dist=[0]
  for(let i=1;i<r.line.length;i++)dist.push(dist[i-1]+length(r.line[i-1],r.line[i]))
  const metres=dist.at(-1)
  if(metres<.1)return null
  const target=link?highDeck:wet?2.8:.53
  const run=Math.min(link?75:wet?26:5.8,metres*(seats.size ? .94 : .48))
  const high=link||wet||seats.size>0?target:Math.min(target,land+.10*run)
  const ease=d=>smooth(Math.min(1,d/run))
  // Keep original bends. Add stations only inside the eased approaches.
  const stations=dist.slice()
  const ramp=options.ramp
  if(!ramp)for(const side of [0,1])if(!seats.has(side)){
    for(let i=1;i<=8;i++){
      const s=side?metres-run*i/8:run*i/8
      if(stations.every(a=>Math.abs(a-s)>.08))stations.push(s)
    }
  }
  if(ramp)for(let i=1;i<dist.length;i++){
    const a=dist[i-1],b=dist[i],n=Math.ceil((b-a)/7.5)
    for(let j=1;j<n;j++)stations.push(a+(b-a)*j/n)
  }
  stations.sort((a,b)=>a-b)
  const line=[],heights=[]
  for(const s of stations){
    const j=dist.findIndex(v=>v>=s)
    if(dist[j]===s)line.push(r.line[j])
    else line.push(point(r.line[j-1],r.line[j],interp(s,dist[j-1],dist[j])))
    const edge=land+(high-land)*Math.min(seats.has(0)?1:ease(s),seats.has(1)?1:ease(metres-s))
    heights.push(ramp?ramp(Math.max(0,j-1),j,j?interp(s,dist[j-1],dist[j]):0):edge)
  }
  return {line,heights}
}
function boundsOf(ring) {
  const a=ring.map(x=>x[0]),b=ring.map(x=>x[1])
  return [Math.min(...a),Math.min(...b),Math.max(...a),Math.max(...b)]
}
function contains(ring,[x,y]){
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j]
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit
  }
  return hit
}
function walksWet(r,isWet){
  for(let i=1;i<r.line.length;i++){
    const [a,b]=[r.line[i-1],r.line[i]],steps=Math.max(1,Math.ceil(length(a,b)/4))
    for(let j=0;j<=steps;j++)if(isWet(point(a,b,j/steps)))return true
  }
  return false
}
function distance(graph,start){
  const d=new Map([...graph.keys()].map(k=>[k,Infinity])),pending=new Set(graph.keys())
  for(const k of start)d.set(k,0)
  while(pending.size){
    let best=Infinity,k=null
    for(const q of pending)if(d.get(q)<best){k=q;best=d.get(q)}
    if(k===null)break
    pending.delete(k)
    for(const [end,run] of graph.get(k))if(best+run<d.get(end))d.set(end,best+run)
  }
  return d
}
export function westGrades(roads,boundary,water=[]){
  const extent=boundsOf(Array.isArray(boundary[0]?.[0])?boundary[0]:boundary),clip=p=>Math.min(Math.abs(p[0]-extent[0]),Math.abs(p[0]-extent[2]),Math.abs(p[1]-extent[1]),Math.abs(p[1]-extent[3]))<.006
  const groups=water.map(w=>({rings:w.rings,bounds:boundsOf(w.rings[0])}))
  const isWet=p=>groups.some(({rings,bounds:[x,y,u,v]})=>p[0]>=x&&p[0]<=u&&p[1]>=y&&p[1]<=v&&contains(rings[0],p)&&!rings.slice(1).some(r=>contains(r,p)))
  const lookup=new Map()
  for(const r of roads)for(const p of r.line){
    const k=key(p)
    if(!lookup.has(k))lookup.set(k,[])
    lookup.get(k).push(r)
  }
  const elevated=roads.filter(bridge),upper=elevated.filter(r=>highway(r)&&tier(r)>=2)
  const hi=new Set(),lower=elevated.filter(r=>highway(r)&&tier(r)===1),graph=new Map()
  const eligibleWater=new Set(elevated.filter(r=>!highway(r)&&(creek.has(r.id)||walksWet(r,isWet))).map(r=>r.id))
  const connectsSurface=(r,p)=>lookup.get(key(p)).some(q=>q!==r&&highway(q)&&!bridge(q)&&!q.tags?.tunnel)
  const result=new Map()
  for(const r of upper){
    const seats=new Set(raised.get(r.id)??[])
    for(const [end,p] of [[0,r.line[0]],[1,r.line.at(-1)]]){
      if(clip(p)||lookup.get(key(p)).some(q=>q!==r&&bridge(q)&&highway(q)))seats.add(end)
      else if(connectsSurface(r,p))seats.delete(end)
    }
    const profile=westGrade(r,{raised:[...seats]})
    if(!profile)continue
    result.set(r.id,profile)
    profile.line.forEach((p,i)=>{if(profile.heights[i]>=highDeck-1e-5)hi.add(key(p))})
  }
  // Treat serial, layer-1 approach ways as the same ramp. Anchors at the
  // lower street and upper deck are fixed; interpolate along graph length.
  const low=new Set()
  for(const r of lower){
    for(const p of r.line)if(!graph.has(key(p)))graph.set(key(p),[])
    for(let i=1;i<r.line.length;i++){
      const [a,b]=[r.line[i-1],r.line[i]],u=key(a),v=key(b),d=length(a,b)
      if(d>.001){graph.get(u).push([v,d]);graph.get(v).push([u,d])}
    }
    for(const p of [r.line[0],r.line.at(-1)]){
      if(!hi.has(key(p))&&(connectsSurface(r,p)||!clip(p)&&lookup.get(key(p)).filter(q=>bridge(q)&&highway(q)).length===1))
        low.add(key(p))
    }
  }
  const fromLow=distance(graph,low),fromHigh=distance(graph,[...hi].filter(k=>graph.has(k)))
  const heightAt=p=>{
    const k=key(p),a=fromLow.get(k),b=fromHigh.get(k)
    if(!Number.isFinite(a)&&!Number.isFinite(b))return null
    if(!Number.isFinite(a))return highDeck
    if(!Number.isFinite(b))return floor
    return floor+(highDeck-floor)*smooth(a/(a+b||1))
  }
  for(const r of lower){
    const hs=r.line.map(heightAt)
    const profile=hs.some(h=>h===null)?westGrade(r):westGrade(r,{ramp:(i,j,t)=>hs[i]+(hs[j]-hs[i])*t})
    if(profile)result.set(r.id,profile)
  }
  for(const r of elevated)if(!result.has(r.id)){
    const wet=eligibleWater.has(r.id),seats=new Set(raised.get(r.id)??[])
    if(wet&& !creek.has(r.id))for(const [end,p] of [[0,r.line[0]],[1,r.line.at(-1)]]){
      if(isWet(p)||clip(p)&&r.line.length>1&&isWet(r.line[end?r.line.length-2:1]))seats.add(end)
      else if(lookup.get(key(p)).some(q=>q!==r&&eligibleWater.has(q.id)&&[key(q.line[0]),key(q.line.at(-1))].includes(key(p)))) {
        if([r.line[0],r.line.at(-1)].every(u=>!isWet(u)))continue
        seats.add(end)
      }
    }
    const profile=westGrade(r,{raised:[...seats],wet})
    if(profile)result.set(r.id,profile)
  }
  return result
}
