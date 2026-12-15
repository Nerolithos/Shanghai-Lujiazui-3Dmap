// 1333 Lujiazui Ring Rd. Axis in the roof plan runs SW–NE. Units: metres.
// The OSM part at 152 m marks a setback, not the top of the cupola.
import * as T from 'three'

const tau=2*Math.PI, stone=0xd8bd99, edge=0xedd7b8, base=0xb79878,
  bronze=0x8d7457, soffit=0x705943, glass=0x263846, red=0xd32628
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const circle=(x,z,r,i,n)=>[x+r*Math.cos(tau*i/n),z+r*Math.sin(tau*i/n)]
const at=([x,z],h)=>[x,h,z]

export function buildPinganDetail(record) {
  const root=new T.Group()
  root.name='中国平安金融大厦 · 1333'
  root.position.set(-238,0,-447)
  root.rotation.y=Math.atan2(.733,.68)
  const bins=Array.from({length:3},()=>({p:[],c:[],u:[],idx:[]}))
  const colors=new Map()
  function quad(a,b,c,d,col,k=0,uv=[0,0,1,0,1,1,0,1]){
    if(!colors.has(col))colors.set(col,new T.Color(col))
    const {r,g,b:blue}=colors.get(col), o=bins[k], i=o.p.length/3
    for(const pt of [a,b,c,d]){o.p.push(...pt);o.c.push(r,g,blue)}
    o.idx.push(i,i+1,i+2,i,i+2,i+3); o.u.push(...uv)
  }
  // Plan rings travel clockwise on the x,z plan (+z down).
  function wall(a,b){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]), dx=(b[1]-a[1])/len,dz=(a[0]-b[0])/len
    const p=(x,h,s)=>[a[0]-dz*x+dx*s,h,a[1]+dx*x+dz*s]
    function panel(x,y,l,h,s,col,k=0,uv){
      quad(p(x,l,s),p(x,h,s),p(y,h,s),p(y,l,s),col,k,uv)
    }
    function slab(x,y,l,h,s,t,col,k=0){
      panel(x,y,l,h,t,col,k)
      const A=p(x,l,s),B=p(x,h,s),C=p(y,h,s),D=p(y,l,s),
        E=p(x,l,t),F=p(x,h,t),G=p(y,h,t),H=p(y,l,t)
      quad(A,B,F,E,col,k);quad(H,G,C,D,col,k)
      quad(B,C,G,F,col,k);quad(E,H,D,A,soffit)
    }
    function windows(x,y,l,h,s,n,m,offset=0){
      panel(x,y,l,h,s,glass,1,[offset,0,offset,m,offset+n,m,offset+n,0])
    }
    return {p,panel,slab,windows,len}
  }
  function cap(ring,h,col){
    const pts=ring.map(([x,z])=>new T.Vector2(x,z))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(pts,[])){
      const A=at(ring[a],h),B=at(ring[b],h),C=at(ring[c],h)
      quad(A,C,B,A,col)
    }
  }
  function each(ring,fn){
    ring.forEach((a,i)=>fn(wall(a,ring[(i+1)%ring.length]),i))
  }
  function turn(x,z,n,profile){
    for(let j=1;j<profile.length;j++){
      const [lo,r]=profile[j-1],[hi,R,col,k=0]=profile[j]
      for(let i=0;i<n;i++){
        const p=(i,h,r)=>at(circle(x,z,r,i,n),h)
        quad(p(i,lo,r),p(i,hi,R),p(i+1,hi,R),p(i+1,lo,r),col,k)
      }
    }
  }
  // The red rooftop characters are built from strokes, also available in non-DOM exports.
  function sign(f,h,size,depth){
    const characters=[
      [[1,2,9,2,9,7,1,7,1,2],[5,0,5,10]],
      [[.5,.5,9.5,.5,9.5,9.5,.5,9.5,.5,.5],[2,2.5,8,2.5],[5,2.5,5,7.5],[2.4,5,7.6,5],[2,7.5,8,7.5],[6.6,5.7,7.4,6.6]],
      [[.6,1,9.4,1],[5,1,5,10],[1.4,2,3,4.4],[8.6,2,7,4.4],[0,5.5,10,5.5]],
      [[4.5,0,5.3,1.3],[.8,3.8,.8,2,9.2,2,9.2,3.8],[0,5,10,5],[4.6,2.8,2.4,6.5,9,9.8],[7.7,5,6.9,6.6,5.6,8,3.4,9,.5,9.8]]
    ]
    const u=size/10
    characters.forEach((strokes,i)=>{
      for(const stroke of strokes)for(let j=2;j<stroke.length;j+=2){
        const x=f.len/2+((i-1.5)*13-5+stroke[j-2])*u,y=h+(10-stroke[j-1])*u
        const dx=(stroke[j]-stroke[j-2])*u,dy=(stroke[j-1]-stroke[j+1])*u
        const w=u*.51/Math.hypot(dx,dy)
        const q=(t,s)=>f.p(f.len-x-dx*t+dy*w*s,y+dy*t+dx*w*s,depth)
        quad(q(-w,-1),q(-w,1),q(1+w,1),q(1+w,-1),red,2)
      }
    })
  }

  // Common podium and two projecting colonnaded wings, OSM w520990201.
  const podium=record.outline.map(([x,y])=>[(x+238)*.68+(y-447)*.733,(x+238)*.733-(y-447)*.68])
  if(T.ShapeUtils.isClockWise(podium.map(v=>new T.Vector2(...v))))podium.reverse()
  cap(podium,31.65,base)
  each(podium,(f,i)=>{
    const L=f.len, bays=Math.max(1,Math.round(L/5.5))
    f.windows(0,L,.1,25.5,-2,bays*2,6,10*i)
    f.panel(0,L,0,1.25,0,base)
    for(const [lo,hi,d,col] of [[1.25,1.8,.3,stone],[25.5,26,.65,base],[26,28,.85,stone],[28,28.4,1.1,edge],[31,31.7,.6,stone],[31.7,32.32,1.05,edge],[32.32,32.8,.55,base]]){
      f.slab(-d/2,L+d/2,lo,hi,-2.15,d,col)
    }
    f.windows(0,L,28.4,31,-.4,bays*2,1)
    for(let j=0;j<=2*bays;j++){
      const x=L*j/(2*bays)
      f.slab(x-.67,x+.67,28.4,31,-.44,.35,stone)
      if(j%2===0){
        const [a,,b]=f.p(x,0,-.78)
        turn(a,b,10,[[1.8,1.21],[2.6,1.21,base],[2.96,1.03,edge],[24.44,.89,stone],[24.8,1.17,edge],[25.5,1.21,base]])
        f.slab(x-1.28,x+1.28,25.1,25.56,-2,.5,stone)
      }
    }
    f.slab(0,.9,1.8,25.5,-3,0,base)
    f.slab(L-.9,L,1.8,25.5,-3,0,base)
  })
  // Pediment on the riverside. Project the portico past the bowed centre bays.
  const entry=wall([-13,-34],[13,-34])
  entry.windows(0,26,0,23,-11.8,10,3)
  for(let j=0;j<6;j++){
    const x=-12+j*4.8
    turn(x,-32.5,14,[[0,1.3],[1.2,1.3,base],[1.8,1.06,edge],[21,.9,stone],[21.6,1.24,edge],[22,1.24,base]])
  }
  entry.slab(-1,27,22,23.5,-13,1,edge)
  for(let i=0;i<5;i++){
    entry.slab(-1.6+i*.2,27.6-i*.2,i*.165,(i+1)*.165,-11,2.9-i*.34,i%2?base:stone)
  }
  for(let i=0;i<5;i++){
    const x=i*4.8+1
    entry.slab(x,x+4.78,7.3,7.78,-11.5,-8.8,bronze)
    entry.slab(x+.05,x+.22,.825,7.3,-11.5,-10.6,edge)
    entry.slab(x+2.3,x+2.44,.825,7.3,-11.5,-10.6,bronze)
    entry.panel(x+.22,x+4.78,.83,7.3,-11.4,glass,1)
    for(const off of [2.01,2.71])entry.slab(x+off,x+off+.1,1.6,3.3,-11.4,-10.8,edge)
  }
  const pp=entry.p
  quad(pp(-1,23.5,.7),pp(13,31,.7),pp(27,23.5,.7),pp(-1,23.5,.7),stone)
  for(const [a,b] of [[-1,13],[27,13]]){
    quad(pp(a,23.5,1.3),pp(a,23.5,-13),pp(b,31,-13),pp(b,31,1.3),0x995943)
    quad(pp(a,23.5,1.3),pp(b,31,1.3),pp(b,31.8,1.3),pp(a,24.3,1.3),edge)
  }
  for(const [x,z] of [[-71,-12],[69,-10]]){
    for(const w of [8,13,17]){
      const g=wall([x-w,z-w],[x+w,z-w])
      g.slab(0,w*2,31.8,33.3,-2*w,0,bronze)
    }
    for(let j=-2;j<=2;j++){
      const g=wall([x+j*5-2,z-8],[x+j*5+2,z-8])
      g.slab(0,4,33.3,34.1,-16,0,base)
      for(let l=0;l<8;l++)g.slab(.1,3.9,34.1,34.28,-2*l-.43,-2*l,bronze)
    }
  }
  const ring=[[-31.9,-19.91],[32.01,-22.08],[33.63,20.46],[-29.81,20.47]]
  // Deep double-storey window reveals divided by a full-height stone spine.
  each(ring,(f,i)=>{
    const L=f.len,m=L/2,n=i%2?6:9
    f.windows(0,L,31.65,166,0,2*n,32,i*23)
    f.slab(m-2.25,m+2.25,31.7,167,-.08,1.32,stone)
    f.panel(m-1.53,m+1.53,32,165,1.34,base)
    f.panel(m-1.37,m+1.37,32,165,1.37,stone)
    for(const [a,b] of [[.51,m-2.2],[m+2.2,L-.51]]){
      for(let j=0;j<=n;j++){
        const x=a+(b-a)*j/n
        f.slab(x-.48,x+.48,31.65,166,-.03,1.15,stone)
        f.panel(x-.31,x+.31,32,166,1.17,edge)
      }
      for(let j=0;j<=14;j++){
        const h=32+8.25*j
        f.slab(a-.6,b+.6,h,h+1.05,-.02,1.66,base)
        f.slab(a-.74,b+.74,h+1.05,h+1.29,1.18,1.96,edge)
        f.panel(a-.6,b+.6,h+.32,h+.92,1.68,stone)
      }
      for(let j=0;j<n;j++){
        const x=a+(b-a)*(j+.5)/n
        f.slab(x-.08,x+.08,31.7,165,0,.18,bronze)
      }
    }
    for(const h of [121.5,152.5]){
      f.slab(-1.4,L+1.4,h,h+4,-.02,2.05,stone)
      f.slab(-1.64,L+1.64,h+4,h+4.65,1.8,2.49,edge)
      f.panel(.5,L-.5,h+.83,h+3.6,2.08,base)
      f.panel(.78,L-.78,h+1.06,h+3.37,2.1,stone)
    }
    f.slab(-1,L+1,164.4,166.4,0,1.68,stone)
    f.slab(-2,L+2,166.4,167.15,-.4,2.15,edge)
    if(i%2){
      f.slab(0,L,150,161,.1,2.56,base)
      f.panel(.7,L-.7,150.8,160.2,2.58,stone)
      sign(f,151.6,7.9,2.68)
    }
  })
  cap(ring,167.15,base)
  // Windowed rotunda and fluted leaded dome. 170 m main cornice; finial to 203.
  const N=48
  const drum=Array.from({length:N},(_,i)=>circle(0,0,20.36,i,N))
  each(drum,(f,i)=>{
    f.windows(0,f.len,149,173,0,1,4,i)
    f.slab(-.42,.42,149,173,-.1,.77,stone)
    if(i%4===0)f.slab(-1,1,149,173,-.1,1.08,edge)
  })
  turn(0,0,N,[[166,21.1],[167,21.6,base],[168,21.6,edge],[168.2,20.6,bronze],[169.7,20.6,stone],[170,21.5,edge],[170.3,20,base],[173,20,stone],[173.4,21.8,edge],[174.1,21.8,base],[174.6,20.15,edge]])
  const dome=(j)=>[174.6+22.4*Math.sin(j*1.42/17),20.15*Math.cos(j*1.42/17)]
  const bands=[dome(0)]
  for(let j=1;j<=17;j++){
    const [h,r]=dome(j)
    bands.push([h-.16,r+.08,0x374456],[h,r,0x74767b])
  }
  turn(0,0,N,bands)
  for(let i=0;i<N;i++){
    const w=i%4===0?.125:.046
    for(let j=0;j<17;j++){
      const p=(j,k)=>{
        const [h,r]=dome(j)
        return at(circle(0,0,r+.18,i+k*w,N),h)
      }
      quad(p(j,-1),p(j+1,-1),p(j+1,1),p(j,1),i%4===0?0xb79e7b:0x87929a)
    }
  }
  turn(0,0,24,[[196,3.25],[197.3,3.32,bronze],[197.7,3.62,edge],[198,2.43,base],[199.9,2.33,glass],[200.3,2.72,bronze],[201.5,1.82,0x39404b],[202,.36,bronze],[203,.09,edge]])
  const night={value:0}
  bins.forEach(({p,c,u,idx},k)=>{
    const g=new T.BufferGeometry()
    for(const [name,array,n] of [['position',p,3],['color',c,3],['uv',u,2]])g.setAttribute(name,new T.Float32BufferAttribute(array,n))
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:k===1?.29:.7,metalness:k===1?.22:.07})
    if(k===1)mat.onBeforeCompile=s=>{
      s.uniforms.paNight=night
      s.vertexShader='varying vec2 paUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaUv=uv;')
      s.fragmentShader='varying vec2 paUv; uniform float paNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec2 v=fract(paUv); vec2 fw=fwidth(paUv);
        float suite=fract(sin(dot(floor(paUv*vec2(.29,1.)),vec2(73.5,21.124)))*735.4);
        float mask=smoothstep(.06,.12+fw.x,min(v.x,1.-v.x))*smoothstep(.08,.18+fw.y,v.y)*(1.-smoothstep(.83,.92+fw.y,v.y));
        mask=mix(mask,.53,smoothstep(.15,.74,max(fw.x,fw.y)));
        diffuseColor.rgb*=.48+mask*(.52+.24*suite);
        totalEmissiveRadiance+=mix(vec3(.012,.023,.04),vec3(.64,.45,.23)*step(.51,suite)*mask*(.29+.61*smoothstep(.58,.8,v.y)),paNight);
      `)
    }
    const mesh=new T.Mesh(g,mat)
    mesh.name=['Travertine, columns & dome','Deep bronze glazing','Ping An channel letters'][k]
    mesh.castShadow=k!==2;mesh.receiveShadow=true;root.add(mesh)
  })
  root.userData.setNight=(n,e=0)=>{
    night.value=n
    const a=.024*n+.13*n*e
    root.children[0].material.emissive.setRGB(a,a*.59,a*.25)
    root.children[2].material.emissive.setRGB(.13+n*(.42+e),.016*n,.006*n)
  }
  return root
}
