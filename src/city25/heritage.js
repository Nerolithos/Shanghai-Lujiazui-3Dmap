// The north hotel wraps a street corner; the gardens use timber modules
// and four independent roof sections, not a scaled instance of one hall.
import {TAU, GLASS, WALL, LAMP, BRICK, LIGHT, TILE, METAL, ROOF, TIMBER, rect, radial, local, xyz, mix} from './fabric.js'
const {sin,cos,PI}=Math
const cream=0xf1e4c6,sand=0xcba980,mortar=0x948577,iron=0x42545a,ink=0x273338,water=0x4a6570
const maroon=0x8a372b,oak=0x56291e,dark=0x331e1a,ash=0xd7d1be,gold=0xe1ae56,slate=0x444d53

function vault(A,x,z,y,r,w,tint,full=false,n=12){
  const pt=(j,t)=>[x+t*cos(j*PI/n),y+t*sin(j*PI/n),z]
  for(let i=0;i<n;i++){
    if(full)A.face(tint,WALL,[[x,y,z],pt(i,r),pt(i+1,r)])
    else A.face(tint,0,[pt(i,r),pt(i,r+w),pt(i+1,r+w),pt(i+1,r)])
  }
}
function balustrade(A,x,z,y,length,colour,step=.44){
  const q=Math.max(1,Math.round(length/step))
  for(const h of [.14,.78])A.box(x,z,length+.08,.115,y+h,y+h+.09,colour)
  for(let j=0;j<=q;j++)A.panel(x+length*(j/q-.5),z+.041,j%5?.047:.083,y+.14,y+.8,colour)
}

export function astor(A,r){
  const {frame,box,detail,cyl,prism,panel,sign,walls}=A
  frame(0,0,-.178,()=>{
    // The two outside faces meet in a three-bay rounded pavilion.
    const shell=[[-.62,-35.7],[20.45,-35.7],[20.45,16.8]]
    for(let i=1;i<=8;i++)shell.push([15.4+5.05*cos(i*PI/16),16.8+5.05*sin(i*PI/16)])
    shell.push([-37.2,21.85],[-37.2,4.5],[-.62,4.5])
    prism(shell,.03,22.34,sand,TILE,5.1,0,2,0x82786b)
    box(9.65,-9.4,15.8,50,22.36,23.2,mortar)
    box(-10.7,12,50.3,10,22.36,23.33,0x997d65)
    detail(()=>{
      for(let j=0;j<9;j++){
        box(15.7,-29+4.9*j,3,3.6,23.2,24.04,iron)
        for(let k=0;k<5;k++)box(15.7,-30.35+4.9*j+k*.69,3.15,.23,24.04,24.13,mortar)
      }
    })
    function frontage(w,count,major){
      const d=w/count
      for(const [lo,t,deep] of [[.07,.8,.26],[5.1,.38,.24],[9.74,.4,.51],[18.54,.4,.72],[22.02,.54,.53]]){
        box(0,deep/2,w+.035,deep,lo,lo+t,lo===.07?mortar:cream)
        detail(()=>panel(0,deep+.025,w,lo,lo+.083,iron))
      }
      for(let i=0;i<count;i++){
        const x=(i+.5)*d-w/2, fancy=major&&(i===2||i===count-3||i===count-4)
        for(let j=0;j<5;j++){
          const lo=[.86,5.87,10.66,14.78,19.55][j],h=[3.13,2.73,2.73,2.63,1.68][j]
          const arched=j===0||j===1&&i%3===0||j===3&&fancy
          const g=j===0?d*.63:d*.51
          panel(x,.062,g,lo,lo+h,water,WALL)
          if(arched)vault(A,x,.067,lo+h,g/2,0,water,true,8)
          detail(()=>{
            if(arched){
              vault(A,x,.12,lo+h,g/2,.13,cream,false,8)
              panel(x,.15,.21,lo+h+g*.44,lo+h+g*.57,cream)
            }else box(x,.14,g+.52,.31,lo+h,lo+h+.13,cream)
            for(const s of [-1,1])panel(x+s*(g+.14)/2,.114,.14,lo,lo+h,cream)
            panel(x,.133,.067,lo,lo+h,iron)
            panel(x,.132,g,lo+h*.67,lo+h*.67+.085,iron)
            box(x,.19,g+.34,.39,lo-.09,lo+.05,cream)
          })
        }
        if(major&&i%3===0){
          const u=x-d*.45
          box(u,.23,.73,.49,5.47,18.55,0xd8b68d)
          detail(()=>{
            for(const h of [5.61,10.05,17.96,18.25])box(u,.26,.97,.69,h,h+.23,cream)
            for(const k of [-.21,0,.21])panel(u+k,.5,.043,10.38,17.87,mortar)
          })
        }
        if(fancy){
          box(x,.03,d,.56,22.5,23.72,cream)
          vault(A,x,.32,23.5,.84,0,cream,true)
          vault(A,x,.42,23.5,.55,.2,mortar)
          detail(()=>{panel(x,.38,1.12,22.85,23.42,sand);cyl(x,.02,.22,24.29,24.85,mortar,0,6,.055)})
        }
      }
      if(major)detail(()=>{
        const length=Math.min(19,w*.38)
        box(-w*.12,1.66,length,3.46,5.18,5.45,iron)
        for(let j=0;j<=12;j++){
          const x=-w*.12+length*(j/12-.5)
          A.bar([x,7.06,.19],[x,5.34,3.29],.042,iron)
          panel(x,3.42,.076,4.87,5.44,0xc4a46b)
        }
        panel(-w*.12,3.4,length,4.84,5.42,0x781c2a)
        sign('中国证券博物馆',-w*.12,3.45,5.67,4.89,5.39)
      })
    }
    frame(-10.9,21.87,0,()=>frontage(52.6,17,true))
    frame(20.48,-9.48,PI/2,()=>frontage(52.52,17,true))
    frame(-37.2,13.18,-PI/2,()=>frontage(17.34,6,false))
    frame(9.89,-35.71,PI,()=>frontage(21.02,7,false))
    frame(-.66,-15.61,-PI/2,()=>frontage(40,13,false))
    frame(-18.96,4.46,PI,()=>frontage(36.48,12,false))
    frame(15.32,16.78,0,()=>{
      cyl(0,0,5.14,.05,22.47,0xd2b18a,0,32)
      cyl(0,0,4.89,22.45,23.07,cream,0,32)
      cyl(0,0,3.66,23.07,27.65,sand,0,24)
      for(const [h,r] of [[5.34,5.35],[9.78,5.72],[18.44,5.7],[22.15,5.52],[27.53,4.0]])cyl(0,0,r,h,h+.39,cream,0,32)
      for(let j=0;j<12;j++)frame(0,0,j*PI/6,()=>{
        panel(0,3.7,1.16,23.79,26.49,iron,WALL)
        vault(A,0,3.72,26.49,.58,0,iron,true,6)
        detail(()=>{cyl(.87,3.58,.11,23.27,27.54,cream,0,6);cyl(.87,3.58,.15,27.82,28.3,cream,0,6,.054)})
        if(j<4){
          for(const y of [1.05,5.95,10.72,14.83,19.75])panel(0,5.16,1.46,y,y+(y>19?1.52:2.56),water,WALL)
          detail(()=>{
            for(const h of [5.68,10.16,18.93])balustrade(A,0,5.45,h,2.65,iron,.28)
            for(const side of [-1,1])cyl(side*.91,5.08,.13,10.16,18.46,cream,0,8)
          })
        }
      })
      frame(0,0,PI/4,()=>{
        panel(0,5.21,2.28,.17,3.52,dark)
        vault(A,0,5.24,3.52,1.14,0,dark,true)
        vault(A,0,5.32,3.52,1.14,.28,cream)
        detail(()=>{for(const side of [-1,1])cyl(side*1.4,5.29,.2,.13,3.63,cream);panel(0,5.32,.085,.17,3.69,gold)})
      })
    })
  })
}

export function signal(A){
  const {frame,cyl,box,detail,bar,panel,sign}=A
  frame(0,0,.633,()=>{
    box(0,.2,7.38,14.93,.08,9.99,0xc1a785,BRICK)
    for(const s of [-1,1])frame(0,s*6.99,s>0?0:PI,()=>{
      cyl(0,0,3.66,.01,10.18,0xe0d6bd,0,32)
      for(let j=-3;j<=3;j++)frame(0,0,j*PI/7,()=>{
        panel(0,3.672,1.43,.62,8.01,0x584031,BRICK)
        for(const y of [1.02,5.31])panel(0,3.697,1.07,y,y+2.86,ink,WALL)
        detail(()=>{
          for(let y=.73;y<8;y+=.64)panel(0,3.679,1.48,y,y+.18,cream)
          box(.75,3.63,.31,.41,.02,9.55,cream)
          vault(A,0,3.72,8.18,.63,.17,cream)
          balustrade(A,0,3.89,5.13,1.39,iron,.22)
        })
      })
      for(const y of [4.56,9.3,9.95])cyl(0,0,3.94,y,y+.27,cream,0,32)
    })
    for(const s of [-1,1])frame(s*3.73,0,s*PI/2,()=>{
      box(0,.06,8.13,.26,.19,4.25,ink)
      for(let j=-2;j<=2;j++)panel(j*1.34,.22,1.24,.37,3.92,water,WALL)
      panel(0,.32,7.7,4.09,5.12,iron)
      sign('外滩信号台',0,.37,4.33,4.21,5.02)
      detail(()=>{
        for(let j=-4;j<=4;j++)box(j,.17,.11,.35,5.31,9.54,cream)
        for(let y=5.5;y<9.6;y+=.5)panel(0,.36,8.3,y,y+.16,cream)
      })
    })
    // A tapered nautical shaft, three galleries, mast, hoisting ball and
    // stays. No point light or emissive overlay on adjacent buildings.
    frame(0,-6.99,0,()=>{
      cyl(0,0,2.27,10.1,39.3,cream,0,32,1.29)
      for(const y of [16.4,25.24,34.08])cyl(0,0,2.31-(y-10)*.033,y,y+.94,0x803d32,0,32)
      for(const [y,r] of [[10.25,4.21],[11.95,3.45],[39.22,2.03]]){
        cyl(0,0,r*.67,y-.68,y,cream,0,24,r)
        cyl(0,0,r,y,y+.17,iron,0,24)
        detail(()=>{
          for(let j=0;j<24;j++){
            const a=j*TAU/24,b=(j+1)*TAU/24
            cyl(r*sin(a),r*cos(a),.033,y+.12,y+1.03,iron,0,5)
            for(const h of [.64,1.03])bar([r*sin(a),y+h,r*cos(a)],[r*sin(b),y+h,r*cos(b)],.034,iron)
          }
        })
      }
      cyl(0,0,1.24,39.3,40.8,iron,0,24)
      cyl(0,0,.19,40.8,49.8,iron,0,10,.066)
      for(const [h,w] of [[45.5,7.2],[47.87,4.05]]){
        box(0,0,w,.13,h,h+.16,iron)
        for(const s of [-1,1])bar([0,h+1.6,0],[s*w*.48,h+.05,0],.042,iron)
      }
      for(let j=0;j<8;j++)cyl(0,0,.72*sin((j+.01)*PI/8),41.3+j*.18,41.48+j*.18,0x452b29,0,16,.72*sin((j+.99)*PI/8),false)
      detail(()=>{
        for(let j=0;j<4;j++)bar([0,47.74,0],[1.8*sin(j*PI/2),39.46,1.8*cos(j*PI/2)],.025,iron)
        for(const s of [-1,1])bar([s*3.39,45.5,.15],[s*.83,40.78,.47],.033,iron)
        for(let j=0;j<7;j++)box(.72,.55,.61,.1,40.63+j*.55,40.7+j*.55,iron)
      })
    })
  })
}

export function mosque(A){
  const {box,frame,detail,panel,sign,cyl,bar}=A
  frame(0,0,PI+.112,()=>{
    box(0,0,23.74,11.16,.01,9.38,0xd7d0bf,TILE,10.8,4.2)
    for(let s=0;s<4;s++)frame(0,0,s*PI/2,()=>{
      const span=s%2?11.16:23.74,d=(s%2?23.74:11.16)/2,n=s%2?3:6
      for(let j=0;j<n;j++){
        const x=span*((j+.5)/n-.5)
        for(const h of [1.02,4.24,7.12]){
          panel(x,d+.053,2.47,h,h+1.67,0x314d49,WALL)
          detail(()=>{
            for(const s of [-1,0,1])panel(x+.62*s,d+.09,.068,h,h+1.66,ink)
            panel(x,d+.085,2.48,h+1.18,h+1.25,ink)
            box(x,d+.09,2.64,.16,h-.065,h+.06,ash)
            for(const sx of [-1,1])panel(x+sx*1.29,d+.077,.095,h-.04,h+1.77,0xbdb6a6)
            panel(x,d+.077,2.67,h+1.67,h+1.75,0xbdb6a6)
          })
        }
      }
      box(0,d+.075,span,.22,9.29,9.57,ash)
      detail(()=>{
        for(let j=0;j<Math.floor(span/.27);j++)panel(-span/2+j*.27,d+.116,.11,9.14,9.31,iron)
        balustrade(A,0,d-.07,9.5,span-.15,iron,1.1)
      })
    })
    box(-1.6,5.64,6.34,.48,.02,4.22,0xeae4d4)
    panel(-1.6,5.92,3.41,.12,3.46,0x1f382f)
    for(const side of [-1,1]){
      panel(-1.6+side*.76,5.95,1.32,.2,2.84,0x456354,WALL)
      detail(()=>vault(A,-1.6+side*.76,5.99,2.72,.62,.052,gold))
    }
    panel(-1.6,5.96,4.18,3.21,4.1,0x265641)
    sign('福佑路清真寺',-1.6,6,3.54,3.32,4.04,0xffda80)
    detail(()=>{
      for(const s of [-1,1]){
        cyl(-1.6+s*2.47,5.98,.20,.12,3.94,mortar,0,12,.18)
        for(const y of [.14,3.64])cyl(-1.6+s*2.47,5.98,.25,y,y+.21,ash)
        box(-1.6+s*2.09,6,.12,.16,.27,3.6,gold,METAL)
        const x=-1.6+s*2.78
        cyl(x,6.07,.22,3.78,4.22,ash,LIGHT,10,.25)
        cyl(x,6.07,.29,3.72,3.82,iron,METAL,10)
      }
    })
    frame(-1.6,1.04,0,()=>{
      box(0,0,5.32,5.12,9.38,11.89,0xd5cbb7)
      // An oval gilded open-work relief, not a conjectural transcription.
      panel(0,2.61,4.53,9.57,11.63,0xbcb39f)
      detail(()=>{
        for(let i=0;i<32;i++){
          const rim=(j,m)=>[1.7*cos(TAU*j/32),10.57+(.71+.087*m)*sin(TAU*j/32),2.695]
          bar(rim(i,0),rim(i+1,0),.043,gold,METAL)
          if(i%2===0)bar(rim(i,0),rim(i+1,1),.025,gold)
        }
        for(let i=-5;i<=5;i++){
          const u=i*.267
          bar([u-.14,10.27+.14*sin(i),2.72],[u+.16,10.81+.17*cos(i),2.72],.042,gold)
          bar([u+.17,10.81+.17*cos(i),2.72],[u+.20,10.71,2.72],.041,gold)
        }
        for(const y of [9.45,9.56,11.52,11.64])box(0,2.64,4.66,.17,y,y+.083,ash)
      })
      for(let j=0;j<4;j++)frame(0,0,PI*j/2,()=>{
        box(0,2.57,5.58,.19,11.67,11.86,cream)
        detail(()=>{balustrade(A,0,2.5,11.88,5.18,iron,.31);box(2.57,2.5,.18,.19,11.85,13.05,cream)})
      })
      for(let j=0;j<6;j++)cyl(0,0,1.91*cos(j*PI/12),11.84+j*.262,12.102+j*.262,0x3b7464,METAL,20,1.91*cos((j+.99)*PI/12),false)
      cyl(0,0,.054,13.35,13.7,gold,0,6)
      for(let i=0;i<11;i++){
        const p=j=>[.21*cos(.77+j*4.8/11),13.77+.21*sin(.77+j*4.8/11),0]
        bar(p(i),p(i+1),.026,gold)
      }
    })
  })
}

// Curved roof lofts use a second polynomial at the ends only. Keep the
// ridge and corner rails present at skyline distance; drip tiles, lacquer
// brackets and timber tracery fade together when the whole hall is small.
function roof(A,x,z,w,d,y,rise,ridge,lift,palette=slate){
  const {frame,face,box,bar,detail}=A
  for(let side=0;side<4;side++)frame(x,z,side*PI/2,()=>{
    const u=(side%2?d:w)/2,v=(side%2?w:d)/2
    const tip=side%2?0:ridge/2,peak=side%2?ridge/2:0
    const p=(s,t,h=0)=>[s*(tip+(u-tip)*t),y+rise*(1-t)**1.65+lift*t*t*s**6+h,peak+(v-peak)*t]
    const n=Math.ceil(u*1.45)*2
    for(let j=0;j<n;j++){
      const s=2*j/n-1,b=s+2/n
      for(let k=0;k<5;k++){
        const l=k/5,m=l+.2
        const top=[p(s,l),p(b,l),p(b,m),p(s,m)]
        const count=u*7.3,rows=(v-peak+rise*.47)*4.2
        const corners=[[s*count,l*rows],[b*count,l*rows],[b*count,m*rows],[s*count,m*rows]]
        const start=side%2&&k===0?1:0
        face(palette,ROOF,top.slice(start).reverse(),corners.slice(start).reverse().flat())
        if(k>2)face(oak,TIMBER,[p(s,l,-.18),p(b,l,-.18),p(b,m,-.18),p(s,m,-.18)])
        if(!j)bar(p(s,l,.09),p(s,m,.09),.145,0x727a78)
      }
      face(0x75797a,0,[p(s,1),p(b,1),p(b,1,-.19),p(s,1,-.19)])
    }
    detail(()=>{
      const ribs=Math.round(u*6)
      for(let j=0;j<ribs;j++){
        const t=j*2/ribs-1
        for(let k=0;k<5;k++){
          const lo=k/5,hi=lo+.2
          const rib=[p(t,lo,.031),p(t+.052/u,lo,.034),p(t+.052/u,hi,.034),p(t,hi,.031)]
          face(0x67746f,0,k===0&&tip===0?rib.slice(1):rib)
        }
        bar(p(t,.91,-.23),p(t,.997,-.21),.048,maroon)
      }
      let prev=p(1,1,.14)
      for(let j=1;j<=5;j++){
        const next=[u+.36*sin(j*.3),y+lift+.14+.043*j*j,v+.27*sin(j*.3)]
        bar(prev,next,.142-j*.021,0x5f6867,0,5);prev=next
      }
    })
  })
  box(x,z,ridge+.31,.31,y+rise-.07,y+rise+.21,0x747d78)
  for(const s of [-1,1])detail(()=>{
    let a=[x+s*(ridge/2-.41),y+rise+.1,z]
    for(let j=1;j<=6;j++){
      const b=[x+s*(ridge/2-.41+j*.14),y+rise+.09+j*j*.011,z]
      bar(a,b,.145-j*.017,0x76827e,0,6);a=b
    }
  })
}

function lattice(A,x,z,w,base,h,n,wood,balcony=false){
  const {box,panel,cyl,detail,bar}=A,d=w/n
  box(x,z-.03,w+.18,.54,base+h-.38,base+h,wood)
  for(let j=0;j<=n;j++){
    const u=x+j*d-w/2
    cyl(u,z+.42,.136,base,base+h-.24,wood,TIMBER,8,.114)
    detail(()=>{
      cyl(u,z+.42,.185,base,base+.24,mortar,0,8,.167)
      for(let k=0;k<3;k++){
        box(u,z+.45+k*.052,.53+k*.31,.42+k*.23,base+h-1.02+k*.23,base+h-.846+k*.23,k===1?gold:wood)
        for(const s of [-1,1])bar([u,base+h-1.14+k*.23,z+.44],[u+s*(.24+k*.15),base+h-.92+k*.23,z+.51],.065,wood)
      }
    })
    if(j===n)break
    const center=u+.5*d
    panel(center,z+.016,d-.09,base+.14,base+h-.49,0x37444a,WALL)
    box(center,z+.08,d,.13,base,base+h*.24,wood,TIMBER)
    detail(()=>{
      const m=8
      for(let k=0;k<m;k++){
        const b=u+(k+.5)*d/m
        panel(b,z+.106,.056,base+h*.21,base+h-.48,wood)
        for(const s of [-1,1])bar([b,base+h-.53,z+.13],[b+s*d/(2*m),base+h-.95,z+.13],.025,0xdba96b)
      }
      for(const y of [base+h*.29,base+h*.68,base+h-.98,base+h-.58])panel(center,z+.115,d,y,y+.075,wood)
      // Latticed lower doors, edge beads, carved recessed apron.
      panel(center,z+.16,d*.91,base+.13,base+h*.205,dark)
      panel(center,z+.18,d*.86,base+.18,base+h*.193,wood,TIMBER)
      for(let i=0;i<4;i++){
        const sx=u+d*(i+.5)/4
        panel(sx,z+.19,d*.207,base+h*.274,base+h*.442,dark)
        for(const s of [-1,1])bar([sx-s*d*.087,base+h*.295,z+.215],[sx+s*d*.087,base+h*.417,z+.215],.022,0xaa7a4e)
        panel(sx,z+.114,.028,base+h*.49,base+h*.66,0xb18765)
      }
      if(balcony)balustrade(A,center,z+.87,base,d,wood,.23)
    })
  }
}
function plaque(A,title,x,z,w,y,h){
  A.box(x,z,w,.14,y,y+h,0x332321)
  for(const i of [y+.018,y+h-.065])A.panel(x,z+.081,w-.06,i,i+.035,gold)
  A.sign(title,x,z+.087,w-.33,y+.10,y+h-.09,0xffd77c)
}
function lamp(A,x,z,y){
  A.detail(()=>{
    A.cyl(x,z,.16,y-.61,y-.29,0xca4729,LAMP,8,.33)
    A.cyl(x,z,.33,y-.29,y+.05,0xc4512c,LAMP,8,.16)
    A.cyl(x,z,.15,y+.05,y+.15,gold,0,8)
    A.cyl(x,z,.042,y-.84,y-.57,gold,0,6)
  })
}
export function sansui(A){
  A.frame(0,0,.26,()=>{
    const {box,frame}=A
    for(let j=0;j<3;j++)box(0,0,16.93-j*.22,13.48-j*.18,j*.155,(j+1)*.155,ash)
    box(0,0,15.5,10.57,.465,5.13,dark)
    for(let s=0;s<4;s++)frame(0,0,s*PI/2,()=>{
      lattice(A,0,s%2?7.77:5.31,s%2?10.6:15.5,.465,4.71,s%2?3:5,oak)
      if(!s){
        plaque(A,'三穗堂',0,6.23,3.07,3.72,.91)
        for(const x of [-5.97,-3.28,3.28,5.97])lamp(A,x,5.9,4.2)
        box(0,6.14,3.92,1.18,.4,.5,mortar)
      }
    })
    roof(A,0,0,18.21,13.68,5.11,3.39,11.6,1.02)
    A.detail(()=>{
      for(let i=0;i<10;i++)for(const s of [-1,1])A.cyl(s*(.31+i*.54),0,.107,8.56,8.83-.105*sin(i),slate,0,6,.043)
    })
  })
}
export function yangshan(A){
  A.frame(0,.1,PI+.26,()=>{
    const {box,frame}=A
    box(0,0,15.28,7.23,.02,.46,mortar)
    box(0,0,14.97,6.39,.46,4.37,oak)
    // North porch on the lower floor looks directly over the rockery.
    for(const s of [-1,1]){
      frame(s*7.48,0,s*PI/2,()=>lattice(A,0,.03,6.24,.46,3.93,2,oak))
      lattice(A,s*5.42,3.23,3.94,.46,3.92,2,maroon)
    }
    frame(0,0,PI,()=>lattice(A,0,3.23,14.91,.46,3.92,5,maroon))
    box(0,4.06,7.29,1.97,.01,.49,mortar)
    lattice(A,0,4.38,6.93,.49,3.89,3,maroon)
    plaque(A,'仰山堂',0,5.27,2.25,3.11,.74)
    roof(A,0,0,16.81,8.68,4.23,.98,11.5,.56)
    roof(A,0,3.58,8.12,4.57,4.24,1.55,4.26,1.01)
    box(0,-.44,11.83,5.18,4.71,8.48,dark)
    for(let j=0;j<4;j++)frame(0,-.44,j*PI/2,()=>lattice(A,0,j%2?5.93:2.61,j%2?5.1:11.8,5.12,3.39,j%2?2:5,oak,true))
    plaque(A,'卷雨楼',0,3.14,2.64,7.32,.74)
    roof(A,0,-.44,14.72,7.65,8.44,1.91,9.2,1.19,0x394449)
  })
}
export function wanhua(A){
  A.frame(0,0,.068,()=>{
    const {box,frame}=A
    box(0,0,13.66,8.61,.02,.45,ash)
    box(0,0,12.51,6.99,.45,4.22,0x614035)
    box(0,-.23,11.21,6.16,4.23,8.51,0x613220)
    for(let j=0;j<4;j++)frame(0,0,j*PI/2,()=>{
      lattice(A,0,j%2?6.28:3.51,j%2?6.85:12.41,.44,3.82,j%2?3:5,maroon)
      frame(0,0,0,()=>lattice(A,j%2?(j===1?.23:-.23):0,j%2?5.63:3.11+(j===0?-.23:.23),j%2?6.14:11.17,5.22,3.31,j%2?3:5,maroon,true))
      if(j===0){
        plaque(A,'万花楼',0,4.37,2.13,3.02,.74)
        for(const x of [-4.83,4.83])lamp(A,x,4.19,3.53)
      }
    })
    roof(A,0,0,14.95,9.76,4.19,1.66,10.08,.93)
    roof(A,0,-.2,13.94,8.56,8.37,1.75,9.3,1.18)
  })
}
export function stage(A){
  A.frame(0,0,PI+.18,()=>{
    const {box,cyl,detail,bar,panel,frame}=A
    box(0,-1.86,7.66,1.29,.01,8.49,dark)
    box(0,0,7.84,4.86,1.81,2.11,0x754635,TIMBER)
    box(0,0,6.95,4.28,.03,1.82,0x81776c,TILE)
    for(const s of [-1,1]){
      box(2.87*s,0,.88,2.83,2.13,5.54,oak,TIMBER)
      for(const q of [-1,1])box(2.87*s+q*.37,1.43,.052,.07,2.26,5.58,gold)
      lamp(A,2.64*s,1.86,5.44)
    }
    detail(()=>{
      for(let j=-5;j<=5;j++){
        const x=j*.61
        panel(x,2.18,.54,.47,1.56,dark)
        for(const k of [-1,1])bar([x-k*.25,.51,2.22],[x+k*.25,1.52,2.22],.026,0xba9a66)
        panel(x,2.455,.51,1.89,2.07,gold)
      }
      for(let j=-6;j<=6;j++){
        const x=j*.43
        bar([x,5.43,2.025],[x+.22,5.85,2.025],.034,gold)
        bar([x,5.43,2.025],[x-.22,5.85,2.025],.034,gold)
      }
      for(let i=0;i<24;i++){
        const p=t=>[.96*cos(t),4.04+.96*sin(t),-.92]
        bar(p(i*TAU/24),p((i+1)*TAU/24),.045,gold)
        bar(p(i*TAU/24),p((i+9)*TAU/24),.027,0xc58141)
      }
    })
    for(const i of [-1,1])for(const j of [-1,1]){
      const x=i*3.39,z=j*1.84
      cyl(x,z,.222,.03,5.73,0xc6b9a0,0,10,.18)
      cyl(x,z,.31,.01,.35,mortar)
      detail(()=>{
        for(let k=0;k<5;k++){
          box(x,z,.5+k*.29,.45+k*.21,5.27+.19*k,5.43+.19*k,k%2?gold:maroon)
          bar([x,5.23+k*.19,z],[x-i*(.41+k*.13),5.46+k*.19,z+.01],.055,gold)
        }
      })
    }
    panel(0,-1.18,5.4,2.18,5.81,0x732d26)
    for(let i=-3;i<=3;i++)box(i*.73,-1.07,.058,.17,2.17,5.76,gold)
    box(0,1.96,7.67,.38,5.8,6.28,0x9c572a)
    plaque(A,'古戏台',0,2.28,1.88,5.53,.69)
    // Corbelled central caisson: overlapping rotated octagons under the roof.
    detail(()=>{
      for(let i=0;i<10;i++)frame(0,0,i*.107,()=>{
        const q=radial(0,0,2.26-i*.183,8)
        for(const [j,p] of q.entries())bar(xyz(p,6.19+i*.099),xyz(q[(j+1)%8],6.19+i*.099),.081,i%2?gold:maroon)
      })
      cyl(0,0,.42,7.04,7.14,0xf9c977,LIGHT)
    })
    roof(A,0,0,9.74,7.07,6.27,1.77,4.84,1.61)
    box(0,-1.56,6.3,2.59,7.31,8.54,maroon)
    roof(A,0,-1.47,7.42,3.79,8.55,.92,4.18,.64)
  })
}
