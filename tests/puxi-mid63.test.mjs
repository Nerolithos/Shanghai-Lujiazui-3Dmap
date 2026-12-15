import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {midEntries} from '../bund/puxi-mid63.js'
import data from '../bund/data/bund-osm.json' with {type:'json'}
test('Jiangxi arcades and two trading houses remain finite, grouped and full-height',()=>{
 assert.equal(new Set(midEntries.map(e=>e.id)).size,5)
 for(const m of midEntries){
  const g=m.build(data.buildings.find(x=>x.id===m.id),{night:{value:.9}})
  const b=new T.Box3().setFromObject(g)
  assert.ok(Math.abs(b.max.y-m.height)<.02,m.name+' '+b.max.y)
  assert.ok(b.min.y>=0&&g.children.length<=4)
  for(const mesh of g.children)for(const attr of Object.values(mesh.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
 }
})
