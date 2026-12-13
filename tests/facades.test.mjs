import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createFacades,LIMITS} from '../src/facades.js'

const database=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)))
// Preserve the original geometry, node transforms and UV layout. Node has
// no ImageBitmap, so omit only image references from the in-memory fixture.
async function sourceNodes(){
  const bytes=readFileSync(new URL('../assets/Lujiazui.glb',import.meta.url))
  const size=bytes.readUint32LE(12)
  const json=JSON.parse(bytes.toString('utf8',20,20+size))
  const ids=json.nodes.flatMap((n,i)=>n.extras?.osm_id?[i]:[])
  for(const m of json.materials) delete m.pbrMetallicRoughness?.baseColorTexture
  json.scenes=[{nodes:ids}];json.scene=0
  const data=Buffer.from(JSON.stringify(json))
  const padded=Math.ceil(data.length/4)*4
  const glb=Buffer.concat([bytes.subarray(0,20),data,Buffer.alloc(padded-data.length,32),bytes.subarray(20+size)])
  glb.writeUInt32LE(glb.length,8);glb.writeUInt32LE(padded,12)
  const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
  scene.updateMatrixWorld(true)
  return new Map(scene.children.map(o=>[o.userData.osm_id,o]))
}
const fixture=sourceNodes()
function snapshot(layer) {
  return layer.children.filter(m=>m.visible).map(m=>[
    m.name,m.count,m.instanceMatrix.array.slice(0,m.count*16),
    m.geometry.getAttribute('facadeTone').array.slice(0,m.count*4),
    m.geometry.getAttribute('layoutInfo')?.array.slice(0,m.count*4)
  ]).sort(([a],[b])=>a.localeCompare(b))
}
test('street kit aligns to real elevations, reuses instances and honours the walk-only budget',async t=>{
  const nodes=await fixture
  assert.equal(nodes.size,database.buildings.length)
  const camera=new THREE.PerspectiveCamera()
  const scene=new THREE.Scene()
  const kit=createFacades({scene,map:database,buildingNodes:nodes})
  const {layer,stats}=kit
  assert.equal(stats.cache,0)
  assert.ok(stats.buildings>370)
  const visit=(x,y)=>{camera.position.set(x,1.83,-y);kit.update(camera,0,'walk')}
  visit(105,-316)
  const first=snapshot(layer)
  assert.ok(stats.sash>0&&stats.ac>0&&stats.balcony>0)
  t.diagnostic(JSON.stringify({street:stats}))
  const refs=new Set(),variants=new Map()
  let maxTriangles=0,maxDraws=0,peak=0
  for(let x=-950;x<1060;x+=109)for(let y=-930;y<1050;y+=113){
    visit(x,y)
    let actual=0,draws=0
    for(const mesh of layer.children){
      if(!mesh.visible)continue
      const [kind,id]=mesh.name.split(' / ')
      if(!variants.has(kind))variants.set(kind,new Set())
      variants.get(kind).add(id)
      assert.ok(mesh.count>0 && mesh.count<=mesh.instanceMatrix.count)
      assert.ok(mesh.isInstancedMesh)
      actual+=mesh.geometry.index.count/3*mesh.count;draws++
      if(!refs.has(mesh)){
        refs.add(mesh)
        for(const key of ['position','normal','surface','uv','color'])
          assert.ok(mesh.geometry.attributes[key].array.every(Number.isFinite))
      }
    }
    assert.equal(actual,stats.triangles);assert.equal(draws,stats.draws)
    maxTriangles=Math.max(maxTriangles,actual);maxDraws=Math.max(maxDraws,draws)
    peak=Math.max(peak,stats.updateMs)
    assert.ok(actual<=LIMITS.triangles&&draws<=LIMITS.draws)
  }
  t.diagnostic(JSON.stringify({maxTriangles,maxDraws,peak,variants:Object.fromEntries([...variants].map(([k,v])=>[k,v.size]))}))
  for(const key of ['sash','balcony','ac'])assert.ok(variants.get(key).size>=10)
  assert.ok(variants.get('curtain').size>=5&&variants.get('plinth').size>=4)
  visit(105,-316);assert.deepEqual(snapshot(layer),first)
  const changes=stats.updates
  camera.rotation.y=Math.PI
  kit.update(camera,.95,'walk');assert.equal(stats.updates,changes)
  for(const mode of ['atlas','focus','tower','jinmao','swfc','pearl']){
    kit.update(camera,1,mode);assert.equal(stats.draws,0);assert.equal(layer.visible,false)
  }
  kit.update(camera,0,'walk');assert.deepEqual(snapshot(layer),first)
  kit.setEnabled(false);kit.update(camera);assert.equal(stats.draws,0)
  kit.setEnabled(true);kit.update(camera);assert.deepEqual(snapshot(layer),first)
  kit.dispose();kit.dispose();assert.equal(scene.children.length,0)
})

// Isolate a real stepped tower with copper office mullions. Move the eye
// from the north podium past both streaming radii, then retrace the path.
test('upper floors retain a coherent grid while fine details stream out',async ()=>{
  const buildingNodes=await fixture
  const map={buildings:database.buildings.filter(b=>b.id==='w525709287')}
  const kit=createFacades({scene:new THREE.Scene(),map,buildingNodes})
  const camera=new THREE.PerspectiveCamera()
  const visit=metres=>{
    camera.position.set(655,1.83,-27-metres)
    kit.update(camera,.4,'walk')
    assert.ok(kit.stats.triangles<=LIMITS.triangles)
  }
  visit(0)
  const first=snapshot(kit.layer)
  const panel=kit.layer.children.find(o=>o.name==='panel / 0')
  const fine=kit.layer.children.find(o=>o.name==='curtain / 3')
  assert.ok(panel && fine && panel.renderOrder<fine.renderOrder)
  assert.ok(panel.material.transparent && fine.material.transparent)
  assert.ok(panel.material.depthWrite && fine.material.depthWrite)
  assert.equal(panel.geometry.index.count,6) // two triangles per wall, not per floor
  const grid=panel.geometry.getAttribute('layoutInfo')
  const upper=Array.from({length:panel.count},(_,i)=>i)
    .find(i=>panel.instanceMatrix.array[i*16+5]>165)
  assert.ok(upper!==undefined)
  assert.equal(grid.getY(upper),47)
  assert.equal(grid.getZ(upper),3)
  const matrix=new THREE.Matrix4()
  let tallest=0
  for(let j=0;j<fine.count;j++){
    fine.getMatrixAt(j,matrix)
    tallest=Math.max(tallest,matrix.elements[13])
  }
  assert.ok(tallest>50) // the old hard cutoff was 45 m
  for(let m=1;m<=180;m++){
    visit(m)
    if(m<=100)assert.ok(kit.stats.panel>0)
    if(m>=80)assert.equal(kit.stats.curtain,0)
    if(m>=165)assert.equal(kit.stats.panel,0)
  }
  for(let m=179;m>=0;m--)visit(m)
  // Explicitly settle at the same rebuild centre to compare instance arrays.
  visit(200);visit(0)
  assert.deepEqual(snapshot(kit.layer),first)
  kit.dispose()
})
