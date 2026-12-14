import { interiorShader } from './pudong-night.js'
import { neonSchedule } from './river-night.js'
import * as THREE from 'three'

// Near-field exterior kit for the local Lujiazui export. The registered GLB,
// coordinates, skyline and roof heights stay untouched. The details are an
// interpretation of local building types, not observations of specific flats.
const CLADDING = {
  ivory: 0xe4ddcc, chalk: 0xece0c9, salmon: 0xd9b59a, brick: 0xb37658,
  gallery: 0xc6c9c5, works: 0xb7c2c1,
  pearl: 0x94aeb5, jade: 0x7e9e9e, navy: 0x627d90, mist: 0x93a8b2, bronze: 0xa98966
}
const CURTAIN = new Set(['mist','jade','navy','bronze','pearl'])
const BASE = new Set(['BCB7AA','647276','526C74'])
const TILE = 72, RANGE = 83, PANEL_RANGE = 164
const DETAIL_END = 76, REBUILD = 1.25
const UP = new THREE.Vector3(0,1,0)
const key = (x,z) => x*10000 + z
export const LIMITS = Object.freeze({ triangles: 166000, draws: 45, range: RANGE, panelRange: PANEL_RANGE })

// Stable across machines, rebuilds and camera visits. Column and floor receive
// independent seeds so domestic fittings vary without randomising the structure.
function mix(n) {
  n = Math.imul(n ^ n>>>16, 0x7feb352d)
  n = Math.imul(n ^ n>>>15, 0x846ca68b)
  return (n ^ n>>>16) >>> 0
}
function hash(text) {
  let h=2166136261
  for(const c of text) h=Math.imul(h ^ c.charCodeAt(0),16777619)
  return mix(h)
}
const wallsIn = (map,nodes,exclude) => {
  const blocks = new Map(), walls=[]
  const p=new THREE.Vector3(), normal=new THREE.Vector3(), right=new THREE.Vector3()
  const w0=new THREE.Vector3(), normalMatrix=new THREE.Matrix3()
  for (const record of map.buildings) {
    const owner=nodes.get(record.id)
    if (!owner || exclude.has(record.id) || record.landmark || !Object.hasOwn(CLADDING,record.material)) continue
    const residential=record.use==='housing'
    const commercial=record.use==='retail'
    const districtSeed=hash(record.id)
    const entrances=new Map()
    owner.traverse(mesh=>{
      if (!mesh.isMesh || !mesh.geometry.index) return
      const material=mesh.material.name.split(' • ').at(-1)
      const base=BASE.has(material)
      if (!base && !Object.hasOwn(CLADDING,material)) return
      const glass=CURTAIN.has(material) || material==='526C74'
      const {index,attributes:{position,normal:N,uv}}=mesh.geometry
      if(!N || (!base&&!uv))return
      normalMatrix.getNormalMatrix(mesh.matrixWorld)
      // The Blender exporter triangulates each lofted elevation quad as two
      // consecutive triangles. Ignore non-rectangular primitives instead of
      // treating roofs, cut-outs or lintels as another wall.
      for (let i=0;i+5<index.count;i+=6) {
        const ids=new Set()
        for(let j=0;j<6;j++)ids.add(index.getX(i+j))
        if(ids.size!==4)continue
        normal.fromBufferAttribute(N,index.getX(i)).applyNormalMatrix(normalMatrix)
        if(Math.abs(normal.y)>.002)continue
        right.crossVectors(UP,normal).normalize()
        let y0=Infinity,y1=-Infinity,u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity
        let a=Infinity,b=-Infinity,low=Infinity,high=-Infinity
        for (const id of ids){
          p.fromBufferAttribute(position,id).applyMatrix4(mesh.matrixWorld)
          const t=p.dot(right),depth=p.dot(normal)
          if (t<a) {a=t;w0.copy(p)}
          b=Math.max(b,t)
          low=Math.min(low,depth);high=Math.max(high,depth)
          y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)
          if(!base) {
            u0=Math.min(u0,uv.getX(id));u1=Math.max(u1,uv.getX(id))
            v0=Math.min(v0,uv.getY(id));v1=Math.max(v1,uv.getY(id))
          }
        }
        const width=b-a, height=y1-y0
        if(width<(residential?1.74:2.45) || high-low>.01 || y0<-.01 || height<2.15)continue
        if(base && (y0>.8 || y1<2.7 || y1>10.5))continue
        const bays=base?(width>=9 ? 2*Math.max(1,Math.round(width/(residential?9.3:6.6))):Math.max(1,Math.round(width/(residential?4.25:3.6)))) :
          Math.round((u1-u0)*12)
        const levels=base ? 1 : Math.round((v1-v0)*8)
        const w=width/bays,h=height/levels
        if(!levels||!bays||w<(residential?1.74:2.35)||w>7.05||h<2.03||(!base&&h>6.45))continue
        const seed=mix(districtSeed ^ Math.round(w0.x*32) ^ Math.round(w0.z*32)*65537)
        const tint=new THREE.Color(CLADDING[base?record.material:material])
          .multiplyScalar(.90+.014*(seed%9))
        const wall={id:record.id,material,seed,districtSeed,base,residential,commercial,glass,
          tint,x:w0.x,y:y0,z:w0.z,tx:right.x,tz:right.z,nx:normal.x,nz:normal.z,
          width,height,w,h,bays,levels}
        const endX=w0.x+right.x*width,endZ=w0.z+right.z*width
        const left=Math.floor(Math.min(w0.x,endX)/TILE),rightEnd=Math.floor(Math.max(w0.x,endX)/TILE)
        const back=Math.floor(Math.min(w0.z,endZ)/TILE),front=Math.floor(Math.max(w0.z,endZ)/TILE)
        for(let x=left;x<=rightEnd;x++)for(let z=back;z<=front;z++){
          const k=key(x,z)
          if(!blocks.has(k))blocks.set(k,[])
          blocks.get(k).push(wall)
        }
        // One principal lobby per street-facing quadrant. A gently curved
        // frontage is split into many GLB quads, not individual shops.
        if (base && width>=(residential?7.8:5.7)){
          const side=Math.round(Math.atan2(normal.z,normal.x)*2/Math.PI)&3
          if(!entrances.has(side)||width>entrances.get(side).width)entrances.set(side,wall)
        }
        walls.push(wall)
      }
    })
    for(const wall of entrances.values())wall.entrance=true
  }
  return {blocks,walls}
}

// Compact indexed hard-surface kit. Local X runs along the elevation, Y is
// vertical, +Z faces the street. Shader roles: 1 wall, 2 glass, 3 condenser
// grille, 4 translucent-looking balustrade, 5 vent, 6 accent light, 7 masonry.
const WHITE=0xffffff, BLACK=0x37434a, INK=0x1e3139, SLATE=0x4b6168
const IVORY=0xe1dccc, STEEL=0xabb4b3, GOLD=0xb99363
function kit() {
  const xyz=[],color=[],uv=[],surface=[],indices=[]
  const c=new THREE.Color()
  function quad(x,y,z,ux,uy,uz,vx,vy,vz,rgb,kind=0){
    const k=surface.length
    xyz.push(x,y,z,x+ux,y+uy,z+uz,x+ux+vx,y+uy+vy,z+uz+vz,x+vx,y+vy,z+vz)
    uv.push(0,0,1,0,1,1,0,1)
    c.setHex(rgb)
    for(let i=0;i<4;i++){color.push(c.r,c.g,c.b);surface.push(kind)}
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  function face(x,y,z,w,h,rgb,kind=0){
    quad(x-w*.5,y-h*.5,z,w,0,0,0,h,0,rgb,kind)
  }
  function box(x,y,z,w,h,d,rgb,kind=0,back=true){
    const X=x-w*.5,Y=y-h*.5,Z=z-d*.5,returnRole=kind>=8?9:0
    quad(X,Y,Z+d,w,0,0,0,h,0,rgb,kind)
    if(back)quad(X+w,Y,Z,-w,0,0,0,h,0,rgb,kind)
    quad(X,Y,Z,0,0,d,0,h,0,rgb,returnRole)
    quad(X+w,Y,Z+d,0,0,-d,0,h,0,rgb,returnRole)
    quad(X,Y+h,Z+d,w,0,0,0,0,-d,rgb,returnRole)
    quad(X,Y,Z,w,0,0,0,0,d,rgb,returnRole)
  }
  function geometry() {
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(color,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    g.setAttribute('surface',new THREE.Float32BufferAttribute(surface,1))
    g.setIndex(indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  return {face,box,quad,geometry}
}

// Twelve residential sash patterns: full-height French doors, asymmetric
// casements, clerestories, and projecting low windows. Same section for a
// vertical stack, independently seeded shades and exterior equipment.
const WINDOWS=[
  [.65,.275,.820,[.50],.755], [.70,.26,.83,[.28,.72],0],
  [.69,.25,.835,[.34,.66],.73], [.635,.282,.835,[.32],.66],
  [.74,.26,.825,[.24,.72],.31], [.66,.29,.835,[.62],.77],
  [.69,.235,.82,[.50],.38], [.72,.25,.84,[.285,.714],.79],
  [.70,.086,.845,[.50],.77], [.73,.084,.846,[.32,.68],0],
  [.665,.087,.855,[.37],.76], [.735,.10,.84,[.25,.75],.81]
]
function windowUnit(index) {
  const k=kit(),{box,face}=k
  const [width,low,top,mullions,bar]=WINDOWS[index]
  const height=top-low, y=low+height*.5
  const dark=[BLACK,0x5b5147,0x46545b,0x383f42,SLATE,0x6e6e65][index%6]
  const trim=index%3===1 ? STEEL : index%3===2 ? 0xc4b9aa : IVORY
  const depth=(index===4||index===7)?.255:.103
  // A complete bay face masks the low-res baked windows, down to each joint.
  face(0,.5,.021,1,1,WHITE,1)
  face(0,.022,.026,1,.042,0xc8c5b8,1)
  face(0,.044,.027,1,.006,0x8e8b81,1)
  face(0,y-.014,.029,width+.071,height+.071,0x87837a,1)
  face(0,y,.033,width+.038,height+.045,INK)
  if(depth>.2)box(0,y,.105,width+.037,height+.04,.18,dark,0,false)
  face(0,y,depth-.053,width,height,0x628094,11)
  for(const side of [-1,1]){
    box(side*(width*.5+.006),y,depth-.014,.024,height+.039,.062,dark,0,false)
    box(0,y+side*(height*.5+.007),depth-.014,width,.021,.065,dark,0,false)
  }
  // The return on the lintel and the drip edge catch raking sun.
  box(0,top+.03,depth*.53,width+.064,.031,depth+.065,trim,0,false)
  box(0,low-.022,depth*.58,width+.068,.034,depth+.109,trim,0,false)
  for(const m of mullions)box((m-.5)*width,y,depth-.023,.015,height,.049,dark,0,false)
  if(bar)box(0,low+height*bar,depth-.023,width,.017,.055,dark,0,false)
  if(index===0||index===4||index===6)box(0,low+.047,depth-.015,width,.008,.037,STEEL,0,false)
  return k.geometry()
}


// Six curtain-wall sections. Glazed office towers never get domestic AC
// boxes or apartment railings. A thin, dark spandrel closes the floor edge.
function curtain(index) {
  const k=kit(),{box,face}=k
  const trim=metals[index]
  const band=sills[index]
  face(0,.5,.021,1,1,0x6c7c81,1)
  face(0,.5+band*.43,.038,.989,.985-band,0x8eb0bf,2)
  face(0,band*.47,.052,.99,band*.94,0x9da9aa,1)
  box(0,band,.079,1,.014,.12,trim,0,false)
  box(0,.021,.081,1,.024,.15,trim,0,false)
  box(-.488,.5,.09,.022,1,.136,trim,0,false)
  for(const x of cuts[index])box(x,.5,.077,.012,1,.086,trim,0,false)
  if(index===0||index===4)box(0,.78,.068,1,.012,.056,SLATE,0,false)
  if(index===1||index===3)box(-.46,.5,.203,.024,.985,.35,trim,0,false)
  if(index===2) {
    for(const v of [.18,.222])box(0,v,.23,1,.011,.406,trim)
    for(const x of [-.31,.31])box(x,.20,.22,.014,.068,.33,SLATE)
  }
  if(index===5) {
    box(.014,.53,.155,.046,.61,.23,trim,0,false)
    box(0,.95,.078,1,.025,.14,trim,0,false)
  }
  return k.geometry()
}

// Street-level modules use actual metres vertically (not 9-m-tall doors
// scaled to a two-storey podium). Both opaque bases and glass clerestories
// are fitted to the GLB's real, varying plinth height via a vertex parameter.
function threshold(index) {
  const k=kit(),{box,face}=k
  const entrance=index===1||index===3
  const dark=index===2?0x746454:0x35464d
  const metal=index===2||index===3?GOLD:STEEL
  if(index>=4){
    // Stone plinths at dwellings. Bedroom reveal, pair of high lights or
    // a vented utility room; a deeper rusticated base anchors the street.
    face(0,.50,.024,1,1,0xe5e2dd,1)
    box(0,.077,.075,1,.151,.114,0x88877f,0,false)
    box(0,.158,.104,1,.021,.17,0xbab5aa,0,false)
    for(const y of [.347,.526,.705,.884])
      face(0,y,.028,1,.006,0xaba9a2)
    box(0,.975,.086,1,.049,.143,0xbab6aa,0,false)
    const vents=index===4, lights=index===6
    for(const x of lights ? [-.196,.196] : [0]) {
      const w=lights?.188:vents?.487:.548
      const y=lights?.651:.542, h=lights?.314:vents?.293:.423
      face(x,y-.01,.036,w+.112,h+.11,0x93948f,1)
      face(x,y,.043,w+.067,h+.055,INK)
      face(x,y,.055,w,h,vents?0x59666a:0x627982,vents?5:11)
      for(const side of [-1,1]){
        box(x+side*(w/2+.01),y,.089,.021,h+.055,.093,dark,0,false)
        box(x,y+side*(h*.5+.012),.114,w+.10,.034,.201,0xcac6b8,0,false)
      }
      if(!vents) {
        if(!lights)for(const dx of [-.107,.107])box(x+dx,y,.086,.022,h,.087,dark,0,false)
        box(x,y+.20*h,.087,w,.015,.089,dark,0,false)
      }
    }
    return k.geometry()
  }
  face(0,.5,.024,1,1,0x7b8c92,1)
  // The role codes 8/9 clamp the door to its own physical dimensions.
  face(0,.5,.04,.963,.986,0x5c7984,2)
  for(const x of [-.48,.48])box(x,.50,.091,.038,1,.139,dark,0,false)
  box(0,.98,.116,1,.04,.19,metal,0,false)
  box(0,.045,.109,1,.086,.164,0x81837e,0,false)
  box(0,.639,.106,1,.019,.159,dark,0,false)
  box(0,.82,.09,.016,.335,.102,dark,0,false)
  if(!entrance) {
    for(const x of [-.185,.185])box(x,.35,.109,.018,.59,.147,dark)
    if(index===2) {
      box(0,.627,.371,.979,.037,.71,0x6d6359)
      box(0,.62,.73,.97,.013,.05,0xcaa570,6)
      for(const x of [-.388,.388])box(x,.53,.177,.027,.17,.33,dark)
    }
  }else{
    // The canopy, door jamb and handles form a single metre-true insert.
    // It lives in the lower 2.62 m independently of plinth height.
    face(0,1.22,.141,.69,2.44,0x566d74,8)
    for(const x of [-.349,0,.349])box(x,1.22,.194,.021,2.44,.093,dark,9)
    for(const side of [-1,1]){
      const x=side*.056
      box(x,1.14,.299,.012,.69,.04,metal,9)
      for(const y of [.86,1.42])box(x,y,.23,.011,.038,.12,metal,9)
    }
    box(0,2.435,.188,.72,.091,.12,dark,9)
    box(0,2.557,.413,.919,.11,.78,metal,9)
    box(0,2.521,.826,.9,.021,.052,0xf4d499,10)
    box(0,.087,.211,.763,.169,.39,0x999b95,9)
  }
  return k.geometry()
}

// Ten balcony profiles: closely spaced steel pickets, folded plate, glazed
// fronts, horizontal rails, and louvred side screens. Depth and guard height
// stay metric while width follows the specific bay.
function balcony(index) {
  const k=kit(),{box,face}=k
  const dark=[0x516365,BLACK,0x705647,0x536973,0x6c786c,INK,0x795e4d,SLATE,0x4e5c67,0x897969][index]
  const bright=index%3===0 ? 0xc8c8bc : 0xb5b3aa
  const d=[.74,.92,.89,.81,1.08,.965,.91,.99,.86,1.01][index]
  const rail=1.115
  box(0,-.029,d*.5,1,.162,d+.037,bright)
  box(0,-.036,d+.026,.977,.046,.026,dark)
  box(0,rail,d-.027,1,.053,.062,dark)
  for(const x of [-.476,.476]) {
    box(x,rail,d*.49,.02,.053,d-.04,dark)
    box(x,.586,d-.026,.018,1.080,.047,dark)
    box(x,.586,.221,.014,1.080,.033,dark)
    box(x,.53,d*.575,.01,.892,d-.237,0x85a2aa,4)
  }
  if([0,3,7].includes(index)){
    const count=index===0 ? 15 : 11
    for(let i=1;i<count;i++)box((i/count-.5)*.946,.58,d-.024,.008,1.056,.026,dark)
    box(0,.159,d-.017,.962,.039,.044,dark)
    if(index===3)box(0,.93,d-.018,.954,.047,.056,bright)
    if(index===7)box(0,.26,d-.031,.96,.40,.076,bright)
  }else if(index===2||index===6){
    for(let i=1;i<=6;i++)box(0,.117+i*.135,d-.074,.945,.043,.045,dark)
    for(const x of [-.24,.24])box(x,.57,d-.032,.014,1.07,.038,dark)
    if(index===6)box(0,.181,d-.061,.924,.218,.065,bright)
  }else{
    const divisions=index===1?3:index===5?4:2
    for(let i=0;i<divisions;i++){
      const x=((i+.5)/divisions-.5)*.945
      face(x,.573,d-.037,.939/divisions-.008,.91,index===5?0x617b87:0x89a5aa,4)
      if(i)box(x-.4725/divisions,.574,d-.025,.012,1.067,.05,dark)
    }
    box(0,.102,d-.038,.958,.052,.06,dark)
    if(index===4||index===8)box(0,.264,d-.019,.962,.417,.096,bright)
    if(index===9||index===8){
      const s=index===8?-1:1
      for(let i=0;i<5;i++)box(s*(.463-.036*i),.815,d-.072,.019,1.54,.079,dark)
      box(s*.395,1.57,d-.071,.176,.055,.083,dark)
    }
  }
  if(index===2||index===5||index===7) {
    // An occasional built-in planter; low leafy clusters, not hanging blocks.
    box(-.197,.195,d-.24,.39,.264,.292,0x885f47)
    box(-.197,.325,d-.24,.42,.036,.318,0xb78c6e)
    for(let i=0;i<5;i++){
      const h=.14+.045*((i*17+index)%4)
      box(-.332+.069*i,.34+h*.46,d-.23,.079,h,.26,i%2?0x596a46:0x415740)
    }
  }
  return k.geometry()
}

// Air-conditioning units with a deeply shaded heat exchanger, grille,
// switch panel and two actual L-shaped wall brackets. Ten service profiles
// (single/twin fans, horizontal vents, vertical fins, rain cap, service pipe).
function condenser(index) {
  const k=kit(),{box,face}=k
  const coat=[0xdbdcd6,0xd9d1bc,0xbec6c2,0xe1e5dc,0xc6ccc9,0xa9b8bc,0xd4cfc1,0xdce2df,0xb4c0c4,0xd2cbbc][index]
  const twin=index===2||index===8
  const h=twin?.506:index===6?.627:.564
  const d=index%3===1?.385:.337
  box(0,h*.5,.104+d*.5,1,h,d,coat)
  box(0,h-.015,d+.102,1.018,.036,.045,0xb8b9ac)
  for(const x of [-.342,.342]){
    box(x,.086,.06,.044,.416,.043,BLACK)
    box(x,-.032,.072+d*.53,.045,.051,d+.112,BLACK)
    box(x,-.004,.23,.13,.034,.214,SLATE)
  }
  const front=.113+d
  if(twin){
    for(const x of [-.239,.239])face(x,h*.508,front,.411,h*.86,SLATE,3)
  }else if(index===4||index===7) {
    face(0,h*.49,front,.925,.429,0x798280,5)
    for(const x of [-.26,.26])box(x,h*.5,front+.012,.032,h*.8,.028,coat)
  }else{
    const side=index%3===0?-1:1
    face(.128*side,h*.495,front,.61,h*.92,BLACK,3)
    face(-.312*side,h*.531,front,.23,h*.64,0x849295,5)
    box(-.31*side,h*.785,front+.007,.204,.037,.021,index%2===1?0x5c858e:0xa3776c)
    if(index===5||index===9)for(let i=0;i<4;i++)box((i*.14-.074)*side,h*.5,front+.019,.012,h*.84,.019,STEEL)
  }
  if(index===1||index===6||index===8)box(0,h+.051,d*.6,1.07,.041,d+.163,0xb6b7ae)
  if(index===3||index===9||index===6) {
    box(-.531,.297,.162,.048,.374,.042,IVORY)
    box(-.531,.46,.097,.048,.043,.147,IVORY)
    box(-.511,.113,.162,.095,.05,.045,IVORY)
  }
  return k.geometry()
}



// A whole upper elevation, not one quad per window. At 100+ m, duplicating
// the cabinet/rail kit for every floor would overwhelm the street budget.
// Render the same bay rhythm analytically on ONE instanced panel per wall.
function elevation() {
  const k=kit()
  k.face(0,.5,.009,1,1,WHITE,12)
  return k.geometry()
}
const cuts=[[0],[-.19,.19],[.205],[0],[-.245,.245],[.028]]
const sills=[.185,.205,.165,.206,.164,.201]
const metals=[STEEL,0x708488,0xd4d2c9,0x8a7864,0xadbbbd,0x71858f]
const vec3=c=>`vec3(${new THREE.Color(c).toArray().map(x=>x.toFixed(5)).join(',')})`
const glassScreen = /* glsl */`
#ifdef ELEVATION
flat varying vec4 vLayout;
// Reproduce the integer hash in mix() exactly, including overflow. Thus
// the very same rooms have blinds or a light on both representations.
uint mixRoom(uint n) {
  n=(n^(n>>16u))*0x7feb352du;
  n=(n^(n>>15u))*0x846ca68bu;
  return n^(n>>16u);
}
const vec3 trims[6]=vec3[6](${metals.map(vec3).join(',')});
const vec3 grids[6]=vec3[6](${cuts.map(([a,b=3],i)=>`vec3(${sills[i]},${a+.5},${b+.5})`).join(',')});
const vec4 windows[12]=vec4[12](${WINDOWS.map(([w,b,t,,bar])=>`vec4(${w},${b},${t},${(bar||3).toFixed(3)})`).join(',')});
const vec2 rails[12]=vec2[12](${WINDOWS.map(([,,,[a,b=3]])=>`vec2(${a},${b.toFixed(3)})`).join(',')});
float railLine(float offset, float halfWidth, float aa){
  // Box-filter a thin strip across a pixel rather than shimmering at high pitch.
  float rise=clamp((halfWidth+aa-abs(offset))/(2.*aa),0.,1.);
  return min(rise,halfWidth/aa);
}
#endif
`
const panelSetup = /* glsl */`
#ifdef ELEVATION
  vec2 tile=grid*vLayout.xy;
  vec2 aa=clamp(.50*fwidth(tile),vec2(.0004),vec2(.50));
  vec2 localUV=fract(tile);
  uint n=(uint(vLayout.w+.5)<<16u)|uint(vFront.w+.5);
  uint col=mixRoom(n+uint(floor(tile.x))*919u);
  uint row=mixRoom(col^((uint(floor(tile.y))+1u)*0x2c1b3c6du));
  seed=float(row&0xffffu)/65536.;
  int style=int(vLayout.z+.5);
  vec3 illumination=outgoingLight;
  vec3 frameColour;
  float frame=0.;
  vec2 paneSize;
  if(style<6){
    // Office profile: match the spandrel, centre bars and fins of curtain().
    vec3 data=grids[style];
    paneSize=vec2(.989,.985-data.x);
    grid=(localUV-vec2(.5,.5+.43*data.x))/paneSize+.5;
    float reveal=railLine(localUV.x-.012,.011,aa.x);
    if(style==1||style==3)reveal=max(reveal,railLine(localUV.x-.040,.020,aa.x));
    float mullion=max(railLine(localUV.x-data.y,.008,aa.x),
                      railLine(localUV.x-data.z,.008,aa.x));
    float beam=max(railLine(localUV.y-data.x,.014,aa.y),railLine(localUV.y-.021,.012,aa.y));
    if(style==2)beam=max(beam,railLine(localUV.y-.213,.031,aa.y));
    if(style==0||style==4)beam=max(beam,railLine(localUV.y-.78,.007,aa.y));
    float metal=max(reveal,max(mullion,beam));
    float apron=1.-smoothstep(data.x-aa.y,data.x+aa.y,localUV.y);
    frameColour=illumination*mix(vFront.rgb*vec3(.34,.40,.41),trims[style],metal);
    frame=max(metal,apron);
    role=2.;
    outgoingLight=illumination*${vec3(0x8eb0bf)};
  }else{
    int family=style-6;
    uint period=uint(family/4);
    int p=family%4;
    bool door=period>0u && ((uint(floor(tile.x))+n)%max(period,1u))==0u;
    int section=door ? p+8 : 2*p+int(col%4u==0u);
    vec4 opening=windows[section];
    paneSize=vec2(opening.x,opening.z-opening.y);
    grid=(localUV-vec2(.5,.5*(opening.y+opening.z)))/paneSize+.5;
    vec2 border=(abs(grid-.5)-.5)*paneSize;
    vec2 outside=smoothstep(-aa,aa,border);
    vec2 masonry=smoothstep(.029-aa,.029+aa,border);
    vec2 bars=rails[section];
    float mullion=max(railLine((grid.x-bars.x)*paneSize.x,.008,aa.x),
                      railLine((grid.x-bars.y)*paneSize.x,.008,aa.x));
    float beam=railLine((grid.y-opening.w)*paneSize.y,.009,aa.y);
    float joint=railLine(localUV.y-.044,.003,aa.y);
    frameColour=illumination*mix(vec3(.046,.061,.068),vFront.rgb*(.936-.25*joint),
                                   max(masonry.x,masonry.y));
    frame=max(max(outside.x,outside.y),max(beam,mullion));
    role=11.;
    outgoingLight=illumination*${vec3(0x628094)};
  }
  grid=clamp(grid,vec2(0.),vec2(1.));
#endif
`

const vertexHeader=/* glsl */`
#ifdef ELEVATION
attribute vec4 layoutInfo;
flat varying vec4 vLayout;
#endif
attribute float surface;
attribute vec4 facadeTone;
flat varying vec4 vFront;
varying vec4 vBay;
varying vec3 vReal;
`
const vertexSnippet=/* glsl */`
  if(surface>7.5 && surface<10.5)transformed.y/=max(.01,length(instanceMatrix[1].xyz));
  #ifdef ELEVATION
    vLayout=layoutInfo;
  #endif
  vFront=facadeTone;
  vBay=vec4(uv,surface,position.z);
  vReal=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
`
const fragmentHeader=/* glsl */`
uniform float nightLevel,activeShow;
${interiorShader}
uniform float detailEnd;
${glassScreen}
flat varying vec4 vFront;
varying vec4 vBay;
varying vec3 vReal;
float randCell(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1392,.1377,.1451));
  a+=dot(a,a.zxy+32.25);
  return fract((a.x+a.y)*a.z);
}
float bandAA(float x,float border,float blur){
  return smoothstep(border-blur,border+blur,x);
}
`
const fragmentSnippet=/* glsl */`
{
  vec2 grid=vBay.xy;
  float role=vBay.z;
  float seed=vFront.w;
  vec3 ray=cameraPosition-vReal;
  float dist=length(ray);
  // Fragment-space weights change on every frame, even when no tiles are
  // rebuilt. Never pixel-discard by noise or switch a complete storey.
  #ifdef ELEVATION
    float cover=1.-smoothstep(75.,156.,length(ray.xz));
    // High crowns have very few pixels; transition gradually, not at 45 m.
    cover*=1.-smoothstep(142.,258.,abs(ray.y));
  #else
    float cover=1.-smoothstep(detailEnd*.55,detailEnd,dist);
  #endif
  if(cover<.0001)discard;
  diffuseColor.a*=cover;
  ${panelSetup}
  float edge=max(smoothstep(39.,82.,dist),smoothstep(22.,44.,abs(ray.y)));
  float lowLight=1.-nightLevel;
  float footprint=max(fwidth(grid.x),fwidth(grid.y));
  if(abs(role-1.)<.5){
    outgoingLight*=vFront.rgb;
    float fade=1.-smoothstep(.22,.76,grid.y);
    outgoingLight*=.99+.043*grid.y-.084*fade+.04*(seed-.5);
    float gap=smoothstep(.002,.009,min(grid.x,1.-grid.x));
    outgoingLight*=mix(.80,1.,gap);
  }
  if(abs(role-2.)<.5 || abs(role-8.)<.5 || abs(role-4.)<.5 || abs(role-11.)<.5){
    bool domestic=abs(role-11.)<.5;
    bool railing=abs(role-4.)<.5;
    vec3 norm=normalize(transformNormalByInverseViewMatrix(normal,viewMatrix));
    vec3 mirror=reflect(-normalize(ray),norm);
    float fres=pow(1.-clamp(dot(normalize(ray),norm),0.,1.),3.);
    float temp=fract(seed*127.1);
    float slope=mirror.y*1.95+grid.y*.135;
    float local=mirror.x-mirror.z+vReal.x*.0017+vReal.z*.0011;
    // Angular reflection of neighbouring façades, sky and dark street trees.
    float roofline=.14+.33*randCell(vec2(floor(local*8.),.74));
    float skyline=smoothstep(roofline-.065,roofline+.045,slope);
    vec3 glass=mix(vec3(.073,.106,.116),vec3(.185,.31,.413),skyline);
    glass*=.66+.55*temp;
    glass+=smoothstep(.52,.97,grid.y)*.046;
    float split=fract(local*23.);
    glass*=.93+.068*smoothstep(0.,.29,split);
    float shade=fract(seed*67.31);
    float blinds=step(.54,shade)*bandAA(grid.y,1.022-.79*temp,.01+footprint*.6);
    float fabric=1.-.082*sin(grid.y*98.)*(1.-smoothstep(.022,.053,footprint));
    float curtain=step(.54,temp)*(1.-smoothstep(.038+shade*.207,.07+shade*.207,min(grid.x,1.-grid.x)));
    float pleats=.91+.1*sin(grid.x*61.)*(1.-smoothstep(.021,.063,footprint));
    vec3 linen=mix(vec3(.336,.39,.415),vec3(.50,.439,.376),fract(seed*31.1));
    glass=mix(glass,linen*fabric*pleats,min(.91,blinds*.82+curtain*(domestic?.64:.2)));
    vec3 sky=glass*(.52+.36*fres)*(.12+.88*lowLight);
    float border=smoothstep(.002,.066,min(min(grid.x,1.-grid.x),min(grid.y,1.-grid.y)));
    float shadeMask=.63+.37*border;
    vec3 lamps=vec3(0.);
    if(nightLevel>.001&&!railing){
      // Suites bridge adjacent windows. Snap to each pane's centre before
      // looking up the occupancy so that separate props cannot split a room.
      vec3 right=vec3(norm.z,0.,-norm.x);
      float coordinate=dot(right,vReal)-(grid.x-.5)*3.4;
      float storey=floor((vReal.y-(grid.y-.5)*2.75)/3.75);
      float width=domestic?7.5:18.;
      float suite=floor(coordinate/width);
      float wing=floor(dot(norm,vReal)*.11);
      float level=randCell(vec2(wing,storey));
      float occupancy=randCell(vec2(suite+wing,storey));
      float demand=mix(.704,.38,activeShow);
      float openSuite=smoothstep(demand-.055,demand+.055,.71*level+.39*occupancy);
      float light=.016+openSuite*(.31+.53*occupancy);
      vec3 tempLight=mix(vec3(.64,.82,1.),vec3(1.,.845,.62),smoothstep(.26,.82,level));
      vec3 room=behindGlass(vec2(dot(right,vReal)/width,grid.y),normalize(ray),norm,
        domestic?1.:0.,occupancy,footprint);
      lamps=tempLight*nightLevel*room*light*(1.-.36*curtain)*(1.-.48*blinds);
    }
    if(railing)outgoingLight=mix(outgoingLight*.59,sky,.33);
    else{
      vec3 reflection=outgoingLight*(.239+.071*lowLight)+sky*.76;
      if(domestic){
        reflection*=.71+.247*seed;
        reflection=mix(reflection,vec3(.034,.065,.092)*(.12+.88*lowLight),edge*.81);
      }
      outgoingLight=(reflection+lamps)*shadeMask;
    }
  }
  #ifdef ELEVATION
    outgoingLight=mix(outgoingLight,frameColour,frame);
  #endif
  if(abs(role-3.)<.5){
    vec2 p=grid-.5;
    float r=length(p), aa=min(.09,max(.004,footprint));
    float spoke=abs(sin(atan(p.y,p.x)*8.));
    float ribs=smoothstep(.24,.54,fract(r*18.));
    float net=mix(.63,.94,min(spoke*4.,1.))*(.62+.38*ribs);
    net=mix(net,.737,smoothstep(.018,.072,aa));
    vec3 fan=vec3(.085,.112,.116)*net*(.18+.82*lowLight);
    fan=mix(fan,vec3(.27,.28,.255)*(.15+.85*lowLight),1.-bandAA(r,.078,aa));
    outgoingLight=mix(fan,vec3(.55,.55,.5)*(.15+.85*lowLight),bandAA(r,.441,aa));
    outgoingLight*=.78+.26*grid.y;
  }
  if(abs(role-5.)<.5){
    float grill=smoothstep(.32,.76,fract(grid.y*14.));
    outgoingLight*=mix(.42+.61*grill,.719,smoothstep(.023,.10,footprint));
  }
  if(abs(role-6.)<.5||abs(role-10.)<.5)
    outgoingLight+=vec3(.97,.706,.356)*nightLevel*.86;
}
#include <opaque_fragment>
`

function facadeMaterial(night,reach,show,panel=false){
  // Opaque GLB first, continuation second, fine detail last. Depth writes
  // keep farther walls behind a nearer wall; no extra framebuffer required.
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:true})
  if(panel){
    mat.defines={...mat.defines,ELEVATION:1}
    // At the extreme tip the 9 mm stand-off is below a depth-buffer unit.
    mat.polygonOffset=true
    mat.polygonOffsetUnits=-1
  }
  mat.name='Pudong · street architecture'
  mat.customProgramCacheKey=()=> panel?'facades-band-v2':'facades-near-v2'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.nightLevel=night
    shader.uniforms.activeShow=show
    shader.uniforms.detailEnd=reach
    shader.vertexShader=vertexHeader+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n'+vertexSnippet)
    shader.fragmentShader=fragmentHeader+shader.fragmentShader.replace('#include <opaque_fragment>',fragmentSnippet)
  }
  return mat
}

export function createFacades({scene,map,buildingNodes,exclude=new Set()}) {
  const begin=performance.now()
  const layer=new THREE.Group()
  layer.name='Pudong · street elevations'
  scene.add(layer)
  const {blocks,walls}=wallsIn(map,buildingNodes,exclude)
  const night={value:0},show={value:0}
  const reach={value:DETAIL_END}
  const material=facadeMaterial(night,reach,show)
  const panelMaterial=facadeMaterial(night,reach,show,true)
  const catalog=[
    ['sash',WINDOWS.length,windowUnit,1152],
    ['curtain',6,curtain,1792],
    ['plinth',7,threshold,196],
    ['balcony',10,balcony,256],
    ['ac',10,condenser,192]
  ]
  const library=Object.fromEntries(catalog.map(([name,variants,create,cap])=>
    [name,Array.from({length:variants},(_,index)=>({name,index,create,cap,mesh:null}))]))
  library.panel=[{name:'panel',index:0,create:elevation,cap:1536,mesh:null}]
  const slots=[]
  const stats={draws:0,triangles:0,instances:0,planWalls:walls.length,tiles:blocks.size,
    buildings:new Set(walls.map(w=>w.id)).size,variants:Object.fromEntries(catalog.map(([name,n])=>[name,n])),
    panel:0,detailEnd:DETAIL_END,sash:0,curtain:0,plinth:0,ac:0,balcony:0,buildMs:0,updateMs:0,updates:0,cache:0}
  const previous=new THREE.Vector3(Infinity,Infinity,Infinity)
  const matrix=new THREE.Matrix4()
  const nearby=new Set()
  const candidates=[]
  let disposed=false,enabled=true,lastFrame=0,targetEnd=DETAIL_END,usedDraws=0,full=false
  function prototype(slot){
    if(slot.mesh)return slot
    const geometry=slot.create(slot.index)
    slot.triangles=geometry.index.count/3
    const tone=new THREE.InstancedBufferAttribute(new Float32Array(slot.cap*4),4)
    tone.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('facadeTone',tone)
    const panel=slot.name==='panel'
    if(panel){
      slot.layout=new THREE.InstancedBufferAttribute(new Float32Array(slot.cap*4),4)
      slot.layout.setUsage(THREE.DynamicDrawUsage)
      geometry.setAttribute('layoutInfo',slot.layout)
    }
    const inst=new THREE.InstancedMesh(geometry,panel?panelMaterial:material,slot.cap)
    inst.renderOrder=panel?-4:-3
    inst.name=slot.name+' / '+slot.index
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    inst.count=0
    inst.castShadow=false
    inst.receiveShadow=true
    // Individual culling is done once per movement, on the actual walls.
    inst.frustumCulled=false
    layer.add(inst)
    slot.mesh=inst;slot.tone=tone
    slots.push(slot)
    stats.cache=slots.length
    return slot
  }
  function put(name,index,wall,d,y,w,h,seed){
    const slot=prototype(library[name][index])
    const m=slot.mesh
    if(stats.triangles+slot.triangles>LIMITS.triangles || m.count>=slot.cap ||
      (!m.count && usedDraws>=LIMITS.draws)){
      full=true
      return false
    }
    if(!m.count)usedDraws++
    matrix.set(wall.tx*w,0,wall.nx,wall.x+wall.tx*d, 0,h,0,y,
      wall.tz*w,0,wall.nz,wall.z+wall.tz*d, 0,0,0,1)
    m.setMatrixAt(m.count,matrix)
    if(slot.layout){
      // Packing halves of the integer seed into two exact floats avoids
      // 32-bit precision loss on WebGL. The shader uses the same bay hash.
      const code=wall.glass ? wall.districtSeed%6 : 6+wall.districtSeed%4+4*railPeriod(wall)
      slot.layout.setXYZW(m.count,wall.bays,wall.levels,code,seed>>>16)
    }
    const seedPart=slot.layout ? seed&0xffff : (seed&0xffff)/65536
    slot.tone.setXYZW(m.count,wall.tint.r,wall.tint.g,wall.tint.b,seedPart)
    m.count++;stats[name]++;stats.instances++;stats.triangles+=slot.triangles
    return true
  }
  function railPeriod(wall){
    const sunny=wall.nz>-.38||Math.abs(wall.nx)>.73
    if(!wall.residential||!sunny||wall.h<2.40||wall.w<2.93)return 0
    return wall.districtSeed%3===0?3:2
  }
  function resetCounts(){
    usedDraws=0;full=false
    for(const key of ['draws','triangles','instances','panel','sash','curtain','plinth','ac','balcony'])stats[key]=0
    for(const slot of slots) {slot.mesh.count=0;slot.mesh.visible=false}
  }
  function update(camera, nightAmount=0, mode='walk',hours=20){
    if(disposed)return
    night.value=nightAmount
    show.value=neonSchedule(hours)
    const eye=camera.position
    if(!enabled || mode!=='walk'|| eye.y>65){
      if(layer.visible){layer.visible=false;resetCounts();previous.set(Infinity,Infinity,Infinity)}
      return
    }
    const start=performance.now(), movement=previous.distanceTo(eye)
    const dt=Math.min(.1,(start-lastFrame)*.001)
    lastFrame=start
    // Fast cuts (search/teleport) settle immediately. Normal walking uses
    // cached buffers but continuously eases a density-induced budget change.
    if(movement<16){
      const delta=(targetEnd-reach.value)*(1-Math.exp(-8*dt))
      reach.value+=Math.abs(targetEnd-reach.value)<.01 ? targetEnd-reach.value : delta
      stats.detailEnd=reach.value
    }
    if(movement<REBUILD)return
    layer.visible=true;previous.copy(eye)
    resetCounts();nearby.clear();candidates.length=0
    const minX=Math.floor((eye.x-PANEL_RANGE)/TILE),maxX=Math.floor((eye.x+PANEL_RANGE)/TILE)
    const minZ=Math.floor((eye.z-PANEL_RANGE)/TILE),maxZ=Math.floor((eye.z+PANEL_RANGE)/TILE)
    for(let i=minX;i<=maxX;i++)for(let j=minZ;j<=maxZ;j++){
      const list=blocks.get(key(i,j))
      if(list)for(const wall of list)nearby.add(wall)
    }
    for(const wall of nearby) {
      const dx=eye.x-wall.x, dz=eye.z-wall.z
      const normal=dx*wall.nx+dz*wall.nz
      if(normal< -1.6||normal>=PANEL_RANGE)continue
      const tangent=dx*wall.tx+dz*wall.tz
      const beyond=Math.max(0,-tangent,tangent-wall.width)
      if(!wall.base && normal*normal+beyond*beyond<PANEL_RANGE*PANEL_RANGE)
        put('panel',0,wall,wall.width*.5,wall.y,wall.width,wall.height,wall.seed)
      if(normal>=RANGE)continue
      const span=Math.sqrt(RANGE*RANGE-normal*normal)
      const first=Math.max(0,Math.floor((tangent-span)/wall.w))
      const last=Math.min(wall.bays-1,Math.floor((tangent+span)/wall.w))
      const limit=wall.levels
      for(let bay=first;bay<=last;bay++){
        const d=(bay+.5)*wall.w
        const lateral=d-tangent
        const dist2=normal*normal+lateral*lateral
        if(dist2>(RANGE+2)**2)continue
        const col=mix(wall.seed+bay*919)
        for(let level=0;level<limit;level++){
          const y=wall.y+level*wall.h
          const range2=dist2+(y-eye.y)**2
          if(range2>(RANGE+2)**2)break
          candidates.push({wall,bay,col,d,y,level,range2})
        }
      }
    }
    // Entire near vicinity, not only the current frustum. Turning in place is
    // therefore allocation-free and cannot flicker as windows rotate into view.
    candidates.sort((a,b)=>a.range2-b.range2)
    let boundary=RANGE,previousBay=RANGE
    for (const {wall,bay,col,d,y,level,range2} of candidates) {
      // Lower the blend limit *before* reaching a partially filled radius.
      // All columns use one common budget instead of popping by style.
      if(full){boundary=previousBay;break}
      if(stats.triangles>LIMITS.triangles-640){boundary=Math.sqrt(range2);break}
      previousBay=Math.sqrt(range2)
      const {w,h,seed,districtSeed,residential}=wall
      const row=mix(col^Math.imul(level+1,0x2c1b3c6d))
      if(wall.base) {
        const entry=wall.entrance && bay===Math.floor(wall.bays*.5)
        const code=residential ? (entry?3:col%11===0?4:w<2.98||col%4!==0?5:6) :
          (entry?1:wall.commercial||districtSeed%4===1?2:0)
        put('plinth',code,wall,d,y,w,h,row)
        continue
      }
      if(wall.glass) {
        put('curtain',districtSeed%6,wall,d,y,w,h,row)
        continue
      }
      const period=railPeriod(wall)
      const rail=period>0 && (bay+seed)%period===0
      const pattern=rail?8+districtSeed%4:((districtSeed%4)*2+Number(col%4===0))
      if(!put('sash',pattern,wall,d,y,w,h,row))continue
      if(rail){
        put('balcony',(districtSeed+seed%3)%10,wall,d,y+.081*h,w*.841,1,row)
      }else if((residential||(!wall.commercial&&wall.height<22)) && h>2.51 &&
        row%9<6) {
        const code=Math.floor(row/31)%10
        const acW=Math.min(w*.233, code===2||code===8?1.02:.868)
        const offset=Math.min(w*.343,w*.49-acW*.56)
        const acH=Math.min(1,(h*.26-.124)/.66)
        put('ac',code,wall,d+offset,y+.128,acW,acH,row)
      }
    }
    // Safety halo includes half a 7 m bay, protruding hardware and the
    // movement threshold: streamed additions begin at zero coverage.
    if(full)boundary=Math.min(boundary,previousBay)
    targetEnd=Math.min(DETAIL_END,Math.max(5,boundary-7))
    reach.value=movement>=16?targetEnd:Math.min(reach.value,targetEnd+1.)
    stats.detailEnd=reach.value
    for(const slot of slots) {
      const m=slot.mesh
      if(!m.count)continue
      stats.draws++;m.visible=true
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0,m.count*16)
      m.instanceMatrix.needsUpdate=true
      slot.tone.clearUpdateRanges()
      slot.tone.addUpdateRange(0,m.count*4)
      slot.tone.needsUpdate=true
      if(slot.layout){slot.layout.clearUpdateRanges();slot.layout.addUpdateRange(0,m.count*4);slot.layout.needsUpdate=true}
    }
    stats.updateMs=performance.now()-start
    stats.updates++
  }
  stats.buildMs=performance.now()-begin
  return {
    update,stats,layer,
    setEnabled(value){
      enabled=Boolean(value)
      if(!enabled){resetCounts();layer.visible=false}
      previous.set(Infinity,Infinity,Infinity)
    },
    dispose(){
      if(disposed)return
      disposed=true;layer.removeFromParent()
      for(const slot of slots){slot.mesh.geometry.dispose();slot.mesh.dispose()}
      material.dispose();panelMaterial.dispose();nearby.clear();blocks.clear();candidates.length=0
    }
  }
}
