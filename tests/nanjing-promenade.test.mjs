import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Box3, PerspectiveCamera, Triangle } from 'three'
import { assembleMap, createWaterfront } from '../src/waterfront.js'
import { createGround } from '../src/geography.js'
import { createIndex } from '../src/search-index.js'
import { applyPromenade, createPromenade, promenadeEntries, promenadeIds } from '../src/nanjing-promenade.js'
import { WALK_PAVING_Y, promenadeRoadIds } from '../src/nanjing-surface.js'

const east=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)));
const west=createWaterfront({extraReplaced:promenadeIds}),source=assembleMap(east,west);
const map={...source,buildings:applyPromenade(source.buildings)};
const view=createPromenade(map),from=new Map(source.buildings.map(b=>[b.id,b]));
const search=createIndex(map),walk=createGround(map);

test('four independently built department stores and the separately registered Art Deco annex',()=>{
  assert.equal(promenadeIds.size,5);
  assert.equal(view.selections.size,5);
  assert.equal(view.replaced.size,5)
  assert.equal(new Set(promenadeEntries.map(e=>e.build)).size,5)
  assert.equal(map.buildings.length,source.buildings.length)
  for(const e of promenadeEntries){
    const m=map.buildings.find(x=>x.id===e.id),o=from.get(e.id);
    assert.ok(m&&!m.partOf)
    assert.strictEqual(m.outline,o.outline)
    assert.strictEqual(m.xy,o.xy)
    assert.equal(m.address,e.address)
    assert.equal(m.year,e.year)
    assert.ok(e.refs.length>=3&&e.refs.every(u=>u.startsWith('https://')))
    assert.equal(search.search(e.name)[0].id,e.id)
    const item=view.selections.get(e.id)
    assert.equal(item.userData.buildingId,e.id);
    const box=new Box3().setFromObject(item)
    assert.ok(box.min.y>.10&&box.min.y<.20,e.id+' grade '+box.min.y)
    assert.ok(Math.abs(box.max.y-m.height_m)<(e.id==='w490270437'?2.3:.6),e.id+' height '+box.max.y)
    assert.ok(walk.blocked(...m.xy,1.9),e.id+' street collision')
    assert.ok(view.stats.items.find(q=>q.id===e.id).detail>2000)
  }
})
test('Bund to Middle Xizang Road keeps a navigable promenade and leaves vehicle crossings open',()=>{
 const {plan}=view
 assert.deepEqual(plan.items.map(r=>r.id),promenadeRoadIds)
 const rounded=plan.items.reduce((s,x)=>s+x.length,0)
 assert.ok(rounded>1490&&rounded<1590)
 const old=plan.items.find(p=>p.west)
 assert.ok(old.length>1000&&old.length<1090)
 assert.ok(old.cuts.length>=4)
 assert.ok(old.sections.length>=4)
 for(const p of plan.items){
   for(const part of p.sections){
     assert.ok(!p.cuts.some(c=>part[0].d<c.end-.001&&part.at(-1).d>c.start+.001))
     for(const q of part){
       assert.ok(walk.walkable(...q.p),p.id+' foot clearance');
       assert.ok(q.left>2.6&&q.right>2.6,p.id+' half-width');
       if(p.west)assert.ok(q.center>=0&&q.left+q.right>=16)
     }
   }
 }
 assert.ok(plan.posts.length>=48&&plan.posts.length<75)
 assert.ok(plan.benches.length>=24&&plan.stones.length>=46)
 for(const p of [...plan.posts,...plan.benches,...plan.bins,...plan.stones])assert.ok(walk.walkable(...p.xy));
 const end=old.sections.at(-1).at(-1).p;
 assert.ok(walk.walkable(...end)&&end[0]<-2880)
 for(const title of ['南京东路','南京路步行街'])assert.equal(search.search(title)[0].kind,'road')
})
test('all authored exteriors and street geometry are finite and nondegenerate',()=>{
 const surface=view.root.getObjectByName('南京东路 · 两段铺装与街具');
 const tri=new Triangle()
 for(const model of [...view.selections.values(),surface]){
   for(const node of model.children){
     const g=node.geometry,points=g.getAttribute('position')
     assert.ok(points.count>0&&g.index.count%3===0,node.name)
     assert.ok(points.array.every(Number.isFinite))
     for(let i=0;i<g.index.count;i+=3){
       tri.a.fromBufferAttribute(points,g.index.getX(i))
       tri.b.fromBufferAttribute(points,g.index.getX(i+1))
       tri.c.fromBufferAttribute(points,g.index.getX(i+2))
       assert.ok(tri.getArea()>1e-9,node.name+' degenerate '+i);
       if(node.name==='南京路金带 – 1999'||node.name==='南京东路东拓 – 2020')
         assert.ok(Math.abs(tri.a.y-WALK_PAVING_Y)<.0001);
     }
   }
 }
})
test('promenade building relief stays identical in street and atlas views',()=>{
 const camera=new PerspectiveCamera(),{stats}=view
 assert.ok(stats.baseTriangles<149000)
 assert.ok(stats.detailTriangles<124000)
 assert.ok(stats.pavementTriangles<10000&&stats.streetTriangles<29000)
 camera.position.set(0,4600,0);view.update(camera,0,14)
 assert.equal(stats.activeDetails,5);assert.equal(stats.activeTriangles,stats.detailTriangles)
 const glow=view.root.getObjectByName('南京路 · 背景暖光罩');
 assert.equal(glow.visible,false)
 const wing=map.buildings.find(o=>o.id==='w51317420')
 const detail=view.root.getObjectByName(wing.name+' · 彩釉与石材窗饰')
 const shader={uniforms:{},vertexShader:'#include <color_vertex>',fragmentShader:'#include <color_fragment>'};
 detail.material.onBeforeCompile(shader);
 for(const d of [0,90,177,280,700,1700]){
   camera.position.set(wing.xy[0]+d,1.9,-wing.xy[1])
   view.update(camera,1,20.3)
   assert.equal(shader.uniforms.cBlend.value,1);
   assert.ok(detail.visible);
 }
})
