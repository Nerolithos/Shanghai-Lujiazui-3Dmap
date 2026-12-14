// Roof envelopes stay inside the supplied total model height. Roof pitch,
// materials and ridge bearings are visual interpretations, not survey data.
import * as T from 'three'
import { heritageMaterial, metricUV } from './materials.js'

import { OFFICE as center, WESTIN, makeBundCenter } from './bund-center.js'
export function wallTop(row){
  if(row.id===center)return row.height-26
  if(!row.clipped&&row.rings.length===1&&['gabled','mansard'].includes(row.tags?.['roof:shape'])){
    return row.height-Math.min(2.2,row.height*.267)
  }
  return row.height
}

// Subdivide the actual triangulated footprint at each slope break, rather
// than fitting a generic cuboid over projecting wings and re-entrant corners.
function tiledRoof(row,top){
  const ring=row.rings[0].slice(0,-1)
  let longest=0,dir=new T.Vector2()
  const pts=ring.map(([x,z])=>new T.Vector2(x,z))
  for(const [i,a] of pts.entries()){
    const d=pts[(i+1)%pts.length].clone().sub(a)
    if(d.length()>longest){longest=d.length();dir.set(-d.y,d.x).normalize()}
  }
  const v=pts.map(x=>x.dot(dir)),min=Math.min(...v),width=Math.max(...v)-min
  if(width<.02)return null
  const phase=p=>(p.dot(dir)-min)/width
  const mansard=row.tags['roof:shape']==='mansard'
  const breaks=mansard?[0,.21,.50,.79,1]:[0,.5,1]
  const height=p=>{
    const h=1-Math.abs(phase(p)*2-1)
    return top+(row.height-top)*(mansard?Math.min(h*1.96,.76+.24*h):h)
  }
  const coord=p=>[p.x,height(p),p.y]
  function cut(ps,t,k){
    const keep=[]
    for(let i=0;i<ps.length;i++){
      const a=ps[i],b=ps[(i+1)%ps.length],f=(phase(a)-t)*k,g=(phase(b)-t)*k
      if(f>=0)keep.push(a)
      if((f<0&&g>0)||(f>0&&g<0))keep.push(a.clone().lerp(b,f/(f-g)))
    }
    return keep
  }
  const positions=[]
  const tris=T.ShapeUtils.triangulateShape(pts,[])
  for(let j=1;j<breaks.length;j++){
    const lo=breaks[j-1],hi=breaks[j]
    for(const tri of tris){
      const points=cut(cut(tri.map(i=>pts[i]),lo,1),hi,-1)
      for(let i=2;i<points.length;i++)positions.push(...coord(points[0]),...coord(points[i]),...coord(points[i-1]))
    }
    for(let i=0;i<pts.length;i++) {
      const a=pts[i],b=pts[(i+1)%pts.length],da=phase(a),db=phase(b)
      if(Math.abs(da-db)<.00001)continue
      const s0=Math.max(Math.min(da,db),lo),s1=Math.min(Math.max(da,db),hi)
      if(s1<=s0)continue
      const u=a.clone().lerp(b,(s0-da)/(db-da)),w=a.clone().lerp(b,(s1-da)/(db-da))
      const p=[u.x,top,u.y],q=[w.x,top,w.y]
      positions.push(...p,...q,...coord(u),...q,...coord(w),...coord(u))
    }
  }
  return positions
}

export function roofcraft(rows,group,night){
  const positions=[]
  let count=0
  for(const b of rows){
    if(b.id===center||b.id===WESTIN){
      group.add(makeBundCenter(b,night))
    }else {
      const h=wallTop(b)
      if(h>=b.height)continue
      const tris=tiledRoof(b,h)
      if(!tris?.length)continue
      positions.push(...tris)
    }
    count++
  }
  if(positions.length){
    const g=new T.BufferGeometry(),m=heritageMaterial(0x6b6963,'slate').clone()
    m.side=T.DoubleSide
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals()
    metricUV(g,m)
    const tile=new T.Mesh(g,m);tile.name='West bank · pitched slate roofs'
    tile.castShadow=true;tile.receiveShadow=true;group.add(tile)
  }
  return count
}
