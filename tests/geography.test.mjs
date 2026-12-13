import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera,Vector3} from 'three'
import {createGround,sites,origin,atlasView} from '../src/geography.js'
import {sunPosition} from '../src/light.js'

const map=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)))
const ground=createGround(map)
test('street spawn and movement stay outside water and building footprints',()=>{
  assert.ok(ground.walkable(origin.x,origin.y))
  for(let i=1;i<9;i++) assert.ok(ground.walkable(origin.x,origin.y+i))
  assert.ok(!ground.walkable(-700,-380))
  assert.ok(!ground.walkable(-1250,280))
  for(const s of Object.values(sites)) {
    const building=map.buildings.find(b=>b.id===s.id)
    assert.ok(building)
    for(const [,h] of s.levels)assert.ok(h<building.height_m)
    const p=ground.nearest(...building.xy)
    assert.ok(ground.walkable(...p))
  }
  assert.ok(!ground.walkable(...map.buildings.find(b=>b.id===sites.tower.id).xy))
})
test('east sunrise, south noon, west sunset',()=>{
  assert.ok(sunPosition(6).x>.99)
  assert.ok(sunPosition(12).z>.5 && sunPosition(12).y>.8)
  assert.ok(sunPosition(18).x<-.99)
  assert.ok(sunPosition(0).y<0)
})
test('all four GIS corners fit the atlas on landscape and portrait screens',()=>{
  for(const aspect of [393/852,375/812,1,16/9,4/3,1.60]) {
    const {yaw,pitch,fov,distance,center}=atlasView(map.bounds,aspect)
    const camera=new PerspectiveCamera(fov,aspect,1.8,6750)
    camera.rotation.set(pitch*Math.PI/180,-yaw*Math.PI/180,0,'YXZ')
    camera.position.set(0,0,distance).applyQuaternion(camera.quaternion).add(new Vector3(...center))
    camera.updateMatrixWorld()
    for(const x of [map.bounds[0],map.bounds[2]])for(const y of [map.bounds[1],map.bounds[3]]) {
      const point=new Vector3(x,0,-y).project(camera)
      assert.ok(Math.abs(point.x)<.92 && Math.abs(point.y)<.78 && point.z<1)
    }
  }
})
