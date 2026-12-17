// node --test tests/city25.test.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {Box3, PerspectiveCamera, Triangle} from 'three'
import {applyCity25,city25Entries,city25Ids,createCity25} from '../src/city25.js'
import {assembleMap,createWaterfront} from '../src/waterfront.js'
import {createGround} from '../src/geography.js'

const east=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)))
const west=createWaterfront({extraReplaced:city25Ids})
const source=assembleMap(east,west)
const records=applyCity25(source.buildings)
const ground=createGround({...source,buildings:records})
const district=createCity25(records)
const db=new Map(records.map(r=>[r.id,r]))
const base=new Map(source.buildings.map(r=>[r.id,r]))

test('25 registered landmark exteriors, no duplicate or detached parcels',()=>{
  assert.equal(city25Ids.size,25)
  assert.equal(district.stats.items.length,25)
  assert.equal(district.selections.size,25)
  assert.equal(records.length,source.buildings.length)
  assert.equal(new Set(city25Entries.map(e=>e.build)).size,25)
  for(const {id,name,aliases,sources} of city25Entries){
    const old=base.get(id),b=db.get(id)
    assert.ok(b&&!b.partOf,name)
    assert.equal(b.name,name)
    assert.ok(aliases.every(a=>b.aliases.includes(a)))
    assert.ok(sources.length>=2&&sources.every(s=>new URL(s).protocol==='https:'))
    assert.equal(b.outline,old.outline)
    assert.equal(b.xy,old.xy)
    assert.ok(district.replaced.has(id))
    for(const part of b.part_ids||[])assert.ok(district.replaced.has(part))
    const pick=district.selections.get(id),box=new Box3().setFromObject(pick)
    assert.equal(pick.userData.osm_id,id)
    assert.ok(box.min.y>=-.2&&box.min.y<=.21,name+' grade')
    assert.ok(Math.abs(box.max.y-b.height_m)<.8,name+' roof: '+box.max.y+' / '+b.height_m)
    assert.ok(box.min.x<=b.xy[0]&&box.max.x>=b.xy[0]&&box.min.z<=-b.xy[1]&&box.max.z>=-b.xy[1],name+' anchor')
    const [x,n]=b.xy
    const hit=b.outline.some(([u,v])=>{
      const px=.97*u+.03*x, pn=.97*v+.03*n
      return ground.blocked(px,pn,1)&&!ground.blocked(px,pn,1,id)
    })
    assert.ok(hit,name+' walk collision')
  }
})
test('reference corrections affect both metadata and volume without changing OSM source',()=>{
  for(const [id,before,after] of [['w965004738',37,99.4],['w166127743',191,120],['w499430063',256,249.99]]){
    assert.equal(base.get(id).height_m,before)
    assert.equal(db.get(id).height_m,after)
    assert.equal(db.get(id).height_source,'documented')
  }
})
test('the complete indexed geometry is finite, compact, UV-mapped, nondegenerate',()=>{
  const tri=new Triangle()
  for(const [id,model] of district.selections){
    for(const {geometry:g} of model.children){
      const attr=g.attributes
      const count=attr.position.count
      assert.ok(count>0)
      for(const a of ['uv','normal','color','alloy','position']){
        assert.equal(attr[a].count,count)
        assert.ok(attr[a].array.every(Number.isFinite),id+' '+a)
      }
      assert.ok(attr.color.array instanceof Uint8Array)
      assert.ok(attr.normal.array instanceof Int8Array)
      assert.equal(g.index.count%3,0)
      for(let i=0;i<g.index.count;i+=3){
        tri.a.fromBufferAttribute(attr.position,g.index.getX(i))
        tri.b.fromBufferAttribute(attr.position,g.index.getX(i+1))
        tri.c.fromBufferAttribute(attr.position,g.index.getX(i+2))
        if(!(tri.getArea()>1e-9))assert.fail(id+' invalid face '+i)
      }
    }
  }
})
test('Puxi relief stays in atlas; Pudong keeps the envelope-based fade',()=>{
  const camera=new PerspectiveCamera()
  const {stats,root,update}=district
  assert.ok(stats.baseDraws<=9&&stats.baseTriangles<64000&&stats.detailTriangles<260000)
  camera.position.set(0,3200,0)
  update(camera)
  const west=city25Entries.filter(e=>['Bund','Yuyuan','Suzhou Creek'].includes(e.tile))
  assert.equal(stats.activeDetails,west.length)
  assert.equal(stats.activeTriangles,stats.items.filter(m=>west.some(e=>e.id===m.id)).reduce((sum,m)=>sum+m.relief,0))
  assert.equal(root.children.filter(o=>o.visible).length,stats.baseDraws+west.length)
  for(const {name} of west)assert.ok(root.getObjectByName(name+' · close relief').visible)
  for(const {id,name} of city25Entries){
    const b=db.get(id)
    const detail=root.getObjectByName(name+' · close relief')
    assert.ok(detail)
    for(const alt of [1.7,b.height_m*.5,b.height_m+2]){
      camera.position.set(b.xy[0],alt,-b.xy[1])
      update(camera,1,22)
      assert.ok(detail.visible,name+' height '+alt)
    }
  }
  const item=db.get('w499430063')
  const trim=root.getObjectByName(item.name+' · close relief')
  const s={uniforms:{},vertexShader:'#include <color_vertex>',fragmentShader:'#include <color_fragment>'}
  trim.material.onBeforeCompile(s)
  const fade=s.uniforms.cBlend,clock=s.uniforms.cClock
  let prev=1,samples=0
  for(let d=0;d<=800;d+=3){
    camera.position.set(item.xy[0]+d,2,-item.xy[1])
    update(camera,1,20.4)
    const f=fade.value
    assert.ok(f<=prev&&prev-f<.035)
    if(f>0&&f<1)samples++
    prev=f
  }
  assert.ok(samples>20&&!trim.visible)
  assert.ok(clock.value.y>.9)
  update(camera,1,.5)
  assert.equal(clock.value.y,0)
})
