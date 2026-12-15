import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import east from '../assets/provenance.json' with {type:'json'}
import {assembleMap,createWaterfront,puxiEntries,twoBanks} from '../src/waterfront.js'
import {createIndex} from '../src/search-index.js'

test('22 independent Puxi exteriors retain their map placement, search and precise selection',()=>{
  assert.equal(puxiEntries.length,22)
  const ids=new Set(puxiEntries.map(e=>e.id))
  assert.equal(ids.size,22)
  const west=createWaterfront()
  assert.equal(west.stats.puxiDetails,22)
  assert.equal(west.stats.civic,4)
  assert.equal(west.stats.independentRoofs,12)
  const map=assembleMap(east,west), index=createIndex(map)
  assert.equal(map.buildings.length,1437)
  const [minX,minNorth,maxX,maxNorth]=twoBanks.bounds
  let triangles=0,draws=0
  for(const entry of puxiEntries){
    const {id,name}=entry
    const hit=index.search(name,1)[0]
    assert.equal(hit?.id,id,name)
    assert.ok(hit.height_m>=2.5,name)
    assert.ok(hit.sources?.length,name+' sources')
    const group=west.buildingNodes.get(id)
    assert.equal(group.userData.buildingId,id)
    const bounds=new Box3().setFromObject(group)
    const [x,north]=hit.xy
    assert.ok(bounds.distanceToPoint(new Vector3(x,0,-north))<30,name+' offset')
    assert.ok(bounds.max.y>=hit.height_m*.72,name+' height')
    assert.ok(bounds.min.y>-.45,name+' ground')
    assert.ok(bounds.min.x>=minX-5&&bounds.max.x<=maxX+5&&bounds.min.z>=-maxNorth-5&&bounds.max.z<=-minNorth+5,name+' map edge')
    let tri=0,parts=0
    group.traverse(o=>{
      if(!o.isMesh)return
      const g=o.geometry.getAttribute('position')
      assert.ok(g.array.every(Number.isFinite),name)
      tri+=(o.geometry.index?.count??g.count)/3*(o.isInstancedMesh?o.count:1)
      parts+=Array.isArray(o.material)?o.geometry.groups.length:1
    })
    assert.ok(parts>0&&tri>300,name+' detailed mesh')
    triangles+=tri;draws+=parts
    for(const part of entry.parts||[]){
      assert.equal(map.buildings.find(b=>b.id===part)?.partOf,id)
      assert.equal(index.byId.get(part),undefined)
    }
  }
  assert.ok(triangles<950000,triangles+' triangles')
  assert.ok(draws<240,draws+' maximum individual mesh calls')
  for(const [q,id] of [['南京东路199号','w378107140'],['新世界大丸百货','w378107236'],['新丸中心','w378107236']])assert.equal(index.search(q,1)[0]?.id,id,q)
  console.log('Puxi model budget:',triangles,'triangles;',draws,'mesh/material calls before culling.')
})
