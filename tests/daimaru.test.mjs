import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import data from '../bund/data/bund-osm.json' with {type:'json'}
import {daimaruEntry as d} from '../bund/daimaru.js'

test('Daimaru: mapped chamfer, full west wing and skylight follow the expanded footprint',()=>{
  const plot=data.buildings.find(b=>b.id===d.id)
  const g=d.build(plot)
  const b=new Box3().setFromObject(g)
  const x=plot.rings[0].map(p=>p[0]),z=plot.rings[0].map(p=>p[1])
  assert.ok(b.min.x<-960,'the former western clipping plane must not remain')
  assert.ok(b.min.x>=Math.min(...x)-3&&b.max.x<=Math.max(...x)+3&&b.min.z>=Math.min(...z)-3&&b.max.z<=Math.max(...z)+3)
  assert.ok(b.min.y>=-.001&&Math.abs(b.max.y-d.height)<.2)
  assert.ok(g.children.length<=4)
  let triangles=0
  for(const mesh of g.children){
    for(const a of Object.values(mesh.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
    triangles+=mesh.geometry.attributes.position.count/3
  }
  assert.ok(triangles>20000&&triangles<32000)
})
