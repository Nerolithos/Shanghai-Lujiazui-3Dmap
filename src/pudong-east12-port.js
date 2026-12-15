// Survey footprints in project metres; elevations from docs/pudong-east12-port.md.
import { riverStudio } from './nine-river.js'

const pearl=0xe5e6de, nickel=0xabbac4, graphite=0x354452, frame=0x708697
const circle=(x,z,r,n=32)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)])
// Rotate sections about the vertical axis. Keep UVs continuous around corners.
function aspect(S,i,offset=0){
  const c=[1,0,-1,0][i],s=[0,1,0,-1][i]
  const at=(x,y,z)=>[x*c-z*s,y,z*c+x*s+offset]
  function block(x,y,z,w,h,d,...rest){S.box(...at(x,y,z),c?w:d,h,c?d:w,...rest)}
  return {at,block}
}

function harbour(record){
  const S=riverStudio('丰和路 · Harbour Building',-634,-534,-.083,0xffc884)
  const {poly,beam,box,glass,local,glow,lettering}=S
  const blue=0x5b92ae,ash=0x72675c
  const ring=record.outline.map(local)
  poly(ring,0,22.4,0x738e99,glass,1.72,6)
  // Six-storey splayed wings, articulated only outside the central tower.
  ring.forEach(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length],len=Math.hypot(u-x,v-z)
    if(Math.abs(x+u)<45)return
    const nx=(z-v)/len,nz=(u-x)/len
    const edge=(p,t)=>[x+(u-x)*p+nx*t,z+(v-z)*p+nz*t]
    for(let floor=0;floor<=6;floor++){
      const y=floor*3.72
      poly([edge(0,-.22),edge(1,-.22),edge(1,.22),edge(0,.22)],y,y+(floor===6?.7:.37),floor===6?nickel:frame)
    }
    for(let j=0;j<len/3;j++){
      const [a,b]=edge(j/Math.ceil(len/3),0)
      box(a,11.24,b,.2,22.48,.2,nickel)
    }
    if(len>31)for(let k=2;k<6;k++){
      const [a,b]=edge(k/7,-6)
      box(a,23.1,b,3,1.4,2.35,frame)
      for(let l=-2;l<=2;l++)box(a,23.9,b+l*.4,2.74,.12,.21,graphite)
    }
  })
  // Asymmetric stair-step outline. The narrow service bay terminates first.
  for(const [x,w,lo,top,d,levels] of [[0,40,0,80,20.7,20],[-3.3,33.4,80,100,20.7,5],[.15,26.5,100,112,20.7,3]]){
    box(x,(lo+top)/2,0,w,top-lo,d,blue,glass,levels)
    for(const sign of [-1,1]){
      for(let j=0;j<=Math.round(w/2);j++){
        const u=x+w*(j/Math.round(w/2)-.5)
        box(u,(lo+top)/2,sign*10.37,.052,top-lo,.084,0x80a6b8)
      }
      for(let j=0;j<levels;j++){
        const h=lo+(j+1)*(top-lo)/levels
        box(x,h-.1,sign*10.39,w,.087,.11,0x427086)
        box(x+sign*(w/2+.02),h-.1,0,.092,.087,d,0x49728a)
        if(top===80)box(15.7,h-2,sign*10.39,1.95,1.85,.13,graphite)
      }
      box(x,top+.14,sign*10.36,w,.28,.23,nickel,glow)
    }
  }
  box(11.94,84,0,3,8,19.8,nickel)
  box(0,114.6,0,17.8,5.2,15,pearl)
  for(const sign of [-1,1]){
    for(let j=-4;j<=4;j++)box(j*2,114.7,sign*7.6,.18,5.4,.26,frame)
    for(let j=0;j<6;j++)box(0,115+j*.32,sign*7.65,17.85,.13,.22,graphite)
  }
  box(0,117.8,0,19,1.25,16,0x3e6577)
  for(const s of [-1,1]){
    for(const t of [-1,1])box(s*1.15,123.4,t*1.15,.16,10,.16,nickel)
    for(let i=0;i<5;i++)beam(i%2?1.15:-1.15,118.4+2*i,i%2?-1.15:1.15,120.4+2*i,s*1.15,.11,.16,frame)
  }
  box(0,124.2,0,.26,11.6,.26,pearl)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      box(4.4*s,120.05,4.2*t,.115,3.3,.115,pearl)
      box(8.96*s,14,10.4*t,.2,6.2,.17,frame)
    }
    for(let j=0;j<5;j++)box(8.97*s,115+j*.37,0,.23,.16,14.8,frame)
    // Slotted intake panels and a second plane of half-height lites.
    for(let j=0;j<28;j++){
      const y=j*4+2
      const width=j<20?40:j<25?33.4:26.5
      const center=j<20?0:j<25?-3.3:.15
      box(center,y,s*10.389,width,.047,.062,0x60899e)
      if(j>=6)for(let k=0;k<3;k++){
        const x=center+width*((j*17+k*7)%23/27-.4)
        box(x,y+.98,s*10.41,1.48,1.68,.063,[0x54819b,0x689bb2,0x5785a0][k],glass)
      }
    }
  }
  // Courtyard opens northwards. Revolving door, trussed glazed gable and pool.
  box(0,5.12,-10.52,27,10.24,.48,ash)
  box(0,2.5,-10.86,13,5,.3,0x34536a,glass)
  poly(circle(0,-11.24,1.65,16),0,3.65,0x456a79,glass,.68)
  poly(circle(0,-11.24,1.72,16),3.65,3.91,nickel)
  for(const s of [-1,1]){
    box(s*6,2.68,-16.2,.48,5.36,.48,nickel)
    beam(0,8,s*6.45,5.1,-13.78,.29,6.7,0x7d969b)
    for(const z of [-17.16,-11.1]){
      for(const y of [7.43,8.1])beam(0,y,s*6.52,y-2.94,z,.14,.1,nickel)
      for(let j=0;j<13;j++)beam(s*j*.5,8-.225*j-(j%2)*.5,s*(j+1)*.5,7.775-.225*j-((j+1)%2)*.5,z,.084,.1,pearl)
    }
    box(s*4.5,5.32,-14,.11,.11,5.8,pearl,glow)
  }
  lettering('港 务 大 厦','#ffdc85',14,8.5,1.34,t=>[-t,-10.81])
  lettering('HARBOUR BUILDING','#f6c86a',8.7,4.23,.8,t=>[-t,-11.08])
  poly(circle(0,-25,5.7),.04,.59,0x794841)
  poly(circle(0,-25,5.37),.58,.61,0x658986,glass,5)
  for(let j=-1;j<=1;j++)box(8+1.55*j,5.2,-22,.13,10.4,.13,nickel)
  return S.finish()
}

function wanxiang(record){
  const S=riverStudio('万向 · stone double bays',-677.8,-216.7,-.453,0xffdeb1)
  const {local,box,poly,glass,glow}=S
  // Two OSM parts: low rear extension kept independent of the square high block.
  const p=record.outline.map(local)
  const annex=[[-3,-22.3],[22.9,-22.3],[22.9,-.6],p[5],p[6],p[7]]
  poly(annex,0,17.9,0x385264,glass,1.42,4)
  for(let i=1;i<=4;i++)poly(annex,4.5*i-.67,4.5*i,pearl)
  for(let j=-2;j<=2;j++)box(8+3*j,18.27,-29,2.9,.54,6,0x69818a,glass)
  box(0,5.8,0,41,11.6,41,0x243440,glass,2)
  box(0,42.9,0,44.8,62.6,44.8,0x263c4d,glass,14)
  box(0,76.7,0,46.4,5,46.4,pearl)
  poly(circle(0,0,8.6),79.18,80,nickel)
  for(let j=-3;j<=3;j++)box(0,79.53,j*2.12,14,.18,.46,frame)
  for(let i=0;i<4;i++){
    const {block}=aspect(S,i)
    block(0,79.39,23.06,46.4,.38,.28,pearl)
    block(0,74.26,23.24,46.4,.17,.18,nickel,glow)
    block(0,11.4,22,46.4,1.19,2.46,pearl)
    for(let k=-5;k<=5;k++){
      const u=4.52*k
      block(u,43,22.68,k%5===0?1.14:.97,62,.98,pearl)
      if(k%2!==0)block(u,5.46,22.43,1.06,10.9,1.18,pearl)
      if(k===5)continue
      const x=u+2.26
      block(x,42.95,22.49,.113,62,.17,nickel)
      block(x+1.32,42.95,22.5,.12,62,.2,frame)
      block(x+1.54,42.95,22.56,.35,62,.15,0x637684)
      for(let j=0;j<7;j++){
        const y=12.01+j*8.88
        block(x,y+4.34,22.55,3.6,.27,.35,nickel)
        block(x,y+4.78,22.56,3.56,.47,.32,graphite)
        block(x,y+8.51,22.76,3.61,.64,.84,pearl)
        for(let t=0;t<2;t++)block(x-.51,y+2.88+4.32*t,22.54,2.46,.09,.19,frame)
      }
    }
    for(let j=-9;j<=9;j++)block(j*2.18,5.5,20.62,.12,10.65,.21,nickel)
    block(0,5.3,20.62,40.8,.23,.26,frame)
    if(i===0||i===1){
      block(0,5.4,22.53,13.9,.34,4.6,nickel)
      block(0,5.13,24.72,13.73,.12,.13,pearl,glow)
      for(let j=-3;j<=3;j++)block(j*1.6,2.38,20.9,.17,4.76,.28,pearl)
      for(let j=0;j<3;j++)block(0,.08+.11*j,23.6-.36*j,15-j*.4,.16+.11*j,4.1-.72*j,nickel)
    }
  }
  return S.finish()
}

function foxconn(){
  const S=riverStudio('富士康 · V pleat envelope',-207.2164,-688.5868,-.674,0xbde8ff)
  const {glass,solid,box,glow,beam}=S
  box(0,8.2,0,41.1,16.4,63.2,0x385570,glass,4)
  box(0,50.5,-10.8,41.1,68.2,41.6,0x496784,glass,17)
  // Opposing diagonal folds extend 1.2m from the recessed continuous envelope.
  // Each floor is cut at the same ridge; close triangular returns at the corners.
  for(let i=0;i<4;i++){
    const {at,block}=aspect(S,i,-10.8)
    const r=i%2?20.55:20.8
    const back=i===0
    for(let k=0;k<21;k++){
      const y=k*4.04, h=(k+1)*4.04
      if(back&&k<4)continue
      block(0,h-.09,r+.12,41.45,.15,.18,nickel)
      for(const side of [-1,1]){
        const center=(Y)=>2.46-.54*Y/85
        block(side*center(y),y+2.02,r+.24,.125,4.07,.48,pearl,glow)
        // A diagonal stack of parallelograms clipped at the two ends.
        for(let j=-10;j<=10;j++){
          const edge=(idx,Y)=>Math.min(21.05,Math.max(center(Y),2.19*idx+Y*.214+1.2))
          const a=edge(j,y),b=edge(j+1,y),c=edge(j+1,h),d=edge(j,h)
          if(a===b&&c===d)continue
          const point=(x,Y,t)=>at(x*side,Y,r+t)
          const P=point(a,y,.23),Q=point(b,y,1.39),R=point(c,h,1.39),U=point(d,h,.23)
          const u=j+12
          glass(P,Q,R,U,j%3===0?0x8daabd:0x7997af,[u,k,u+1,k+1])
          glass(Q,point(b,y,.23),point(c,h,.23),R,0x314f65,[u,k,u+.45,k+1])
          solid(Q,R,point(c,h,1.22),point(b,y,1.22),nickel)
          const inset=(x,Y)=>point(Math.max(x-.085,center(Y)),Y,1.36)
          solid(Q,R,inset(c,h),inset(b,y),pearl)
          if(j%3===0)glow(P,Q,point(b,y+.055,1.4),point(a,y+.055,.24),nickel)
          if(k===20)solid(U,R,point(c,h,.23),U,nickel)
        }
      }
    }
    block(0,85.09,r+.18,42.6,.51,.58,nickel)
    block(0,85.5,r+.19,42.9,.34,.76,pearl,glow)
    block(0,85.91,r+.12,42.65,.38,.5,nickel)
    if(i%2){
      for(let j=0;j<10;j++)block((i===1?1:-1)*(22+j*2.38),8.25,r+.2,.24,16.5,.48,nickel)
      for(let j=1;j<=4;j++)block((i===1?1:-1)*32.1,4.1*j,r+.25,21.8,.24,.47,pearl)
    }
  }
  box(0,85,-10.8,42.3,.69,42.3,frame)
  box(0,85.66,-10.8,10,.7,15,nickel)
  for(const s of [-1,1]){
    for(let j=0;j<12;j++)box(s*12.25,85.59,j*2.8-26.2,10.98,.29,2.47,0x25455c,glass)
    for(let j=-3;j<=3;j++)box(s*12.25+j*1.52,85.75,-10.8,.074,.06,33,nickel)
  }
  for(let j=-9;j<=9;j++)box(j*2.22,8.2,31.83,.18,16.4,.37,nickel)
  box(0,16.46,22,42,.41,21.49,nickel)
  for(let j=0;j<5;j++)box(0,16.83,15+j*3.31,32,.36,2.92,0x506879,glass)
  // Front glazed canopy borne on triangular suspension stays.
  box(0,5.72,-33.6,14,.26,5,0x8fa9b5)
  box(0,5.52,-36.11,14.04,.19,.13,pearl,glow)
  for(let j=-5;j<=5;j++)box(j*1.37,5.55,-33.6,.12,.27,5.12,pearl)
  for(const side of [-1,1]){
    beam(side*4.2,5.86,side*2,8.84,-33,.15,.16,nickel)
    box(side*2,8.84,-32.25,.18,.18,1.72,nickel)
    box(side*4.2,2.78,-35.22,.22,5.56,.22,nickel)
    box(side*1.06,2.38,-32.02,2.04,4.76,.35,0x634a3d,glass)
    box(side*.25,2.1,-32.29,.09,1.34,.21,pearl)
  }
  return S.finish()
}

export const portEntries=[
  {id:'w40778736',parts:[],name:'港务大厦',aliases:['丰和路1号','Harbour Building','上海港务大厦'],facadeNormal:[-.083,-.9965],height:130,floors:28,source:'https://www.lezubangong.com/loupan/l1081',build:harbour},
  {id:'w165166856',parts:['w520990203','w520990204'],name:'万向大厦',aliases:['陆家嘴西路99号','Wanxiang Plaza'],facadeNormal:[.4377,.8991],height:80,source:'https://www.gmp.de/en/projects/524/wanxiang-plaza-office-building',build:wanxiang},
  {id:'w165985305',parts:[],name:'富士康大厦',aliases:['富士康上海总部','Foxconn Headquarters Shanghai'],facadeNormal:[-.624,-.7814],height:86.1,floors:21,source:'https://www.twarchitect.org.tw/works/富士康上海總部/',build:foxconn},
]
