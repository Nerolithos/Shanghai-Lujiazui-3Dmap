// Three separate sections in local east/south metres. Photographic references:
// docs/pudong-east12-finance.md. Only fabrication and glass shading are shared.
import { workshop } from './nine-finance.js'
const bright=0xd0d9dc, tin=0x8298a6, steel=0x566878, dark=0x223846
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
function perimeter(a,fn){a.forEach((p,i)=>fn(p,a[(i+1)%a.length],i))}
const point=([x,z],y)=>[x,y,z]
function hood(A,x,z,w,d,h){
  A.box(x,z,w,d,h,h+.26,0x548298,1)
  for(let i=0;i<=10;i++)A.box(x+(i/10-.5)*w,z,.14,d,h-.14,h+.32,tin)
  for(const s of [-1,1])A.box(x+s*(w/2-.67),z+d*.35,.32,.32,0,h,bright)
  A.box(x,z+d/2,w,.18,h-.26,h+.11,bright,2)
}
function equipment(A,x,z,count){
  for(let j=0;j<count;j++){
    const u=x+4.65*j
    A.box(u,z,4.35,6.5,0.01+A.deck,A.deck+1.7,tin)
    for(let l=-3;l<=3;l++)A.box(u,z+.76*l,4.16,.43,A.deck+1.7,A.deck+1.82,steel)
  }
}
function mirae(r){
  const A=workshop(r,4.52),{block,edge,face}=A
  A.group.name='Mirae · pillow wall, veil & funnel'
  A.group.rotation.y=-.33
  const ring=(scale,amount=.78)=>Array.from({length:64},(_,i)=>{
    const a=i*Math.PI/32,f=t=>Math.sign(t)*Math.pow(Math.abs(t),amount)
    return [22.7*scale*f(Math.cos(a)),24.1*scale*f(Math.sin(a))-3]
  })
  const plan=ring(1)
  block(plan,0,164.9,0x507880,1)
  perimeter(plan,(p,q,i)=>{
    const {strip,len}=edge(p,q)
    strip(0,len,163.7,165.08,0,.47,tin)
    if(i%2===0)strip(0,.18,21,165,0,.55,bright)
    for(const h of [23.4,77.8,132.1])strip(0,len,h,h+.34,.02,.27,bright)
    const Q=ring(1.065,.87), next=(i+1)%64
    face([point(p,165),point(Q[i],179.6),point(Q[next],179.6),point(q,165)],i%2?0x6f8e9d:0x83a4ad,1,[0,0,2,2])
    const ledge=edge(Q[i],Q[next])
    ledge.strip(0,ledge.len,179.5,180,-.45,.13,bright,2)
    if(i%2===0)ledge.strip(0,.22,177,179.6,-.25,.19,bright)
  })
  block(ring(.81),164.9,171,dark)
  block(ring(.71),171,172,steel)
  A.deck=172;equipment(A,-7,0,4)
  // Podium follows the surveyed, scalloped perimeter, unrotate to world.
  const plan0=r.outline.map(([x,y])=>{
    const u=x-r.xy[0],v=r.xy[1]-y
    return [u*Math.cos(.33)+v*Math.sin(.33),-u*Math.sin(.33)+v*Math.cos(.33)]
  }).reverse()
  block(plan0,0,21.9,0x7ea1a5,1)
  perimeter(plan0,(a,b)=>{
    const {len,strip}=edge(a,b)
    for(const y of [7,14.25,21.8])strip(0,len,y,y+.32,-.14,.35,bright)
    for(let j=0;j<len;j+=1.91)strip(j,j+.09,0,22.3,-.15,.2,tin)
  })
  hood(A,2,31,14,7.6,6.2)
  return A.finish()
}
function brics(r){
  const A=workshop(r,5.18),{box,block,edge}=A
  A.group.name='BRICS · offset curtain volumes & floating cornice'
  A.group.rotation.y=.117
  const sections=[[-8.5,0,39,54,185],[19.75,2.3,17.45,50,191]]
  for(const [x,z,w,d,h] of sections){
    const ring=rect(x,z,w,d)
    block(ring,0,h,0x456f8a,1)
    perimeter(ring,(a,b,i)=>{
      const {len,strip}=edge(a,b)
      for(let j=0;j<=Math.round(len/3.2);j++){
        let k=len*j/Math.round(len/3.2)
        strip(k-.05,k+.05,0,h,0,.19,steel)
      }
      for(let j=0;j<33;j++){
        const y=10.36+j*5.18
        strip(0,len,y,y+.76,0,.24,j<12?0x6f8791:0xaabfc8)
        strip(0,len,y+.75,y+.84,.22,.32,bright)
      }
      for(const t of [71.8,h-.85])strip(0,len,t,t+.85,0,.56,tin,2)
      if(i===2)for(let j=0;j<4;j++)strip(j*len/4,j*len/4+.44,0,10.3,0,.81,bright)
    })
  }
  box(0,-4,33,36,184.95,193,dark)
  for(let i=0;i<7;i++)box(-15+i*5,17,.82,4,184.9,193,tin)
  box(0,0,60,55,192.7,199.75,0x7599a5,1)
  for(const y of [192.5,195.1,197.49,199.63])box(0,0,60.32,55.32,y,y+.28,bright,2)
  box(0,0,56,50,199.92,200,steel)
  hood(A,0,29,19,6.6,7.6)
  return A.finish()
}
function bea(r){
  const A=workshop(r,4.37),{box,block,edge}=A
  A.group.name='BEA · steel ladder frame and open crown'
  A.group.rotation.y=.607
  const plan=rect(-1,5,38,37)
  block(plan,0,189.4,0x42566a,1)
  perimeter(plan,(a,b,i)=>{
    const {len,strip}=edge(a,b)
    for(let j=0;j<=5;j++){
      const x=len*j/5
      strip(x-.36,x+.36,0,193.4,-.02,1.03,dark)
      strip(x-.16,x+.16,0,193.4,1,1.1,tin)
      if(j<5)for(let k=1;k<5;k++)strip(x+k*len/25-.047,x+k*len/25+.047,0,189.5,0,.17,bright)
    }
    for(let n=2;n<=42;n++){
      const y=n*4.37
      strip(0,len,y,y+.85,0,.36,dark)
      strip(0,len,y+.8,y+1.15,.22,.52,bright)
      if(n%7===0)strip(0,len,y-.22,y+.1,0,.75,tin,2)
    }
    for(const y of [189.4,193.2])strip(0,len,y,y+.26,0,1,dark)
    if(i===2||i===0){
      for(let j=0;j<14;j++){
        let x=4+j*2.2
        strip(x,x+.1,193.15,197.7,-.04,.16,steel)
        if(j<13)strip(x,x+2.2,195.08,195.19,.04,.12,steel)
      }
      const letters=['111101111101111','111100110100111','010101111101101']
      for(let j=0;j<3;j++)for(let k=0;k<15;k++){
        if(letters[j][k]==='0')continue
        const x=11+j*5.2+k%3*1.24,y=196.98-Math.floor(k/3)*.74
        strip(x,x+1.26,y,y+.72,.2,.46,0xb6212a,3)
      }
    }
  })
  for(const x of [-20.6,18.6])for(let j=0;j<6;j++){
    const z=-13.5+j*7.4
    box(x,z,.37,.38,0,193.52,steel)
    for(let k=1;k<=10;k++)box(x,z,1.84,.27,k*17.48,k*17.48+.29,tin)
  }
  box(0,4,26,22,189.3,191.5,steel)
  A.deck=191.5;equipment(A,-6,3,4)
  box(10,-18,13.7,12.5,0,9.4,0x566f82,1)
  hood(A,-1,25,17,6.4,6.3)
  return A.finish()
}
export const centralFinanceEntries=[
 {id:'w448242492',parts:['w164968798','w164968799'],name:'未来资产大厦',aliases:['Mirae Asset Tower','陆家嘴环路166号'],facadeNormal:[-.95,.3],height:180,source:'https://www.zerafaarchitecture.com/mirae.html',build:mirae},
 {id:'w375966620',parts:[],name:'金砖大厦',aliases:['陆家嘴环路333号','BRICS Tower'],facadeNormal:[-.11,.99],height:200,source:'https://www.shjzds.cn/',build:brics},
 {id:'w446935274',parts:[],name:'东亚银行金融大厦',aliases:['东亚银行大厦','BEA Finance Tower','Bank of East Asia Finance Tower'],facadeNormal:[-.82,.56],height:197.7,source:'https://image.hkhl.hk/f/1024p0/0x0/100/none/e78240b2a3ba535968040a1cacb38e62/2023-02/BEA%202010.%20BEA%20bldg%20003.jpg',build:bea},
]
