// Puxi skyline: metre-space shells in the original west X/Z frame.
// Keep OSM boundaries, IDs and source data. See highrise-references.md for
// distinctions between surveyed quantities, storey estimates and studies.
import * as T from 'three'
import { westGlazing } from './window-study.js'

// These seven towers replace the rendered prism, not the selection object.
// Values equal to OSM storey estimates are retained, not survey corrections.
export const highriseHeights = Object.freeze({
  w488961017: 76.7, w378107140: 126, w232498681: 49.98,
  w380340010: 45.5, w447017703: 58.5, w446933545: 76.5, w380340014: 104
})
const external = new Set(['w10726438','w325216963'])
const identity = {
  w488961017:'broadway', w378107140:'power', w232498681:'metropole',
  w380340010:'hamilton', w447017703:'development', w446933545:'orient',
  w380340014:'shenhua', w378107220:'xingteng', w369237839:'renaissance',
  w378107180:'waldorf', w300481519:'zhonghui', w1196704492:'jialing',
  w1196704494:'xinhuangpu', w1196709515:'central', w378107238:'gaodeng',
  w378107150:'nanjing', w446966514:'shangtou', w320908499:'xinkang',
  w378107236:'daimaru'
}
// wall, recess, sill, glass, bay pitch, proportion glazed, articulation
const palette = {
  broadway:   [0xa37756,0x67442f,0xcdad86,0x415057,3.14,.51,'deco'],
  power:      [0x994a38,0x713729,0xe3b592,0x304755,3.16,.73,'prism'],
  metropole:  [0xb49473,0x72543d,0xd3be9c,0x3e474a,3.12,.49,'deco'],
  hamilton:   [0xac8769,0x775137,0xceaf88,0x434b4e,3.12,.49,'deco'],
  development:[0xc8bba4,0x746d63,0xe4dac4,0x383e41,3.10,.55,'deco'],
  orient:     [0xd4c6ae,0x867765,0xf0dec3,0x42555e,3.73,.61,'hotel'],
  shenhua:    [0xd4bb9e,0x645d57,0xe7dbbc,0x405469,2.49,.94,'ribbon'],
  xingteng:   [0xc1b799,0x747169,0xe4d5b9,0x4c686e,3.50,.74,'pier'],
  renaissance:[0xb8a688,0x535257,0xe5dac3,0x49616c,3.50,.82,'hotel'],
  waldorf:    [0xe1d6bd,0x9e917f,0xf9ecd1,0x4d626d,3.76,.53,'hotel'],
  zhonghui:   [0xb79870,0x795b43,0xedcf9f,0x524e44,3.21,.62,'deco'],
  jialing:    [0xb9a78e,0x826b5b,0xd8c9ae,0x59666a,3.08,.67,'pier'],
  xinhuangpu: [0xd1c8b2,0x706962,0xf0dfc9,0x3e5d67,2.67,.83,'ribbon'],
  central:    [0xbec0b8,0x707575,0xe7ddc6,0x486973,3.47,.73,'pier'],
  gaodeng:    [0xab9d82,0x746654,0xe1c494,0x4c635f,2.95,.81,'pier'],
  nanjing:    [0xa1866d,0x6d5647,0xdcc6aa,0x525a5b,3.05,.58,'deco'],
  shangtou:   [0xa6a89e,0x535e60,0xd4d6ce,0x396070,2.59,.89,'ribbon'],
  xinkang:    [0xb89f87,0x735548,0xe8d3b5,0x444e51,3.15,.56,'deco'],
  daimaru:    [0xc2bcae,0x6a6662,0xe2d7c4,0x57707e,4.12,.74,'pier'],
  apartments: [0xbcb5a8,0x857668,0xdfd7c8,0x49616a,3.28,.63,'loggia'],
  office:     [0xacaea7,0x4a5757,0xcbd3ce,0x48636c,2.79,.82,'ribbon'],
  business:   [0xc0b9a8,0x706966,0xe0d1b6,0x526366,3.50,.65,'pier'],
  urban:      [0xc8b7a3,0x817667,0xead5b8,0x50616b,3.13,.53,'street']
}
function describe(b){
  if(identity[b.id])return identity[b.id]
  if(b.tags.building==='apartments')return 'apartments'
  if(b.height>=65||b.tags.building==='office')return 'office'
  return b.height>40||b.tags.building==='commercial'?'business':'urban'
}
const trim = ring=>ring.slice(0,-1)
const center = r=>r.reduce(([x,z],[u,v])=>[x+u/r.length,z+v/r.length],[0,0])
const shrink = (r,c,s)=>r.map(([x,z])=>[c[0]+s*(x-c[0]), c[1]+s*(z-c[1])])
const mix = (a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t)
const at = ([x,z],y)=>[x,y,z]
const colors=new Map()
function rgb(c){
  if(!colors.has(c))colors.set(c,new T.Color(c).toArray())
  return colors.get(c)
}
function batch(){
  const p=[],uv=[],bay=[],col=[],idx=[]
  function quad(a,b,c,d,color,role=0,suite=0){
    const k=p.length/3,t=rgb(color)
    p.push(...a,...b,...c); col.push(...t,...t,...t)
    uv.push(0,0,1,0,1,1);bay.push(role,suite,role,suite,role,suite)
    idx.push(k,k+1,k+2)
    if(d){p.push(...d);col.push(...t);uv.push(0,1);bay.push(role,suite);idx.push(k,k+2,k+3)}
  }
  function cap(r,y,tint){
    const tris=T.ShapeUtils.triangulateShape(r.map(([x,z])=>new T.Vector2(x,z)),[])
    for(const [i,j,k] of tris)quad(at(r[k],y),at(r[j],y),at(r[i],y),null,tint)
  }
  function mantle(r,q,lo,hi,tint){
    r.forEach((a,i)=>{
      const j=(i+1)%r.length
      quad(at(a,lo),at(r[j],lo),at(q[j],hi),at(q[i],hi),tint)
    })
  }
  function build(mat){
    const g=new T.BufferGeometry()
    for(const [key,arr,n] of [['position',p,3],['uv',uv,2],['color',col,3],['bay',bay,2]]){
      g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
    }
    g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
    const o=new T.Mesh(g,mat);o.receiveShadow=true
    return o
  }
  return {quad,cap,mantle,build}
}

// The facade normal is derived from actual ring winding, not the camera.
// Panels have returns at both ends and a soffit, including on curved corners.
function edge(a,b,sign,quad){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  const x=(b[0]-a[0])/len,z=(b[1]-a[1])/len
  const pt=(u,y,d)=>[a[0]+x*u+z*sign*d,y,a[1]+z*u-x*sign*d]
  function panel(u,y,w,h,d,c,role=0,suite=0){
    quad(pt(u,y,d),pt(u+w,y,d),pt(u+w,y+h,d),pt(u,y+h,d),c,role,suite)
  }
  function relief(u,y,w,h,d,c,s,base=0){
    const v=u+w,top=y+h
    panel(u,y,w,h,d,c)
    for(const k of [u,v])quad(pt(k,y,base),pt(k,y,d),pt(k,top,d),pt(k,top,base),s)
    for(const l of [y,top])quad(pt(u,l,base),pt(v,l,base),pt(v,l,d),pt(u,l,d),l===y?s:c)
  }
  return {len,pt,panel,relief}
}
function section(buf,r,lo,hi,n,style,seed,solid=false,first=0){
  const [wall,recess,sill,glass,spacing,ratio,kind]=palette[style]
  const {quad}=buf
  const deco=kind==='deco',power=kind==='prism',hotel=kind==='hotel'
  const stripe=kind==='ribbon',home=kind==='loggia',pitch=(hi-lo)/n
  const sign=Math.sign(r.reduce((s,[x,z],i)=>s+x*r[(i+1)%r.length][1]-z*r[(i+1)%r.length][0],0))
  const entrance=r.reduce((best,a,i)=>{
    const d=Math.hypot(...a.map((u,j)=>r[(i+1)%r.length][j]-u))
    const corner=(style==='metropole'&&i===8)||(style==='hamilton'&&i===12)||(style==='development'&&i===14)
    return corner?[i,Infinity]:d>best[1]?[i,d]:best
  },[0,0])[0]
  if(solid)buf.cap(r,hi,0x958c80)
  r.forEach((a,i)=>{
    const {len,pt,panel,relief}=edge(a,r[(i+1)%r.length],sign,quad)
    if(!Number.isFinite(len)||len<.02)return
    const ground=lo===0
    const front=entrance===i&&ground
    const floorBase=style==='broadway'?0x473736:style==='development'?0x64605a:recess
    panel(0,lo,len,hi-lo,solid?0:.018,wall,power||style==='broadway'?-1:deco||hotel?-2:0)
    if(ground){
      panel(0,0,len,pitch*(style==='development'?2:1),.035,floorBase,-2)
      if(front&&deco&&len>2){
        for(const p of [.08,len-.29]){
          relief(p,.08,.21,pitch*.81,.44,0x62503b,0x463e37)
          for(let j=0;j<3;j++)panel(p+.02+j*.063,.25,.021,pitch*.73,.45,0xe6c896)
          relief(p-.04,pitch*.77,.29,.2,.49,0xcba376,0x645742)
        }
      }
    }
    relief(0,hi-.29,len,.20,.36,sill,recess)
    panel(0,hi-.46,len,.16,.054,recess)
    if(len<.72)return
    const count=Math.max(1,Math.round(len/spacing)),gap=len/count
    if(front&&len>2.05){
      const w=Math.min(len*.92,Math.max(2.2,gap*1.8))
      relief((len-w)/2,pitch*.86,w,.17,1.38,0x574f43,0x373432)
      panel((len-w)/2,pitch*.89,w,.036,1.394,0xd4b685)
    }
    for(let j=0;j<=count;j++){
      const u=j*gap
      if(deco||power||hotel||kind==='pier'||(stripe&&j%4===0)){
        const w=gap*(power ? .13:deco ? .12:hotel ? .10:.064)
        const f=Math.min(len-w,Math.max(0,u-w/2))
        relief(f,lo,w,hi-lo-.3,power ? .31:.17,wall,recess)
        if(deco||power||style==='waldorf'){
          panel(f+w*.23,lo+.1,w*.16,hi-lo-.56,power ? .32:.18,sill)
          panel(f+w*.67,lo+.1,w*.16,hi-lo-.56,power ? .32:.18,recess)
        }
      }
      if(j===count)continue
      if(deco&&gap>1.78){
        if(style!=='broadway'&&n>=2){
          const face=u+gap*.19
          panel(face,lo+.21,gap*.62,hi-lo-1.07,.043,recess)
          for(let l=1;l<n;l++){
            for(let k=0;k<5;k++){
              panel(face+gap*(.04+k*.133),lo+pitch*l-.38,gap*.05,.74,.066,wall)
            }
          }
        }
        const x=u+gap*.5
        // Alternating dentils and diamond spandrels at each setback.
        quad(pt(x-.24,hi-.63,.08),pt(x,hi-.82,.08),pt(x+.24,hi-.63,.08),pt(x,hi-.44,.08),sill)
        panel(x-.30,hi-.23,.6,.087,.373,recess)
      }
      for(let f=0;f<n;f++){
        const y=lo+f*pitch,lobby=ground&&f===0
        const door=front&&lobby&&Math.abs(j+.5-count*.5)<=.51
        const width=gap*(lobby ? .76:ratio), start=u+(gap-width)*.5
        const h=pitch*(door ? .84:lobby ? .67:deco ? .52:hotel ? .60:stripe ? .69:.61)
        const bottom=y+(door ? .102:.44*(pitch-h))
        const suite=(seed%113+(f+first)*41+Math.floor(j/4)*29+i*31)%113/113
        const joinery=2*(1+(home?16:0)+(deco?7:hotel?4:stripe?12:8))
        const role=lobby?3:hotel||home||style==='broadway'?1:2
        if(power&&!lobby&&first<20){
          const mid=start+width/2
          for(const [x,d,t,e] of [[start,.09,mid,.73],[mid,.73,start+width,.09]]){
            quad(pt(x,bottom,d),pt(t,bottom,e),pt(t,bottom+h,e),pt(x,bottom+h,d),glass,role,joinery+suite)
            for(const l of [bottom,bottom+h])quad(pt(x,l,.014),pt(t,l,.014),pt(t,l,e),pt(x,l,d),l===bottom?sill:recess)
          }
        }else{
          if(deco||hotel||lobby)panel(start-.07,bottom-.07,width+.14,h+.14,.057,recess)
          panel(start,bottom,width,h,.079,glass,role,joinery+suite)
          if(deco||hotel||lobby)panel(start-.1,bottom-.099,width+.20,.086,.103,sill)
          if(lobby||(!stripe&&ground&&f<3)){
            panel(start+width*.49,bottom,.047,h,.092,0x524e46)
            panel(start,bottom+h*.74,width,.052,.094,sill)
          }
          if(home&&j%3===1&&!lobby){
            relief(start-.13,y+.05,width+.26,.14,.85,sill,recess)
            panel(start-.13,y+.19,width+.26,.78,.82,0x657a7c)
            panel(start-.13,y+.97,width+.26,.054,.84,sill)
          }
        }
      }
    }
    for(let f=1;f<n;f++){
      const y=lo+f*pitch
      if(stripe||f===1||hotel&&f===n-2||power&&f%4===0){
        panel(0,y-.13,len,.24,.089,recess)
        if(f===1||style==='shenhua'&&f%5===0||hotel||power)relief(0,y+.11,len,.13,.27,sill,recess)
      }
    }
  })
}

// Retain the three concave street corners at full scale for their lower
// storeys; narrow successive shoulders towards each rear circulation core.
const shoulders={
  metropole:[[-713.3,22.3],[[8,1],[2,.88],[2,.73],[1,.56],[1,.38]]],
  hamilton:[[-699,70],[[8,1],[2,.88],[2,.73],[1,.56],[1,.38]]],
  development:[[-745,84],[[9,1],[3,.90],[2,.76],[2,.59],[1,.44],[1,.32]]],
  orient:[[-209,424],[[3,1],[13,.945],[2,.898],[1,.77]]],
  shenhua:[[-781,-448],[[4,1],[17,.975],[3,.90],[1,.81],[1,.64]]]
}
function broadway(buf,r,seed){
  const c=[-477.3,-978.3],angle=.176
  const local=(u,v)=>[c[0]+u*Math.cos(angle)-v*Math.sin(angle),c[1]+v*Math.cos(angle)+u*Math.sin(angle)]
  // The OSM octagon follows the street line. The projecting wings frame a
  // recessed central run on north and south; upper setbacks contract along
  // the long axis much faster than across the depth of the hotel.
  const lower=[r[0],local(-16,15.9),local(-12,11.2),local(12,11.2),local(16,15.9),
    ...r.slice(1,5),local(16,-15.8),local(12,-11.2),local(-12,-11.2),local(-16,-15.8),...r.slice(6)]
  const levels=[[10,1,1],[2,.957,.94],[4,.82,.88],[2,.58,.78],[2,.398,.67],[1,.29,.51],[1,.24,.42]]
  let f=0
  for(const [n,x,z] of levels){
    const outline=lower.map(([u,v])=>{
      const a=u-c[0],b=v-c[1]
      return local(x*(a*Math.cos(angle)+b*Math.sin(angle)),z*(b*Math.cos(angle)-a*Math.sin(angle)))
    })
    section(buf,outline,76.7*f/22,76.7*(f+n)/22,n,'broadway',seed,true,f)
    f+=n
  }
}
function power(buf,r,seed){
  const c=center(r)
  section(buf,r,0,78,20,'power',seed,true)
  const projecting=shrink(r,c,1.186)
  buf.mantle(r,projecting,76.75,78.01,0x723d30)
  section(buf,projecting,78,84.2,1,'power',seed,true,20)
  section(buf,r,84.2,88.8,1,'power',seed,true,21)
  const top=shrink(r,c,.54)
  buf.mantle(r,top,88.8,96,0x6a433b)
  buf.cap(top,96,0x675c52)
  // Ribs over the pitched restaurant roof and a separate microwave tower,
  // placed off-axis rather than adding a central speculative spire.
  for(let i=0;i<4;i++){
    const k=(i+1)%4
    for(let j=0;j<16;j++){
      const a=j/16,b=a+.006
      buf.quad(at(mix(r[i],r[k],a),88.92),at(mix(r[i],r[k],b),88.92),
        at(mix(top[i],top[k],b),96.12),at(mix(top[i],top[k],a),96.12),0xc08e6c)
    }
  }
  const corner=mix(c,r[2],.74)
  for(const [a,b,scale,col] of [[78,98,.245,0x9e4735],[98,121,.228,0x914331],[121,124,.26,0xb76848],[124,126,.192,0x79382c]]){
    const ring=r.map(([u,v])=>[corner[0]+(u-c[0])*scale,corner[1]+(v-c[1])*scale])
    buf.mantle(ring,ring,a,b,col);buf.cap(ring,b,col)
    ring.forEach((p,i)=>{
      const {panel,len}=edge(p,ring[(i+1)%4],1,buf.quad)
      if(a===98)for(let j=0;j<5;j++)panel(.13*len+j*.16*len,a+.21,.108*len,b-a-.4,.048,0x4b332b)
      if(a===121)for(let j=0;j<4;j++)panel(0,a+j*.66,len,.31,.036,0x502e26)
    })
  }
}
function tower(buf,b,style){
  const r=trim(b.rings[0]),seed=parseInt(b.id.slice(1),10)||0
  if(style==='power')return power(buf,r,seed)
  if(style==='broadway')return broadway(buf,r,seed)
  if(shoulders[style]){
    const [anchor,levels]=shoulders[style]
    const floors=levels.reduce((s,[n])=>s+n,0)
    let f=0
    for(const [n,k] of levels){
      const h=highriseHeights[b.id]
      section(buf,shrink(r,anchor,k),h*f/floors,h*(f+n)/floors,n,style,seed,true,f)
      f+=n
    }
  }else{
    section(buf,r,0,b.height,Math.max(1,parseInt(b.tags['building:levels'])||Math.round(b.height/3.4)),style,seed)
  }
}

export function addHighrises(rows,group,night){
  const ids=new Set(),tiles=new Map()
  const mat=new T.MeshStandardMaterial({name:'Puxi · skyline stone, bronze, glass',vertexColors:true,side:T.DoubleSide,roughness:.76})
  westGlazing(mat,night)
  if(night){
    // Reuse west-bank window joinery. Negative bay codes are reserved for
    // fired clay and cut stone. Derivative fade keeps mortar out of distant LOD.
    const glazing=mat.onBeforeCompile
    mat.customProgramCacheKey=()=> 'west-skyline-bonds-1'
    mat.onBeforeCompile=shader=>{
      glazing(shader)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
        if(vFrame.z<-.5){
          vec2 unit=mix(vec2(.246,.092),vec2(.91,.46),step(vFrame.z,-1.5));
          vec2 wall=vec2(vJoinery.y,vOpening.y)/unit;
          vec2 df=fwidth(wall);
          float closeMix=1.-smoothstep(.21,.89,max(df.x,df.y));
          wall.x+=.5*mod(floor(wall.y),2.);
          vec2 seam=abs(fract(wall)-.5);
          float mortar=max(smoothstep(.473-.5*df.x,.492+.5*df.x,seam.x),
                           smoothstep(.451-.5*df.y,.476+.5*df.y,seam.y));
          float tile=fract(dot(floor(wall),vec2(.347,.713)));
          outgoingLight*=1.+closeMix*(.12*(tile-.5)-.24*mortar);
        }
        #include <opaque_fragment>
      `)
    }
  }
  for(const b of rows){
    if(b.height<32||b.seamOf||external.has(b.id)||ids.has(b.id))continue
    const [x,z]=b.rings[0][0]
    const key=b.id in highriseHeights?b.id:'block '+Math.floor((x+945)/480)+'/'+Math.floor(z/525)
    if(!tiles.has(key))tiles.set(key,{buf:batch(),profiles:{}})
    const tile=tiles.get(key),style=describe(b)
    tower(tile.buf,b,style)
    tile.profiles[b.id]=style;ids.add(b.id)
  }
  for(const [key,{buf,profiles}] of tiles){
    const o=buf.build(mat)
    o.name='Puxi · '+key+' · '+(profiles[key]||'facade relief')
    o.userData.highriseProfiles=profiles
    if(key in highriseHeights){o.userData.osm_id=key;o.castShadow=true}
    group.add(o)
  }
  return ids
}
