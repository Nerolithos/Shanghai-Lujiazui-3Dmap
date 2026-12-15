import { buildDongchangCampus } from './dongchang-campus.js'

export const schoolSite=Object.freeze({
  id:'w1427522331',
  annex:'w957008801',
  name:'华东师范大学附属东昌中学',
  aliases:['东昌中学','华师大附属东昌中学','东昌高级中学','栖霞路34号','Dongchang High School','DCHS'],
  source:'https://jpg.zfcg.sh.gov.cn/sh-gov-open-doc/1035IC/70f65b67-85ad-4edc-9d82-d85405aa3b1e.pdf#page=1',
})
export function applyDongchangMetadata(records) {
  return records.map(r=>r.id===schoolSite.id?{
    ...r,name:schoolSite.name,aliases:[...schoolSite.aliases,...r.aliases||[]],
    height_m:26.5,height_source:'context',landmark:'campus',facadeNormal:[-.389,.921],sources:[schoolSite.source],
  }:r)
}
export function createDongchangSite(records) {
  const catalog=new Map(records.map(r=>[r.id,r]))
  const main=catalog.get(schoolSite.id)
  if(!main)throw Error('东昌中学校舍轮廓不在地图内')
  const group=buildDongchangCampus(main,catalog)
  if(!group?.isGroup)throw Error('东昌中学模型缺失')
  group.userData.osmId=schoolSite.id
  group.updateMatrixWorld(true)
  const selection=group.selection||group
  if(selection!==group)selection.updateMatrixWorld(true)
  return {group,selection,replaced:new Set([schoolSite.id,schoolSite.annex])}
}
