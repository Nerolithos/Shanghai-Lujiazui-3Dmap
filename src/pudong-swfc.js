// Shanghai World Financial Center · KPF / Mori. See docs/swfc.md.
// Local tower coordinates: u along the ridge, v normal to the cut faces.
// World metres for the adjoining commercial building; OSM +Y is Three -Z.
import * as T from 'three'

const silver=0xb6c1c6, dark=0x253541, steel=0x798e9b, cream=0xe5dfcf, bronze=0x51463d
function batch(group,name,material){
  const xyz=[],color=[],uv=[],indices=[],c=new T.Color()
  function quad(a,b,d,e,tint,u=0,v=1,w=v,q=u){
    const j=xyz.length/3
    c.setHex(tint)
    for(const p of [a,b,d,e]){xyz.push(...p); color.push(c.r,c.g,c.b)}
    uv.push(u,a[1],v,b[1],w,d[1],q,e[1])
    indices.push(j,j+1,j+2)
    if(d!==e)indices.push(j,j+2,j+3)
  }
  quad.finish=()=>{
    if(!indices.length)return
    const geo=new T.BufferGeometry()
    for(const [k,x,n] of [['position',xyz,3],['color',color,3],['uv',uv,2]])
      geo.setAttribute(k,new T.Float32BufferAttribute(x,n))
    geo.setIndex(indices); geo.computeVertexNormals()
    const m=new T.Mesh(geo,material)
    m.name=name;m.receiveShadow=true;m.castShadow=!material.transparent
    group.add(m)
  }
  return quad
}
const solid=()=>new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:23,specular:0x242321})
function curtain(clock){
  const mat=solid()
  mat.onBeforeCompile=s=>{
    s.uniforms.fcClock=clock
    s.vertexShader='varying vec2 fcUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfcUv=uv;')
    s.fragmentShader='varying vec2 fcUv;uniform vec2 fcClock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 pane=vec2(fcUv.x/1.52,(fcUv.y-14.)/4.5);
      vec2 aa=max(fwidth(pane),vec2(.0001));
      vec2 edge=abs(fract(pane+.5)-.5);
      vec2 bars=(1.-smoothstep(vec2(.008,.012),vec2(.008,.012)+aa,edge))*(1.-smoothstep(.14,.84,aa));
      float joint=max(bars.x,bars.y);
      vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sky=smoothstep(-.16,.49,r.y);
      float mist=.5+.5*sin(9.*r.y+5.*r.x+sin(5.*r.z));
      float tint=smoothstep(.04,.10,edge.y);
      vec3 bounce=mix(vec3(.014,.036,.06),vec3(.34,.53,.77),sky)*(.6+.36*mist);
      vec3 day=(.57*outgoingLight+.67*bounce)*mix(.63,1.,tint);
      float deck=step(469.,fcUv.y)*(1.-step(478.,fcUv.y));
      float suite=floor(pane.x/6.);
      float bay=.5+.5*sin(floor(pane.y)*3.8+suite*.95+sin(floor(pane.y)*1.37));
      float lit=smoothstep(.59,.84,bay)*smoothstep(.10,.28,edge.y);
      float blind=.6+.4*smoothstep(.15,.47,edge.x);
      vec3 interior=mix(vec3(.47,.64,.85),vec3(.92,.66,.36),smoothstep(347.,365.,fcUv.y));
      vec3 night=bounce*.075+vec3(.005,.013,.032)+interior*(lit*.43*blind+.39*deck);
      night+=fcClock.y*vec3(.02,.24,.67)*(.12+.14*sky+.27*deck);
      outgoingLight=mix(day,night,fcClock.x)*mix(1.,.53,joint)+joint*vec3(.018,.026,.032);
      #include <opaque_fragment>`)
  }
  return mat
}
// Coordinates along a directed elevation, then rise, then outward relief.
function elevation(a,b){
  const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz)
  const p=(u,h,d=0)=>[a[0]+(dx*u-dz*d)/length,h,a[1]+(dz*u+dx*d)/length]
  function slab(q,x,y,w,h,l,r,c){
    const A=p(x,y,l),B=p(w,y,l),C=p(w,h,l),D=p(x,h,l)
    const E=p(x,y,r),F=p(w,y,r),G=p(w,h,r),H=p(x,h,r)
    q(E,F,G,H,c);q(A,D,C,B,c);q(A,E,H,D,c);q(B,C,G,F,c);q(C,D,H,G,c);q(A,B,F,E,c)
  }
  return {p,slab,length}
}
function body(group,clock,strip){
  const glass=batch(group,'SWFC · folded silver-blue unitized wall',curtain(clock))
  const trim=batch(group,'SWFC · stainless corner folds and service bands',solid())
  const glow=batch(group,'SWFC · portal edge lighting',strip)
  const R=42.41
  // Intersection of the diagonal of the square prism with a shallow bowed cut.
  const cut=y=>.27+38.85*Math.pow(y/492,1.57)
  const hole=y=>21.15+6.15*(y-439)/30
  const heights=[0,6.8,14,...Array.from({length:94},(_,j)=>18.5+j*4.5),439,443,448,453,458,463,469,473.5,478,482.5,487,492]
  for(const s of [-1,1])for(const t of [-1,1]){
    const at=(u,y,d=0)=>[u*s,y,t*(R-cut(y)+d)]
    const tip=y=>[R*s,y,0]
    for(let i=1;i<heights.length;i++){
      const y=heights[i-1],z=heights[i],a=cut(y),b=cut(z),open=y>=439&&z<=469
      const x=open?hole(y):0,w=open?hole(z):0
      glass(at(a,y),tip(y),tip(z),at(b,z),y<14?0x445864:0x43648a,(R-a)*1.414,0,0,(R-b)*1.414)
      glass(at(x,y),at(a,y),at(b,z),at(w,z),0x668cb0,x,a,b,w)
      for(const [u,v,width] of [[a,b,.25],...(open?[[x,w,-.42]]:[])]){
        trim(at(u-width,y,.09),at(u,y,.09),at(v,z,.09),at(v-width,z,.09),silver)
        glow(at(u-width*.72,y,.12),at(u-width*.22,y,.12),at(v-width*.22,z,.12),at(v-width*.72,z,.12),0x83dfff)
      }
      if(open){
        trim(at(x,y),[s*x,y,0],[s*w,z,0],at(w,z),steel)
        for(const j of [.2,.45,.7,.95]){
          const f=(h,dx)=>[s*(hole(h)-.035),h,t*(R-cut(h))*(j+dx)]
          trim(f(y,0),f(y,.022),f(z,.022),f(z,0),silver)
        }
      }
      const machine=[68,135.5,203,270.5,338,405.5,439,469,478,487].includes(z)
      const low=z-(machine?1.05:.096)
      const band=machine?dark:steel
      trim(at(cut(low),low,.06),[s*(R+.06),low,0],[s*(R+.06),z,0],at(b,z,.06),band)
      trim(at(open?hole(low):0,low,.065),at(cut(low),low,.065),at(b,z,.065),at(w,z,.065),band)
      if(machine)for(const h of [z-.95,z-.65,z-.35]){
        trim(at(open?hole(h):0,h,.13),at(cut(h),h,.13),at(cut(h+.07),h+.07,.13),at(open?hole(h+.07):0,h+.07,.13),silver)
      }
    }
    for(const h of [439,469,492]){
      const u=h===492?cut(h):hole(h)
      trim([0,h,0],[u*s,h,0],at(u,h),at(0,h),h===469?dark:steel)
      if(h===492)trim([s*u,h,0],tip(h),at(u,h),at(u,h),silver)
      for(let n=0;n<u;n+=1.5){
        trim(at(n,h,.17),at(n+.07,h,.17),at(n+.07,h+(h===469?-1.32:.82),.17),at(n,h+(h===469?-1.32:.82),.17),silver)
      }
      glow(at(0,h,.18),at(u,h,.18),at(u,h+.25,.18),at(0,h+.25,.18),0xbdeaff)
    }
    // Suspended skywalk underside and glazed lobby fins.
    for(let i=0;i<21;i++){
      const x=i*1.26
      trim([s*x,468.84,0],[s*(x+.12),468.84,0],[s*(x+.12),468.84,t*6],[s*x,468.84,t*6],silver)
    }
    for(let i=1;i<32;i++){
      const u=i*1.31, f=(d,y)=>[s*(u+d),y,t*(R-u+.09)]
      trim(f(0,0),f(.12,0),f(.12,14),f(0,14),silver)
    }
  }
  glass.finish();trim.finish();glow.finish()
}

function sign(group,p,x,y,w,h,d,label){
  if(typeof document==='undefined')return
  const cv=document.createElement('canvas')
  cv.width=1024;cv.height=192
  const ctx=cv.getContext('2d')
  if(!ctx)return
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f8f7ec'
  ctx.font='bold 156px "PingFang SC","Microsoft YaHei",sans-serif'
  ctx.fillText(label,512,96,1000)
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false})
  const g=new T.PlaneGeometry(w,h), pos=g.attributes.position
  for(let i=0;i<4;i++)pos.setXYZ(i,...p(x+pos.getX(i),y+pos.getY(i),d))
  // Front normal points towards the pavement.
  mat.side=T.DoubleSide
  group.add(new T.Mesh(g,mat))
}

function shops(group,ring,light){
  const wall=batch(group,'Mori · limestone piers, portals, plaza link and roof',solid())
  const pane=batch(group,'Mori · argent outward-canted glazing',new T.MeshPhongMaterial({
    side:T.DoubleSide,transparent:true,opacity:.37,depthWrite:false,vertexColors:true,shininess:44,specular:0x778988}))
  const lamps=batch(group,'Mori · shopfront bands and coffer lighting',light)
  // The two spurs on the mass model are raised pedestrian links, NOT five-storey wings.
  const poly=ring.map(([x,y])=>[x,-y])
  const outline=poly.filter((_,i)=>![6,7,17,18,19,20,21].includes(i))
  const roof=20.5
  const tris=T.ShapeUtils.triangulateShape(outline.map(([x,z])=>new T.Vector2(x,z)),[])
  for(const tri of tris){
    const [a,b,c]=tri.map(i=>[outline[i][0],roof,outline[i][1]])
    wall(a,b,c,c,0x9da9aa)
  }
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length]
    const {p,slab,length:L}=elevation(a,b)
    const k=poly.indexOf(a)
    if([9,10,11].includes(k))continue
    const portal=[8,12,22,30,42].includes(k)
    const w=Math.min(14,L*.92),m=L/2
    const relief=h=>.018*Math.max(0,h-5)
    const n=Math.max(1,Math.round(L/1.72))
    const opaque=k===30||k===29
    for(const y of [0,5.5,10.6,15.5]){
      const top=y===0?5.5:y===5.5?10.6:y===10.6?15.5:roof
      slab(wall,0,top-.34,L,top,-1.25,.14,steel)
      if(y<15)slab(lamps,0,top-.5,L,top-.34,-.81,-.72,0xffe1b5)
      for(let j=0;j<n;j++){
        const x=j*L/n,z=(j+1)*L/n
        const col=opaque&&y>6?0x84939a:[0x33434d,0x635c52,0x373e43,0x3d4e54,0x625948][(Math.floor(j/3)+k)%5]
        wall(p(x,y,-1.23),p(z,y,-1.23),p(z,top,-1.23),p(x,top,-1.23),col)
        if(y===0&&j%3===1){
          slab(wall,x+.08,.35,z-.08,.8,-1.2,-.5,cream)
          slab(lamps,x+.17,1.1,z-.17,3.2,-1.15,-1.09,[0x888779,0xefbc7b,0xb5cacc][(j+k)%5%3])
        }
        pane(p(x,y,relief(y)),p(z,y,relief(y)),p(z,top,relief(top)),p(x,top,relief(top)),
          [0x729199,0x83a1a8,0x627d8b,0x9baeb5][(j+k)%4])
        for(const h of [y+.08,(y+top)/2]){
          const d=relief(h)+.07
          wall(p(x,h,d),p(z,h,d),p(z,h+.085,d),p(x,h+.085,d),silver)
        }
      }
    }
    for(let j=0;j<=n;j++){
      const x=j*L/n
      wall(p(x,0,.02),p(x+.08,0,.02),p(x+.08,roof,.35),p(x,roof,.35),silver)
      if(j%4===0)slab(wall,x-.12,0,x+.12,roof,-1.21,-.33,steel)
    }
    slab(wall,0,roof,L,roof+.33,-.43,.36,silver)
    if(portal){
      const left=m-w/2,right=m+w/2
      for(const x of [left,right]){
        slab(wall,x-.39,0,x+.39,roof+.45,-.84,.63,cream)
        for(let row=0;row<24;row++){
          const h=row*.86
          const tone=[0xe6e0d2,0xe4ded2,0xdbd5c9,0xeee8db][(row*3+k)%4]
          slab(wall,x-.38,h,x+.38,h+.84,.63,.66+.012*Math.sin(row),tone)
        }
        for(let y=.85;y<roof;y+=.86)slab(wall,x-.39,y,x+.39,y+.018,.63,.66,steel)
      }
      slab(wall,left,10.4,right,10.67,.14,2.25,steel)
      slab(wall,left,5.05,right,5.43,.04,2.05,bronze)
      slab(wall,left,4.04,right,5.05,.02,.48,bronze)
      slab(lamps,left+.24,4.96,right-.24,5.03,1.96,2.06,0xffecc2)
      slab(wall,right-.44,0,right,5.1,.1,2,bronze)
      // Bronze folded side returns; canopy coffers, door transom and brass pulls.
      for(const x of [left+.2,right-.2]){
        wall(p(x,0,.42),p(x,0,.56),p(x,5.06,2),p(x,5.06,.42),bronze)
        wall(p(x,5.4,.26),p(x,5.4,2),p(x,10.63,2.25),p(x,10.63,.26),steel)
      }
      for(let x=left+.3;x<right-.3;x+=1.22){
        slab(wall,x,10.34,x+.06,10.4,.22,2.25,dark)
        slab(lamps,x,5.01,x+.18,5.05,1.53,1.7,0xfff3d9)
      }
      slab(wall,left,3.48,right,3.64,.1,.55,silver)
      slab(wall,left,.02,right,.12,.1,1.94,steel)
      for(let j=-3;j<=3;j++){
        const x=m+w*j*.13
        slab(wall,x-.06,0,x+.06,4,.02,.43,silver)
        for(const t of [-.18,.18])slab(wall,x+t,1,x+t+.035,1.88,.42,.56,cream)
      }
      if(k===8||k===12){
        sign(group,p,m,4.52,6.4,.75,.52,'上海环球金融中心')
        sign(group,p,m,11.55,7.7,1.87,1.94,'SWFC')
      }
    }
  }
  function link(a,b,w){
    const {slab,p,length:L}=elevation(a,b)
    slab(wall,0,4.83,L,5.65,-w,w,steel)
    for(const t of [-w,w]){
      pane(p(0,5.65,t),p(L,5.65,t),p(L,6.81,t),p(0,6.81,t),0x95c5c3)
      slab(wall,0,6.8,L,6.9,t,t+.08,silver)
      for(let x=0;x<L;x+=2)slab(wall,x,5.65,x+.065,6.81,t,t+.07,silver)
    }
    for(let x=7;x<L;x+=14)slab(wall,x-.65,0,x+.65,4.83,-.86,.86,0x918d85)
  }
  const mid=(i,j)=>poly[i].map((v,k)=>(v+poly[j][k])/2)
  link(mid(5,8),mid(6,7),2.5)
  link(mid(16,22),mid(17,20),2.9)
  // Rooftop mechanical enclosures, louver screens and long parallel skylights.
  const {slab}=elevation([285,80],[289,177])
  for(const x of [3,31,59]){
    slab(wall,x,roof,x+19,roof+1.76,-12,-2,steel)
    for(let j=0;j<12;j++)slab(wall,x+1+j*1.46,roof+1.76,x+1.11+j*1.46,roof+1.87,-12,-2,silver)
    slab(wall,x,roof,x+22,roof+.43,3,9,0x526d82)
    for(let j=0;j<11;j++)slab(wall,x+j*2,roof+.43,x+j*2+.12,roof+.58,3,9,silver)
  }
  wall.finish();pane.finish();lamps.finish()
}

export function buildSwfcDetail(record,catalog){
  const root=new T.Group(),shaft=new T.Group(),podium=new T.Group()
  root.name='上海环球金融中心';shaft.name='KPF · Sky Portal';podium.name='SWFC · retail and skybridge'
  shaft.position.set(record.xy[0],0,-record.xy[1])
  shaft.rotation.y=T.MathUtils.degToRad(record.rotation_deg??49.96)
  root.add(shaft,podium)
  const clock={value:new T.Vector2()}
  const strip=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const light=strip.clone()
  body(shaft,clock,strip)
  const base=catalog?.get('w165591946')
  if(base)shops(podium,base.outline,light)
  root.viewpointHide=shaft;root.selection=shaft;root.podium=podium
  root.userData.setNight=(night,neon)=>{
    clock.value.set(night,neon)
    strip.color.setScalar(.54*(1-night)+night*(.055+neon*1.6))
    light.color.setScalar(.34+.59*night)
  }
  root.userData.setNight(0,0)
  return root
}
