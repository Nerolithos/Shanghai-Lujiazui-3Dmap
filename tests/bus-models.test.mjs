import { test } from 'node:test'
import assert from 'node:assert/strict'
import {createBusTemplates} from '../src/bus-models.js'

test('Shanghai bus meshes share lane origin, glazing and instancing contract',()=>{
  const templates=createBusTemplates()
  assert.equal(new Set(templates.map(p=>p.key)).size,2)
  for(const {geometry,detailGeometry,length} of templates){
    for(const [g,budget] of [[geometry,450],[detailGeometry,6000]]){
      assert.ok(g.index.count<=3*budget)
      const {position,normal,uv,finish,color}=g.attributes
      for(const att of [position,normal,uv,finish,color]){
        assert.equal(att.count,position.count)
        assert.ok(att.array.every(Number.isFinite))
      }
      for(let i=0;i<normal.count;i++){
        assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-5)
      }
      g.computeBoundingBox()
      assert.ok(Math.abs(g.boundingBox.min.y)<1e-5)
      assert.ok(Math.abs(g.boundingBox.max.x-length/2)<.05)
      assert.ok(Math.abs(g.boundingBox.min.x+length/2)<.05)
      assert.ok(finish.array.includes(1))
      if(g===detailGeometry){
        assert.ok(finish.array.includes(4))
        assert.ok(finish.array.some((f,i)=>f===3 && Math.abs(position.getZ(i))<1
          && position.getY(i)>1.3 && position.getY(i)<2.4 && Math.abs(position.getX(i))<4))
      }
    }
  }
})
