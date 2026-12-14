import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Vector3 } from 'three'
import data from '../assets/provenance.json' with {type:'json'}
import { createIndex } from '../src/search-index.js'
import { createPudongLandmarks, pudongLandmarks } from '../src/pudong-landmarks.js'

test('four photo-reconstructed Pudong landmarks remain at their mapped sites and within the browser budget',()=>{
  const {root,replaced,selections,stats,update}=createPudongLandmarks(data.buildings)
  assert.equal(root.children.length,4)
  assert.equal(selections.size,4)
  assert.equal(stats.length,4)
  const byId=new Map(data.buildings.map(b=>[b.id,b]))
  let tris=0,meshes=0
  for(const [i,model] of root.children.entries()){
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
