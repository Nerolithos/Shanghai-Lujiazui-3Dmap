// OSM rail ways and stop positions; © OpenStreetMap contributors (ODbL 1.0).
// One independently walkable platform per (station, eligible line). Keep the
// original five IDs stable for saved links and positional regression tests.
// The southwest/southeast directions are explicitly ordered, not ID-sorted.
export const lines={
  2:{color:'#97d700',stops:[5,6,2,3],display:['南京西路','人民广场','南京东路','陆家嘴','浦东南路','世纪大道']},
  8:{color:'#008cc1',stops:[7,8],display:['曲阜路','人民广场','大世界','老西门']},
  10:{color:'#c5a4cc',stops:[9,10,11],display:['四川北路','天潼路','南京东路','豫园','老西门']},
  14:{color:'#827a04',stops:[12,1,0,4],display:['一大会址·黄陂南路','大世界','豫园','陆家嘴','浦东南路','浦东大道']}
}
export const stations=[
  {name:'陆家嘴',en:'Lujiazui',line:14,exit:'7',platform:'B3',theme:'oak',road:'银城中路',entrance:'n13463724558',lon:121.4988593,lat:31.2383774,az:108.30,mouth:1.64,approach:11.7},
  {name:'豫园',en:'Yuyuan Garden',line:14,exit:'7',platform:'B4',theme:'waves',road:'人民路',entrance:'w1467954222',lon:121.4857897,lat:31.2318101,az:74.10,mouth:-.35,approach:11.6},
  {name:'陆家嘴',en:'Lujiazui',line:2,exit:'2',platform:'B2',theme:'jade',road:'世纪大道',entrance:'n1779952830',lon:121.4976354,lat:31.2405112,az:294,mouth:0,approach:8.3},
  {name:'浦东南路',en:'South Pudong Road',line:2,exit:'4',platform:'B2',theme:'porcelain',road:'浦东南路',entrance:'n3080494433',lon:121.5103479,lat:31.2360428,az:273,mouth:0,approach:8.3},
  {name:'浦东南路',en:'South Pudong Road',line:14,exit:'2',platform:'B3',theme:'silver',road:'浦东大道',entrance:'photo:Exit_2',lon:121.509147,lat:31.240615,az:338,mouth:0,approach:8.3},
  {name:'人民广场',en:"People’s Square",line:2,exit:'7',hall:'B2',platform:'B3',theme:'people2',road:'南京西路',entrance:'n477665906',lon:121.4692783,lat:31.2360742,az:48.5,mouth:0,approach:8.7},
  // The mapped point is in the commercial building. Model the door on
  // its nearest eastern portal bay (the original point is 7.4 m inside).
  {name:'南京东路',en:'East Nanjing Road',line:2,exit:'2',hall:'B1',platform:'B2',theme:'east2',road:'南京东路',entrance:'n638736464',raw:[121.4800628,31.2396735],lon:121.48013090383571,lat:31.239705801009173,az:91.5025,mouth:0,approach:8.7},
  {name:'人民广场',en:"People’s Square",line:8,exit:'3',hall:'B1',platform:'B2',theme:'people8',road:'西藏中路',entrance:'n477666889',lon:121.4711908,lat:31.2338542,az:308.8,mouth:0,approach:8.7},
  {name:'大世界',en:'Dashijie',line:8,exit:'3',hall:'B1',platform:'B3',theme:'world8',road:'金陵中路',entrance:'n3114664748',lon:121.4746839,lat:31.2284772,az:65,mouth:0,approach:8.7},
  {name:'天潼路',en:'Tiantong Road',line:10,exit:'2',hall:'B1',platform:'B2',theme:'tiantong10',road:'河南北路',entrance:'n3114859835',lon:121.4780087,lat:31.2460462,az:338,mouth:0,approach:8.7},
  {name:'南京东路',en:'East Nanjing Road',line:10,exit:'6',hall:'B1',platform:'B3',theme:'east10',road:'河南中路',entrance:'n3047865033',lon:121.4801515,lat:31.2410342,az:42,mouth:0,approach:8.7},
  {name:'豫园',en:'Yuyuan Garden',line:10,exit:'1',hall:'B1',platform:'B3',theme:'garden10',road:'河南南路',entrance:'n773662890',lon:121.4830677,lat:31.2305487,az:342,mouth:0,approach:8.7},
  // No exit 6 node in this snapshot. Estimate from the geotag and
  // camera heading in the 2025 public photograph (see docs/metro.md).
  {name:'大世界',en:'Dashijie',line:14,exit:'6',hall:'B1',platform:'B2',theme:'world14',road:'金陵东路',entrance:'photo:Dashijie_6',lon:121.47557105,lat:31.22838421,az:180,mouth:0,approach:8.7}
].map((a,i,all)=>{
  const r=a.az*Math.PI/180
  return {hall:a.line===14?'B2':'B1',...a,i,color:lines[a.line].color,lines:all.filter(b=>b.name===a.name).map(b=>b.line).sort((b,c)=>b-c),
    nx:Math.sin(r),ny:Math.cos(r),x:(a.lon-121.5005)*95266.74548293,y:(a.lat-31.2375)*110873.55522232}
})

// Values rounded to 0.1 m after projection. Adjacent legs share their own
// direction-specific stop node, not the entrance or an averaged location.
export const branches=[
  [0,4,'w584100104',[[-238.1,-67.9],[-126.1,32.5],[-77.9,66],[-22.4,99.6],[36.9,126.7],[63.7,136],[91.6,142.8],[111,145.6],[148.6,148.2],[185.7,149.3],[229.3,148.2],[269.1,147.6],[301.1,149.2],[332.5,153.3],[365.4,160.2],[390,168.4],[412.5,178.2],[437.8,188.9],[458.8,201.3],[491.2,220.7],[534.3,250.8],[578.7,280.4],[602.3,292.5],[629.2,304.3],[744.4,343.5]]],
  [4,0,'w761728395',[[739,358.9],[623.1,319.8],[596.5,307.1],[570,292.5],[533.8,267.9],[486.2,234],[453.4,212.8],[431.8,200.1],[407.1,188.9],[385.6,180.5],[361.3,172.8],[330.1,165.3],[299.7,161.4],[268.6,159.9],[229.6,160.4],[187.2,161.8],[147.8,161.2],[109.7,157.5],[89.3,154.6],[60.3,147.5],[32.4,137.8],[-28,110.2],[-84.5,76],[-133.4,42],[-249.9,-60]]],
  [2,3,'w376634457',[[-226.9,292.2],[-119.4,244.8],[-20,200.5],[349.1,24],[463.8,-22.5],[757.2,-140.6],[1005,-239.7]]],
  [3,2,'w376634458',[[1011.3,-226.4],[760.4,-125.3],[539.4,-37.2],[351.1,41],[-17.7,205.5],[-117.1,249.8],[-224.8,297.3]]]
]
export const destinationsFrom=i=>lines[stations[i].line].stops.filter(j=>j!==i)
export function nextStop(i,d){
  const order=lines[stations[i].line].stops,p=order.indexOf(i),q=order.indexOf(d)
  if(q<0||p===q)return null
  return order[p+Math.sign(q-p)]
}
