import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCarTemplates} from '../src/car-models.js';

const cars=createCarTemplates();
test('passenger fleet has five distinct dimensions, keys and silhouettes',()=>{
  assert.equal(cars.length,5);
  assert.equal(new Set(cars.map(c=>c.key)).size,5);
  assert.equal(new Set(cars.map(c=>[c.length,c.width].join('/'))).size,5);
});
for(const c of cars)test(c.key+' LOD, road contact, panes and render attributes',()=>{
  for(const [g,budget] of [[c.geometry,350],[c.detailGeometry,3800]]){
    const {position,normal,color,finish,uv}=g.attributes;
    assert.equal(position.count%3,0);
    assert.ok(position.count/3<=budget);
    assert.ok(Math.abs(g.boundingBox.min.y)<1e-5);
    assert.ok(Math.abs(g.boundingBox.max.x-c.length/2)<(g===c.geometry?.07:.01));
    assert.ok(Math.abs(g.boundingBox.min.x+c.length/2)<(g===c.geometry?.07:.01));
    for(const a of [normal,color,finish,uv,position]){
      assert.equal(position.count,a.count);
      assert.ok(a.array.every(Number.isFinite));
    }
    assert.deepEqual([...new Set(finish.array)].sort(),[0,1,2,3,4]);
    let glass=0;
    for(let i=0;i<position.count;i+=3){
      assert.ok(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-5,'degenerate face '+i);
      if(finish.getX(i)===1){
        glass++;
        const u=j=>uv.getX(i+j)-uv.getX(i),v=j=>uv.getY(i+j)-uv.getY(i);
        assert.ok(Math.abs(u(1)*v(2)-u(2)*v(1))>0);
      }
    }
    assert.ok(glass>=16);
  }
  assert.ok(Math.abs(c.geometry.boundingBox.max.y-c.detailGeometry.boundingBox.max.y)<.02);
});
