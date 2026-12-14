import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { pearlSkin } from '../src/pearl-detail.js'
import { mkdir, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
globalThis.FileReader=class {
  readAsArrayBuffer(b){b.arrayBuffer().then(data=>{this.result=data;this.onloadend?.()})}
}
const skin=pearlSkin()
const scene=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url),'utf8'))
const [x,y]=scene.buildings.find(b=>b.id==='w40778038').xy
skin.position.set(x,0,-y)
const output=new URL('../local-export/',import.meta.url)
await mkdir(output,{recursive:true})
const bytes=await new GLTFExporter().parseAsync(skin,{binary:true})
await writeFile(new URL('Pearl-detail.glb',output),Buffer.from(bytes))
console.log(skin.position,skin.userData,bytes.byteLength)
