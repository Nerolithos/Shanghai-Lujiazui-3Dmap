// The north bank offices. Profiles and image references: docs/pudong-east12-north.md.
import { workshop } from './nine-finance.js'
const nickel=0xcdd6d6, dark=0x263943, cream=0xe3ddc9, light=0xf2ebdb
const at=([x,z],y)=>[x,y,z]
const outline=r=>r.outline.map(([x,y])=>[x,-y]).reverse()
function yard(r,step){
  const w=workshop(r,step)
  // Keep the buffers local even for multi-parcel structures.
  const local=p=>[p[0]-r.xy[0],p[1]+r.xy[1]]
  const plan=record=>outline(record).map(local)
  const sides=(ring,draw)=>ring.forEach((a,i)=>draw(w.edge(a,ring[(i+1)%ring.length]),i))
  function gate({len,strip},span=13){
    const c=len/2
    for(let i=0;i<4;i++)strip(c-span/2-.35*i,c+span/2+.35*i,0,.49-.09*i,0,2.6+.32*i,0xa5a49f)
    strip(c-span/2,c+span/2,5.6,5.94,0,3.9,nickel)
    strip(c-span/2,c+span/2,5.41,5.6,3.5,3.91,light,2)
    for(const sign of [-1,1]){
      const x=c+sign*(span/2-.5)
      strip(x-.2,x+.2,.45,5.6,2.7,3.1,nickel)
    }
    for(let i=-3;i<=3;i++){
      const x=c+1.35*i
      strip(x-.055,x+.055,.48,3.6,.4,.53,nickel)
      if(i!==3)strip(x+.18,x+.24,1.35,2.15,.52,.64,cream)
    }
    strip(c-4.1,c+4.1,3.55,3.76,0,.55,nickel)
    strip(c-4.1,c+4.1,.49,3.55,.28,.38,0x34545f,1)
  }
  function plant(h,n){
    w.box(0,0,18,12,h,h+2.2,0x74868b)
    w.box(0,0,18.4,12.4,h+2.2,h+2.46,nickel)
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*3.3
      w.box(x,0,2.8,8,h+2.46,h+3.25,0x50616a)
      for(let k=-4;k<=4;k++)w.box(x,k*.82,2.65,.14,h+3.25,h+3.38,nickel)
    }
  }
  // Small relief lettering kept as geometry so it survives texture downsampling.
  function letters({strip:extrude,len},text,h,size,col){
    // The outward-facing edge runs right to left as seen from the street.
    const strip=(a,b,...rest)=>extrude(len-b,len-a,...rest)
    const glyph={D:['110','101','101','101','110'],B:['110','101','110','101','110'],S:['111','100','111','001','111'],A:['010','101','111','101','101'],C:['111','100','100','100','111'],M:['101','111','111','101','101']}
    const s=size/5, start=len/2-6*s
    strip(start-6*s,start-s,h,h+size,.72,.93,col,3)
    for(const sign of [-1,1])for(let i=0;i<5;i++){
      const x=start-(3.5+sign*(i-2)*.78)*s
      strip(x-.32*s,x+.32*s,h+i*s,h+(i+1)*s,.93,.97,light,2)
    }
    Array.from(text).forEach((ch,t)=>glyph[ch].forEach((row,j)=>Array.from(row).forEach((v,i)=>{
      if(v==='1'){const x=start+(4*t+i)*s;strip(x,x+s,h+(4-j)*s,h+(5-j)*s,.73,.95,light,2)}
    })))
  }
  return {...w,plan,sides,gate,plant,letters}
}
function dbs(r){
  const w=yard(r,4.45),p=w.plan(r)
  p.splice(1,1) // collinear parcel edge
  w.block(p,0,86,0x345572,1)
  w.sides(p,(e,i)=>{
    const {strip,len}=e
    for(let j=0;j<=18;j++){
      const h=5.55+j*4.45
      strip(0,len,h-.96,h+.15,0,.22,0x192e43)
      strip(0,len,h+.15,h+.31,0,.31,0x586978)
    }
    for(let j=0;j<=24;j++){
      const x=len*j/24,b=j%6===0
      strip(x-(b?.34:.055),x+(b?.34:.055),0,86,0,b?.58:.27,b?0x172d44:dark)
      if(b)strip(x-.045,x+.045,5.9,85.9,.58,.61,0x678299)
    }
    strip(0,len,86,90,0,.18,0x223749)
    for(let j=0;j<9;j++)strip(0,len,86+j*.45,86.12+j*.45,.18,.25,0x60737e)
    strip(0,len,89.8,90,.22,.43,nickel)
    if(i===1||i===3){w.gate(e,17);w.letters(e,'DBS',81.8,3.6,0xc01b30)}
  })
  w.plant(86,5)
  for(const z of [-12,12])w.box(0,z,13,3,86,87.3,0x697788)
  return w.finish()
}
function cmb(r,catalog){
  const w=yard(r,4.25)
  // Piecewise ruled crown. Vary each fin's length along the curved roofline,
  // not a single diagonal cutting a rectangular box.
  function sail(ring,lo,top,kind){
    const rim=[]
    w.sides(ring,(e,index)=>{
      const {len,p,strip}=e,n=Math.ceil(len/(kind===0?1.75:2.14))
      const front=kind===1&&index===1
      for(let j=0;j<n;j++){
        const x=j*len/n,y=(j+1)*len/n,a=p(x,0),b=p(y,0),h=top(a),k=top(b)
        rim.push(a)
        w.face([at(a,lo),at(a,h),at(b,k),at(b,lo)],kind===2?0x537986:0x426079,1,[j,j,j+1,j+1])
        strip(x-.105,x+.105,lo,h,0,.51,nickel)
        strip(x-.05,x+.05,lo,h,.51,.56,j%5===0?light:cream,j%5===0?2:0)
        w.face([at(p(x,.57),h-.7),at(p(x,.57),h),at(p(y,.57),k),at(p(y,.57),k-.7)],nickel)
        if(front&&j%4===0)strip(x-.15,x+.15,0,lo,0,.25,dark)
      }
      if(kind===0){
        for(const h of [12,27,68,110,153])strip(0,len,h,h+.57,0,.37,0x93a9b2)
        if(index===7){w.gate(e);w.letters(e,'CMB',62,3,0xc32d36)}
      }else if(kind===1){
        strip(0,len,lo,lo+1.1,0,.58,nickel)
        strip(0,len,10,11.1,0,.36,nickel)
        if(len>15)for(let j=0;j<4;j++){
          const a=j*len/4,b=(j+1)*len/4,h=j%2?27:11,k=j%2?11:27
          w.face([at(p(a,0),h),at(p(a,0),h+.82),at(p(b,0),k+.82),at(p(b,0),k)],nickel)
        }
      }else if(len>31)w.gate(e,12)
    })
    w.cap(rim,top,0x9daeb4)
    if(lo>0)w.cap(ring,lo,dark)
  }
  const z=p=>p[1]-r.xy[1]
  sail(w.plan(r),0,p=>208-53*Math.pow(Math.max(0,(z(p)+784.3528)/61.28),1.85),0)
  const wing=w.plan(catalog.get('w165985306'))
  sail(wing,27,p=>39+37*(1-((z(p)+727.5966)/122)**2),1)
  w.block(wing,9.45,10,0x65727b)
  w.block(wing,10,13.5,0x546e7a,1)
  w.block(wing,13.5,13.8,nickel)
  sail(w.plan(catalog.get('w165985308')),0,p=>37+12*(z(p)+845)/60,2)
  return w.finish()
}
function abc(r){
  const w=yard(r,4.3),ring=w.plan(r),p=[ring[0],ring[1],ring[4],ring[5]]
  w.block(p,0,214,0x54717b,1)
  w.sides(p,(e,i)=>{
    const {strip,len}=e, count=i%2?12:14
    for(let j=0;j<=count;j++){
      const x=j*len/count,major=j%3===0
      strip(x-.21,x+.21,0,218,0,.43,major?0xb5ab98:0x879297)
      strip(x-.085,x+.085,8,217,.43,.56,nickel)
      if(j<count){
        const mid=x+.5*len/count
        strip(mid-.046,mid+.046,8,214,0,.2,0x71868b)
      }
    }
    for(let j=0;j<48;j++){
      const h=8.9+j*4.3
      strip(0,len,h-.29,h+.23,0,.26,0x47565c)
      strip(0,len,h+.23,h+.35,0,.32,nickel)
    }
    for(const h of [8,55,111,167,214]){
      strip(0,len,h-1.75,h,0,.48,dark)
      for(let j=0;j<4;j++)strip(0,len,h-j*.42-.14,h-j*.42,.48,.56,0xa8a9a2)
      strip(0,len,h,h+.23,.47,.6,light,2)
    }
    strip(0,len,214.2,218,0,.29,0x899ba4,1)
    strip(0,len,217.5,218,.29,.56,nickel)
    if(i%2===0){w.gate(e,19);w.letters(e,'ABC',207.2,4.6,0x00866d)}
    for(let j=0;j<7;j++){
      const x=len*j/6
      if(i%2===0&&Math.abs(x-len/2)<10)continue
      strip(x-.52,x+.52,.02,7.9,.45,1.6,cream)
      strip(x-.6,x+.6,.02,.64,.4,1.72,0x57656a)
    }
  })
  w.plant(214,5)
  for(const s of [-1,1]){
    w.box(14*s,0,4.8,21,214,215.9,0x59686a)
    for(let i=-9;i<=9;i++)w.box(14*s,i,4.4,.19,215.9,216.1,nickel)
  }
  return w.finish()
}
export const northFinanceEntries=[
  {id:'w164905211',parts:[],name:'星展银行大厦',aliases:['DBS Bank Tower','DBS','上海星展银行大厦'],facadeNormal:[-.78,.625],height:90,source:'https://www.pdxzyh.cn/',build:dbs},
  {id:'w164971463',parts:['w165985306','w165985308'],name:'招商银行上海大厦',aliases:['招行上海大厦','China Merchants Bank Tower','招商银行大厦'],facadeNormal:[-.875,.484],height:208,heightSource:'documented',source:'https://www.siadr.com/projectdetails/5d9ef567e4d1cc0239a8f816/',build:cmb},
  {id:'w166126953',parts:[],name:'农银大厦',aliases:['农业银行大厦','中国农业银行大厦','ABC Tower','Agricultural Bank of China'],facadeNormal:[-.984,.18],height:218,heightSource:'documented',source:'https://www.jfdaily.com/sgh/detail?id=1756438',build:abc},
]
