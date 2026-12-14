// Shanghai People's Heroes Memorial, Huangpu Park. See memorial.md for
// dimensions, plan anchors, photographs and limits of the reconstruction.
import * as T from 'three'
import join from './data/two-banks.json' with {type:'json'}
import {heritageMaterial, metricUV} from './materials.js'

export const memorialIds=['w524424604','w524424600','w524424597']
const X=-1290.84535, Z=-750.79691 // way 47007059, centre of circular wall, Three world metres
const TAU=2*Math.PI
const gate=Math.atan2(6.45,-16.7), inner=20.82
const begin=gate+Math.PI-60/inner, end=gate+Math.PI+60/inner

// The low outer terrace is not a fourth building. Index it separately to
// allow walking through the southwest opening without an invisible barrier.
function terraceWall(){
  const edge=(r,a,b)=>Array.from({length:121},(_,i)=>{
    const t=a+(b-a)*i/120
    return [X+r*Math.cos(t),-Z-r*Math.sin(t)]
  })
  return {outline:[...edge(28,gate+.137,gate+TAU-.137),...edge(20.82,gate+TAU-.137,gate+.137)],
    holes:[],height_m:5.12}
}

function recordForSite(){
  const [primary,...wings]=memorialIds.map(id=>join.buildings[id])
  return {
    ...primary,siteWalls:[terraceWall()],facadeNormal:[.85,-.53],id:memorialIds[0],xy:[-1289.89,751.98],height_m:60,
    footprint_m2:primary.footprint_m2+wings.reduce((s,p)=>s+p.footprint_m2,0),
    other_outlines:wings.map(({outline,holes})=>({outline,holes})),
    height_source:'documented',zone:'bund',landmark:'memorial',year:1994,yearKind:'开放',
    name:'上海市人民英雄纪念塔',
    aliases:['人民英雄纪念塔','上海人民英雄纪念塔','黄浦公园','外滩纪念塔','Monument to the People’s Heroes','Huangpu Park','renmin yingxiong jinianta','rmyxjnt'],
    sources:['https://www.thepaper.cn/newsDetail_forward_12861470','https://shhongse.fudan.edu.cn/info/1019/1454.htm','https://www.openstreetmap.org/way/47007059']
  }
}

// A single indexed surface per batch. Keep hard stone arrises, rather than
// smoothing them across the joints. Glow is baked per face, not a point light.
function masonry(group,night,name){
  const coords=[],colors=[],index=[],wash=[]
  const tint=new T.Color()
  function face(pts,color,light=0){
    tint.set(color)
    const n=coords.length/3
    for(const pt of pts){
      coords.push(...pt)
      colors.push(tint.r,tint.g,tint.b)
      wash.push(light)
    }
    for(let i=2;i<pts.length;i++)index.push(n,n+i-1,n+i)
  }
  // Cross-section in (radius, height), ascending angle in the x,z plane.
  function arc(profile,a=0,b=TAU,n=Math.ceil((b-a)*19),seal=false){
    const project=theta=>profile.map(([r,y])=>[r*Math.cos(theta),y,r*Math.sin(theta)])
    let last=project(a)
    if(seal)face(last.slice().reverse(),profile[0][2])
    for(let i=1;i<=n;i++){
      const next=project(a+(b-a)*i/n)
      for(let j=0;j<last.length;j++){
        const k=(j+1)%last.length
        if(profile[j][2]!=null){
          const pts=[last[j],last[k],next[k],next[j]]
          if(profile[k][0]===0)pts.splice(2,1)
          if(profile[j][0]===0)pts.pop()
          face(pts,profile[j][2],profile[j][3])
        }
      }
      last=next
    }
    if(seal)face(last,profile[0][2])
  }
  function band(r,R,y,Y,c,l=0,a=0,b=TAU,n,seal=false){
    arc([[r,y,c,l],[R,y,c,l],[R,Y,c,l],[r,Y,c,l]],a,b,n,seal)
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const mat=heritageMaterial(0xffffff,'granite').clone()
    mat.name=name
    mat.vertexColors=true
    metricUV(geo,mat)
    if(night){
      geo.setAttribute('flood',new T.Float32BufferAttribute(wash,1))
      mat.customProgramCacheKey=()=> 'memorial-granite-v1'
      mat.onBeforeCompile=s=>{
        s.uniforms.uMemorialNight=night
        s.vertexShader='attribute float flood; varying float vFlood;\n'+
          s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFlood = flood;')
        s.fragmentShader='uniform float uMemorialNight; varying float vFlood;\n'+
          s.fragmentShader.replace('#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.,.61,.29) * vFlood * uMemorialNight;')
      }
    }
    const m=new T.Mesh(geo,mat)
    m.name=name
    m.castShadow=m.receiveShadow=true
    group.add(m)
  }
  return {face,arc,band,finish}
}

function shafts(batch){
  // Surveyed footprint vertices provide all three axes, not three guessed
  // rotations around the plaza centre (the two centres are not coincident).
  for(const id of memorialIds){
    const q=join.buildings[id].outline
    const mid=(i,j)=>[(q[i][0]+q[j][0])/2-X,-(q[i][1]+q[j][1])/2-Z]
    const [x,z]=mid(0,1),[u,v]=mid(3,4)
    const len=Math.hypot(u-x,v-z),cos=(u-x)/len,sin=(v-z)/len
    const p=(r,s,y)=>[x+r*cos-s*sin,y,z+r*sin+s*cos]
    // Slight inset at the inner edge; the splayed shoulders sweep into
    // the slim uprights. Two dark horizontal reveals articulate the foot.
    const sections=[
      [.52,len,0x928d83,.29],[.81,len,0x443e36,.12],
      [.88,len-.25,0x574e44,.12],[1.28,len-.25,0x978b79,.24],
      [1.36,len,0xe1ddd1,1.2],[2.64,len,0xc2bdaf,1.0],
      [3.78,len-.04,0x837f73,.66],[3.93,len-.31,0x645d51,.35],
      [4.43,len-.31,0x908b7c,.56],[4.57,len-.21,0xf1ede2,1.25],
      [5.9,len-.39,0xedeae0,1.18],[9.1,6.86,0xe8e5dc,1.09],
      [13.4,5.54,0xeae8df,.94],[17.6,4.43,0xe8e5dd,.81],
      [21.3,3.61,0xe9e7de,.75],[24.3,3.04,0xe9e7de,.73],
      [27.2,2.61,0xe9e7de,.71],[30.4,2.35,0xe9e7de,.69],
      [33.7,2.27,0xe9e7de,.66],[42.2,2.27,0xe9e7de,.61],
      [52.4,2.27,0xe9e7de,.57],[59.84,2.27,0xe0dbce,.55],
      [60,2.18,0xd1cdbc,.45]
    ]
    const loops=sections.map(([y,r])=>{
      const a=.826, b=a+r*.112, bevel=.086
      // A narrow folded return along each flank catches the sky at grazing angles.
      return [[0,-a+bevel],[bevel,-a],[r-bevel,-b],[r,-b+bevel],
        [r,b-bevel],[r-bevel,b],[bevel,a],[0,a-bevel]].map(([d,t])=>p(d,t,y))
    })
    for(let i=1;i<loops.length;i++){
      const prev=loops[i-1],next=loops[i], [,,color,light]=sections[i-1]
      for(let j=0;j<8;j++){
        const k=(j+1)%8
        const f=j===7?.52:j===3?.92:j%2?1:1.13
        batch.face([prev[j],next[j],next[k],prev[k]],new T.Color(color).multiplyScalar(f),light*f)
      }
    }
    batch.face(loops.at(-1).reverse(),0xd7d3c6,.24)
  }
  batch.finish()
}

// Shallow carved folds and alternating planes stand in for the seven relief
// scenes, never a purported reconstruction of the individual portraits.
function frieze({face:facet,band}){
  // Sculpted surfaces face the lower court, not the river.
  const face=(pts,color,light)=>facet(pts.reverse(),color,light)
  const point=(t,y,d)=>[(inner-d)*Math.cos(t),y,(inner-d)*Math.sin(t)]
  const us=(column,local)=>begin+(end-begin)*(column+local)/70
  for(let i=0;i<70;i++){
    const t=us(i,.5),w=1.12/inner
    const tone=[0xa89b88,0x988f80,0xaba192,0xb0a594,0x9d917e][i%5]
    const wave=Math.sin(i*1.9),amp=.48+.24*wave
    const peak=2.58+.61*Math.sin(i*.61)+.2*wave
    const a=point(t-w*.76,.63,.062),b=point(t+w*.76,.63,.062)
    const l=point(t-w*.72,peak-.55,.07),r=point(t+w*.72,peak-.39,.07)
    const m=point(t+.28*wave*w,peak,amp),n=point(t-.18*w,.86,.34)
    face([a,l,m,n],tone,.34)
    face([n,m,r,b],0xbaad98,.27)
    face([l,r,m],0xc5b79f,.4)
    face([a,n,b],0x897d6c,.32)
    // Break the skyline into folded banners and angular stone blocks.
    const h=3.44+.36*Math.cos(i*.82)
    const v0=point(us(i,.01),h,.055),v1=point(us(i,.99),h+.21*wave,.055)
    const v2=point(us(i,.4),peak-.33,.225)
    face([v0,v1,v2],tone,.34)
    if(i%10===0)band(inner-.05,inner+.025,.47,4.13,0x736858,.2,us(i,0),us(i,.038),1,true)
  }
}

function island(batch){
  const {band,arc,face}=batch
  const limestone=0xd3cabc, granite=0xafa79b
  // The continuous street-grade mesh cannot be excavated. Keep the lower
  // court at walking grade and raise the upper terrace around it instead.
  arc([[0,-4.33,null],[28,-4.33,0x8c857c],[28,.24,0xc7bfb1],[0,.24,null]])
  // Central roundel and seat-height plinth.
  arc([[0,.24,null],[11.75,.24,0x7e776d],[11.75,.38,0xd0c8b9],[11.35,.38,0x938b7e],
    [11.35,.52,0xe0dbd0],[10.97,.52,granite],[10.97,.59,0xbdb6a9],[0,.59,null]])
  for(const r of [10.48,12,14.6,18.7,20.2])band(r,r+.11,.241,.271,0x7d7569,.04)
  // Coursed radial paving, interrupted at the park access.
  for(let i=0;i<48;i++){
    const a=gate+i*TAU/48
    band(11.79,20.78,.245,.258,0x999184,.02,a,a+.0044,1)
  }
  const c=0x928674
  arc([[inner,.24,null],[28,.24,0x847d71,.09],[28,1.09,granite,.1],
    [27.88,1.22,0xb9b0a1,.18],[27.88,3.73,0x8e8371,.1],
    [28,3.83,granite,.32],[28,4.22,limestone,.15],[inner,4.22,c,.2]],begin,end,122)
  for(const t of [begin,end]){
    const pt=(r,h)=>[Math.cos(t)*r,h,Math.sin(t)*r]
    const pts=[pt(inner,.24),pt(28,.24),pt(28,4.22),pt(inner,4.22)]
    face(t===begin?pts.reverse():pts,limestone,.19)
  }
  band(inner-.12,inner+.45,.24,.42,0x827769,.12,begin,end)
  band(inner-.23,inner+.48,4.15,4.35,0xd3c7b3,.32,begin,end)
  band(27.52,28,4.21,5.02,0xbdb3a4,.23,begin,end)
  band(27.43,28,5.02,5.12,0xe4dac9,.23,begin,end)
  frieze(batch)
  // Inner railing, dark metal rails and repeating pale stone piers; two
  // flights climb from the park threshold on either side of the central path.
  for(const y of [4.65,5.26])band(21.01,21.1,y,y+.072,0x535551,.16,begin,end)
  for(let i=0;i<=70;i++){
    const a=begin+(end-begin)*i/70
    band(20.99,21.13,4.34,5.27,0x595750,.12,a-.003,a+.003,1,true)
    if(i%5===0){
      band(20.83,21.33,4.34,5.39,limestone,.38,a-.011,a+.011,1,true)
      band(20.78,21.39,5.39,5.47,0xeee2cb,.39,a-.014,a+.014,1,true)
      band(20.86,21.31,5.47,5.54,0xffdb9e,2.65,a-.01,a+.01,1,true)
    }
  }
  for(let i=0;i<22;i++){
    const hi=(i+1)/22,lo=i/22
    const r=27.98-6.1*hi,R=27.98-6.1*lo
    for(const [a,b] of [[end,gate+TAU-.137],[gate+.137,begin]]){
      band(r,R,.24,.24+hi*3.98,i%2?0xc8bfae:0xd1c7b7,.11,a,b,3,true)
    }
  }
  for(const [a,b] of [[end,gate+TAU-.137],[gate+.137,begin]]){
    band(20.83,21.88,.24,4.22,limestone,.14,a,b,4,true)
  }
  // The radial stair treads meet the inner lip; leave the centre open at
  // ground level for the axial park entrance.
  for(let i=0;i<56;i++){
    const t=begin+(end-begin)*(i+.5)/56
    band(27.84,27.99,1.25,3.73,0xa19889,.17,t-.006,t+.006,1,true)
  }
  // Low radial flower beds terminate before the central axis. Individual
  // facets of the trimmed shrubs and scarlet planting catch the skylight.
  for(const t of [gate-.42,gate+.42,gate+Math.PI]){
    const limit=t===gate+Math.PI?.38:.205
    band(15.7,17.26,.24,.59,0x908a7b,.1,t-limit,t+limit,14,true)
    band(15.61,17.35,.59,.7,0xd4cab7,.14,t-limit,t+limit,14,true)
    band(15.77,17.19,.7,.89,0x4e603a,.08,t-limit,t+limit,14,true)
    const n=Math.round(limit*98)
    for(let i=0;i<n;i++){
      const a=t-limit+.004+2*(limit-.004)*i/n
      const shade=[0x5f753c,0x66784c,0x576a39,0x596f42,0x6e7d46][i%5]
      const h=1.05+.08*Math.sin(i*7.43),b=a+2*(limit-.004)/n
      arc([[15.8,.88,shade],[17.18,.88,shade],[17.01,h,shade],[16.6,h+.07,shade],
        [16.18,h+.05,i%3?0xae4632:0xd06b3f],[15.87,h-.12,shade]],a,b,1)
    }
  }
  // Ground-recessed floodlights around the bases.
  for(let i=0;i<12;i++){
    const t=TAU*i/12+.08
    band(9.45,10,.59,.63,0x494337,.05,t-.058,t+.058,2,true)
    band(9.54,9.92,.63,.654,0xffe8c1,3.1,t-.043,t+.043,2,true)
  }
  batch.finish()
}

export function createMemorial({night}={}){
  const record=recordForSite(),group=new T.Group()
  group.position.set(X,0,Z)
  group.name=record.name
  group.userData={osm_id:record.id,buildingId:record.id,parts:memorialIds,site:'w47007059'}
  shafts(masonry(group,night,'人民英雄纪念塔 · 三塔'))
  island(masonry(group,night,'黄浦公园 · 圆岛'))
  return {group,record}
}
