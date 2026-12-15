// Station profiles for the local Bund extract. Centreline stays OSM; heights
// and easing lengths are illustrative. Ends 0 / 1 follow the stored line,
// not traffic direction. No inferred cross-water links or motorway footpaths.
import {waibaiduWays} from './waibaidu.js'
const creek=new Set(['w144965773','w177594560','w1467932122','w1467932126','w1467932127','w1467932132'])
// End not at grade: shared elevated junction, clipped edge or pavilion.
const raised=new Map([
  ['w178702239',[0,1]],['w178702243',[0,1]], // west edge to elevated split
  ['w9832672',[1]],['w178489249',[1]],['w178487029',[0]],['w178487030',[0]],
  ['w760475690',[1]],['w165791698',[0,1]],['w428186449',[0]], // 积玉水廊
  ['w341360159',[0,1]], // 九曲桥 centre to 湖心亭 threshold over the pond
])
export function westGrade(r){
  if(r.tags?.bridge!=='yes'||waibaiduWays.has(r.id))return null
  const link=r.kind==='trunk_link'||r.kind==='trunk'
  const road=r.kind==='secondary'||r.kind==='residential'
  const floor=link ? .122 : road ? .110 : .10
  const seats=raised.get(r.id)||[]
  const dist=[0]
  for(let i=1;i<r.line.length;i++){
    const [x,z]=r.line[i],p=r.line[i-1]
    dist.push(dist[i-1]+Math.hypot(x-p[0],z-p[1]))
  }
  const length=dist.at(-1)
  if(length<.1)return null
  const target=link?4.45:creek.has(r.id)?2.8:.53
  const run=Math.min(link?75:creek.has(r.id)?26:5.8,length*(seats.length ? .94 : .48))
  const high=link||creek.has(r.id)||seats.length>0?target:Math.min(target,floor+.10*run)
  const ease=d=>{const t=Math.min(1,d/run);return t*t*(3-2*t)}
  // Keep original bends. Add stations only inside the eased approaches.
  const stations=dist.slice()
  for(const side of [0,1])if(!seats.includes(side)){
    for(let i=1;i<=8;i++){
      const s=side?length-run*i/8:run*i/8
      if(stations.every(a=>Math.abs(a-s)>.08))stations.push(s)
    }
  }
  stations.sort((a,b)=>a-b)
  const line=stations.map(s=>{
    const j=dist.findIndex(v=>v>=s)
    if(dist[j]===s)return r.line[j]
    const t=(s-dist[j-1])/(dist[j]-dist[j-1])
    return r.line[j-1].map((v,k)=>v+(r.line[j][k]-v)*t)
  })
  const heights=stations.map(s=>floor+(high-floor)*Math.min(
    seats.includes(0)?1:ease(s),seats.includes(1)?1:ease(length-s)))
  return {line,heights}
}
