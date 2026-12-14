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
test('the center carriageway is not registered as a pedestrian floor',()=>{
  const [a,b]=view.nodes.slice(1,3)
  assert.equal(view.surface((a[0]+b[0])/2,(a[1]+b[1])/2,{h:2.95}),null)
})
