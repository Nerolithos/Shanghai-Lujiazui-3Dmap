import { makeRoofWorkshop } from './front-roof-workshop.js'
import { southRoofs } from './front-roofs-south.js'
import { bankRoofs } from './front-roofs-bank.js'
import { hotelRoofs } from './front-roofs-hotels.js'
import { northRoofs } from './front-roofs-north.js'

const plans=Object.freeze({...southRoofs,...bankRoofs,...hotelRoofs,...northRoofs})
export const refinedRoofAddresses=Object.freeze(Object.keys(plans))
export function addFrontRoof(context){
  const plan=plans[context.address]
  if(!plan)return null
  plan({...context,make:()=>makeRoofWorkshop(context)})
  const group=context.body.children.find(o=>o.userData.roofAddress===context.address)
  if(!group?.children.length)throw Error('缺少外滩屋顶网格 · '+context.address)
  let triangles=0,meshes=0
  group.traverse(node=>{
    if(!node.isMesh)return
    const g=node.geometry
    triangles+=(g.index?.count??g.attributes.position.count)/3
    meshes++
  })
  return {triangles,meshes}
}
