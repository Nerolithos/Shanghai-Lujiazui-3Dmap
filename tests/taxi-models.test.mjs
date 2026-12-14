import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createTaxiTemplates} from '../src/taxi-models.js'

test('Shanghai taxi LOD budgets, wheel contact, trim and outward-facing transparent glass',()=>{
  const templates=createTaxiTemplates()
  assert.equal(new Set(templates.map(p=>p.key)).size,4)
  for(const p of templates) {
    for(const g of [p.geometry,p.detailGeometry]) {
      g.computeBoundingBox()
      assert.ok(Math.abs(g.boundingBox.min.y)<1e-5)
      const {position,normal,finish,uv}=g.attributes
      assert.ok(position.count/3<=(g===p.geometry?380:5000))
      const orientations=new Set()
      for(let j=0;j<position.count;j++) {
        assert.ok(Math.hypot(normal.getX(j),normal.getY(j),normal.getZ(j))>.999)
        if(finish.getX(j)!==1)continue
        assert.ok([0,1].includes(uv.getX(j))&&[0,1].includes(uv.getY(j)))
        const side=Math.abs(normal.getZ(j))>.3
        const axis=side?'getZ':'getX'
        assert.ok(position[axis](j)*normal[axis](j)>0)
        orientations.add(axis+Math.sign(normal[axis](j)))
      }
      assert.equal(orientations.size,4)
    }
  }
})
