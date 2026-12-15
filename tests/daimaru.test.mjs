import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import data from '../bund/data/bund-osm.json' with {type:'json'}
import {daimaruEntry as d} from '../bund/daimaru.js'

test('Daimaru: mapped chamfer and skylight stay in the clipped block budget',()=>{
  const g=d.build(data.buildings.find(b=>b.id===d.id))
  const b=new Box3().setFromObject(g)
  assert.ok(b.min.x>=-946&&b.max.x<-818&&b.min.z>-390&&b.max.z<-249)
  assert.ok(b.min.y>=-.001&&Math.abs(b.max.y-d.height)<.2)
  assert.ok(g.children.length<=4)
  let triangles=0
  for(const mesh of g.children){
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
    triangles+=mesh.geometry.attributes.position.count/3
  }
  assert.ok(triangles>20000&&triangles<32000)
})
