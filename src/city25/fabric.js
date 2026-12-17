// A measured exterior is a set of authored sections, not an extrusion preset.
// Local plan is (east, south); positive yaw takes +Z towards +X.
// The tiny fabrication vocabulary below has no building-specific defaults.
import * as T from 'three'
const {sin,cos,PI,hypot}=Math
export const TAU=PI*2
export const GLASS=1, WALL=2, LAMP=3, BRICK=4, LIGHT=5, TILE=6, SIGN=7, METAL=8, GEM=9, SCREEN=10, PUNCHED=11, ROOF=12, TIMBER=13
export const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
export const radial=(x,z,r,n=24,d=r,a=0)=>Array.from({length:n},(_,i)=>[x+cos(i*TAU/n+a)*r,z+sin(i*TAU/n+a)*d])
export const loop=(r,fn)=>r.forEach((p,i)=>fn(p,r[(i+1)%r.length],i))
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export const xyz=([x,z],y)=>[x,y,z]
export function clean(points){
  const p=points.filter((v,i)=>hypot(v[0]-points[(i+1)%points.length][0],v[1]-points[(i+1)%points.length][1])>.001)
  let winding=0
  loop(p,([x,z],[X,Z])=>winding+=x*Z-z*X)
  return winding>0?p:p.reverse()
}
export const local=(record,angle=0)=>clean(record.outline.map(([x,y])=>{
  const u=x-record.xy[0],v=record.xy[1]-y
  return [u*cos(angle)-v*sin(angle),u*sin(angle)+v*cos(angle)]
}))
export function kit(record,atlas){
  const bins=Array.from({length:3},()=>({p:[],c:[],uv:[],k:[],ix:[]}))
  let bin=bins[0], pose=[record.xy[0],-record.xy[1],1,0]
  function frame(x,z,a,fn){
    const prev=pose,[X,Z,c,s]=pose
    pose=[X+c*x+s*z,Z-s*x+c*z,c*cos(a)-s*sin(a),c*sin(a)+s*cos(a)]
    fn();pose=prev
  }
  function detail(fn){
    const previous=bin;bin=bins[1];fn();bin=previous
  }
  function transparent(fn){
    const previous=bin;bin=bins[2];fn();bin=previous
  }
  function face(col,kind,points,uv){
    const {p,c,ix,k,uv:coords}=bin,base=p.length/3,[X,Z,C,S]=pose
    const r=col>>16,g=(col>>8)&255,b=col&255
    for(let i=0;i<points.length;i++){
      const [x,y,z]=points[i]
      p.push(X+C*x+S*z,y,Z-S*x+C*z);c.push(r,g,b);k.push(kind||0)
      coords.push(uv?.[i*2]??x+z,uv?.[i*2+1]??y)
    }
    ix.push(base,base+1,base+2)
    if(points.length===4)ix.push(base,base+2,base+3)
  }
  function cap(poly,y,col,kind=0,bottom=false){
    const v=poly.map(p=>new T.Vector2(...p))
    for(let a of T.ShapeUtils.triangulateShape(v,[])){
      if(!bottom)a.reverse()
      face(col,kind,a.map(i=>xyz(poly[i],y)))
    }
  }
  function skin(lo,hi,y,h,col,kind=0,pitch=4.25,start=0,bay=1.68){
    let u=0
    loop(lo,(a,b,i)=>{
      const t=(i+1)%lo.length
      const v=u+hypot(b[0]-a[0],b[1]-a[1])/bay,yy=(y-start)/pitch,hh=(h-start)/pitch
      face(typeof col==='function'?col(i):col,kind,[xyz(a,y),xyz(hi[i],h),xyz(hi[t],h),xyz(b,y)],[u,yy,u,hh,v,hh,v,yy])
      u=v
    })
  }
  function prism(poly,y,h,col,kind=0,pitch=4.25,start=y,bay=1.68,roofCol=col){
    skin(poly,poly,y,h,col,kind,pitch,start,bay)
    cap(poly,h,roofCol)
    if(y>.15)cap(poly,y,0x46535c,0,true)
  }
  function box(x,z,w,d,y,h,col,kind=0,pitch=4.25,bay=1.68){
    const q=rect(x,z,w,d)
    skin(q,q,y,h,col,kind,pitch,y,bay)
    face(col,kind===LAMP?LAMP:0,[xyz(q[3],h),xyz(q[2],h),xyz(q[1],h),xyz(q[0],h)])
    if(y>.15)face(col,0,q.map(p=>xyz(p,y)))
  }
  function cyl(x,z,r,y,h,col,kind=0,n=12,rt=r,closed=true){
    const lo=radial(x,z,r,n),hi=rt===r?lo:radial(x,z,rt,n)
    skin(lo,hi,y,h,col,kind)
    if(closed){
      cap(hi,h,col)
      if(y>.15)cap(lo,y,col,0,true)
    }
  }
  // Flat, opaque straps are reserved for essentially coplanar inlays;
  // an architectural projecting moulding is made as a solid instead.
  function panel(x,z,w,y,h,col,k=0,bay=1.8,pitch=4.1){
    face(col,k,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,h,z],[x-w/2,h,z]],[0,0,w/bay,0,w/bay,(h-y)/pitch,0,(h-y)/pitch])
  }
  function edge(a,b,fn){
    const u=b[0]-a[0],v=b[1]-a[1],w=hypot(u,v)
    if(w>.001)frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(v,-u),()=>fn(w))
  }
  function walls(poly,fn){loop(poly,(a,b,i)=>edge(a,b,w=>fn(w,i)))}
  function bar(a,b,r,c,k=0,n=4){
    const [u,v,w]=b.map((t,i)=>t-a[i]),len=hypot(u,v,w)
    if(len<.0001)return
    const xz=hypot(u,w)
    const axis=xz<.00001?[1,0,0]:[w/xz,0,-u/xz]
    const binormal=xz<.00001?[0,0,-Math.sign(v)]:[-u*v/(xz*len),xz/len,-v*w/(xz*len)]
    const off=i=>axis.map((x,j)=>r*(x*cos(TAU*i/n)+binormal[j]*sin(TAU*i/n)))
    const end=(p,o)=>[p[0]+o[0],p[1]+o[1],p[2]+o[2]]
    let prev=off(0)
    for(let i=1;i<=n;i++){
      const next=off(i)
      face(c,k,[end(a,prev),end(a,next),end(b,next),end(b,prev)])
      prev=next
    }
  }
  function sign(label,x,z,w,y,h,tint=0xfff6ce){
    const [u,v,U,V]=atlas(label)
    face(tint,SIGN,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,h,z],[x-w/2,h,z]],[u,v,U,v,U,V,u,V])
  }
  return {bins,frame,detail,transparent,face,cap,skin,prism,box,cyl,panel,edge,walls,bar,sign}
}

// Shared SDF-free sign atlas: no network fonts and no source photographs.
// Each illuminated script sits on its own authored physical fascia.
export function inscriptionAtlas(){
  const ids=new Map(),canvas=typeof document==='undefined'?null:document.createElement('canvas')
  const width=512,height=64,rows=16
  let c=null
  if(canvas){canvas.width=width*2;canvas.height=height*rows;c=canvas.getContext('2d')}
  function index(name){
    if(ids.has(name))return ids.get(name)
    const j=ids.size
    if(j>=rows*2)throw new Error('City signage atlas full')
    const x=(j%2)*width,y=Math.floor(j/2)*height
    if(c){
      c.save();c.fillStyle='#fff';c.textBaseline='middle';c.textAlign='center'
      c.font='bold 54px "Songti SC", "Noto Serif CJK SC", serif'
      const scale=(width-20)/Math.max(1,c.measureText(name).width)
      c.translate(x+width/2,y+height/2);c.scale(scale,1);c.fillText(name,0,1);c.restore()
    }
    const uv=[(x+4)/(width*2),1-(y+height-2)/(rows*height),(x+width-4)/(width*2),1-(y+2)/(rows*height)]
    ids.set(name,uv);return uv
  }
  return {index,texture:canvas?new T.CanvasTexture(canvas):null}
}

export function geometry({p,c,uv,k,ix}){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(c,3,true))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('alloy',new T.Uint8BufferAttribute(k,1))
  g.setIndex(ix)
  g.computeVertexNormals()
  const n=g.getAttribute('normal').array
  g.setAttribute('normal',new T.Int8BufferAttribute(Int8Array.from(n,u=>Math.round(u*127)),3,true))
  g.computeBoundingBox();g.computeBoundingSphere()
  return g
}

export function finishMaterial(shared,fade,clear=false){
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:clear?.16:.72,metalness:clear?.32:.09,
    transparent:clear,opacity:clear?.28:1,depthWrite:!clear,name:clear?'Low iron glass':'City · metal, stone & fenestration'})
  m.customProgramCacheKey=()=>clear?'c25:glass-v1':'c25:alloys-v1'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{cClock:shared.time,cInk:shared.ink,cBlend:fade})
    s.vertexShader='attribute float alloy; varying vec3 cTile; varying vec3 cWorld;\n'+s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      vColor.rgb=mix(pow((vColor.rgb+.055)/1.055,vec3(2.4)),vColor.rgb/12.92,lessThanEqual(vColor.rgb,vec3(.04045)));
      cTile=vec3(uv,alloy);cWorld=position;
    `)
    s.fragmentShader='uniform vec2 cClock; uniform float cBlend; uniform sampler2D cInk; varying vec3 cTile; varying vec3 cWorld;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(cBlend<.9999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>cBlend)discard;
        float cKind=floor(cTile.z+.5);
        vec2 cF=fract(cTile.xy), cPixel=fwidth(cTile.xy);
        vec2 cBar=min(cF,1.-cF);
        float cNight=cClock.x, cShow=cClock.y;
        float cSmooth=1.-smoothstep(.18,1.2,max(cPixel.x,cPixel.y));
        vec3 cGlow=vec3(0.);
        if(cKind==1.||cKind==2.||cKind==9.){
          float cView=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          vec3 cRay=transformNormalByInverseViewMatrix(reflect(-normalize(vViewPosition),normalize(vNormal)),viewMatrix);
          // Analytical horizon and broken skyline: orientation and camera
          // dependent, no extra render target, cubemap or image download.
          float sector=23.*cRay.x+11.*cRay.z+cWorld.x*.009+cWorld.z*.012;
          float skyline=fract(sin(floor(sector)*81.29+1.3)*1384.);
          float cSky=smoothstep(-.11,.11,cRay.y+.00127*cWorld.y-.19*skyline);
          float broad=.5+.5*sin(sector*.49+cRay.y*.38);
          float vertical=smoothstep(0.,180.,cWorld.y);
          float variation=fract(sin(dot(floor(cTile.xy),vec2(2.73,37.43)))*6138.);
          float fresnel=pow(1.-cView,3.);
          float cWindows=fract(sin(dot(floor(cTile.xy*vec2(.178,1.)),vec2(12.91,27.31)))*8138.);
          float cSill=cKind==1.?.125:(cKind==9.?.012:.027);
          vec2 frame=1.-smoothstep(vec2(.012,cSill),vec2(.033,cSill+.022)+cPixel*.54,cBar);
          float cRail=max(frame.x,frame.y)*cSmooth;
          float tones=.47+.25*broad+.33*cSky+.17*vertical+.22*cWindows;
          float shades=(1.-smoothstep(.08,.14,abs(cF.y-.55)))*step(.81,variation);
          diffuseColor.rgb*=tones*(1.+.17*variation-.13*shades);
          diffuseColor.rgb+=vec3(.052,.089,.117)*(cSky+.75*fresnel)*(1.-cNight);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.368,.39),cRail*(cKind==9.?.15:.47));
          float lights=cKind==9.?.08:(cKind==2.?.21:step(.63,cWindows)*.38);
          float lum=mix(.52,(1.-cRail)*(.33+.65*smoothstep(.14,.94,cF.y)),cSmooth);
          vec3 interior=mix(vec3(1.,.67,.4),vec3(.72,.90,1.),step(.76,cWindows));
          cGlow=mix(vec3(.015,.029,.045)*(.36+cSky+fresnel),interior*lum*lights,cNight);
        }else if(cKind==12.){
          vec2 p=cTile.xy;
          vec2 uv=fract(p);
          float roll=.5+.5*cos(6.283185*uv.x);
          float patina=fract(sin(dot(floor(p),vec2(15.99,28.01)))*1773.);
          float joint=smoothstep(.62,.99,uv.y)*.34;
          float bright=.71+.46*roll+.21*patina-joint;
          diffuseColor.rgb*=mix(.92,bright,cSmooth);
        }else if(cKind==13.){
          float grain=sin(72.*cWorld.y+.24*sin(7.*(cWorld.x+cWorld.z)));
          diffuseColor.rgb*=.89+.082*grain+.07*sin(cWorld.y*4.9);
        }else if(cKind==8.){
          float cView=abs(dot(normalize(vViewPosition),normalize(vNormal)));
          float polished=smoothstep(.83,.95,cView);
          diffuseColor.rgb*=.7+.31*cView+.24*polished;
          cGlow=vec3(.037,.039,.043)*(1.-cView);
         }else if(cKind==11.){
          vec2 reveal=smoothstep(vec2(.223,.154),vec2(.272,.229)+cPixel*.28,cBar);
          float windowFill=mix(.29,reveal.x*reveal.y,cSmooth);
          float edge=(smoothstep(.164,.213,cBar.x)*smoothstep(.096,.171,cBar.y)-windowFill)*cSmooth;
          diffuseColor.rgb=mix(diffuseColor.rgb*(1.+edge*.37),vec3(.041,.075,.104),windowFill);
          float office=step(.54,fract(sin(dot(floor(cTile.xy),vec2(1.72,8.12)))*3348.));
          cGlow=vec3(1.,.62,.39)*windowFill*cNight*office*.31;
        }else if(cKind==3.||cKind==5.){
          cGlow=diffuseColor.rgb*cNight*(cKind==3.?(.31+1.67*cShow):1.18);
        }else if(cKind==4.||cKind==6.||cKind==10.){
          vec2 p=cTile.xy*(cKind==4.?vec2(6.5,46.):(cKind==10.?vec2(3.3,19.):vec2(1.08,3.92)));
          p.x+=mod(floor(p.y),2.)*(cKind==6.?0.:.5);
          float shade=fract(sin(dot(floor(p),vec2(32.9,4.73)))*4251.);
          vec2 mEdge=min(fract(p),1.-fract(p));
          float fadeBand=1.-smoothstep(.23,1.,cKind==6.?max(cPixel.x,cPixel.y*4.):max(cPixel.x*6.,cPixel.y*24.));
          float grout=1.-smoothstep(.025,.1,min(mEdge.x,mEdge.y));
          float stain=sin(cWorld.x*2.1+cWorld.z*.053)*sin(cWorld.y*2.36+cWorld.z*1.7)+sin(cWorld.z*13.2+cWorld.x*3.2)*sin(cWorld.y*11.7);
          diffuseColor.rgb*=1.-fadeBand*((.112-.18*shade)+grout*.16-.043*stain);
          if(cKind==10.){
            float slots=step(.57+.14*cos(p.x*.08),shade);
            diffuseColor.rgb*=.84+shade*.56-slots*.75;
            cGlow=vec3(.55,.19,.027)*slots*cNight;
          }
        }else if(cKind==7.){
          float cPaint=texture2D(cInk,cTile.xy).a;
          if(cPaint<.36)discard;
          cGlow=diffuseColor.rgb*(.12+cNight*.74);
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(cKind==1.||cKind==2.||cKind==8.||cKind==9.)roughnessFactor=.27;
      `)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cGlow;')
  }
  return m
}
