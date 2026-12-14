import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createStreetLamps} from '../src/street-lamps.js'

test('every GLB street standard has its own aligned diffuser, glow and light pool',async()=>{
  const b=readFileSync(new URL('../assets/Lujiazui.glb',import.meta.url))
  const n=b.readUInt32LE(12),json=JSON.parse(b.toString('utf8',20,20+n))
  json.scenes=[{nodes:json.nodes.flatMap((node,i)=>/striping/i.test(node.name)?[i]:[])}]
  json.scene=0
  const data=Buffer.from(JSON.stringify(json))
  const subset=Buffer.concat([b.subarray(0,20),data,Buffer.alloc((4-data.length%4)%4,32),b.subarray(20+n)])
  subset.writeUInt32LE(subset.length,8);subset.writeUInt32LE(subset.length-b.length+n,12)
  const {scene:model}=await new GLTFLoader().parseAsync(subset.buffer.slice(subset.byteOffset,subset.byteOffset+subset.byteLength),'')
  model.updateMatrixWorld(true)
  let poles=0
  model.traverse(m=>{if(m.material?.name.endsWith('728184'))poles+=m.geometry.attributes.position.count/20})
  const lights=createStreetLamps(new T.Scene(),model)
  assert.equal(poles,1016)
  assert.equal(lights.count,poles)
  lights.update(1)
  assert.ok(lights.group.visible)
  assert.equal(lights.group.children.length,3)
  const m=new T.Matrix4()
  for(const mesh of lights.group.children) {
    assert.equal(mesh.count,poles)
    for(let i=0;i<poles;i++){
      mesh.getMatrixAt(i,m)
      assert.ok(m.elements.every(Number.isFinite))
      const height=m.elements[13]
      assert.ok([.252,6.73,8.93].some(h=>Math.abs(height-h)<.02))
    }
  }
  lights.update(0)
  assert.equal(lights.group.visible,false)
})
