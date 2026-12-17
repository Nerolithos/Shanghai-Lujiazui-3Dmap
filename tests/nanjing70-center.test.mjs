import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Triangle,Box3} from 'three'
import {kit,geometry} from '../src/city25/fabric.js'
import {streetInkAtlas} from '../src/nanjing70-layer.js'
import {createWaterfront,assembleMap} from '../src/waterfront.js'
import {centerEntries} from '../src/nanjing70/center.js'

const source=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)))
const map=assembleMap(source,createWaterfront())
const samples=new Map(map.buildings.map(b=>[b.id,b]))
const walk=map.roads.find(r=>r.id==='w27041875')

test('Century Square and east returns: authored cuts, finite front and relief, no duplicate POIs',()=>{
 const count=centerEntries.length
 assert.equal(count,18)
 assert.equal(new Set(centerEntries.map(e=>e.build)).size,count)
 assert.equal(new Set(centerEntries.map(e=>e.id)).size,count)
 const sign=streetInkAtlas()
 const labels=new Set()
 let base=0,detail=0
 const stats=[]
 for(const e of centerEntries){
   const r=samples.get(e.id)
   assert.ok(r&&!r.partOf,e.id+' missing independent OSM way')
   assert.ok(r.xy[0]>=-2565&&r.xy[0]<-2245)
   assert.ok(e.refs.length>=2&&e.refs.every(ref=>ref.startsWith('https://')))
   const a=kit(r,label=>{labels.add(label);return sign.index(label)})
   e.build(a,r,samples)
   const box=new Box3(),tri=new Triangle()
   const [m,n,t]=a.bins.map(b=>b.ix.length/3)
   assert.equal(t,0,'no new transparent passes')
   base+=m;detail+=n
   let clearance=1e8
   for(const bin of a.bins.slice(0,2)){
     const g=geometry(bin)
     box.union(g.boundingBox)
     const {position,uv}=g.attributes
     assert.ok(position.count>0&&g.index.count%3===0)
     assert.ok(position.array.every(Number.isFinite)&&uv.array.every(Number.isFinite))
     for(let j=0;j<g.index.count;j+=3){
       tri.a.fromBufferAttribute(position,g.index.getX(j))
       tri.b.fromBufferAttribute(position,g.index.getX(j+1))
       tri.c.fromBufferAttribute(position,g.index.getX(j+2))
       assert.ok(tri.getArea()>1e-9,e.id+' degenerate triangle '+j)
     }
     for(let j=0;j<position.count;j++){
       if(position.getY(j)>2.15)continue
       const x=position.getX(j),y=-position.getZ(j)
       for(let k=1;k<walk.points.length;k++){
         const [u,v]=walk.points[k-1],[s,t]=walk.points[k],dx=s-u,dy=t-v
         const l=dx*dx+dy*dy
         if(!l)continue
         const h=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/l))
         clearance=Math.min(clearance,Math.hypot(x-u-h*dx,y-v-h*dy))
       }
     }
   }
   stats.push([e.id,m,n,+box.max.y.toFixed(2),+clearance.toFixed(1)])
   if(process.env.CENTER_REPORT)console.log(stats.at(-1).join(' '))
   assert.ok(box.min.y>.10&&box.min.y<.20,e.id+' plinth')
   assert.ok(Math.abs(e.height-box.max.y)<.39,e.id+' crown '+box.max.y)
   assert.ok(clearance>4,e.id+' pedestrian clearance')
   assert.ok(m>350&&n>300,e.id+' insufficient architectural relief')
 }
 if(process.env.CENTER_REPORT)console.log({base,detail,signs:labels.size})
 assert.ok(labels.size<=60)
 assert.ok(base<76500&&detail<115000)
})
