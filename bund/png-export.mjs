import {deflateSync} from 'node:zlib';
const tab=new Uint32Array(256).map((_,n)=>{
 for(let b=0;b<8;b++)n=(n&1?0xedb88320:0)^(n>>>1);
 return n>>>0;
});
function chunk(type,data){
 const key=Buffer.from(type),b=Buffer.alloc(8+data.length+4);
 b.writeUInt32BE(data.length,0);key.copy(b,4);data.copy(b,8);
 let c=0xffffffff;for(let i=4;i<b.length-4;i++)c=tab[(c^b[i])&255]^(c>>>8);
 b.writeUInt32BE((c^0xffffffff)>>>0,b.length-4);return b;
}
function png(data,w,h){
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;
 const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
 const stride=w*4,raw=Buffer.alloc((stride+1)*h);
 for(let y=0;y<h;y++)bytes.copy(raw,y*(stride+1)+1,y*stride,(y+1)*stride);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),
  chunk('IDAT',deflateSync(raw,{level:6})),chunk('IEND',Buffer.alloc(0))]);
}
// GLTFExporter consumes the original RGBA DataTextures. No browser or external
// image processor is needed to bake their PNG bytes into the binary GLB.
globalThis.ImageData ??= class {
 constructor(data,width,height){Object.assign(this,{data,width,height});}
};
globalThis.OffscreenCanvas ??= class {
 constructor(width,height){this.width=width;this.height=height;}
 getContext(type){
  if(type!=='2d')throw Error('Unsupported canvas context for GLB export');
  return {
   putImageData:(image)=>{this.data=image.data;},
   drawImage:(image,x,y,w,h)=>{
    if(!image.data||w!==image.width||h!==image.height||x||y)throw Error('This build only exports original-size RGBA surfaces');
    this.data=new Uint8ClampedArray(image.data);
   },
   getImageData:()=>new ImageData(this.data,this.width,this.height),
   translate(){},scale(){},
  };
 }
 convertToBlob(){
  if(!this.data)throw Error('Expected an RGBA DataTexture');
  return Promise.resolve(new Blob([png(this.data,this.width,this.height)],{type:'image/png'}));
 }
};
