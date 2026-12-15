import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import data from '../assets/provenance.json' with {type:'json'}
import {createPudongLandmarks,applyPudongLandmarkHeights,pudongLandmarks,twelvePudongLandmarks} from '../src/pudong-landmarks.js'
import {createIndex} from '../src/search-index.js'

const river=data.water.find(w=>w.class==='river').outline
function pointToSeg(p,a,b) {
  const dx=b[0]-a[0],dy=b[1]-a[1],dot=(p[0]-a[0])*dx+(p[1]-a[1])*dy
  const t=Math.max(0,Math.min(1,dot/(dx*dx+dy*dy||1)))
  return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
}
function shore(record) {
  const shape=record.outline
  let d=Infinity
  for(let i=0;i<river.length;i++)for(let j=0;j<shape.length;j++){
    const a=river[i],b=river[(i+1)%river.length],p=shape[j],q=shape[(j+1)%shape.length]
    d=Math.min(d,pointToSeg(a,p,q),pointToSeg(p,a,b),pointToSeg(b,p,q),pointToSeg(q,a,b))
  }
  return d
}
test('twelve waterfront-first Pudong buildings replace generic shells but preserve OSM identity',()=>{
  const add=twelvePudongLandmarks
  assert.equal(add.length,12)
  assert.equal(pudongLandmarks.length,28)
  assert.equal(new Set(pudongLandmarks.map(x=>x.id)).size,28)
  const original=new Map(data.buildings.map(r=>[r.id,r]))
  const records=applyPudongLandmarkHeights(data.buildings)
  const byId=new Map(records.map(r=>[r.id,r]))
  const index=createIndex({...data,buildings:records})
  const result=createPudongLandmarks(records)
  let t=0,m=0
  for(const entry of add){
    const {id,name}=entry,r=byId.get(id),old=original.get(id),b=result.selections.get(id)
    assert.ok(b?.isObject3D,name)
    assert.ok(result.replaced.has(id),name)
    for(const part of old.part_ids)assert.ok(result.replaced.has(part),name+' part '+part)
    assert.equal(index.search(name,1)[0]?.id,id,name)
    assert.equal(r.outline,old.outline,'untouched footprint')
    assert.equal(r.xy,old.xy,'untouched anchor')
    assert.ok(r.sources?.length,name+' source')
    assert.ok(!old.clipped,name+' no cropped high-rises')
    assert.ok(old.height_m>=75,name+' height selection floor')
    const d=shore(old)
    assert.ok(d<320,name+' '+d)
    const box=new Box3().setFromObject(b,true)
    assert.ok(!box.isEmpty(),name)
    assert.ok(box.min.y>=-1.1,name+' below ground '+box.min.y)
    assert.ok(Math.abs(box.max.y-r.height_m)<Math.max(9,r.height_m*.22),name+' top vs study height '+box.max.y+'/'+r.height_m)
    assert.ok(box.distanceToPoint(new Vector3(r.xy[0],1.83,-r.xy[1]))<42,name+' offset')
    b.traverse(o=>{
      if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),name+' nonfinite vertices')
    })
    const model=result.stats.find(o=>o.id===id)
    assert.ok(model.triangles>1000&&model.meshes>0,name+' independent detail count')
    t+=model.triangles;m+=model.meshes
    console.log(name,id,Math.round(d)+'m from river',model.meshes+' draws',model.triangles+' triangles')
  }
  assert.ok(t<650000,t+' triangles')
  assert.ok(m<100,m+' draws')
  result.update(0,14);result.update(1,21);result.update(1,1);result.update(0,8)
  assert.equal(result.viewAnchors.size,3)
  console.log('East-bank total:',t,'triangles;',m,'drawable objects before culling.')
})
