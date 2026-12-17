import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import west from '../bund/data/bund-osm.json' with {type:'json'}
import join from '../bund/data/two-banks.json' with {type:'json'}
import {makeFrontline} from '../bund/facades.js'
import {memorialIds} from '../bund/memorial.js'
import {addHighrises,highriseHeights} from '../bund/highrise-detail.js'

test('Puxi skyline: no second skin on a heritage wing, Bund complex or seam fragment',()=>{
  const special=new Set([...makeFrontline(west).handled,...memorialIds])
  const rows=west.buildings.filter(b=>join.buildings[b.id]&&!special.has(b.id))
  const delegated=new Set(['w10726438','w325216963'])
  const expected=rows.filter(b=>b.height>=32&&!b.seamOf&&!delegated.has(b.id))
  const group=new T.Group()
  const ids=addHighrises(rows,group,{value:0})
  assert.deepEqual(ids,new Set(expected.map(b=>b.id)))
  assert.equal(ids.size,114)
  assert.ok(group.children.length<=36)
  assert.equal(new Set(group.children.map(m=>m.material)).size,1)
  const covered=new Map(),corrected=new Map()
  let triangles=0
  for(const m of group.children){
    for(const [id,name] of Object.entries(m.userData.highriseProfiles)){
      assert.ok(!covered.has(id),'multiple batches own '+id)
      covered.set(id,name)
    }
    const g=m.geometry
    const pos=g.attributes.position
    for(const {count,array} of Object.values(g.attributes)){
      assert.equal(count,pos.count)
      assert.ok(array.every(Number.isFinite),m.name)
    }
    assert.ok(g.index.array.every(i=>i<pos.count))
    triangles+=g.index.count/3
    if(m.userData.osm_id){
      g.computeBoundingBox()
      const roof=g.boundingBox.max.y,id=m.userData.osm_id
      assert.ok(Math.abs(roof-highriseHeights[id])<.001,id)
      assert.equal(g.boundingBox.min.y,0)
      corrected.set(id,roof)
    }
  }
  assert.deepEqual(new Set(covered.keys()),ids)
  assert.deepEqual(new Set(corrected.keys()),new Set(Object.keys(highriseHeights)))
  assert.ok(triangles<600000)
  assert.equal(highriseHeights.w488961017,76.7)
  assert.equal(highriseHeights.w378107140,126)
  assert.equal(highriseHeights.w232498681,49.98)
  assert.equal(highriseHeights.w446933545,76.5)
  if(process.env.HIGHRISE_LIST){
    for(const {id,name,height,heightSource,seamOf} of west.buildings.filter(b=>b.height>=32).sort((a,b)=>b.height-a.height)){
      console.log(id,name||'—',height,heightSource,'→',highriseHeights[id]??height,covered.get(id)??(seamOf?'seam':delegated.has(id)?'Bund Center':'heritage'))
    }
    console.log({triangles,batches:group.children.length})
  }
})
