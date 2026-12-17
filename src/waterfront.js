import { civicBuildings, civicEntries } from '../bund/civic-places.js'
import { editionEntry } from '../bund/edition.js'
import { daimaruEntry } from '../bund/daimaru.js'
import { northEntries } from '../bund/puxi-north63.js'
import { centralEntries } from '../bund/puxi-central63.js'
import { southEntries } from '../bund/puxi-south63.js'
import { midEntries } from '../bund/puxi-mid63.js'
import { westGrades } from '../bund/west-bridge-grades.js'
import { addHighrises, highriseHeights } from '../bund/highrise-detail.js'
import { createMemorial } from '../bund/memorial.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import west from '../bund/data/bund-osm.json' with {type:'json'}
import join from '../bund/data/two-banks.json' with {type:'json'}
import { approxWidth, createContext, poly, colorSeed } from '../bund/map.js'
import { bankFinish, bankLevels, mapFoundation, skirt } from './bank-ground.js'
import { westGlazing } from '../bund/window-study.js'
import { wallTop } from '../bund/roofcraft.js'
import { makeFrontline } from '../bund/facades.js'

const {dx,dy}=join
export const twoBanks=join
export const puxiEntries=Object.freeze([
  editionEntry,daimaruEntry,...northEntries,...centralEntries,...midEntries,...southEntries,
])
export const westXY=([x,z])=>[x+dx,dy-z]
const roadIds=new Set(join.roadIds)
const westRoads=west.roads.filter(r=>roadIds.has(r.id))
const bridgeGrades=westGrades(westRoads,west.boundary,west.water.filter(w=>w.tags?.water==='river'))
const westNames={w27498117:'外白渡桥'}
const promenadeWays=new Set(['w27041875','w226657316','w177993351','w1196714602'])
const CENTER='w10726438', WESTIN='w325216963'
const DOC_HEIGHTS=new Set(['w488961017','w378107140','w232498681','w446933545'])
const MEMORIAL_PARTS=new Set(['w524424597','w524424600','w524424604'])
const roadClass=/^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|service)(?:_link)?$/
const knownNames={
  '12':['汇丰银行','浦发银行','汇丰银行大楼','浦发银行大楼','上海浦东发展银行','HSBC','Hui Feng Yin Hang'],
  '13':['江海关','江海关大楼','外滩海关大楼','海关钟楼','Custom House'],
  '19':['汇中饭店','和平饭店南楼','Palace Hotel'],
  '20':['和平饭店','和平饭店北楼','沙逊大厦','费尔蒙和平饭店','Fairmont Peace Hotel','Heping Fandian'],
  '23':['中国银行','中国银行上海分行','Bank of China'],
  '1':['亚细亚大楼','外滩一号','Asia Building'],
}
function mergeRecord(b,e,wings){
  const source=e?'heritage_visual':b.heightSource==='documented'?'documented':b.heightSource==='osm:height'?'osm_height':b.heightSource.startsWith('osm:levels')?'osm_levels':'context'
  const {xy,other_outlines, ...footprint}=join.buildings[b.id]
  const name=e?.name||b.name||b.tags?.['addr:housename']||''
  const height=e?.height||b.height
  const year=e?.year
  const aliases=[e?.nameEn,b.name,b.tags?.['name:en'],b.tags?.['name:zh-Hant'],b.tags?.alt_name,b.tags?.['alt_name:en'],
    ...(e?[...(knownNames[e.address]||[]),'外滩'+e.address+'号','中山东一路'+e.address+'号','Bund '+e.address]:[])].filter(Boolean)
  return {id:b.id,name,xy,...(b.seamOf?{seamOf:b.seamOf}:{}),...footprint,other_outlines:[...other_outlines,...wings.flatMap(id=>{
    const other=join.buildings[id]
    return other?[{outline:other.outline,holes:other.holes},...other.other_outlines]:[]
  })],height_m:height,height_source:source,zone:'bund',landmark:e?'heritage':null,
  ...(e?{address:e.address,style:e.style,appearance:e.appearance,sources:e.sources,year,yearKind:'建成',facadeNormal:[e.direction[0],-e.direction[1]]}:{}),
  aliases}
}
const roadData=()=>westRoads.map(r=>{
  const {tags:t}=r
  const walk=!roadClass.test(r.kind), bridge=t.bridge==='yes'
  const lanes=Math.max(1,parseInt(t.lanes)||((t.oneway==='yes'||t.oneway==='-1'||walk)?1:2))
  const reverse=t.oneway==='-1', oneway=reverse||t.oneway==='yes'||t.junction==='roundabout'
  const grade=bridgeGrades.get(r.id),line=grade?.line??r.line
  const points=(reverse?[...line].reverse():line).map(westXY)
  const profile_m=reverse?grade?.heights.toReversed():grade?.heights
  const bridgeRoad=r.id==='w27498117'
  const bridgeWalk=r.id==='w431722284'||r.id==='w431722285'
  const bridgeIn=r.id==='w144960887',bridgeOut=r.id==='w144968539'
  const deck_m=bridgeRoad||bridgeOut?2.8:bridgeWalk?2.95:bridge?1.15+Math.max(0,Number(t.layer)||0)*1.65:walk?.10:.123
  const end_m=bridgeIn?2.8:bridgeOut?.123:undefined
  return {id:r.id,name:westNames[r.id]||r.name||'',class:r.kind,points,
    ...(promenadeWays.has(r.id)?{search_group:'南京路步行街'}:{}),
    aliases:[t['name:en'],t['name:zh-Hant'],t.alt_name,t['alt_name:en']].filter(Boolean),
    width:bridgeRoad||bridgeIn||bridgeOut?11.2:bridgeWalk?3.6:approxWidth(r.kind,t),width_source:t.width?'osm':'inferred',
    lanes,walk,bridge,oneway,deck_m,...(end_m===undefined?{}:{end_m}),
    ...(profile_m?{profile_m,deck_m:profile_m[0],end_m:profile_m.at(-1)}:{}),length_m:points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0)}
})
const worldRings=p=>[p.outline,...(p.holes||[])].map(r=>r.map(([x,y])=>[x,-y]))
const material=(name,color,roughness=.88)=>new T.MeshStandardMaterial({name,color,roughness})
const river=material('Huangpu extension · visual water',0x507883,.56)
// Generic blocks retain true GIS extrusions. Instead of treating them as
// undifferentiated boxes, use stable bay rhythms adapted to the mapped use.
// These windows are illustrative; only the 25 heritage records are photo-fit.
function contextWindows(records,places,night){
  const out=new T.Group();out.name='West bank · representative window rhythms'
  const tiles=new Map(), mat=material('West block · dark glass, timber and stone',0xffffff)
  mat.vertexColors=true;mat.side=T.DoubleSide
  westGlazing(mat,night)
  const color=new T.Color()
  const styles={
    office:{facings:[0xa5a59b,0x959e9c,0xa4a59a],glass:[0x445a61,0x53686d,0x62797d,0x687679], sill:0xb0aca1},
    home:{facings:[0xc6b9a6,0xa99d8b,0xb5a998],glass:[0x4b5858,0x596467,0x727b79,0x818078],sill:0xa59a89},
    street:{facings:[0xc4b9a7,0x9d9b8e,0xbdb4a3],glass:[0x475557,0x536366,0x667270,0x747b76],sill:0x9a968a}
  }
  for(const b of records){
    if(b.height_m<2.9||b.footprint_m2<30)continue
    const row=places.get(b.id), tag=row.tags?.building||''
    if(/roof|shed|garage|service|industrial/.test(tag))continue
    const office=/office|commercial|retail|hotel/.test(tag)||row.tags?.tourism==="hotel"||b.height_m>60
    const res=/apartments|residential|house/.test(tag)
    const tagUse=row.tags?.amenity||''
    const retail=/retail|commercial|hotel/.test(tag)||['restaurant','bank','cafe'].includes(tagUse)
    const style=office?styles.office:res?styles.home:styles.street
    const hash=colorSeed(b.id)
    const floors=Math.min(52,Number.parseInt(row.tags?.['building:levels'])||Math.max(1,Math.round(b.height_m/3.35)))
    const wallHeight=wallTop(row)
    const pitch=wallHeight/floors
    const band=office&&(hash%3===1||b.height_m>90)
    const grid=band?2.48:res?2.8+(hash%7)*.13:3.05+(hash%5)*.17
    for(const r of [b,...b.other_outlines]){
      const ring=r.outline
      const ccw=ring.slice(1).reduce((sum,p,i)=>sum+ring[i][0]*p[1]-p[0]*ring[i][1],0)>0
      for(let i=1;i<ring.length;i++){
        const a=ring[i-1],c=ring[i],dx=c[0]-a[0],dz=a[1]-c[1],len=Math.hypot(dx,dz)
        if(len<4.2)continue
        const tx=dx/len,tz=dz/len,k=ccw?-1:1,nx=k*tz,nz=-k*tx
        const key=Math.floor(a[0]/250)+':'+Math.floor(a[1]/250)
        if(!tiles.has(key))tiles.set(key,{pos:[],colors:[],uv:[],bay:[],idx:[]})
        const tile=tiles.get(key)
        const bay=Math.max(1,Math.floor((len-1)/grid)),gap=len/bay
        const pane=band?gap*.83:gap*(res?.42:.52)
        const quad=(u,y,w,h,n,tint,role=0,circuit=0)=>{
          const x=a[0]+u*tx+nx*n,z=-a[1]+u*tz+nz*n
          const v=[x,y,z],p=[x+w*tx,y,z+w*tz],q=[x,y+h,z],r=[p[0],y+h,p[2]]
          const k=tile.pos.length/3
          tile.pos.push(...v,...p,...q,...r)
          tile.uv.push(0,0,1,0,0,1,1,1)
          tile.idx.push(k,k+1,k+2,k+1,k+3,k+2)
          color.setHex(tint)
          for(let v=0;v<4;v++){
            tile.colors.push(color.r,color.g,color.b)
            tile.bay.push(role,circuit + 2*(1+(hash%16)+(res?16:0)))
          }
        }
        const colorIndex=(hash>>>9)%style.facings.length
        const facing=style.facings[colorIndex]
        // Thin courses, continuous across each actual wall; they keep a facade
        // readable above street level and do not change the OSM mass.
        const crown=.10+(hash%8)*.012
        if(!band){
          for(const [y,h] of [[.12,.37],[pitch*.97,.11],[wallHeight-crown-.075,crown]]){
            quad(0,y,len,h,.038,facing)
            quad(0,y-.034,len,.034,.047,style.sill)
          }
        }else quad(0,wallHeight-.24,len,.17,.041,facing)
        // A cornice, downpipes, and shadow strips follow the real wall span.
        if(len>7&&floors>=2){
          quad(0,wallHeight-.44,len,.108,.081,style.sill)
          quad(.21,.2,.087,wallHeight-.58,.053,0x716e64)
          if(band){
            for(let k=0;k<=bay;k+=3){
              const p=Math.min(len-.12,k*gap+.04)
              quad(p,.15,.09,wallHeight-.43,.085,0xbdbba7)
            }
          }
        }
        for(let f=0;f<floors;f++)for(let j=0;j<bay;j++){
          const n=(hash+i*89+j*61+f*137)>>>0
          const groundShop=retail&&f===0
          const width=groundShop?gap*.74:pane*(res?1-(n%3)*.042:1)
          const u=(j+.5)*gap-width*.5
          const h=groundShop?pitch*.78:Math.min(pitch*.67,band?2.45:res?1.67:1.89)
          const y=f*pitch+(groundShop?.25:(pitch-h)*.48)
          const jamb=groundShop?.104:band?.027:.072
          const tone=style.glass[((n^(n>>>11))>>>0)%style.glass.length]
          const suite=(hash%139+f*47+Math.floor(j/(office?5:3))*13+i*19)%139/139
          if(!night||f===0)quad(u-jamb,y-jamb,width+jamb*2,h+jamb*2,.015,facing)
          quad(u,y,width,h,.043,tone,groundShop?3:office?2:1,suite)
          if(!night){
            quad(u+width*.49,y,.031,h,.052,style.sill)
            quad(u,y+h*.69,width,.037,.055,facing)
          }
          if(!band&&f<4)quad(u-.085,y-.067,width+.17,.059,.085,style.sill)
          if(groundShop){
            const awning=[0x44655c,0x6b4137,0x413d39,0x6f674f][hash%4]
            quad(u-.05,y+h-.11,width+.1,.16,.37,awning)
            quad(u-.05,y+h-.11,width+.1,.018,.38,0xd0be94)
            // Slightly raked shade joining the projecting front and masonry.
            const k=tile.pos.length
            quad(u-.05,y+h+.05,width+.1,.18,.37,awning)
            for(const j of [k+6,k+9]){tile.pos[j]-=.34*nx;tile.pos[j+2]-=.34*nz}
          }
          if(res&&n%17===4&&f>0)quad(u+width+.085,y+.06,.36,.23,.082,0xaaa49a)
        }
      }
    }
  }
  for(const tile of tiles.values()){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tile.pos,3))
    g.setIndex(tile.idx)
    g.setAttribute('color',new T.Float32BufferAttribute(tile.colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(tile.uv,2))
    if(night)g.setAttribute('bay',new T.Float32BufferAttribute(tile.bay,2))
    g.computeVertexNormals()
    const m=new T.Mesh(g,mat);m.receiveShadow=true;out.add(m)
  }
  return out
}
function banks(finish,shared,light,seam){
  const group=new T.Group();group.name='Two banks · continuous Huangpu seam'
  const {grade,water,bed}=bankLevels
  const edges=[]
  for(const p of join.westGround){
    const rings=worldRings(p)
    const m=finish.apply(new T.Mesh(poly(rings)),'ground')
    m.name='West bank · OSM extents, grade assumed'
    m.position.y=grade;m.receiveShadow=true;group.add(m)
    for(const ring of rings)for(let i=1;i<ring.length;i++){
      const a=ring[i-1],b=ring[i]
      if(Math.abs(a[0]-seam)>.001||Math.abs(b[0]-seam)>.001)edges.push([a,b])
    }
  }
  if(edges.length){
    const edge=finish.apply(new T.Mesh(skirt(edges,bed-.02,grade)),'edge')
    edge.name='West bank · embankments and dry cut'
    edge.receiveShadow=true;group.add(edge)
  }
  const wet=light?.surface('water',river)||river
  for(const p of join.westWater){
    const m=new T.Mesh(poly(worldRings(p)),wet)
    m.name='Huangpu / Suzhou Creek west extension';m.position.y=water;group.add(m)
  }
  const [w,s,e,n]=join.bounds
  group.add(mapFoundation([w,s,shared?e:seam,n],finish,!shared))
  return group
}
function chunks(roots,scene){
  // Keep individual source hierarchies for precise selection and export. Bake
  // renderer-only groups per shared texture/material and geographic segment.
  const buckets=new Map(), tmp=new T.Color()
  for(const root of roots){
    root.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(root)
    const segment=root.userData.buildingId?Math.floor((box.min.z+box.max.z)/560):'city'
    root.traverse(o=>{
      if(!o.isMesh)return
      const grouped=Array.isArray(o.material)
      const native=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
      native.applyMatrix4(o.matrixWorld)
      const pieces=grouped?native.groups:[{start:0,count:native.attributes.position.count,materialIndex:0}]
      for(const part of pieces){
        const m=grouped?o.material[part.materialIndex]:o.material
        let g=native
        if(grouped){
          g=new T.BufferGeometry()
          for(const key of ['position','normal','uv']){
            const a=native.attributes[key]
            if(a)g.setAttribute(key,new T.BufferAttribute(a.array.slice(part.start*a.itemSize,(part.start+part.count)*a.itemSize),a.itemSize))
          }
        }
        if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
        const colors=new Float32Array(g.attributes.position.count*3)
        tmp.copy(m.color)
        for(let i=0;i<colors.length;i+=3)tmp.toArray(colors,i)
        g.setAttribute('color',new T.BufferAttribute(colors,3))
        g.deleteAttribute('uv1')
        const key=[segment,m.map?.id,m.normalMap?.id,m.side,m.roughness,m.metalness,m.emissive?.getHex(),m.emissiveIntensity,o.castShadow,o.receiveShadow].join(':')
        if(!buckets.has(key))buckets.set(key,{material:m,cast:o.castShadow,receive:o.receiveShadow,pieces:[]})
        buckets.get(key).pieces.push(g)
      }
      if(grouped)native.dispose()
    })
  }
  const group=new T.Group();group.name='West bank · batched heritage materials'
  const mats=new Map()
  for(const {material,cast,receive,pieces} of buckets.values()){
    if(!mats.has(material)){
      const style=material.clone();style.color.set(0xffffff);style.vertexColors=true
      mats.set(material,style)
    }
    const geometry=mergeGeometries(pieces);pieces.forEach(g=>g.dispose())
    if(!geometry)throw new Error('外滩材质合批属性不一致')
    const mesh=new T.Mesh(geometry,mats.get(material));mesh.castShadow=cast;mesh.receiveShadow=receive
    mesh.name='West bank batch';group.add(mesh)
  }
  scene.add(group)
  return group.children.length
}
export function createWaterfront({renderScene,light,model,eastBounds,extraReplaced=new Set()}={}){
  const fine=makeFrontline(west)
  if(fine.missing.length)throw new Error('外滩缺失地标 '+fine.missing.join(','))
  const skip=new Set(fine.handled)
  for(const id of MEMORIAL_PARTS)skip.add(id)
  for(const b of west.buildings)if(!join.buildings[b.id])skip.add(b.id)
  const canopies=new Map()
  const pose=(x,z,h,type,n)=>{
    if(Math.hypot(x+dx+1290.845,z-dy+750.797)<28)return
    const placement=new T.Matrix4().makeRotationY((n%91)*Math.PI/45)
    placement.scale(new T.Vector3(h,h,h));placement.setPosition(x+dx,0,z-dy)
    const tag=type+':bund'
    if(!canopies.has(tag))canopies.set(tag,[])
    canopies.get(tag).push(placement)
  }
  const night=renderScene?.userData.sunVolume?.uniforms.uNight
  const adjusted={...west,buildings:west.buildings.map(b=>b.id in highriseHeights?{
    ...b,height:highriseHeights[b.id],heightSource:DOC_HEIGHTS.has(b.id)?'documented':b.heightSource
  }:b)}
  const {civic,suppressed,partOwners}=civicBuildings(adjusted.buildings,night,puxiEntries)
  for(const id of civic.keys())if(skip.has(id))throw Error('浦西地标与既有地标或图幅冲突 · '+id)
  for(const id of partOwners.keys())if(skip.has(id))throw Error('浦西地标附楼与既有地标或图幅冲突 · '+id)
  const custom=new Set([...Object.keys(highriseHeights),...suppressed,...extraReplaced])
  const context=createContext(adjusted,{skip,night,drawGround:false,drawWater:false,roadIds,bridgeGrades,preview:!!renderScene,
    frontline:fine.group,addTree:renderScene?pose:null,massingHidden:new Set([CENTER,WESTIN,...custom]),roofExclusions:custom})
  const places=new Map(adjusted.buildings.map(b=>[b.id,b]))
  const entries=new Map(fine.entries.map(e=>[e.osmId,e]))
  const records=[]
  const buildingNodes=new Map()
  const group=new T.Group();group.name='The Bund · registered to Shanghai Lujiazui origin'
  group.add(context.group)
  context.group.position.set(dx,0,-dy)
  const finish=bankFinish(model,light)
  const shore=banks(finish,finish.extendFrame(),light,eastBounds?.[0]??-1095.567573053695)
  group.add(shore)
  for(const mesh of context.group.children){
    if(mesh.name==='main road surfaces'||mesh.name==='minor road surfaces')finish.apply(mesh,'asphalt',dx,-dy)
    if(mesh.name==='path road surfaces')finish.apply(mesh,'path')
  }
  for(const o of fine.group.children){
    const {osmId}=o.userData
    const wings=o.userData.extra||[]
    const record=mergeRecord(places.get(osmId),entries.get(osmId),wings)
    records.push(record)
    o.userData={...o.userData,osm_id:osmId,buildingId:osmId}
    buildingNodes.set(osmId,o)
  }
  for(const o of context.buildings){
    const id=o.userData.id, record=mergeRecord(places.get(id),null,[])
    const detail=civic.get(id)
    const parent=partOwners.get(id)
    if(parent)record.partOf=parent // preserve original footprint/collision, omit duplicate search
    if(detail)Object.assign(record,{
      name:detail.name,aliases:[...(detail.aliases||[]),...record.aliases,...(detail.parts||[]).flatMap(part=>{
        const p=places.get(part)
        return p?.name?[p.name]:[]
      })],
      height_m:detail.height??record.height_m,height_source:detail.heightSource||'heritage_visual',landmark:'heritage',
      ...(detail.year?{year:detail.year,yearKind:detail.yearKind||'建成'}:{}),
      ...(detail.floors?{floors:detail.floors}:{}),
      ...(detail.facadeNormal?{facadeNormal:detail.facadeNormal}:{}),
      ...(detail.sources?.length?{sources:detail.sources}:detail.source?{sources:[detail.source]}:{}),
    })
    records.push(record)
    if(renderScene){
      // Non-rendered but world-positioned OSM volumes for green selection.
      o.position.set(dx,0,-dy);o.updateMatrixWorld(true)
    }
    o.userData.osm_id=id
    buildingNodes.set(id,o)
  }
  const towers=addHighrises(adjusted.buildings.filter(b=>!skip.has(b.id)&&!suppressed.has(b.id)&&!extraReplaced.has(b.id)),context.group,night)
  for(const [id,{group:detail}] of civic){
    context.group.add(detail)
    buildingNodes.set(id,detail)
  }
  const specials=new Set([CENTER,WESTIN,...custom])
  context.group.traverse(node=>{
    if(specials.has(node.userData.osm_id))buildingNodes.set(node.userData.osm_id,node)
  })
  const {group:memorial,record:memRecord}=createMemorial({night})
  group.add(memorial)
  records.push(memRecord)
  buildingNodes.set(memRecord.id,memorial)
  const windowSet=contextWindows(records.filter(r=>!r.landmark&&!towers.has(r.id)&&!specials.has(r.id)),places,night)
  group.add(windowSet)
  group.updateMatrixWorld(true)
  let draws=0
  if(renderScene){
    draws=chunks(fine.group.children,renderScene)
    fine.group.visible=false
    renderScene.add(group)
  }
  const roads=roadData()
  const water=join.rivers.map((p,i)=>({...p,id:'huangpu-seam-'+i,class:'river',name:'黄浦江 / 苏州河'}))
  // These are halves of the same OSM building, not two searchable places.
  // This touches only the retained selection graph, after rendering was batched.
  function registerSelections(nodes){
    for(const [id,node] of buildingNodes){
      const continuation=places.get(id)?.seamOf
      if(!continuation){nodes.set(id,node);continue}
      const source=nodes.get(continuation)
      if(!source)throw new Error('缺少跨缝东侧建筑 '+continuation)
      const combined=new T.Group()
      for(const part of [source,node]){
        const copy=part.clone(true)
        copy.matrix.copy(part.matrixWorld)
        copy.matrixAutoUpdate=false
        combined.add(copy)
      }
      combined.updateMatrixWorld(true)
      nodes.set(continuation,combined)
    }
  }
  return {group,registerSelections,buildingNodes,records,roads,water,canopies,stats:{heritage:fine.entries.length,craftedRoofs:context.craftedRoofs,independentRoofs:fine.entries.filter(e=>e.roof).length,civic:civicEntries.length,puxiDetails:civic.size-civicEntries.length,towers:towers.size,memorial:1,context:context.buildings.length,draws,backgroundBatches:windowSet.children.length}}
}
export function assembleMap(east,west){
  const extensions=new Map(west.records.filter(r=>r.seamOf).map(r=>[r.seamOf,r]))
  const joinedEast=east.buildings.map(b=>{
    const tail=extensions.get(b.id)
    if(!tail)return b
    return {...b,name:b.name||tail.name,footprint_m2:(b.footprint_m2||0)+tail.footprint_m2,
      other_outlines:[...b.other_outlines||[],{outline:tail.outline,holes:tail.holes},...tail.other_outlines]}
  })
  const eastPonds=east.water.filter(w=>w.class!=='river')
  const westPonds=join.westWater.filter(p=>!west.water.some(r=>r.outline.some(a=>p.outline.some(
    b=>Math.abs(a[0]-b[0])<.004&&Math.abs(a[1]-b[1])<.004))))
  return {...east,name:'上海黄浦江 · 南京路、外滩与陆家嘴',bounds:join.bounds,domain:join.domain,
    geographic_bounds:[east.origin[0]+join.bounds[0]/east.meters_per_degree[0],...east.geographic_bounds.slice(1)],
    area_km2:join.stats.area_km2,districts:['陆家嘴','外滩','南京路步行街'],
    sources:{...east.sources,bund:westSource,puxi_extension:westSourceTiles}, buildings:[...joinedEast,...west.records.filter(r=>!r.seamOf)],
    water:[...west.water,...eastPonds,...westPonds.map((p,i)=>({...p,id:'west-water-'+i,class:'pond'}))],
    roads:[...east.roads,...west.roads]}
}
const westSource=west.source

const westSourceTiles=west.snapshot_urls??[westSource]
