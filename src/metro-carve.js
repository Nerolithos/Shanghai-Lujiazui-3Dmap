import * as T from 'three'
import {entryCoords,entryPlan,entryCut} from './metro-access-layout.js'

const EPS=1e-7
const groundName=/^(?:- \/ (?:infrastructure|paver|asphalt|meadow)|West bank · OSM extents, grade assumed|Puxi · mapped park ground|(?:main|minor|path|mark) road surfaces)$/
const buildingName=/^(?:- \/ (?:building|lobby|gallery)|City · Riverside|上海国金中心商场 · (?:close relief|curved glass))$/
// Convex prism subtraction without pixel discard/masks. Split against each
// half-plane; the disjoint outside strips are already safe to keep. Vertices
// carry original triangle barycentrics: UVs, colors and normals survive a cut.
export function subtractPrism(polygon,planes){
  let remains=polygon
  const outside=[]
  for(const distance of planes){
    const keep=[],drop=[]
    let a=remains.at(-1),A=distance(a)
    for(const b of remains){
      const B=distance(b)
      if((A< -EPS)!==(B< -EPS)){
        const t=Math.max(0,Math.min(1,A/(A-B))),cross=a.map((v,i)=>v+(b[i]-v)*t)
        keep.push(cross);drop.push(cross)
      }
      if(B< -EPS)drop.push(b);else keep.push(b)
      a=b;A=B
    }
    if(drop.length>=3)outside.push(drop)
    if(keep.length<3)return {cut:false,outside:[polygon]}
    remains=keep
  }
  return {cut:true,outside}
}
function profile(station,U,u,start,end,low,high,filter){
  const outline=[entryPlan(station,U,start),entryPlan(station,u,start),entryPlan(station,U,end),entryPlan(station,u,end)]
  const E=outline.map(v=>v[0]),N=outline.map(v=>-v[1])
  return {station,U,u,start,end,low,high,filter,a:Math.min(...E),b:Math.max(...E),c:Math.min(...N),d:Math.max(...N)}
}
function carve(mesh,cutouts){
  const g=mesh.geometry
  if(g.groups.length>1||g.morphAttributes.position||g.attributes.position.isInterleavedBufferAttribute)return
  g.computeBoundingBox()
  const {min,max}=g.boundingBox.clone().applyMatrix4(mesh.matrixWorld)
  cutouts=cutouts.filter(c=>max.x>=c.a&&min.x<=c.b&&max.z>=c.c&&min.z<=c.d&&max.y>=c.low&&min.y<=c.high)
  if(!cutouts.length)return
  const attributes=Object.entries(g.attributes)
  if(attributes.some(([,a])=>a.isInterleavedBufferAttribute))return
  const p=g.attributes.position,v=new T.Vector3(),coords=new Float64Array(p.count*3)
  for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).toArray(coords,i*3)
  const append=attributes.map(()=>[]),result=[]
  const idx=g.index?.array??null,size=idx?.length??p.count
  let clipped=0,newPoints=0
  for(let n=0;n<size;n+=3){
    const ia=idx?idx[n]:n,ib=idx?idx[n+1]:n+1,ic=idx?idx[n+2]:n+2
    const a=ia*3,b=ib*3,c=ic*3
    const minX=Math.min(coords[a],coords[b],coords[c]),maxX=Math.max(coords[a],coords[b],coords[c])
    const minZ=Math.min(coords[a+2],coords[b+2],coords[c+2]),maxZ=Math.max(coords[a+2],coords[b+2],coords[c+2])
    const minY=Math.min(coords[a+1],coords[b+1],coords[c+1]),maxY=Math.max(coords[a+1],coords[b+1],coords[c+1])
    if(cutouts.every(o=>maxX<o.a||minX>o.b||maxZ<o.c||minZ>o.d||minY>o.high||maxY<o.low)){
      result.push(ia,ib,ic);continue
    }
    const ends=[a,b,c].map((i,j)=>[coords[i],coords[i+1],coords[i+2],+(j===0),+(j===1),+(j===2)])
    let polygons=[ends],changed=false
    for(const {station,a,b,c,d,U,u,start,end,low,high} of cutouts){
      if(maxX<a||minX>b||maxZ<c||minZ>d||minY>high||maxY<low)continue
      const x=p=>entryCoords(station,p[0],-p[2])[0],s=p=>entryCoords(station,p[0],-p[2])[1]
      const edges=[p=>x(p)-U,p=>u-x(p),p=>s(p)-start,p=>end-s(p),p=>p[1]-low,p=>high-p[1]]
      polygons=polygons.flatMap(poly=>{
        const r=subtractPrism(poly,edges)
        changed||=r.cut
        return r.outside
      })
    }
    if(!changed){result.push(ia,ib,ic);continue}
    clipped++
    const orig=[ia,ib,ic]
    for(const poly of polygons){
      const verts=poly.map(q=>{
        const full=q.slice(3).findIndex(k=>k>1-EPS)
        if(full>=0)return orig[full]
        attributes.forEach(([,attr],ai)=>{
          for(let j=0;j<attr.itemSize;j++)append[ai].push(
            q[3]*attr.array[ia*attr.itemSize+j]+q[4]*attr.array[ib*attr.itemSize+j]+q[5]*attr.array[ic*attr.itemSize+j])
        })
        return p.count+newPoints++
      })
      for(let j=1;j+1<verts.length;j++)if(verts[0]!==verts[j]&&verts[j]!==verts[j+1]&&verts[0]!==verts[j+1])
        result.push(verts[0],verts[j],verts[j+1])
    }
  }
  if(!clipped)return
  const out=new T.BufferGeometry()
  attributes.forEach(([key,attr],i)=>{
    const next=new attr.array.constructor(attr.array.length+append[i].length)
    next.set(attr.array);next.set(append[i],attr.array.length)
    out.setAttribute(key,new T.BufferAttribute(next,attr.itemSize,attr.normalized))
  })
  out.name=g.name;out.userData={...g.userData,metroCut:true}
  out.setIndex(result);out.computeBoundingSphere()
  mesh.geometry=out;g.dispose()
  return {clipped,mesh,old:g,out}
}
export function carveMetroGround(scene,stations){
  const {half,start,end}=entryCut
  const cutouts=stations.flatMap(a=>{
    const holes=[profile(a,-half,half,start,end,-1.41,.34,groundName)]
    // The shared city foundation includes a seabed at -5.25m even
    // beneath dry land on both banks. On the west cut only the bed
    // between its crossing of the second flight and the stair soffit.
    if(a.theme==='waves'||a.i>=5)holes.push(profile(a,-3.47,3.47,14.63,22.55,-5.34,-5.17,groundName))
    else holes.push(profile(a,-3.47,3.47,5.97,25.2,-11,-.65,groundName))
    // IFC has a recessed portal; the older east-bank export models it as
    // solid glass. Cut only the clear opening in that podium, not the frame.
    if(a.theme==='oak')holes.push(profile(a,-2.37,2.37,-.25,6.18,-1.4,2.89,buildingName))
    // w160165834 outlines an arcade volume. The 2 口 photo has an open
    // colonnade below the upper story, with a stair in its inner bay.
    if(a.theme==='jade')holes.push(profile(a,-4.25,5.71,-13.15,4.8,.025,6.18,buildingName))
    return holes
  }),changes=[]
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if(o.isMesh&&(groundName.test(o.name)||buildingName.test(o.name))){
      const r=carve(o,cutouts.filter(c=>c.filter.test(o.name)))
      if(r)changes.push(r)
    }
  })
  return {
    stats:{meshes:changes.length,clipped:changes.reduce((v,x)=>v+x.clipped,0)},
    dispose(){for(const {mesh,old,out} of changes){mesh.geometry=old;out.dispose()}}
  }
}
