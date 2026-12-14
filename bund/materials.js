import * as T from 'three';

const N=256, TAU=Math.PI*2;
const texBank=new Map();
const matBank=new Map();
const fract=x=>x-Math.floor(x);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hash(x,y,s=0){
 let n=Math.imul(x|0,384521)+Math.imul(y|0,2131991)+s|0;
 n=Math.imul(n^(n>>>15),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295;
}
function noise(u,v,n,s=0){
 let x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),a=fract(x),b=fract(y);
 a=a*a*(3-2*a);b=b*b*(3-2*b);
 const H=(i,j)=>hash((i%n+n)%n,(j%n+n)%n,s);
 return (H(ix,iy)*(1-a)+H(ix+1,iy)*a)*(1-b)+(H(ix,iy+1)*(1-a)+H(ix+1,iy+1)*a)*b;
}
const specs={
 ashlar:{tile:[4.00,2.08],courses:4,bays:4,gap:[.012,.021],roughness:.83},
 limestone:{tile:[3.28,2.32],roughness:.86},
 granite:{tile:[3.2,2.2],courses:4,bays:3,gap:[.009,.012],roughness:.79},
 marble:{tile:[3.4,3.4],roughness:.55},
 brick:{tile:[2.48,1.46],courses:20,bays:8,gap:[.033,.067],roughness:.86},
 terracotta:{tile:[2.25,1.62],courses:14,bays:6,gap:[.027,.048],roughness:.76},
 copper:{tile:[2.8,2.8],roughness:.49},
 slate:{tile:[2.6,2.1],courses:8,bays:9,gap:[.043,.055],roughness:.77},
 glass:{tile:[2.4,7.2],roughness:.22},
 wood:{tile:[1.65,3.2],roughness:.62},
 metal:{tile:[2,2],roughness:.43},
};
function image(arr,name,srgb){
 const t=new T.DataTexture(arr,N,N,T.RGBAFormat);
 t.name=name;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
 t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;
 if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;
}
function texture(kind){
 if(texBank.has(kind))return texBank.get(kind);
 const spec=specs[kind], color=new Uint8Array(N*N*4),height=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,i=y*N+x;
  const n2=noise(u,v,4,25)-.5,n1=noise(u,v,15,71)-.5,n0=hash(x,y,31)-.5;
  let h=n1*.16+n0*.09, a=.948+n2*.065+n1*.065+n0*.042,t=[1,.996,.985];
  if(spec.courses){
   const py=v*spec.courses, iy=Math.floor(py);
   const running=kind==='brick'?(iy%2)*.5:(kind==='terracotta'||kind==='slate'?(iy%2)*.5:(iy%4)*.27);
   const px=u*spec.bays+running, ix=Math.floor(px);
   const [gx,gy]=spec.gap, fx=fract(px),fy=fract(py);
   const inset=Math.min(smooth(gx*.55,gx*1.4+ .014,Math.min(fx,1-fx)),smooth(gy*.55,gy*1.45+.013,Math.min(fy,1-fy)));
   const varCell=(hash((ix%spec.bays+spec.bays)%spec.bays,iy,19)-.5);
   h+=(inset-1)*(kind==='brick'?.9:.61);
   a+=varCell*(kind==='brick'?.19:.091)+(inset-1)*(kind==='brick'?-.026:.16);
   if(kind==='brick')t=[1,.975+varCell*.05,.931+varCell*.075];
   if(kind==='granite'){h+=n0*.23;a+=n0*.105;}
  }
  if(kind==='marble'){
   const phi=TAU*(u+v+noise(u,v,6,55)*.14+noise(u,v,15,49)*.045);
   const v0=Math.pow(.5+.5*Math.sin(phi*2),16), v1=Math.pow(.5+.5*Math.sin(phi*5),44);
   a=.98-v0*.175-v1*.053+n2*.047+n1*.021;h*=.065;t=[1,.989,.964];
  }
  if(kind==='limestone') {a+=n2*.039+n1*.017;h*=.29;}
  if(kind==='copper'){
   const moss=noise(u,v,6,64), seam=1-smooth(.003,.02,Math.min(fract(u*4),1-fract(u*4)));
   a=.88+moss*.105-seam*.08;t=[.88+moss*.09,.99, .92+moss*.05];h=seam*.36+n0*.08;
  }
  if(kind==='glass'){
   const pane=(.5+.5*Math.sin(TAU*(v+u*.02+1)))*.14, stripe=.52+.48*Math.sin(TAU*v+.25*Math.cos(u*TAU));
   a=.53+pane+stripe*.34+n1*.014;h=0;t=[.83+stripe*.15,.91+stripe*.09,1];
  }
  if(kind==='wood'){
   const grain=.5+.5*Math.sin(TAU*(u*18+.13*Math.sin(TAU*v)+noise(u,v,8,11)*.45));
   a=.91+grain*.065+n1*.04;h=grain*.30;t=[1,.934,.85];
  }
  if(kind==='metal'){a=.94+n1*.04+n0*.025;h*=.24;}
  height[i]=h;
  for(let k=0;k<3;k++)color[i*4+k]=Math.round(clamp(a*t[k],0,1)*255);color[i*4+3]=255;
 }
 const normal=new Uint8Array(N*N*4);
 const H=(x,y)=>height[((y+N)%N)*N+((x+N)%N)];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=(y*N+x)*4;
  const dx=(H(x-1,y)-H(x+1,y))*.49,dy=(H(x,y-1)-H(x,y+1))*.49;
  const r=1/Math.hypot(dx,dy,1);
  normal[i]=Math.round(127.5*(1+dx*r));normal[i+1]=Math.round(127.5*(1+dy*r));
  normal[i+2]=Math.round(127.5*(1+r));normal[i+3]=255;
 }
 const m={map:image(color,kind+'_albedo',true),normal:kind==='glass'?null:image(normal,kind+'_normal',false),spec};
 texBank.set(kind,m);return m;
}
export function kindFor(color,kind='stone'){
 if(kind!=='stone')return Object.hasOwn(specs,kind)?kind:'limestone';
 const c=new T.Color(color).getHex(T.SRGBColorSpace),r=c>>16,g=(c>>8)&255,b=c&255;
 if(r>g*1.26&&r>b*1.39&&r>=104&&g<157)return 'brick';
 if(g>r*1.12&&g>b*1.03&&g<=148)return 'copper';
 if((Math.max(r,g,b)-Math.min(r,g,b))<45&&r<141&&g<144&&b<153)return 'granite';
 return 'limestone';
}
export function heritageMaterial(color,kind='stone'){
 kind=kindFor(color,kind);
 const key=kind+'.'+color;
 if(matBank.has(key))return matBank.get(key);
 const t=texture(kind);
 const material=new T.MeshStandardMaterial({
  name:'Heritage '+kind+' '+new T.Color(color).getHexString(),
  color, map:t.map, roughness:t.spec.roughness,
  metalness:kind==='glass'?.33:kind==='metal'?.62:kind==='copper'?.33:.015,
  ...(t.normal?{normalMap:t.normal,normalScale:new T.Vector2(.63,.63)}:{}),
  ...(kind==='glass'?{envMapIntensity:.47,emissive:new T.Color(0x202826),emissiveIntensity:.21}:{})
 });
 material.userData={materialStudy:kind,textureScaleMetres:t.spec.tile};
 matBank.set(key,material);return material;
}
// Deterministic architectural units: joints maintain a real period through the facade.
// On sloping/curved faces, use dominant-axis projection only for isotropic materials.
export function metricUV(g,material,seed=0) {
 const pos=g.getAttribute('position'),n=g.getAttribute('normal'),scale=material.userData.textureScaleMetres;
 if(!pos||!scale)return;
 const uv=new Float32Array(pos.count*2);
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const ax=Math.abs(n?.getX(i)??0),ay=Math.abs(n?.getY(i)??0),az=Math.abs(n?.getZ(i)??1);
  const p=ax>az&&ax>=ay?z:x,q=ay>az&&ay>ax?z:y;
  uv[2*i]=p/scale[0]+seed*.071;uv[2*i+1]=q/scale[1]+seed*.133;
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2));
}
