import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Box3,Vector3} from 'three'
import data from '../assets/provenance.json' with {type:'json'}
import {createPudongLandmarks,nineLandmarks,applyPudongLandmarkHeights} from '../src/pudong-landmarks.js'
import {createIndex} from '../src/search-index.js'

test('exactly nine identifiable, independently rendered additions preserve map coordinates and browser geometry budget',()=>{
  const records=applyPudongLandmarkHeights(data.buildings)
  assert.equal(nineLandmarks.length,9)
  assert.equal(new Set(nineLandmarks.map(x=>x.id)).size,9)
  const byId=new Map(records.map(x=>[x.id,x]))
  const {root,stats,replaced,viewAnchors}=createPudongLandmarks(records)
  const total={meshes:0,triangles:0}
  for(const entry of nineLandmarks){
    const exact=byId.get(entry.id)
    const node=root.children.find(x=>x.userData.osmId===entry.id)
    const m=stats.find(x=>x.id===entry.id)
    assert.ok(node&&exact,entry.name)
    assert.ok(m.triangles>=300&&m.meshes>0,entry.name)
    assert.equal(replaced.has(entry.id),!entry.overlay,entry.name)
    const box=new Box3().setFromObject(node,true)
    assert.ok(!box.isEmpty(),entry.name)
    assert.ok(box.distanceToPoint(new Vector3(exact.xy[0],0,-exact.xy[1]))<120,entry.name)
    assert.ok(box.max.y<=exact.height_m+45,[entry.name,box.max.y,exact.height_m])
    total.meshes+=m.meshes;total.triangles+=m.triangles
  }
  assert.ok(total.meshes<135,JSON.stringify(total))
  assert.ok(total.triangles<550000,JSON.stringify(total))
  assert.equal(viewAnchors.size,3) // three custom shells/overlays, plus the legacy Pearl in main
  const search=createIndex({...data,buildings:records})
  assert.equal(search.search('国金中心南塔',1)[0].id,'w164968674')
  assert.equal(search.search('国金中心北塔',1)[0].id,'w423304682')
  assert.equal(search.search('上海证券大厦',1)[0].id,'w1274074066')
})
