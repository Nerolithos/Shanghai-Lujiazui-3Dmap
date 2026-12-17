import * as T from 'three'

// 世纪广场 • 南京路步行街. The scallop is the FLOOR; the "pearl" at the
// Fujian Rd end is a flared, rounded, re-entrant mirror building. Modelled
// in metres from the built work, not the earlier circular theatre in OSM.
// © OpenStreetMap contributors w137191767 (boundary); r17785961 is a
// public-transport stop on Hubei Rd, not a second building.
// SCG construction record: three floors, 23.9 m, mirror from 9 m.
// https://sh2j.scg.com.cn/scg_ej_xwzx_mtjj/2023-02-07/Detail_230826.htm
// 2023 reopening, blue glaze and the twelve tones:
// https://mzj.sh.gov.cn/lnb-xw/20231010/aa5a4c8d485b4a0da220b3264bac679a.html
// https://www.shio.gov.cn/TrueCMS/shxwbgs/ywts/content/37aec009-f274-433b-aad8-ab56661bbb69.htm
// EMBT + TJAD, site plan, sections & completed aerial / street views:
// https://www.archdaily.com/1041842/the-ecological-kaleidoscope-of-east-nanjing-road-century-square-reborn-embt-plus-tjad
// No imagery shipped. Interior edges, trees and terrace levels interpreted
// from photos. The tile field and reflected skyline are visual approximations.

const U=-2506.34423, N=-12.24044, C=.97427278, S=.22537201, grade=.156
const xy=([u,v])=>[U+u*C+v*S,N+u*S-v*C]  // +u along the shops, +v towards Jiujiang
const street=[[0,0],[153.196,0],[165.16,62.74],[72.14,77.16]]
const nacre=[
  [28,14.8],[31.3,15.9],[28.1,22.2],[33.3,28.1],[40.1,34],[51.8,40.9],[52.9,47.5],
  [56.7,53.2],[65.4,45.2],[86.8,50],[106.8,48],[110.4,47.4],[116.3,50.2],[119.6,45.4],
  [122.4,35.7],[126.9,32.5],[140.6,26.2],[123.6,12.6],[106.4,12.8],[105.5,16],[102.1,14],
  [99.1,16.8],[98.3,17],[98.3,16.4],[100,12.5],[91.1,8.4],[86,6.5],[82.1,9.9],[81.2,10],
  [81.1,9.3],[82.1,5.1],[74.8,3.8],[66.3,4.1],[65.6,9.1],[64.9,9.5],[62.4,4.1],
  [53.4,4.8],[48.6,5.7],[48.5,10.5],[47.9,10.9],[46.4,7.4],[43.7,9.3],[39.2,5.9],
  [37.2,7.9],[30.1,9.5]
]
const core=[[122.9,45],[128.4,34.1],[136,35],[140,31],[151,36],[149,43.7],
  [154,49.2],[147,60.3],[141,57],[138.7,60],[129,56],[131,52.3]]
const stand=[[106.8,47.7],[86.5,49.6],[65.4,45],[55.9,53.4],[59.6,61.5],
  [68,68.6],[89,72.2],[109.2,68],[109.4,58.4]]
const stage=[[126.3,32.7],[121,28.9],[118,31.1],[114.1,34.4],[111.9,39.1],[110.5,45],
  [117.4,48.9],[122.2,55],[126.8,62],[134,58.2],[143.7,45.5]]
const lawn=[[51.8,40.9],[52.6,49.8],[47.8,48.7],[42.8,43.7],[38,38.4],[36.8,32.2],[40.1,34]]
const ring=ps=>[...ps,ps[0]].map(xy)

export const centurySquareSite={
  id:'w137191767',name:'世纪广场',nameEn:'Century Square',year:2023,yearKind:'改造',
  outline:ring(core),holes:[],
  siteWalls:[stand,stage,lawn].map((ps,i)=>({outline:ring(ps),holes:[],height_m:[5.7,1.1,2.4][i]})),
  height_m:23.9,height_source:'documented'
}

const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const gap=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const each=(ps,fn)=>ps.forEach((p,i)=>fn(p,ps[(i+1)%ps.length],i))
const xyz=([u,v],h)=>[u,h,v]
const bronze=0x845036, steel=0x3e494f
const twoSided=()=>new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})

// One batch per surface family. All caps, soffits and continuous walls are
// triangulated in the local frame so that shape details keep their precision.
function batch(root,name,material=twoSided()){
  const pos=[],rgb=[],index=[],c=new T.Color()
  function face(pts,tint){
    const n=pos.length/3
    if(Array.isArray(tint)){
      pts.forEach((p,i)=>{pos.push(...p);rgb.push(...tint[i])})
    }else{
      c.setHex(tint)
      for(const p of pts){pos.push(...p);rgb.push(c.r,c.g,c.b)}
    }
    for(let i=2;i<pts.length;i++)index.push(n,n+i-1,n+i)
  }
  function cap(poly,h,tint,holes=[]){
    const vectors=p=>p.map(([u,v])=>new T.Vector2(u,v))
    const vs=poly.concat(...holes)
    for(const tri of T.ShapeUtils.triangulateShape(vectors(poly),holes.map(vectors)))
      face(tri.reverse().map(i=>xyz(vs[i],h)),tint)
  }
  function wall(a,b,lo,hi,tint){
    face([xyz(a,lo),xyz(a,hi),xyz(b,hi),xyz(b,lo)],tint)
  }
  function block(ps,lo,hi,tint,top=tint){
    each(ps,(a,b)=>wall(a,b,lo,hi,tint))
    cap(ps,hi,top)
  }
  function bar(a,b,lo,hi,w,tint){
    const s=.5*w/gap(a,b),x=(b[1]-a[1])*s,y=(a[0]-b[0])*s
    block([[a[0]+x,a[1]+y],[b[0]+x,b[1]+y],[b[0]-x,b[1]-y],[a[0]-x,a[1]-y]],lo,hi,tint)
  }
  function finish(shadows=true){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
    const m=new T.Mesh(g,material)
    m.receiveShadow=true;m.castShadow=shadows;m.name=name;root.add(m)
    return m
  }
  return {face,cap,wall,block,bar,finish}
}

// A cool tide across the fan, broken by a light ceremonial axis. Use the
// same field in the floor and the mirrored elevations. No 35k-object grid.
const glaze=/* glsl */`
uniform float uNight;
float noise2(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float tide(vec2 p){
  float t=.44+.14*sin(.125*p.x+.142*p.y+.8*sin(.32*p.y))
    +.12*cos(.31*p.x-.18*p.y+1.08*sin(p.x*.22))
    +.075*sin(.43*p.y+.39*p.x+.26*cos(p.x))+.047*cos(.85*p.x+.44*p.y);
  t+=.47*smoothstep(22.,56.,length((p-vec2(72.,10.))*vec2(.84,1.1)));
  float axis=abs(dot(p-vec2(28.5,13.),vec2(-.3,.95394)));
  return clamp(mix(t,.93,1.-smoothstep(1.86,1.97,axis)),.0,1.);
}
`
function porcelain(night){
  const palette=[0x4c5b94,0x5d6ca2,0x6977af,0x757fb5,0x828cbf,0x919ccd,
    0xa0acd6,0xadb8dd,0xbec9e8,0xced9ea,0xdde3ee,0xf1f3f6]
  const m=twoSided()
  m.onBeforeCompile=s=>{
    s.uniforms.uNight=night
    s.uniforms.uBlues={value:palette.map(i=>new T.Color(i))}
    s.vertexShader='varying vec2 localP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocalP=position.xz;')
    s.fragmentShader=glaze+'uniform vec3 uBlues[12]; varying vec2 localP;\n'+s.fragmentShader
      .replace('#include <color_fragment>',/* glsl */`
      #include <color_fragment>
      vec2 p=localP;
      float footprint=length(fwidth(p)),fine=1.-smoothstep(.12,.83,footprint);
      float sparkle=0.;
      if (diffuseColor.b>.94){
        // Oblique axes yield two orientations of grooved triangular ceramic.
        vec2 t=vec2(p.x-.57735*p.y,1.1547*p.y)*2.05;
        vec2 f=fract(t), k=floor(t);
        float up=step(1.,f.x+f.y);
        float tint=noise2(k+up*.47);
        float shade=tide(p)+fine*(tint-.5)*.29;
        vec2 edge=min(f,1.-f);
        float mortar=min(min(edge.x,edge.y),abs(f.x+f.y-1.));
        float grooves=sin(293.*mix(p.y,.866*p.x-.5*p.y,up))*(1.-smoothstep(.005,.023,footprint));
        vec3 tile=uBlues[int(clamp(floor(shade*11.+.5),0.,11.))];
        diffuseColor.rgb=tile*(1.+.057*grooves-.24*fine*(1.-smoothstep(.008,.024,mortar)));
        // Sparse triangular inlays, rather than unrestricted glitter.
        sparkle=step(.976,tint)*smoothstep(.065,.094,mortar)*fine;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.91,.96),sparkle);
      }else{
        vec2 g=p/vec2(.78,.61);
        vec2 f=abs(fract(g)-.5);
        diffuseColor.rgb*=1.+fine*(.09*(noise2(floor(g))-.5)-.21*smoothstep(.479,.50,max(f.x,f.y)));
      }
      `)
      .replace('#include <emissivemap_fragment>',/* glsl */`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=uNight*vec3(.6,.76,1.)*(sparkle*2.76+.041*diffuseColor.b);
      `)
  }
  return m
}

// A one-dimensional two-depth skyline probe. Fit rough facades to the real
// adjacent parcels once, not a second scene / cube capture on every frame.
function skyline(map){
  const size=2048,values=new Uint8Array(4*size),[x,y]=xy([138,45])
  const local=([e,n])=>[(e-x)*C+(n-y)*S,(e-x)*S-(n-y)*C]
  const edges=[]
  for(const b of map?.buildings??[]){
    if(!b.xy||b.id===centurySquareSite.id||Math.hypot(b.xy[0]-x,b.xy[1]-y)>310)continue
    each(b.outline.map(local),([u,v],[a,bv])=>edges.push([u,v,a-u,bv-v,b.height_m]))
  }
  for(let i=0;i<size;i++){
    const a=(i+.5)*Math.PI*2/size, dx=Math.cos(a),dy=Math.sin(a)
    let d=510,h=0,d2=510,h2=0
    for(const [u,v,w,z,height] of edges){
      const det=dx*z-dy*w
      if(Math.abs(det)<1e-6)continue
      const k=(u*dy-v*dx)/det, r=(u*z-v*w)/det
      if(k<0||k>1||r<8||r>=510)continue
      if(r<d){d=r;h=height}
      if((height-13)/r>(h2-13)/d2){d2=r;h2=height}
    }
    values.set([d*.5,Math.min(h,255),d2*.5,Math.min(h2,255)].map(Math.round),i*4)
  }
  const t=new T.DataTexture(values,size,1)
  t.needsUpdate=true
  return t
}
function reflectSteel(map,night){
  const m=new T.ShaderMaterial({
    uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),uNight:night,uSky:{value:skyline(map)}},
    side:T.DoubleSide,fog:true,
    vertexShader:/* glsl */`
      #include <fog_pars_vertex>
      varying vec3 P, V, N;
      void main(){
        P=position;
        N=normal;
        V=transpose(mat3(modelMatrix))*((modelMatrix*vec4(position,1.)).xyz-cameraPosition);
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:glaze+/* glsl */`
      #include <fog_pars_fragment>
      varying vec3 P, V, N;
      uniform sampler2D uSky;
      void main(){
        vec3 r=reflect(normalize(V),normalize(N));
        r=normalize(r+vec3(.004*sin(P.z*1.33),.008*sin(P.x*2.+.2*P.z),.004*cos(P.y)));
        float az=atan(r.z,r.x)/6.2831853;
        vec4 site=texture2D(uSky,vec2(fract(az),.5))*vec4(510.,255.,510.,255.);
        float slope=r.y/max(.001,length(r.xz));
        vec2 b=P.y+slope*site.r<=site.g?site.rg:site.ba;
        float h=P.y+slope*b.x;
        vec3 sky=mix(vec3(.78,.87,.96),vec3(.18,.42,.77),sqrt(max(0.,r.y)));
        vec3 reflection=mix(sky,vec3(.02,.044,.094),uNight);
        if(h<0.){
          vec2 q=P.xz-r.xz*P.y/min(r.y,-.001);
          float inFan=1.-smoothstep(.96,1.10,length((q-vec2(82.,27.))/vec2(55.,23.)));
          vec3 floorColor=mix(vec3(.17,.16,.135),mix(vec3(.089,.13,.37),vec3(.75,.79,.87),tide(q)),inFan);
          float row=smoothstep(1.,4.,q.y)*smoothstep(0.,5.,q.y-49.);
          reflection=mix(floorColor,vec3(.105,.15,.074),row)*mix(.91,.157,uNight);
          reflection+=vec3(.2,.45,.88)*step(.982,noise2(floor(q)))*inFan*uNight;
        }else if(h<b.y&&b.y>0.){
          vec2 p=vec2(az*6.2831853*b.x/2.55,h/3.4);
          float bank=noise2(floor(vec2(.1*b.x,.08*b.y)));
          vec3 tint=mix(vec3(.20,.24,.26),vec3(.57,.48,.37),bank);
          vec2 cell=abs(fract(p)-.5);
          float glass=1.-smoothstep(.25,.37,max(cell.x,cell.y));
          float glow=step(.58,noise2(floor(p)));
          vec3 windows=mix(vec3(.063,.089,.114),sky*.60,smoothstep(10.,58.,h));
          reflection=mix(tint,windows,glass)*mix(.82,.075,uNight);
          reflection+=vec3(.8,.49,.20)*uNight*glass*glow;
          if(h<11.&&h>6.)reflection+=mix(vec3(.51,.144,.064),vec3(.08,.25,.49),bank)*(.3+.88*uNight);
        }
        // Gentle fabrication ripple and grazing highlights across one
        // continuous steel sheet. There is no generic checkerboard facade.
        float grazing=pow(1.-min(1.,abs(dot(normalize(V),normalize(N)))),3.);
        reflection=mix(reflection,sky*mix(.81,.065,uNight),.13+.35*grazing);
        float grain=noise2(floor(P.xz*42.)+floor(P.y*42.));
        gl_FragColor=vec4(reflection*(.89+.039*grain)+mix(vec3(.034,.032,.03),vec3(.006,.011,.021),uNight),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  return m
}

// Tangent quadratics round the twelve turns, including the concave folds.
// The southern veil is bronze fins over glazing, not a mirror on all sides.
function rim(){
  const corners=[[119.6,42.8],[126.8,31.2],[136.5,32.9],[139.9,28.8],[153,34.6],[151,43.1],
    [158,49],[147.4,64],[141.9,60.8],[139.5,64.4],[127,59.8],[129.2,52.8]]
  const out=[]
  each(corners,(p,next,i)=>{
    const prev=corners.at(i-1),r=Math.min(i===0?3.7:2.85,.35*gap(p,prev),.35*gap(p,next))
    const a=mix(p,prev,r/gap(p,prev)), b=mix(p,next,r/gap(p,next))
    for(let j=0;j<=8;j++){
      const t=j/8
      out.push(mix(mix(a,p,t),mix(p,b,t),t))
    }
  })
  return out
}
function pavilion({body,fine,mirror,light,tree,screen}){
  body.block(core,0,9,0xa8a19a,steel)
  body.block(stage,.01,.79,0xb07058,0x9a634c)
  // Fan-shaped apron with flush curved slots and broad side stairs.
  for(let j=1;j<6;j++){
    const a=mix(stage[0],stage[5],j*.11), b=mix(stage[1],stage[4],j*.07)
    const d=[.35*j,.30*j]
    if(j===1)continue
    fine.bar(a,[a[0]+d[0],a[1]+d[1]],.79,.811,.036,bronze)
    fine.bar(b,[b[0]+d[0],b[1]+d[1]],.79,.811,.036,bronze)
  }
  for(let i=0;i<4;i++){
    const p=[121.16+i*.25,27.94+i*.20],q=[123.83+i*.25,29.89+i*.20]
    body.bar(p,q,0,.18+i*.15,.40,0xb6a697)
  }
  // An open dark soffit joint and recessed public doors below the glazing.
  each(core,(a,b,i)=>{
    if(![1,3,6,8,10].includes(i))return
    const n=Math.max(2,Math.round(gap(a,b)/1.78))
    for(let k=0;k<n;k++){
      const p=mix(a,b,k/n),q=mix(a,b,(k+1)/n)
      fine.bar(p,q,.04,3.72,.17,0x35444b)
      fine.bar(p,mix(p,q,.052),0,3.94,.25,0x76634f)
      fine.bar(p,q,3.68,3.87,.38,0x716050)
      light.wall([p[0]+.11*(b[1]-a[1])/gap(a,b),p[1]+.11*(a[0]-b[0])/gap(a,b)],
        [q[0]+.11*(b[1]-a[1])/gap(a,b),q[1]+.11*(a[0]-b[0])/gap(a,b)],3.46,3.53,0xffd5a7)
    }
  })
  screen([120.8,48.2],[126.1,32.3],.79,8.2)
  const roof=rim()
  const radial=(p,h)=>mix([138,46],p,.84+.16*(h-9)/14.9)
  body.cap(roof.map(p=>radial(p,9)),9,0x46372f)
  each(roof,(a,b,i)=>{
    const side=Math.floor(i/9),flat=i%9===8
    const point=([s,h],d=0)=>xyz(mix(radial(mix(a,b,s),h),[138,46],d),h)
    const bottom=9, fins=side>=5&&side<=11
    const start=h=>Math.min(23.9,Math.max(13.8,17.2+(h-138)*.23))
    const high=p=>fins?start(p[0]):23.9
    const windows=[]
    if(flat&&side===3)windows.push([[.15,10.3],[.5,15.1],[.85,10.3]],[[.15,20.8],[.5,16],[.85,20.8]])
    if(flat&&side===1)windows.push([[.11,11.2],[.50,15.7],[.89,11.2]],[[.11,21.2],[.5,16.5],[.89,21.2]])
    if(flat&&(side===6||side===11))windows.push([[.16,10.0],[.52,13.8],[.86,10.]])
    const plane=[[0,bottom],[1,bottom],[1,high(b)],[0,high(a)]]
    const pts=plane.concat(...windows)
    const vec=ps=>ps.map(p=>new T.Vector2(...p))
    for(const tri of T.ShapeUtils.triangulateShape(vec(plane),windows.map(vec)))
      mirror.face(tri.map(j=>point(pts[j])),0xffffff)
    for(const win of windows){
      // Actual triangular openings, recessed panes, return jambs and mullions.
      fine.face(win.map(p=>point(p,.023)),0x456268)
      each(win,(p,q)=>fine.face([point(p),point(q),point(q,.023),point(p,.023)],0xb6b3a3))
      const [x,y,z]=win
      fine.face([mix(x,y,.38),mix(z,y,.38),mix(z,y,.4),mix(x,y,.4)].map(p=>point(p,.021)),0x917f63)
    }
    if(!fins)return
    const hi=23.9
    body.face([[0,high(a)],[1,high(b)],[1,hi],[0,hi]].map(p=>point(p)),0x4f5350)
    const n=Math.max(1,Math.round(gap(a,b)/.335))
    for(let j=0;j<n;j++){
      const l=(j+.34)/n,r=(j+.66)/n,y=high(mix(a,b,l))
      const out=[[l,y],[r,y],[r,hi],[l,hi]].map(p=>point(p,-.012))
      fine.face(out,0xba6738)
      fine.face([out[0],out[3],point([l,hi]),point([l,y])],0x774022)
      fine.face([out[2],out[1],point([r,y]),point([r,hi])],0x9b4e28)
    }
    if(flat&&gap(a,b)>4){
      for(const j of [0,1]){
        const x1=j?.89:.08,x2=j?.08:.89
        fine.face([[x1,high(mix(a,b,x1))],[x1+.025,high(mix(a,b,x1))],[x2+.025,hi],[x2,hi]]
          .map(p=>point(p,-.013)),0xd18e5e)
      }
    }
  })
  body.cap(roof.map(p=>radial(p,22.7)),22.7,0x7d4f3b)
  each(roof,(a,b)=>{
    const p=radial(a,23.9),q=radial(b,23.9)
    body.wall(radial(a,22.7),radial(b,22.7),22.7,23.88,0x5c5149)
    light.wall(p,q,23.83,23.9,0xffcc83)
    fine.face([xyz(radial(a,22.7),23.88),xyz(p,23.9),xyz(q,23.9),xyz(radial(b,22.7),23.88)],0xcbab88)
  })
  // Deck inlays and mechanical plant occupy opposite halves of the roof.
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x=129.1+j*3.55+i*.44,y=38.6+i*4.72,sy=(i+j)%2?1:-1
    fine.cap([[x-1.1,y-.85*sy],[x+1.1,y-.85*sy],[x,y+1.13*sy]],22.74,0xe8ded1)
  }
  body.bar([145.7,38.5],[145.4,48.3],22.7,23.74,4.28,0xb8ab97)
  for(let i=0;i<6;i++){
    const u=143.4+i%3*2.18,v=50.7+Math.floor(i/3)*2.1
    fine.bar([u-.95,v],[u+.95,v],22.7,23.61,1.85,0x827f75)
    fine.bar([u-.66,v],[u+.66,v],23.61,23.64,1.26,0x494f4e)
    for(let j=0;j<4;j++)fine.bar([u-.62,v+j*.27-.4],[u+.62,v+j*.27-.4],23.64,23.71,.07,0xcac2b4)
  }
  for(const [u,v] of [[127,42],[132,35.3],[137,36],[141.8,34.6],[141.5,55.6],[133.3,53.5],[132.6,56.5],[150,48]]){
    body.bar([u-1.1,v],[u+1.1,v],22.7,23.08,1.78,0x647244)
    tree(u,v,2.7,23.08)
  }
}

// Public seating is not a continuous amphitheatre: the main timber bank,
// an accessible path over the hill, the small western stairs and the planted
// cuts are separate elements. Heights are interpreted from the section.
function hill({body,fine,light,screen,tree}){
  function stairs(a,b,c,d,n,h){
    for(let i=0;i<n;i++){
      const j=i/n,k=(i+1)/n,y=h*k
      const l=mix(a,c,j),r=mix(b,d,j)
      body.block([l,r,mix(b,d,k),mix(a,c,k)],0,y,0x694332,i%2?0x9c6547:0xa87150)
      fine.bar(l,r,y,y+.025,.068,0xbb8969)
      if(i%2===0)light.bar(l,r,y-.087,y-.049,.04,0xffae76)
    }
  }
  const a=[86.5,49.6],b=[106.8,47.7],c=[90.2,62.3],d=[107.3,60.8]
  const left=[.105,.87]
  for(let i=0;i<3;i++){
    const t=[0,...left,1],lo=t[i],hi=t[i+1]
    stairs(mix(a,b,lo),mix(a,b,hi),mix(c,d,lo),mix(c,d,hi),i===1?10:30,4.8)
  }
  screen([92.5,62.9],[105.5,61.8],4.80,9.25)
  // Stone-faced cheek walls cap the flanking stairs.
  function cheek(p,q,h){
    const v=[p[0]+.41,p[1]],w=[q[0]+.41,q[1]]
    for(const [a,b] of [[p,q],[v,w]])body.face([xyz(a,0),xyz(a,.74),xyz(b,h),xyz(b,0)],0xb18572)
    body.face([xyz(p,.74),xyz(q,h),xyz(w,h),xyz(v,.74)],0xd4ad91)
    body.wall(p,v,0,.74,0xaf806a)
    body.wall(q,w,0,h,0xaf806a)
  }
  cheek([86.12,49.6],[89.82,62.3],5.49)
  cheek(b,d,5.49)
  // Loft actual sloping planted sections instead of planting floating trees.
  const sections=[
    [[56.2,53.2],[59.9,59.5],.66],[[62.7,47.3],[65.5,60.8],1.66],
    [[65.4,45.2],[69.3,62.3],2.11],[[71.8,46.6],[75.4,63.4],1.35],
    [[78.2,47.9],[81.6,64.1],.87],[[86.12,49.61],[89.82,64.1],1.2]
  ]
  for(let i=1;i<sections.length;i++){
    const [l,L,yl]=sections[i-1],[r,R,yr]=sections[i]
    body.face([xyz(l,0),xyz(l,yl),xyz(r,yr),xyz(r,0)],0x926552)
    body.face([xyz(l,yl),xyz(L,4.78),xyz(R,4.78),xyz(r,yr)],i%2?0x6b8147:0x637b45)
    for(let j=0;j<3;j++){
      const t=j*.28+.23,s=.19+(i*3+j)%5*.126
      const p=mix(mix(l,r,t),mix(L,R,t),s)
      tree(...p,2.55+(j*.7)*i%3,(yl*(1-t)+yr*t)*(1-s)+4.78*s-.13)
    }
    for(const [p,q,h] of [[l,L,yl],[r,R,yr]])if((i===1&&p===l)||(i===sections.length-1&&p===r)){
      body.face([xyz(p,0),xyz(p,h),xyz(q,4.78),xyz(q,0)],0x90654e)
    }
  }
  // Raised curved deck, split strips of ornamental planting, lit rail.
  const back=[[54.9,55.1],[60.2,59.8],[65.5,60.8],[69.3,62.3],[75.4,63.4],
    [81.6,64.1],[89.82,64.1],[90.2,62.3],[107.3,60.8],[111.4,60.8],[121.3,56.8]]
  const top=[[55,58],[58.1,61.4],[64.1,65.2],[68.3,67.2],[75.5,68.7],[81.7,69.1],
    [89.8,69.1],[94.4,68.7],[108.6,68.5],[113,66.8],[123.2,62]]
  for(let i=1;i<top.length;i++){
    const a=back[i-1],b=back[i],c=top[i-1],d=top[i]
    body.block([a,b,d,c],0,4.8,0x755141,0x81533e)
    if(i>=3&&i<=6)body.block([mix(a,c,.68),mix(b,d,.68),d,c],4.8,5.26,0xb0856a,0x617344)
    for(const [u,v] of [[a,b],[c,d]]){
      if(u===a&&i>=7&&i<=9)continue
      const n=Math.ceil(gap(u,v)/2.4)
      for(let j=0;j<n;j++){
        const [x,z]=mix(u,v,j/n)
        fine.bar([x-.035,z],[x+.035,z],4.8,5.85,.07,bronze)
      }
      fine.bar(u,v,5.77,5.87,.114,bronze)
      light.bar(u,v,5.74,5.77,.09,0xffcda0)
    }
  }
  // Stairs at each end of the elevated promenade, plus a lower garden.
  stairs([45.5,42.4],[50.5,40.6],back[0],top[0],26,4.8)
  stairs([117.8,50.4],[124.5,52.9],back.at(-1),top.at(-1),26,4.8)
  body.block(lawn,0,.64,0xa16f58,0x637c42)
  for(const [u,v] of [[40,36.5],[43.4,38.1],[46.7,42.7],[48.5,43.1],[50.1,40.7],[49.5,46.7]])
    tree(u,v,4.6+(u%3),.64)
  stairs([29.5,22.7],[37.5,31.4],[26.9,26.6],[34.2,35.2],8,1.56)
}

function furnishings({body,fine,light,tree}){
  // Perimeter trees share the city's existing near/mid/far leaf batches.
  const rows=[
    [12.2,7.5,46.1,6.6,6],[16.6,13.8,36.5,33.6,5],[39,37.3,65.9,66.4,7],
    [71.2,71.9,115.4,68.4,9],[117.6,64.1,141.9,64.1,5],[147.6,19.6,153.2,28.3,3],
    [111.3,5.8,136.2,18.6,6],[66.3,57.7,81.1,57.9,3]
  ]
  rows.forEach(([x,z,u,v,n],i)=>{
    for(let j=0;j<n;j++){
      const [a,b]=mix([x,z],[u,v],j/(n-1))
      const h=7.7+1.85*Math.sin(i+5.4*j)+.74*(j%3)
      const top=i===7?3.44:0
      if(i<3||i===5||i===6){
        const planter=[]
        for(let j=0;j<10;j++){
          const t=j*Math.PI/5
          planter.push([a+Math.cos(t)*1.57,b+Math.sin(t)*1.36])
        }
        body.block(planter,0,.39,0x775041,0x728349)
        const p=[a-1.52,b+1.43],q=[a+1.52,b+1.43]
        body.bar(p,q,.21,.43,.47,0x79553e)
        for(let j=-1;j<=1;j++)fine.bar([p[0],p[1]+j*.154],[q[0],q[1]+j*.154],.43,.47,.134,0xb77f53)
        light.wall([a-1.39,b+1.66],[a+1.39,b+1.66],.18,.223,0xffb36e)
        fine.bar([a-1.08,b+1.43],[a-.93,b+1.43],0,.22,.36,steel)
        fine.bar([a+.93,b+1.43],[a+1.08,b+1.43],0,.22,.36,steel)
      }
      tree(a,b,h,top)
    }
  })
  // Dark bent masts with a short, luminous angled head, not street banners.
  for(const [u,v] of [[29.1,22.4],[41.6,35.3],[62.5,49.5],[82,48.8],[110.5,48.4],[121.3,23.5]]){
    const p=[u,v], q=[u-.56,v-.94]
    fine.bar([u-.065,v],[u+.065,v],0,4.96,.13,steel)
    for(const [x,z] of [[.067,0],[0,.067]]){
      const end=k=>[[u+k*x,v+k*z],[q[0]+k*x,q[1]+k*z]]
      const [a,b]=end(1),[c,d]=end(-1)
      fine.face([xyz(a,4.95),xyz(b,7.7),xyz(d,7.7),xyz(c,4.95)],steel)
      light.face([xyz([a[0],a[1]-.051],4.95),xyz([b[0],b[1]-.051],7.7),
        xyz([d[0],d[1]-.051],7.7),xyz([c[0],c[1]-.051],4.95)],0xe3f1ff)
    }
  }
}

export function createCenturySquare(map){
  const root=new T.Group(),night={value:0}
  root.name='世纪广场 · 万花筒'
  root.position.set(U,grade,-N)
  root.rotation.y=Math.atan2(S,C)
  root.updateMatrix()
  root.canopies=new Map()
  let trees=0
  function tree(u,v,h,base=0){
    const key=(trees%2?1:3)+':century'
    const m=new T.Matrix4().makeRotationY(2.4*trees).scale(new T.Vector3(h,h,h)).setPosition(u,base,v)
    if(!root.canopies.has(key))root.canopies.set(key,[])
    root.canopies.get(key).push(m.premultiply(root.matrix));trees++
  }
  const ground=batch(root,'贝母广场 · 十二色釉砖',porcelain(night))
  ground.cap(street,0,0x998476,[nacre]);ground.cap(nacre,0,0xffffff)
  ground.finish(false)
  const timberwork=twoSided()
  timberwork.onBeforeCompile=s=>{
    s.uniforms.uNight=night
    s.vertexShader='varying vec3 sq;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsq=position;')
    s.fragmentShader=glaze+'varying vec3 sq;\n'+s.fragmentShader
      .replace('#include <color_fragment>',/* glsl */`
        #include <color_fragment>
        vec3 tint=diffuseColor.rgb;
        bool wood=tint.r>1.8*tint.g;
        bool grass=tint.g>1.29*tint.r;
        vec2 woodUV=vec2(.28*sq.x-.96*sq.z,.96*sq.x+.28*sq.z)+sq.y;
        float fade=1.-smoothstep(.04,.35,length(fwidth(woodUV)));
        if(wood){
          vec2 boards=woodUV/vec2(.205,3.8);
          boards.y+=.5*mod(floor(boards.x),2.);
          vec2 seam=abs(fract(boards)-.5);
          float tone=noise2(floor(boards));
          diffuseColor.rgb*=1.+fade*((tone-.5)*.22-.38*smoothstep(.472,.5,max(seam.x,seam.y)));
        }
        if(grass){
          diffuseColor.rgb*=.84+.27*noise2(floor(sq.xz*3.))+.14*cos(.72*sq.x+1.8*sq.z);
        }
      `)
      .replace('#include <emissivemap_fragment>',/* glsl */`
        #include <emissivemap_fragment>
        if(wood||grass)totalEmissiveRadiance+=uNight*tint*(.095+.19*pow(.5+.5*cos(sq.x*.88+sq.z*.64),6.));
      `)
  }
  const body=batch(root,'万花筒 · 木阶与绿丘',timberwork)
  const fins=twoSided()
  fins.onBeforeCompile=s=>{
    s.uniforms.uNight=night
    s.fragmentShader='uniform float uNight;\n'+s.fragmentShader
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(diffuseColor.r>diffuseColor.g*2.6) totalEmissiveRadiance+=diffuseColor.rgb*uNight*.19;')
  }
  const fine=batch(root,'百叶 · 庭院与灯具',fins)
  const mirror=batch(root,'无缝镜面不锈钢',reflectSteel(map,night))
  const leds=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  // UVs for the two LED panels ride on the blue-zero colour branch.
  // An original pearl / scallop motif replaces commercial advertising.
  leds.onBeforeCompile=s=>{
    s.uniforms.uNight=night
    s.fragmentShader='uniform float uNight;\n'+s.fragmentShader.replace('#include <color_fragment>',/* glsl */`
      #include <color_fragment>
      if(vColor.b<.00001){
        vec2 p=(vColor.rg-vec2(.49,-.17))*vec2(2.22,1.);
        float a=atan(p.x,p.y),r=length(p);
        vec2 fan=vec2(a*7.5+sin(r*3.)*.63,9.*r+a*.42);
        vec2 cell=fract(fan)-.5;
        float dotField=1.-smoothstep(.24,.38,length(cell*vec2(1.0,.85)));
        float wave=.5+.5*sin(6.*a+5.*r);
        vec3 base=mix(vec3(.038,.155,.37),vec3(.47,.22,.43),wave);
        vec3 nacre=mix(vec3(.16,.63,.87),vec3(1.,.73,.48),.5+.5*cos(6.*r-2.*a));
        vec3 col=mix(base,nacre,.37*r+dotField*.46);
        col+=vec3(.33,.47,.66)*(1.-smoothstep(.17,.72,r));
        diffuseColor.rgb=col*mix(1.1,.91,uNight);
      }
    `)
  }
  const light=batch(root,'绿丘 · 导光带',leds)
  function screen(a,b,lo,hi){
    body.bar(a,b,lo,hi,.35,steel)
    const dx=(b[1]-a[1])/gap(a,b)*.222,dy=(a[0]-b[0])/gap(a,b)*.222
    const uv=(x,y)=>[a[0]+(b[0]-a[0])*x+dx,lo+(hi-lo)*y,a[1]+(b[1]-a[1])*x+dy]
    light.face([uv(0,0),uv(1,0),uv(1,1),uv(0,1)],0xffebdc)
    const point=(s,t)=>{const p=uv(s,t);p[0]+=dx*.18;p[2]+=dy*.18;return p}
    light.face([point(.016,.035),point(.984,.035),point(.984,.965),point(.016,.965)],
      [[0,0,0],[1,0,0],[1,1,0],[0,1,0]])
  }
  const parts={body,fine,light,mirror,tree,screen}
  pavilion(parts);hill(parts);furnishings(parts)
  body.finish()
  // Smooth adjacent tangents over rounded steel. Straight flats and the
  // recessed triangles still retain their own construction edges.
  const steelSkin=mirror.finish().geometry
  const p=steelSkin.attributes.position,n=steelSkin.attributes.normal,groups=new Map()
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join(':')
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(i)
  }
  for(const ids of groups.values()){
    const avg=new T.Vector3()
    for(const i of ids)avg.add(new T.Vector3().fromBufferAttribute(n,i))
    avg.normalize()
    for(const i of ids)n.setXYZ(i,avg.x,avg.y,avg.z)
  }
  const detail=fine.finish(false), glow=light.finish(false)
  const focus=new T.Vector3(87,6,36).applyMatrix4(root.matrix)
  root.userData.stats={trees,draws:root.children.length,triangles:root.children.reduce((s,o)=>s+o.geometry.index.count/3,0)}
  root.userData.update=(camera,n)=>{
    const d=camera.position.distanceToSquared(focus)
    detail.visible=d<360**2
    glow.visible=d<660**2
    night.value=n
    leds.color.setScalar(.54+n*2.45)
  }
  return root
}
