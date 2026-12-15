import test from 'node:test'
import assert from 'node:assert/strict'
import west from '../bund/data/bund-osm.json' with {type:'json'}
import {westGrade} from '../bund/west-bridge-grades.js'
import {createWaterfront, twoBanks, westXY} from '../src/waterfront.js'
import {contains} from '../src/geography.js'

const paths=west.roads.filter(r=>twoBanks.roadIds.includes(r.id)).map(r=>({...r,...westGrade(r)})).filter(r=>r.heights)
const same=(p,q)=>p.every((v,i)=>Math.abs(v-q[i])<1e-6)
test('all west bridge ends meet grade, another elevated way, a pavilion or the cut line',()=>{
  const stats={street:0,join:0,pavilion:0,boundary:0}
  const pavilion=west.buildings.find(b=>b.name==='湖心亭')
  for(const r of paths)for(const i of [0,-1]){
    const end=r.line.at(i),h=r.heights.at(i)
    if(Math.abs(end[0]+945)<.001){stats.boundary++;continue}
    if(pavilion.rings[0].some(p=>same(end,p))){stats.pavilion++;continue}
    if(h<.13){
      const [x,y]=westXY(end)
      assert.ok(![...twoBanks.rivers,...twoBanks.westWater].some(w=>contains(w.outline,x,y)&&!w.holes.some(hole=>contains(hole,x,y))),r.id)
      stats.street++;continue
    }
    assert.ok(paths.some(q=>q!==r&&q.line.some((p,j)=>same(p,end)&&Math.abs(q.heights[j]-h)<1e-6)),r.id)
    stats.join++
  }
  assert.deepEqual(stats,{street:36,join:11,pavilion:1,boundary:2})
})
test('every station belongs to the rendered deck and traffic height profile',()=>{
  const {group,roads}=createWaterfront()
  const vertices=[]
  group.traverse(o=>{
    if(!o.isMesh||!o.name.endsWith(' road surfaces'))return
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i+=3)for(let j=0;j<3;j++){
      const a=i+j,b=i+(j+1)%3
      if(p.getY(a)===p.getY(b))vertices.push([(p.getX(a)+p.getX(b))/2,p.getY(a),(p.getZ(a)+p.getZ(b))/2])
    }
  })
  for(const r of paths){
    const road=roads.find(q=>q.id===r.id)
    for(const [i,[x,z]] of r.line.entries()){
      const j=r.tags.oneway==='-1'?r.line.length-1-i:i
      assert.ok(same(road.points[j],westXY([x,z])))
      assert.equal(road.profile_m[j],r.heights[i])
      assert.ok(vertices.some(v=>Math.abs(v[0]-x)<.0001&&Math.abs(v[2]-z)<.0001&&Math.abs(v[1]-r.heights[i])<.0001),r.id+' @ '+i)
    }
  }
})
