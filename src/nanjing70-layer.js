// Build each authored street model on its first visible frame budget.
// Once built, its geometry is identical at street and atlas scale. Only
// view-frustum culling remains; the shell is a temporary loading placeholder.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {PUNCHED,GLASS,finishMaterial,geometry,kit,local} from './city25/fabric.js'
import {neonSchedule} from './river-night.js'

export const CITY70_COUNT=70
const MAX_TRIANGLES_ONE=110000
const shellMaterials={glass:0x52636b,stone:0xb1a295,brick:0x9f7668,office:0x99a29f,masonry:0xb1a295}
const height=(r,e)=>Number(e?.height??r?.height_m)
const unique=x=>[...new Set(x.filter(Boolean))]

export function registerStreetEntries(raw,existing=new Set()){
  const owners=new Map()
  for(const e of raw){
    const ids=[e.id,...(e.extraIds??[])]
    if(!e.name||typeof e.build!=='function'||!e.id)throw Error('Invalid street model '+e.id)
    if(ids.some(id=>existing.has(id)||owners.has(id))||new Set(ids).size!==ids.length)
      throw Error('Duplicate independently modeled parcel: '+ids.join(', '))
    for(const id of ids)owners.set(id,e)
  }
  if(raw.length>CITY70_COUNT)throw Error('More than 70 independently modeled buildings registered')
  return {entries:Object.freeze(raw),owners,ids:new Set(owners.keys())}
}

export function applyStreetEntries(records,registry){
  const byId=new Map(records.map(r=>[r.id,r]))
  const active=registry.entries.filter(e=>byId.has(e.id))
  for(const e of active){
    const r=byId.get(e.id)
    for(const id of e.extraIds??[])if(!byId.has(id))throw Error('Missing associated parcel · '+id)
    if(!Number.isFinite(height(r,e))||height(r,e)<2)throw Error('Missing parcel height · '+e.id)
  }
  if(active.length!==registry.entries.length)throw Error('Missing independently modeled parcel(s): '+registry.entries.filter(e=>!byId.has(e.id)).map(e=>e.id).join(', '))
  const models=new Set(active.map(e=>e.id))
  return records.map(r=>{
    const e=registry.owners.get(r.id)
    if(!e||!models.has(e.id))return r
    if(r.id!==e.id)return {...r,partOf:e.id}
    return {...r,name:e.name,aliases:unique([...(e.aliases??[]),r.name,...(r.aliases??[])]).filter(name=>!(e.excludeAliases??[]).includes(name)),
      ...((Number.isFinite(e.height))?{height_m:e.height,height_source:e.heightSource??(e.measured?'documented':'heritage_visual')}:{}),
      ...(e.year?{year:e.year,yearKind:e.yearKind??'建成'}:{}),
      ...(e.address?{address:e.address}:{}),
      ...(e.facadeNormal?{facadeNormal:e.facadeNormal}:{}),
      sources:e.refs??e.sources??(e.source?[e.source]:r.sources),
      landmark:r.landmark??'nanjing70'
    }
  })
}

// Runtime-only one-channel glyph masks: no image downloads or mipmaps, and
// the pixel archive is absent until an authored block is visible.
export function streetInkAtlas(){
  const names=new Map(), tileW=256,tileH=48,columns=8,rows=36
  const w=tileW*columns,h=tileH*rows
  let c,pixels,texture
  function index(name){
    if(names.has(name))return names.get(name)
    const n=names.size
    if(n>=columns*rows)throw Error('Puxi signage atlas full')
    const x=n%columns*tileW,y=Math.floor(n/columns)*tileH
    const uv=[(x+3)/w,1-(y+tileH-2)/h,(x+tileW-3)/w,1-(y+2)/h]
    if(typeof document!=='undefined'){
      if(!c){
        const canvas=document.createElement('canvas')
        canvas.width=tileW;canvas.height=tileH;c=canvas.getContext('2d',{willReadFrequently:true})
        c.textBaseline='middle';c.textAlign='center';c.fillStyle='#fff'
        c.font='bold 40px "Songti SC", "Noto Serif CJK SC", serif'
        pixels=new Uint8Array(w*h);texture=new T.DataTexture(pixels,w,h,T.RedFormat)
        texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false
      }
      c.clearRect(0,0,tileW,tileH);c.save()
      c.translate(tileW/2,tileH/2)
      c.scale(Math.min([...name].length===1?6:1.82,(tileW-22)/Math.max(1,c.measureText(name).width)),1)
      c.fillText(name,0,1);c.restore()
      const data=c.getImageData(0,0,tileW,tileH).data
      for(let i=0;i<tileH;i++){
        const start=(h-1-y-i)*w+x
        for(let j=0;j<tileW;j++)pixels[start+j]=data[(i*tileW+j)*4+3]
      }
      texture.needsUpdate=true
    }
    names.set(name,uv);return uv
  }
  return {index,get texture(){return texture??null},get size(){return names.size}}
}

function proxyGeometry(r,e){
  const a=kit(r,()=>[0,0,1,1]), p=local(r)
  const c=e.farColor??shellMaterials[r.material]??0xa89e8d
  const h=e.id===r.id?height(r,e):r.height_m
  if(e.id===r.id&&e.proxy){e.proxy(a,r);return geometry(a.bins[0])}
  if(p.length>=3&&h>0)a.prism(p,0,h,c,r.material==='glass'?GLASS:PUNCHED,r.floor_m??3.9,0,r.material==='glass'?2.25:2.8,0x776e62)
  return geometry(a.bins[0])
}

function farMaterial(shared,pixels){
  const m=finishMaterial(shared,{value:1})
  const before=m.onBeforeCompile
  m.customProgramCacheKey=()=>'street70-far-mask-v1'
  m.onBeforeCompile=s=>{
    before(s)
    s.uniforms.streetHidden={value:pixels}
    s.vertexShader='attribute float streetIndex; varying float vStreet;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStreet=streetIndex;')
    s.fragmentShader='uniform sampler2D streetHidden; varying float vStreet;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float hide=texture2D(streetHidden,vec2((vStreet+.5)/70.,.5)).r;
      if(hide>.998 || (hide>.001 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<=hide))discard;
    `)
  }
  return m
}
function footDistance(v,b){
  const dx=Math.max(b.minX-v.x,v.x-b.maxX,0),dz=Math.max(b.minZ-v.z,v.z-b.maxZ,0)
  const dy=Math.max(-v.y,v.y-b.maxY,0)
  return Math.hypot(dx,dy,dz)
}
function modelBox(record, extra, e){
  const p=[record,...extra].flatMap(r=>r.outline)
  const xs=p.map(v=>v[0]),zs=p.map(v=>-v[1])
  return {minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),
    maxY:Math.max(height(record,e),...extra.map(r=>r.height_m))}
}
function shadeMaterial(shared,a,clear=false){
  const m=finishMaterial(shared,a,clear),before=m.onBeforeCompile
  m.customProgramCacheKey=()=>clear?'street70-pane-v1':'street70-stone-v1'
  m.onBeforeCompile=s=>{
    before(s)
    s.fragmentShader=s.fragmentShader.replace('texture2D(cInk,cTile.xy).a','texture2D(cInk,cTile.xy).r').replace('#include <emissivemap_fragment>',`
      if(cKind==15.||cKind==16.){
        vec3 amber=vec3(1.,.63,.31);
        cGlow+=diffuseColor.rgb*amber*(cKind==16.?1.45:.92)*cNight*(.48+.52*cShow)*(.42+.56*pow(1.-fract(cTile.y),1.35));
      }
      #include <emissivemap_fragment>
    `)
  }
  return m
}

export function createStreetLayer(map,registry){
  const root=new T.Group(), selections=new Map(), records=new Map(map.buildings.map(r=>[r.id,r]))
  root.name='南京路与浦西 · 独立街面研究'
  const atlas=streetInkAtlas()
  const hidden=new Uint8Array(CITY70_COUNT)
  const pixels=new T.DataTexture(hidden,CITY70_COUNT,1,T.RedFormat);pixels.needsUpdate=true
  const clock=new T.Vector2(),shared={time:{value:clock},ink:{value:atlas.texture}}
  const farMat=farMaterial({time:shared.time,ink:{value:null}},pixels), tiles=new Map(), models=[], placeholders=[]
  const stats={count:0,farDraws:0,farTriangles:0,resident:0,active:0,activeTriangles:0,draws:0,queued:0,peakConstructMs:0,errors:[]}
  for(const entry of registry.entries){
    const r=records.get(entry.id);if(!r)continue
    const source=[r,...(entry.extraIds??[]).map(id=>records.get(id)).filter(Boolean)]
    const index=models.length, box=modelBox(r,source.slice(1),entry)
    const bounds=new T.Box3(new T.Vector3(box.minX,-4,box.minZ),new T.Vector3(box.maxX,box.maxY+9,box.maxZ)).expandByScalar(18)
    const cell=Math.floor(r.xy[0]/158)+':'+Math.floor(r.xy[1]/158)
    if(!tiles.has(cell))tiles.set(cell,[])
    const pick=new T.Group();pick.name=entry.name;pick.userData={osm_id:entry.id,buildingId:entry.id}
    for(const p of source){
      const g=proxyGeometry(p,entry)
      if(!g.index?.count)throw Error('Missing geometry for modeled parcel '+p.id)
      g.setAttribute('streetIndex',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(index),1))
      tiles.get(cell).push(g)
      pick.add(new T.Mesh(g,farMat))
      selections.set(p.id,pick)
    }
    pick.updateMatrixWorld(true)
    models.push({entry,source:r,index,box,bounds,pick})
  }
  for(const group of tiles.values()){
    const g=group.length===1?group[0]:mergeGeometries(group)
    g.computeBoundingSphere()
    const m=new T.Mesh(g,farMat);m.name='Puxi · distant building silhouettes';m.receiveShadow=true
    root.add(m)
    placeholders.push({mesh:m,indices:[...new Set(group.map(part=>part.attributes.streetIndex.getX(0)))]})
    stats.farTriangles+=g.index.count/3
    stats.farDraws++
  }
  stats.count=models.length
  function construct(m){
    const a=kit(m.source,atlas.index)
    m.entry.build(a,m.source,records)
    shared.ink.value=atlas.texture
    const [base,detail,pane]=a.bins
    if(!base.ix.length||!detail.ix.length)throw Error('Incomplete independent exterior: '+m.entry.name)
    if((base.ix.length+detail.ix.length+pane.ix.length)/3>MAX_TRIANGLES_ONE)
      throw Error('Over local triangle budget: '+m.entry.name)
    const alpha={value:0},trim=alpha
    const common=shadeMaterial(shared,alpha)
    const spawn=(bin,material,suffix,shadow=false)=>{
      if(!bin.ix.length)return null
      const mesh=new T.Mesh(geometry(bin),material)
      mesh.name=m.entry.name+' · '+suffix
      mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.visible=false
      root.add(mesh);return mesh
    }
    const b=spawn(base,common,'立面',true),d=spawn(detail,common,'立面饰件'),p=spawn(pane,shadeMaterial(shared,trim,true),'玻璃')
    m.cache={b,d,p,alpha,trim,load:0,a:b.geometry.index.count/3,t:d.geometry.index.count/3+(p?.geometry.index.count??0)/3}
    return m.cache
  }
  const clip=new T.Matrix4(), frustum=new T.Frustum()
  let last=0
  function update(camera,night,hour){
    clock.set(night,neonSchedule(hour))
    const t=performance.now(),ramp=Math.max(.025,Math.min(.065,(t-last)/1000||.016))*5;last=t
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const queue=models.filter(m=>!m.cache&&!m.failed&&frustum.intersectsBox(m.bounds))
    // Nearby façades get built first, but distance never selects the geometry.
    // Bound JS work per frame; keep all finished meshes for repeat visits.
    if(queue.length){
      const start=performance.now()
      queue.sort((a,b)=>footDistance(camera.position,a.box)-footDistance(camera.position,b.box)||a.index-b.index)
      for(let i=0;i<Math.min(queue.length,3);i++){
        const m=queue[i],buildStart=performance.now()
        try{construct(m)}catch(e){m.failed=true;stats.errors.push(m.entry.id+' · '+e.message);console.error(e)}
        stats.peakConstructMs=Math.max(stats.peakConstructMs,performance.now()-buildStart)
        if(performance.now()-start>=5)break
      }
    }
    let total=0,draws=0,active=0,resident=0,changed=false
    for(const m of models){
      const c=m.cache;if(!c)continue
      resident++
      c.load=Math.min(1,c.load+ramp)
      const value=Math.round(c.load*255)
      if(hidden[m.index]!==value){hidden[m.index]=value;changed=true}
      c.alpha.value=value/255
      c.b.visible=c.d.visible=true
      if(c.p)c.p.visible=true
      if(frustum.intersectsBox(m.bounds)){active++;total+=c.a+c.t;draws+=c.p?3:2}
    }
    if(changed){
      pixels.needsUpdate=true
      for(const p of placeholders)p.mesh.visible=p.indices.some(i=>hidden[i]<255)
    }
    stats.resident=resident
    stats.active=active;stats.activeTriangles=total;stats.draws=draws+placeholders.filter(p=>p.mesh.visible).length
    stats.queued=queue.filter(m=>!m.cache&&!m.failed).length
  }
  return {root,selections,replaced:registry.ids,stats,models,update}
}
