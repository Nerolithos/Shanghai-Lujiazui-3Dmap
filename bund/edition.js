// The Shanghai EDITION. West-local OSM coordinates, metres; see docs/edition.md.
import * as T from 'three'
import {heritageMaterial,metricUV} from './materials.js'

export const editionEntry={
  id:'w378107140',name:'上海艾迪逊酒店',height:126,heightSource:'documented',year:1988,yearKind:'主楼建成',
  parts:['w900252577','w380339852','w378107090','w1196713223'],
  aliases:['艾迪逊酒店','南京东路199号','南京东路201号','华东电力大楼','华东电力调度大楼','The Shanghai EDITION'],
  facadeNormal:[-.32,-.947],build:buildEdition,
  source:'https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20240718/34bea90317da4b279dc39b51e8f13f0d.html',
}
export function buildEdition(record,{byId,night}){
  const root=new T.Group(), bins=new Map(), colors=new Map()
  root.name=editionEntry.name
  const clay=0xa66350, red=0x924c3c, shade=0x643229, stone=0xdbc7aa, lintel=0xc8ae89,
    frame=0x302e30, bronze=0x725443, pale=0xa1bdc3, blue=0x416379, deep=0x223848, sky=0x729bb1
  function face(color,...p){
    const key=color===0xffdd9b?'letters':color===clay||color===red?'terracotta':color===stone||color===lintel?'ashlar':
      [pale,blue,deep,sky].includes(color)?'glass':'metal'
    if(!bins.has(key))bins.set(key,{p:[],c:[]})
    if(!colors.has(color))colors.set(color,new T.Color(color).toArray())
    const b=bins.get(key),rgb=colors.get(color)
    for(const i of p.length===3?[0,1,2]:[0,1,2,0,2,3]){b.p.push(...p[i]);b.c.push(...rgb)}
  }
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  const up=([x,z],y)=>[x,y,z]
  // Positive relief points outwards for a clockwise footprint on the map.
  function edge(a,b){
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/L,v=(b[1]-a[1])/L
    const at=(x,y,z=0)=>[a[0]+u*x+v*z,y,a[1]+v*x-u*z]
    const pane=(col,x,y,w,h,z)=>face(col,at(x,y,z),at(x,y+h,z),at(x+w,y+h,z),at(x+w,y,z))
    function ledge(col,x,y,w,h,d,back=0){
      pane(col,x,y,w,h,d)
      for(const k of [x,x+w])face(col,at(k,y,d),at(k,y+h,d),at(k,y+h,back),at(k,y,back))
      for(const k of [y,y+h])face(col,at(x,k,d),at(x+w,k,d),at(x+w,k,back),at(x,k,back))
    }
    function grid(x,y,w,h,n,m,z,col,rail=frame){
      pane(col,x,y,w,h,z)
      for(let i=0;i<=n;i++)pane(rail,x+i*w/n-.04,y,.08,h,z+.03)
      for(let i=0;i<=m;i++)pane(rail,x,y+i*h/m-.05,w,.1,z+.05)
    }
    return {at,pane,ledge,grid,L}
  }
  const edges=(r,fn)=>r.forEach((a,i)=>fn(edge(a,r[(i+1)%r.length]),i))
  function mass(r,y,h,c,cap=bronze){
    edges(r,({pane,L})=>pane(c,0,y,L,h,0))
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(r.map(p=>new T.Vector2(...p)),[]))
      face(cap,up(r[i],y+h),up(r[j],y+h),up(r[k],y+h))
  }
  const ring=id=>byId.get(id).rings[0].slice(0,-1)
  const R=record.rings[0].slice(0,-1)
  mass(R,0,94,clay)
  edges(R,({L,at,pane,ledge,grid},side)=>{
    if(side%2===0){
      // Unequal starting heights break the alignment of the three prismatic stacks.
      for(let j=0;j<3;j++){
        const x=L*(.247+j*.168),w=L*.147,low=[12,10,11][j],y=low*3.57
        for(let k=0;k<low;k++)grid(x,k*3.57+1.2,w,1.94,3,1,.05,deep)
        for(const s of [-1,1]){
          const x1=x+(s<0?0:w),x2=x+w/2
          const pt=(f,Y,z=0)=>at(x1+(x2-x1)*f,Y, .08+f*1.68+z)
          const strip=(c,f,g,a,b,z)=>face(c,pt(f,a,z),pt(f,b,z),pt(g,b,z),pt(g,a,z))
          strip(s<0?sky:blue,0,1,y,92.2,0)
          for(let k=low;k<26;k++){
            const Y=k*3.57
            strip(k%3===0?deep:frame,0,1,Y,Y+.52,.035)
            strip(0xa8a5a0,0,1,Y+.59,Y+.65,.05)
            strip(frame,0,1,Y+2.68,Y+2.73,.05)
          }
          for(const f of [0,.5,.97])strip(frame,f,f+.03,y,92.2,.075)
        }
        for(const k of [y,92.2])face(shade,at(x,k),at(x+w,k),at(x+w*.5,k,1.79))
      }
      for(let j=0;j<4;j++)ledge(red,L*(.226+j*.168),5,.32,87.8,.23)
      grid(L-4,.12,4,93.88,2,26,.08,sky)
      grid(0,46,1.75,45,1,13,.07,blue)
      for(let j=0;j<6;j++)pane(deep,L-5.4,68+3.6*j,.78,1.03,.05)
    }else{
      grid(0,.12,4.5,93.88,3,26,.08,sky)
      for(let j=0;j<24;j++){
        const Y=1.6+3.57*j
        grid(6,Y,L-8,2.55,9,1,.04,j%4===0?blue:deep)
        ledge(red,5.8,Y-.48,L-7.6,.35,.16)
      }
      for(let j=0;j<8;j++)ledge(frame,5.88+j*(L-8)/7,1,.12,85,.2)
      ledge(shade,4,87,L-4,6,1.9)
      grid(4,87.45,L-4,5.12,10,2,1.96,sky)
      ledge(red,3.95,92.75,L-3.9,.37,2.25)
      for(let j=0;j<7;j++)ledge(bronze,4.25+j*(L-5)/6,85.4,.41,1.68,1.52)
    }
  })
  const center=R.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0])
  const crown=R.map(a=>mix(a,center,.62))
  R.forEach((a,i)=>{
    const j=(i+1)%4
    face(red,up(a,94),up(R[j],94),up(crown[j],106),up(crown[i],106))
    for(let k=0;k<18;k++){
      const pt=(s,y)=>up(mix(...(y?[crown[i],crown[j]]:[a,R[j]]),s),y?106.07:94.07)
      face(bronze,pt(k/18,0),pt(k/18,1),pt((k+.12)/18,1),pt((k+.12)/18,0))
    }
  })
  mass(crown,106,.95,frame)
  edges(crown,({grid,L})=>grid(0,106,L,.95,8,1,.025,pale))
  // The former microwave tower terminates in an open rectangular lantern.
  const axis=mix(mix(R[2],R[3],.42),center,.285)
  const lantern=(k,t=axis)=>R.map(([x,z])=>[t[0]+k*(x-center[0]),t[1]+k*(z-center[1])])
  const core=lantern(.367)
  mass(core,92,24,clay)
  edges(core,({L,at,grid,ledge,pane},i)=>{
    grid(.62,107.6,L-1.24,7.6,4,4,.05,i%2?blue:sky)
    for(const x of [0,L-.46])ledge(red,x,93,.46,23.65,.35)
    face(frame,at(.8,98,.07),at(L/2,103.6,.07),at(L-.8,98,.07))
    face(blue,at(1.34,98.25,.09),at(L/2,103,.09),at(L-1.34,98.25,.09))
    pane(frame,L/2-.09,98,.18,5,.13)
    pane(frame,2.7,100,L-5.4,.15,.15)
  })
  const open=lantern(.29)
  open.forEach(t=>mass(lantern(.04,t),116,8.6,red))
  mass(lantern(.332),124.6,1.4,clay)
  for(const part of ['w378107090','w1196713223'])mass(ring(part),0,12.9,red)
  const hall=ring('w900252577')
  mass(hall,0,18.5,frame)
  edges(hall,({grid,L,ledge},i)=>{
    if(![0,1,4].includes(i))return
    const n=Math.ceil(L/1.55)
    grid(0,.28,L,5.9,n,1,.06,deep,bronze)
    grid(0,6.3,L,11.8,n,2,.33,pale)
    for(let k=0;k<n;k++)ledge(0xb5aea2,k*L/n,6.31,.072,11.72,.62,.32)
    for(const y of [6.1,18.12])ledge(bronze,0,y,L,.32,.72)
    if(i===1){
      ledge(frame,L*.25,4.55,L*.5,.26,2)
      grid(L*.34,.12,L*.32,4.41,4,1,.16,blue,bronze)
    }
  })
  const old=ring('w380339852')
  mass(old,0,25.9,stone)
  edges(old,({grid,L,ledge,pane},i)=>{
    const n=Math.max(1,Math.round(L/3.56)),w=L/n
    for(let j=0;j<n;j++){
      const x=j*w+w*.14
      grid(x,.35,w*.72,5.25,2,2,.06,deep,bronze)
      pane(bronze,x,6.34,w*.72,18.28,.06)
      for(let k=0;k<5;k++){
        grid(x,6.65+k*3.68,w*.72,2.56,3,2,.12,k%2?deep:blue)
        ledge(lintel,x-.09,6.43+k*3.68,w*.72+.18,.18,.28)
      }
      ledge(stone,j*w,5.9,w*.104,19.91,.41)
      for(const d of [.01,.06])pane(lintel,j*w+w*d,6.24,.065,19,.435)
      ledge(lintel,j*w-.07,25.01,w*.104+.14,1.18,.49)
    }
    for(const y of [5.76,6.05,24.68,25.43])ledge(lintel,0,y,L,.19,.36)
    if(i<3)ledge(bronze,0,4.6,L,.14,1.17)
  })
  // Flattened Deco parapets and the planted terrace of the historic wing.
  edges(old,({L,ledge})=>{
    ledge(stone,0,25.91,L,.88,.075,-.29)
    ledge(lintel,0,26.79,L,.12,.115,-.34)
  })
  const deck=([x,z],w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+.47*u*w+.166*v*d,z-.166*u*w+.47*v*d])
  mass(deck([-825.6,-253.1],29,17),25.92,.2,0x87725d)
  mass(deck([-834.4,-250],8,11),26.1,2.35,lintel,0x9b9789)
  for(let i=0;i<6;i++){
    const x=-828+i*3,z=-259-i*1.06
    mass(deck([x,z],2.86,1.48),26.13,.56,bronze)
    mass(deck([x,z],2.72,1.39),26.69,.51+(i%3)*.24,0x436047,0x547047)
    mass(deck([x+4.2,z+12.1],2.45,1.3),26.13,.78,0x536b4b,0x61774d)
  }
  for(let i=0;i<4;i++)mass(deck([-836.8+i*1.58,-249-i*.56],1.19,6.6),28.48,.24,frame,0x49515a)
  const {at,L}=edge(hall[1],hall[2])
  // Small geometric type on the illuminated lip; no font fetch or image texture.
  const word=['1111/1000/1110/1000/1111','1110/1001/1001/1001/1110','1/1/1/1/1','11111/00100/00100/00100/00100','1/1/1/1/1','0110/1001/1001/1001/0110','10001/11001/10101/10011/10001']
  let pen=1.4
  for(const glyph of word){
    const rows=glyph.split('/')
    rows.forEach((row,i)=>[...row].forEach((v,j)=>{
      if(v!=='1')return
      const x=L-pen-j*.2,y=17.8-i*.29
      face(0xffdd9b,at(x,y,.79),at(x,y+.3,.79),at(x+.21,y+.3,.79),at(x+.21,y,.79))
    }))
    pen+=(rows[0].length+2)*.2
  }
  for(const [kind,{p,c}] of bins){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(c,3))
    g.computeVertexNormals()
    const m=kind==='letters'?new T.MeshBasicMaterial():heritageMaterial(0xffffff,kind).clone()
    m.vertexColors=true;m.side=T.DoubleSide
    metricUV(g,m)
    if(kind==='glass'&&night){
      m.onBeforeCompile=s=>{
        s.uniforms.edNight=night
        s.fragmentShader='uniform float edNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance += edNight * (vColor.b > .4 ? vec3(.13,.225,.33) : vec3(.11,.075,.043));')
      }
    }
    const mesh=new T.Mesh(g,m);mesh.name='EDITION · '+kind
    root.add(mesh)
  }
  return root
}
