import test from 'node:test'
import assert from 'node:assert/strict'
import west from '../bund/data/bund-osm.json' with {type:'json'}
import {westGrade,westGrades} from '../bund/west-bridge-grades.js'
import {createWaterfront, twoBanks, westXY} from '../src/waterfront.js'
import {contains} from '../src/geography.js'

const roads=west.roads.filter(r=>twoBanks.roadIds.includes(r.id))
const profile=westGrades(roads,west.boundary,west.water.filter(w=>w.tags.water==='river'))
const paths=roads.map(r=>({...r,...profile.get(r.id)})).filter(r=>r.heights)
const same=(p,q)=>p.every((v,i)=>Math.abs(v-q[i])<1e-6)
const crosses=(p,q)=>Math.abs(p-q)<=.000192 // less than one Float32 ULP at the expanded west edge
test('all west bridge ends meet grade, another elevated way, a pavilion or the cut line',()=>{
  const stats={street:0,join:0,pavilion:0,boundary:0}
  const pavilion=west.buildings.find(b=>b.name==='湖心亭')
  const crossings=[...twoBanks.rivers,...twoBanks.westWater]
  for(const r of paths)for(const i of [0,-1]){
    const end=r.line.at(i),h=r.heights.at(i)
    const [x,y]=westXY(end)
    if(twoBanks.bounds.some((v,j)=>Math.abs(v-(j%2?y:x))<.006)){stats.boundary++;continue}
    if(pavilion.rings[0].some(p=>same(end,p))){stats.pavilion++;continue}
    if(h<.13){
      assert.ok(!crossings.some(w=>contains(w.outline,x,y)&&!w.holes.some(hole=>contains(hole,x,y))),r.id)
      stats.street++;continue
    }
    assert.ok(paths.some(q=>q!==r&&q.line.some((p,j)=>same(p,end)&&Math.abs(q.heights[j]-h)<1e-6)),r.id)
    stats.join++
  }
  assert.deepEqual(stats,{street:66,join:38,pavilion:1,boundary:7})
})
test('south elevated splits, lower through ramps and river spans land at shared heights',()=>{
  const get=id=>profile.get(id)
  for(const id of ['w178702239','w178702243','w11635146','w178702261','w39839107','w47053612','w1290456019'])
    assert.ok(get(id).heights.every(y=>y===4.45),id)
  const lower=['w1125801626','w178583160','w513082623'].map(get)
  assert.equal(lower[0].heights[0],.122)
  assert.equal(lower.at(-1).heights.at(-1),4.45)
  for(let i=0;i<lower.length-1;i++){
    assert.ok(same(lower[i].line.at(-1),lower[i+1].line[0]))
    assert.equal(lower[i].heights.at(-1),lower[i+1].heights[0])
    assert.ok(lower[i].heights.at(-1)>lower[i].heights[0])
  }
  for(const [left,right] of [['w73897135','w73897035'],['w73897718','w73897717'],['w73897730','w73897732']]){
    const [l,r]=[get(left),get(right)]
    assert.ok(same(l.line.at(-1),r.line[0]))
    assert.equal(l.heights.at(-1),2.8)
    assert.equal(r.heights[0],2.8)
  }
  // Protected heritage work stays byte-identical to its old profile.
  for(const id of ['w27498117','w341360159','w62072384','w144965773','w177594560','w428186449','w9832672']){
    const ref=roads.find(r=>r.id===id)
    assert.equal(Boolean(get(id)),Boolean(westGrade(ref)),id)
    if(get(id))assert.deepEqual(get(id),westGrade(ref),id)
  }
})
test('every station belongs to the rendered deck and traffic height profile',()=>{
  const {group,roads}=createWaterfront()
  const vertices=new Map(),k=(x,z)=>Math.round(x*100)+','+Math.round(z*100)
  group.traverse(o=>{
    if(!o.isMesh||!o.name.endsWith(' road surfaces'))return
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i+=3)for(let j=0;j<3;j++){
      const a=i+j,b=i+(j+1)%3
      if(p.getY(a)!==p.getY(b))continue
      const x=(p.getX(a)+p.getX(b))/2,z=(p.getZ(a)+p.getZ(b))/2,y=p.getY(a)
      const key=k(x,z)
      if(!vertices.has(key))vertices.set(key,[])
      vertices.get(key).push([x,y,z])
    }
  })
  for(const r of paths){
    const road=roads.find(q=>q.id===r.id)
    for(const [i,[x,z]] of r.line.entries()){
      const j=r.tags.oneway==='-1'?r.line.length-1-i:i
      assert.ok(same(road.points[j],westXY([x,z])))
      assert.equal(road.profile_m[j],r.heights[i])
      const hits=[-.002,0,.002].flatMap(u=>[-.002,0,.002].flatMap(v=>vertices.get(k(x+u,z+v))||[]))
      assert.ok(hits.some(v=>crosses(v[0],x)&&crosses(v[2],z)&&Math.abs(v[1]-r.heights[i])<1e-5),r.id+' @ '+i)
    }
  }
})
