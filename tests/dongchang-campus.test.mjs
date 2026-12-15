import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import data from '../assets/provenance.json' with {type:'json'}
import { buildDongchangCampus } from '../src/dongchang-campus.js'

test('Qixia campus keeps school and annex selectable apart from the sports surfaces',()=>{
  const byId=new Map(data.buildings.map(r=>[r.id,r]))
  const model=buildDongchangCampus(byId.get('w1427522331'),byId)
  model.updateMatrixWorld(true)
  const sports=model.getObjectByName('Track · pitches · hoops')
  assert.ok(sports && sports.parent===model)
  assert.notEqual(model.selection,model.annexe)
  const bounds=new Box3().setFromObject(model)
  assert.ok(bounds.max.x<data.bounds[2])
  assert.ok(bounds.max.y<29 && bounds.max.y>26)
  assert.equal([...model.canopies.values()].flat().length,26)
  for(const mat of [...model.canopies.values()].flat()){
    assert.ok(mat.elements[12]+4<data.bounds[2])
    assert.ok(mat.determinant()>0)
  }
  const hit=(x,z,m)=>new Raycaster(new Vector3(x,40,z),new Vector3(0,-1,0)).intersectObject(m,true)[0]
  assert.ok(hit(1057,98.42,sports))
  assert.ok(!hit(1057,98.42,model.selection))
  assert.ok(hit(1055,37,model.annexe))
  assert.ok(hit(957,52,model.selection))
  assert.ok(!hit(968,79,model.selection),'central court is open')
  let tris=0
  model.traverse(o=>{
    if(!o.isMesh)return
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    tris+=o.geometry.index.count/3
  })
  assert.ok(tris<55000)
})
