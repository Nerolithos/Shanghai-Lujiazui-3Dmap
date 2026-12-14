// Export the eleven authored street models, individually named and in metres.
// The runtime's traffic animation, contact shadows and night uniforms remain web features.
import * as T from 'three'
import {mkdir,writeFile} from 'node:fs/promises'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {createFleetTemplates} from '../src/fleet-templates.js'
import {splitFleetDetail} from '../src/fleet-finish.js'

globalThis.FileReader=class{
  readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.()}).catch(e=>this.onerror?.(e))}
}
const scene=new T.Scene()
scene.name='Shanghai street fleet · metres, +X forward'
const paint=new T.MeshStandardMaterial({name:'Body and cabin · vertex finishes',vertexColors:true,roughness:.38,metalness:.13})
const windscreen=new T.MeshStandardMaterial({name:'Tinted vehicle glass',vertexColors:true,transparent:true,opacity:.34,depthWrite:false,roughness:.19,metalness:.12})
for(const [i,p] of createFleetTemplates().entries()){
  const model=new T.Group()
  model.name=p.key
  model.position.set(Math.floor(i/4)*16,0,(i%4-1.5)*5)
  model.userData={vehicle:p.kind,lengthMeters:p.length,widthMeters:p.width}
  const {body,windows}=splitFleetDetail(T,p.detailGeometry??p.geometry)
  for(const [geometry,mat] of [[body,paint],[windows,windscreen]]){
    if(!geometry)continue
    const mesh=new T.Mesh(geometry,mat)
    mesh.name=mat.name
    model.add(mesh)
  }
  scene.add(model)
}
const result=await new GLTFExporter().parseAsync(scene,{binary:true})
const dir=new URL('../local-export/',import.meta.url)
await mkdir(dir,{recursive:true})
await writeFile(new URL('./Shanghai-Fleet.glb',dir),Buffer.from(result))
console.log('Shanghai-Fleet.glb',scene.children.length,'original street models;',result.byteLength,'bytes')
