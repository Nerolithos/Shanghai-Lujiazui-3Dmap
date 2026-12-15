import { buildFtc } from './ftc.js'
import { churchEntries } from './churches.js'

const ftc={
  id:'w380339956',name:'古象大楼（外滩FTC）',build:buildFtc,height:32.5,year:1936,yearKind:'始建',floors:7,facadeNormal:[-.296,.955],
  aliases:['九江路69号','九江路六十九号','外滩FTC','古象大楼','The Bund FTC','Bund Fintech Community'],
  source:'https://jrj.sh.gov.cn/ZXYW178/20260109/bcca87093bf34d33a44bef4802fea4f3.html',
}
export const civicEntries=Object.freeze([ftc,...churchEntries])
// District additions use the same raw OSM coordinates and lifecycle as the
// original civic sites. Keep the old collection for diagnostics and tests.
export function civicBuildings(records,night,additions=[]){
  const entries=[...civicEntries,...additions]
  const canonical=new Set(entries.map(x=>x.id))
  if(canonical.size!==entries.length)throw Error('重复浦西地标 ID')
  const partOwners=new Map()
  for(const {id,parts=[]} of entries)for(const part of parts){
    if(canonical.has(part)||partOwners.has(part))throw Error('浦西地标附楼归属冲突 · '+part)
    partOwners.set(part,id)
  }
  const byId=new Map(records.map(record=>[record.id,record]))
  const civic=new Map(),suppressed=new Set()
  for(const entry of entries){
    const r=byId.get(entry.id)
    if(!r)throw Error('缺少浦西地标轮廓 · '+entry.id)
    const group=entry.build(r,{night,byId})
    if(!group?.isGroup)throw Error('缺少浦西地标外观 · '+entry.id)
    group.userData.osm_id=entry.id
    group.userData.buildingId=entry.id
    civic.set(entry.id,{...entry,group})
    suppressed.add(entry.id)
    for(const part of entry.parts||[])suppressed.add(part)
  }
  return {civic,suppressed,partOwners}
}
