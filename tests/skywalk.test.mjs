import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {skywalkNetwork,createSkywalk,buildSkywalk} from '../src/skywalk.js'
import {createGround} from '../src/geography.js'
import {Vector3,Raycaster} from 'three'
const map=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)))
const {lines,routes,hidden,trimmed}=skywalkNetwork(map),walk=createSkywalk(map,createGround(map))
const ring=lines.find(r=>r.id==='w48876367')
function* samples(r,d=0){
  for(const p of r.parts){
    const n=Math.ceil(p.len/.13)
    for(let j=0;j<=n;j++){
      const u=j*p.len/n
      yield [p.a[0]+u*p.v[0]+d*p.v[1],p.a[1]+u*p.v[1]-d*p.v[0]]
    }
  }
}
test('all original bridge paths represented, including 3 low links',()=>{
  assert.deepEqual(lines.map(r=>r.id),map.roads.filter(r=>r.bridge).map(r=>r.id))
  assert.equal(lines.filter(a=>a.h<2).length,3)
  const mesh=buildSkywalk(map)
  for(const m of mesh.children)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
  const ray=new Raycaster()
  for(const r of routes.filter(a=>!a.access&&(a.h<2||a===ring))){
    const {a,b}=r.parts[0]
    ray.set(new Vector3((a[0]+b[0])/2,r.h+.3,-(a[1]+b[1])/2),new Vector3(0,-1,0))
    assert.ok(ray.intersectObject(mesh).some(t=>Math.abs(t.point.y-r.h)<.02))
  }
})
test('all twelve 9 m stairs can be entered from grade',()=>{
  const stairs=lines.filter(r=>r.steps&&r.h===9)
  assert.equal(stairs.length,12)
  for(const r of stairs){
    const ok=[0,.15,-.15,.3,-.3,.5,-.5].some(d=>{
      let prior=false
      for(const xy of Array.from(samples(r,d)).reverse()){
        prior=walk.surface(...xy,prior)
        if(prior===null)return false
      }
      return prior?.h===9
    })
    assert.ok(ok,r.id)
  }
})
test('whole ring is walkable, curb blocks falls and street never snaps up',()=>{
  let prior={h:9},below=0,edges=0
  for(const p of samples(ring)){
    prior=walk.surface(...p,prior)
    assert.equal(prior?.h,9)
    const lower=walk.surface(...p,false)
    assert.ok(!lower)
    if(lower===false)below++
  }
  assert.ok(below>1000)
  for(const p of samples(ring,ring.half)){
    if(walk.surface(...p,prior)===null)edges++
  }
  assert.ok(edges>1800)
})

test('every retained endpoint meets a landing, street or actual map boundary',()=>{
  const ground=createGround(map)
  assert.equal(lines.length,68)
  assert.equal(trimmed.length,11)
  assert.deepEqual(hidden,['w448072318','w448072320','w448072322','w448072323'])
  assert.equal(routes.filter(r=>!r.access).length,64)
  // The original east-only sheet clips both ends of a small ferry walk.
  // The merged scene in skywalk-audit.mjs restores the two extensions.
  assert.equal(routes.filter(r=>r.access).length,75)
  let boundary=0
  for(const r of routes){
    if(r.closed)continue
    for(const end of [0,-1]){
      const p=r.pts.at(end)
      if(!ground.covered(...p)){boundary++;continue}
      if(r.steps&&end===-1){
        assert.equal(walk.surface(...p,false),false,r.id)
        continue
      }
      assert.ok(routes.some(q=>q!==r&&q.pts.some((t,i)=>
        Math.hypot(p[0]-t[0],p[1]-t[1])<.025&&Math.abs((q.steps&&i?q.middle?.h??.18:q.h)-r.h)<.025)),r.id)
    }
  }
  assert.equal(boundary,3)
})

test('bidirectional deck and flight sweeps plus actual top and bottom tread geometry',()=>{
  const ground=createGround(map)
  const decks=buildSkywalk(map).children.filter(m=>['Skywalk · dedbd2','Skywalk · a5927a'].includes(m.name))
  const ray=new Raycaster()
  for(const r of routes){
    const points=Array.from(samples(r)).filter(p=>ground.covered(...p))
    for(const dir of [1,-1]){
      let prior=r.steps&&dir===-1?false:{h:r.h}
      if(dir<0)points.reverse()
      for(const p of points){
        prior=walk.surface(...p,prior)
        assert.notEqual(prior,null,r.id+' '+p)
      }
      if(points.length&&r.steps){
        if(dir===1)assert.equal(prior,false,r.id)
        else assert.equal(prior.h,r.h,r.id)
      }
    }
    if(!r.steps)continue
    for(const [seg,s,h] of [[r.parts[0],.1,r.h],[r.parts.at(-1),r.parts.at(-1).len-.06,.18]]){
      const [x,y]=seg.a.map((v,i)=>v+s*seg.v[i])
      ray.set(new Vector3(x,h+.2,-y),new Vector3(0,-1,0))
      assert.ok(ray.intersectObjects(decks).some(t=>Math.abs(t.point.y-h)<.11),r.id+' '+h)
    }
  }
})
