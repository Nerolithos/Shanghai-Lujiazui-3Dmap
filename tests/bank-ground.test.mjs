import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { bankFinish, bankLevels, mapFoundation } from '../src/bank-ground.js'
import { carveMetroGround } from '../src/metro-carve.js'
import { stations } from '../src/metro-route.js'

function source(){
  const model=new T.Group()
  const river=new T.Group();river.name='Huangpu_River__Water_ground_and_embankments';model.add(river)
  function part(name,color,map=null){
    const m=new T.Mesh(new T.BufferGeometry(),new T.MeshLambertMaterial({name,color,map}))
    river.add(m);return m
  }
  const map=new T.DataTexture()
  return {model,river,paving:part('UV • paver',0xffffff,map),
    road:part('UV • asphalt',0xefede9,new T.DataTexture()),
    old:['Ink • 3D484C','Ink • 576864','Ink • A78E6B'].map(s=>part(s,0x3d484c))}
}
test('western roads and ground share original GLB textures and world-space repeat',()=>{
  const {model,paving,road}=source()
  const finish=bankFinish(model)
  const a=finish.apply(new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)),'ground',-1100,4)
  const b=finish.apply(new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)),'asphalt',-1200,6)
  for(const [o,source,tile,dx,dz] of [[a,paving,11,-1100,4],[b,road,16,-1200,6]]){
    assert.equal(o.material.map,source.material.map)
    assert.ok(o.material.color.equals(source.material.color))
    const {uv,position}=o.geometry.attributes
    for(let i=0;i<uv.count;i++){
      assert.ok(Math.abs(uv.getX(i)-(position.getX(i)+dx)/tile)<1e-5)
      assert.ok(Math.abs(uv.getY(i)-(1+(position.getZ(i)+dz)/tile))<1e-5)
    }
  }
})
test('new continuous thinly inlaid base replaces only its three source primitives',()=>{
  const {model,river,old,paving}=source()
  const finish=bankFinish(model)
  assert.equal(finish.extendFrame(),true)
  assert.ok(old.every(o=>!o.parent))
  assert.equal(paving.parent,river)
  const bounds=[-2667,-1053,1096,1053]
  const site=mapFoundation(bounds,finish)
  const [bed,bottom,base,trim]=site.children
  assert.equal(bed.position.y,bankLevels.bed)
  assert.equal(bottom.position.y,bankLevels.bottom)
  base.geometry.computeBoundingBox();trim.geometry.computeBoundingBox()
  const {min,max}=base.geometry.boundingBox
  assert.deepEqual(min.toArray(),[-2667,bankLevels.bottom,-1053])
  assert.deepEqual(max.toArray(),[1096,bankLevels.bed,1053])
  assert.equal(base.geometry.attributes.position.count,24)
  assert.ok(Math.abs(trim.geometry.boundingBox.min.y-bankLevels.trimBottom)<1e-6)
  assert.ok(Math.abs(trim.geometry.boundingBox.max.y-bankLevels.trimTop)<1e-6)
  assert.ok(Math.abs(trim.geometry.boundingBox.min.x-(-2667-bankLevels.trimOverhang))<.001)
  assert.equal(bankFinish(new T.Group()).extendFrame(),false)
})
test('replacement bed remains cuttable in the underground metro stair bore',()=>{
  const finish=bankFinish()
  const scene=new T.Scene()
  const site=mapFoundation([-2667,-1053,1096,1053],finish)
  scene.add(site)
  const bed=site.getObjectByName('- / infrastructure'),before=bed.geometry
  const excavation=carveMetroGround(scene,stations)
  assert.equal(excavation.stats.meshes,1)
  assert.ok(excavation.stats.clipped>0)
  assert.notEqual(bed.geometry,before)
  assert.equal(bed.geometry.userData.metroCut,true)
})
