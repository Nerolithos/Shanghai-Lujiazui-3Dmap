import assert from 'node:assert/strict'
import test from 'node:test'
import {gzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Triangle,Vector3} from 'three'
import bank from '../bund/data/two-banks.json' with {type:'json'}
import {kit} from '../src/city25/fabric.js'
import {streetInkAtlas,registerStreetEntries} from '../src/nanjing70-layer.js'
import {contextEntries as list} from '../src/nanjing70/context.js'

const records=new Map(Object.entries(bank.buildings).map(([id,v])=>[id,{...v,id}]))
const registry=registerStreetEntries(list)
test('context: 16 distinct buildings in the extension, with two separately mapped parts',()=>{
  assert.equal(list.length,16)
  assert.equal(registry.ids.size,18)
  assert.equal(registry.owners.get('w160895228').id,'w160895229')
  assert.equal(registry.owners.get('w1197556192').id,'w369238007')
  assert.equal(new Set(list.map(e=>e.build)).size,16)
  for(const id of registry.ids){
    const r=records.get(id)
    assert.ok(r?.outline.every(p=>p[0]<-1897.67),id+' crosses the previous western edge')
  }
  for(const e of list){
    assert.ok(Math.abs(Math.hypot(...e.facadeNormal)-1)<.005,e.id+' needs an EN unit normal')
    assert.ok(e.refs.length>=2&&e.refs.every(s=>new URL(s).protocol==='https:'),e.id+' source trail')
  }
})

test('context: caps, arches and pierced crowns survive Float32 upload and stay under local budgets',()=>{
  const atlas=streetInkAtlas(),a=new Vector3(),b=a.clone(),c=a.clone(),tri=new Triangle(a,b,c)
  let total=0
  for(const e of list){
    const r=records.get(e.id),A=kit(r,atlas.index)
    e.build(A,r,records)
    let h=-Infinity,y=Infinity,tris=0
    assert.equal(A.bins[2].ix.length,0,e.id+' requires a separate transparent pass')
    for(const bin of A.bins.slice(0,2)){
      const p=Float32Array.from(bin.p)
      assert.ok(bin.ix.length>=300&&bin.ix.length%3===0)
      for(let i=1;i<p.length;i+=3){
        h=Math.max(h,p[i]);y=Math.min(y,p[i])
      }
      for(let i=0;i<bin.ix.length;i+=3){
        a.fromArray(p,bin.ix[i]*3)
        b.fromArray(p,bin.ix[i+1]*3)
        c.fromArray(p,bin.ix[i+2]*3)
        assert.ok(tri.getArea()>1e-7,e.id+' degenerate or non-finite GPU triangle at '+i/3)
      }
      tris+=bin.ix.length/3
    }
    assert.ok(Math.abs(h-e.height)<.02,e.id+' search height diverges from modeled silhouette')
    assert.ok(y>=.115&&y<=.15,e.id+' ground contact')
    assert.ok(tris<30000,e.id+' relief too dense')
    total+=tris
  }
  assert.ok(atlas.size<=60)
  assert.ok(total<275000)
  const bytes=gzipSync(readFileSync(new URL('../src/nanjing70/context.js',import.meta.url)),{level:9}).length
  assert.ok(bytes<32000,'static source budget, before tree-shaking')
})
