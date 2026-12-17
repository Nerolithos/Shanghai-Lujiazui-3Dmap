import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3,Vector3} from 'three'
import east from '../assets/provenance.json' with {type:'json'}
import {createWaterfront,assembleMap} from '../src/waterfront.js'
import {applyDongchangMetadata,createDongchangSite,schoolSite} from '../src/dongchang-site.js'
import {createIndex} from '../src/search-index.js'

test('school, No.69 Jiujiang and three churches replace their own mapped footprints and are searchable',()=>{
  const b=applyDongchangMetadata(east.buildings)
  const west=createWaterfront()
  const map=assembleMap({...east,buildings:b},west), index=createIndex(map)
  assert.equal(map.buildings.length,2704)
  assert.equal(west.stats.civic,4)
  assert.equal(west.stats.independentRoofs,12)
  const school=createDongchangSite(b)
  let newGeometry=0
  for(const [id,terms] of [
    [schoolSite.id,['东昌中学','栖霞路 34 号']],
    ['w380339956',['外滩 FTC','九江路 69 号','古象大楼']],
    ['w292718778',['圣三一堂','圣三一大教堂']],
    ['w11636804',['新天安堂','原新天安堂']],
    ['w446934320',['若瑟堂','洋泾浜天主堂']],
  ]){
    const r=map.buildings.find(x=>x.id===id)
    for(const term of terms)assert.equal(index.search(term,1)[0]?.id,id,term)
    const group=id===schoolSite.id?school.group:west.buildingNodes.get(id)
    const bounds=new Box3().setFromObject(group)
    assert.ok(!bounds.isEmpty(),id)
    assert.ok(bounds.distanceToPoint(new Vector3(r.xy[0],0,-r.xy[1]))<30,id)
    assert.ok(bounds.max.y>5&&bounds.max.y<80,id)
    group.traverse(node=>{
      if(!node.isMesh)return
      newGeometry+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3
      assert.ok(node.geometry.attributes.position.array.every(Number.isFinite),id)
    })
  }
  assert.ok(newGeometry>2000&&newGeometry<220000,newGeometry)
  assert.ok(school.replaced.has(schoolSite.annex))
  const ftc=index.search('九江路69号',1)[0]
  assert.equal(ftc.year,1936);assert.equal(ftc.yearKind,'始建');assert.equal(ftc.floors,7)
})
