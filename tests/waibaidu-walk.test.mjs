import test from 'node:test'
import assert from 'node:assert/strict'
import west from '../bund/data/bund-osm.json' with {type:'json'}
import {createWaibaiduWalk} from '../src/waibaidu-walk.js'

const ids=['w27498117','w144960887','w144968539']
const view=createWaibaiduWalk({roads:west.roads.filter(r=>ids.includes(r.id)).map(r=>({...r,points:r.line.map(([x,z])=>[x,-z])}))})
test('two historic bridge walks join the approach ramps in both directions',()=>{
  for(const side of [-1,1])for(const reverse of [false,true]){
    const lerp=(a,b,t)=>a+(b-a)*t
    let prior=null
    for(const i of reverse?[2,1,0]:[0,1,2]){
      const [a,b]=[view.nodes[i],view.nodes[i+1]]
      for(let j=0;j<=1200;j++){
        const t=reverse?1-j/1200:j/1200
        const [c,d]=[view.limits[i],view.limits[i+1]]
        const q=.5*(lerp(c[0],d[0],t)+lerp(c[1],d[1],t))*side
        const [nx,ny]=view.normal
        const step=view.surface(lerp(a[0],b[0],t)+q*nx,lerp(a[1],b[1],t)+q*ny,prior)
        assert.ok(step,`miss: side ${side} approach ${i} sample ${j}`)
        assert.ok(Math.abs(step.h-lerp(view.heights[i],view.heights[i+1],t))<1e-6)
        prior=step
      }
    }
    assert.ok(Math.abs(prior.h-.18)<1e-6)
  }
})
test('deck spawn is explicit; no ground snap, truss crossings or rail fallback',()=>{
  const [a,b]=view.nodes.slice(1,3)
  const at=d=>a.map((v,k)=>(v+b[k])/2+d*view.normal[k])
  assert.equal(view.spawn(...at(0)).h,2.8)
  assert.equal(view.surface(...at(0),null),null)
  for(const side of [-1,1]){
    for(const q of [5.65,6.096,6.4,9.86]){
      assert.equal(view.spawn(...at(side*q)),null)
      assert.equal(view.obstructs(...at(side*q)),true)
    }
    assert.equal(view.spawn(...at(8*side)).h,2.95)
    assert.equal(view.obstructs(...at(11*side)),false)
  }
})
