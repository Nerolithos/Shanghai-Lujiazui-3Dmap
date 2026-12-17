// Public places. All dimensions in metres. Decorative fields, roof pitches and
// mechanical fixtures are visual interpretations; see the links in catalog.js.
import {TAU, WALL, GLASS, GEM, METAL, TILE, BRICK, SCREEN, LAMP, LIGHT,
  rect, radial, local, xyz, mix, loop} from './fabric.js'
const {sin,cos,PI,hypot}=Math
const steel=0x87969b,pearl=0xe2e5df,graphite=0x35434b,iron=0x526269,ink=0x233137
const brass=0xc48a51,red=0xbb362b,cream=0xffe8b6,teal=0x07877f,blue=0x123e64
function rounded(w,d,r){
  const p=[]
  for(let i=0;i<4;i++)for(let j=0;j<=5;j++){
    const a=PI/2*(i+j/5)
    p.push([(i===0||i===3?1:-1)*(w/2-r)+r*cos(a),(i<2?1:-1)*(d/2-r)+r*sin(a)])
  }
  return p
}
// Wrap a specified number of equal-pitch elements around a curved rail.
function wrap(poly,n,fn){
  const lengths=poly.map(([x,z],i)=>{
    const [u,v]=poly[(i+1)%poly.length]
    return hypot(u-x,v-z)
  })
  const step=lengths.reduce((a,b)=>a+b,0)/n
  let t=step/2,j=0
  loop(poly,(a,b,i)=>{
    while(t<lengths[i]){
      const p=mix(a,b,t/lengths[i])
      fn(p,Math.atan2(b[1]-a[1],a[0]-b[0]),j++,step)
      t+=step
    }
    t-=lengths[i]
  })
}
export function fosun(A,r){
  const {frame,prism,skin,bar,box,panel,detail,sign}=A
  frame(-.65,.1,.545,()=>{
    const band=(offset=0)=>rounded(39+offset,35.7+offset,4.35+offset/2)
    prism(band(-8),.03,24.3,ink,GEM,4.4,0,1.1)
    prism(band(-3.4),8.7,24.5,0x493033,GEM,5.15,8.7,1.05)
    // Stacked bronze auditorium and recessed piano nobile.
    for(let i=0;i<6;i++){
      const q=band(-8+i*.98),y=5.2+i*.62
      skin(q,band(-7.1+i*.98),y,y+.14,0x633c27,METAL)
      skin(band(-7.1+i*.98),band(-7.1+i*.98),y+.14,y+.62,brass,METAL)
    }
    prism(band(-1),23.65,26,0x4d3633,METAL,1,0,1,iron)
    for(const y of [23.72,25.02])skin(band(.24),band(.24),y,y+.96,0xb8855c,METAL)
    // Bamboo tassels: 225 hangers per rail, three offset phases, outer
    // curtain retains a bronze folded silhouette even with detail disabled.
    for(let k=0;k<3;k++)wrap(band(-k*.92),225,([x,z],a,j,d)=>{
      const t=TAU*j/225
      const bottom=13.1+5.4*sin(t*2+.83+k*.46)+.84*sin(4*t-.3+k*.18)
      const make=()=>frame(x,z,a,()=>{
        const w=d*.31
        for(const s of [-1,1])A.face(s===1?0xa36539:0xe0b17a,METAL,
          [[0,bottom,.13],[s*w,bottom,0],[s*w,23.71,0],[0,23.71,.13]])
      })
      if(!k)make();else detail(make)
      detail(()=>frame(x,z,a,()=>{
        panel(0,.132,d*.10,bottom+.1,23.65,0xedbc76,LAMP)
        panel(0,.139,d*.53,bottom,bottom+.11,0x662b22)
        if(!k)for(let i=1;i<5;i++){
          const y=bottom+(23.65-bottom)*i/5
          panel(0,.14,d*.54,y,y+.074,0x7d4830,METAL)
        }
      }))
    })
    detail(()=>{
      A.walls(band(-8),w=>{
        if(w<3)return
        for(let i=0;i<Math.floor(w);i++)box(i-w/2+.5,0,.065,.17,.05,5.25,iron,METAL)
        for(const y of [.24,3.65,4.75])box(0,0,w,.19,y,y+.081,brass,METAL)
      })
      for(let i=-4;i<=4;i++)box(i*2.95,0,2.7,14.6,25.98,26.13,0x627175,GEM)
      box(0,13.99,12,.26,3.72,4.64,ink)
      for(const x of [-3.6,-1.8,0,1.8,3.6])box(x,14.03,.094,.22,.09,3.71,brass,METAL)
      for(const x of [-1.97,-1.63,1.63,1.97])bar([x,1.09,14.24],[x,2.24,14.24],.044,brass,METAL)
      box(0,14.41,11.4,1.59,3.43,3.61,0x996435,METAL)
      box(0,15.16,10.98,.072,3.46,3.52,cream,LAMP)
      for(let i=0;i<6;i++)skin(band(-7.04+i*.98),band(-7.04+i*.98),5.32+i*.62,5.412+i*.62,0x43281d,METAL)
      sign('复 星 艺 术 中 心',0,14.14,7.8,3.83,4.53)
    })
  })
}

function fish(A,x,y,z,w,c){
  const p=(u,s,m)=>[x+w*(u-.5),y+s*w*.135*sin(PI*u)+m*w*.04,z]
  for(const side of [-1,1])for(let i=0;i<7;i++){
    const a=i*.2,b=(i+1)*.2
    A.face(c,METAL,[p(a,side,-1),p(a,side,1),p(b,side,1),p(b,side,-1)])
  }
}
export function aquarium(A,r){
  const {frame,box,panel,cyl,sign,detail,bar}=A
  frame(0,0,.686,()=>{
    box(0,0,58.8,58.8,.04,5.15,0xb5aca0,TILE,4.2,1.32)
    // A folded silver wedge rises above the recessed shopfronts. The two
    // highest signed elevations meet at a point, not at a central pyramid.
    const corners=rect(0,0,64.5,64).map((p,i)=>xyz(p,[10,10,22.5,10][i]))
    for(const i of [1,3])A.face(0xabb9bc,METAL,[corners[0],corners[2],corners[i]])
    A.walls(rect(0,0,64.5,64),(w,i)=>{
      const a=corners[(i+1)%4][1],b=corners[i][1]
      const lo=5.01
      A.face(0xc6d1cf,TILE,[[-w/2,lo,0],[w/2,lo,0],[w/2,b,0],[-w/2,a,0]],
        [0,0,w/2,0,w/2,(b-lo)/.42,0,(a-lo)/.42])
      box(0,-1.7,w,3.48,4.74,5.28,steel,METAL)
      const s=i===1?-1:1
      const t=u=>[w*(u-.5),a+(b-a)*u,0]
      bar(t(0),t(1),.11,pearl)
      if(i!==1&&i!==2)return
      sign('上海海洋水族馆',s*17,.105,12.5,14.3,15.85,0x145a55)
      sign('SHANGHAI OCEAN AQUARIUM',s*17,.105,12.5,13.6,14.23,blue)
      fish(A,s*17,17,.18,4.3,blue)
      // Shoals undulate across the two faces on either side of the prow.
      for(let k=0;k<2;k++)for(let j=0;j<14;j++){
        const u=j+(k?.45:0),x=s*(29-3.55*u)
        const y=9.15-.153*u+.85*cos(.55*u)+k*1.13
        const body=()=>fish(A,x,y,.18,2.05+.37*sin(j),((j+k)%3)?teal:blue)
        if(!k)body();else detail(body)
      }
      detail(()=>{
        for(let j=1;j<32;j++){
          const [x,y]=t(j/32);panel(x,.023,.037,5.28,y,steel)
        }
        for(let j=1;5.28+1.4*j<22.5;j++){
          const h=5.28+j*1.4,t=Math.max(0,(h-10)/12.5)
          panel(s*w*t/2,.028,w*(1-t),h,h+.041,steel)
        }
        panel(0,-2.54,29.4,.2,4.74,0x28494e,WALL,1.36,4.5)
        for(let j=-2;j<=2;j++){
          const x=5.8*j
          cyl(x,1.48,.57,.04,4.72,i===1?0x1881a9:red,METAL,14)
          for(const y of [.08,2.88,4.35])cyl(x,1.48,.59,y,y+.13,0xf2c75d,METAL,14)
        }
        for(let j=-10;j<=10;j++)box(1.5*j,.55,.09,6.42,4.33,4.62,steel,METAL)
        A.transparent(()=>box(0,.55,30.3,6.45,4.62,4.7,0x70bbb2,GEM))
        box(0,3.74,30.4,.16,4.46,4.74,pearl,METAL)
        for(const x of [-22,22]){
          box(x,-2.48,8,.48,.6,4.3,blue)
          fish(A,x,2.43,-2.19,3.9,0x62babb)
        }
      })
    })
    detail(()=>{
      for(let i=1;i<24;i++){
        const p=mix(corners[0],corners[2],i/24)
        for(const j of [1,3])bar(mix(corners[0],corners[j],i/24),p,.064,steel)
      }
    })
  })
}

export function ifc(A,r){
  const {frame,prism,walls,sign,panel,box,bar,detail}=A
  const ring=local(r)
  // Shop podium and the separate nine-storey horseshoe (OSM w164968677).
  const lantern=[[-9.1,-25.9],[-12.7,-23.1],[-11.4,-18],[-6.1,-18.1],[-4.5,-13.7],[-7.8,-10.9],[-3.9,-1.8],[5.5,1.8],[14.2,2.3],[25.2,-1.3],[31.8,-8.9],[26.5,-10.7],[25.9,-15.5],[30.3,-17.5],[44.6,-39.4],[51,-38.6],[61,-34.6],[61.7,-23.7],[58.9,-20.3],[59.1,-11.4],[42.6,6.9],[43,21.9],[33.9,35.4],[24.2,38.4],[14.5,36.4],[7.8,31.8],[-4.5,28],[-13.7,28.7],[-22.8,6.9],[-33.1,2.3],[-41.2,-7.1],[-42.5,-15],[-42.8,-22.9],[-30.6,-29.3],[-21.1,-37.4],[-12.4,-32.3]]
  prism(ring,.05,32.9,0x65828a,WALL,4.7,0,2.34,0xa9afad)
  prism(lantern,32.88,42.3,0x81a2ac,GLASS,4.7,32.9,2.35,0x9fabad)
  walls(lantern,w=>{
    box(0,0,w,.44,41.9,42.38,pearl,METAL)
    detail(()=>{
      for(let x=-w/2;x<w/2;x+=1.68)box(x,.065,.096,.22,33,41.96,steel,METAL)
      box(0,.05,w,.24,37.5,37.72,pearl)
    })
  })
  // Station exit on the east face is left flush at grade. Origami glass
  // alternates warm zinc & celadon on the bridge approaches and plaza.
  const panes=[0x8aafb7,0xb1c7c3,0x9cb8bb,0x779ba5],stone=[0xc8afa3,0xe5d0ba,0xe2d5cb]
  walls(ring,(w,i)=>{
    const jewel=i<11||i>28||i===15||i===16||i===17
    const n=Math.max(1,Math.round(w/(jewel?3.18:5.4))),d=w/n
    panel(0,.033,w,0,8.85,0x3d515c,GEM,1.4,4.5)
    box(0,0,w,.55,8.72,9.05,steel,METAL)
    box(0,0,w,.74,32.2,32.99,pearl,METAL)
    if(jewel){
      const rows=[.48,6.1,11.6,17.2,22.7,28.35,32.1]
      const h=[.19,.8,1.36,1.88,1.49,.88,.15]
      if(i>=15&&i<=17){rows[0]=6.4;rows[1]=8.25}
      for(const s of [-1,1]){
        const x=s*w/2
        for(let k=0;k<6;k++)A.face(steel,METAL,[[x,rows[k],0],[x,rows[k],h[k]],[x,rows[k+1],h[k+1]],[x,rows[k+1],0]])
      }
      for(let j=0;j<n;j++){
        const x=-w/2+d*j
        for(let k=0;k<6;k++){
          const a=[x,rows[k],h[k]],b=[x+d,rows[k],h[k]],c=[x+d,rows[k+1],h[k+1]],e=[x,rows[k+1],h[k+1]]
          const flip=(j+i)%2
          A.face(panes[(j+3*k+i)%4],METAL,flip?[a,b,e]:[a,b,c])
          A.face((j+2*k+i)%3===1?panes[(i+k)%4]:stone[(j+k)%3],METAL,flip?[b,c,e]:[a,c,e])
          detail(()=>{
            // Inlaid joints follow the fold; no round pipes per triangle.
            const seam=(p,q,dx,dy,col)=>{
              const lift=([x,y,z],s)=>[x+s*dx,y+s*dy,z+.028]
              A.face(col,METAL,[lift(p,-1),lift(q,-1),lift(q,1),lift(p,1)])
            }
            seam(a,e,.062,0,iron)
            seam(flip?b:a,flip?e:c,.049,0,steel)
            seam(a,b,0,.031,steel)
          })
        }
      }
    }else{
      panel(0,.046,w,9.12,27.4,0xb9b7aa,TILE,2.1,5.3)
      detail(()=>{
        for(let j=0;j<n;j++){
          const x=d*(j+.5)-w/2
          box(x-d/2,.15,.28,.51,9.1,32.2,pearl,METAL)
          panel(x,.089,d*.87,11.3,24.1,0x6a8189,WALL,1.1,6.4)
          panel(x,.098,d*.87,24.15,24.23,cream,LAMP)
        }
      })
    }
    if([5,6,9,19,27,29].includes(i)){
      const y=i===9?9.04:.08,z=jewel?1.9:.56
      box(0,z/2,Math.min(17,w*.88),z+.12,y,y+5.84,iron,METAL)
      panel(0,z+.09,Math.min(15,w*.82),y,y+5.23,ink,WALL,1.3,4.8)
      detail(()=>{
        box(0,z+1,Math.min(17,w*.88),2.64,y+5.38,y+5.7,pearl,METAL)
        for(let j=-3;j<=3;j++)box(j*1.42,z+.15,.085,.27,y,y+5.22,steel,METAL)
        box(0,z+.27,9,.57,y+5.8,y+7.46,ink)
        sign('ifc mall',0,z+.59,7.7,y+5.89,y+7.36)
      })
    }
  })
  // Curved forecourt opposite the glass drum; leave the tower corners
  // clear and keep each of the two storefronts tangent to the concavity.
  frame(-65.7,-64.7,-2.57,()=>{
    box(0,.46,16.4,2.46,.05,8.18,0x3c4b50,METAL)
    panel(0,1.72,15.74,.16,7.96,0x284552,WALL,1.27,4.01)
    box(0,2.15,17.06,3.14,6.31,6.67,pearl,METAL)
    box(0,1.12,16.43,1.44,6.65,9.05,graphite,METAL)
    sign('ifc mall',0,1.93,9.35,6.86,8.94)
    detail(()=>{
      for(let i=-6;i<=6;i++){
        box(i*1.26,1.74,.092,.17,.12,6.34,steel,METAL)
        box(i*1.26,2.49,.77,1.94,6.24,6.33,cream,LIGHT)
        for(const y of [1.35,3.66])panel(i*1.26,1.85,1.25,y,y+.043,brass,METAL)
      }
      for(const s of [-1,1]){
        box(8.03*s,1.32,.49,1.8,.08,9.01,steel,METAL)
        box(8.03*s,2.25,.065,.065,.14,8.97,cream,LAMP)
      }
    })
  })
  // The two level-9 m bridge landings meet corners, not the centre of a bay.
  for(const [x,z,a] of [[85.67,-18.64,1.24],[66.75,-54.56,2.8]]){
    frame(x,z,a,()=>{
      box(0,1,12.2,2.4,9,14.8,iron,METAL)
      panel(0,2.22,11,9.05,14.25,ink,GEM,1.4,5)
      box(0,2.6,13,3.88,14.6,14.99,pearl,METAL)
      box(0,1.68,12,1.23,15.01,17.75,0x9fb6b9,METAL)
      sign('ifc mall',1.4,2.33,7.6,15.55,17.25,0x4c3431)
      for(const s of [-1,1])for(let j=0;j<12;j++){
        const p=t=>[-4.95+t*.19,16.5+.45*s+.28*sin(t*TAU/12),2.36]
        bar(p(j),p(j+1),.157,0xc4212e,LAMP)
      }
      detail(()=>{
        for(let j=-3;j<=3;j++)box(j*1.32,2.31,.1,.16,9.08,14.22,steel)
        for(let j=-5;j<=5;j++)box(j*1.2,2.7,.74,3.54,14.53,14.63,cream,LIGHT)
      })
    })
  }
  detail(()=>{
    for(const [x,z,w,d] of [[-56,8,18,35],[5,-40,24,13],[33,60,12,10]]){
      box(x,z,w,d,32.86,33.25,iron)
      for(let k=0;k<6;k++)box(x+w*((k+.5)/6-.5),z,w/6-.36,d-.52,33.24,33.7,0x688994,GEM)
    }
  })
}

export function apple(A,r){
  const {frame,cyl,bar,skin,detail,transparent,face}=A
  frame(0,0,-2.68,()=>{
    // The OSM radius is the entire plaza. The hollow low-iron drum has
    // its own 9.75 m diameter and an independent central stair.
    cyl(0,0,17.32,.015,.22,0xcacdc9,TILE,64)
    cyl(0,0,4.97,.211,.3,steel,METAL,48)
    cyl(0,0,4.65,.3,.331,ink,GEM,48)
    const drum=radial(0,0,4.875,64)
    transparent(()=>{
      skin(drum,drum,.29,13.32,0x75bfc5,GEM,13,0,2.55)
      A.cap(drum,13.3,0x87bfc9,GEM)
    })
    const p=(a,r,h)=>[sin(a)*r,h,cos(a)*r]
    for(const y of [.35,13.26])skin(drum,drum,y,y+.134,iron,METAL)
    cyl(0,0,.15,.32,13.35,steel,METAL)
    for(let j=0;j<12;j++){
      const a=TAU*(j+.5)/12
      bar(p(a,4.88,.33),p(a,4.88,13.36),.042,steel,METAL)
      bar(p(a,.11,13.32),p(a,4.88,13.32),.05,iron,METAL)
      detail(()=>{
        transparent(()=>face(0x89cfce,GEM,[p(a,4.58,.33),p(a,4.58,13.3),p(a,4.855,13.3),p(a,4.855,.33)]))
        bar(p(a,5,.232),p(a,17.21,.232),.025,steel)
      })
    }
    // Pendant cutout, separated from the glass. No imported logo bitmap.
    const fruit=[[-.01,.89],[-.65,1.12],[-1.02,1.01],[-1.29,.69],[-1.41,.14],[-1.25,-.53],[-.84,-1.17],[-.56,-1.32],[0,-1.15],[.57,-1.33],[.94,-1.08],[1.33,-.44],[1.02,-.23],[.88,.13],[.97,.48],[1.24,.73],[.92,1.05],[.51,1.12]]
    const pendant=([x,y])=>[x,y+8.5,2.8]
    loop(fruit,(a,b)=>face(0xfff9eb,LIGHT,[[0,8.5,2.8],pendant(a),pendant(b)]))
    face(0xfff9eb,LIGHT,[[0,9.63,2.8],[.08,10.06,2.8],[.72,10.53,2.8],[.56,9.94,2.8]])
    detail(()=>{
      for(const x of [-.46,.46])bar([x,9.45,2.8],[x,13.3,2.8],.02,steel)
      for(let i=0;i<23;i++){
        const a=i*.205,b=a+.202,y=.36+.16*i
        A.prism([p(a,.54,0),p(a,2.59,0),p(b,2.59,0),p(b,.54,0)].map(([x,,z])=>[x,z]),y,y+.09,0x90c2c1,METAL)
        bar(p(a,2.55,y+1),p(b,2.55,y+1.16),.048,iron)
        if(i%2===0)bar(p(a,2.55,y),p(a,2.55,y+1),.031,iron)
      }
      // Curved intermediate landing joins the stair to a radial return;
      // the plaza stays on the existing map grade, not an excavated void.
      for(let j=0;j<12;j++){
        const a=1.5*PI+j*PI/24,b=a+PI/24
        const plan=[p(a,.54,0),p(a,4.66,0),p(b,4.66,0),p(b,.54,0)].map(([x,,z])=>[x,z])
        transparent(()=>A.prism(plan,3.86,3.97,0x87bec2,GEM))
        for(const radius of [.54,4.66])bar(p(a,radius,3.88),p(b,radius,3.88),.051,steel,METAL)
        if(j%3===0)bar(p(a,.1,3.84),p(a,4.87,3.84),.054,steel,METAL)
      }
      for(const dir of [0,PI])frame(0,0,dir,()=>{
        for(const x of [-1.21,0,1.21])bar([x,.33,4.89],[x,3.22,4.89],.042,steel)
        A.box(0,4.86,2.56,.14,3.22,3.36,steel,METAL)
        for(const x of [-.14,.14])bar([x,.98,4.98],[x,1.55,4.98],.037,pearl,METAL)
      })
      for(const side of [-1,1])for(let i=-7;i<7;i++){
        const a=side*PI/2+i*.114,b=a+.105
        const ring=[p(a,12,0),p(a,13.36,0),p(b,13.36,0),p(b,12,0)].map(([x,,z])=>[x,z])
        A.prism(ring,.27,.69,0x9f7852)
        bar(p(a,11.97,.6),p(b,11.97,.6),.034,cream,LAMP)
      }
    })
  })
}

export function shipyard(A,r){
  const {box,panel,bar,sign,detail,face,frame}=A
  // Two unequal industrial barrel vaults. End walls follow their arches,
  // rather than hiding a box behind the screen of suspended red bricks.
  const x=100.57
  for(const [z,w,eave,rise] of [[-8.15,30.1,15.12,3.88],[15.08,16.36,11.7,2.37]]){
    const roof=(u,side)=>[side*x,eave+4*u*(1-u)*rise,z+w*(u-.5)]
    box(0,z,197.8,w-3,.025,4.5,ink,WALL,4.4,1.6)
    box(0,z,201.12,w,4.22,4.57,graphite,METAL)
    for(const side of [-1,1]){
      const pos=z+w*side/2
      frame(0,pos,side===1?0:PI,()=>{
        panel(0,0,2*x,4.57,eave,0xb0613e,SCREEN,1.47,3.06)
        for(let j=-12;j<=12;j++)box(8.19*j,-.22,.32,.44,.02,4.25,iron)
        box(0,-.14,2*x,.47,eave-.24,eave,iron,METAL)
        for(const j of [-8,-1,6,11]){
          box(j*8.19,.12,5.94,.91,4.11,eave-.07,0x427489,WALL,1.51,3.56)
          box(j*8.19,.36,6.43,1.85,3.88,4.14,steel,METAL)
        }
        detail(()=>{
          for(let j=-24;j<=24;j++){
            const u=4.095*j
            box(u,.03,.066,.14,4.55,eave-.2,iron,METAL)
            if(j%4===0){
              bar([u,.14,.38],[u+3.92,4.18,.38],.066,steel)
              bar([u+3.92,.14,.38],[u,4.18,.38],.066,steel)
            }
          }
          for(const j of [-5,2,9]){
            const X=j*8.19
            panel(X,.15,13,5.5,9.66,0x396771,WALL,1.15,4.16)
            box(X,1.08,13.45,2.4,5.23,5.6,iron,METAL)
            for(let k=-10;k<=10;k++)box(X+k*.64,2.19,.044,.066,5.55,6.62,steel)
            box(X,2.19,13.3,.12,6.61,6.71,iron)
            for(const k of [-1,1])bar([X+k*6,5.5,2.16],[X+k*6,10,.03],.05,steel)
          }
        })
      })
      for(let i=0;i<20;i++){
        const a=roof(i/20,side),b=roof((i+1)/20,side)
        face(i%2?0xad5737:0xb55c3f,SCREEN,[[x*side,4.57,a[2]],[x*side,4.57,b[2]],b,a],
          [i*w/30,0,(i+1)*w/30,0,(i+1)*w/30,(b[1]-4.57)/2.85,i*w/30,(a[1]-4.57)/2.85])
        bar(a,b,.118,iron,METAL)
        if(side===1)face(i%2?0x6a7477:0x6b767a,METAL,[a,b,roof((i+1)/20,-1),roof(i/20,-1)])
      }
      detail(()=>{
        for(let i=0;i<=8;i++)box(x*side-side*.23,z+w*(i/8-.5),.47,.29,.01,4.23,iron)
        // Forward relief catches light over the darker brick-lace shader.
        for(let i=0;i<38;i++)for(let j=0;j<29;j++){
          if((i*13+j*19)%7>1)continue
          const u=(i+.5)/38,y=j*.405+4.73
          if(y+.24>roof(u,side)[1])continue
          const Z=z+w*(u-.5),X=(x+.065)*side
          face((i+j)%2?0xd87f56:0x753d2d,METAL,[[X,y,Z-.21],[X,y,Z+.21],[X,y+.18,Z+.21],[X,y+.18,Z-.21]])
        }
      })
    }
    detail(()=>{
      for(let k=1;k<20;k++)bar(roof(k/20,-1),roof(k/20,1),.059,steel)
      for(let j=-11;j<=11;j+=2)for(let k=0;k<20;k++){
        const p=roof(k/20,1),q=roof((k+1)/20,1)
        p[0]=q[0]=8.19*j
        bar(p,q,.052,iron)
      }
    })
  }
  box(-21,23.55,16,1,5.57,8.6,0x292f31)
  sign('船 厂 1 8 6 2',-21,24.12,13.5,5.95,8.28)
  // Raised stage and truss beams set off the two formerly open end bays.
  for(const s of [-1,1])frame(s*x,0,s*PI/2,()=>{
    box(0,-.05,46.55,3.59,.04,.23,0xb8aea1,TILE)
    box(0,.05,46.55,1.13,3.93,4.29,graphite,METAL)
    detail(()=>{
      for(let j=-5;j<=5;j++){
        const x=j*4.06
        box(x,-.12,.36,.63,.22,4.04,iron,METAL)
        box(x,-.09,.53,.74,.21,.56,0x888680)
        bar([x,2.48,.13],[x+1.21,4.1,.13],.085,iron)
        bar([x,2.48,.13],[x-1.21,4.1,.13],.085,iron)
        box(x,.55,.35,.15,3.94,4.11,cream,LIGHT)
      }
    })
  })
}

function emblem(A,z,y,s){
  const stroke=(a,b,c,t)=>A.bar([a[0]*s,y+a[1]*s,z],[b[0]*s,y+b[1]*s,z],t*s,c,0,6)
  const ruby=0xe1142e,green=0x019e56
  stroke([0,-.35],[0,1.15],ruby,.137)
  stroke([-1,.79],[1,.79],ruby,.138)
  for(const side of [-1,1]){
    stroke([side*.94,.49],[0,.52],ruby,.13)
    for(let j=0;j<8;j++){
      const f=i=>[side*(.26+.68*cos(i*PI/19)),.5-.85*sin(i*PI/19)]
      stroke(f(j),f(j+1),ruby,.115)
    }
  }
  for(let j=0;j<21;j++){
    const f=i=>[i/10.5-1,-.8+.157*sin(PI*(i%7)/7)]
    stroke(f(j),f(j+1),green,.103)
  }
}
export function pier(A,r){
  const {box,panel,sign,detail,frame}=A
  frame(0,0,PI-.79,()=>{
    box(0,-.18,43.6,10.9,.04,9.6,0xb3b0a8,TILE,3.2)
    box(4,-1.5,6.81,7.64,9.6,12,0xc9c7bd,TILE)
    box(4,-1.5,6.91,7.74,11.93,12.07,steel,METAL)
    for(const [x,w] of [[-14.4,13.9],[15,12.54]])box(x,.1,w,11.14,.08,9.66,0x7194a1,WALL,2.42,1.57)
    for(const d of [0,PI])frame(0,0,d,()=>{
      box(0,5.68,15,1.66,3.68,9.92,iron,METAL)
      panel(-1,5.31,9.6,.02,3.42,ink,GEM,2.27,3.45)
      box(-1,5.86,10.34,1.54,2.51,3.69,0x235289)
      sign('东 昌 路 渡 口',-1,6.66,6.73,2.7,3.55)
      emblem(A,6.84,6.66,1.8)
      detail(()=>{
        for(let j=0;j<45;j++)box(0,6.57,15.1,.25,3.77+j*.14,3.826+j*.14,0xa4aaa8,METAL)
        for(let i=-10;i<=10;i++)box(.729*i,6.53,.049,.09,3.71,9.91,steel,METAL)
        box(-1,5.49,9.62,.32,2.05,2.48,0x3b2020)
        for(let i=-19;i<=19;i++)panel(-1+i*.231,5.68,.136,2.19,2.36,0xf13f18,LIGHT)
        for(const x of [-5.73,3.76]){
          box(x,5.64,.23,.86,.05,2.54,0xe0dcc8,METAL)
          panel(x,6.09,.09,.19,2.31,cream,LIGHT)
        }
        for(const x of [-5,-3.68,-2.36,-1.04,.28,1.6,2.92]){
          box(x,6.15,.29,1.42,.025,1.14,steel,METAL)
          box(x,6.26,.31,1.26,1.14,1.22,graphite)
          panel(x,6.91,.21,.92,1.04,0x56d7a1,LIGHT)
          box(x+.31,6.25,.43,.06,.22,.84,0x9cb8b7)
        }
        box(5.23,5.44,2.7,.44,.02,2.94,graphite)
        panel(5.23,5.68,2.32,.08,2.68,0x506f7a,WALL)
        for(let i=-6;i<=6;i++)box(1.22*i,6,.073,2.08,3.58,3.76,pearl,METAL)
        for(const x of [-14.5,15])for(const y of [2.4,4.8,7.2,9.61])box(x,5.68,13.08,.19,y,y+.11,iron)
      })
    })
    detail(()=>{
      for(let i=0;i<6;i++)box(-14+i*1.63,-2,1.46,3.69,9.56,10.24,steel,METAL)
      for(const x of [-10,12])A.bar([x,4.2,-.3],[x,11.37,-.3],.06,iron)
    })
  })
}

export function chen(A,r){
  const {frame,box,panel,bar,cyl,face,detail}=A
  const tile=0x423f3d,rose=0xbc765d,brick=0x9f5342,stone=0xbcada0,wood=0x603526
  frame(0,0,.266,()=>{
    // Three transverse halls enclosing two courts. The side gables carry
    // stepped salmon headers, a pair of attic openings and a relief roundel.
    box(0,0,26,42.64,.025,.22,0xcac0ad,TILE)
    for(const z of [-16.48,0,16.48])frame(0,z,0,()=>{
      box(0,0,24.86,9.08,.19,4.6,stone,BRICK,3.67)
      box(0,0,25.08,9.24,.18,.68,0x908371,TILE)
      for(const s of [-1,1]){
        const eave=s*5.07
        face(tile,0,[[-12.7,4.43,eave],[12.7,4.43,eave],[12.7,7.32,0],[-12.7,7.32,0]])
        box(0,eave,25.49,.21,4.26,4.48,tile)
        frame(12.47*s,0,s*PI/2,()=>{
          face(stone,BRICK,[[-4.66,4.55,0],[4.66,4.55,0],[0,7.29,0]])
          box(0,0,9.72,.21,4.27,4.6,brick,BRICK)
          for(const v of [-1,1]){
            bar([0,7.36,.07],[v*4.87,4.58,.07],.149,brick,BRICK)
            box(v*.64,.08,.59,.15,5.11,6.17,wood)
            for(const X of [v*1.44,v*3.33]){
              panel(X,.065,1.13,1.14,3.57,brick,BRICK)
              panel(X,.086,.86,1.3,3.36,0x422f26)
            }
            detail(()=>{
              for(let j=0;j<8;j++){
                const x=v*(j+.5)*.565,y=7.05-j*.326
                panel(x,.099,.575,y-.47,y,rose,BRICK)
              }
              for(const X of [v*1.44,v*3.33]){
                for(let i=0;i<15;i++)panel(X,.122,.84,1.31+i*.13,1.361+i*.13,0x725040)
                box(X,.09,1.19,.33,1.12,1.24,brick)
                panel(X,.13,.046,1.29,3.36,wood)
              }
            })
          }
          box(0,0,1.91,.41,6.67,7.68,brick,BRICK)
          face(brick,BRICK,[[-1.06,7.65,.205],[1.06,7.65,.205],[0,8.25,.205]])
          for(const v of [-1,1])bar([0,8.25,.2],[v*1.09,7.69,.2],.092,tile)
          detail(()=>{
            for(let j=0;j<16;j++){
              const p=i=>[.36*cos(i*TAU/16),6.94+.36*sin(i*TAU/16),.23]
              bar(p(j),p(j+1),.079,rose)
            }
            for(const y of [.95,2.47,3.41,4.22,5.23,5.98])panel(0,.033,Math.min(9.05,3.33*(7.26-y)),y,y+.108,rose,BRICK)
          })
        })
        frame(0,s*4.56,s===1?0:PI,()=>{
          panel(0,.026,23.26,1.21,4.07,wood)
          panel(0,.055,22.9,1.42,3.95,0x312722,GEM,1.02,1.33)
          box(0,.13,3.25,.28,.27,4.1,wood)
          panel(0,.28,2.94,.28,3.88,0x2c211e)
          for(let k=-11;k<=11;k++)box(k*1.03,.115,.123,.21,1.17,4.23,wood)
          for(const y of [1.14,3.21,4.06])box(0,.177,23.52,.21,y,y+.137,wood)
          detail(()=>{
            for(let j=-11;j<=10;j++){
              if(Math.abs(j+.5)<1.5)continue
              const x=(j+.5)*1.03
              for(const t of [-1,1]){
                bar([x+t*.39,1.42,.158],[x-t*.39,3.18,.158],.034,0x956c50)
                bar([x+t*.29,3.39,.158],[x-t*.29,3.93,.158],.032,0x956c50)
              }
              panel(x,.17,.051,1.42,3.9,0x87604c)
            }
            for(let k=-49;k<=49;k++)bar([k*.254,7.35,-4.56],[k*.254,4.47,.53],.045,0x635a52)
            for(let j=0;j<3;j++)box(0,.38+j*.22,2.9,.22,.22,.54-j*.09,0xc0b4a5)
          })
        })
      }
      box(0,0,25.65,.31,7.24,7.51,tile)
    })
    for(const z of [-8.24,8.24])for(const s of [-1,1]){
      const x=10.68*s
      box(x,z,3.48,7.62,.22,3.58,stone,BRICK)
      box(x,z,3.94,7.53,3.58,3.82,tile)
      detail(()=>{
        frame(x+1.76*s,z,s*PI/2,()=>{
          for(let k=-1;k<=1;k++){
            panel(k*2.27,0,1.57,.95,3.26,rose,BRICK)
            panel(k*2.27,.028,1.31,1.09,3.07,wood)
            for(let j=-2;j<=2;j++)panel(k*2.27+j*.24,.054,.038,1.09,3.07,0x936850)
          }
        })
        for(let j=-2;j<=2;j++)cyl(8.93*s,z+j*1.44,.111,.22,3.58,wood,0,8)
      })
    }
  })
}
