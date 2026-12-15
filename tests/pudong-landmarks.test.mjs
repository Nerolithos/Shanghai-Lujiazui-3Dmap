import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import data from '../assets/provenance.json' with {type:'json'}
import { createIndex } from '../src/search-index.js'
import { applyPudongLandmarkHeights, createPudongLandmarks, pudongLandmarks } from '../src/pudong-landmarks.js'

test('four photo-reconstructed Pudong landmarks remain at their mapped sites and within the browser budget',()=>{
  const {root,replaced,selections,stats,update}=createPudongLandmarks(data.buildings)
  assert.equal(root.children.length,pudongLandmarks.length)
  assert.ok(selections.size>=pudongLandmarks.filter(entry=>!entry.overlay).length)
  assert.equal(stats.length,pudongLandmarks.length)
  const byId=new Map(data.buildings.map(b=>[b.id,b]))
  let tris=0,meshes=0
  for(const [i,model] of root.children.slice(0,4).entries()){
    const entry=pudongLandmarks[i], bounds=new Box3().setFromObject(model,true)
    const db=byId.get(entry.id)
    assert.equal(model.userData.osmId,db.id)
    assert.ok(replaced.has(db.id))
    for(const part of db.part_ids)assert.ok(replaced.has(part))
    const center=bounds.getCenter(new Vector3())
    assert.ok(Math.hypot(center.x-db.xy[0],center.z+db.xy[1])<26,entry.name)
    assert.ok(Math.abs(bounds.min.y)<3,entry.name)
    assert.ok(Math.abs(bounds.max.y-db.height_m)<12,entry.name)
    assert.ok(stats[i].triangles>1200,entry.name)
    tris+=stats[i].triangles;meshes+=stats[i].meshes
  }
  assert.ok(tris<240000,'triangle budget: '+tris)
  assert.ok(meshes<80,'mesh budget: '+meshes)
  update(0,13);update(1,21);update(1,.5);update(0,7)
  assert.equal(createPudongLandmarks([]).replaced.size,0)
})

test('new aliases index the original Pudong IDs without conflating the SPDB tower with the Bund headquarters',()=>{
  const index=createIndex(data)
  for(const [term,id] of [
    ['浦发银行大厦','w525709287'],['上海信息大楼','w164972435'],
    ['陆家嘴中银大厦','w164957811'],['交银金融大厦','w164971470']]){
    assert.equal(index.search(term,1)[0]?.id,id)
  }
})


test('SWFC, Super Brand Mall and Ping An are independently positioned and retain mapped footprint identity',()=>{
  const records=applyPudongLandmarkHeights(data.buildings)
  const {root,viewAnchors,replaced,selections,stats}=createPudongLandmarks(records)
  const swfc=root.children.find(x=>x.userData.osmId==='w10691100')
  const shell=viewAnchors.get('w10691100')
  assert.ok(shell?.isObject3D&&shell!==swfc,'deck hides only the tower')
  assert.ok(swfc.podium?.isObject3D&&swfc.podium!==shell,'podium still visible from the deck')
  assert.equal(selections.get('w165591946'),swfc.podium)
  assert.ok(replaced.has('w165591946'))
  const angle=49.96*Math.PI/180, normal=new Vector3(Math.sin(angle),0,Math.cos(angle))
  const section=y=>new Raycaster(new Vector3(242.029,y,102.355).addScaledVector(normal,120),normal.clone().negate(),0,240).intersectObject(shell,true)
  assert.equal(section(454).length,0,'unobstructed aperture below the deck')
  assert.ok(section(410).length>0,'the ray still hits the glazed tower below')

  const hit=createIndex({...data,buildings:records})
  let tris=0, meshes=0
  for(const [i,[query,id,elevation]] of [
    ['上海环球金融中心','w10691100',492],['正大广场','w40779113',49.939],['平安金融大厦','w520990201',203],
  ].entries()){
    const target=hit.search(query,1)[0]
    assert.equal(target.id,id)
    assert.equal(target.height_m,elevation)
    const original=data.buildings.find(x=>x.id===id)
    assert.equal(target.building.outline,original.outline)
    assert.deepEqual(target.xy,original.xy)
    assert.ok(replaced.has(id))
    const model=root.children[i+4]
    const bounds=new Box3().setFromObject(model,true)
    assert.ok(Math.abs(bounds.max.y-elevation)<8,`${id}: ${bounds.max.y}`)
    assert.ok(bounds.min.y>=-4&&bounds.min.y<4)
    assert.ok(target.xy[0]>=bounds.min.x&&target.xy[0]<=bounds.max.x)
    assert.ok(-target.xy[1]>=bounds.min.z&&-target.xy[1]<=bounds.max.z)
    tris+=stats[i+4].triangles;meshes+=stats[i+4].meshes
  }
  assert.ok(tris<420000,'triangle budget: '+tris)
  assert.ok(meshes<75,'batch budget: '+meshes)
})
