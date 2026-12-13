import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createIndex, heightText, normalize} from '../src/search-index.js'

const raw=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)))
const index=createIndex(raw)

test('Building index preserves identity, distinguishes unknown dates and flags estimated heights',()=>{
  assert.equal(index.buildings.length,raw.buildings.filter(b=>b.name?.trim()).length)
  for(const b of index.buildings) {
    assert.ok(raw.buildings.includes(b.building))
    assert.ok(index.search(b.name,200).includes(b))
    assert.ok(!b.year || (b.source.startsWith('https://') && b.yearKind))
  }
  const tower=index.search('上海中心')[0]
  assert.equal(tower.year,2015)
  assert.equal(heightText(tower),'632 m')
  assert.equal(index.search('东方明珠')[0].yearKind,'开放')
  assert.equal(index.search('IFC')[0].year,undefined)
  assert.equal(heightText({height_m:70.53,height_source:'typology'}),'约 70.5 m')
  assert.equal(heightText({}),'')
})
test('Results rank exact matches above fuzzy matches, support pinyin, initialisms and one typo',()=>{
  for(const [query,expected] of [
    ['上海中芯','上海中心大厦'],['上 海 中 心','上海中心大厦'],['Shanghai-Towre','上海中心大厦'],
    ['ＳＷＦＣ','上海环球金融中心'],['开瓶器','上海环球金融中心'],['sWfcc','上海环球金融中心'],
    ['東方明珠','东方明珠电视塔'],['东方名珠','东方明珠电视塔'],['金茂大夏','金茂大厦'],
    ['Shanghai World Financial Center','上海环球金融中心'],['金茂','金茂大厦'],
    ['Lùjiāzuǐ Huánlù','陆家嘴环路'],['sjdd','世纪大道'],['世纪大到','世纪大道'],
    ['浦东南路','浦东南路'],['恒生银行','恒生银行大厦'],['hengshengyinhang','恒生银行大厦'],
    ['滨江大道','滨江大道'],['中山東二路','中山东二路'],
  ]) assert.equal(index.search(query)[0]?.name,expected,query)
  assert.equal(normalize('ＩＦＣ·Mall'),'ifcmall')
  for (const q of ['　', '。', '---','qqqxy123456']) assert.deepEqual(index.search(q),[])
  assert.equal(index.search('上海',3).length,3)
  assert.equal(index.search('东昌路')[0].kind,'road')
  assert.equal(index.search('东昌路渡口')[0].kind,'building')
})
test('Grouped roads preserve all named segments and every focus point lies on a lane',()=>{
  const named=raw.roads.filter(s=>s.name?.trim() && s.points.length>=2)
  assert.equal(index.roads.flatMap(r=>r.roads).length,named.length)
  assert.equal(index.roads.length,new Set(index.roads.map(r=>r.name)).size)
  assert.ok(index.search('世纪大道')[0].roads.length>1)
  const d=([x,y],[a,b])=>Math.hypot(x-a,y-b)
  for(const r of index.roads) {
    for (const s of r.roads) assert.equal(index.byId.get(s.id),r)
    assert.ok(r.roads.some(s=>s.points.some((a,i,p)=>i>0 &&
      Math.abs(d(a,r.xy)+d(p[i-1],r.xy)-d(a,p[i-1]))<1e-6)),r.name)
    assert.equal(index.search(r.name)[0].kind,'road',r.name)
  }
})
