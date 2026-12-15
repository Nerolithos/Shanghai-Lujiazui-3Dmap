import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3} from 'three'
import data from '../bund/data/bund-osm.json' with {type:'json'}
import {makeFrontline} from '../bund/facades.js'
import {refinedRoofAddresses} from '../bund/front-roofs.js'

test('12 selected first-row roofs add spatial detail without moving the 25 façades',()=>{
  const original=makeFrontline(data,{detailRoofs:false})
  const fresh=makeFrontline(data)
  const addresses=['1','2','3','12','13','14','17','19','20','23','32','33']
  assert.deepEqual(fresh.missing,[])
  assert.deepEqual([...fresh.handled],[...original.handled])
  assert.deepEqual([...refinedRoofAddresses].sort(),[...addresses].sort())
  const prior=new Map(original.entries.map(e=>[e.address,e]))
  let triangles=0
  for(const [i,e] of fresh.entries.entries()){
    const old=prior.get(e.address)
    assert.deepEqual(e.center,old.center)
    assert.deepEqual(e.direction,old.direction)
    assert.equal(e.facadeHeight,old.facadeHeight)
    const building=fresh.group.children[i]
    const oldBody=original.group.children[i]
    assert.deepEqual(building.children.filter(n=>!n.userData.roofAddress).map(n=>n.name),oldBody.children.map(n=>n.name))
    if(!addresses.includes(e.address)){
      assert.equal(e.roof,undefined)
      assert.equal(e.height,old.height)
      continue
    }
    const roof=building.children.find(n=>n.userData.roofAddress===e.address)
    assert.ok(roof?.children.length>=2,e.address)
    assert.ok(e.roof.triangles>=90,e.address)
    triangles+=e.roof.triangles
    const bounds=new Box3().setFromObject(roof,true)
    const oldBounds=new Box3().setFromObject(oldBody,true)
    assert.ok(bounds.min.y>=10&&bounds.max.y>=e.facadeHeight-.5,e.name)
    assert.ok(bounds.max.y-old.height<13,e.name)
    assert.ok(bounds.min.x>=oldBounds.min.x-3&&bounds.max.x<=oldBounds.max.x+3,e.name)
    assert.ok(bounds.min.z>=oldBounds.min.z-3&&bounds.max.z<=oldBounds.max.z+3,e.name)
    roof.traverse(n=>{
      if(!n.isMesh)return
      assert.ok(n.geometry.attributes.normal&&n.geometry.attributes.uv)
      assert.ok(n.geometry.attributes.position.array.every(Number.isFinite))
    })
  }
  assert.ok(triangles<185000,'roof triangles: '+triangles)
})
