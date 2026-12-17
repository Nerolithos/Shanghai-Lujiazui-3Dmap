// Nanjing Road East, along the gold band from Fujian Road to Jiangxi Road.
// Coordinates are local east/south metres. Faces follow surveyed OSM boundaries;
// y values, glazing modules and rooftop plant are reference-based studies, not BIM.
import {local,loop,rect,radial,mix,xyz,GLASS,WALL,GEM,LAMP,LIGHT,METAL,TIMBER,PUNCHED,SCREEN,BRICK,TILE,ROOF} from '../city25/fabric.js'

const {PI,cos,sin,hypot,abs,max,min,round}=Math
const ink=0x252830,brass=0xb68c51,gold=0xf4c579,flax=0xe4d5b9,frost=0xc2cecc,
  iron=0x465054,tea=0x654434,bordeaux=0x751e25,slate=0x606966,denim=0x456477,
  night=0x253943,fog=0x7f979e,WARM=15,AUREOLE=16
const both=[-1,1],spans=(w,n)=>Array.from({length:n},(_,i)=>(i+.5-n*.5)*w/n)
const at=(a,p,i,fn,end=i+1)=>a.edge(p[i],p[end%p.length],fn)
const shift=(p,x,z)=>p.map(([u,v])=>[u+x,v+z])
function ledge(a,p,y,t,d,mat,kind=0){
  // Wrap the ends as well as the long straight sections, preserving all chamfers.
  a.walls(p,w=>a.box(0,0,w+d*.41,d,y-t,y,mat,kind))
}
function envelope(a,p,h,face,wash,skip,pitch=3.6,grid=2.96){
  a.walls(p,(w,i)=>a.panel(0,0,w,0,h,face,skip.includes(i)?wash:PUNCHED,grid,pitch))
  a.cap(p,h,0x77746a,TILE)
  ledge(a,p,h,.24,.49,face,WARM)
  a.detail(()=>a.walls(p,w=>a.box(0,-.13,w,.27,h,h+.36,face,TILE)))
}
function plant(a,x,z,w,d,y,t,colour=slate){
  a.box(x,z,w,d,y,y+t,colour,SCREEN)
  a.box(x,z,w+.21,d+.19,y+t,y+t+.14,iron,METAL)
  const n=max(1,Math.floor(w/2.3)),R=min(w/n,d)*.38
  a.detail(()=>{for(const u of spans(w,n)){
    a.cyl(x+u,z,R,y+t+.14,y+t+.25,ink,METAL,14)
    for(let i=0;i<5;i++)a.frame(x+u,z,i*PI/5,()=>a.box(0,0,R*1.85,.061,y+t+.25,y+t+.29,frost,METAL))
  }})
}
function rail(a,x,z,w,y,h,c){
  a.box(x,z,w,.095,h-.08,h,c,METAL)
  a.box(x,z,w,.067,y+.11,y+.16,c)
  for(const u of spans(w,Math.ceil(w/.26)))a.box(x+u,z,.035,.045,y,h,c,METAL)
}
function mould(a,x,z,w,b,t,d,c,kind=WARM){
  for(const s of both){
    a.box(x+s*(w-d)/2,z,d,d*1.28,b,t,c,kind)
    const y=s<0?b:t-d
    a.box(x,z,w-2*d,d*1.28,y,y+d,c,kind)
  }
}
function fan(a,x,z,cx,cy,r,rr,c,kind,seg=20){
  const pt=i=>[x+r*cos(2*PI*i/seg),cy+rr*sin(2*PI*i/seg),z]
  for(let i=0;i<seg;i++)a.face(c,kind,[[cx,cy,z],pt(i),pt(i+1)])
}
function halo(a,x,z,y,r,h,t,c,kind=METAL,from=0,to=2*PI,n=24){
  const pt=(i,k)=>{const u=from+(to-from)*i/n;return [x+(r+k)*cos(u),y+(h+k)*sin(u),z]}
  for(let i=0;i<n;i++)a.face(c,kind,[pt(i,t),pt(i+1,t),pt(i+1,0),pt(i,0)])
}
function lightbox(a,x,z,w,b,t,col,frame=ink){
  a.box(x,z,w,.24,b,t,frame,METAL)
  a.panel(x,z+.126,w-.22,b+.11,t-.11,col,LAMP)
}
function blade(a,x,z,y,t,label,c,trim,letter,width=1.45){
  // A two-sided hanging blade, perpendicular to the facade.
  a.frame(x,z,PI/2,()=>{
    a.box(0,0,width,.26,y,t,c,TIMBER)
    for(const s of both)a.frame(0,0,s<0?PI:0,()=>{
      mould(a,0,.156,width,y,t,.058,trim,METAL)
      const size=min(width*.84,(t-y-.36)/label.length),step=(t-y-.36)/label.length
      for(const [j,l] of [...label].entries()){
        const m=t-.18-(j+.5)*step
        a.sign(l,0,.185,size,m-size*.5,m+size*.5,letter)
      }
    })
    for(const v of [t-.51,y+.48])a.box(width*.5+.3,0,.92,.12,v,v+.15,iron,METAL)
  })
}
function lights(a,x,z,w,b,t,n,pane,c=iron,k=WALL){
  const u=w/n
  a.panel(x,z,w,b,t,pane,k,u,t-b)
  for(let i=0;i<=n;i++)a.box(x+i*u-w*.5,z+.018,.104,.19,b,t,c,METAL)
  a.detail(()=>{
    for(let i=0;i<n;i++){
      const m=x+(i+.5)*u-w/2
      a.panel(m,z+.035,.045,b,t-.73,c,METAL)
      a.panel(m,z+.044,u-.055,t-.76,t-.71,c,METAL)
      if(i===n>>1)for(const s of both)a.box(m+s*.13,z+.094,.039,.069,b+.83,min(b+1.58,t-.21),brass,METAL)
    }
  })
}
function windowBay(a,x,z,w,y,h,c,pane=night,pier=.108){
  a.panel(x,z,w+.14,y-.09,h+.09,c,TILE)
  a.panel(x,z+.024,w,y,h,pane,WALL,w/2,h-y)
  a.box(x,z+.05,w+.26,.32,y-.09,y+.023,c,WARM)
  a.detail(()=>{
    for(const s of both)a.box(x+s*(w+pier)*.5,z+.04,pier,.145,y,h+.07,c,TILE)
    a.panel(x,z+.04,w,y+(h-y)*.68,y+(h-y)*.68+.068,iron,METAL)
    a.panel(x,z+.042,.056,y,h,iron,METAL)
    a.panel(x-.055,z+.039,.038,y+.12,h-.15,0xa8b1af)
  })
}
function arch(a,x,z,w,y,t,rise,col,glass,m=.19){
  const v=t-rise,r=w/2,i0=[x,v,z]
  const arc=(i,d=0,b=0)=>[x+(r+d)*cos(i*PI/14),v+(rise+d)*sin(i*PI/14),z+b]
  a.panel(x,z,w,y,v,glass,GEM,r,v-y)
  for(let i=0;i<14;i++){
    const q=arc(i),n=arc(i+1)
    a.face(glass,GEM,[i0,q,n],[.5,0,(q[0]-x)/w+.5,(q[1]-v)/rise,(n[0]-x)/w+.5,(n[1]-v)/rise])
    a.face(col,WARM,[arc(i,0,m),arc(i,m,m),arc(i+1,m,m),arc(i+1,0,m)])
    a.face(iron,0,[q,n,arc(i+1,0,m),arc(i,0,m)])
  }
  for(const s of both)a.box(x+s*(w+m)*.5,z+m/2,m,m,y,v,col,WARM)
  a.panel(x,z+.045,w,v-.09,v+.045,col,METAL)
  a.detail(()=>{
    for(const s of both)a.box(x+s*w*.25,z+.042,.072,.122,y,v,iron,METAL)
    for(let i=2;i<14;i+=2)a.bar([x,v,z+.062],arc(i,0,.062),.033,brass,METAL)
    a.box(x,z+m,w*.132,m*.84,t-.08,t+.29,col,AUREOLE)
  })
}
// Profiled Chinese eaves: a ridge, rising tips at both ends and concave
// ceramic courses. The sloped tile faces are actually visible from above.
function eaves(a,x,z,w,y,depth,rise,col,trim){
  const point=(u,t)=>[x+w*.5*u*(.9+.1*t),y+rise*(1-t)**1.62+rise*.5*(abs(u)**7)*(.46+.54*t),z+depth*t]
  const n=Math.ceil(w/.265)
  for(let i=0;i<n;i++){
    const u=2*i/n-1,v=2*(i+1)/n-1,near=point(u,1),last=point(v,1)
    for(let k=0;k<5;k++){
      const t=k/5,b=(k+1)/5
      a.face(col,ROOF,[point(u,t),point(u,b),point(v,b),point(v,t)],[i,t*5,i,b*5,i+1,b*5,i+1,t*5])
    }
    a.face(trim,TIMBER,[near,last,xyz([last[0],last[2]],last[1]-.18),xyz([near[0],near[2]],near[1]-.18)])
    a.detail(()=>{
      for(let k=0;k<4;k++)a.bar(point(u,k*.25),point(u,(k+1)*.25),.047,col,0,5)
      a.bar(near,[near[0],near[1]-.02,near[2]+.081],.088,trim,0,7)
    })
  }
  for(const s of both){
    for(let k=0;k<5;k++)a.bar(point(s,k*.2),point(s,(k+1)*.2),.102,trim,0,6)
    const p=point(s,1)
    a.bar(p,[p[0]+s*.17,p[1]+.34,p[2]+.08],.103,col,0,6)
  }
  a.box(x,z+depth*.4,w*.91,depth*.81,y-.135,y-.018,tea,TIMBER)
  a.detail(()=>{for(const u of spans(w*.83,round(w/1.12))){
    for(let i=0;i<3;i++)a.box(x+u,z+depth*(.27+i*.093),.24+i*.17,depth*(.44+i*.17),y-.8+i*.22,y-.58+i*.22,trim,TIMBER)
  }})
}

// Eyeglass shops on either side of a glazed stair. Reverse face carries
// its own lightbox so the letters read correctly from either approach.
function optician(a,r){
  const q=local(r)
  envelope(a,q,23.1,0x914840,TILE,[0],3.68,2.3)
  at(a,q,0,w=>{
    const l=w/2,ox=l*.456
    lights(a,0,.08,w-.7,.34,4.14,8,night,brass)
    a.box(0,.25,w-.22,.53,4.17,5.81,bordeaux,TIMBER)
    a.sign('吴良材眼镜',0,.53,8.96,4.35,5.61,gold)
    a.box(0,.13,w-.05,.31,5.88,22.2,0x5a3537,TILE)
    for(const s of both){
      for(const [j,v] of [6,9.9,13.8,17.7].entries()){
        lights(a,s*ox,.302,7.09,v+.17,v+3.42,4,j===1?0x7c7d7d:0x58636a,ink)
        a.box(s*ox,.26,7.71,.68,v+3.44,v+3.82,0xb9755d,TILE)
      }
      for(const d of [l-.49,1.18])a.box(s*d,.24,.78,.65,5.8,23.75,0x8c3530,TILE)
      a.panel(s*(l-.48),.594,.095,6.2,23.1,0xf69c74,LAMP)
      for(let j=0;j<5;j++)a.box(s*ox,.36,8.6,.75,5.86+j*3.9,5.96+j*3.9,brass,METAL)
      for(const pos of [5.55,19.89])a.box(s*(l-.55),.2,1.22,.93,pos,pos+.23,brass,METAL)
    }
    a.panel(0,.59,1.73,6,22.9,0x385465,GLASS,.88,3.61)
    a.box(0,.32,w-.18,.84,22.14,22.62,tea,WARM)
    blade(a,l-1.2,1.66,6.28,20.51,'吴良材眼镜',0x85202c,brass,flax,2.02)
    a.detail(()=>{
      for(const s of both)a.frame(l-1.2,1.66,s*PI/2,()=>{
        for(const t of both)halo(a,.57*t,.195,6.28,.49,.40,.112,0xfdb769,LAMP)
        a.panel(0,.2,.26,6.21,6.35,0xfdb769,LAMP)
      })
      for(const x of spans(w-.5,10)){
        a.box(x,.16,1.37,.22,.24,.78,0x32282a,TIMBER)
        a.box(x,.23,1.44,.28,.78,.83,brass,METAL)
        for(const y of [1.06,1.61,2.22]){
          a.box(x,.17,1.3,.18,y-.22,y-.17,0x978467)
          for(const s of both)halo(a,x+.20*s,.23,y,.177,.106,.023,0xf5ca8b,METAL,0,2*PI,14)
        }
      }
    })
  })
  plant(a,-1,-6,6,3,23.1,1.9)
  a.frame(1,5,.351,()=>a.box(0,0,13,2.3,23.1,23.58,0x677165,GLASS))
}
function pharmacy(a,r){
  const q=local(r),peach=0xdfb4a7,sky=0x61949b,cedar=0x88372b
  envelope(a,q,31.72,peach,TILE,[1],3.84)
  at(a,q,1,w=>{
    const l=w*.5
    for(const s of both){
      // Seven cut-stone bay shelves, and two chamfered glazed turrets.
      const x=4.89*s,d=(l-1.21)*s
      const bay=shift([[-1,-.24],[1,-.24],[1,.4],[.67,.83],[-.67,.83],[-1,.4]],d,0)
      a.prism(bay,0,1.1,0xb79a7f,TILE)
      a.prism(bay,1.1,32.31,sky,WALL,3.87,1.1,1.13)
      ledge(a,bay,32.48,.17,.17,brass,METAL)
      for(const y of [1.09,4.97,8.84,12.71,16.58,20.45,24.32,28.19])ledge(a,bay,y+.12,.21,.13,brass,METAL)
      for(let j=0;j<6;j++){
        const y=8.85+3.68*j
        lights(a,x,.092,3.82,y,y+2.19,4,0x56757b,0x785631)
        a.box(x,.24,4.17,.68,y-.28,y+.045,0xbf907e,WARM)
        a.detail(()=>{
          for(const v of [-1.51,-1.15,-.27,.27,1.15,1.51])a.box(x+v,.33,.15,.47,y-.73,y-.26,peach)
          a.panel(x,.221,3.77,y+1.56,y+1.635,brass,METAL)
        })
      }
      a.cyl(s*3.18,.36,.277,0,4.7,cedar,TIMBER,12)
      for(const v of [0,.23,3.64,4.39])a.cyl(s*3.18,.36,.38,v,v+.21,v<1?slate:brass,METAL,12)
      a.detail(()=>{
        for(const j of [3.75,5.15]){
          const u=j*s
          a.bar([u,4.53,.73],[u,3.91,.73],.032,ink)
          a.cyl(u,.73,.18,3.81,3.96,brass)
          a.cyl(u,.73,.375,3.29,3.81,0xc03225,LAMP,12,.25)
          a.cyl(u,.73,.174,3.12,3.29,brass)
          a.cyl(u,.73,.043,2.86,3.14,0xf4b050,LAMP)
        }
      })
    }
    a.box(0,.32,5.71,.75,8.81,30.14,0xeee0bc,WARM)
    lights(a,0,.704,5.17,9.1,29.75,6,0x3e6470,brass)
    a.box(0,.839,2.81,.29,9.55,29.32,0x332039,TIMBER)
    mould(a,0,.99,2.83,9.64,29.21,.087,brass,METAL)
    for(const [i,s] of [...'蔡同德堂'].entries()){
      const m=26.05-4.48*i
      a.sign(s,0,1.058,2.31,m-1.54,m+1.54,gold)
    }
    for(const y of [0,.42])a.box(0,.21,13.12,.37,y,y+.17,0xa5876d)
    lights(a,0,.19,13.11,.26,4.28,6,0x473e3d,tea)
    a.box(0,.48,13.24,.72,3.83,5.12,cedar,TIMBER)
    a.box(0,.93,4.92,.18,3.85,5.01,0x2f1c1d)
    a.sign('蔡同德堂',0,1.051,4.38,3.94,4.9,gold)
    eaves(a,0,.25,14.08,5.57,1.7,1.21,0xd3994d,0x99552b)
    a.box(0,.53,8.61,.99,6.21,7.3,tea,TIMBER)
    a.sign('始创于一八八二年',0,1.048,5.13,6.41,7.05,gold)
    eaves(a,0,.26,10.99,7.46,1.47,1.28,0xcf8943,0x9b592a)
    eaves(a,0,.08,14.77,30.4,1.13,1.22,0xb67135,tea)
  })
  a.frame(-1,-2,.355,()=>{
    a.box(0,0,8.72,17,31.72,32.24,0x9f6046,TILE)
    plant(a,0,-3,5.78,3.06,32.24,1.31)
    a.detail(()=>{for(const x of both)rail(a,x*2.45,6,3.9,32.24,33.02,iron)})
  })
}

function jewellers(a,r){
  // Keep the real *straight* party-wall plan. The familiar round corner with a
  // roof pavilion is a different branch; it cannot be transplanted here.
  const q=local(r),stone=0xddd0b8
  envelope(a,q,15.72,stone,TILE,[5],4.73)
  at(a,q,5,w=>{
    const b=w/6
    for(const [i,x] of spans(w,6).entries()){
      lights(a,x,.05,b-.39,.45,3.96,2,0x4d4441,brass)
      arch(a,x,.09,b*.626,6.01,9.83,1.15,stone,0x393534,.207)
      windowBay(a,x,.075,b*.601,11.31,14.29,stone,0x434045)
      for(const y of [5.84,10.86,14.78]){
        a.box(x,.17,b*.89,.63,y-.18,y,stone,WARM)
        if(y===10.86&&i%3!==0)a.detail(()=>rail(a,x,.49,b*.81,y+.02,y+.87,0x43382a))
      }
      const xx=x-b/2+.24
      a.box(xx,.12,.423,.62,5.55,14.95,stone,WARM)
      a.detail(()=>{
        for(const d of [-.124,0,.124])a.panel(xx+d,.437,.046,6.22,14.33,0xb9a688)
        for(const y of [5.54,5.78,14.4,14.65])a.box(xx,.22,.69,.78,y,y+.19,flax,AUREOLE)
        for(const s of both){
          const xx=x+s*b*.273
          a.box(xx,.31,b*.332,.59,.31,.86,0x493c2a,METAL)
          a.box(xx,.36,b*.339,.54,.86,.967,0xdfb880,LIGHT)
          halo(a,xx,.3,1.64,.377,.475,.046,brass,METAL)
          a.cyl(xx,.285,.086,1.09,1.29,gold,METAL,6)
        }
      })
    }
    a.box(0,.23,w,.492,4,5.63,0x332726,TIMBER)
    a.box(-w*.32,.55,w*.353,.179,4.07,5.56,0x751c29)
    a.sign('周大福',-w*.32,.657,4.38,4.26,5.35,flax)
    a.sign('老凤祥银楼',w*.17,.5,8.28,4.14,5.4,gold)
    for(const y of [5.81,10.6,14.92,15.27])a.box(0,.16,w+.18,.79,y-.14,y+.091,flax,WARM)
    for(const x of spans(w-.4,29))a.box(x,.36,.23,.281,14.95,15.27,0xc5b397)
    blade(a,w*.394,1.63,5.72,15.03,'老凤祥银楼',0x392419,brass,gold,1.62)
    a.detail(()=>{
      for(const s of both)a.frame(w*.394,1.63,s*PI/2,()=>{
        halo(a,0,.22,15.63,.739,.739,.084,gold,LAMP)
        for(let i=0;i<6;i++){
          const u=i*PI/3
          a.bar([0,15.62,.243],[.6*cos(u),15.62+.6*sin(u),.25],.066,brass,METAL)
        }
      })
    })
    a.frame(0,-14.1,0,()=>{
      a.box(0,0,14.7,12,15.72,16.17,0x776957,TILE)
      for(const s of both)a.box(4.21*s,0,3.3,10.6,16.17,16.78,0x70807d,GLASS)
      plant(a,0,-3,3.62,2.8,16.17,1.41)
    })
  })
}
function scrolls(a,r){
  const q=local(r),rice=0xe6e0d3,wood=0x88583d,moss=0x2a3f38,tin=0x5e6262
  envelope(a,q,17.68,rice,TILE,[3,4],4.3)
  at(a,q,3,w=>{
    const H=w*.5
    for(const s of both){
      const x=s*(H-1.71)
      a.box(x,.21,3.38,.447,.03,17.98,rice,TILE)
      lights(a,x,.465,2.77,.54,4.19,2,0x395572,wood)
      eaves(a,x,.27,3.62,4.86,.871,.659,tin,wood)
      a.box(s*4.11,.36,.48,.721,0,18.24,0xd1c7b9,WARM)
      for(const y of [6.67,10.9,15.12]){
        mould(a,x,.466,2.51,y-.15,y+1.95,.072,0x8b877c)
        mould(a,x,.505,2.18,y+.072,y+1.73,.032,0xa79a82)
        for(const j of both)for(const c of both){
          const u=x+j*1.063,v=y+.89+c*.823
          a.panel(u,.537,.34,v-.033,v+.033,0x988776)
          a.panel(u,.544,.07,v-.215,v+.215,0x988776)
        }
      }
      a.box(x,.45,3.64,.781,17.63,17.95,0xbeb8ac,TILE)
      eaves(a,x,.13,3.62,17.91,.72,.43,tin,wood)
    }
    lights(a,0,.071,7.09,.19,5.11,4,0x655a50,wood)
    for(const x of [-3.62,-2.35,2.35,3.62]){
      a.box(x,.519,.379,.59,.03,5.53,wood,TIMBER)
      a.box(x,.51,.441,.636,.03,.37,slate,TILE)
    }
    a.box(0,.47,7.61,.842,4.36,5.68,tea,TIMBER)
    a.box(0,.995,4.78,.24,4.12,5.82,0x38251b,TIMBER)
    a.sign('朵云轩',0,1.126,3.88,4.38,5.57,gold)
    eaves(a,0,.06,8.79,6.03,1.87,1.18,tin,wood)
    mould(a,0,.116,6.58,7.44,16.88,.097,0x8e8679)
    mould(a,0,.145,6.23,7.61,16.72,.038,0xb9aa96)
    for(const [j,s] of [...'朵雲軒'].entries()){
      const y=13.71-j*2.48
      a.sign(s,0,.187,1.96,y,y+2.06,moss)
    }
    a.box(0,.34,8.82,.81,17.38,17.96,rice,WARM)
    eaves(a,0,.09,9.46,17.98,1.12,.69,tin,wood)
    a.detail(()=>{
      for(const x of [-3.01,3.01])for(const y of [2.8,3.3,3.8])mould(a,x,.58,.86,y,y+.434,.047,wood)
      for(const s of both)a.box(s*4,.46,.26,.44,0,.57,slate,TILE)
    })
    a.box(0,-14,6.4,14.63,17.68,18.68,tin,GLASS)
    for(const x of both)plant(a,x*4.83,-20.6,2.36,5,17.68,1.86)
  },5)
}
function provisions(a,r){
  const q=local(r),limestone=0xe0d9c9,canvas=0x65788a
  envelope(a,q,14.55,limestone,TILE,[1,2,3],4.19)
  at(a,q,3,w=>{
    for(const x of spans(w,5)){
      windowBay(a,x,.05,2.02,5.86,8.63,limestone,0x4e5b5c)
      windowBay(a,x,.05,2.02,9.69,12.56,limestone,0x405156)
      a.box(x,.09,2.47,.425,8.83,9.16,0xb9ad96,WARM)
    }
    for(const y of [5.68,12.91,13.12,14.32])a.box(0,.23,w+.2,.61,y-.16,y,0xc9bca2,WARM)
    a.sign('邵万生',0,.186,6.61,13.24,14.225,0x962429)
    for(const x of spans(w-.31,2)){
      lights(a,x,.064,w*.5-.69,.16,3.66,4,0x705141,tea)
      const width=w*.5-.66
      for(let i=0;i<42;i++){
        const u=x+width*(i/42-.5),v=u+width/42,c=i%2===0?canvas:flax
        a.face(c,0,[[u,3.49,1.211],[v,3.49,1.211],[v,4.09,.315],[u,4.09,.315]])
        a.panel((u+v)/2,1.211,v-u,3.24,3.49,c)
      }
      a.detail(()=>{
        for(const u of spans(width,5)){
          a.box(x+u,.34,1.12,.48,.23,.84,0x82583b,TIMBER)
          a.box(x+u,.34,1.26,.54,.84,.98,brass)
          for(let j=0;j<3;j++){
            const R=.135+.02*j
            a.cyl(x+u+(j-1)*.34,.37,R,.98,1.18+j*.071,0xa7472d,TIMBER,7,R*.88)
            a.cyl(x+u+(j-1)*.34,.37,R,1.18+j*.071,1.24+j*.071,brass,0,7)
          }
        }
      })
    }
    a.box(0,.29,w,.518,3.89,5.58,0xead8b8,WARM)
    a.sign('邵 万 生',0,.574,4.63,4.38,5.38,0xaf551e)
    a.sign('1852',0,.577,1.62,4.01,4.34,0x9e7139)
    a.sign('上海特产',-5.49,.579,3.53,4.38,5.14,0xb23626)
    a.sign('食品公司',5.49,.579,3.54,4.38,5.14,0xb23626)
    for(const u of spans(w,27))a.box(u,.24,.189,.41,14.06,14.25,limestone)
  })
  for(const i of [1,2])at(a,q,i,w=>{
    const n=round(w/3.19)
    for(const x of spans(w,n)){
      for(const y of [5.84,9.67])windowBay(a,x,.063,1.66,y,y+2.8,limestone,0x465963)
      if(i===2)arch(a,x,.086,2.71,.27,4.3,1.06,limestone,0x405063)
      else windowBay(a,x,.04,1.94,1.24,3.64,limestone)
    }
    for(const v of [5.39,13.18,14.18])a.box(0,.1,w,.44,v,v+.17,0xb5a88f)
  })
  a.frame(0,-1,.36,()=>{
    const deck=rect(0,0,10.95,22.97),top=rect(0,0,.53,15.41)
    a.skin(deck,top,14.55,16.58,0x584d48,ROOF)
    a.cap(top,16.58,0x817467)
    for(const s of both)plant(a,0,s*12.71,6.33,1.81,14.55,.9)
  })
}
function nankin(a,r){
  const q=local(r),cream=0xe1d8c9,umber=0x594036,ironwork=0x312b26
  envelope(a,q,25.55,cream,TILE,[0,1,4,5,6],3.62,2.98)
  for(const i of [0,1,4,5,6])at(a,q,i,w=>{
    const n=i===5?19:i===0?1:5,b=w/n
    lights(a,0,.08,w-.23,.16,3.82,n,night,umber)
    for(const [k,x] of spans(w,n).entries()){
      const balcony=i===0||(i===5&&k%4!==0&&k!==18)
      for(let j=0;j<6;j++){
        const y=5.13+j*3.44,wd=(i===0?.308:(k%4===0?.36:.56))*b
        windowBay(a,x,.076,wd,y,y+2.09,cream,0x353536)
        if((j>1&&j<5&&balcony)||(j===5&&i===0)){
          const bw=b*(i===0?.757:.88)
          a.box(x,.495,bw,1.147,y-.249,y-.09,cream,WARM)
          a.detail(()=>{
            rail(a,x,1.032,bw,y-.09,y+.77,ironwork)
            for(const s of both)a.frame(x+s*bw/2,.52,s*PI/2,()=>rail(a,0,0,1,y-.09,y+.77,ironwork))
          })
        }
      }
      a.box(x-b*.5+.19,.182,.34,.44,0,3.98,cream)
      if(k%4===0)a.box(x+b*.455,.106,.255,.29,4.3,24.55,0xc7baac,TILE)
    }
    if(i===0||i===5)for(const y of [4.08,8.1,24.57])a.box(0,.108,w+.04,.53,y-.171,y+.09,0xbeaa98,WARM)
    if(i===5){
      const u=w*.095
      a.box(u,.37,20.2,.826,.085,4.12,0x864838,TILE)
      lights(a,u,.802,7.49,.17,3.19,4,denim,brass)
      a.box(u,1.52,14.34,3.14,3.37,4.18,0x704331,METAL)
      a.panel(u,3.12,14.09,3.37,3.46,0xffc278,LIGHT)
      a.sign('南京饭店',u,3.132,5.84,3.49,4.08,gold)
      blade(a,w*.395,1.49,12.6,22.68,'南京饭店',0x332c30,iron,flax,1.6)
      for(const x of [u-5.42,u+5.42])a.cyl(x,2.77,.17,.04,3.37,brass,METAL,10)
    }
  })
  at(a,q,5,w=>{
    for(const x of spans(w*.91,4))plant(a,x,-7.18,5.74,3.33,25.55,1.57,0xa6a296)
    a.detail(()=>{rail(a,0,-1.11,w-.8,25.55,26.39,ironwork)})
  })
}

// Henderson Metropolitan: the passage for East Nanjing Road station exit 2
// is an actual gap. No underlying cap, skirting or glazing across this edge.
// local() reverses the source winding: raw 7..8 is edge 2 after cleaning.
function hendersonProxy(a,r){
  const q=local(r)
  a.walls(q,(w,i)=>a.panel(0,0,w,i===2?4.31:0,23.62,0x617887,WALL,2.25,4.62))
  a.cap(q,23.62,slate)
  a.prism([q[0],q[1],mix(q[1],q[2],.774),[-15.47,13.29],q[8],q[9],q[10]],23.62,97.6,0x637e98,GLASS,4.05,23.62,1.66,slate)
}
function henderson(a,r){
  const q=local(r),al=0xafbec3,wh=0xdde1de,deep=0x203743,g=0x4c7181
  a.walls(q,(w,i)=>{
    const start=i===2?4.31:0
    a.panel(0,0,w,start,23.62,deep,WALL,2.08,4.64)
    if(i===2){a.panel(0,.056,w,4.32,23.56,g,GEM,1.5,3.71);return}
    if(i===3){
      a.panel(0,.047,w,.05,23.56,g,GEM,1.5,3.71)
      return
    }
    if(i===4){
      // Factory white portal, two-storey shop glazing and media return.
      const x=-w*.115
      a.box(x,.21,31,.48,.03,11.53,wh,TILE)
      lights(a,x,.477,29.1,.06,11.17,13,night,0x8f999d,GEM)
      a.panel(x,.68,6.42,7.38,9.29,ink)
      a.sign('Apple',x,.705,5.51,7.53,9.02,0xf6f3e5)
      for(const dx of [-5,0,5])mould(a,x+dx,.558,4.8,.05,3.34,.09,al,METAL)
      for(let j=0;j<2;j++)lights(a,j?w*.334:-w*.426,.13,j?19.07:9.59,.16,11.45,j?9:5,g,al)
      a.panel(0,.065,w,11.52,23.56,g,GEM,1.571,4)
      for(const u of spans(w-.12,39))a.box(u,.23,.123,.65,11.56,23.62,al,METAL)
      a.box(x+1,.55,23.96,.427,11.57,23.26,ink,METAL)
      a.panel(x+1,.787,23.33,11.91,22.88,0x164079,LAMP)
      for(const [j,c] of [0x25549e,0x5364b6,0x9a65b1,0xc96796,0xef866b].entries()){
        const z=.804+j*.015
        for(let k=0;k<16;k++){
          const v=k/16,t=(k+1)/16
          const point=(p,pad)=>[x+1+22.7*(p-.5),15.26+sin(5.8*p+.55*j)*1.64+j*.97+pad,z]
          a.face(c,LAMP,[point(v,0),point(t,0),point(t,.69),point(v,.69)])
        }
      }
      const center=w*.368
      for(let j=0;j<=22;j++){
        const u=j/22,v=(j+1)/22
        const pos=(t,d)=>[center+14.92*(t-.5),5.24+4.64*sin(t*PI)**1.91+.068*d,d]
        if(j!==22)for(let b=0;b<4;b++){
          const d=.28+1.14*b,h=d+1.14
          a.face(g,GEM,[pos(u,d),pos(v,d),pos(v,h),pos(u,h)])
          for(const s of [d,h])a.bar(pos(u,s),pos(v,s),.068,al,METAL)
        }
        if(j%2===0)a.bar(pos(u,.28),pos(u,4.84),.055,al,METAL)
      }
      for(const s of both)a.cyl(center+6.84*s,4.265,.221,.055,5.68,wh,TILE,12)
      a.box(center,.47,14.72,.516,4.35,5.61,0x354c5c,METAL)
      a.sign('恒基名人购物中心',center,.74,11.8,4.51,5.43,flax)
      a.sign('恒基名人商业大厦',-23.94,.59,17.99,21.23,23.31,flax)
    }else{
      const n=Math.ceil(w/2.42)
      for(const x of spans(w,n))a.box(x,.162,.128,.455,.04,23.71,al,METAL)
      for(const y of [4.42,9.27,14.06,18.78])a.box(0,.154,w,.41,y-.16,y+.052,al,METAL)
      a.detail(()=>{
        for(const x of spans(w,n))a.box(x,.382,.036,.117,5.2,23.51,0xe1eff7,LIGHT)
        for(const x of spans(w,Math.ceil(w/10.8)))mould(a,x,.262,min(w*.82,4.95),.32,3.83,.12,wh,METAL)
      })
    }
  })
  a.cap(q,23.62,0x7e8986,TILE)
  ledge(a,q,23.74,.37,.51,wh,METAL)
  const north=[q[0],q[1],mix(q[1],q[2],.774),[-15.47,13.29],q[8],q[9],q[10]]
  const scale=(p,t)=>p.map(([x,z])=>[x*t,(z+17)*t-17])
  const upper=scale(north,.968)
  a.prism(upper,23.62,96.58,0x637e98,GLASS,4.05,23.62,1.66,slate)
  a.walls(upper,(w,i)=>{
    const n=max(2,round(w/3.22))
    for(const [k,x] of spans(w,n).entries()){
      const b=w/n,y=i===2&&k%3===0?95.21:96.77
      if(i===2&&k>n*.65)a.box(x,.05,b-.08,.41,23.62,48,0x345261,GLASS,4.065,1.53)
      a.box(x,.23,.189,.56,23.62,y,al,METAL)
      a.detail(()=>{
        for(const s of both)a.panel(x+s*.115,.532,.034,23.62,y,0x8dbfdc,LIGHT)
        if(i===2||i===1)for(let j=0;j<17;j++)a.panel(x,.558,.26,25.55+4.05*j,25.77+4.05*j,deep)
      })
    }
    a.box(0,.32,w,.405,96.48,97.6,al,METAL)
  })
  a.frame(-2,-22,.364,()=>{
    a.box(0,0,30,13.2,96.59,97.03,iron,SCREEN)
    for(const s of both)plant(a,7.73*s,0,11.5,5.14,97.03,.406)
  })
}

// Landmark Plaza has two opposed glazed chamfers and pyramidal caps,
// not an isolated tower extruded across the complete mall footprint.
function landmarkProxy(a,r){
  const q=local(r)
  a.prism(q,0,31.84,0xa68778,PUNCHED,4.15,0,2.9,slate)
  for(const s of both)a.frame(s*20.5,-s*7.89,.36,()=>{
    const h=s>0?65.2:68.92
    a.box(0,0,25.1,26.6,31.84,h,0xa88d84,PUNCHED,3.75,3.7)
    a.skin(rect(0,0,18.88,19.43),rect(0,0,1.64,1.46),h,h+8.45,0x507895,GEM)
  })
}
function landmark(a,r){
  const q=local(r),granite=0xaa8274,brown=0x7c584f,cap=0x487393
  envelope(a,q,31.84,granite,TILE,q.map((_,i)=>i))
  a.walls(q,(w,i)=>{
    const main=[7,15].includes(i),n=main?10:max(2,round(w/2.78))
    lights(a,0,.087,w-.31,.19,4.29,n,night,brass)
    for(const y of [4.36,5.12,8.28,19.74,20.17,30.87]){
      a.box(0,.146,w+.064,.47,y-.123,y+.047,brown,METAL)
    }
    for(const x of spans(w,n)){
      const b=w/n
      a.panel(x,.065,b*.721,8.44,19.47,0x496578,GLASS,b*.36,3.65)
      a.panel(x,.065,b*.721,20.38,30.53,0x63859b,WALL,b*.36,3.37)
      a.box(x-b*.5+.2,.125,.305,.472,8.54,30.72,0xbb9284,TILE)
      a.detail(()=>{
        for(const y of [6.18,7.15])a.panel(x,.085,b*.68,y,y+.62,0x3d4953,SCREEN)
        for(const s of both)for(const y of [8.52,20.38])a.box(x+s*b*.355,.165,.055,.37,y,y+10.11,0x986e5e,TILE)
        for(let y=8.95;y<30.73;y+=.69)a.panel(x+b*.435,.229,b*.16,y,y+.034,brown)
      })
    }
    if(main){
      a.box(0,.605,w*.905,1.647,4.48,5.11,0x584f48,METAL)
      a.panel(0,1.44,w*.867,4.61,4.68,gold,LIGHT)
      a.sign('上海置地广场',0,.153,12,5.29,6.02,flax)
    }
  })
  for(const [j,xi] of [-1,1].entries())a.frame(xi*20.5,-xi*7.89,.36,()=>{
    const Q=[[-9.6,-13.61],[9.6,-13.61],[13.21,-10.1],[13.21,10.1],[9.6,13.61],[-9.6,13.61],[-13.21,10.1],[-13.21,-10.1]]
    const h=j?65.2:68.92
    a.prism(Q,31.84,h,granite,TILE,4.2,31.84,1.6,slate)
    a.walls(Q,(w,k)=>{
      if(k%2)return
      const n=4
      for(const x of spans(w,n)){
        a.panel(x,.079,w/n*.72,32.64,h-3.72,cap,GLASS,w/n*.36,3.78)
        a.box(x+.5*w/n-.275,.176,.543,.473,32.56,h-2.36,granite,TILE)
      }
      for(const y of [33.26,44.11,55.49,h-2.64,h-.28])a.box(0,.08,w,.47,y-.17,y,brown,METAL)
    })
    const base=rect(0,0,18.88,19.43),top=rect(0,0,1.64,1.46)
    a.skin(base,top,h,h+8.45,cap,GEM,3.4,h,2.23)
    a.box(0,0,1.51,1.47,h+8.44,h+10.04,iron,METAL)
    for(let k=0;k<4;k++){
      a.bar(xyz(base[k],h),xyz(top[k],h+8.45),.16,frost,METAL)
      a.detail(()=>{for(const d of [.25,.5,.75]){
        const corner=base.map((p,i)=>mix(p,top[i],d))
        a.bar(xyz(corner[k],h+8.45*d),xyz(corner[(k+1)%4],h+8.45*d),.076,frost,METAL)
      }})
    }
  })
  // Street-to-roof blue folds along the two bevels.
  for(const i of [1,13])at(a,q,i,w=>{
    const h=i===1?65:68.8
    a.box(0,-3.12,w+1.38,6.48,4.26,h,0x7092a2,GEM,3.39,1.88)
    for(const s of both)a.box(s*(w*.5+.69),-.71,.69,2.37,4.66,h-.38,granite,TILE)
    a.box(0,.49,w*.982,1.99,4.09,5.4,0xd5c3ad,METAL)
    a.sign('置地广场',0,1.52,w*.738,4.28,5.23,0x48352b)
    a.detail(()=>{for(let y=5.16;y<h;y+=1.56)a.box(0,.122,w+.72,.102,y,y+.075,aluminium,METAL)})
  })
  a.frame(0,0,.36,()=>{for(const v of [-5,4])plant(a,0,v,6.14,4.53,31.84,1.9)})
}
const aluminium=0xbec6c9
function kai(a,r){
  const p=local(r),ochre=0xc5a783,chocolate=0x5b443b
  envelope(a,p,30.81,ochre,TILE,[3,4,5,6],3.85)
  at(a,p,3,w=>{
    const start=w/2
    for(let j=0;j<6;j++){
      const y=6.06+3.84*j
      for(const x of spans(w-.5,4)){
        lights(a,x,.041,(w-.5)/4-.46,y,y+2.98,5,0x71828c,chocolate,GEM)
        a.box(x,.21,1.35,.54,y,y+2.91,ochre,TILE)
        a.box(x,.55,1.89,.31,y+.09,y+1.48,0x7f7b75,SCREEN)
        a.detail(()=>{
          if(j>0&&j<5)for(const b of both)a.panel(x+b*2.241,.185,.824,y+.08,y+2.87,0xa29786,TIMBER)
          a.box(x,.44,1.91,.68,y+1.48,y+1.59,flax,WARM)
        })
      }
      a.box(0,.307,w+.13,.934,y-.79,y,ochre,TILE)
      a.panel(0,.785,w,y-.79,y-.681,0xb88c55,WARM)
    }
    for(const x of [-start+.36,-w*.25,.005,w*.25,start-.37]){
      a.box(x,.41,.48,.716,.04,29.22,0x846556,TILE)
      for(let j=0;j<7;j++)a.box(x,.38,.79,.97,5.93+j*3.84,6.11+j*3.84,flax,WARM)
    }
    for(const [j,x] of spans(w,4).entries()){
      lights(a,x,.117,w*.25-.69,.3,4.61,5,j===1?0x766155:denim,chocolate)
      a.box(x,.43,w*.25-.42,.875,3.75,5.39,j===0?0x2d2c30:chocolate,TIMBER)
      a.sign(['钟表','王开照相馆','上海照相','王開照相'][j],x,.885,j===1?9:6.72,3.91,5.27,flax)
    }
    const x=w*.423
    blade(a,x,1.883,6.08,24.69,'王开照相馆',0x372620,brass,flax,2.46)
    for(const s of both)a.frame(x,1.883,s*PI/2,()=>{
      fan(a,0,.166,0,26.1,1.32,1.32,0x302722,WARM)
      halo(a,0,.195,26.1,1.26,1.26,.167,gold,LAMP)
      for(let j=0;j<12;j++){
        const t=2*PI*j/12
        a.bar([.943*sin(t),26.1+.943*cos(t),.216],[1.148*sin(t),26.1+1.148*cos(t),.22],.046,gold,LAMP)
      }
      for(const [dx,dy] of [[-.629,.442],[.779,.601]])a.bar([0,26.1,.227],[dx,26.1+dy,.227],.063,gold,LAMP)
      for(const dx of [-1,0,1])a.bar([dx*.72,27.26,.2],[dx*1.13,28.12-.2*abs(dx),.207],.097,brass,METAL)
    })
    a.box(0,-11.3,28,10.84,30.81,32.16,0xad9b87,TILE)
    for(const x of spans(23,3))plant(a,x,-11.7,6.12,3.61,32.16,1.42)
  })
  for(const i of [4,5,6])at(a,p,i,w=>{
    for(let y=5.23;y<27;y+=3.84){
      lights(a,0,.111,w-.41,y,y+2.67,Math.ceil(w/2.24),fog,chocolate)
      a.box(0,.15,w,.55,y+2.68,y+3.5,ochre,TILE)
    }
    lights(a,0,.168,w-.44,.13,4.43,Math.ceil(w/2.66),night,chocolate)
  })
}
function sdena(a,r){
  const q=local(r),fawn=0x9f8780,sand=0x746566
  // A cut corner with tapered glass conservatory at the crossing.
  envelope(a,q,24.45,fawn,TILE,[2,3,4,5,6,7],4.4)
  for(const i of [2,3,5,6,7])at(a,q,i,w=>{
    if(w<4.9)return
    const n=max(2,round(w/2.38))
    lights(a,0,.091,w-.3,.2,4.02,n,denim,iron)
    a.box(0,.115,w+.076,.44,3.91,5.51,ink,METAL)
    for(let j=0;j<4;j++){
      const y=6.35+4.27*j
      for(const x of spans(w-.29,n)){
        a.panel(x,.04,w/n*.74,y,y+2.29,j===1?0x29383f:0x3c4649,WALL)
        a.box(x-.46*w/n,.061,.23,.273,y-.22,y+2.44,fawn,TILE)
      }
      a.box(0,.113,w,.31,y-.25,y-.12,sand,TILE)
    }
    if(i===6||i===2){
      const d=i===6?1:-1
      for(const [j,col] of [0x4688a3,0xdfb655].entries()){
        const x=(j-.48)*w*.348
        lightbox(a,x,.324,w*.302,8.06,20.45,col)
        for(let k=0;k<5;k++){
          halo(a,x,.484+.016*k,13.91,1.72+.33*k,1.62+.566*k,.209,j?0x393b60:0xbcecf3,LAMP,.227*k,PI*1.4+k*.11)
        }
      }
      a.sign(i===6?'潮玩坐标':'圣德娜商厦',0,.36,min(10,w*.82),4.08,5.31,flax)
      for(const y of [5.59,22.12])a.panel(0,.134,w-.161,y,y+.093,0xfdc66e,LIGHT)
      a.detail(()=>{for(const x of spans(w,12))a.box(x,.039,.091,.133,22.31,24.31,sand)})
      if(i===6)a.box(d*(w/2-1),.24,.429,.48,5.57,24.3,brass,METAL)
    }
  })
  at(a,q,4,w=>{
    const edge=(j,k)=>{const t=j/10
      return [(t-.5)*w*(1.21+.06*k),16.5-k*2.96,.18+(1+.54*k)*sin(t*PI)]}
    for(let k=0;k<4;k++)for(let j=0;j<10;j++){
      const lo=edge(j,k+1),hi=edge(j,k),end=edge(j+1,k)
      a.face(0x688a95,WALL,[lo,edge(j+1,k+1),end,hi],[j,k+1,j+1,k+1,j+1,k,j,k])
      a.bar(lo,hi,.051,iron,METAL)
      a.bar(hi,end,.063,iron,METAL)
    }
    lights(a,0,.125,w-.18,.13,4.05,3,0x98735e,brass)
    a.box(0,1.247,w+2.72,2.819,3.99,5.21,0x33333b,METAL)
    a.sign('潮玩坐标',0,2.688,6.87,4.05,5.11,0xefe3ac)
    lightbox(a,0,.385,w+2.05,16.25,23.91,0x92394a)
    halo(a,0,.53,20.1,2.31,2.31,.42,0xec9a75,LAMP)
    a.sign('TRENDY TOYS',0,.576,w+.77,19.37,20.73,flax)
  })
  a.frame(0,0,.44,()=>{
    a.box(0,0,15,23,24.45,25.28,iron,METAL)
    for(const x of [-4.1,4.1])for(const z of [-6,5])plant(a,x,z,6,4,25.28,1.57)
  })
}
// ZX consists of a west curtain wall and an east cladding slab; the two
// OSM ways are not separate buildings and must remain a single catalogue item.
function zx(a,r,records){
  const w=records.get('w160821061'),west=shift(local(w),w.xy[0]-r.xy[0],r.xy[1]-w.xy[1]),q=local(r)
  const pewter=0xb5b4b3,cold=0xf1f5f2
  for(const [i,p] of [west,q].entries()){
    const street=i?4:1
    envelope(a,p,32.5,pewter,TILE,[street],3.31)
    at(a,p,street,W=>{
      const x=i?-11.39:10.95
      lights(a,0,.134,W-.26,.19,6.19,12,night,iron)
      if(!i){
        lights(a,0,.079,W-.25,6.23,31.79,11,0x647783,aluminium,GEM)
        for(const j of [11.9,15.32,20.4,25.19,29.19]){
          a.box(0,.242,W,.24,j,j+.272,iron,METAL)
          a.panel(0,.361,W-.819,j+.292,j+.38,0x92bcff,LAMP)
        }
        a.box(1.68,.322,14.86,.52,.21,10.82,ink,TIMBER)
        lights(a,1.68,.628,8.78,.15,4.61,5,0x363848,aluminium,GEM)
        for(const s of both){
          const bolt=[[-.9,.38],[.72,4.89],[-.3,4.31],[1.05,10.66],[.63,5.81],[1.73,6.24]].map(([u,v])=>[1.68+s*(5.77+u),v,.699])
          for(const f of [[0,1,5],[1,2,4],[2,3,4],[1,4,5]])a.face(0xbef4fe,LAMP,f.map(k=>bolt[k]))
        }
        a.sign('TAMASHII NATIONS STORE',1.68,.69,10.43,5.03,6.2,cold)
        halo(a,1.68,.698,8.32,1.498,1.52,.286,0xe5424d,LAMP,.35,PI*1.79)
        a.detail(()=>{
          for(const t of spans(15,7))for(const b of [11.1,16.83,21.89])a.panel(t,.157,1.63,b,b+1.21,0x223941,METAL)
        })
        blade(a,-11.7,2.125,6.68,20.61,'创趣场',0x523f38,aluminium,cold,3.11)
      }else{
        a.box(0,.193,W,.321,6.15,30.97,0xc4c2bf,METAL)
        for(const u of spans(W,21)){
          const b=W/42
          a.face(pewter,METAL,[[u-b,6.17,.36],[u,6.17,.59],[u,30.81,.59],[u-b,30.81,.36]])
          a.face(0xe3e0d6,METAL,[[u,6.17,.59],[u+b,6.17,.36],[u+b,30.81,.36],[u,30.81,.59]])
        }
        lightbox(a,0,.727,15.64,11.9,26.03,0x273c75)
        lightbox(a,11.21,.727,5.89,11.9,26.03,0xffbb67)
        for(const [j,c] of [0x867fe4,0x6ad8f3,0xa882d4,0xf1a2c6].entries()){
          const depth=.88+.015*j
          halo(a,0,depth,18.81,6.7-.67*j,5.98-.6*j,.39,c,LAMP,j*.61,PI*1.22+j*.61)
          for(let k=0;k<5;k++)a.bar([-6.6+j*.3,13.56+k*.192,depth+.01],[.06+j*.82,22.17+k*.327,depth+.01],.052,c,LAMP)
        }
        a.sign('次元集结',.26,.99,10.32,17.37,19.65,cold)
        for(const [j,u] of spans(W,11).entries()){
          const c=[0xaf79c2,0x2c6299,0xe5869e,0xe8b95b,0x5474a5,0x669f96][j%6]
          lightbox(a,u,.751,2.57,6.01,11.69,c)
          a.detail(()=>{
            for(let k=0;k<2+j%3;k++)a.panel(u,.91,1.69,6.62+k*.22,6.73+k*.22,0xedeaff,LAMP)
            halo(a,u,.949,9.8,.671,.86,.152,0xeee1d7,LAMP)
          })
        }
        halo(a,x,.87,16.22,2.46,2.46,.241,aluminium,LIGHT,.454,PI*.936)
        halo(a,x,.87,16.22,2.46,2.46,.241,aluminium,LIGHT,PI+.454,PI*1.936)
        for(const s of both)a.bar([x+s*2,16.22+1.25,.92],[x-s*2,16.22-1.25,.92],.211,aluminium,LIGHT)
        a.panel(x,.41,5.9,3.7,5.96,0x335077,LAMP)
        a.sign('百联ZX创趣场',x,.48,5.64,4.15,5.39,cold)
      }
      a.box(0,-12.75,W*.77,10.81,32.5,33.71,0x8f8986,SCREEN)
      for(const u of both)plant(a,u*6.44,-12.21,7.8,4.26,33.71,1.891)
    })
  }
}
function young(a,r){
  const q=local(r),c=0x958978,fluted=0xbaaa92
  envelope(a,q,33.32,c,TILE,[0,1,2],4.32)
  for(const i of [0,1,2])at(a,q,i,w=>{
    const n=i===1?1:i===2?3:4
    if(i!==1)for(const x of spans(w,n)){
      const b=w/n
      arch(a,x,.118,b*.671,.12,8.395,2.155,0x53463d,0x363332,.294)
      a.box(x,.25,b*.66,.26,3.791,4.89,ink,TIMBER)
      a.sign('YOUNGOR',x,.396,b*.426,4.14,4.56,flax)
      for(const s of both){
        const d=x+s*.48*b
        a.box(d,.087,.26,.37,.18,9.733,0x9d9386,WARM)
        a.box(d,.191,.64,.59,8.71,9.47,fluted,TILE)
        mould(a,d,.516,.426,8.77,9.352,.061,brass,METAL)
      }
    }
    if(i===1)lights(a,0,.084,w-.24,.174,8.74,3,night,iron)
    for(let k=0;k<14;k++){
      const b=9.61+1.662*k
      a.face(k%2?0x948a78:0xaa9b87,METAL,[[-w/2,b,.184],[w/2,b,.184],[w/2,b+1.648,.575],[-w/2,b+1.648,.575]])
      a.box(0,.28,w+.11,.639,b-.111,b+.052,0xb39f82,METAL)
      a.panel(0,.619,w-.04,b-.034,b+.084,0xfcb973,LAMP)
      a.detail(()=>{
        for(const x of spans(w,round(w/.402)))a.face(0x706654,METAL,[[x,b+.02,.198],[x+.046,b+.02,.198],[x+.046,b+1.642,.58],[x,b+1.642,.58]])
      })
    }
    if(i!==1){
      const pos=i===2?w*.179:-w*.198
      a.sign('雅戈尔',pos,.685,7.73,28.48,30.72,flax)
      a.sign('YOUNGOR',pos,.685,7.05,27.11,28.41,flax)
    }
  })
  a.frame(0,-1,.441,()=>{
    a.box(0,0,14.7,16.4,33.32,34.11,slate,SCREEN)
    for(const z of [-4.7,3.7])plant(a,0,z,11.8,4.45,34.11,.985)
  })
}

// The landmark at 353 is the Art Deco Cishu / Mosaic corner. Paired
// casements, stepped fins, tiled lunettes and the flag staff sit on the
// actual short northeast chamfer rather than a detached clock tower.
function mosaic(a,r){
  const q=local(r),ash=0xd9c9b3,grey=0xae9f91,blue=0x334352,pearl=0xe8dec7
  envelope(a,q,32.1,ash,TILE,[0,1,2,3,8],4.04)
  for(const i of [0,1,2,3,8])at(a,q,i,w=>{
    const n=i===1?1:round(w/4.47),u=w/n
    for(const [j,x] of spans(w,n).entries()){
      const h=i===1?36.69:i===0&&j<2||i===2&&j>n-3?34.85:j%5===2?33.21:32.35
      a.box(x,.071,u+.006,.35,30.88,h,ash,TILE)
      a.box(x,.19,u+.002,.66,h-.16,h+.12,pearl,WARM)
      lights(a,x,.041,u-.67,.22,4.72,2,0x434142,ink,GEM)
      a.box(x-u*.5+.27,.206,.566,.613,0,5.16,ash,TILE)
      arch(a,x,.159,u*.694,5.76,8.84,.921,0xc5ad79,blue,.127)
      for(let k=0;k<6;k++){
        const y=9.46+k*3.69
        for(const s of both){
          const width=u*.279
          a.panel(x+u*.165*s,.062,width,y,y+2.56,blue,WALL,width,2.56)
          a.detail(()=>{
            a.box(x+u*.165*s,.108,width+.133,.23,y-.092,y+.02,pearl,WARM)
            a.panel(x+u*.165*s,.132,width,y+1.88,y+1.966,iron,METAL)
          })
        }
      }
      a.box(x-u*.437,.16,.317,.48,5.4,h-.22,ash,WARM)
      if(j%4===0)a.box(x-u*.337,.13,.167,.36,9.26,h-.51,pearl,WARM)
      a.detail(()=>{
        for(let k=0;k<5;k++){
          const xx=x+u*(k-2)*.136
          a.face(0xc49255,METAL,[[xx-u*.068,8.972,.305],[xx,8.861,.305],[xx+u*.068,8.972,.305],[xx,9.184,.305]])
        }
        for(const y of [4.51,4.73])for(const s of both)a.bar([x-u*.44,4.75,.57],[x-u*.44+.15*s,y,.58],.041,grey,METAL)
        for(const y of [10.02,14.38,18.42,26.01])a.box(x-u*.418,.458,.23,.33,y,y+.17,grey,METAL)
      })
    }
    a.box(0,.317,w+.207,.757,4.56,5.58,pearl,WARM)
    a.box(0,.43,w+.207,1.074,5.51,5.66,ash,WARM)
    if(i===1){
      a.sign('悦荟 MOSAIC',0,.721,w*.946,4.76,5.44,0x146269)
      a.sign('H&M',0,.115,2.37,3.26,4.02,0xdb2536)
      for(const [k,y] of [32.1,34.93,37.92].entries()){
        a.box(0,-1.75,7.41-k*1.92,6.32-k*1.38,y,y+3.13,ash,TILE)
        a.box(0,-1.75,7.71-k*1.92,6.68-k*1.38,y+2.94,y+3.16,pearl,WARM)
        const z=1.41-.69*k
        for(const x of spans(5.13-k*1.48,3))a.panel(x,z+.031,.468,y+.339,y+2.791,0x534b45,SCREEN)
      }
      a.cyl(0,-1.75,.538,41.07,43.71,flax,TILE,8,.424)
      a.cyl(0,-1.75,.067,43.66,48.74,brass,METAL,6)
      a.face(0xac241d,0,[[0,47.12,-1.75],[2.2,47.49,-1.34],[2.2,48.83,-1.34],[0,48.66,-1.75]])
    }
    if(i===8||i===2){
      const n=i===8?4:1
      for(const [k,v] of spans(w*.905,n).entries()){
        const x=i===8?v:5.116,colour=[0x216070,0xad2638,0xc69238,0x2d3444][k]
        a.frame(x,2.36,i===8?-PI/2:PI/2,()=>{
          a.box(0,0,3.77,.145,13.64,25.61,colour,TIMBER)
          for(const y of [13.71,25.61])a.box(0,0,4.6,.211,y,y+.176,iron,METAL)
          for(const s of both)a.frame(0,0,s>0?0:PI,()=>{
            if(!k){
              for(const [j,l] of [...'悦荟'].entries())a.sign(l,0,.096,2.35,20.63-j*2.89,23.19-j*2.89,flax)
              a.sign('MOSAIC',0,.096,3.11,15.92,16.86,flax)
            }else{
              halo(a,0,.108,22.48,1.04,1.04,.125,flax,LIGHT)
              a.sign(['','H&M','353','MOSAIC'][k],0,.109,3.05,16.47,18.34,flax)
            }
          })
        })
      }
    }
  })
  a.frame(-3,1,.378,()=>{
    a.box(0,0,45,26,32.1,32.81,0x998778,TILE)
    for(const s of both){
      const roof=rect(s*10,0,15,20),top=rect(s*10,0,11,16)
      a.skin(roof,top,32.81,34.78,0x7e9296,GLASS,1.02,32.81,1.37)
      a.cap(top,34.78,0xa0b6b9,TILE)
      for(const x of spans(11,6))a.box(x+s*10,0,.102,16,34.78,34.92,aluminium,METAL)
      for(const x of both)plant(a,s*28,x*9,7.95,4.63,32.1,1.77)
    }
  })
}
const hongyiOutline=()=>[[-15.35,-9.91],[15.65,-9.91],[16.88,-8.34],[16.88,6.52],...[...Array(17).keys()].map(i=>{
  const t=PI*i/16;return [16.39*cos(t),7.53+6.62*sin(t)]
}),[-16.76,6.27],[-16.76,-8.3]]
function hongyiProxy(a,r){
  a.prism(local(r),0,30.88,0x786e65,WALL,5.19,0,2.36,slate)
  a.frame(1,6,.374,()=>a.prism(hongyiOutline(),30.88,120.7,0x427889,GLASS,3.56,30.88,2.11,iron))
}
function hongyi(a,r){
  const q=local(r),brown=0x766658,steel=0x948d81,sapphire=0x366782
  envelope(a,q,30.88,brown,TILE,q.map((_,i)=>i),4.33)
  a.walls(q,(w,i)=>{
    const n=max(1,round(w/2.18))
    if(w<2.7)return
    lights(a,0,.079,w-.179,.16,5.69,n,night,iron,GEM)
    a.box(0,.194,w+.06,.57,5.54,6.14,iron,METAL)
    if(i===13||i===14||i===22){
      a.panel(0,.042,w,6.25,30.59,fog,GEM,w/n,4.08)
      for(const x of spans(w,n))a.box(x,.157,.168,.527,6.14,30.53,steel,METAL)
      for(const y of [8,10,12.18,19.61,20.07,23.36])a.box(0,.167,w,.576,y-.17,y+.17,brown,TILE)
      a.detail(()=>{for(let y=6.46;y<23.57;y+=.46)a.box(0,.463,w,.097,y,y+.044,steel,METAL)})
      if(i===14){
        for(const [j,col] of [0x9b584b,0x293558,0xae9476].entries()){
          const x=(j-1)*11.4
          lightbox(a,x,.526,11.31,8.18,19.86,col)
          if(j===1)a.sign('SAMSUNG',x,.673,9.13,13.36,14.77,frost)
          else{
            a.box(x,.7,4.31,.17,9.42,18.49,j?0x703e4f:0xd7c7a6,METAL)
            for(const [k,dx] of [-1.41,-.43,-1.41].entries()){
              fan(a,x+dx,.82,x+dx,17.44-(k===2?1.061:0),.46,.46,ink,0,12)
              halo(a,x+dx,.842,17.44-(k===2?1.061:0),.381,.38,.073,flax,METAL,0,2*PI,12)
            }
          }
        }
        a.sign('宏伊国际广场',0,.494,13.66,6.23,7.76,flax)
      }
    }else{
      const c=i>=2&&i<=12?WALL:SCREEN
      a.panel(0,.082,w,6.118,30.61,c===WALL?0x425667:0x676360,c,1.77,4.288)
      for(let j=0;j<6;j++)a.box(0,.131,w,.346,6.16+j*4.01,6.27+j*4.01,steel,METAL)
    }
  })
  // Compound curved LED wall in the northwest corner. A watch dial is
  // drawn entirely on the panel; no photograph or campaign assets.
  const face=[12,13,14].map(i=>q[i])
  const arc=[mix(face[0],face[1],.25),face[1],mix(face[1],face[2],.366)]
  const curve=t=>mix(mix(arc[0],arc[1],t),mix(arc[1],arc[2],t),t).map((v,i)=>v-(i?1.2:2.3))
  // Control from the OSM corner itself; do not bill the adjacent block.
  const bezel=(t,y)=>xyz(curve(t),y)
  for(let i=0;i<21;i++){
    const l=i/21,h=(i+1)/21
    for(const [b,t,c,k] of [[6.07,6.41,iron,METAL],[6.41,26.71,0x9984a9,LAMP],[26.71,27.242,iron,METAL]]){
      a.face(c,k,[bezel(l,b),bezel(h,b),bezel(h,t),bezel(l,t)])
    }
  }
  a.frame(...curve(.54),-1.981,()=>{
    a.box(0,.63,5.91,.44,8.34,24.94,0x221a33,TIMBER)
    fan(a,0,1.48,0,16.35,4.45,4.45,0x1b3148,GEM)
    halo(a,0,1.51,16.35,4.16,4.16,.32,flax,LIGHT)
    for(let j=0;j<12;j++){
      const t=j*PI/6
      a.bar([3.63*cos(t),16.35+3.63*sin(t),1.56],[4*cos(t),16.35+4*sin(t),1.56],.108,flax,LIGHT)
    }
    for(const [x,y] of [[-2,18.05],[2.63,18.35]])a.bar([0,16.35,1.58],[x,y,1.585],.175,gold,LAMP)
    for(const x of spans(11,5))a.box(x,1.35,.68,.71,27.09,27.91,iron,METAL)
  })
  a.frame(1,6,.374,()=>{
    const p=hongyiOutline()
    a.prism(p,30.88,119.66,sapphire,GEM,3.55,30.88,1.626,slate)
    for(let j=1;j<=25;j++){
      const y=30.88+3.55*j
      a.walls(p,(w,i)=>{
        const end=i===2||i===p.length-2
        a.panel(0,.037,w+.018,y-(end?1.654:.404),y,end?0xb59974:0x345166,METAL)
        if(j%5===0)a.box(0,.068,w+.018,.255,y-.069,y+.086,end?brass:0x91c2d3,METAL)
      })
    }
    for(const x of [-16.62,16.62])a.box(x,-6.39,.744,6.8,30.88,120.7,0xbb966f,TILE)
    ledge(a,p,120.66,.98,.184,sapphire,METAL)
    a.box(0,.01,22,12,119.66,120.24,iron,SCREEN)
    for(const x of both)plant(a,x*6,0,8.79,5.07,120.24,.386)
    a.detail(()=>{for(const x of both)plant(a,x*20,0,4.17,6.22,30.88,1.66)})
  })
}

// Inland skyline. Keep each lot in the same local frame as its parent.
function attached(r,records,id){
  const b=records.get(id)
  return shift(local(b),b.xy[0]-r.xy[0],r.xy[1]-b.xy[1])
}
function huashengProxy(a,r){
  const p=local(r)
  a.prism(p,0,105.39,0x889777,PUNCHED,3.24,0,3.3,slate)
  a.frame(-1,.34,.39,()=>{for(const x of [-6.8,6.8]){
    a.box(x,4,7.3,7.6,105.39,110.71,0x9a9166,PUNCHED)
    a.skin(rect(x,4,7.45,7.71),rect(x,4,2.01,2.16),110.71,113.8,brass,METAL)
  }})
}
function huasheng(a,r,records){
  const q=local(r),p=attached(r,records,'w1197628884'),sage=0x93aa91,mustard=0xc8b579,moss=0x4a685e
  a.prism(p,0,21.92,0x34363c,TILE,4.45,0,2.8,slate)
  a.prism(q,0,21.92,0x373941,TILE,4.45,0,2.8,slate)
  for(const [j,shape] of [q,p].entries())a.walls(shape,(w,i)=>{
    if((j===0&&i===13)||(j===1&&i===5))return
    const n=max(1,round(w/3.84))
    lights(a,0,.059,w-.315,.17,4.68,n,night,brass)
    for(let k=0;k<4;k++){
      const y=5.27+k*4.081
      a.panel(0,.08,w-.087,y,y+2.88,0x516375,GEM,w/n*.5,2.87)
      a.box(0,.128,w,.442,y+2.91,y+3.88,k%2?ink:mustard,TILE)
      if(w>4)for(const x of spans(w,n))a.box(x,.189,.296,.32,y-.08,y+3.18,iron,METAL)
    }
    if(w>13&&i!==4){
      a.box(0,.562,w*.82,1.31,4.159,5.71,0x59342b,METAL)
      a.sign('华盛大厦',0,1.232,7.36,4.33,5.5,flax)
    }
    a.detail(()=>{for(const x of spans(w,n))for(const y of [7.61,11.697,15.79,19.88])a.panel(x,.364,w/n*.84,y,y+.063,0xb69777,WARM)})
  })
  a.prism(q,21.92,105.39,0x547b78,GEM,3.198,21.92,1.79,slate)
  a.walls(q,(w,i)=>{
    const rounded=(i>0&&i<6)||(i>6&&i<12)
    if(!rounded){
      const n=max(2,round(w/3.64))
      for(const [j,x] of spans(w,n).entries()){
        a.box(x-w/n*.403,.16,.754,.667,21.92,105.62,sage,TILE)
        if((i===6&&j%4===0)||(i===13&&j%5===0))a.box(x-w/n*.436,.365,1.1,.84,21.74,106.12,sage,WARM)
      }
      a.detail(()=>{
        for(const x of spans(w,n))for(let k=0;k<25;k++){
          const y=22.28+k*3.192
          a.panel(x,.081,w/n*.69,y+.06,y+1.94,0x273e3d,WALL,w/n*.35,1.91)
          a.panel(x,.168,w/n*.66,y+.32,y+.39,0xc6ba80,METAL)
        }
      })
    }
    for(let k=0;k<26;k++){
      const y=22.46+k*3.192
      a.box(0,.097,w+.061,rounded?.238:.381,y+1.89,y+(rounded?2.58:3.16),mustard,TILE)
      if(k%6===5)a.panel(0,.321,w-.064,y+2.09,y+2.17,0xffdd8b,LIGHT)
    }
  })
  // Twin lantern crowns and their inset glazed drums.
  a.frame(-1,.34,.39,()=>{
    a.box(0,-3.44,19.52,10.37,105.39,107.16,moss,SCREEN)
    for(const x of [-6.8,6.8]){
      a.box(x,4,7.32,7.62,105.39,110.71,sage,GLASS,2.651,1.75)
      for(const s of both)for(const t of both)a.box(x+s*3.54,4+t*3.57,.601,.561,105.31,111.01,mustard,WARM)
      const b=rect(x,4,7.45,7.71),u=rect(x,4,2.01,2.16)
      a.skin(b,u,110.71,113.8,0xb4a056,METAL)
      a.cap(u,113.8,brass)
      for(let i=0;i<4;i++)a.bar(xyz(b[i],110.81),xyz(u[i],113.8),.131,gold,LAMP)
      a.cyl(x,4,.073,113.8,116.1,brass,METAL,6)
      plant(a,x,-3.44,5.9,3.1,107.16,.7)
    }
  })
  at(a,p,0,w=>{for(const x of spans(w*.8,3))plant(a,x,-8.83,6.12,3.94,21.92,1.85)})
}
// Financial Square. The OSM podium ring includes the entire upper slab.
// Its ONLY exposed roof apron north of that slab is [0,1,4,5].
function financeProxy(a,r){
  const p=local(r)
  a.prism(p,0,93.81,0xb8a397,GLASS,3.7,0,2.5,slate)
  a.frame(0,0,.338,()=>a.skin(rect(0,0,28,23),rect(0,0,2.78,2.42),93.81,107.2,0xb9a887,TILE))
}
function finance(a,r,records){
  const p=local(r),q=attached(r,records,'w1197628883'),rose=0xbe9e87,garnet=0x775345,gun=0x313941
  const podium=[q[0],q[1],q[4],q[5]]
  a.prism(p,0,23.16,rose,TILE,4.68,0,2.94,slate)
  a.prism(podium,0,23.16,rose,TILE,4.68,0,2.94,slate)
  for(const [j,shape] of [p,podium].entries())a.walls(shape,(w,i)=>{
    if(j===0&&i===3||j===1&&i===1)return
    lights(a,0,.13,w-.441,.061,5.95,round(w/3.57),0x605b56,gun)
    if(i===3||i===1){
      for(const x of spans(w*.504,3)){
        const b=w*.143
        arch(a,x,.135,b,7.21,20.94,b/2,0x9a7e67,gun,.204)
        for(const t of [-1,0,1])a.box(x+t*b*.25,.266,.115,.172,7.17,18.41,iron,METAL)
        for(let k=0;k<5;k++)a.panel(x,.414,b,8.17+k*2.06,8.28+k*2.06,gun,METAL)
        a.box(x-.084*w,.814,.53,1.37,0,6.94,gun,METAL)
      }
      for(const s of both){
        const x=s*w*.372
        a.box(x,.291,w*.207,.69,15.84,22.87,rose,TILE)
        fan(a,x,.671,x,19.4,1.777,1.777,gun,GEM)
        halo(a,x,.709,19.4,1.779,1.779,.166,garnet,METAL)
        for(const y of [8.09,11.92])windowBay(a,x,.101,w*.119,y,y+1.85,rose)
      }
      a.box(0,.82,w*.884,2.056,5.93,6.98,rose,TILE)
      a.panel(0,1.878,w*.717,6.05,6.13,gold,LIGHT)
      a.sign('金融广场',-w*.333,.31,5.31,3.31,4.27,gold)
      a.panel(0,.382,w*.471,3.42,4.94,0xa16f24,LAMP)
      a.sign('温州银行',0,.397,6.9,3.672,4.81,ink)
    }else{
      for(const x of spans(w,round(w/4.12)))for(const y of [7.31,11.52,15.79,19.68])windowBay(a,x,.107,2.58,y,y+2.44,rose,gun)
    }
    a.box(0,.29,w+.1,.78,22.72,23.16,0xc2a981,WARM)
  })
  const tower=p.map(([x,z])=>[x*.967,z*.967])
  a.prism(tower,23.16,93.81,0x738790,GEM,3.717,23.16,1.68,slate)
  a.walls(tower,(w,i)=>{
    const face=i%2===1
    for(let k=0;k<19;k++){
      const y=23.26+3.701*k
      if(face)for(const s of both)a.box(s*w*.374,.13,w*.251,.306,y+2.25,y+3.67,rose,TILE)
      else a.box(0,.128,w,.371,y+2.33,y+3.68,rose,TILE)
      a.detail(()=>{if(face)for(const x of spans(w*.464,6)){
        a.panel(x,.032,w*.073,y+.063,y+3.639,0x566769,GEM,w*.073,1.787)
        a.panel(x,.049,w*.071,y+3.4,y+3.58,0xb8bdbb,METAL)
      }})
    }
    if(face)for(const x of [-.257,-.085,.085,.257])a.box(x*w,.268,.864,.873,23.19,94.42,rose,TILE)
  })
  a.frame(0,0,.338,()=>{
    const base=rect(0,0,28,23),top=rect(0,0,2.78,2.42)
    for(let i=0;i<7;i++){
      const b=base.map((p,k)=>mix(p,top[k],i/7)),t=base.map((p,k)=>mix(p,top[k],(i+1)/7))
      const y=93.81+i*13.39/7
      a.skin(b,t,y,y+13.39/7,0x9a846c,TILE)
      ledge(a,b,y+.192,.29,.49,0xcdb090,WARM)
    }
    a.cap(top,107.2,garnet);a.cyl(0,0,.092,107.2,111.26,brass,METAL)
    for(const x of both)plant(a,x*9.89,-24.36,6.44,3.65,23.16,1.62)
  })
}

function shen(a,r,records){
  const p=local(r),deck=attached(r,records,'w1197841534'),neighbour=attached(r,records,'w380339892')
  // The original low block contains both Shen and Jiefang. Draw only the
  // remainder, along exact shared survey vertices. No extra tower faces.
  const apron=[...deck.slice(0,7),neighbour[0],neighbour[4],deck[10],deck[11],...p.slice(8).reverse()]
  const pearl=0xb7b5b5,teal=0x2c5370,blue=0x183d59
  a.prism(apron,0,25.92,0x636c74,WALL,3.66,0,2.02,slate)
  a.walls(apron,(w,i)=>{
    if(i>=6&&i<=7||i>9)return
    for(let j=0;j<7;j++){
      const y=.161+j*3.68
      a.box(0,.093,w+.106,.303,y+2.51,y+3.61,pearl,METAL)
      for(const x of spans(w,round(w/3.46)))a.box(x,.147,.094,.293,y,y+2.63,iron,METAL)
    }
  })
  a.prism(p,0,58.5,0x3a6984,GEM,3.214,0,1.73,slate)
  a.walls(p,(w,i)=>{
    const south=[5,6,7].includes(i)
    if(south){
      lights(a,0,.127,w-.195,.122,4.26,round(w/2.07),blue,iron)
      for(let j=0;j<9;j++){
        const y=4.39+j*3.38
        a.box(0,.151,w+.061,.521,y+2.51,y+3.37,pearl,METAL)
        a.panel(0,.068,w-.021,y+1.91,y+2.29,blue,GEM)
      }
      for(const s of both)a.box(s*(w*.5-.22),.184,.265,.471,34.74,58.48,teal,METAL)
    }else{
      for(const x of spans(w,max(1,round(w/3.36))))a.box(x,.141,.141,.351,25.92,58.51,iron,METAL)
      for(let j=0;j<18;j++)a.panel(0,.126,w,.5+3.227*j,.927+3.227*j,teal,METAL)
    }
  })
  at(a,p,6,w=>{
    // The sweep of the front curtain wall is external to the central
    // straight OSM bevel; keep its tangent ends fixed on the side seams.
    const point=(t,y)=>[(t-.5)*w,y,.47+2.289*sin(PI*t)]
    for(let k=0;k<18;k++){
      const y=.079+3.238*k,h=y+3.238
      for(let i=0;i<13;i++){
        const l=i/13,b=(i+1)/13
        a.face(teal,GEM,[point(l,y),point(b,y),point(b,h),point(l,h)],[i,0,i+1,0,i+1,1,i,1])
        a.bar(point(l,h),point(b,h),.073,iron,METAL)
        if(k<10&&(i<5||i>7)){
          for(const n of [0,.4,.8])a.bar(point(l,y+.18+n),point(b,y+.18+n),.237,pearl,METAL)
        }
        a.detail(()=>{a.bar(point(l,y),point(l,h),.029,aluminium,METAL)})
      }
    }
    a.box(0,1.68,w*.96,3.5,4.16,4.93,0x484949,METAL)
    a.sign('申大厦',0,3.49,3.88,4.23,4.85,flax)
    for(const s of both){
      const end=s*(w*.5-.15)
      a.cyl(end,.37,.941,5.09,57.88,0x316987,GEM,10)
      for(let i=0;i<16;i++)a.cyl(end,.37,1.015,5.22+3.25*i,5.43+3.25*i,0x54788e,METAL,10)
    }
  })
  for(const x of [-6,1])plant(a,x,-13.65,5.43,3.65,58.5,1.3)
  plant(a,-23.78,-4.5,8.22,3.65,25.92,1.68)
  a.frame(-.756,-10.4,.231,()=>{
    a.box(0,0,8.55,6.17,58.5,60.52,iron,SCREEN)
    a.cyl(0,0,.107,60.52,64.31,brass,METAL,8)
  })
}
function pressProxy(a,r){
  const q=local(r)
  a.prism(q,0,97.46,0x477880,GLASS,3.8,0,2.73,slate)
  const cap=q.map(([x,z])=>[x*.273+4,z*.265-2])
  a.skin(q,cap,97.46,121,0x387480,GEM)
  a.cap(cap,121,iron)
}
function press(a,r){
  const q=local(r),green=0x246568,stone=0xd4c9ac,glazing=0x225869
  a.prism(q,0,96.29,glazing,GEM,3.757,0,1.92,iron)
  a.walls(q,(w,i)=>{
    if(i===2||i===3||i===0){
      const n=round(w/3.82)
      lights(a,0,.092,w-.43,.031,5.1,n,night,brass)
      if(i===2){
        a.box(0,.551,w*.672,1.301,4.077,5.42,0x272b2e,METAL)
        a.sign('解放日报大厦',0,1.258,8.574,4.26,5.221,flax)
        for(const s of both)a.cyl(s*7.89,.822,.251,.077,4.26,stone,TILE,10)
      }
      for(let j=0;j<23;j++){
        const y=5.69+3.9*j
        const length=w*(1-(i===2?j*.006:.04)),x=(w-length)*.41
        a.box(x,.088,length,.334,y+2.44,y+3.82,stone,TILE)
        a.panel(x,.267,length,y+2.41,y+2.53,0xc2b393,METAL)
        a.detail(()=>{
          for(const t of spans(length,n)){
            a.panel(x+t,.127,.055,y,y+2.45,aluminium,METAL)
            if(j%4===1)a.panel(x+t,.199,length/n*.852,y+.116,y+.18,0x78afc3,LIGHT)
          }
        })
      }
      for(const s of both)a.box(s*(w*.5-.53),.221,1.087,.491,5.13,96.44,green,METAL)
    }else{
      for(const x of spans(w,max(1,round(w/3.41))))a.box(x,.208,.144,.457,25.92,96.41,green,METAL)
      for(let j=0;j<18;j++)a.panel(0,.172,w,26.7+j*3.81,27.17+j*3.81,stone,TILE)
    }
  })
  // Folded green crown and triangulated open truss above the parapet.
  const shoulder=q.map(([x,z])=>[x*.693+2.46,z*.702-.82])
  a.skin(q,shoulder,96.29,108.42,green,GEM,3.65,96.29,1.89)
  a.cap(shoulder,108.42,iron)
  for(const f of [.178,.464,.733]){
    const ring=q.map((p,i)=>mix(p,shoulder[i],f))
    ledge(a,ring,96.29+12.13*f,.524,.487,stone,METAL)
  }
  a.frame(1.58,-.7,.246,()=>{
    for(const s of both){
      const foot=[-8,108.53,s*6.11],ridge=[2.64,121,s*2.7],end=[9.7,108.53,s*6.11]
      a.face(green,GEM,[foot,end,ridge])
      a.bar(foot,ridge,.37,aluminium,METAL,6)
      a.bar(ridge,end,.397,stone,WARM,6)
      for(let j=1;j<=5;j++)a.bar(mix(foot,ridge,j/6),mix(end,ridge,j/6),.101,aluminium,METAL)
      a.detail(()=>{
        for(let j=0;j<4;j++)a.bar(mix(foot,end,j*.25),mix(foot,ridge,.67),.094,aluminium,METAL)
      })
    }
    for(const v of [-6.53,-2,2.83,6.96])a.box(v,0,.218,13.91,108.42,110.67,stone,TILE)
    a.bar([2.64,121,-2.7],[2.64,121,2.7],.162,frost,LIGHT)
    a.face(0x4b7687,GEM,[[-8,108.53,-6.11],[-8,108.53,6.11],[2.64,121,2.7],[2.64,121,-2.7]])
    plant(a,6.19,.31,5.45,5.56,108.42,1.69)
  })
}

export const eastEntries=Object.freeze([
  {id:"w160894921",name:"三联商厦（吴良材眼镜）",address:"南京东路456号",
   aliases:["吴良材眼镜","三联商厦","Wu Liang Cai","Sanlian Optical","南京东路456号"],
   height:23.1,build:optician,facadeNormal:[0.36,-0.93],farColor:0x914840,
   refs:["https://shanghai.chinatax.gov.cn/zcfw/zcfgk/jckss/201609/t427071.html","https://nickchan.net/shanghai-brunch-food-east-nanjing-road-during-daylight/"]},
  {id:"w160894924",name:"蔡同德堂药号",address:"南京东路450号",
   aliases:["蔡同德堂","上海蔡同德堂","Cai Tong De Tang","南京东路450号"],
   height:31.72,build:pharmacy,facadeNormal:[0.36,-0.93],farColor:0xdfb4a7,
   refs:["https://lzhbwg.mofcom.gov.cn/edi_ecms_web_front/thb/detail/1645e368e07745c497d95a5e861cdfdd","https://m.thepaper.cn/newsDetail_forward_32243438","https://www.gpsmycity.com/attractions/cai-tong-de-pharmacy-%28%29-57146.html"]},
  {id:"w160894923",name:"老凤祥银楼总店",address:"南京东路432号",
   aliases:["老凤祥银楼","老凤祥","Lao Feng Xiang","南京东路438号","南京东路432号"],
   height:15.72,build:jewellers,facadeNormal:[0.36,-0.93],farColor:0xddd0b8,
   refs:["https://sww.sh.gov.cn/zxxxgk/20151231/0023-239552.html","https://blog.livedoor.jp/camsa/archives/5709675.html","https://www.shhuangpu.gov.cn/uploadfile/6051185f-9fc3-44b3-93e3-e4aa4c122c1a/%E9%BB%84%E6%B5%A6%E5%8C%BA%E7%AC%AC%E4%BA%8C%E6%89%B9%E6%96%87%E7%89%A9%E4%BF%9D%E6%8A%A4%E7%82%B9%E5%85%AC%E5%B8%83%E5%90%8D%E5%8D%95.pdf#page=2"]},
  {id:"w160894925",name:"朵云轩",address:"南京东路422号",
   aliases:["Duo Yun Xuan","朵雲軒","朵云轩书画","南京东路422号"],
   height:17.68,build:scrolls,facadeNormal:[0.36,-0.93],farColor:0xe6e0d3,
   refs:["https://www.citynewsservice.cn/articles/cns/lifestyle/hai-streets-history-lives-on-in-the-timeless-shops-of-nanjing-road-e-7kr563zn","https://blog.livedoor.jp/camsa/archives/5709675.html"]},
  {id:"w160894922",name:"邵万生南货店",address:"南京东路414号",
   aliases:["邵万生","邵万生食品","Shao Wan Sheng","南京东路414号"],
   height:14.55,build:provisions,facadeNormal:[0.36,-0.93],farColor:0xe0d9c9,
   refs:["https://www.meet-in-shanghai.net/cn/district-level-cultural-relics-protection-point/shao-wansheng-south-store-446010/","https://www.jfdaily.com/sgh/detail?id=1110210"]},
  {id:"w414733139",name:"南京饭店",address:"山西南路200号",
   aliases:["锦江都城经典南京饭店","锦江都城经典","Nankin Hotel","Nanjing Hotel","山西南路200号"],
   inspectionCamera:{eye:[-2141,5.1,-204.8],target:[-2152.24,7.8,-199.42],fov:84},
   height:25.55,build:nankin,facadeNormal:[0.93,0.375],farColor:0xe1d8c9,"year":1929,
   refs:["https://www.huixiaoer.com/view/hotel-86123237","https://4travel.jp/travelogue/10972587","https://www.openstreetmap.org/way/414733139"]},
  {id:"w160821059",name:"恒基名人购物中心",address:"南京东路300号",
   aliases:["恒基名人商业大厦","Henderson Metropolitan","Apple 南京东路","恒基名人","南京东路300号"],
   height:97.6,build:henderson,proxy:hendersonProxy,facadeNormal:[0.418,-0.908],farColor:0x638399,"year":2010,"yearKind":"启用","measured":true,
   refs:["https://www.shlumina.com/project/50.html","https://www.ttbems.com/ttbems_govhtml2014/pdf/bps2016.pdf#page=31","https://www.shlumina.com/upload/2023-12/170175857023034900.pdf#page=27"]},
  {id:"w160895021",name:"上海置地广场",address:"南京东路409–459号",
   aliases:["置地广场","Shanghai Landmark Plaza","南京东路409号","南京东路459号","南京东路409–459号"],
   height:78.96,build:landmark,proxy:landmarkProxy,facadeNormal:[-0.365,0.931],farColor:0xaa8274,
   refs:["https://www.smartshanghai.com/venue/18586/shanghai_landmark_plaza_nanjing_dong_lu","https://www.whb.cn/zhuzhan/rd/20221231/501871.html","https://ditu.amap.com/place/B00155L1B3"]},
  {id:"w160821060",name:"王开照相馆沿街商厦",address:"南京东路378号",
   aliases:["王开照相馆","王开","Wang Kai Photo Studio","南京东路378号"],
   height:30.81,build:kai,facadeNormal:[0.418,-0.908],farColor:0xc5a783,
   refs:["https://www.meet-in-shanghai.net/en/news/hai-streets-past-and-present-on-chinas-no-1-commercial-street-964000/","https://tabicoffret.com/article/78951/"]},
  {id:"w160964966",name:"圣德娜商厦",address:"南京东路387号",
   aliases:["潮玩坐标","Trendy Toys","圣德娜","南京东路387号"],
   height:24.45,build:sdena,facadeNormal:[-0.44,0.898],farColor:0x9f8780,
   refs:["https://www.jfdaily.com/sgh/detail?id=4004898","https://www.jiemian.com/article/7270123.html"]},
  {id:"w1576980405",name:"百联ZX创趣场",address:"南京东路340–372号",
   aliases:["百联ZX","魂商店","Tamashii Nations Store","华联商厦","Bailian ZX","南京东路340号","南京东路340–372号"],
   height:32.5,build:zx,facadeNormal:[0.418,-0.908],farColor:0xb5b4b3,"extraIds":["w160821061"],
   refs:["https://english.shanghai.gov.cn/en-ShoppingCenters/20231217/b2a15a3b91e04920910a62da526eba3d.html","https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20240329/b9562716295841249822dd7e24769952.html"]},
  {id:"w160821058",name:"雅戈尔大厦",address:"南京东路328号",
   aliases:["雅戈尔","YOUNGOR","雅戈尔商业广场","南京东路328号"],
   height:33.32,build:young,facadeNormal:[0.418,-0.908],farColor:0x958978,
   refs:["https://commons.wikimedia.org/wiki/File:Nanjing_Road_Shopping_Street_in_front_of_entrance_No.3_of_East_Nanjing_Road_Station.jpg","https://www.openstreetmap.org/way/160821058"]},
  {id:"w494086374",name:"悦荟广场（慈淑大楼）",address:"南京东路353号",
   aliases:["353广场","悦荟广场","上海悦荟","慈淑大楼","Mosaic Mall","Mosaic Shanghai","南京东路353号"],
   height:43.71,build:mosaic,facadeNormal:[-0.4,0.91],farColor:0xd9c9b3,"year":1932,
   refs:["https://www.brookfieldproperties.com/en/our-properties/mosaic-shanghai-2001.html","https://thirdpage.thepaper.cn/h5/jrtt/31982647","https://travel.qunar.com/p-pl6222568","https://www.openstreetmap.org/way/494086374"]},
  {id:"w792384681",name:"宏伊国际广场",address:"南京东路299号",
   aliases:["宏伊广场","Hongyi Plaza","宏伊国际","Samsung 南京东路","南京东路299号"],
   inspectionCamera:{eye:[-1975.25,7.94,-204.7],target:[-1965.42,14.32,-187.1],fov:84},
   height:120.7,build:hongyi,proxy:hongyiProxy,facadeNormal:[-0.414,0.91],farColor:0x487387,
   refs:["https://www.zhijundichan.com/zx/436","https://brunch.co.kr/%40jigunamja/2782","https://www.hongyiguojiguangchang.cn/"]},
  {id:"w378107155",name:"华盛大厦",address:"汉口路398号",
   aliases:["华盛大厦","Huasheng Mansion","九江路399号","汉口路398号"],
   height:113.8,build:huasheng,proxy:huashengProxy,facadeNormal:[0.397,-0.918],farColor:0x90ac91,"extraIds":["w1197628884"],
   refs:["https://www.officeabd.cn/xzl/huangpu/874.html","https://office-shanghai.com/L.S.Huasheng.html","https://www.hpjrgc.cn/"]},
  {id:"w292718781",name:"金融广场",address:"九江路333号",
   aliases:["上海金融广场","Financial Square","九江路333号"],
   height:107.2,build:finance,proxy:financeProxy,facadeNormal:[-0.342,0.94],farColor:0xb8a397,"extraIds":["w1197628883"],
   refs:["https://www.hpjrgc.cn/","https://www.smartshanghai.com/venue/18598/financial_square_jiujiang_lu","https://www.sh-kuaizu.com/zlp/1675.html"]},
  {id:"w292718776",name:"申大厦",address:"汉口路266号",
   aliases:["申大厦","Sail Tower","Shen Tower","汉口路266号"],
   height:58.5,build:shen,facadeNormal:[0.61,-0.792],farColor:0x3a6984,"extraIds":["w1197841534"],
   refs:["https://www.workplace.sh.cn/product-detail/shenTower","https://sh.esf.fang.com/loupan/office/1210897690.htm","https://www.openstreetmap.org/way/1197841534"]},
  {id:"w380339892",name:"解放日报大厦",address:"汉口路300号",
   aliases:["解放大厦","Jiefang Daily Building","解放日报大楼","汉口路300号"],
   height:121,build:press,proxy:pressProxy,facadeNormal:[0.241,-0.969],farColor:0x246568,"measured":true,
   refs:["https://www.hpjfrbds.cn/index.html","https://www.jfrbds.cn/","https://www.openstreetmap.org/way/380339892"]},
])
