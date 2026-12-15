import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import data from '../bund/data/bund-osm.json' with {type:'json'}
import {buildFtc} from '../bund/ftc.js'

test('FTC faces Jiujiang Road and stays within the local geometry budget',()=>{
  const record=data.buildings.find(v=>v.id==='w380339956')
  assert.equal(record.tags['addr:housenumber'],'69')
  const group=buildFtc(record)
  const [a,b,,,c]=record.rings[0]
  for(const [x,z,pt] of [[-12.405,0,a],[12.405,0,c],[-12.405,-24.98,b]]){
    const p=group.localToWorld(new T.Vector3(x,0,z))
    assert.ok(Math.hypot(p.x-pt[0],p.z-pt[1])<.1)
  }
  const bounds=new T.Box3().setFromObject(group)
  assert.equal(bounds.max.y,32.5)
  assert.ok(bounds.min.y>=-.001)
  let triangles=0
  for(const mesh of group.children){
    const {position,normal,uv}=mesh.geometry.attributes
    for(const attr of [position,normal,uv])assert.ok(attr.array.every(Number.isFinite))
    triangles+=position.count/3
  }
  assert.ok(triangles<22000)
})
