// Physical finishes observed on the west-bank platforms. The wayfinding,
// gates, train stops and accessible envelopes remain in metro-station.js.
// No photographic textures, cloned interiors, lights or extra render passes.
const both=[-1,1],glass=0xf4f8fa,ink=0x262e33,silver=0xb4bcbc
// Wall, return, ceiling, platform wall, column face, column edge.
export const westFinish={
  people2:   [0xdeddd8,0xd0d5cb,0xb19b84,0xe4e3df,0xeaeae5,0x438574],
  east2:     [0xd6d7ce,0xb4c9c7,0xdedbd4,0xddd9cf,0x91bdb1,0x6b9f96],
  people8:   [0xdddcd7,0xb7b4a9,0xab947e,0xe6e5e0,0xeaeae6,0x70848a],
  world8:    [0xc5d8e4,0xaabfcb,0xe2e6eb,0xc2d5e1,0x92a4c1,0xe0e6eb],
  tiantong10:[0xe4e4e0,0xc7cfca,0xcbd2d5,0xe5e6e3,0xedeeeb,0xb8c5c9],
  east10:    [0xffcfb8,0xdba07f,0xc9ced0,0xffd0b9,0xe96e31,0x9f4324],
  garden10:  [0xe8e4dc,0xd2c8b3,0xc4c9ce,0xe5e3de,0xc32928,0x85191a],
  world14:   [0xc4c9ca,0xa4aeb2,0xe1e4e4,0xa7afb4,0xc6cacc,0xe8ebeb]
}
const hue=a=>Number.parseInt(a.color.slice(1),16)
const hex=n=>'#'+n.toString(16).padStart(6,'0')
const oldLine=a=>a.theme==='people8'||a.line===2

// Brush-letter frieze / Dashijie's distinct inset typographic maroon seal.
// One slot in the existing 1024px station atlas, shared on both wall returns.
export function westName(b,a){
  if(!westFinish[a.theme])return null
  const seal=a.theme==='world14'
  return b.plate('wall lettering',554,162,(g,text)=>{
    g.fillStyle=seal?'#753531':hex(westFinish[a.theme][3])
    g.fillRect(0,0,554,162)
    if(seal){
      g.fillStyle='#41241f70'
      for(let j=0;j<18;j++){
        g.fillRect(0,9*j,554,1)
        for(let x=(j%2)*11;x<554;x+=22)g.fillRect(x,9*j,1,9)
      }
      g.lineWidth=5;g.strokeStyle='#f3e7cd'
      g.beginPath();g.roundRect(8,8,538,146,24);g.stroke()
      g.lineWidth=1.4;g.beginPath();g.roundRect(15,15,524,132,18);g.stroke()
    }else{
      const gloss=g.createLinearGradient(0,0,35,162)
      gloss.addColorStop(0,'#00000012');gloss.addColorStop(.22,'#ffffff16')
      gloss.addColorStop(.28,'#ffffff66');gloss.addColorStop(.51,'#ffffff00')
      gloss.addColorStop(1,'#00000007');g.fillStyle=gloss;g.fillRect(0,0,554,162)
      for(let i=0;i<3;i++){
        g.fillStyle='#272c3226';g.fillRect(138+i*139,0,1,162)
      }
    }
    const color=seal?'#fff2d8':'#181d24'
    g.font='600 88px "STKaiti","Kaiti SC",KaiTi,"Songti SC",serif'
    g.fillStyle=color;g.fillText(a.name.split('').join(' '),277,65,470)
    text(a.en,277,124,25,color,520,456)
  })
}

function roundColumn(b,a,x,f,s,h){
  const {quad}=b,[,,,,face,trim]=westFinish[a.theme]
  const mosaic=a.theme==='east2'&&f===6,sections=28,R=.545
  const point=(j,y,r)=>{
    const rad=2*Math.PI*j/sections
    return [x+r*Math.cos(rad),f+y,s+r*Math.sin(rad)]
  }
  const band=(y,Y,r,R,color,faceted=false)=>{
    const k=i=>.78+.17*Math.cos(i*2*Math.PI/sections+.6)+.22*Math.cos(i*2*Math.PI/sections)**14
    for(let j=0;j<sections;j++){
      const A=point(j,y,r),B=point(j+1,y,r),C=point(j+1,Y,R),D=point(j,Y,R)
      const v=k(j),u=k(j+1)
      if(faceted){
        const palette=[0xc99051,0x156b79,0x73b7bf,0x745854,0xddbf89,0x43837c]
        const m=Math.round(y*7)
        quad(A,B,D,D,palette[(m+j)%6],[v,u,u,u])
        quad(B,C,D,D,palette[(m+2+j*5)%6],[v,u,v,v])
        quad(A,point(j+.15,y,r+.006),point(j+.15,Y,R+.006),D,0xc2a269)
      }else quad(A,B,C,D,color,[v*.96,u*.96,u,v])
    }
  }
  band(0,.16,R+.018,R+.018,0x393d40)
  band(.16,.19,R+.019,R,silver)
  const end=mosaic?h-1.06:h-.34
  band(.19,end,R,R,face)
  for(let j=1;j<4;j++){
    const y=.19+(end-.19)*j/4
    band(y,y+.012,R+.003,R+.003,0x808684)
  }
  if(mosaic){
    for(let j=0;j<sections;j+=2){
      quad(point(j,.19,R+.004),point(j+.13,.19,R+.004),point(j+.13,end,R+.004),point(j,end,R+.004),trim)
    }
    band(end,end+.13,R,.62,0x447b75)
    band(end+.13,end+.165,.62,.67,0xe2bd79)
    band(end+.165,end+.38,.67,.89,trim,true)
    band(end+.38,end+.62,.89,1.28,trim,true)
    band(end+.62,end+.67,1.28,1.32,0xe6ca8a)
    band(end+.67,h,1.32,1.39,0xdfe3d9)
  }else{
    for(const [y,Y,c] of [[end,end+.08,trim],[end+.08,end+.11,face],[end+.11,h,trim]])
      band(y,Y,R+.017,R+.017,c)
  }
}

function rectangularColumn(b,a,x,f,s,h){
  const {box,quad}=b,[,,,,face,trim]=westFinish[a.theme]
  const flare=a.theme==='world14',boot=.18
  box(x,f+boot/2,s,1.128,boot,1.18,ink)
  box(x,f+boot,s,1.123,.029,1.175,silver)
  box(x,f+(h+boot)/2,s,1.07,h-boot,1.13,face)
  for(const d of both){
    box(x+d*.535,f+(h+boot)/2,s,.026,h-boot,1.128,trim)
    for(const q of both){
      box(x+d*.521,f+(h+boot)/2,s+q*.566,.026,h-boot,.016,silver)
      // The long slim highlights belong to the enamel panels, not luminous trim.
      const z=s+q*.567
      quad([x+d*.446,f+.25,z],[x+d*.472,f+.25,z],[x+d*.472,f+h-.42,z],[x+d*.446,f+h-.42,z],face,[.84,.97,1.43,1.21])
    }
    if(flare){
      for(let j=0;j<9;j++){
        const p=(i,e)=>{
          const r=i*Math.PI/18
          return [x+d*(.545+.66*(1-Math.cos(r))),f+h-.978+.66*Math.sin(r),s+e]
        }
        quad(p(j,-.566),p(j+1,-.566),p(j+1,.566),p(j,.566),trim,.96-j*.024)
        for(const q of both){
          const A=p(j,q*.565),D=p(j+1,q*.565)
          quad(A,D,[D[0],f+h,q*.565+s],[A[0],f+h,q*.565+s],face,[.91,.92,.82,.83])
        }
      }
    }
  }
  for(let y=.87;y<h-.17;y+=.67)box(x,f+y,s,1.094,.009,1.137,trim)
  if(!flare)box(x,f+h-.285,s,1.10,.38,1.15,ink)
}

export function westPier(b,a,t,x,s,hall=false){
  const f=hall?6:0,h=hall?4.05:3.84
  if(oldLine(a))roundColumn(b,a,x,f,s,h)
  else rectangularColumn(b,a,x,f,s,h)
  // End caps, line badge and illuminated emergency direction panel.
  const yy=f+(hall?.48:1.67)
  for(const d of both){
    const w=hall?.35:.72,z=s+d*.584
    b.box(x,yy,z,w+.025,hall?.18:.277,.073,hall?0x206447:ink)
    if(!hall){
      b.label(t.door,x,yy,z+d*.041,w,.218,d>0?Math.PI:0)
      b.box(x,yy-.137,z+d*.04,w,.023,.006,hue(a))
    }else{
      b.box(x,yy,z+d*.039,.206,.026,.009,0xd3f9d8,'lit')
      b.quad([x-.102,yy-.045,z+d*.047],[x-.153,yy,z+d*.047],[x-.102,yy+.045,z+d*.047],[x-.102,yy+.045,z+d*.047],0xd3f9d8,1,'lit')
    }
  }
}

// Coordinate the same ceiling system in both halls without rotating the
// movement space: x across the concourse; s across the platform.
function ceiling(b,a,hall){
  const H=hall?10.04:3.83,D=hall?8:7.9,L=hall?10.96:21.29
  const P=(u,v,drop)=>hall?[u,H-drop,35+v]:[v,H-drop,66+u]
  const slab=(u,v,drop,w,l,h,c,k)=>b.box(...P(u,v,drop),hall?w:l,h,hall?l:w,c,k)
  const lit=(u,d,w,c=glass)=>slab(u,0,d,w,L*2,.035,c,'lit')
  const strip=(u,d,w,c)=>slab(u,0,d,w,L*2,.053,c)
  const face=(u,v,d,w,l,c,tint=1,k)=>b.quad(P(u,v,d),P(u+w,v,d),P(u+w,v+l,d),P(u,v+l,d),c,tint,k)
  const spots=(u,d,spacing=2.2)=>{
    for(let v=-L+.80;v<L-.12;v+=spacing){
      const at=(t,r=.094,z=.018)=>P(u+r*Math.cos(t*Math.PI/6),v+r*Math.sin(t*Math.PI/6),d+z)
      for(let j=0;j<12;j++){
        b.quad(at(j,.123),at(j+1,.123),at(j+1,.089,.021),at(j,.089,.021),ink)
        b.quad(at(j,.088,.023),at(j+1,.088,.023),P(u,v,d+.023),P(u,v,d+.023),0xfffef1,1,'lit')
      }
    }
  }
  const joints=(u,w,d,spacing)=>{
    for(let v=-L+.4;v<L;v+=spacing)face(u,v,d,w,.014,0x636d71)
  }
  const chevrons=(u,d)=>{
    for(let v=-L+.04;v<L-2.12;v+=2.12){
      const A=P(u-1.055,v,d),C=P(u+1.055,v+2.12,d)
      b.tube(A,C,.068,0x687379,5)
      b.tube(P(u-1.055,v+2.12,d+.008),P(u+1.055,v,d+.008),.068,0x687379,5)
    }
    for(const k of both)strip(u+k*1.06,d,.116,0xa4aeb0)
  }
  const [,,finish]=westFinish[a.theme]
  switch(a.theme){
    case 'people2':{
      // 1990s warm slats with deep black vents and rectangular lay-in lights.
      for(let i=-41;i<=41;i++)slab(i*.188,0,.16,.142,L*2,.25,i%4?finish:0xc0ad95)
      for(const u of [-6.5,-2.19,2.19,6.5]){
        for(let v=-L+1.64;v<L;v+=3.67){
          const w=hall?1.64:1.92
          slab(u,v,.294,1.18,w,.048,0x666465)
          slab(u,v,.325,1.07,w-.11,.018,0xfff7e2,'lit')
          slab(u,v+1.304,.298,.65,.56,.036,ink)
          for(let i=-3;i<=3;i++)face(u-.301,v+1.293+i*.074,.328,.602,.019,silver)
        }
      }
      break
    }
    case 'east2':{
      if(hall){
        // A pale barrel canopy between jewel capitals. All segments open
        // towards the viewer, including the blue-grey shadow on the returns.
        const y=x=>.056+.52*(Math.abs(x)/7.95)**2.24
        for(let k=-29;k<29;k++){
          const u=k*D/29,U=u+D/29-.009
          b.quad(P(u,-L,y(u)),P(U,-L,y(U)),P(U,L,y(U)),P(u,L,y(u)),0xe2e5dc,[.94,1.1,1.1,.94])
          for(let v=-L+1;v<L-.32;v+=3.05){
            const at=(x,V)=>P(x,V,y(x)+.049)
            b.quad(at(u,v),at(U,v),at(U,v+.086),at(u,v+.086),0xb1b9b7)
          }
        }
        for(const q of both){
          for(const u of [1.5,3.35,7.13])spots(q*u,y(u)+.052,1.78)
          lit(q*4.03,.232,.104,0xfff9da)
        }
      }else{
        for(let i=-43;i<15;i++)slab(.183*i,0,.142,.139,L*2,.25,0xe2e6e2)
        for(const u of [3.86,5.99]){
          for(let i=-6;i<=6;i++)strip(u+i*.155,.028,.098,0x515c64)
          chevrons(u,.168);spots(u,.252)
        }
        for(const u of [-5.8,-2.56,1.28])lit(u,.31,.23)
        lit(7.25,.312,.133,0xecfff0)
      }
      break
    }
    case 'people8':{
      // Wave-cut brushed aluminium blades sweep out from the central
      // service band. The width and camber vary, not the lighting budget.
      for(let j=-53;j<=53;j++)strip(j*.147,.069,.103,j%5===0?0xc2ae92:finish)
      for(const q of both){
        for(let j=0;j<8;j++){
          const off=.92+j*.887
          const f=v=>q*(off+.414*Math.sin(v*.164+j*.47)+.182*Math.sin(v*.43))
          for(let n=0;n<32;n++){
            const v=L*(n/16-1),V=v+L/16
            const A=P(f(v),v,.28),B=P(f(V),V,.28)
            b.quad(A,B,P(f(V)+q*.223,V,.28),P(f(v)+q*.223,v,.28),0xe6e6e0,[1.09,1,.87,.98])
            b.quad(A,B,P(f(V),V,.085),P(f(v),v,.085),0xc7c4bb,[.91,.92,.61,.61])
            if(j%3===0)b.quad(A,B,P(f(V)-q*.111,V,.28),P(f(v)-q*.111,v,.28),0xfff9eb,1,'lit')
          }
        }
      }
      strip(0,.196,.837,ink);spots(0,.243)
      break
    }
    case 'world8':{
      for(let j=-8;j<=8;j++)strip(.913*j,.174,.899,j%3===0?0xd5dce3:finish)
      joints(-7.7,15.4,.205,1.403)
      for(const q of both){
        for(const u of [1.824,4.565])spots(q*u,.207)
        strip(q*6.41,.221,.546,silver)
        lit(q*6.41,.263,.43,0xf4fbff)
        for(let j=0;j<4;j++)strip(q*(7.01+j*.1),.226,.047,0x626d72)
      }
      break
    }
    case 'tiantong10':{
      for(let i=-10;i<=10;i++)slab(i*.181,0,.159,.087,L*2,.239,0x7c878b)
      for(const q of both){
        lit(q*1.96,.288,.171)
        for(let j=0;j<5;j++){
          const u=2.697+j*1.161,d=.171+Math.abs(j-2)*.074
          strip(q*u,d,1.155,j%2===0?finish:0xeaebea)
          strip(q*(u-.578),d-.024,.016,0x434c4e)
          joints(q*u-.571,1.14,d+.03,1.524)
          if(j===1||j===3)spots(q*u,d+.038)
        }
      }
      break
    }
    case 'east10':{
      for(let j=-29;j<=29;j++)slab(j*.167,0,.144,.061,L*2,.216,0x6b7175)
      for(const q of both){
        for(const j of [1.93,4.91])lit(q*j,.294,.206,0xfff9ee)
        strip(q*6.475,.192,2.883,finish)
        joints(q*6.475-1.421,2.844,.224,1.16)
        spots(q*6.6,.229,1.62)
        strip(q*7.551,.277,.054,0x999898)
      }
      break
    }
    case 'garden10':{
      for(let j=-5;j<=5;j++)strip(j*1.417,.154,1.402,finish)
      joints(-7.75,15.5,.183,1.426)
      for(let j=-12;j<=12;j++)strip(j*.108,.224,.028,0x40484b)
      for(let v=-L;v<L;v+=.137)face(-1.35,v,.256,2.7,.023,ink)
      for(const q of both){
        strip(q*3.42,.210,.574,ink)
        spots(q*3.42,.247,1.72)
        lit(q*5.99,.229,.372)
        for(let v=-L+.71;v<L;v+=1.426){
          slab(q*2.132,v,.206,.65,.814,.024,0x4a5055)
          for(let j=-3;j<=3;j++)face(q*2.132-.315,v-.327+j*.098,.223,.625,.043,silver)
        }
      }
      for(let v=-L+.72;v<L;v+=2.852)slab(0,v,.282,1.03,.83,.033,0xfffbf2,'lit')
      break
    }
    case 'world14':{
      // A broad floating light tray suspended in a dark mechanical well.
      for(let j=-9;j<=9;j++)strip(j*.244,.109,.088,0x4b5257)
      for(let v=-L+.43;v<L;v+=1.224)face(-2.13,v,.16,4.26,.104,0x212a33)
      strip(0,.206,1.364,0x81888d);lit(0,.277,1.16)
      for(const q of both){
        for(let i=0;i<4;i++){
          const u=2.961+i*1.441,d=.199+.026*i
          strip(q*u,d,1.43,i%2?finish:0xdadede)
          joints(q*u-.714,1.428,d+.029,1.69)
        }
        for(let j=0;j<5;j++)strip(q*(4.38+j*.077),.296,.05,0x5e676e)
        lit(q*5.803,.334,.791,0xf2f8ff)
        spots(q*3.66,.279,3.38)
      }
      break
    }
  }
}
export function westHall(b,a,t){
  ceiling(b,a,true)
  const {box}=b,green=a.theme==='people2'
  for(const q of both){
    for(const y of [6.87,7.65,8.43,9.21])box(q*7.91,y,35,.017,.013,21.89,0x758387)
    box(q*7.891,8.725,35,.027,.119,21.89,hue(a))
    box(q*7.892,8.881,35,.026,.026,21.89,hue(a))
    for(const s of [33.71,42.36]){
      const x=q*7.813
      box(x,7.716,s,.134,1.97,3.348,ink)
      box(x-q*.071,8.708,s,.05,.047,3.309,0xeff2e9,'lit')
      const poster=(s<38)===(q>0)
      b.label(poster?t.work:t.map,x-q*.081,7.716,s,3.227,1.831,-q*Math.PI/2)
    }
    if(green&&q===1){
      for(const s of [26.31,36.46,43.04])box(0,6.004,s,15.73,.007,.185,0x53585b)
    }
  }
}

export function westPlatform(b,a,t){
  ceiling(b,a,false)
  const {box,label,quad}=b,seal=a.theme==='world14'
  for(const q of both){
    footwall(b,a,t,q)
    for(const y of [.82,1.43,2.04,2.65,3.261])box(q*12.59,y,58.187,18.21,.012,.024,0x838788)
    if(!seal){
      box(q*12.59,2.892,58.201,18.22,.095,.023,hue(a))
      box(q*12.59,3.02,58.201,18.22,.024,.022,hue(a))
    }else{
      for(let j=0;j<12;j++)box(q*12.48,2.944+j*.044,58.205,17.87,.021,.026,0x515a63)
      box(q*12.52,1.73,58.256,5.06,1.50,.132,0x6c5550)
    }
    // Continuous fascia above the same screen doors / black expansion gap.
    box(q*12.54,.208,58.239,18.23,.048,.045,silver)
    label(t.lettering,q*12.52,1.73,seal?58.338:58.217,5.01,1.466,Math.PI)
    if(!oldLine(a)){
      box(q*10.51,.008,70.34,20.94,.013,.242,0xbba25d)
      for(let j=-1;j<=1;j++)
        box(q*10.51,.017,70.34+j*.069,20.94,.005,.024,0xe2bf67)
    }
    for(let i=0;i<10;i++){
      const x=q*(i*2.1+1.075)
      quad([x-.78,.022,72.17],[x+.78,.022,72.17],[x+.686,.022,72.23],[x-.686,.022,72.23],0x595c55)
    }
  }
}

// Original travel posters, not downloaded photography. Each local motif
// reuses the station atlas instead of a separate texture or material.
export function westPoster(g,text,a){
  const day=a.line===2||a.line===14,cream=day?'#243e59':'#f1e2ca'
  const [sky,haze,sun,near,far]=day?
    ['#a7d6dc','#fae4bb','#e06f48','#234257','#6e999e']:
    ['#183452','#736282','#ffdfae','#162840','#494b70']
  const wash=g.createLinearGradient(0,0,0,225)
  wash.addColorStop(0,sky);wash.addColorStop(1,haze)
  g.fillStyle=wash;g.fillRect(0,0,420,236)
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  const shape=(c,pts)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(...pts[0])
    for(let j=1;j<pts.length;j++)g.lineTo(...pts[j])
    g.closePath();g.fill()
  }
  const tower=(x,h,w,dx=8,c=near)=>{
    rect(x,209-h,w,h,c)
    for(let i=x+4;i<x+w-3;i+=dx)
      for(let y=216-h;y<200;y+=9)rect(i,y,dx*.56,4,(i+y)%3===0?sun:haze)
  }
  const stepped=(x,h,w)=>{
    for(let i=0;i<4;i++)tower(x+i*.095*w,h+i*12,w*(1-.19*i))
    rect(x+w*.49,209-h-54,2,30,near)
  }
  circle(326,65,39,sun)
  for(let k=0;k<19;k++)tower(k*24,28+((k*41+a.i*3)%57),27,10,far)
  if(a.name==='豫园'){
    for(let j=0;j<3;j++){
      const y=175-j*41,w=141-j*33
      for(let k=-2;k<=2;k++)rect(262+k*w*.345,y,6,43,near)
      shape(near,[[262-w,y-22],[262-w*.69,y-12],[262,y-43],[262+w*.69,y-12],[262+w,y-22],[262+w*.83,y+6],[262-w*.83,y+6]])
      rect(262-w*.81,y-2,w*1.62,2,sun)
    }
    rect(261,31,3,33,near)
    for(const [x,y] of [[73,149],[39,166],[105,166],[76,172]])circle(x,y,31,near)
  }else if(a.name==='天潼路'){
    stepped(311,82,67)
    rect(0,179,420,34,near)
    for(let i=0;i<2;i++){
      const x=18+i*193
      rect(x,117,183,6,near)
      for(let j=0;j<6;j++){
        const u=x+j*30
        rect(u,121,4,59,near)
        shape(near,[[u,121],[u+4,121],[u+32,178],[u+27,178]])
        shape(near,[[u+27,121],[u+32,121],[u+4,178],[u,178]])
      }
    }
    for(let i=0;i<23;i++)rect(17*(i%19)+6,182+(i*13)%27,22,2,haze)
  }else if(a.name==='大世界'){
    for(let i=0;i<5;i++)tower(133+i*48,62+Math.min(i,4-i)*14,46,10)
    for(let i=0;i<4;i++){
      const y=112-i*22,w=70-i*11
      rect(256-w*.5,y,w,7,near)
      for(let k=-2;k<=2;k++)rect(254+k*w*.19,y-17,4,18,near)
    }
    circle(256,28,13,near);rect(254,6,3,20,near)
  }else if(a.name==='南京东路'){
    stepped(184,86,98);tower(309,75,92);tower(202,97,34)
    for(const [x,y,tag] of [[115,103,'申城'],[272,61,'南京路'],[362,88,'百货']]){
      rect(x,y,26,84,day?'#b45436':'#9d3442')
      for(let j=0;j<tag.length;j++)text(tag[j],x+13,y+15+j*24,18,'#fff0d1')
    }
  }else{
    stepped(217,129,78);tower(143,66,89);tower(302,92,62);circle(332,90,18,near)
    circle(332,90,13,haze);rect(331,81,2,10,near);rect(331,89,8,2,near)
  }
  text(a.name.split('').join(' '),104,47,31,cream,660,174)
  text(a.en.toUpperCase(),104,79,13,cream,520,174)
  rect(0,206,420,30,'#172f40');rect(18,221,100,3,a.color)
  text('上海   /   SHANGHAI     ·     '+String(a.line).padStart(2,'0'),271,221,13,'#f6e8cc',500)
}
function footwall(b,a,t,sign){
  const {box,label}=b,x=sign*21.148,angle=-sign*Math.PI/2
  // Tile returns, kick plate and non-public access cabinets. Do not put
  // way-out arrows here: only the central stair is a navigable way out.
  for(let j=0;j<13;j++)box(x,1.823,58.486+j*1.239,.062,3.59,.015,0x72777b)
  for(let j=0;j<5;j++)box(x,.605*(j+1),66,.041,.011,15.21,0x888986)
  box(x,.122,66,.101,.231,15.731,ink)
  box(x,2.823,66,.113,.121,15.704,hue(a))
  box(x-sign*.063,1.838,66,.13,2.131,3.66,ink)
  label(t.work,x-sign*.142,1.837,66,3.48,1.965,angle)
  for(const z of [61.7,70.42]){
    box(x-sign*.033,1.24,z,.11,2.436,1.582,0x495258)
    for(const k of both){
      box(x-sign*.101,1.23,z+k*.376,.073,2.357,.726,0x8e9a9d)
      box(x-sign*.159,1.04,z+k*.08,.041,.244,.034,silver)
      for(let i=0;i<8;i++)box(x-sign*.153,.238+i*.042,z+k*.376,.017,.018,.585,ink)
    }
    box(x-sign*.122,2.57,z,.035,.131,.523,0xfdf7ec,'lit')
  }
}
