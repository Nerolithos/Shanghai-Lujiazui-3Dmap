import * as T from 'three'

// All poses (including tree height) come from the original GLB.  The crown
// proportions retain the eight original variants. These are visual types,
// not a survey of Shanghai's species.
const widths = [.29,.355,.243,.308,.194,.33,.276,.265]
const depths = [.59,.525,.668,.625,.747,.604,.53,.655]
const greens = [0x96b767,0x91b467,0xb4bc61,0x73ab76,0x78a369,0xa2ba73,0x80ae63,0xabc25f]
const tau = Math.PI*2
const point = (x,y,z)=>new T.Vector3(x,y,z)
function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296)
}

// Three different leafy twigs and a bark tile. Drawing this small atlas once
// keeps the site self-contained; the cutouts also feed Three's depth pass.
function twigAtlas() {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')
  const rand=random(681)
  function stroke(x,y,u,v,width,color) {
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(u,v)
    ctx.stroke()
  }
  for (let species=0;species<3;species++){
    ctx.save()
    ctx.translate(512*(species%2),species===2?512:0)
    const leaves=[]
    const count=species===1?10:12
    for (let branch=0;branch<count;branch++) {
      const t=branch/(count-1)
      const x=72+t*362+(rand()-.5)*37
      const y=50+Math.pow(Math.abs(t-.5)*2,1.8)*200+rand()*80
      const bx=256+(x-256)*.32+(rand()-.5)*32
      const by=438-rand()*103
      stroke(256,497,bx,by,4,'#8a7351')
      stroke(bx,by,x,y,2.4,'#a49463')
      for(let i=0;i<7;i++){
        const k=(i+rand())/7
        const ax=bx+(x-bx)*k, ay=by+(y-by)*k
        const dx=(i%2?-1:1)*(27+rand()*57), dy=-26-rand()*42
        const tipX=T.MathUtils.clamp(ax+dx,43,469), tipY=Math.max(42,ay+dy)
        stroke(ax,ay,tipX,tipY,1.8,'#b1a46c')
        for(let j=0;j<8;j++){
          const s=(j+rand())/8
          const size=(species===2?22:25)+rand()*18
          const angle=Math.atan2(tipY-ay,tipX-ax)+(j%2?-1:1)*(.25+rand()*1.26)
          leaves.push([ax+(tipX-ax)*s,ay+(tipY-ay)*s,size,angle,rand()])
        }
      }
    }
    leaves.sort((a,b)=>a[4]-b[4])
    for(const [x,y,len,angle,light] of leaves) {
      const w=len*(species===1?.16:.25)*(.72+.55*rand())
      const value=113+Math.round(light*126)
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(angle)
      ctx.fillStyle='rgb('+value+','+(value+6)+','+(value-13)+')'
      ctx.beginPath()
      ctx.moveTo(0,0)
      ctx.bezierCurveTo(len*.32,-w,len*.52,-w,len,0)
      ctx.bezierCurveTo(len*.52,w,len*.28,w,0,0)
      ctx.fill()
      stroke(1,0,len*.78,0,1.15,'rgba(255,255,209,.39)')
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.fillStyle='#a7947b'
  ctx.fillRect(512,512,512,512)
  for(let i=0;i<3700;i++){
    const x=514+rand()*505,y=514+rand()*507
    const l=7+rand()*72
    const color=i%3?'rgba(64,47,38,.22)':'rgba(255,239,199,.25)'
    stroke(x,y,x+rand()*8-3,y+l,.9+rand()*6,color)
  }
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=2
  return atlas
}

// A single indexed batch per type and distance, including bark and cutouts.
// Dimensions are fractions of the GLB's individual tree height.
function specimen(type,lod) {
  const rand=random(121+type*137)
  const radius=widths[type], depth=depths[type]
  const green=new T.Color(greens[type])
  const bark=new T.Color(lod==='far'?0x685744:0xb9b5a8)
  const p=[],n=[],c=[],uv=[],indices=[]
  function vertex(pos,normal,tint,u,v) {
    p.push(pos.x,pos.y,pos.z)
    n.push(normal.x,normal.y,normal.z)
    c.push(tint.r,tint.g,tint.b)
    uv.push(u,v)
  }
  function limb(a,b,r0,r1,sides=5,tone=1) {
    const dir=b.clone().sub(a).normalize()
    const s=point(0,0,1).cross(dir).normalize(), t=dir.clone().cross(s)
    const start=p.length/3
    for(let i=0;i<=sides;i++){
      const angle=i*tau/sides
      const normal=s.clone().multiplyScalar(Math.cos(angle)).addScaledVector(t,Math.sin(angle))
      const u=.53+.44*i/sides
      const color=bark.clone().multiplyScalar(tone)
      vertex(a.clone().addScaledVector(normal,r0),normal,color,u,.045)
      vertex(b.clone().addScaledVector(normal,r1),normal,color,u,.45)
      const j=start+i*2
      if(i<sides)indices.push(j,j+2,j+1,j+1,j+2,j+3)
    }
  }
  function spray(base,angle,rise,span,length,brightness,roll) {
    const along=point(Math.cos(angle)*Math.cos(rise),Math.sin(rise),Math.sin(angle)*Math.cos(rise))
    const across=point(-Math.sin(angle),0,Math.cos(angle)).applyAxisAngle(along,roll)
    const end=base.clone().addScaledVector(along,length)
    const tile=Math.floor(rand()*3),u=tile%2*.5, v=tile===2?0:.5
    const start=p.length/3
    // Curl the sides away from the twig and twist the tip. A folded spray
    // retains a leafy profile where a single quad would read as a hard plane.
    const folds=lod==='near'?2:1
    const curl=across.clone().cross(along).multiplyScalar(span*.18)
    const twist=across.clone().applyAxisAngle(along,.52*Math.sin(angle*7))
    for(let i=0;i<=folds;i++){
      const f=i/folds-.5
      for(let j=0;j<2;j++) {
        const pos=(j?end:base).clone().addScaledVector(j?twist:across,f*span)
        if (folds===2) pos.addScaledVector(curl,Math.abs(f)*2)
        const normal=point(pos.x,.14+.54*(pos.y-.48),pos.z).normalize()
        const tint=green.clone().multiplyScalar(brightness*(j?1.08:.49))
        vertex(pos,normal,tint,u+.005+i*.49/folds,v+(j?.495:.005))
      }
      const k=start+2*i
      if(i<folds) indices.push(k,k+2,k+1,k+1,k+2,k+3)
    }
  }
  if(lod==='far') {
    limb(point(0,0,0),point(0,.6,0),.019,.011,3)
    const start=p.length/3
    const rings=[[0,.03],[.31,.93],[.68,.94],[1,.04]]
    for (let l=0;l<rings.length;l++) {
      const [frac,r]=rings[l]
      for(let j=0;j<5;j++) {
        const a=tau*j/5+l*.33
        const x=Math.cos(a),z=Math.sin(a)
        const s=r*radius*(.95+rand()*.17)
        const normal=point(x*r,frac*2-1,z*r).normalize()
        const tint=green.clone().multiplyScalar((.19+frac*.53)*(.9+rand()*.2))
        vertex(point(x*s,1-depth*(1-frac),z*s),normal,tint,0,0)
        if(l>0) {
          const k=start+(l-1)*5, b=k+j, m=k+(j+1)%5
          indices.push(b,b+5,m,m,b+5,m+5)
        }
      }
    }
  } else {
    const near=lod==='near'
    const trunk=[point(0,-.014,0),point(0,.032,0),point(.005,.227,.001),
      point(-.008,.416,.007),point(.008,.608,.004),point(.004,.827,-.011)]
    const radii=[.031,.021,.016,.012,.009,.004]
    for (let i=0;i<trunk.length-1;i++)
      limb(trunk[i],trunk[i+1],radii[i],radii[i+1],near?9:4,i===0?.65:.96)
    if (near) {
      // Taper the trunk into a small dark soil bed instead of ending on a
      // flat saw cut. No rectangular grate with an invented street bearing.
      limb(point(0,-.009,0),point(0,.0008,0),.064,.063,20,.77)
      limb(point(0,.0008,0),point(0,.0009,0),.063,.056,20,1.23)
      limb(point(0,.0009,0),point(0,.001,0),.056,.009,20,.54)
      for(let i=0;i<7;i++){
        const a=tau*i/7, d=.031+.019*rand()
        limb(point(0,.042,0),point(d*Math.cos(a),.002,d*Math.sin(a)),.014,.002,5,.78)
      }
    }
    // Stagger branch forks around the leader. The same skeleton governs
    // mid and near foliage so the crown does not jump when approaching it.
    const shape=random(type*377+71)
    const axis=17+type%4
    for(let i=0;i<axis;i++) {
      const t=i/(axis-1), a=i*2.39996+shape()*.38
      const y=1-depth*(.76-.60*t)+.055*(shape()-.5)
      const reach=radius*(.53+shape()*.19)*Math.sqrt(1-(t-.2)**2)
      const end=point(reach*Math.cos(a),y,reach*Math.sin(a))
      const level=2+Math.floor(t*2.94)
      const base=trunk[level].clone().lerp(trunk[level+1],(t*2.94)%1*.81)
      const joint=base.clone().lerp(end,.56)
      joint.x+=.024*(shape()-.5)
      joint.z+=.033*(shape()-.5)
      joint.y-=.023
      joint.x+=.02*Math.sin(a*5)
      joint.z+=.02*Math.cos(a*5)
      if(near) {
        limb(base,joint,.0095-t*.004,.0055,5)
        limb(joint,end,.006,.0022,4)
      } else limb(base,end,.009,.002,3)
      const fans=near?8:3
      for(let j=0;j<fans;j++) {
        const pitch=.28+rand()*1.20 - Math.max(0,.42-t)*.46
        const heading=a+j*2.4+.51*rand()
        const root=joint.clone().lerp(end,.33+rand()*.69)
        const tip=root.clone().add(point(.066*Math.cos(heading),.06*rand(),.066*Math.sin(heading)))
        if(near)limb(root,tip,.0027,.0007,3)
        const size=(near?.174:.29)*(.79+rand()*.43)
        const length=Math.min(size*.96, (1.026-tip.y)/Math.max(.10,Math.sin(pitch)))
        spray(near?tip:root,heading,pitch,size,Math.max(.10,length),
          (.69+.71*t)*(.71+rand()*.47),rand()*2.8-1.4)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeBoundingBox()
  const height=geo.boundingBox.max.y
  geo.scale(1,1/height,1)
  return geo
}

// One matrix per original tree. Never duplicate a placement at a level
// transition. The nearest items win when a dense park hits a GPU budget.
export function createTrees(group,canopies) {
  const stats={total:0,near:0,mid:0,far:0,triangles:0,draws:0,nearLimit:128,midLimit:640}
  const atlas=twigAtlas()
  const canopy=new T.MeshLambertMaterial({map:atlas,vertexColors:true,alphaTest:.29,side:T.DoubleSide})
  // A spray's normals are radial to the crown. Preserve them on both sides
  // rather than shading every other card as a flat, backlit rectangle.
  canopy.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal *= -1.0;')
  }
  const distant=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const rows=[], byType=new Map(),tiles=new Map()
  for(const [key,matrices] of canopies) {
    const type=Number(key.split(':')[0])
    byType.set(type,(byType.get(type)||0)+matrices.length)
    for(const pose of matrices) {
      const zone=type*4+Number(pose.elements[12]>0)+2*Number(pose.elements[14]>0)
      const row={type,pose,zone,distance:0}
      rows.push(row)
      if (!tiles.has(zone)) tiles.set(zone,[])
      tiles.get(zone).push(pose)
    }
  }
  const tiers={near:[],mid:[]}
  const all=[]
  for(const [type,count] of byType) {
    for(const lod of Object.keys(tiers)) {
      const max=Math.min(count,stats[lod+'Limit']||count)
      const mesh=new T.InstancedMesh(specimen(type,lod),canopy,max)
      mesh.name='Trees · '+lod+' '+type
      mesh.receiveShadow=mesh.castShadow=true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled=false
      mesh.count=0
      tiers[lod][type]=mesh
      all.push(mesh)
      group.add(mesh)
    }
  }
  // Stable full-tile bounds remain conservative as near trees move out of
  // a distant batch. Frustum and sun can cull the four geographic quadrants.
  tiers.far=[]
  const coarse=new Map()
  for(const [zone,poses] of tiles) {
    const type=Math.floor(zone/4)
    if(!coarse.has(type))coarse.set(type,specimen(type,'far'))
    const mesh=new T.InstancedMesh(coarse.get(type),distant,poses.length)
    mesh.name='Trees · far '+zone
    mesh.receiveShadow=mesh.castShadow=true
    poses.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.computeBoundingSphere()
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    tiers.far[zone]=mesh
    all.push(mesh)
    group.add(mesh)
  }
  const last=point(Infinity,Infinity,Infinity)
  const candidates=[]
  function updateTrees(camera) {
    const eye=camera.position
    if (eye.distanceToSquared(last)<36) return
    last.copy(eye)
    candidates.length=0
    for (const mesh of all) mesh.count=0
    stats.near=stats.mid=stats.far=stats.draws=stats.triangles=0
    function assign(row,lod) {
      const mesh=tiers[lod][lod==='far'?row.zone:row.type]
      mesh.setMatrixAt(mesh.count++,row.pose)
      stats[lod]++
    }
    for (const row of rows) {
      const m=row.pose.elements
      const dx=m[12]-eye.x, dy=m[13]-eye.y, dz=m[14]-eye.z
      row.distance=dx*dx+dy*dy+dz*dz
      if(row.distance<231*231)candidates.push(row)
      else assign(row,'far')
    }
    candidates.sort((a,b)=>a.distance-b.distance)
    for (const row of candidates) {
      if(row.distance<88*88 && stats.near<stats.nearLimit) assign(row,'near')
      else assign(row,stats.mid<stats.midLimit?'mid':'far')
    }
    for(const mesh of all) {
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true
      stats.draws++
      stats.triangles+=mesh.count*mesh.geometry.index.count/3
    }
  }
  stats.total=rows.length
  group.userData.trees=updateTrees.stats=stats
  return updateTrees
}
