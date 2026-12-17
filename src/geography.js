// All mutable 2D positions use OSM's east/north map axes; WebGL is x,up,-north.
export const sites = {
  tower: {id:'w165792123', title:'上海中心', text:'上海中心大厦', levels:[['121F · 天空魔盒',561], ['118F · 上海之巅',546], ['126F · 天时艺术空间',583.4]], bearing:326, pitch:-29},
  swfc: {id:'w10691100', title:'环球金融', text:'上海环球金融中心', levels:[['100F · 原观光厅',474]], bearing:274, pitch:-28},
  jinmao: {id:'w376075961', title:'金茂大厦', text:'金茂大厦', levels:[['88F · 观光厅',340.1]], bearing:245, pitch:-25},
  pearl: {id:'w40778038', title:'东方明珠', text:'东方明珠', levels:[['太空舱',351]], bearing:132, pitch:-13}
}
export const origin = {x:120,y:-280,bearing:3,pitch:11}

// A dry waterfront promenade; never spawn inside a historic footprint or the river.
export const bundOrigin={x:-1338,y:121,bearing:283,pitch:12}
export function contains(ring,x,y) {
  let result=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j]
    if((a[1]>y)!==(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])result=!result
  }
  return result
}
export function createGround(map) {
  const [x1,y1,x2,y2]=map.bounds
  const buckets=new Map()
  const key=(x,y)=>Math.floor(x/50)*1000+Math.floor(y/50)
  function index(s,h,id) {
    if (!s.outline.length) return
    const X=s.outline.map(p=>p[0]), Y=s.outline.map(p=>p[1])
    const a=Math.min(...X),b=Math.min(...Y),c=Math.max(...X),d=Math.max(...Y)
    const item={a,b,c,d,ring:s.outline,holes:s.holes || [],height:h,id}
    for (let i=Math.floor(a/50);i<=Math.floor(c/50);i++)for(let j=Math.floor(b/50);j<=Math.floor(d/50);j++) {
      const k=i*1000+j
      if(!buckets.has(k))buckets.set(k,[])
      buckets.get(k).push(item)
    }
  }
  for (const b of map.buildings) {
    index(b,b.height_m,b.id)
    for (const other of b.other_outlines || [])index(other,b.height_m,b.id)
    for (const wall of b.siteWalls || [])index(wall,wall.height_m,b.id)
  }
  for(const wall of map.siteWalls||[])index(wall,wall.height_m,wall.id)
  for(const w of map.water)index(w,0,w.id)
  function covered(x,y) {
    return x>=x1+3 && x<=x2-3 && y>=y1+3 && y<=y2-3 &&
      (!map.domain || map.domain.some(d=>contains(d.outline,x,y)&&!d.holes.some(h=>contains(h,x,y))))
  }
  function blocked(x,y,alt=-1,ignore) {
    if(alt<0 && !covered(x,y))return true
    const candidates=buckets.get(key(x,y))
    if (!candidates)return false
    for(const f of candidates) {
      if (f.id===ignore || alt>=f.height || x<f.a || y<f.b || x>f.c || y>f.d)continue
      if(contains(f.ring,x,y)&&!f.holes.some(h=>contains(h,x,y)))return true
    }
    return false
  }
  function walkable(x,y) {
    return !blocked(x,y)&&!blocked(x-.63,y)&&!blocked(x+.63,y)&&!blocked(x,y-.63)&&!blocked(x,y+.63)
  }
  function nearest(x,y) {
    if (walkable(x,y))return [x,y]
    for(let radius=2;radius<=500;radius+=2) {
      const n=Math.min(112,Math.ceil(3.2*radius))
      for(let i=0;i<n;i++) {
        const a=i*Math.PI*2/n, east=x+Math.cos(a)*radius,north=y+Math.sin(a)*radius
        if(walkable(east,north))return [east,north]
      }
    }
    return [origin.x,origin.y]
  }
  // Reject viewpoints inside a neighboring tower or behind its walls.
  function fittingAngle(target,distance,azimuth,tilt,ignore) {
    let best=[azimuth,tilt],score=-Infinity
    for (let i=0;i<16;i++)for (const pitch of [tilt,Math.max(48,tilt),64,81]) {
      const a=(azimuth+i*22.5)*Math.PI/180,t=pitch*Math.PI/180
      let hits=0
      for(let j=0;j<24;j++) {
        const r=distance*(j+1)/24
        const x=target[0]-Math.sin(a)*r*Math.cos(t),y=target[1]-Math.cos(a)*r*Math.cos(t)
        if(blocked(x,y,target[2]+r*Math.sin(t)-3,ignore))hits++
      }
      const value=-hits*5-Math.abs(pitch-tilt)/47-Math.min(i,16-i)*.084
      if(value>score) {best=[azimuth+i*22.5,pitch];score=value}
    }
    return best
  }
  return {walkable,nearest,blocked,fittingAngle,covered}
}


// Bound the projected footprint rather than using a fixed camera radius:
// a nearby corner grows in perspective and the time slider must stay clear.
export function atlasView(bounds, aspect, skyline=[]) {
  const portrait=aspect<1
  const yaw=portrait?7:31, pitch=portrait?-54:-46, fov=portrait?77:52
  const a=yaw*Math.PI/180, p=-pitch*Math.PI/180, t=Math.tan(fov*Math.PI/360)
  const u=Math.sin(a),v=Math.cos(a), s=Math.sin(p),c=Math.cos(p)
  const shift=portrait?158:314
  const cx=(bounds[0]+bounds[2])*.5, cy=(bounds[1]+bounds[3])*.5
  const center=[cx-shift*u,0,-cy+shift*v]
  let distance=1000
  for(const x of [bounds[0],bounds[2]]) for(const y of [bounds[1],bounds[3]]) {
    skyline=[...skyline,[x,y,0],[x,y,68]]
  }
  for(const [x,y,z] of skyline){
    const transverse=v*(x-cx)-u*(y-cy)
    const longitudinal=u*(x-cx)+v*(y-cy)+shift
    {
      const depth=longitudinal*c-z*s
      const up=longitudinal*s+z*c
      const vertical=up>0?.775:(portrait?.565:.745)
      distance=Math.max(distance,Math.abs(up)/(t*vertical)-depth,
        Math.abs(transverse)/(t*aspect*(portrait?.918:.82))-depth)
    }
  }
  return {yaw,pitch,fov,distance:Math.ceil(distance),center}
}
