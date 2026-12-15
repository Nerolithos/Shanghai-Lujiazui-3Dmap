import { Group } from 'three'
import { buildSpdbDetail } from './pudong-spdb.js'
import { buildInformationDetail } from './pudong-information.js'
import { buildBocDetail } from './pudong-boc.js'
import { buildBocomDetail } from './pudong-bocom.js'
import { buildSwfcDetail } from './pudong-swfc.js'
import { buildSuperbrandDetail } from './pudong-superbrand.js'
import { buildPinganDetail } from './pudong-pingan.js'
import { iconEntries } from './nine-icons.js'
import { financeEntries } from './nine-finance.js'
import { riverEntries } from './nine-river.js'
import { neonSchedule } from './river-night.js'

import { portEntries } from './pudong-east12-port.js'
import { hotelEntries } from './pudong-east12-hotels.js'
import { northFinanceEntries } from './pudong-east12-north.js'
import { centralFinanceEntries } from './pudong-east12-finance.js'

// OSM footprint-to-river order; see docs/pudong-east12.md for selection notes.
const shoreIds=[
  'w40778736','r12898502','w967281056','w164905211','w281580982','w165985305',
  'w448242492','w164971463','w165166856','w166126953','w375966620','w446935274',
]
const shorelineDetails=new Map([...portEntries,...hotelEntries,...northFinanceEntries,...centralFinanceEntries].map(e=>[e.id,e]))
export const twelvePudongLandmarks=Object.freeze(shoreIds.map(id=>{
  const entry=shorelineDetails.get(id)
  if(!entry)throw new Error('缺少沿江高楼模型 · '+id)
  return entry
}))

export const nineLandmarks=Object.freeze([...iconEntries,...financeEntries,...riverEntries])

export const pudongLandmarks = Object.freeze([
  {id:'w525709287',parts:['w164972437'],name:'浦东发展银行大厦',build:buildSpdbDetail},
  {id:'w164972435',parts:['w525374006','w525374009'],name:'上海信息大楼',build:buildInformationDetail},
  {id:'w164957811',parts:['w164957792'],name:'中银大厦',build:buildBocDetail},
  {id:'w164971470',parts:['w447130387','w447130389'],name:'交银金融大厦',build:buildBocomDetail},
  {id:'w10691100',parts:['w165591946','w279942892','w279942893','w279942894','w279942895','w279942896','w279942897','w279942898','w279942899','w279942900','w279942901','w279942902','w279942903'],name:'上海环球金融中心',build:buildSwfcDetail,view:'swfc'},
  {id:'w40779113',parts:['w165166863','w165166872','w165166873','w165166875','w520958000','w520958001'],name:'正大广场',build:buildSuperbrandDetail},
  {id:'w520990201',parts:['w164958063','w164958064','w164958065','w164958066','w165170316'],name:'中国平安金融大厦',build:buildPinganDetail},
  ...nineLandmarks,
  ...twelvePudongLandmarks,
])

// The contractor's 170 m refers to the tower body, not the crown peak.
// Keep both, along with the unaltered original GIS footprint/part record.
export function applyPudongLandmarkHeights(records) {
  const entries=new Map(twelvePudongLandmarks.map(entry=>[entry.id,entry]))
  const partOwners=new Map()
  for(const {id,parts=[]} of twelvePudongLandmarks)for(const part of parts){
    if(entries.has(part)||partOwners.has(part))throw new Error('浦东地标附楼归属冲突 · '+part)
    partOwners.set(part,id)
  }
  const original=new Map(records.map(record=>[record.id,record]))
  return records.map(record=>{
    if(record.id==='w520990201')return {...record,height_m:203,height_source:'documented',body_height_m:170}
    const entry=entries.get(record.id)
    if(!entry)return partOwners.has(record.id)?{...record,partOf:partOwners.get(record.id)}:record
    const height=Number(entry.height)
    const aliases=[entry.name,record.name,...(entry.aliases||[]),...(record.aliases||[])]
    for(const id of entry.parts||[]){
      const alias=original.get(id)?.name
      if(alias)aliases.push(alias)
    }
    return {...record,name:entry.name,aliases:[...new Set(aliases.filter(Boolean))],landmark:'river_highrise',
      ...(height>0?{height_m:height,height_source:entry.heightSource||'heritage_visual'}:{}),
      ...(entry.facadeNormal?{facadeNormal:entry.facadeNormal}:{}),
      ...(entry.sources?.length?{sources:entry.sources}:entry.source?{sources:[entry.source]}:{}),
      ...(entry.year?{year:entry.year,yearKind:entry.yearKind||'建成'}:{}),
      ...(entry.floors?{floors:entry.floors}:{}),
    }
  })
}

export function createPudongLandmarks(records) {
  const root=new Group()
  root.name='Pudong · individually crafted landmarks'
  const catalog=new Map(records.map(record=>[record.id,record]))
  const draws=[], replaced=new Set(), selections=new Map()
  const items=[], viewAnchors=new Map()
  for(const {id,parts,name,build,view,overlay} of pudongLandmarks){
    const record=catalog.get(id)
    if(!record) continue
    const model=build(record,catalog)
    if(!model?.isGroup) throw new TypeError('Missing detailed geometry for '+name)
    model.userData.osmId=id
    model.userData.catalogName=name
    root.add(model)
    if(view)viewAnchors.set(id,model.viewpointHide||model)
    if(overlay)model.userData.overlay=true
    const selection=model.selection||model
    if(selection!==model)selection.updateMatrixWorld(true)
    if(!overlay)selections.set(id,selection)
    if(model.podium)selections.set('w165591946',model.podium)
    if(!overlay){
      replaced.add(id)
      for(const part of [...(parts||[]),...(record.part_ids||[])])replaced.add(part)
    }
    let triangles=0, meshes=0
    model.traverse(node=>{
      if(!node.isMesh) return
      const g=node.geometry
      triangles += (g.index?.count??g.attributes.position.count)/3 * (node.isInstancedMesh?node.count:1)
      meshes++
    })
    items.push(model)
    draws.push({id,name,triangles,meshes})
  }
  root.updateMatrixWorld(true)
  let lastNight, lastNeon
  return {root,replaced,selections,viewAnchors,stats:draws,update(night,hour){
    const glow=neonSchedule(hour)
    if(night===lastNight&&glow===lastNeon)return
    for(const item of items)item.userData.setNight?.(night,glow)
    lastNight=night;lastNeon=glow
  }}
}
