import assert from 'node:assert/strict'
import test from 'node:test'
import {minimapProjection} from '../src/minimap-projection.js'

test('expanded map shares the same scale for east–west and north–south',()=>{
  const [l,s,r,n]=[-3474,-1051,832,1056]
  const p=minimapProjection([l,s,r,n])
  assert.ok(Math.abs(p.X(l+1000)-p.X(l) - (p.Y(n-1000)-p.Y(n)))<1e-10)
  assert.ok(p.Y(n)>=0 && p.Y(s)<=p.height)
  assert.equal(p.X(l),0)
  assert.equal(p.X(r),p.width)
  for(const [x,y] of [[l,s],[r,n],[-2900,123],[0,0]]){
    const [a,b]=p.at(p.X(x),p.Y(y))
    assert.ok(Math.hypot(a-x,b-y)<1e-9)
  }
})
