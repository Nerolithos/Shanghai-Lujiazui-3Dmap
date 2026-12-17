// Keep Puxi relief at every distance; Pudong retains its existing LOD.
// No app-shell dependency: camera, catalog and clock are explicit inputs.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { neonSchedule } from './river-night.js'
import { finishMaterial, geometry, inscriptionAtlas, kit } from './city25/fabric.js'
import { entries } from './city25/catalog.js'

export const city25Entries=Object.freeze(entries)
export const city25Ids=new Set(entries.map(b=>b.id))

export function applyCity25(records){
  const details=new Map(entries.map(e=>[e.id,e]))
  return records.map(record=>{
    const entry=details.get(record.id)
    if(!entry)return record
    const {name,aliases,height,heightSource,sources,facadeNormal}=entry
    return {...record,name,aliases:[...new Set([record.name,...(record.aliases||[]),...aliases].filter(Boolean))],
      ...(height?{height_m:height,height_source:heightSource||'heritage_visual'}:{}),
      landmark:record.landmark||'city25',sources,facadeNormal}
  })
}

export function createCity25(records){
  const db=new Map(records.map(b=>[b.id,b]))
  const root=new THREE.Group(),selections=new Map(),replaced=new Set(),tiles=new Map(),details=[]
  root.name='Shanghai · 25 architectural studies'
  const ink=inscriptionAtlas(),time=new THREE.Vector2()
  const shared={time:{value:time},ink:{value:ink.texture}}
  const common=finishMaterial(shared,{value:1}),glass=finishMaterial(shared,{value:1},true)
  const stats={baseTriangles:0,detailTriangles:0,baseDraws:0,activeDetails:0,activeTriangles:0,items:[]}

  for(const entry of entries){
    const {id,name,build,tile}=entry
    const record=db.get(id)
    if(!record)continue
    const {xy:[x,y],height_m:height}=record
    const A=kit(record,ink.index)
    build(A,record)
    const [coarse,fine,tint]=A.bins
    if(!coarse.ix.length||!fine.ix.length)throw Error('Incomplete exterior · '+name)
    replaced.add(id)
    for(const part of record.part_ids||[])replaced.add(part)
    const pick=new THREE.Group()
    pick.name=name;pick.userData={buildingId:id,osm_id:id}
    const shell=geometry(coarse)
    const adornment=geometry(fine)
    pick.add(new THREE.Mesh(shell,common))
    if(!tiles.has(tile))tiles.set(tile,[])
    tiles.get(tile).push(shell)
    const west=tile==='Bund'||tile==='Yuyuan'||tile==='Suzhou Creek'
    const alpha={value:west?1:0}
    const trim=new THREE.Mesh(adornment,west?common:finishMaterial(shared,alpha))
    trim.receiveShadow=true;trim.name=name+' · close relief'
    trim.visible=west;root.add(trim)
    pick.add(new THREE.Mesh(adornment,common))
    if(tint.ix.length){
      const pane=geometry(tint)
      const skin=new THREE.Mesh(pane,glass)
      skin.name=name+' · curved glass'
      root.add(skin);pick.add(new THREE.Mesh(pane,glass));stats.baseDraws++
    }
    selections.set(id,pick)
    const radius=Math.max(...record.outline.map(p=>Math.hypot(p[0]-x,p[1]-y)))
    const near=Math.min(430,Math.max(135,height*1.84+radius*.29))
    const far=near*1.52
    const count=fine.ix.length/3,main=(coarse.ix.length+tint.ix.length)/3
    details.push({mesh:trim,alpha,x,z:-y,height,radius,near,far,count,west})
    stats.items.push({id,name,base:main,relief:count})
    stats.baseTriangles+=main;stats.detailTriangles+=count
  }
  // A single draw per neighborhood in atlas view. Precision highlights reuse
  // source geometry by reference and only go to the GPU while selected.
  for(const [name,objects] of tiles){
    const geo=objects.length===1?objects[0]:mergeGeometries(objects)
    geo.computeBoundingSphere()
    const mesh=new THREE.Mesh(geo,common)
    mesh.name='City · '+name
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh);stats.baseDraws++
  }
  root.updateMatrixWorld()
  function update(camera,night=0,hour=12){
    time.set(night,neonSchedule(hour))
    let active=0,tris=0
    const eye=camera.position
    for(const {mesh,alpha,x,z,height,radius,near,far,count,west} of details){
      if(west){active++;tris+=count;continue}
      // Distance to the whole vertical envelope, not to a single origin or
      // floor. Upper and lower ornaments always fade as one building.
      const horizontal=Math.max(0,Math.hypot(x-eye.x,z-eye.z)-radius)
      const vertical=Math.max(0,eye.y-height,-eye.y)
      const d=Math.hypot(horizontal,vertical)
      alpha.value=1-THREE.MathUtils.smoothstep(d,near,far)
      mesh.visible=alpha.value>.001
      if(mesh.visible){active++;tris+=count}
    }
    stats.activeDetails=active;stats.activeTriangles=tris
  }
  return {root,selections,replaced,stats,update}
}
