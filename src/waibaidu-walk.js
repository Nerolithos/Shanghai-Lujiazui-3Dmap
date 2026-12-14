// Match the historic model's fixed deck and its two graded approaches.
// xy uses map east/north; the road centerline links all four fixed endpoints.
export function createWaibaiduWalk(map) {
  const path=id=>map.roads?.find(r=>r.id===id)?.points
  const span=path('w27498117'),before=path('w144960887'),after=path('w144968539')
  if(!span||!before||!after)return {surface:()=>null}
  const a=span[0],b=span.at(-1),l=Math.hypot(b[0]-a[0],b[1]-a[1])
  const tx=(b[0]-a[0])/l,ty=(b[1]-a[1])/l,nx=-ty,ny=tx
  const nodes=[before[0],a,b,after.at(-1)]
  const limits=[[5.6,8.1],[6.36,9.96],[6.36,9.96],[5.6,8.1]]
  const heights=[.18,2.95,2.95,.18]
  const lerp=(a,b,t)=>a+(b-a)*t
  const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]
  function surface(x,y,prior){
    for(let i=0;i<3;i++) {
      const d=[nodes[i+1][0]-nodes[i][0],nodes[i+1][1]-nodes[i][1]]
      const delta=[x-nodes[i][0],y-nodes[i][1]]
      const rawT=dot(delta,[tx,ty])/dot(d,[tx,ty])
      if(rawT< -1e-8||rawT>1+1e-8)continue
      const t=Math.max(0,Math.min(1,rawT))
      const lateral=Math.abs(dot(delta,[nx,ny])-t*dot(d,[nx,ny]))
      if(lateral<lerp(limits[i][0],limits[i+1][0],t)+.29||lateral>lerp(limits[i][1],limits[i+1][1],t)-.29)continue
      const h=lerp(heights[i],heights[i+1],t)
      if(Math.abs((prior?.h??.18)-h)>.29)continue
      return {id:'waibaidu',h,s:i+t,stairs:false}
    }
    return null
  }
  return {surface,nodes,limits,heights,normal:[nx,ny]}
}
