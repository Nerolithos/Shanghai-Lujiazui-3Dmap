import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync} from 'node:fs'
import east from '../assets/provenance.json' with {type:'json'}
import {createWaterfront,assembleMap,puxiEntries} from '../src/waterfront.js'
import {civicEntries} from '../bund/civic-places.js'
import {highriseHeights} from '../bund/highrise-detail.js'
import {city25Ids} from '../src/city25.js'
import {promenadeIds} from '../src/nanjing-promenade.js'
import {kit} from '../src/city25/fabric.js'
import {applyStreetEntries,registerStreetEntries,streetInkAtlas} from '../src/nanjing70-layer.js'

const groups=[]
for(const k of ['west','center','east','context']){
  const u=new URL('../src/nanjing70/'+k+'.js',import.meta.url)
  if(existsSync(u))groups.push([k,(await import(u))[k+'Entries']])
}
const all=groups.flatMap(p=>p[1])
test('completed architectural tranche consists of distinct mapped exterior assets, not duplicated known buildings',()=>{
  if(process.env.LJZ_EXPECT)assert.equal(all.length,Number(process.env.LJZ_EXPECT))
  if(!all.length)return
  const previous=new Set([...city25Ids,...promenadeIds,...Object.keys(highriseHeights),
    ...[...puxiEntries,...civicEntries].flatMap(e=>[e.id,...(e.parts??[])])])
  const registry=registerStreetEntries(all,previous)
  const map=assembleMap(east,createWaterfront()),r=applyStreetEntries(map.buildings,registry)
  const byId=new Map(r.map(b=>[b.id,b]))
  const atlas=streetInkAtlas()
  const forms=new Set(),groupsReport=[]
  let maxCounter=0,toStreet=0,extension=0
  const pedestrianIds=new Set(['w177993351','w226657316','w27041875'])
  const street=map.roads.filter(r=>pedestrianIds.has(r.id)).flatMap(r=>r.points.slice(1).map((p,i)=>[r.points[i],p]))
  function nearest(x,y){
    let d=Infinity
    for(const [[a,b],[c,e]] of street){
      const u=c-a,v=e-b,k=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)))
      d=Math.min(d,Math.hypot(x-(a+u*k),y-(b+v*k)))
    }
    return d
  }
  for(const [group,entries] of groups){
    let total=0,max=0,newZone=0,front=0
    for(const e of entries){
      const b=byId.get(e.id)
      assert.ok(b?.name,{cause:e.id})
      assert.ok(b.xy[0]<-1400,'only refine canonical west bank')
      if(b.xy[0]<-1897.67){newZone++;extension++}
      if(b.outline.some(([x,y])=>nearest(x,y)<40)){front++;toStreet++}
      const refs=e.refs??e.sources??(e.source?[e.source]:[])
      assert.ok(refs.length>0,'missing source trail '+e.id)
      const model=kit(b,atlas.index);e.build(model,b,byId)
      const [base,fine,glass]=model.bins
      assert.ok(base.ix.length>=240,'too little base geometry '+e.id)
      assert.ok(fine.ix.length>=24,'no significant architectural relief '+e.id)
      const meshes=[base,fine,glass]
      const triangles=meshes.reduce((s,x)=>s+x.ix.length/3,0)
      assert.ok(triangles<=110000,'over triangle limit '+e.id+' '+triangles)
      for(const x of meshes){
        assert.ok(x.ix.every(j=>j>=0&&j<x.p.length/3),'out-of-range face index '+e.id)
        assert.ok(x.p.every(Number.isFinite)&&x.uv.every(Number.isFinite),'invalid vertex or UV '+e.id)
        assert.ok(x.c.length===x.p.length&&x.k.length===x.p.length/3,'invalid vertex attributes '+e.id)
      }
      const rel=Float32Array.from(base.p,(v,i)=>i%3===0?v-b.xy[0]:i%3===2?v+b.xy[1]:v)
      const hash=createHash('sha256').update(Buffer.from(rel.buffer)).digest('hex')
      assert.ok(!forms.has(hash),'duplicate streetscape geometry '+e.id);forms.add(hash)
      total+=triangles;max=Math.max(max,triangles)
    }
    maxCounter=Math.max(maxCounter,max)
    groupsReport.push({group,count:entries.length,newZone,front,total,max})
  }
  if(process.env.LJZ_EXPECT==='70'){
    assert.equal(extension,70,'every standalone model must belong to the newly mapped district')
    assert.ok(toStreet>35,'a majority of modeled structures must front or directly adjoin Nanjing Road')
  }
  console.log('Authored street polycount',JSON.stringify(groupsReport),'max',maxCounter,'atlas',atlas.size,'corridor',toStreet,'extension',extension)
})
