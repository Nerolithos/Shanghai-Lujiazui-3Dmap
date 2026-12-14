import { Group } from 'three'
import { buildSpdbDetail } from './pudong-spdb.js'
import { buildInformationDetail } from './pudong-information.js'
import { buildBocDetail } from './pudong-boc.js'
import { buildBocomDetail } from './pudong-bocom.js'
import { neonSchedule } from './river-night.js'

export const pudongLandmarks = Object.freeze([
  {id:'w525709287',parts:['w164972437'],name:'浦东发展银行大厦',build:buildSpdbDetail},
  {id:'w164972435',parts:['w525374006','w525374009'],name:'上海信息大楼',build:buildInformationDetail},
  {id:'w164957811',parts:['w164957792'],name:'中银大厦',build:buildBocDetail},
  {id:'w164971470',parts:['w447130387','w447130389'],name:'交银金融大厦',build:buildBocomDetail},
])

export function createPudongLandmarks(records) {
  const root=new Group()
  root.name='Pudong · four individually crafted towers'
  const catalog=new Map(records.map(record=>[record.id,record]))
  const draws=[], replaced=new Set(), selections=new Map()
  const items=[]
  for(const {id,parts,name,build} of pudongLandmarks){
    const record=catalog.get(id)
    if(!record) continue
    const model=build(record)
    if(!model?.isGroup) throw new TypeError('Missing detailed geometry for '+name)
    model.userData.osmId=id
    model.userData.catalogName=name
    root.add(model)
    const selection=model.selection||model
    if(selection!==model)selection.updateMatrixWorld(true)
    selections.set(id,selection)
    replaced.add(id)
    parts.forEach(part=>replaced.add(part))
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
  return {root,replaced,selections,stats:draws,update(night,hour){
    const glow=neonSchedule(hour)
    if(night===lastNight&&glow===lastNeon)return
    for(const item of items)item.userData.setNight?.(night,glow)
    lastNight=night;lastNeon=glow
  }}
}
