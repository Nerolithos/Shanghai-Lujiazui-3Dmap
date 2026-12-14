// Produce an unbatched, individually editable west-bank GLB in the Lujiazui frame.
import '../bund/png-export.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { createWaterfront } from '../src/waterfront.js'

globalThis.FileReader=class {
  readAsArrayBuffer(blob){blob.arrayBuffer().then(x=>{this.result=x;this.onloadend?.()}).catch(e=>this.onerror?.(e))}
  readAsDataURL(blob){blob.arrayBuffer().then(x=>{this.result='data:'+blob.type+';base64,'+Buffer.from(x).toString('base64');this.onloadend?.()}).catch(e=>this.onerror?.(e))}
}
const {group,records}=createWaterfront()
const destination=new URL('../local-export/',import.meta.url)
await mkdir(destination,{recursive:true})
const glb=await new GLTFExporter().parseAsync(group,{binary:true,extras:true,onlyVisible:true})
await writeFile(new URL('Bund-in-Lujiazui-frame.glb',destination),Buffer.from(glb))
await writeFile(new URL('west-building-index.json',destination),JSON.stringify(records))
console.log('Aligned west bank:',records.length,'buildings,',glb.byteLength,'bytes')
