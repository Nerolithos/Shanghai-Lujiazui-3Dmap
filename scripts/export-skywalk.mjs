import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { buildSkywalk } from '../src/skywalk.js'
globalThis.FileReader=class {
  readAsArrayBuffer(blob){blob.arrayBuffer().then(x=>{this.result=x;this.onloadend?.()}).catch(e=>this.onerror?.(e))}
}
const map=JSON.parse(await readFile(new URL('../assets/provenance.json',import.meta.url),'utf8'))
const model=buildSkywalk(map)
const dest=new URL('../local-export/',import.meta.url)
await mkdir(dest,{recursive:true})
const glb=await new GLTFExporter().parseAsync(model,{binary:true})
await writeFile(new URL('Pudong-skywalk.glb',dest),Buffer.from(glb))
console.log('Pudong skywalk replacement:',glb.byteLength,'bytes')
