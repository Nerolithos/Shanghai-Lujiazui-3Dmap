// Plan coordinates here are east/south; the GIS polygons are east/north.
// See docs/nine-finance.md for sections, photographs and inferred dimensions.
import * as T from 'three'

const stone=0xdccdb3, silver=0xd6dedf, sill=0x8397a0, recess=0x374953, graphite=0x213642
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const at=([x,z],h)=>[x,h,z]
const rectangle=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
const radial=(x,z,r,n=16)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(2*Math.PI*i/n),z+r*Math.sin(2*Math.PI*i/n)])
const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export function workshop(record,story){
  const group=new T.Group(),palette=new Map(),night={value:0}
  group.position.set(record.xy[0],0,-record.xy[1])
  const buffers=['Limestone & stainless extrusions','Low-E curtain wall','Cornice luminaires','Enamel signage'].map(name=>({name,p:[],c:[],uv:[],ix:[]}))
  function face(pts,tint,k=0,uv){
    const o=buffers[k],i=o.p.length/3
    if(!palette.has(tint))palette.set(tint,new T.Color(tint))
    const {r,g,b}=palette.get(tint)
    pts.forEach((p,j)=>{o.p.push(...p);o.c.push(r,g,b);o.uv.push(uv?.[j]??0,(p[1]-10)/story)})
    o.ix.push(i,i+1,i+2)
    if(pts.length===4)o.ix.push(i,i+2,i+3)
  }
  function cap(r,h,c){
    const v=r.map(p=>new T.Vector2(...p))
    for(const ids of T.ShapeUtils.triangulateShape(v,[]))face(ids.map(i=>at(r[i],typeof h==='function'?h(r[i]):h)),c)
  }
  function block(r,a,b,c,k=0){
    r.forEach((p,i)=>{
      const q=r[(i+1)%r.length],w=span(p,q)/1.6
      face([at(p,a),at(p,b),at(q,b),at(q,a)],c,k,[0,0,w,w])
    })
    cap(r,b,c)
    if(a>0)cap(r,a,recess)
  }
  function box(x,z,w,d,a,b,c,k){block(rectangle(x,z,w,d),a,b,c,k)}
  function edge(a,b){
    const len=span(a,b),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len
    const p=(x,s)=>[a[0]+dx*x+dz*s,a[1]+dz*x-dx*s]
    const strip=(x,y,l,h,s,t,c,k=0)=>block([p(x,s),p(y,s),p(y,t),p(x,t)],l,h,c,k)
    return {len,p,strip}
  }
  function finish(){
    const mats=[]
    buffers.forEach(({p,c,uv,ix,name},k)=>{
      if(!ix.length)return
      const g=new T.BufferGeometry()
      for(const [attr,data,n] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(attr,new T.Float32BufferAttribute(data,n))
      g.setIndex(ix);g.computeVertexNormals()
      const mat=mats[k]=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:k===1?.25:.63,metalness:k===1?.3:.12})
      if(k===1)mat.onBeforeCompile=s=>{
        s.uniforms.fNight=night
        s.vertexShader='varying vec2 fGrid;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfGrid=uv;')
        s.fragmentShader='varying vec2 fGrid; uniform float fNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          vec2 tile=fract(fGrid), px=min(fwidth(fGrid),vec2(1.));
          float rail=1.-smoothstep(.105,.125+px.y,min(tile.y,1.-tile.y));
          float rib=1.-smoothstep(.014,.034+px.x,min(tile.x,1.-tile.x));
          float pane=(1.-rail)*(1.-rib);
          float suite=fract(sin(dot(floor(fGrid*vec2(.19,1.)),vec2(39.67,12.91)))*1429.);
          float angle=abs(dot(normal,normalize(vViewPosition)));
          float band=.5+.5*cos(fGrid.y*.23+angle*4.);
          float blur=smoothstep(.24,.95,max(px.x,px.y));
          vec3 tint=diffuseColor.rgb*(.74+.42*band+.22*suite);
          diffuseColor.rgb=mix(mix(tint,vec3(.44,.51,.54),max(rail*.66,rib)),tint*.74+vec3(.096),blur);
          float ceiling=smoothstep(.44,.8,tile.y);
          vec3 office=mix(vec3(.91,.60,.32),vec3(.80,.90,1.),step(.79,suite));
          totalEmissiveRadiance+=mix(vec3(.023,.042,.067)*(.45+band),office*step(.54,suite)*mix(pane*(.22+.59*ceiling),.27,blur),fNight);
        `)
      }
      const mesh=new T.Mesh(g,mat)
      mesh.name=name;mesh.castShadow=k<2;mesh.receiveShadow=true;group.add(mesh)
    })
    group.userData.setNight=(n,e=0)=>{
      night.value=n
      mats[2]?.emissive.setRGB(n*(.11+.64*e),n*(.12+.60*e),n*(.14+.5*e))
      mats[3]?.emissive.setRGB(n*.05,n*.035,n*.01)
    }
    return group
  }
  return {group,face,cap,box,block,edge,finish}
}

// PCP: cut two crystalline shafts back towards the atrium. The break in
// each major diagonal starts at the upper plant transfer, not at street level.
function ifc(record,north){
  const {group,face,cap,block,edge,finish}=workshop(record,north?4.26:4.37)
  group.name=north?'Shanghai IFC · North':'Shanghai IFC · HSBC South'
  const base=record.outline.map(([x,y])=>[x-record.xy[0],record.xy[1]-y]).reverse()
  const crest=north
    ? [[-25,5],[-15,15],[2,23],[12,18],[23,-6],[6,-22],[-4,-25],[-13,-19],[-22,-5]].reverse()
    : [[-2,21],[13,19],[19,4],[18,-10],[5,-20],[-8,-21],[-19,-8],[-19,5]].reverse()
  const cut=north?142:153
  const roof=([x,z])=>north?259.9-((x+25)*.18+(z+25)*.085-2.24):249.9-((z+21)*.083+(x+8)*.025)
  const glass=north?0x6395b2:0x749bb1
  const top=crest.map(p=>at(p,roof(p)))
  const roofAt=(i,t)=>lerp(top[i],top[(i+1)%top.length],t)
  const ringAt=(i,t,h)=>{
    const q=roofAt(i,t)
    return lerp(at(lerp(base[i],base[(i+1)%base.length],t),cut),q,(h-cut)/(q[1]-cut))
  }
  const shell=base.map(p=>p.map(v=>v*.944))
  block(shell,0,10,0x486472,1)
  cap(base,10,graphite)
  base.forEach((a,i)=>{
    const b=base[(i+1)%base.length],{p,strip,len}=edge(a,b),bays=Math.round(len/1.48)
    const point=(t,h,s=0)=>{
      const q=h>cut?ringAt(i,t,h):at(lerp(a,b,t),h)
      return [q[0]+s*(b[1]-a[1])/len,h,q[2]-s*(b[0]-a[0])/len]
    }
    const band=(h,H,s,c,k=0,from=0,to=1)=>{
      const level=(v,t)=>point(t,v>300?roofAt(i,t)[1]-(400-v):v,s)
      face([level(h,from),level(H,from),level(H,to),level(h,to)],c,k,[from*bays,from*bays,to*bays,to*bays])
    }
    for(let j=0;j<bays;j++){
      const t=(j+.5)/bays
      const x=len*t
      if(j%4===1)block(radial(...p(x,-.44),.42,10),0,10,silver)
      else strip(x-.05,x+.05,0,10,-1.6,-.86,sill)
    }
    strip(0,len,9.46,10,-1.5,.22,sill)
    strip(0,len,9.87,10.12,-.02,.23,silver,2)
    band(10,cut,0,glass,1)
    // Continuous floor-edge sunshades on the uncut plinth shaft.
    const pitch=north?4.26:4.37
    for(let floor=1;10+pitch*floor<cut;floor++){
      const y=10+pitch*floor
      band(y-.17,y+.19,.084,0xb8cdd4)
      band(y-.21,y-.17,.088,recess)
    }
    // Subdivide ruled corner surfaces so the glass and projecting fins agree
    // along the sloped facets, even on the long diagonal faces.
    for(let j=0;j<bays;j++){
      const t=j/bays,u=(j+1)/bays
      for(const [l,h] of [[cut,188],[188,219],[219,390],[390,400]])band(l,h,0,h===400?0x254556:glass,1,t,u)
      const width=(j%3===0?.075:.03)/len,depth=j%3===0?.23:.10
      for(const [l,h] of [[10,cut],[cut,400]]){
        const upper=(f,s)=>point(f,h===400?roofAt(i,f)[1]:h,s)
        face([point(t,l),upper(t,0),upper(t,depth),point(t,l,depth)],sill)
        face([point(t,l,depth),upper(t,depth),upper(t+width,depth),point(t+width,l,depth)],silver)
      }
      for(const [l,h] of (north?[[51,55],[107,111],[164,171]]:[[75,82],[157,164],[205,208]])){
        band(l,h,.09,0x516978,0,t,u)
        for(let k=l;k<h;k+=.57)band(k,k+.22,.13,0x98aab3,0,t,u)
      }
      band(389.6,390,.17,silver,0,t,u);band(399.52,400,.15,silver,2,t,u)
    }
    if((north&&i===1)||(!north&&i===6)){
      strip(len*.16,len*.84,5.76,6,-1.4,4.5,0x92b7c3)
      strip(len*.16,len*.84,5.69,5.92,4.38,4.57,silver,2)
      for(let j=0;j<14;j++){
        const x=len*(.16+.68*j/13)
        strip(x-.06,x+.06,5.49,5.78,-1.45,4.52,silver)
      }
      for(const t of [.30,.50,.70]){
        const x=t*len
        block(radial(...p(x,-.62),1.29),0,3.4,0x304750,1)
        block(radial(...p(x,-.62),1.35),3.4,3.61,silver)
      }
    }
    if(!north&&(i===6||i===1)){
      // Red and white hexagonal enamel inlay set into the hotel crown.
      const v=(x,y)=>point(.48+x/len,roofAt(i,.48)[1]-5+y,.44)
      const hex=[[-4,0],[-2,2],[2,2],[4,0],[2,-2],[-2,-2]]
      for(let j=0;j<6;j++)face([v(0,0),v(...hex[j]),v(...hex[(j+1)%6])],j===1||j===4?0xffffff:0xdf202e,3)
    }
  })
  cap(crest,roof,sill)
  for(let j=-7;j<=7;j++){
    const r=rectangle(j*1.45,0,1.27,north?19:16)
    cap(r,p=>roof(p)+.033,0x405565)
  }
  return finish()
}

// Tange's headquarters faces the park diagonally. The two stone pylons
// rise independently above the concave centre curtain, ending in twin spars.
function shanghaiBank(record){
  const {group,face,cap,box,block,edge,finish}=workshop(record,4.37)
  group.name='Bank of Shanghai · Silver portals'
  group.rotation.y=Math.atan2(.636,.772)
  const limestone=0xc4b69e, champagne=0xa99a7c, tea=0x4e727d
  const arc=i=>[i,24.5+.024*i*i]
  const curved=Array.from({length:21},(_,j)=>arc(j-10))
  const podium=[[-28.3,-33.2],[28.3,-33.2],[28.3,-3.95],[35.6,-3.95],[35.6,29.65],[10,29.65],...curved.slice().reverse(),[-10,29.65],[-35.6,29.65],[-35.6,-3.95],[-28.3,-3.95]]
  block(podium,0,14.8,0x425e70,1)
  podium.forEach((a,i)=>{
    const b=podium[(i+1)%podium.length],{len,strip}=edge(a,b)
    if(len<4)return
    strip(0,len,13.7,14.9,0,.45,limestone)
    const n=Math.round(len/5)
    for(let j=0;j<n;j++){
      const x=(j+.5)*len/n
      strip(x-.76,x+.76,0,14.65,0,.55,stone)
      for(let l=.85;l<14;l+=1.15)strip(x-.76,x+.76,l,l+.034,.55,.58,champagne)
    }
  })
  // Recessed arc, bay reveals, roofline sky windows and stone shoulders.
  const atrium=[[-10,-20],[10,-20],...curved.slice().reverse()]
  block(atrium,14.8,209,tea,1)
  for(let i=0;i<20;i++){
    const {len,strip}=edge(curved[i+1],curved[i])
    strip(-.05,.05,0,209,.02,.22,i%4===0?silver:sill)
    for(const h of [66,128,185,199,208]){
      strip(0,len,h-1,h,.01,.23,champagne)
      strip(0,len,h,h+.2,.05,.26,silver,2)
    }
    for(let h=201;h<208;h+=.45)strip(0,len,h,h+.15,.02,.29,graphite)
  }
  box(0,-20,55,18,14.8,186,0x456370,1)
  box(0,-10,42,18,186,205,tea,1)
  for(const side of [-1,1]){
    for(let j=0;j<8;j++)box(side*27.55,-28+j*2.25,.25,.34,15,186,j%3===0?stone:silver)
    for(let j=0;j<7;j++)box(side*21.1,-18+j*2.5,.29,.40,186,205,limestone)
    for(let j=0;j<3;j++){
      const z=-25+j*4.6
      box(side*13,z,22.8,3.9,186,187,champagne)
      for(let k=0;k<4;k++)box(side*13,z-1.5+k,22,.62,187,187.3,recess)
    }
  }
  for(let h=18;h<185;h+=4.37)box(0,-29.1,55.05,.32,h,h+.32,limestone)
  for(const h of [65,127,184])box(0,-29.35,55.2,.3,h,h+.8,silver,2)
  for(let i=-26;i<=26;i+=2)box(i,-29.23,i%6===0?.88:.33,.62,14,186,stone)
  for(const sign of [-1,1]){
    const tower=(x,z,w,d,l,h,c,k)=>box(sign*x,z,w,d,l,h,c,k)
    tower(18.1,6,16.8,39,14.8,180,0x557683,1)
    tower(15.25,4,10.9,39,180,219,stone)
    tower(15.25,4,11.1,39.2,218.2,219,silver,2)
    tower(15.25,4,9.3,37.5,219,220,champagne)
    tower(15.25,4,7.8,36,220,220.6,stone)
    tower(15.25,19.2,4.3,5,220.6,222.3,champagne)
    for(const [r,l,h] of [[1.05,222.3,224],[.6,224,230],[.42,230,245],[.22,245,252]])
      block(radial(sign*15.25,19.2,r),l,h,silver)
    tower(15.25,23.56,4.8,.25,180,218.1,graphite,1)
    for(let i=-2;i<=2;i++)tower(15.25+i,23.83,.16,.36,180,218.1,silver)
    for(let i=0;i<12;i++){
      const z=i*3-12
      tower(26.63,z,.7,.54,14.75,180,i%3===0?stone:silver)
      tower(20.76,z,.28,.28,180,218.1,champagne)
    }
    for(let h=18;h<180;h+=4.37){
      tower(26.58,6,.25,39,h,h+.44,limestone)
      tower(18.15,25.62,16.84,.29,h,h+.44,limestone)
    }
    for(const x of [10.15,14.6,19.3,25.83]){
      const tall=x<21
      tower(x,25.65,1.54,2.62,14.8,177,limestone)
      tower(x,27,1.05,.53,14.8,177,stone)
      for(const h of [16,65,127,176]){
        tower(x,26.4,2.21,2.1,h,h+.72,champagne)
        tower(x,26.48,2.41,2.23,h+.72,h+1.07,silver,2)
      }
      if(tall)tower(x,23.9,.83,1.1,177,218,stone)
    }
    for(let i=0;i<8;i++)tower(11.5+i*1.81,25.58,.25,.8,14.8,176,silver)
    for(const h of [64,126,175]){
      tower(18.2,25.86,16.73,.36,h,h+2,graphite)
      for(let j=0;j<5;j++)tower(18.2,26.06,16.73,.31,h+.39*j,h+.39*j+.12,sill)
    }
    tower(22,6,10,40,178,180,stone)
    tower(16,1,2,42,181,184,limestone)
    tower(10.24,28.3,2.28,4,0,18.1,stone)
    tower(10.24,28.3,2.6,4.2,0,.7,champagne)
    for(let h=1;h<18;h+=1.25)tower(10.24,30.33,2.29,.07,h,h+.027,champagne)
  }
  // Entry carousel under the curved glass return and blue/gold diamond.
  box(0,26,12,4.1,3.96,4.36,silver,2)
  for(const x of [-4,0,4]){
    block(radial(x,25.4,1.63),0,3.87,0x2b4756,1)
    block(radial(x,25.4,1.7),3.87,4,champagne)
  }
  for(const h of [11,196]){
    const p=(x,y)=>[x-4,h+y,25.98]
    face([p(-2,0),p(0,1.8),p(2,0)],0xe4ab20,3)
    face([p(-2,0),p(.2,-.18),p(2,0),p(0,-1.8)],0x255abb,3)
  }
  return finish()
}

export const financeEntries=[
  {id:'w164968674',name:'上海国金中心南塔',parts:[],build:r=>ifc(r,false)},
  {id:'w423304682',name:'上海国金中心北塔',parts:[],build:r=>ifc(r,true)},
  {id:'r12980923',name:'上海银行大厦',parts:['w166602811','w166602829'],build:shanghaiBank},
]
