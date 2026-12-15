// Match the historic model's fixed deck and its two graded approaches.
// xy uses map east/north; the road centerline links all four fixed endpoints.
export function createWaibaiduWalk(map) {
  const path=id=>map.roads?.find(r=>r.id===id)?.points
  const span=path('w27498117'),before=path('w144960887'),after=path('w144968539')
  if(!span||!before||!after)return {surface:()=>null,spawn:()=>null,obstructs:()=>false}
  const a=span[0],b=span.at(-1),l=Math.hypot(b[0]-a[0],b[1]-a[1])
  const tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,nx=-ty,ny=tx
  const nodes=[before[0],a,b,after.at(-1)]
  const limits=[[5.6,8.1],[6.36,9.96],[6.36,9.96],[5.6,8.1]]
  const heights=[.18,2.95,2.95,.18]
  const lerp=(a,b,t)=>a+(b-a)*t
  const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]
  const road=[.123,2.8,2.8,.123]
  const minX=Math.min(...nodes.map(p=>p[0]))-11,maxX=Math.max(...nodes.map(p=>p[0]))+11
  const minY=Math.min(...nodes.map(p=>p[1]))-11,maxY=Math.max(...nodes.map(p=>p[1]))+11
  // Project onto the same skew cross sections used by bund/waibaidu.js.
  // A blocked post or rail still occupies space: never fall through to dry ground.
  function section(x,y){
    if(x<minX||x>maxX||y<minY||y>maxY)return null
    for(let i=0;i<3;i++) {
      const d=[nodes[i+1][0]-nodes[i][0],nodes[i+1][1]-nodes[i][1]]
      const delta=[x-nodes[i][0],y-nodes[i][1]]
      const rawT=dot(delta,[tx,ty])/dot(d,[tx,ty])
      if(rawT< -1e-8||rawT>1+1e-8)continue
      const t=Math.max(0,Math.min(1,rawT))
      const lateral=Math.abs(dot(delta,[nx,ny])-t*dot(d,[nx,ny]))
      const outer=lerp(limits[i][1],limits[i+1][1],t)
      if(lateral>outer+.12)return null
      // Keep clear of the timber railing and the two steel truss lines.
      const inner=lerp(limits[i][0],limits[i+1][0],t)
      const lane=lateral<=5.6-.29
      if(!lane&&(lateral<inner+.29||lateral>outer-.45))return {blocked:true}
      const levels=lane?road:heights
      return {id:'waibaidu',lane,h:lerp(levels[i],levels[i+1],t),s:i+t,stairs:false}
    }
    return null
  }
  function spawn(x,y){
    const hit=section(x,y)
    return hit?.blocked?null:hit
  }
  function surface(x,y,prior){
    const hit=spawn(x,y)
    if(!hit||Math.abs((prior?.h??.18)-hit.h)>.12)return null
    if(prior?.id==='waibaidu'&&prior.lane!==hit.lane)return null
    return hit
  }
  return {surface,spawn,obstructs:(x,y)=>!!section(x,y),nodes,limits,heights,normal:[nx,ny]}
}
