import * as T from 'three'

// Two supplied Century Avenue views; WZMH/ECADI heights collated at
// https://zh.wikipedia.org/wiki/上海浦东发展银行大厦 . The 185 m dimension
// includes the lantern. Fin pitch and the back of the crown are inferred.
export function buildSpdbDetail(record) {
  const root=new T.Group()
  root.name='浦东发展银行大厦 · Century Avenue'
  const outline=record.outline
  // OSM w164972437 shares four vertices with its perimeter w525709287.
  const [a,b,c,d,e,f,g]=outline
  const tower=[d,e,f,[646.5563,-21.9197],c], wing=[g,a,b,c,tower[3],f]
  const stone=0xd5cdbe, ash=0x998e83, light=0xe6decb, brass=0xb3a287
  const silver=0xbed1d2, black=0x2c363e, blue=0x517486
  const data=Array.from({length:4},()=>({positions:[],colors:[]}))
  function tri(i,p,q,r,tint) {
    const batch=data[i], col=new T.Color(tint)
    for(const v of [p,q,r]){
      batch.positions.push(...v)
      batch.colors.push(col.r,col.g,col.b)
    }
  }
  // Each elevation has its own tangent and outward projection, measured in metres.
  function face(A,B) {
    const w=Math.hypot(B[0]-A[0],B[1]-A[1]),u=(B[0]-A[0])/w,v=(B[1]-A[1])/w
    const pt=(x,y,z)=>[A[0]+x*u+z*v,y,-A[1]-x*v+z*u]
    function panel(x,y,X,Y,z,color,i=0,depth=0) {
      const pts=[pt(x,y,z),pt(X,y,z),pt(X,Y,z),pt(x,Y,z)]
      tri(i,pts[0],pts[1],pts[2],color);tri(i,pts[0],pts[2],pts[3],color)
      if(depth)for(let k=0;k<4;k++){
        const l=(k+1)%4
        const back=p=>[p[0]-depth*v,p[1],p[2]-depth*u]
        const tint=k===0?0x716d66:k===2?light:ash
        tri(0,pts[k],back(pts[k]),back(pts[l]),tint)
        tri(0,pts[k],back(pts[l]),pts[l],tint)
      }
    }
    return {pt,panel,w}
  }
  function cap(loop,y,col=ash) {
    const points=loop.map(([x,z])=>new T.Vector2(x,z))
    for(const indices of T.ShapeUtils.triangulateShape(points,[])){
      const [p,q,r]=indices.map(j=>[loop[j][0],y,-loop[j][1]])
      tri(0,p,q,r,col)
    }
  }
  const each=(loop,draw)=>loop.forEach((p,i)=>draw(face(p,loop[(i+1)%loop.length]),i))
  function grid({w,panel:P},y,h,rows,n,podium=false){
    const dx=w/n,dy=(h-y)/rows
    P(0,y,w,h,0,ash)
    for(let j=0;j<rows;j++){
      const Y=y+j*dy
      P(0,Y+.16,w,Y+1.04,.18,stone,0,.19)
      P(0,Y+1.04,w,Y+1.17,.25,light)
      P(0,Y+.05,w,Y+.18,.21,brass)
      for(let k=0;k<n;k++){
        const x=k*dx, inset=podium?.57:.37
        const tint=new T.Color(blue).lerp(new T.Color(0xacc5c8),.10+.28*j/rows+.065*Math.sin(k*23+j*5))
        const office=((j*13+Math.floor(k/3)*3)%11)<3
        P(x+.12,Y+1,x+dx-.12,Y+dy,.04,tint,office?2:1)
        P(x+.21,Y+dy-.36,x+dx-.21,Y+dy,.06,black)
        P(x+dx*.5-.038,Y+1,x+dx*.5+.038,Y+dy,.094,silver)
        P(x+.16,Y+dy-.67,x+dx-.16,Y+dy-.6,.091,silver)
        P(x+inset,Y+.29,x+dx-inset,Y+.89,.195,0xb8afa0)
        P(x+inset+.105,Y+.37,x+dx-inset-.105,Y+.82,.21,0xcebfaa)
        if(podium)P(x+.42,Y+1.17,x+dx-.42,Y+1.31,.4,brass,0,.33)
      }
    }
    for(let k=0;k<=n;k++){
      const x=k*dx,t=podium?.65:.50,l=Math.max(0,x-t),r=Math.min(w,x+t)
      P(l,y,r,h,.47,stone,0,.48)
      P(l,y,l+.105,h,.49,light)
      P(r-.11,y,r,h,.49,ash)
      if(podium){
        P(l,y,r,y+1.22,.58,ash,0,.13)
        P(l,h-2,r,h,.57,light,0,.13)
        P(l+.11,h-1.9,r-.11,h-.55,.59,brass)
      }
    }
  }
  each(wing,(s,i)=>{
    if(i===3||i===4)return
    grid(s,0,30,8,Math.round(s.w/3.7),true)
    for(const y of [4.6,26.1,29.4])s.panel(0,y,s.w,y+.34,.72,light,0,.73)
  })
  cap(wing,30)
  // The entrance is cut into the southeast bevel, not centered on an axial wall.
  each(tower,(s,i)=>{
    if(i!==0){
      grid(s,i===2||i===3?30:0,146.6,i===2||i===3?28:36,Math.round(s.w/3.7))
      s.panel(0,145.87,s.w,146.6,.62,light,0,.63)
      return
    }
    const {panel:P,w,pt}=s
    P(0,0,w,146.6,0,stone)
    const m=w/2
    for(const side of [0,w-1.45]){
      P(side,0,side+1.45,146.6,.45,stone,0,.46)
      P(side+.35,0,side+1.10,146.6,.6,light,0,.16)
      for(let j=0;j<36;j++)P(side+.4,j*4+.4,side+1.05,j*4+3.93,.62,0xc8bba8)
    }
    for(let j=0;j<28;j++){
      const y=30+j*116.6/28
      P(1.45,y,w-1.45,y+116.6/28,.05,new T.Color(0x537889).lerp(new T.Color(0xb6d9dd),.18+.56*j/28),1)
      P(1.45,y,w-1.45,y+.09,.11,0x9eb6c0)
    }
    for(let j=0;j<=10;j++){
      const x=1.47+(w-2.94)*j/10
      P(x-.062,30,x+.062,146.6,.31,silver,3,.28)
    }
    // Shallow elliptical voussoirs with a recessed steel and glass lobby.
    P(m-5,0,m+5,21,.07,black)
    for(let j=0;j<24;j++){
      const x=m-5+10*j/24,X=x+10/24
      const curve=q=>21+2.38*Math.sqrt(Math.max(0,1-((q-m)/5)**2))
      const Y=curve(x),H=curve(X)
      const A=pt(x,20,.12),B=pt(X,20,.12),C=pt(X,H,.12),D=pt(x,Y,.12)
      tri(1,A,B,C,blue);tri(1,A,C,D,blue)
      const E=pt(x,Y,.41),F=pt(X,H,.41),G=pt(X,H+.51,.41),I=pt(x,Y+.51,.41)
      tri(0,E,F,G,j%2?brass:light);tri(0,E,G,I,j%2?brass:light)
      tri(0,E,D,C,ash);tri(0,E,C,F,ash)
    }
    for(let j=0;j<5;j++){
      const Y=4*j
      P(m-5,Y,m+5,Y+3.99,.1,j===2?0x83a8aa:0x365464,j===0?2:1)
      P(m-5,Y,m+5,Y+.18,.23,silver,0,.16)
    }
    for(let j=-4;j<=4;j++)P(m+j*1.1-.05,0,m+j*1.1+.05,20.93+2.38*Math.sqrt(1-(j*.22)**2),.24,silver)
    for(let j=0;j<5;j++){
      const x=m-5+2*j
      P(x+.07,.07,x+1.93,2.9,.26,0x304e58,1)
      for(const y of [.12,2.81])P(x+.05,y,x+1.95,y+.08,.30,brass)
      for(const edge of [x+.06,x+.95,x+1.87])P(edge,.14,edge+.08,2.85,.31,silver)
      for(const edge of [x+.78,x+1.17])P(edge,.84,edge+.058,1.62,.42,light,0,.17)
    }
    for(let j=0;j<6;j++)P(m-4.99,24.23+j*.84,m+4.99,24.254+j*.84,.048,ash)
    for(let j=-2;j<=2;j++)P(m+2*j-.012,24.23,m+2*j+.012,29.05,.046,ash)
    P(m-5.9,4,m+5.9,4.25,3.08,black,0,3)
    P(m-5.92,4.23,m+5.92,4.39,3.1,silver,0,3.1)
    for(let k=-2;k<=2;k++)P(m+k*2.15-.058,4.41,m+k*2.15+.058,4.49,3.02,brass,0,3)
    for(const x of [m-4.88,m+4.88])P(x-.15,0,x+.15,4.18,2.81,brass,0,.32)
    for(let j=0;j<3;j++)P(1.44,29.05+j*.29,w-1.44,29.25+j*.29,.36,light,0,.36)
    // Paired polished lozenges on the carved stone plaque.
    for(const x of [m-.68,m+.68]){
      const p=pt(x-.86,26.55,.35),q=pt(x,25.44,.35),r=pt(x+.86,26.55,.35),t=pt(x,27.66,.35)
      tri(3,p,q,r,silver);tri(3,p,r,t,light)
    }
  })
  cap(tower,146.6)
  const axis=[(d[0]+e[0])/2-4.8,(d[1]+e[1])/2+3.89]
  const inset=factor=>tower.map(p=>p.map((x,j)=>axis[j]+factor*(x-axis[j])))
  for(const [factor,y,h,n] of [[.86,146.6,151.4,9],[.69,151.4,155.2,8],[.51,155.2,159,6],[.33,159,163.6,5],[.20,163.6,168,4],[.104,168,171,2]]){
    const ring=inset(factor)
    each(ring,({w,panel:P},i)=>{
      P(0,y,w,h,0,i===0?0x99bfca:0x6b878f,1)
      const count=i===0?n:Math.ceil(w/1.38)
      for(let k=0;k<2;k++){
        const x=k*(w-.36)
        P(x,y,x+.36,h+.5,.41,stone,0,.43)
        P(x+.12,y,x+.24,h+.92,.44,light,3,.47)
      }
      for(let j=0;j<=count;j++){
        const x=j*w/count
        P(x-.074,y,x+.074,h+.3,.22,j===0||j===count?stone:silver,3,.24)
      }
      for(let j=1;j<=3;j++)P(0,y+(h-y)*j/3-.14,w,y+(h-y)*j/3,.09,brass)
      P(0,h-.38,w,h,.28,light,0,.29)
    });cap(ring,h)
  }
  function mast(y,h,r,R){
    const point=(j,height,radius)=>[axis[0]+radius*Math.cos(j*Math.PI/8),height,-axis[1]+radius*Math.sin(j*Math.PI/8)]
    for(let j=0;j<16;j++){
      const A=point(j,y,r),B=point(j+1,y,r),C=point(j+1,h,R),D=point(j,h,R)
      tri(3,A,D,C,silver);tri(3,A,C,B,silver)
    }
  }
  mast(170,174,.72,.39);mast(174,185,.24,.055)
  const materials=data.map(({positions,colors},i)=>{
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:[.74,.23,.26,.31][i],metalness:[.04,.21,.15,.32][i]})
    const mesh=new T.Mesh(geo,mat)
    mesh.name=['Travertine and reveals','Curtain glass','Office bays','Nickel and light fins'][i]
    mesh.castShadow=i===0;mesh.receiveShadow=true
    root.add(mesh)
    return mat
  })
  root.userData.setNight=(night,neon=night)=>{
    materials[0].emissive.setHex(0xffd6a4).multiplyScalar(.034*night)
    materials[2].emissive.setHex(0xffdeac).multiplyScalar(.24*night)
    materials[3].emissive.setHex(0xb9eaff).multiplyScalar(.42*neon*night)
  }
  return root
}
