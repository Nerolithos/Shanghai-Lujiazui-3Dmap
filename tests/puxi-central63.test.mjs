import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3} from 'three'
import {centralEntries} from '../bund/puxi-central63.js'
import data from '../bund/data/bund-osm.json' with {type:'json'}
import join from '../bund/data/two-banks.json' with {type:'json'}
test('Rockbund and Whiteaway: precise OSM sites, five distinct elevations within budget',()=>{
  assert.equal(new Set(centralEntries.map(e=>e.id)).size,5)
  for(const e of centralEntries){
    const record=data.buildings.find(b=>b.id===e.id)
    assert.ok(join.buildings[e.id])
    assert.ok(e.aliases.includes(record.tags['addr:street']+record.tags['addr:housenumber']+'号'))
    const model=e.build(record,{night:{value:1}}),bounds=new Box3().setFromObject(model)
    assert.ok(Math.abs(bounds.min.y)<.0001&&Math.abs(bounds.max.y-e.height)<.01,e.name)
    assert.ok(model.children.length<=4)
    let t=0
    for(const mesh of model.children){
      for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
      t+=mesh.geometry.attributes.position.count/3
    }
    assert.ok(t>8000&&t<28000)
  }
})
