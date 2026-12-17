// Geometric regression checks use the map's actual projected OSMap parcels.
import test from 'node:test'
import assert from 'node:assert/strict'
import provenance from '../assets/provenance.json' with {type:'json'}
import {assembleMap,createWaterfront} from '../src/waterfront.js'
import {kit,geometry} from '../src/city25/fabric.js'
import {westEntries} from '../src/nanjing70/west.js'
import {registerStreetEntries,applyStreetEntries,streetInkAtlas} from '../src/nanjing70-layer.js'

const registry=registerStreetEntries(westEntries)
const raw=assembleMap(provenance,createWaterfront())
const source=new Map(applyStreetEntries(raw.buildings,registry).map(r=>[r.id,r]))
const ink=streetInkAtlas()
function inspect(a,id){
  const g=geometry(a)
  const p=g.getAttribute('position').array, ix=g.index.array
  let min=Infinity
  const us=[],vs=[]
  for(let i=0;i<ix.length;i+=3){
    const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
    for(let k=0;k<3;k++){us[k]=p[b+k]-p[a+k];vs[k]=p[c+k]-p[a+k]}
    min=Math.min(min,Math.hypot(us[1]*vs[2]-us[2]*vs[1],us[2]*vs[0]-us[0]*vs[2],us[0]*vs[1]-us[1]*vs[0]))
  }
  assert.ok(Number.isFinite(min)&&min>1e-6,'invalid/degenerate triangle after float32 projection '+id+' '+min)
  const {min:low,max:high}=g.boundingBox
  const summary={low:low.y,high:high.y,count:ix.length/3}
  g.dispose()
  return summary
}
test('west: 18 searchable subjects, one attached block, no stale Baolong alias',()=>{
  assert.equal(westEntries.length,18)
  assert.equal(registry.ids.size,19)
  assert.equal(source.get('r17096526:1').partOf,'r17096526')
  assert.ok(!source.get('w51317518').aliases.includes('宝龙大厦'))
  assert.match(source.get('w51317518').name,/宝大祥/)
  assert.equal(new Set(westEntries.map(b=>b.build)).size,18)
})
test('west: facade, relief, distant profiles and bounded inscription budget',()=>{
  let base=0,fine=0,far=0
  for(const e of westEntries){
    const r=source.get(e.id)
    assert.ok(r.xy[0]<-2565,e.id)
    assert.ok(e.refs.length>=2&&e.refs.every(s=>s.startsWith('https://')),e.id)
    const a=kit(r,ink.index)
    e.build(a,r,source)
    assert.equal(a.bins[2].ix.length,0)
    const shell=inspect(a.bins[0],e.id),trim=inspect(a.bins[1],e.id)
    base+=shell.count;fine+=trim.count
    assert.ok(shell.count>500&&trim.count>450&&shell.count+trim.count<=36000,e.id)
    assert.ok(shell.low>=-.26&&shell.high>=e.height-.6,e.id)
    if(e.id==='w1156310623')assert.ok(shell.low>35&&shell.low<source.get('w490270436').height_m,'Office must emerge from C, not street level')
    else assert.ok(shell.low<.2,e.id)
    if(e.proxy){
      const cheap=kit(r,()=>assert.fail('an overview must not need the sign atlas'))
      e.proxy(cheap,r)
      const profile=inspect(cheap.bins[0],e.id+' far')
      assert.ok(profile.count<550&&Math.abs(profile.high-shell.high)<4,e.id+' far height '+profile.high+' vs '+shell.high)
      far+=profile.count
    }
  }
  assert.ok(base<85000&&fine<150000&&far<3600)
  assert.ok(ink.size<=120)
  console.log('Western façades:',{base,fine,customFar:far,glyphs:ink.size})
})
test('west: twin masts, crossed retail signs, civic bell tower and correct hotel prow',()=>{
  const hero=westEntries.find(e=>e.id==='w51317372'), labels=new Set()
  for(const id of [hero.id,'w1196827503','w1196827504','w414733199','w495108905','w1197586458']){
    const e=westEntries.find(b=>b.id===id),r=source.get(id)
    const a=kit(r,s=>{labels.add(s);return ink.index(s)})
    e.build(a,r,source)
    const {k,p}=a.bins[0]
    const points=(fn)=>k.flatMap((kind,i)=>fn(kind,p[i*3],p[i*3+1],p[i*3+2])?[[p[i*3],p[i*3+1],p[i*3+2]]]:[])
    if(id===hero.id){
      const tips=points((_,x,y)=>y>332.9).map(v=>v[0])
      assert.ok(Math.max(...tips)-Math.min(...tips)>16,'two separate spires')
    }else if(id==='w495108905'){
      assert.ok(points((kind,x,y,z)=>kind===7&&z>232&&y<5&&x>-2703).length,'Hankou/Yunnan entry')
    }else if(id==='w1197586458'){
      assert.ok(points((kind,x,y,z)=>kind===3&&x<r.xy[0]&&z>-r.xy[1]&&y>46).length,'south-west cross')
    }else{
      const letter=points((k,x,y)=>k===7&&y>6)
      assert.ok(letter.length>16,id+' authentic double-sided vertical sign')
    }
  }
  for(const text of ['世茂广场','泰康食品公司','华美大药房','茂昌眼镜','扬子饭店'])assert.ok(labels.has(text),text)
})
