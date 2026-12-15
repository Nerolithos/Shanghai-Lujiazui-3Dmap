import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import {southEntries} from '../bund/puxi-south63.js'
import west from '../bund/data/bund-osm.json' with {type:'json'}
import join from '../bund/data/two-banks.json' with {type:'json'}
test('South: five separate OSM buildings, bounded geometry, authored crest heights',()=>{
  assert.equal(new Set(southEntries.map(e=>e.id)).size,5)
  for(const e of southEntries){
    const b=west.buildings.find(b=>b.id===e.id)
    assert.ok(join.buildings[b.id])
    const g=e.build(b,{night:{value:0}}),bounds=new Box3().setFromObject(g)
    assert.ok(Math.abs(bounds.max.y-e.height)<.025,e.name)
    assert.ok(bounds.min.y>=0)
    assert.ok(g.children.length<=4)
    for(const m of g.children){
      for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
    }
    for(const [i,k] of ['x','z'].entries()){
      const v=b.rings[0].map(a=>a[i])
      assert.ok(bounds.min[k]>=Math.min(...v)-3&&bounds.max[k]<=Math.max(...v)+3,e.name)
    }
  }
})
test('Cotton exchange: glazing must follow all three long street edges, not their mirror images',()=>{
  const entry=southEntries.find(e=>e.key==='exchange')
  const record=west.buildings.find(b=>b.id===entry.id)
  const group=entry.build(record)
  const vertices=group.children.find(m=>m.material.userData.materialStudy==='glass').geometry.attributes.position
  for(const i of [0,1,2,8]){
    const [x,z]=record.rings[0][i], [a,b]=record.rings[0][i+1]
    const length=Math.hypot(a-x,b-z),u=(a-x)/length,v=(b-z)/length
    const bays=new Set()
    for(let j=0;j<vertices.count;j++){
      const dx=vertices.getX(j)+group.position.x-x,dz=vertices.getZ(j)+group.position.z-z
      const normal=dx*v-dz*u, t=(dx*u+dz*v)/length
      if(normal>.1&&normal<.3&&t>=0&&t<1)bays.add(Math.floor(t*5))
    }
    assert.equal(bays.size,5,'edge '+i)
  }
})
