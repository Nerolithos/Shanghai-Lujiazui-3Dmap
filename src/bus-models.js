import * as THREE from 'three'

// Local metres: nose +X, roof +Y, passenger doors +Z. Bake each variant
// into one indexed mesh, including the interior behind the glass.
function bus(neo, near) {
  const position=[], normal=[], color=[], finish=[], uv=[], index=[]
  const ink=0x14222b, seal=0x273338, silver=0xabb5ae, enamel=0xf4f4e9
  const jade=neo?0x66be75:0x51b23c, stripe=neo?0x057e71:0xf9be1c
  const glass=neo?0x426677:0x375260, rubber=0x171b20, brass=0xf3b535
  const rgb=new THREE.Color(), a=new THREE.Vector3(), b=new THREE.Vector3()
  const up=[0,1,0], down=[0,-1,0]
  function face(dir,c,f,p,q,r,s) {
    a.set(...q).sub(b.set(...p))
    b.set(r[0]-p[0],r[1]-p[1],r[2]-p[2])
    a.cross(b).normalize()
    const flip=a.x*dir[0]+a.y*dir[1]+a.z*dir[2]<0
    if(flip) a.negate()
    rgb.set(c)
    const i=finish.length
    for(const v of [p,q,r,s]){
      position.push(...v); normal.push(a.x,a.y,a.z)
      color.push(rgb.r,rgb.g,rgb.b); finish.push(f)
    }
    uv.push(0,0,1,0,1,1,0,1)
    if(flip)index.push(i,i+2,i+1,i,i+3,i+2)
    else index.push(i,i+1,i+2,i,i+2,i+3)
  }
  function flat(y,x1,x2,z1,z2,c,f=0,dir=up){
    face(dir,c,f,[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2])
  }
  // Panel coordinates: horizontal axis along the face, then height.
  function panel(end,sign) {
    const point=(u,v,w)=>end?[w*sign,v,u]:[u,v,w*sign]
    const dir=end?[sign,0,0]:[0,0,sign]
    return (u,l,h,j,w,c,f=0)=>face(dir,c,f,
      point(u,l,w),point(h,l,w),point(h,j,w),point(u,j,w))
  }
  function box(x,y,z,l,h,d,c,f=3){
    const x1=x-l/2,x2=x+l/2,y1=y-h/2,y2=y+h/2,z1=z-d/2,z2=z+d/2
    for(const s of [-1,1]){
      panel(false,s)(x1,y1,x2,y2,s*z+d/2,c,f)
      panel(true,s)(z1,y1,z2,y2,s*x+l/2,c,f)
    }
    flat(y2,x1,x2,z1,z2,c,f); flat(y1,x1,x2,z1,z2,c,f,down)
  }
  function wheel(x,s){
    const steps=near?20:8, z=s*1.238
    const arc=(i,r,d=0)=>[x+r*Math.cos(i*2*Math.PI/steps),.466+r*Math.sin(i*2*Math.PI/steps),z+d*s]
    for(let i=0;i<steps;i++){
      const p=arc(i,.466), q=arc(i+1,.466)
      face([p[0]-x,p[1]-.466,0],rubber,2,p,q,arc(i+1,.466,-.315),arc(i,.466,-.315))
      face([0,0,s],rubber,2,p,q,arc(i+1,.28,.012),arc(i,.28,.012))
      if(near){
        face([0,0,s],silver,3,arc(i,.28,.012),arc(i+1,.28,.012),arc(i+1,.214,-.012),arc(i,.214,-.012))
        face([0,0,s],i%2?seal:silver,3,arc(i,.214,-.012),arc(i+1,.214,-.012),arc(i+1,.126),arc(i,.126))
      }
    }
    const hub=near?.126:.28
    // Polygon fan rooted at rim, alternating two-triangle strips.
    for(let i=1;i<steps/2;i++)face([0,0,s],silver,3,arc(0,hub),arc(2*i-1,hub),arc(2*i,hub),arc(2*i+1,hub))
    if(near)panel(false,s)(x-.055,.411,x+.055,.521,1.244,seal,3)
  }
  // Both ends use the same route number; these are illustrative, not live services.
  function destination(P,u,y,d,size){
    const code=neo?'822':'939'
    const segments=['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011']
    const bars=[[0,2,1,.15],[.85,1,.15,1],[.85,0,.15,1],[0,0,1,.15],[0,0,.15,1],[0,1,.15,1],[0,1,1,.15]]
    for(const digit of code){
      bars.forEach(([x,v,w,h],i)=>{
        if(segments[digit][i]==='1') P(u+x*size,y+v*size,u+(x+w)*size,y+(v+h)*size,d,0xffb135,4)
      })
      u+=1.34*size
    }
  }
  const axles=[-3.26,2.82]
  flat(.537,-5.14,5.14,-1.22,1.22,0x555f5d,3)
  flat(.275,-5.14,5.14,-1.15,1.15,rubber,2,down)
  flat(2.942,-5.14,5.14,-1.128,1.128,enamel)
  if(near)flat(2.868,-5.14,5.14,-1.21,1.21,0xcecebf,3,down)
  box(-1.06,3.055,0,neo?6.6:3.78,.224,1.77,0xdedfd8,0)
  if(near){
    for(const x of [-2.18,-1.1,-.02]){
      flat(3.169,x-.42,x+.42,-.68,.68,seal,3)
      for(let i=0;i<13;i++)flat(3.173,x-.4+i*.062,x-.378+i*.062,-.68,.68,silver,3)
    }
    box(2.5,2.99,0,1.08,.096,.85,silver)
    box(2.5,3.043,0,.97,.036,.77,enamel)
  }
  for(const s of [-1,1]){
    const P=panel(false,s), dir=[0,0,s]
    // Beltline, rounded shoulder and moulded wheel arches.
    P(-5.14,1.031,5.14,1.174,1.24,enamel)
    P(-5.14,2.632,5.14,2.83,1.24,neo?jade:enamel)
    face(dir,neo?jade:enamel,0,[-5.14,2.83,s*1.24],[5.14,2.83,s*1.24],[5.14,2.942,s*1.128],[-5.14,2.942,s*1.128])
    if(near){

      P(-5.14,1.156,5.14,1.25,1.246,ink,3)
      P(-5.14,2.548,5.14,2.65,1.246,ink,3)
      P(-5.14,2.763,5.14,2.79,1.245,stripe)

    }
    let from=-5.14
    for(const x of [...axles,null]){
      const end=x===null?5.14:x-.55
      P(from,.255,end,1.035,1.24,enamel)
      P(from,.248,end,.423,1.247,jade)
      if(near)P(from,.239,end,.273,1.25,seal,3)
      if(x===null) break
      wheel(x,s)
      const n=near?12:4
      for(let i=0;i<n;i++){
        const edge=(k,r,top=false)=>[x-r*Math.cos(k*Math.PI/n),top?1.035:.466+r*Math.sin(k*Math.PI/n),s*1.24]
        face(dir,enamel,0,edge(i,.55),edge(i+1,.55),edge(i+1,.55,true),edge(i,.55,true))
        if(near)face(dir,seal,3,edge(i,.55),edge(i+1,.55),edge(i+1,.49),edge(i,.49))
      }
      from=x+.55
    }
    // Green/yellow sweep with offset crest and rear service panels.
    const n=near?64:8
    const curve=(i,offset,d)=>{
      const t=i/n, x=-5.14+10.28*t
      const y=.642+.207*Math.cos(t*8.5+.28)+.077*t
      return [x,y+offset,s*d]
    }
    for(let i=0;i<n;i++){
      const x=curve(i+.5,0,0)[0]
      if(axles.some(a=>Math.abs(x-a)<(near?.63:.64))) continue
      for(const [lo,hi,c] of [[-.115,.067,jade],[.098,.145,stripe]]){
        face(dir,c,0,curve(i,lo,1.251),curve(i+1,lo,1.251),curve(i+1,hi,1.251),curve(i,hi,1.251))
      }
    }
    const breaks=[-5.14,-3.53,-1.93,-.68,.74,2.14,3.61,5.14]
    for(let i=0;i<breaks.length-1;i++){
      const l=breaks[i],r=breaks[i+1], door=s>0&&(i===3||i===6)
      if(near){
        P(l,1.17,l+.086,2.635,1.249,ink,3)
        if(door){
          const mid=(l+r)/2
          for(const start of [l,mid]){
            const stop=start+(r-l)/2
            P(start,.26,stop,1.255,1.258,ink,3)
            P(start,1.25,start+.061,2.56,1.258,ink,3)
            P(stop-.061,1.25,stop,2.56,1.258,ink,3)
            P(start+.061,1.25,stop-.061,2.55,1.254,glass,1)
            P(start+.061,.48,stop-.061,1.091,1.265,glass,1)
            P(start+.025,.275,stop-.025,.315,1.266,brass)
            box(start+.135,1.48,1.153,.032,1.39,.032,brass)
          }
        }else{
          P(l+.086,1.24,r,2.56,1.24,glass,1)
          if(!neo)P(l+.081,2.22,r,2.25,1.25,ink,3)
          P(r-.042,1.2,r,2.63,1.252,ink,3)
        }
      }else{
        P(l,1.17,r,2.635,1.24,glass,1)
        if(door)P(l,.26,r,1.18,1.26,ink,3)
      }
    }
    if(near){
      for(let i=0;i<9;i++)P(-5.03,.53+i*.046,-4.16,.552+i*.046,1.26,seal,3)
      for(const x of [-4.96,-2.5,1.87,3.49]) P(x,.46,x+.117,.52,1.259,0xff9d1e,4)
      for(const x of [-2.46,-1.69,-.836,1.006,1.85])P(x,.27,x+.012,1.11,1.255,silver,3)
      P(2.32,2.171,3.32,2.55,1.259,ink,3)
      const sideDisplay=s>0?P:(u,v,w,h,...rest)=>P(5.64-w,v,5.64-u,h,...rest)
      destination(sideDisplay,2.61,2.239,1.265,.109)
      box(5.12,2.44,s*1.373,.086,.06,.39,seal)
      box(5.133,2.224,s*1.516,.152,.415,.154,ink)
      for(const x of [-4.59,-3.79,-2.91,-2.08,-1.25,-.42,.41,1.24,2.07,2.9,4.55]){
        if(s>0&&(x>3.4||Math.abs(x)<.8))continue
        const y=axles.some(a=>Math.abs(a-x)<.72)?1.08:.944
        box(x,y-.219,s*.826,.078,.42,.145,seal)
        box(x,y,s*.826,.445,.116,.52,0x306c8c)
        box(x-.203,y+.318,s*.826,.086,.625,.524,0x285275)
        box(x-.203,y+.638,s*.826,.08,.048,.438,brass)
      }
      box(-.24,2.31,s*.56,8.93,.041,.041,brass)
      for(const x of [-3.46,-1.78,-.76,.82,2.65,3.61])box(x,1.44,s*.56,.044,1.79,.044,brass)
    }

    const E=panel(true,s), front=s>0
    // Chamfered corners and curved roof cap.
    for(const side of [-1,1]){
      const steps=near?5:1
      for(let k=0;k<steps;k++){
        const edge=(t,y)=>[(5.14+.17*Math.sin(t*Math.PI/2))*s,y,(1.07+.17*Math.cos(t*Math.PI/2))*side]
        const roof=t=>[(5.14+.058*t)*s,2.942,(1.128-.17*t)*side]
        const l=k/steps,r=(k+1)/steps
        const corner=(low,high,c)=>face([s,0,side],c,0,
          edge(l,low),edge(r,low),edge(r,high),edge(l,high))
        corner(.255,1.17,neo&&!front?jade:enamel)
        corner(1.17,2.636,ink)
        corner(2.636,2.83,neo?jade:enamel)
        face([s,1,side],enamel,0,edge(l,2.83),edge(r,2.83),roof(r),roof(l))
      }
    }
    face([s,1,0],enamel,0,[5.31*s,2.83,-1.07],[5.31*s,2.83,1.07],
      [5.198*s,2.942,.958],[5.198*s,2.942,-.958])
    face(up,enamel,0,[5.14*s,2.942,-1.128],[5.14*s,2.942,1.128],
      [5.198*s,2.942,.958],[5.198*s,2.942,-.958])
    E(-1.07,.255,1.07,1.17,5.31,neo&&!front?jade:enamel)
    E(-1.07,.26,1.07,.41,5.315,jade)
    E(-1.07,1.17,1.07,2.48,5.31,glass,1)
    E(-1.07,2.48,1.07,2.83,5.31,ink,3)
    if(near){
      E(-1.07,1.074,1.07,front?1.19:1.45,5.318,ink,3)
      E(-1.07,2.789,1.07,2.83,5.316,neo?jade:enamel)
      const signPanel=front?(u,v,w,h,...rest)=>E(-w,v,-u,h,...rest):E
      destination(signPanel,-.206,2.523,5.323,.108)
      E(-.237,.453,.237,.604,5.33,brass)
      for(let i=0;i<7;i++)E(-.203+i*.061,.485,-.168+i*.061,.568,5.335,ink,3)
      for(const z of [-.85,.85]){
        if(front){
          const rim=[[-.2,-.108],[-.132,-.178],[.135,-.178],[.198,-.13],
            [.198,.118],[.147,.177],[-.125,.177],[-.2,.113]]
          const pt=(k,d)=>[5.31+.02*d,.829+rim[k][1]*(1-.15*d),z+rim[k][0]*(1-.15*d)]
          for(let k=0;k<8;k++)face([1,0,0],seal,3,pt(k,0),pt((k+1)%8,0),pt((k+1)%8,1),pt(k,1))
          for(let k=1;k<7;k+=2)face([1,0,0],ink,3,pt(0,1),pt(k,1),pt(k+1,1),pt(k+2,1))
        }else E(z-.178,.668,z+.178,1.43,5.322,0x74201a,3)
        E(z-.128,.782,z+.128,.912,5.334,front?0xf8f5e1:0xf83121,4)
        E(z-.128,.704,z+.128,.742,5.334,brass,4)
        if(!front)E(z-.064,.942,z+.064,1.34,5.334,0xea241c,4)
      }
      if(front){
        box(4.987,1.093,-.468,.385,.31,1.153,seal)
        for(const z of [-.964,.073])face([1,0,0],ink,3,[5.326,1.18,z],[5.326,1.18,z+.053],
          [5.326,1.43,z+.84],[5.326,1.43,z+.76])
        E(-.62,.748,.62,.79,5.318,silver,3)
        E(-.12,.785,.12,.863,5.319,stripe)
      }else{
        for(let i=0;i<7;i++)E(-.63,.71+i*.049,.63,.73+i*.049,5.323,seal,3)
        E(-.7,1.25,.7,1.301,5.327,0xcb2628,4)
      }
    }
  }
  const g=new THREE.BufferGeometry()
  for(const [key,data,stride] of [['position',position,3],['normal',normal,3],['color',color,3],['finish',finish,1],['uv',uv,2]]){
    g.setAttribute(key,new THREE.Float32BufferAttribute(data,stride))
  }
  g.setIndex(index)
  return g
}

export function createBusTemplates(){
  return [false,true].map((neo,i)=>({
    key:'bus'+i,kind:'bus',count:0,geometry:bus(neo,false),detailGeometry:bus(neo,true),
    length:10.62,width:2.48,lampPoints:{front:[5.34,.85,.85],rear:[-5.34,.85,.85]}
  }))
}
