// Original, metre-scale Shanghai liveries. Longitudinal stations run tail to nose.
// Finish IDs: enamel, glazing, rubber, trim, lamp. No external image dependencies.
import {BufferGeometry, Float32BufferAttribute, Color, Vector3} from 'three'

const trim=0x192329, tyre=0x141619, silver=0xc8d2d2, pane=0x648699
const top=[0,1,0], down=[0,-1,0]
function build(paint,van,close) {
  const position=[],color=[],normal=[],finish=[],uv=[], cache=new Map()
  function face(points,dir,c,f=0) {
    if(!cache.has(c)) cache.set(c,new Color(c))
    const ink=cache.get(c)
    const [a,b,d]=points.map(p=>new Vector3(...p))
    const n=b.sub(a).cross(d.sub(a)).normalize()
    const flip=n.dot(new Vector3(...dir))<0
    if(flip) n.negate()
    for(let j=1;j<points.length-1;j++) for(const k of flip?[0,j+1,j]:[0,j,j+1]) {
      position.push(...points[k]); normal.push(...n.toArray())
      color.push(ink.r,ink.g,ink.b); finish.push(f)
      uv.push(k===1||k===2?1:0,k>1?1:0)
    }
  }
  function box(x,y,z,l,h,w,c,f=3) {
    for(const s of [-1,1]) {
      const a=x+s*l/2,b=y+s*h/2,d=z+s*w/2
      const u=x-l/2,v=x+l/2,i=y-h/2,j=y+h/2,r=z-w/2,t=z+w/2
      face([[a,i,r],[a,j,r],[a,j,t],[a,i,t]],[s,0,0],c,f)
      face([[u,b,r],[v,b,r],[v,b,t],[u,b,t]],[0,s,0],c,f)
      face([[u,i,d],[v,i,d],[v,j,d],[u,j,d]],[0,0,s],c,f)
    }
  }
  const H=van?1.665:1.455, W=van?.907:.852, end=van?2.26:2.28
  const belt=van?1.005:.93, rx=van?-1.93:-.92, fx=van?.59:.49
  const rb=van?-2.12:-1.67, fb=van?1.41:1.31
  const R=van?.321:.301, axle=van?1.37:1.29, shoulder=W-.05, roof=W-.202
  // The body rounds in at the bumpers. Lower edge follows the wheel cutouts.
  const stations=[[-end,.22,W-.175,belt-.08],[-end+.12,.16,W-.05,belt-.015]]
  for(const x of [-axle,axle]) {
    const r=R+.045
    if(close) {
      stations.push([x-r-.02,.16,W,belt])
      for(let j=0;j<=10;j++) {
        const a=Math.PI*j/10
        stations.push([x-r*Math.cos(a),R+r*Math.sin(a),W,belt])
      }
      stations.push([x+r+.02,.16,W,belt])
    } else stations.push([x-.44,.16,W,belt],[x+.44,.16,W,belt])
  }
  stations.push([end-.18,.17,W-.05,belt-.08],[end,.21,W-.17,belt-.145])
  for(const s of [-1,1]) {
    const wall=[0,0,s]
    let prior
    for(const [x,y,w,h] of stations) {
      const path=[[x,y,s*(w-.032)],[x,.75,s*w],[x,h,s*(w-.05)]]
      if(prior) for(let k=0;k<2;k++) face([prior[k],path[k],path[k+1],prior[k+1]],wall,paint)
      prior=path
    }
    const [x,y,w,h]=stations[s>0?stations.length-1:0]
    const dir=[s,0,0]
    face([[x,y,-w+.032],[x,y,w-.032],[x,.75,w],[x,.75,-w]],dir,paint)
    face([[x,.75,-w],[x,.75,w],[x,h,w-.05],[x,h,-w+.05]],dir,paint)
    const deck=s>0?fb:rb
    const [X,,,Y]=stations[s>0?stations.length-2:1]
    const outside=[x,h,w-.05], inside=[deck,belt,shoulder]
    // Include the bumper shoulder station only when it lies outside the cabin.
    const rows=[inside,...(s*(X-deck)>0?[[X,Y,W-.10]]:[]),outside]
    for(let j=1;j<rows.length;j++) {
      const [a,b,c]=rows[j-1],[d,e,g]=rows[j]
      if(close) for(const t of [-1,1]) {
        const Y=b+(a===deck?0:.024), Z=e+(d===x?0:.024)
        face([[a,b,t*c],[d,e,t*g],[d,Z,t*(g-.165)],[a,Y,t*(c-.165)]],top,paint)
        face([[a,Y,t*(c-.165)],[d,Z,t*(g-.165)],[d,Z,0],[a,Y,0]],top,paint)
      } else face([[a,b,-c],[d,e,-g],[d,e,g],[a,b,c]],top,paint)
    }
    if(close) {
      const ht=s>0?.595:.706
      if(s>0) box(x+s*.004,ht,0,.014,.181,.73,trim)
      if(s>0) for(let k=-1;k<=1;k++) box(x+s*.015,ht+k*.052,0,.009,.011,.72,silver)
      if(s<0) box(x-.008,.626,0,.052,.028,1.28,silver)
      box(x+s*.009,.337,0,.02,.083,1.10,trim)
      box(x+s*.026,.446,0,.018,.125,.44,0x23568c)
      for(let k=-3;k<=3;k++) box(x+s*.037,.446,k*.054,.01,.069,.015,silver)
      for(const t of [-1,1]) {
        const light=s>0?0xe6f7ff:0xb41c20
        box(x+s*.012,ht,t*.505,.034,.138,.263,light,4)
        box(x+s*.032,ht-.029,t*.59,.012,.046,.079,0xffaa34,4)
      }
    }
    // Side glazing, slim brightwork and the individual pillars.
    const side=(x,y,z=0)=>[x,y,s*(shoulder+(roof-shoulder)*(y-belt)/(H-.046-belt)+z)]
    const B=van?-.27:-.186
    const cuts=[[rb,rx],...(van?[[-1.38,-1.30]]:[]),[B,B],[fb,fx]]
    for(let j=1;j<cuts.length;j++) {
      const [a,b]=cuts[j-1],[c,d]=cuts[j]
      face([side(a,belt),side(c,belt),side(d,H-.046),side(b,H-.046)],wall,pane,1)
    }
    for(const [u,v] of cuts) {
      const w=u===rb?.095:u===fb?.057:.042
      face([side(u-w,belt,.005),side(u+w,belt,.005),side(v+w,H-.046,.005),side(v-w,H-.046,.005)],wall,u===fb||u===rb?paint:trim)
    }
    if(close) {
      // Lining seen through the opposite windows and inner pillar faces.
      face([[rb,.70,s*(shoulder-.014)],[fb,.70,s*(shoulder-.014)],
        [fb,belt,s*(shoulder-.014)],[rb,belt,s*(shoulder-.014)]],[0,0,-s],0x344045,3)
      for(const [u,v] of cuts) face([side(u-.04,belt,-.012),side(u+.04,belt,-.012),
        side(v+.04,H-.046,-.012),side(v-.04,H-.046,-.012)],[0,0,-s],trim,3)
      box((rb+fb)/2,belt,s*shoulder,fb-rb,.03,.021,silver)
      box(.951,belt+.018,s*(W+.027),.178,.105,.189,paint,0)
      box(.857,belt+.018,s*(W+.027),.012,.079,.143,0x95b5bf)
      const skin=(x,y,z=.005)=>[x,y,s*(W+z-(y>.75?.05*(y-.75)/(belt-.75):.032*(.75-y)/.59))]
      for(const u of [-1.07,B,1.016]) {
        for(const [a,b] of [[Math.abs(u)>1?.603:.19,.75],[.75,belt]]) {
          face([skin(u,a),skin(u+.009,a),skin(u+.009,b),skin(u,b)],wall,0x305159,3)
        }
      }
      for(const u of [-.91,B+.176]) box(u,.798,s*(Math.abs(skin(u,.798)[2])),.153,.026,.025,silver)
      box(0,.231,s*(W-.024),1.77,.053,.024,trim)
      for(const y of [.665,.7]) face([skin(-.944,y),skin(.956,y),skin(.956,y+.013),skin(-.944,y+.013)],wall,0xffedd2)
      // Round door medallion with a swept river chevron and fleet bars.
      const dot=(r,i)=>skin(.416+r*Math.cos(i*Math.PI/10),.51+r*Math.sin(i*Math.PI/10),r*.02+.006)
      for(let i=0;i<20;i++) face([skin(.416,.51,.009),dot(.136,i),dot(.136,i+1)],wall,van?0xffefc2:0xf7bf27)
      for(let j=0;j<2;j++) {
        const y=.469+j*.043
        face([skin(.318,y+.008,.017),skin(.402,y-.02,.017),skin(.515,y+.03,.017),skin(.402,y+.015,.017)],wall,0x165169)
      }
      for(let k=0;k<6;k++) box(-.76+k*.067,.515,s*(W-.006),.049,.048,.01,0xf3ece1)
    }
    for(const x of [-axle,axle]) {
      const N=close?20:8
      function ring(r,i,z) { const a=i*2*Math.PI/N;return [x+Math.cos(a)*r,R+Math.sin(a)*r,s*z] }
      const outer=close?W-.014:W+.009
      if(close) box(x,.41,s*(W-.176),.848,.548,.061,tyre,2)
      for(let i=0;i<N;i++) {
        const a=ring(R,i,outer),b=ring(R,i+1,outer)
        face([a,b,ring(R,i+1,W-.211),ring(R,i,W-.211)],[a[0]-x,a[1]-R,0],tyre,2)
        face([[x,R,s*outer],a,b],wall,tyre,2)
        if(close) {
          face([ring(.20,i,outer+.005),ring(.20,i+1,outer+.005),ring(.163,i+1,outer+.009),ring(.163,i,outer+.009)],wall,silver)
          if(i%2===0) face([[x,R,s*(outer+.018)],ring(.17,i,outer+.01),ring(.17,i+1,outer+.01)],wall,silver)
          face([[x,R,s*(outer+.021)],ring(.06,i,outer+.021),ring(.06,i+1,outer+.021)],wall,0x949fa3)
        }
      }
    }
  }
  for(const [a,b,s] of [[rb,rx,-1],[fb,fx,1]]) {
    face([[a,belt,-shoulder],[a,belt,shoulder],[b,H-.046,roof],[b,H-.046,-roof]],[s,.2,0],pane,1)
  }
  // A crowned roof with tapered corners instead of a flat slab.
  const roofRows=close?[[H-.046,roof+.008,.048],[H-.012,roof-.057,.016],[H+.007,roof-.162,-.059]]:[[H-.046,roof+.008,.048],[H+.007,roof-.112,-.059]]
  const loop=([y,z,t])=>[[rx-t,y,z],[fx+t,y,z],[fx+t,y,-z],[rx-t,y,-z]]
  for(let j=1;j<roofRows.length;j++) {
    const a=loop(roofRows[j-1]),b=loop(roofRows[j])
    for(let k=0;k<4;k++) face([a[k],a[(k+1)%4],b[(k+1)%4],b[k]],top,paint)
  }
  face(loop(roofRows.at(-1)),top,paint)
  face(loop(roofRows[0]),down,trim,3)
  if(van&&close) for(const s of [-1,1]) box(-.696,H+.023,s*.532,2.14,.041,.041,silver)
  box(0,.188,0,end*2-.32,.06,W*2-.25,trim)
  if(close) {
    box(0,.695,0,3.96,.103,1.38,trim)
    box(.90,belt-.02,0,.635,.145,W*1.71,0x283337)
    for(const z of [-.365,.365]) for(const x of [van?-1.15:-.823,.047]) {
      const cushion=(layers,shade)=>{
        const cross=([y,dx,w,l])=>Array.from({length:12},(_,i)=>{
          const a=i*Math.PI/6,curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.61)
          return [x+dx+l*curve(Math.cos(a)),y,z+w*curve(Math.sin(a))]
        })
        for(let k=1;k<layers.length;k++) {
          const a=cross(layers[k-1]),b=cross(layers[k])
          for(let j=0;j<12;j++) {
            const n=(j+1)%12, angle=(j+.5)*Math.PI/6
            face([a[j],a[n],b[n],b[j]],[Math.cos(angle),0,Math.sin(angle)],shade,3)
          }
        }
        face(cross(layers.at(-1)),top,shade,3)
      }
      cushion([[.70,.038,.247,.101],[.976,-.024,.239,.079],[1.052,-.039,.199,.058],[1.071,-.042,.16,.043]],0x354044)
      cushion([[1.066,-.046,.089,.049],[1.104,-.05,.129,.078],[1.188,-.054,.124,.069],[1.215,-.055,.096,.046]],0x586264)
    }
    box(.957,H-.271,0,.049,.079,.23,trim)
  }
  // Cab topper: a small raised base with two outward facing TAXI panels.
  const tx=-.087
  box(tx,H+.036,0,.238,.071,.548,trim)
  box(tx,H+.114,0,.189,.146,.52,0xfaf2d5,4)
  if(close) for(const s of [-1,1]) {
    for(const [j,glyph] of ['111010010010010','010101111101101','101101010101101','111010010010111'].entries()) {
      for(let k=0;k<15;k++) if(glyph[k]==='1') {
        const z=s*(.173-(j*4+k%3)*.0247), y=H+.151-Math.floor(k/3)*.019, x=tx+s*.096
        face([[x,y-.010,z-.0125],[x,y-.010,z+.0125],[x,y+.010,z+.0125],[x,y+.010,z-.0125]],[s,0,0],0x18332f,3)
      }
    }
  }
  const g=new BufferGeometry()
  for(const [key,data] of Object.entries({position,normal,color,finish,uv})) {
    g.setAttribute(key,new Float32BufferAttribute(data,key==='finish'?1:key==='uv'?2:3))
  }
  return g
}

export function createTaxiTemplates() {
  return [
    ['Lake',0x42c9cd,false],['Gold',0xf6b826,true],
    ['Jade',0x32a87c,true],['Ruby',0xc73437,false],
  ].map(([name,c,van])=>{
    const l=van?4.52:4.56
    return {key:'Taxi'+name,kind:'taxi',length:l,width:van?1.814:1.704,
      geometry:build(c,van,false),detailGeometry:build(c,van,true),
      lampPoints:{front:[l/2+.031,.595,.505],rear:[-l/2-.031,.706,.505]}}
  })
}
