import "./png-export.mjs";
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createContext} from './map.js';
import {makeFrontline} from './facades.js';

globalThis.FileReader=class {
 readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.()}).catch(err=>this.onerror?.(err));}
 readAsDataURL(blob){blob.arrayBuffer().then(result=>{this.result='data:'+blob.type+';base64,'+Buffer.from(result).toString('base64');this.onloadend?.()}).catch(err=>this.onerror?.(err));}
};
const data=JSON.parse(await readFile(new URL('./data/bund-osm.json',import.meta.url),'utf8'));
const f=makeFrontline(data);
const map=createContext(data,{skip:new Set(Array.from(f.handled||[],String)),frontline:f.group,preview:false});
const target=new URL('./assets/',import.meta.url);await mkdir(target,{recursive:true});
const result=await new GLTFExporter().parseAsync(map.group,{binary:true,onlyVisible:true, includeCustomExtensions:false, trs:false});
await writeFile(new URL('Bund.glb',target),Buffer.from(result));
console.log('Bund.glb',result.byteLength, 'bytes; editable scene groups exported.');
