import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import west from '../bund/data/bund-osm.json' with {type:'json'}
import {createWaibaidu} from '../bund/waibaidu.js'

const bridge=createWaibaidu(west.roads)
bridge.updateMatrixWorld(true)
const path=id=>west.roads.find(r=>r.id===id).line

test('two through trusses, finite geometry and bounded triangle cost',()=>{
  const {span,pitch,panels,crown,trussSpacing}=bridge.userData
  assert.equal(panels,11)
  assert.ok(Math.abs(span-pitch*panels)<1e-7)
  assert.equal(crown,9.144)
  assert.equal(trussSpacing,12.192)
  let count=0
  for(const mesh of bridge.children){
    const g=mesh.geometry
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    count+=g.index.count/3
  }
  assert.ok(count<50000)
  assert.ok(bridge.children.length<=5)
  const frame=bridge.children[1]
  const ray=new T.Raycaster()
  for(const [x,hit] of [[0,false],[-26,true],[26,true]]){
    const p=bridge.localToWorld(new T.Vector3(x,12,trussSpacing/2))
    ray.set(p,new T.Vector3(0,-1,0));ray.far=5
    assert.equal(ray.intersectObject(frame).length>0,hit)
  }
})

test('OSM approaches, lane and footboards meet expected heights on the real triangles',()=>{
  const [a,b]=path('w27498117'),nodes=[path('w144960887')[0],a,b,path('w144968539').at(-1)]
  const norm=new T.Vector2(a[1]-b[1],b[0]-a[0]).normalize()
  for(let i=0;i<3;i++)for(const t of [.12,.38,.69,.91])for(const k of [-1,0,1]){
    const mix=(a,b)=>a+(b-a)*t
    const p=new T.Vector2(...nodes[i]).lerp(new T.Vector2(...nodes[i+1]),t)
    const lateral=[6.78,8.16,8.16,6.78]
    p.addScaledVector(norm,k*mix(lateral[i],lateral[i+1]))
    const y=k?[.18,2.95,2.95,.18]:[.123,2.8,2.8,.123]
    const ray=new T.Raycaster(new T.Vector3(p.x,4,p.y),new T.Vector3(0,-1,0))
    const [first]=ray.intersectObject(bridge.children[0])
    assert.ok(first)
    assert.ok(Math.abs(first.point.y-mix(y[i],y[i+1]))<.03)
  }
})
