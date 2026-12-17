import variants from './search-names.js'

// Use published _milestones_, not an undifferentiated "year built" field.
// An unknown date never receives a guessed decade.
export const landmarkInfo = {
  w165792123: {
    year: 2015, yearKind: '建成',
    source: 'https://www.shanghaitower.com/aboutus_1.html',
    aliases: ['上海中心', '上海之巅', '上海之巔', '上中', '上海中心大廈', 'shzx', 'shanghaicenter', 'top of shanghai'],
  },
  w376075961: {
    year: 1999, yearKind: '竣工',
    source: 'https://www.som.com/projects/jin-mao-tower/',
    aliases: ['金茂', '上海金茂大厦', '金茂大廈', '金茂塔','Jinmao', '注射器'],
  },
  w10691100: {
    year: 2008, yearKind: '竣工',
    source: 'https://www.mori.co.jp/en/projects/swfc/',
    aliases: ['开瓶器', '開瓶器', '环球金融中心', '環球金融中心', '環球金融中心大廈', '环球', 'SWFC', 'WFC', 'hqjrzx', 'huanqiu'],
  },
  w40778038: {
    year: 1994, yearKind: '开放',
    source: 'https://www.opg.cn/en/newsCenter/newsInfo/1593546860311220224.html',
    aliases: ['东方明珠', '上海东方明珠', '上海东方明珠电视塔', '东方明珠广播电视塔', '东方明珠塔', '明珠塔', '明珠', '东方明珠电视台', '东方明珠广播塔', 'Oriental Pearl', 'Pearl TV tower', 'dfmz', 'dfmzt'],
  },
  w965047400: {
    year: 1998, yearKind: '竣工',
    source: 'https://www.mori.co.jp/en/projects/swfc/',
    aliases: ['Hang Seng Bank Tower', 'Shanghai Mori International Tower', '上海森茂国际大厦'],
  },
}
const extra = {
  w526005642: ['ifc', '国金商场', '国金', '国金中心', 'IFC Mall', '上海国金中心', '上海国际金融中心'],
  w423304682: ['上海国金中心二期', 'Shanghai IFC II', 'ifc 2', 'ifc二期','国金中心北塔'],
  w164968674: ['陆家嘴汇丰银行大楼','上海国金中心一期','国金中心南塔','Shanghai IFC I'],
  w1274074066: ['上交所','SSE','浦东证券大厦','上海证券大厦','上交所旧址'],
  w965047400: ['恒生银行', '恒生'],
  w135840678: ['China Insurance Building'],
  w525709287: ['浦发银行大厦','陆家嘴浦发大厦','SPDB Tower','Shanghai Pudong Development Bank Tower'],
  w164972435: ['上海信息大厦','上海电信大楼','Shanghai Information Tower'],
  w164957811: ['陆家嘴中银大厦','中国银行浦东大厦','Bank of China Tower Shanghai'],
  w164971470: ['交银大厦','交行大厦','交通银行金融大厦','Bank of Communications Financial Tower'],
  w40778072: ['国际会议中心', 'SICC'],
  w520990201: ['平安金融大厦','上海平安大厦','陆家嘴平安大厦','Shanghai Ping An Finance Tower'],
  w40779113: ['正大', 'Super Brand Mall'],
  w10639412: ['东昌路渡口','东昌路轮渡','东昌路码头'],
  w803292747: ['Museum of Art Pudong','MAP美术馆'],
}
const roadNames = {
  'South Pudong Road': '浦东南路', 'Pudong Avenue': '浦东大道',
  'Fuyou Road': '福佑路', 'Wutong Road': '梧桐路',
}
const regular = new Set(['osm_height','osm_part_height','literature','documented'])
export function heightText(b) {
  const value = Number(b.height_m)
  if (!Number.isFinite(value) || value <= 0) return ''
  return (regular.has(b.height_source) ? '' : '约 ') + Math.round(value * 10) / 10 + ' m'
}
export function normalize(s) {
  return String(s ?? '').normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '').replace(/[^\p{Letter}\p{Number}]/gu, '')
}

// True for exactly one insertion/deletion/substitution or an adjacent swap.
// Compare against aliases and token prefixes, never fuzzy-match short codes.
function near(a,b) {
  if (Math.abs(a.length-b.length)>1) return false
  let i=0
  while (i<a.length && i<b.length && a[i]===b[i]) ++i
  if (i===Math.min(a.length,b.length)) return a.length!==b.length
  if (a.length===b.length)
    return a.slice(i+1)===b.slice(i+1) ||
      (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2))
  return a.length>b.length ? a.slice(i+1)===b.slice(i) : a.slice(i)===b.slice(i+1)
}
function score(q,key) {
  if (q===key) return 120
  if (key.startsWith(q)) return 100 - Math.min(key.length-q.length,18)*0.25
  if (key.includes(q)) return 89 - Math.min(key.length-q.length,18)*0.25
  if (q.length<3 || key.length<3) return -1
  if (near(q,key)) return 79
  if (q.length>=4 && key.length>q.length && near(q,key.slice(0,q.length))) return 73
  let prev=-1, gaps=0
  for (const c of q) {
    const pos=key.indexOf(c,prev+1)
    if (pos<0) return -1
    if (prev!==-1) gaps+=pos-prev-1
    prev=pos
  }
  return gaps<=q.length+2 ? 68-gaps : -1
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function midpoint(roads) {
  // Use the real lane closest to the group's centre, even on a ring road.
  const lengths=roads.map(r=>Math.max(1,r.length_m||1))
  const sums=[0,0,0]
  for (let i=0;i<roads.length;i++){
    const pts=roads[i].points
    for (const p of pts) {
      const wt=lengths[i]/pts.length
      sums[0]+=p[0]*wt;sums[1]+=p[1]*wt;sums[2]+=wt
    }
  }
  const ctr=[sums[0]/sums[2],sums[1]/sums[2]]
  let best=roads[0].points[0], nearest=Infinity
  for (const r of roads) for (let i=1;i<r.points.length;i++) {
    const a=r.points[i-1], b=r.points[i], dx=b[0]-a[0], dy=b[1]-a[1]
    const t=Math.max(0,Math.min(1,((ctr[0]-a[0])*dx+(ctr[1]-a[1])*dy)/(dx*dx+dy*dy||1)))
    const p=[a[0]+dx*t,a[1]+dy*t], d=dist(ctr,p)
    if (d<nearest) {best=p; nearest=d}
  }
  return best
}
export function createIndex(map) {
  const roadsByName=new Map()
  for (const r of map.roads) {
    if (!r.name?.trim() || r.points.length<2) continue
    const name=r.search_group || roadNames[r.name] || r.name
    if (!roadsByName.has(name)) roadsByName.set(name,[])
    roadsByName.get(name).push(r)
  }
  const roads=Array.from(roadsByName,([name,parts])=>{
    const longest=parts.reduce((a,b)=>a.length_m>b.length_m?a:b)
    return {...longest,name,kind:'road',roads:parts,xy:midpoint(parts),
      aliases:[...new Set([...parts.flatMap(r=>[r.name,...(r.aliases||[])]),...(variants[name]||[])])]}
  })
  const buildings=map.buildings.filter(b=>!b.partOf && b.name?.trim()).map(b=>{
    const info=landmarkInfo[b.id]
    return {...b,...info,kind:'building',building:b,
      aliases:[...(b.aliases||[]),...(variants[b.id]||[]),...(info?.aliases||[]),...(extra[b.id]||[])]}
  })
  const places=(map.places??[]).filter(p=>p.name&&p.outline.length>=4).map(p=>({
    ...p,kind:'place',aliases:p.aliases??[],roads:[{points:p.outline}]
  }))
  const entries=[...buildings,...roads,...places]
  const byId=new Map(entries.map(e=>[e.id,e]))
  for (const r of roads) for (const s of r.roads) byId.set(s.id,r)
  const keys=entries.map(e=>[...new Set([e.name,...e.aliases].map(normalize).filter(Boolean))])
  function search(str,limit=8) {
    const q=normalize(str)
    if (!q || limit<=0) return []
    const hits=[]
    entries.forEach((e,i)=>{
      let best=-1
      for(let j=0;j<keys[i].length;j++) best=Math.max(best,score(q,keys[i][j])-(j?1:0))
      if (best>0) {
        const priority=e.landmark && best<115 ? 3 : 0
        const street=e.kind==='road' && /(?:路|街|道|lu|road|street|avenue)$/.test(q)
        hits.push({entry:e, score:best + priority + Number(street)})
      }
    })
    hits.sort((a,b)=>b.score-a.score || Number(!!b.entry.landmark)-Number(!!a.entry.landmark) ||
      (b.entry.height_m||0)-(a.entry.height_m||0) || a.entry.name.localeCompare(b.entry.name,'zh-Hans'))
    return hits.slice(0,limit).map(x=>x.entry)
  }
  return {buildings,roads,places,byId,search}
}
