import * as T from 'three'

// Original twin-jet silhouettes. Coordinates: metres; -Z nose, +X starboard.
// The terminal fleet uses one tiny instance batch; only the binocular target
// gets a detailed mesh and a procedurally painted skin.
export const dimensions = [
  {length:37.57, span:35.80, width:3.95, fin:8.8},
  {length:66.80, span:64.75, width:5.96, fin:13.0}
]

const white=0xf1f5f6, silver=0xbbc9d2, edge=0xe2e9ed, dark=0x263b49, inlet=0x12232e
const plate=0x91a5b5, seam=0x536973, hot=0x9c6747
const flat=[0,1], tau=2*Math.PI

function livery(wide){
  if(typeof document==='undefined')return {}
  const canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=512
  const c=canvas.getContext('2d')
  const lamps=document.createElement('canvas')
  lamps.width=1024;lamps.height=256
  const lit=lamps.getContext('2d')
  lit.fillStyle='black';lit.fillRect(0,0,1024,256)
  lit.scale(.5,.5)
  c.fillStyle='white';c.fillRect(0,0,2048,512)
  const navy=wide?'#103c61':'#163750', wave=wide?'#16898f':'#b33039', trim=wide?'#ecba6b':'#ea9d71'
  function path(color,d){c.fillStyle=color;c.fill(new Path2D(d))}
  c.save();c.beginPath();c.rect(0,5,2048,369);c.clip()
  const pearl=c.createLinearGradient(0,8,0,368)
  pearl.addColorStop(0,'#e2ebef');pearl.addColorStop(.33,'#ffffff')
  pearl.addColorStop(.63,'#e7eff1');pearl.addColorStop(1,'#a9bdc9')
  c.fillStyle=pearl;c.fillRect(0,5,2048,369)
  // Wrap a river around the nose, lower fuselage and tail cone.
  path(navy,'M0 307 Q500 279 1200 259 Q1630 250 2010 0 H2048 V374 H0Z')
  path(wave,'M0 276 C580 234 1290 325 1770 111 L1950 6 H2048 Q1720 231 1260 272 Q770 295 0 301Z')
  path(trim,'M0 269 Q360 232 1120 249 Q1590 249 1820 80 Q1580 257 1120 255 Q364 237 0 275Z')
  // Cockpit panes follow the radome's curvature. The centre mullion is
  // shared by the two mirrored faces of this texture.
  c.save();c.scale(wide?.81:1,1)
  path(wide?'#182e3e':'#c6d4db','M89 9 H170 L223 87 L248 130 L220 148 L120 131 L92 82Z')
  path('#173142','M99 12 H157 L180 72 L115 87 L100 69Z')
  path('#193c4e','M121 92 L184 78 L217 108 L204 131 L137 124Z')
  path('#1d4255','M221 112 L237 128 L219 139 L210 133Z')
  path('#5b8195','M105 18 H147 L158 46 L116 62Z')
  c.restore()
  const doors=wide?[210,650,1330,1695]:[294,1696]
  const windowSpacing=wide?16.4:28
  const paneWidth=wide?9:15
  function rect(x,y,w,h,r,fill,outline){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
    if(outline){c.strokeStyle=outline;c.lineWidth=1.7;c.stroke()}
  }
  for(const x of doors){
    const w=wide?30:48
    rect(x-w/2,118,w,117,6,'#eaf0f4','#657783')
    rect(x-w*.16,145,w*.32,19,5,'#273c51')
    rect(x,179,w*.38,5,2,'#9aa5ac')
    c.fillStyle=wave;c.fillRect(x-w*.25,129,w*.5,4)
  }
  for(let x=doors[0]+windowSpacing*1.6;x<doors.at(-1)-windowSpacing;x+=windowSpacing){
    if(doors.some(i=>Math.abs(i-x)<1.55*windowSpacing))continue
    rect(x-paneWidth/2,147,paneWidth,23,6,'#173043','#9baeba')
    rect(x-paneWidth*.29,151,paneWidth*.56,6,2,'#537a8e')
    lit.fillStyle=['#fcd390','#ffe8bb','#745740','#ffdfca','#392e2e'][Math.floor(x*1.041)%5]
    lit.beginPath();lit.roundRect(x-paneWidth/2,148,paneWidth,20,4);lit.fill()
  }
  c.fillStyle=navy
  // A geometric river crest reads in either direction on the mirrored UV.
  c.save();c.translate(wide?280:365,106)
  for(let k=0;k<3;k++){
    c.translate(0,9)
    path(k===1?wave:navy,'M0 2 Q44 -9 106 1 T240 -4 Q183 16 106 7 T0 6Z')
  }
  c.restore()
  c.fillStyle=wave;c.fillRect(wide?280:365,96,64,4)
  for(const x of [500,1490])rect(x,242,wide?65:92,42,5,'rgba(255,255,255,.06)','#6e8492')
  c.restore()
  // Fin and wing panels occupy neighbouring cells of the same atlas.
  c.save();c.translate(0,376);c.scale(.3125,.133)
  c.fillStyle=navy;c.fillRect(0,0,2048,1024)
  path(wave,'M0 790 C740 950 1440 405 2048 100 V1024 H0Z')
  path('#f1f3ed','M0 700 Q1050 970 1900 115 Q1220 1030 0 820Z')
  path(trim,'M550 901 Q1380 735 1970 385 Q1260 950 550 901Z')
  c.restore()
  c.save();c.translate(650,376)
  const alloy=c.createLinearGradient(0,0,0,136)
  for(const [y,v] of [[0,'#8398a9'],[.038,'#e0e8ea'],[.09,'#f8fafb'],
    [.135,'#b8c3c8'],[.15,'#fff'],[.66,'#ecf0f3'],[.71,'#c0d1d8'],[.75,'#fff'],[1,'#c6d3dc']]){
    alloy.addColorStop(y,v)
  }
  c.fillStyle=alloy;c.fillRect(0,0,1398,136)
  for(const y of [20,85,98,123]){
    c.fillStyle=y===98?'#738a99':'#aab9c3'
    c.fillRect(0,y,1398,y===98?1.5:.7)
  }
  for(let i=0;i<=15;i++){
    const x=80*i+47
    c.fillStyle='rgba(108,125,135,.48)'
    c.fillRect(x,5,1,123)
    if(i%3===1)c.fillRect(x+2,92,2,42)
    if(i>2&&i<14){
      c.fillStyle='#b5c1c6'
      c.beginPath();c.ellipse(x+28,72,12,3,0,0,tau);c.fill()
      c.fillStyle='#eff4f6';c.fillRect(x+21,71,14,1)
    }
  }
  c.fillStyle=navy;c.fillRect(1136,20,10,63)
  c.fillStyle=wave;c.fillRect(1154,20,5,63)
  c.restore()
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const cabin=new T.CanvasTexture(lamps)
  cabin.colorSpace=T.SRGBColorSpace
  return {map:tex,emissiveMap:cabin}
}

export function airframe(wide=false,detail=true){
  const dims=dimensions[+wide]
  const S=dims.span/2,L=dims.length,R=dims.width/2
  const pos=[],colors=[],uv=[],indices=[],paint=new T.Color()
  const navy=wide?0x103c61:0x163750, accent=wide?0x16898f:0xb33039
  function vertex(x,y,z,color,u=flat[0],v=flat[1]){
    const i=pos.length/3
    pos.push(x,y,z);paint.set(color).toArray(colors,i*3);uv.push(u,v);return i
  }
  function strips(rows,flip=false){
    for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
      const [a,b,c,d]=[rows[i-1][j-1],rows[i][j-1],rows[i][j],rows[i-1][j]]
      if(flip)indices.push(a,c,b,a,d,c);else indices.push(a,b,c,a,c,d)
    }
  }
  function discShell(profile,x,y,segments){
    const rows=profile.map(([z,r,color])=>Array.from({length:segments+1},(_,i)=>{
      const a=i*tau/segments
      return vertex(x+r*Math.sin(a),y+r*Math.cos(a),z,color)
    }))
    strips(rows)
  }
  // Ring stations [longitudinal fraction, radius, centre height].
  const body=detail?[
    [0,.003,-.19],[.004,.197,-.18],[.012,.34,-.15],[.025,.50,-.125],
    [.042,.625,-.093],[.056,.713,-.056],[.072,.812,.001],[.093,.921,.015],
    [.117,.972,.009],[.15,1,0],[.24,1,0],[.45,1,0],[.67,1,0],[.757,1,0],
    [.79,.986,.015],[.825,.943,.049],[.85,.884,.107],[.88,.768,.201],
    [.923,.555,.369],[.961,.328,.489],[.99,.165,.564],[1,.11,.573]
  ]:[[0,.04,-.19],[.03,.53,-.1],[.09,.92,0],[.15,1,0],[.76,1,0],[.87,.8,.17],[1,.11,.57]]
  const n=detail?24:5
  for(const sign of [-1,1]){
    strips(body.map(([f,r,h])=>Array.from({length:n+1},(_,i)=>{
      const a=i*Math.PI/n
      const color=detail?0xffffff:i===n?navy:i===n-1?accent:white
      return vertex(sign*R*r*Math.sin(a),R*(h+r*Math.cos(a)),L*(f-.5),color,
        detail?f:0,detail?1-(8+360*i/n)/512:1)
    })),sign<0)
    // Cambered leading edge, swept panels, inboard kink, raked winglet.
    function foil(sections,vertical=false,mainWing=false){
      const profile=detail?[[0,0],[.034,.61],[.14,.93],[.32,1],[.68,.53],[.72,.47],[.735,.44],[.99,.07],[1,0],[.99,-.13],[.73,-.33],[.712,-.36],[.68,-.4],[.30,-.62],[.09,-.57],[.016,-.34],[0,0]]:
        [[0,0],[.3,1],[1,0],[.29,-.59],[0,0]]
      const rows=sections.map(([f,h,a,b,t,color])=>profile.map(([p,y],j)=>{
        const z=L*(a+(b-a)*p)
        if(vertical)return vertex(sign*y*R*t,h*dims.fin,z,detail?0xffffff:navy,
          detail?.005+.30*p:0,detail?(.003+.26*h):1)
        const tone=color??(j===0||j===1||p===1?edge:detail&&(j===5||j===11)?plate:j>8?silver:0xcbd5dc)
        if(detail&&mainWing){
          return vertex(sign*f*S,h*R+y*t*R,z,tone,.322+.67*f,.258-.25*p)
        }
        return vertex(sign*f*S,h*R+y*t*R,z,tone)
      }))
      strips(rows)
    }
    const wings=wide?[
      [.058,-.30,-.157,.109,.29],[.32,-.04,-.053,.133,.19],
      [.58,.24,.044,.179,.106],[.855,.62,.151,.223,.061],
      [.946,.865,.202,.251,.041,navy],[.982,1.126,.236,.266,.028,accent],[1,1.48,.265,.281,.005,navy]
    ]:[
      [.068,-.33,-.134,.122,.26],[.33,-.125,-.056,.126,.194],
      [.61,.095,.043,.163,.127],[.918,.368,.161,.211,.047],
      [.949,.428,.178,.222,.037,navy],[.978,.761,.199,.233,.023,accent],[1,1.318,.235,.25,.006,navy]
    ]
    foil(detail?wings:[wings[0],wings[1],wings[3],wings[6]],false,true)
    foil([[.028,.405,.29,.438,.117],[.323,.636,.418,.47,.03],[.356,.68,.45,.469,.006]])
    if(sign>0)foil([[0,.12,.222,.467,.158],[0,.24,.284,.464,.135],[0,.958,.398,.46,.041],[0,1,.409,.455,.012]],true)
    const radius=R*(wide?.634:.608),x=sign*S*(wide?.298:.322),y=R*(wide?-.949:-1.01)
    const front=L*(wide?-.129:-.147),len=L*(wide?.089:.114)
    const shell=detail?[
      [.193,.004,0x637282],[.21,.155,0x8e9aa0],[.29,.235,inlet],[.292,.77,inlet],
      [.11,.819,dark],[.019,.818,seam],[0,.864,edge],[.003,.939,edge],[.035,.971,silver],
      [.049,.983,silver],[.054,.987,navy],[.111,1,navy],[.156,1,accent],[.178,1,accent],
      [.19,1,white],[.63,.963,white],[.641,.954,seam],[.654,.95,silver],[.755,.901,plate],
      [.773,.875,edge],[.775,.678,dark],[.708,.466,dark],[.823,.461,hot],[.965,.365,seam],
      [.973,.35,edge],[.968,.289,inlet],[.963,.195,inlet],[1.1,.01,plate]
    ]:[[.12,.01,inlet],[0,.792,inlet],[.01,.971,edge],[.11,1,accent],[.69,.885,silver],[.92,.28,dark],[.96,0,dark]]
    discShell(shell.map(([t,r,c])=>[front+t*len,r*radius,c]),x,y,detail?32:8)
    if(!detail)continue
    // Underwing pylons and canoe fairings along the flap hinge.
    const station=Math.abs(x)/S
    foil([[station-.018,-.14,-.062,.051,.16],[station,-.47,-.088,.014,.138],
      [station+.018,-.14,-.062,.051,.16]])
    for(let k=0;k<21;k++){
      const fan=(u,t)=>{
        const a=tau*(k+t)/21
        return vertex(x+Math.sin(a)*radius*u,y+Math.cos(a)*radius*u,front+len*(.27-.04*t),t>.7?seam:0x273845)
      }
      strips([[fan(.225,0),fan(.225,.39)],[fan(.55,.05),fan(.55,.765)],[fan(.805,.275),fan(.805,.99)]])
    }
    const fairings=wide?[[.408,-.025,.14],[.593,.208,.181],[.76,.476,.206]]:
      [[.408,-.133,.135],[.593,.010,.163],[.76,.171,.186]]
    for(const [f,h,z] of fairings){
      const radius=R*.081
      discShell([[-.065,.02],[-.033,1],[0,.9],[.025,.49],[.038,.008]]
        .map(([t,r])=>[(z+t)*L,r*radius,silver]),sign*f*S,h*R,8)
    }
  }
  discShell([[.498*L,.113*R,silver],[.5*L,.09*R,dark],[.497*L,.001*R,inlet]],0,.573*R,detail?24:8)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
  return g
}

export function detailedJet(wide){
  const jet=new T.Mesh(airframe(wide),new T.MeshStandardMaterial({
    side:T.DoubleSide,vertexColors:true,roughness:.47,metalness:.075,
    ...livery(wide),emissive:0xffffff,emissiveIntensity:0,fog:false
  }))
  jet.name=wide?'Airliner · long haul':'Airliner · short haul'
  jet.frustumCulled=false;jet.visible=false;jet.matrixAutoUpdate=false
  return jet
}
