// Western end of the pedestrian street. See docs/nanjing70-west.md for
// footprint decisions, image provenance and limits of the reconstructions.
// Local plan: east/south. Heights and all detail dimensions are in metres.
import { BRICK, GLASS, WALL, LIGHT, LAMP, METAL, GEM, TILE, PUNCHED, ROOF, TIMBER, local, radial, rect, mix, xyz } from '../city25/fabric.js'
const {sin,cos,PI,hypot}=Math
const iron=0x293337, night=0x283c44, pane=0x557481, brass=0xc3945a, gold=0xf5c778
const ivory=0xe1d4bd, sand=0xc9b79a, chalk=0xe3e4db, zinc=0x86928e, red=0xb5272b
const warm=0xffebba, bronze=0x765237, ink=0x1c2c35, steel=0xa5b5b6
const both=[-1,1], range=n=>Array.from({length:n},(_,i)=>i)
const ticks=(span,n)=>range(n).map(i=>span*((i+.5)/n-.5))
const edge=(A,q,i,fn)=>A.edge(q[i],q[(i+1)%q.length],fn)
const scale=(q,k)=>q.map(([x,z])=>[x*k,z*k])
const rounded=(x,z,w,d,r,n=4)=>[[1,-1],[1,1],[-1,1],[-1,-1]].flatMap(([u,v],j)=>range(n+1).map(i=>{
  const a=(j-1+i/n)*PI/2
  return [x+u*(w/2-r)+cos(a)*r,z+v*(d/2-r)+sin(a)*r]
}))
function rim(A,q,y,h,c,k=0,amount=.25){
  // Panelled fascia rather than one enlarged convex hull across re-entrant corners.
  A.walls(q,w=>A.box(0,.32*amount,w+.12,amount,y,h,c,k))
}
function cornice(A,q,y,c=ivory){
  rim(A,q,y-.86,y-.62,c,0,.29);rim(A,q,y-.62,y-.16,c,0,.65)
  A.detail(()=>{rim(A,q,y-.17,y,c,0,.96);rim(A,q,y-.99,y-.88,bronze,0,.38)})
}
function parapet(A,q,y,d=.28,c=sand){A.walls(q,w=>A.box(0,-d/2,w+.05,d,y-.04,y+.76,c))}
function storefront(A,w,lo,hi,n,metal=bronze,color=night,z=.1){
  const pitch=w/n
  A.panel(0,z,w,lo,hi,color,GLASS,pitch,(hi-lo)*.77)
  A.box(0,z,w,.39,lo,lo+.28,metal)
  A.box(0,z+.15,w,.48,hi-.35,hi,metal)
  for(let i=0;i<=n;i++)A.box(i*pitch-w/2,z+.05,i===0||i===n?.2:.12,.24,lo,hi,metal,METAL)
  A.detail(()=>{
    A.box(0,z+.13,w,.13,hi-1.12,hi-1.04,metal,METAL)
    A.panel(0,z+.27,w-.04,hi-.58,hi-.51,warm,LAMP)
    // Dark central double doors; flanking cases have a diagonal glass reflection.
    ticks(w,n).forEach((x,i)=>{
      if(i===Math.floor(n/2)){
        A.panel(x,z+.02,pitch-.15,lo+.09,hi-1.16,0x151e25)
        A.box(x,z+.08,.06,.12,lo+.11,hi-1.13,metal)
        for(const s of both)A.box(x+s*.2,z+.17,.04,.11,lo+.75,lo+1.66,gold,METAL)
      }else{
        const slope=i%2?1:-1,a=x-slope*pitch*.36,b=x+slope*pitch*.29
        if(i%3===0)A.face(0x596b70,0,[[a,lo+.68,z+.026],[a+.051,lo+.68,z+.026],[b+.051,hi-1.2,z+.026],[b,hi-1.2,z+.026]])
        const height=lo+Math.min(2.66,(hi-lo)*.59)
        const products=[0xbd804a,0xcfc2a1,0x946257,0xaf8b6e,0x656952]
        for(let j=0;j<2;j++){
          const y=lo+.78+j*(height-lo-.65)*.48
          A.panel(x,z+.081,pitch*.79,y-.04,y+.026,0xc79a61,LIGHT)
          for(const [k,t] of ticks(pitch*.725,4).entries()){
            const top=y+.26+.19*(.5+.5*cos(i*4+j*3+k*5))
            A.panel(t+x,z+.072,pitch*(k%2?.089:.128),y+.025,top,products[(i+j*3+k)%5])
          }
        }
        A.panel(x,z+.076,pitch*.71,height-.052,height+.017,warm,LIGHT)
        A.box(x,z+.04,pitch*.77,.14,lo+.5,lo+.63,brass,METAL)
      }
    })
  })
}
function plaque(A,text,x,z,w,y,h,c=ink,t=warm){
  A.box(x,z,w,.19,y,y+h,c)
  A.sign(text,x,z+.109,w*.9,y+h*.125,y+h*.875,t)
}
function blade(A,word,x,y,h,width,c,t=warm,z=1.5){
  // A real two-sided perpendicular blade, not text pasted onto the parapet.
  const step=(h-.58)/word.length
  A.frame(x,z,PI/2,()=>{
    A.box(0,0,width,.39,y,y+h,c)
    for(const u of both)A.box(u*width*.49,0,.085,.46,y-.04,y+h+.04,gold,METAL)
    for(const u of both)A.frame(0,0,u>0?0:PI,()=>{
      ;[...word].forEach((ch,i)=>A.sign(ch,0,.212,Math.min(width*.84,step*.88),y+h-.25-step*(i+1)+.04,y+h-.25-step*i-.045,t))
      for(const b of [y+.09,y+h-.17])A.panel(0,.22,width*.87,b,b+.08,t,LAMP)
    })
  })
  for(const b of [y+.49,y+h-.49])A.box(x,z*.47,.24,z,b,b+.16,iron,METAL)
}
function arch(A,x,z,w,sill,spring,rise,c=ivory,glass=pane,th=.18,n=12){
  const p=(i,d)=>[x+(w/2+d)*cos(PI*i/n),spring+(rise+d)*sin(PI*i/n),z]
  A.panel(x,z-.018,w,sill,spring,glass,GLASS,w/2,spring-sill)
  for(const s of both)A.box(x+s*(w+th)*.5,z,th,.26,sill-.08,spring,c)
  for(let i=0;i<n;i++){
    const a=p(i,0),b=p(i+1,0)
    A.face(glass,0,[[x,spring,z],a,b])
    A.face(c,0,[a,p(i,th),p(i+1,th),b])
    if(i%3===0&&i)A.detail(()=>A.bar([x,spring,z+.034],[b[0],b[1],z+.034],.04,bronze))
  }
  A.detail(()=>{
    A.box(x,z+.025,w+.16,.21,sill-.12,sill+.04,c)
    A.box(x,z+.044,w,.14,spring-.05,spring+.072,bronze)
    A.box(x,z+.046,.079,.12,sill,spring,bronze)
    A.box(x,z+.044,.28,.29,spring+rise-.08,spring+rise+th+.12,c)
  })
}
function stack(A,x,z,r,lo,hi,c=ivory,n=10){
  A.cyl(x,z,r,lo+.58,hi-.66,c,0,n,r*.88)
  A.cyl(x,z,r*1.34,lo,lo+.58,c,0,n,r*1.15)
  A.cyl(x,z,r*.93,hi-.66,hi,c,0,n,r*1.45)
  A.detail(()=>{for(const y of [lo+.36,lo+.61,hi-.72,hi-.28])A.cyl(x,z,r*(y>hi-.3?1.43:1.14),y,y+.097,c,0,n)})
}
function plant(A,x,z,y,w,d,h){
  A.box(x,z,w,d,y-.02,y+h,zinc,METAL)
  A.box(x,z,w+.23,d+.23,y+h,y+h+.17,iron)
  A.detail(()=>{
    for(const i of ticks(w,Math.max(1,Math.floor(w/2.2)))) {
      const r=Math.min(.86,d*.34)
      A.cyl(x+i,z,r,y+h+.16,y+h+.32,0x485151,0,10)
      for(const j of [-1,0,1])A.box(x+i,z+j*r*.42,r*1.56,.082,y+h+.31,y+h+.36,steel)
    }
  })
}
function poster(A,x,z,w,y,h,c,t,design){
  // Original, dimensionless enamel / LED motifs. No extracted campaign
  // photos, brand claims or network textures. Layer spacing avoids z-fights.
  A.box(x,z,w,.28,y,y+h,iron)
  A.panel(x,z+.15,w-.24,y+.12,y+h-.12,c,LIGHT)
  A.detail(()=>{
    let layer=.158
    const poly=(col,...points)=>A.face(col,LIGHT,points.map(([u,v])=>[x+(u-.5)*w,y+h*v,z+layer]))
    function fill(col,...points){layer+=.005;poly(col,...points)}
    function dot(u,v,rx,ry,color,n=18){
      layer+=.006
      const p=i=>[u+cos(i*PI*2/n)*rx,v+sin(i*PI*2/n)*ry]
      for(let i=0;i<n;i++)poly(color,[u,v],p(i),p(i+1))
    }
    const band=(u,v,d,f,col)=>fill(col,[u,v],[u+d,v],[u+d,v+f],[u,v+f])
    const script=(text,u,v,d,f,col)=>{layer+=.008;A.sign(text,x+(u-.5)*w,z+layer,d*w,y+h*v,y+h*(v+f),col)}
    switch(design){
      case 'marquee':
      case 'screen':{
        const film=design==='marquee'
        for(const s of [.074,.889]){
          band(s,.035,.045,.927,0x17222a)
          // Sprocket holes are on one plane.
          layer+=.006
          for(let i=0;i<14;i++){
            const v=.061+i*.064
            poly(ivory,[s+.009,v],[s+.035,v],[s+.035,v+.031],[s+.009,v+.031])
          }
        }
        dot(.54,.63,.28,.202,film?gold:0x4c8190)
        if(film){
          for(const u of [.372,.582]){
            dot(u,.663,.12,.076,ink);dot(u,.663,.036,.024,t)
          }
          band(.301,.44,.363,.145,ink)
          fill(ink,[.651,.555],[.782,.599],[.782,.43],[.651,.475])
          for(const s of both)fill(ink,[.473,.44],[.503,.44],[.513+s*.138,.31],[.451+s*.138,.31])
          script('大上海',.5,.171,.569,.096,t)
        }else{
          for(const [i,u] of ticks(.53,4).entries())fill(i%2?0xd4b05e:t,[.42+u,.35],[.53+u,.37],[.661+u,.85],[.581+u,.83])
          script('CINEMA',.5,.151,.69,.075,t)
        }
        break
      }
      case 'perfume':
      case 'lipstick':{
        const b=design==='perfume'
        dot(.51,.57,.368,.273,b?0xd6b77f:0xb35861)
        if(b){
          band(.31,.31,.398,.329,0x713747);band(.354,.354,.31,.239,0xf4d2a2)
          band(.411,.637,.17,.08,0x40302e);band(.37,.716,.25,.057,0x783847)
          script('花',.506,.42,.148,.118,0x572635)
        }else{
          fill(0x2f2736,[.272,.298],[.468,.244],[.654,.53],[.469,.595])
          fill(gold,[.467,.594],[.653,.529],[.74,.667],[.554,.73])
          fill(0xac1740,[.552,.729],[.74,.666],[.812,.815],[.717,.915])
        }
        for(let i=0;i<2;i++)band(.22+i*.067,.126+i*.051,.56-i*.134,.01,t)
        break
      }
      case 'bear':
      case 'balloons':{
        if(design==='bear'){
          for(const s of both)dot(.51+s*.201,.735,.117,.123,gold,16)
          dot(.51,.562,.299,.244,0xf4c280)
          for(const s of both)dot(.51+s*.124,.617,.028,.036,ink,10)
          dot(.51,.491,.099,.087,0xffeac2,14);dot(.51,.528,.033,.027,iron,10)
          for(const s of both)fill(0x477790,[.51,.292],[.51+s*.148,.38],[.51+s*.136,.214])
        }else{
          for(const [i,u] of [.28,.51,.721].entries()){
            const k=i===1?.722:.565
            fill(ivory,[.495,.14],[.505,.14],[u+.012,k],[u-.012,k])
            dot(u,k,.122,.159,[0x5eb8c3,gold,0xeb7190][i])
            dot(u-.047,k+.071,.024,.031,ivory,8)
          }
        }
        break
      }
      case 'stage':
      case 'curtain':{
        dot(.5,.52,.257,.208,design==='stage'?gold:0xc6dedf,20)
        for(const s of both)for(let j=0;j<4;j++){
          const edge=s<0?.071:.929,d=-s*(.34-.072*j)
          fill([0x662529,0x8d3a33,0xb3403c,0x6b2232][j],[edge,.959],[edge+d,.959],[edge+d*.35,.367],[edge,.32])
          fill(0x6e2634,[edge,.351],[edge+d*.35,.35],[edge+d*.53,.061],[edge,.066])
        }
        for(const j of range(4))band(.205+.145*j,.127,.123,.035,t)
        break
      }
      case 'wave':
      case 'skyline':
      case 'sunset':{
        const wave=design==='wave',sun=design==='sunset'
        dot(wave?.751:.335,.64,wave?.078:.174,wave?.104:.143,sun?0xf78844:t)
        if(wave||sun){
          for(let j=0;j<6;j++){
            const p=k=>[.046+.0567*k,.146+j*.078+.104*sin(k*.357+j*.43)]
            layer+=.005
            for(let i=0;i<16;i++){
              const [u,v]=p(i),[a,b]=p(i+1)
              poly(j%2?t:0x75abb2,[u,v],[a,b],[a,b+.015],[u,v+.015])
            }
          }
        }else{
          for(let i=0;i<13;i++){
            const a=.047+.069*i
            band(a,.176,.062,.155+.163*(1+sin(i*5.52)),i%2?ink:0x385362)
          }
          fill(ink,[.592,.282],[.641,.282],[.62,.917])
          dot(.615,.664,.054,.046,0xcc6d51)
          dot(.615,.451,.079,.067,0xb97361)
          script('上海',.298,.664,.36,.15,ink)
        }
        break
      }
      case 'geometry':
      case 'ribbon':{
        for(let j=0;j<7;j++){
          const b=.065+.081*j
          fill(j%2?t:0xdc8e58,[b,.164],[b+.031,.163],[b+.317,.834],[b+.262,.852])
        }
        dot(.385,.51,.174,.16,c)
        dot(.385,.51,.076,.07,t)
        break
      }
    }
  })
}

// Small historical frontages opposite Shimao. The three lots come from OSM;
// store divisions are read west to east from the two oblique street views.
function taiKang(A,r){
  const q=local(r)
  A.prism(q,0,17.9,0xcaba9f,PUNCHED,3.84,2.6,2.75,zinc)
  cornice(A,q,17.9);parapet(A,q,17.9,.31,ivory)
  A.frame(0,0,.248,()=>{plant(A,-5,-1,17.9,4.6,3.1,2.2);A.box(3,-3,6,2.8,17.9,19.05,0x9e8c70)})
  edge(A,q,2,w=>{
    const span=w*.94
    A.box(0,.18,w-.04,.53,.0,17.45,0xa5553d,BRICK)
    A.frame(0,.48,0,()=>storefront(A,span,0,6.72,6,0x93382d,0x554942))
    plaque(A,'泰康食品公司',0,.97,span,3.72,1.21,0x8a2823,0xffd05b)
    for(const x of [0,-span/2,span/2]){
      A.box(x,.62,.7,.52,.08,6.86,red)
      A.box(x,.6,.8,.53,6.84,17.39,ivory,15)
      A.detail(()=>{for(const y of ticks(9.4,15))A.box(x,.88,.8,.08,y+12.12,y+12.16,sand)})
    }
    for(const s of both)for(const j of [0,1]){
      const x=s*span/4,y=7.12+4.04*j
      for(const u of both)arch(A,x+u*1.61,.62,2.49,y+.46,y+2.52,.82,chalk,night,.24)
      A.box(x,1.02,6.31,1.23,y,y+.38,ivory)
      A.detail(()=>{
        A.box(x,1.43,6.12,.45,y+.36,y+.68,0x513d34)
        for(const [i,p] of ticks(5.96,17).entries()){
          A.cyl(x+p,1.5,.29,y+.56,y+.89+.08*sin(i),0x37532d,0,5,.18)
          A.cyl(x+p,1.67,.16,y+.66,y+1+.11*sin(i*3.8+j),[0xf6caca,0xd6536a,0x9a3048][i%3],0,5,.24)
        }
      })
    }
    for(const y of [6.8,15.73,17.16])A.box(0,.62,w+.08,.97,y,y+.37,ivory,15)
    A.face(ivory,15,[[-w*.43,17.38,.83],[w*.43,17.38,.83],[0,19.35,.83]])
    for(const s of both)A.bar([0,19.32,.9],[w*s*.46,17.46,.9],.18,chalk)
    A.detail(()=>{
      for(const x of ticks(span,17))A.box(x,.66,.29,.56,16.76,17.18,chalk)
      for(const x of ticks(span,9))for(const s of both)A.bar([x,16.5,.78],[x+s*.57,16.19,.78],.067,ivory)
    })
    blade(A,'泰康食品',-span*.41,5.15,11.9,2.18,0x22563c,0xffc84b,2.13)
  })
  A.walls(q,(w,i)=>{
    if(i<3)return
    storefront(A,w-.2,0,6.2,Math.ceil(w/2.4),0x9d8359)
    A.box(0,.15,w,.77,5.91,6.59,0x303944)
    if(i===4){
      blade(A,'亨达利钟表',0,5.5,10.42,1.82,0x322556,0xffdfc1,1.7)
      for(const s of both)A.frame(0,1.7,s*PI/2,()=>{
        for(const [radius,z,c] of [[1.12,.22,0xb52b2f],[1,.24,0xfdca87],[.9,.26,night]]){
          for(let i=0;i<20;i++){
            const arc=j=>[radius*cos(j*PI/10),16.83+radius*sin(j*PI/10),z]
            A.face(c,LIGHT,[[0,16.83,z],arc(i),arc(i+1)])
          }
        }
        for(const [a,h] of [[.23,.71],[2,.49]])A.bar([0,16.83,.31],[h*sin(a),16.83+h*cos(a),.31],.06,warm,LAMP)
      })
    }
  })
}
function optical(A,r){
  const q=local(r)
  A.prism(q,0,16.42,0xb8aa92,PUNCHED,3.42,2.15,2.91,0x8b8c83)
  cornice(A,q,16.42,0xd0c2a9)
  A.frame(0,0,.236,()=>{A.box(-2,-3,13.55,4.9,16.37,18.97,0xb7a188,TILE);plant(A,6,-2,16.42,3,4,1.7)})
  edge(A,q,0,w=>{
    const bw=w*.355,rx=-w*.5+bw*.5,rz=w*.5-bw*.46
    for(const [x,width,metal,board,store] of [[rx,bw,ivory,0x1d5147,'茂昌眼镜'],[.04*w,w*.365,bronze,0x3c2824,'酒庄'],[rz,bw*.76,zinc,0x161f42,'培罗蒙']]){
      A.frame(x,.06,0,()=>{
        storefront(A,width-.21,0,4.96,3,metal,0x47494a)
        plaque(A,store,0,.44,width-.19,3.84,1.18,board)
        A.box(0,.09,width-.15,.37,4.96,15.38,metal,15)
        for(const j of [0,1,2]){
          const y=5.31+j*3.26
          A.panel(0,.31,width-.93,y,y+2.53,j===1?pane:night,GLASS,1.42,2.52)
          A.box(0,.36,width-.59,.46,y-.19,y+.07,metal)
          A.detail(()=>{
            for(const u of ticks(width-.85,5))A.box(u,.384,.075,.115,y,y+2.54,ink,METAL)
            A.box(0,.43,width-.83,.085,y+1.91,y+2,brass,METAL)
          })
        }
      })
    }
    blade(A,'茂昌眼镜公司',rx-1.55,5.62,12.3,2.17,0xaa1952,0xffdae7,2.01)
    blade(A,'酒庄',.44,6.41,10.07,1.88,0x302632,0xffe3ce,1.68)
    blade(A,'培罗蒙',rz-.45,5.38,11.04,2.07,0x152783,0xffead1,1.82)
    A.detail(()=>{
      for(const x of [rx-1.55,.44,rz-.45])for(let i=0;i<7;i++){
        const y=5.93+i*1.55
        A.bar([x,.1+y,.24],[x,y+1.52,1.21],.067,iron)
        A.bar([x,.1+y,1.21],[x,y+1.52,.24],.065,iron)
      }
      for(const s of both)A.frame(rx-1.55,2.01,PI/2*s,()=>{
        for(const d of both)A.box(d*1.135,.085,.072,.26,5.65,17.89,0xff426f,LAMP)
      })
    })
  })
}
function pharmacy(A,r){
  const q=local(r),dome=mix(q[1],q[0],.158)
  dome[0]-=3.87;dome[1]+=.06
  A.prism(q,0,15.65,0xae8f78,PUNCHED,3.47,1.1,2.57,0x877b6b)
  cornice(A,q,15.65,sand);parapet(A,q,15.65,.28,sand)
  A.walls(q,(w,i)=>{
    if(i!==1&&i!==0)return
    A.box(0,.057,w,.25,.08,13.67,0xba9f82,TILE)
    A.frame(0,.19,0,()=>storefront(A,w-.24,0,5.24,i===1?5:9,bronze))
    for(const x of ticks(w,i===1?4:7)){
      for(const j of [0,1])arch(A,x,.26,2.61,6.02+j*3.76,8.13+j*3.76,.72,ivory,0x425565,.13,8)
    }
    for(const y of [5.2,9.43,13.61])A.box(0,.3,w+.03,.68,y,y+.27,ivory,15)
    if(i===1){
      plaque(A,'华美大药房',-w*.258,.64,w*.47,3.86,1.19,0x193545)
      plaque(A,'上海帐子',w*.208,.64,w*.435,3.86,1.19,0x60342c)
      blade(A,'华美大药房',-w*.414,5.8,10.84,2.08,0x143968,0xd8f9ff,1.89)
      blade(A,'景莱酒店',w*.391,4.32,12.54,2.35,0x123695,0xe1ebff,2.12)
      A.sign('上海帐子',.4,.52,9.18,13.96,14.61,0xe84c39)
    }
  })
  A.frame(...dome,0,()=>{
    A.cyl(0,0,3.67,15.35,16.47,sand,15,16,3.31)
    for(const [x,z] of radial(0,0,2.82,10))stack(A,x,z,.22,16.38,20.02,ivory,8)
    A.cyl(0,0,3.38,19.89,20.41,brass,0,16)
    let a=3.27
    for(let i=1;i<=6;i++){
      const b=3.27*cos(i*1.49/6)
      A.cyl(0,0,a,20.4+2.71*sin((i-1)*1.49/6),20.4+2.71*sin(i*1.49/6),0x776b4e,METAL,16,b,false);a=b
    }
    A.cyl(0,0,.19,23.07,24.27,brass,METAL,8,.065)
  })
  plant(A,-2,-8,15.65,4,3.1,1.3)
}
function baoDaXiang(A,r){
  const q=local(r)
  A.prism(q,0,28.54,0xb8b4a7,PUNCHED,3.63,3.08,2.6,zinc)
  cornice(A,q,28.54,chalk)
  A.walls(q,(w,i)=>{if(i!==3)storefront(A,w-.12,0,5.18,Math.ceil(w/3.3),0x8f6959)})
  edge(A,q,3,w=>{
    const x=w*.051,bw=w*.77
    A.frame(x,.11,0,()=>{
      A.box(0,.13,bw,.71,.0,8.65,0x895442,TILE)
      A.frame(0,.52,0,()=>storefront(A,bw-.38,0,5.38,9,bronze))
      for(const u of [-1,1])poster(A,u*bw*.34,.94,6.9,.58,4.67,0x933540,0xffd681,u===1?'bear':'balloons')
      for(const u of [-1,1])A.box(6.24*u,.98,1.41,1.23,0,6.51,0x865240)
      A.box(0,1.42,18.72,2.87,5.74,6.48,0x764233)
      arch(A,0,.86,8.1,6.54,7.1,3.74,0xb4896f,0x81a3aa,.34)
      A.box(0,1.24,20.1,.49,6.38,8.03,0x774034)
      const label='宝大祥青少年儿童购物中心'
      ;[...label].forEach((ch,i)=>A.sign(ch,(i-(label.length-1)/2)*1.56,1.53,1.4,6.51,7.96,[0xfab540,0xe25b9d,0x6fd6df,0xb4d667][i%4]))
      A.sign('BAO DA XIANG SHOPPING FOR KIDS',0,2.876,15.21,5.84,6.39,0xffacd2)
      for(const side of both) {
        const xx=bw*.394*side
        A.frame(xx,-1.5,0,()=>{
          const p=rounded(0,0,bw*.213,6.62,2.68,5)
          A.prism(p,8.22,28.31,0x608e9b,WALL,3.94,8.13,1.54)
          for(let j=0;j<=5;j++)A.prism(scale(p,1.019),8.42+3.89*j,9.52+3.89*j,0xd3ccc0,TILE)
          A.detail(()=>{for(let j=0;j<5;j++)rim(A,p,10.47+3.89*j,10.58+3.89*j,ivory,0,.13)})
        })
      }
      const m=rounded(0,-.99,12.4,5.34,2.22,4)
      A.prism(m,10.73,29.36,0x8b9999,GLASS,3.75,10.73,1.84)
      for(const sx of [-5.27,-1.73,1.73,5.27])A.box(sx,1.34,1.02,.87,10.88,29.89,chalk,TILE)
      for(const j of range(6))A.box(0,1.48,11.6,.36,10.69+3.59*j,11.52+3.59*j,ivory,TILE)
      for(const u of both)for(let j=0;j<5;j++){
        const y=8.87+3.86*j
        A.panel(u*9.07,.73,4.25,y,y+2.87,pane,GLASS,1.46,2.85)
        A.box(u*9.07,.73,4.83,.62,y-.44,y+.09,chalk)
      }
    })
    A.frame(-.414*w,.48,0,()=>{
      storefront(A,.157*w,0,4.85,3,steel)
      plaque(A,'中国工商银行',0,.72,w*.153,3.89,1.13,0xe6e3d7,0xac1c20)
    })
  })
  A.frame(0,0,.25,()=>{A.box(-8,3,26.4,12,28.4,31.64,0xada594,TILE);plant(A,11,6,28.53,9.24,4,2.78)})
}
function nanXinYa(A,r){
  const q=local(r)
  A.prism(q,0,26.53,0xad937c,TILE,4.18,0,2.36,0xa79786)
  cornice(A,q,26.53,sand)
  A.walls(q,(w,i)=>{
    storefront(A,w-.58,0,6.08,Math.ceil(w/3),bronze)
    if(i===2)return
    for(const y of [7.7,8.26,8.73,21.9,22.41,22.89])A.panel(0,.07,w-.38,y,y+.24,0x614d43)
    for(const x of ticks(w-.54,i===0?5:9))A.panel(x,.11,5.68,9.31,21.2,pane,WALL,1.42,3.96)
    A.detail(()=>{for(const x of ticks(w-.54,i===0?5:9))for(const s of both)A.box(x+s*2.9,.16,.31,.53,8.82,21.63,ivory)})
    if(i===0)plaque(A,'CROWNE PLAZA',0,1.27,19.34,4.13,1.38,0x695345)
  })
  edge(A,q,2,w=>{
    A.box(0,.39,24.65,.86,6.13,23.43,0x573729,METAL)
    A.box(0,1.21,13.67,1.07,6.04,7.91,0x542f28)
    A.box(0,1.71,23.86,3.64,5.38,6.03,0x98714e,METAL)
    A.sign('新雅粤菜馆',0,1.83,13.26,6.14,7.73,0xf03b2f)
    A.sign('CROWNE PLAZA',0,3.58,12.71,5.46,5.96,warm)
    for(const x of ticks(24.25,7)){
      A.box(x-1.73,.94,.23,1.23,7.37,23.89,brass,METAL)
      A.detail(()=>{
        for(let j=0;j<5;j++)for(const s of both){
          const y=7.84+3.01*j
          A.bar([x,y,.95],[x+s*1.26,y+1.42,.95],.06,brass)
          A.bar([x+s*1.26,y+1.42,.95],[x,y+2.87,.95],.06,brass)
          if(j===0)A.bar([x+s*.78,7.82,.94],[x+s*.78,23.21,.94],.037,brass)
        }
      })
    }
    A.box(12.12,.94,.23,1.23,7.37,23.89,brass,METAL)
    for(const s of both){
      const x=s*w*.397
      A.panel(x,.11,8.65,6.39,22.92,0x617580,WALL,1.73,4.11)
      for(const u of both)A.box(x+u*4.31,.42,1.02,1.09,5.81,24.1,ivory,15)
      for(const y of [6,23.14,23.9])A.box(x,.59,10.37,1.7,y,y+.47,sand)
      A.detail(()=>{for(const j of range(5))A.box(x,.15,8.13,.63,6.9+j*3.39,7.08+j*3.39,bronze,METAL)})
    }
    for(const y of [23.17,23.92,24.11])A.box(0,.79,26.79,1.69,y,y+.17,brass,METAL)
    A.sign('上海南新雅皇冠假日酒店',0,.1,19.49,24.42,25.54,warm)
    blade(A,'新雅粤菜馆',w*.418,6.07,14.65,2.4,0x8d2827,gold,2.47)
  })
  A.frame(0,9.1,.259,()=>{
    const p=rounded(0,0,39.4,49.73,2.3,4)
    A.prism(p,26.46,92.11,0xbd9371,PUNCHED,3.86,26.49,3.34)
    const inset=rounded(0,0,36.4,46.91,1.4,2)
    A.prism(inset,92,96.7,0x99765b,METAL)
    A.walls(p,(w,i)=>{
      if(w<16)return
      A.panel(0,.04,12.18,26.58,91.8,pane,WALL,1.72,3.88)
      for(const x of [-6.2,0,6.2])A.box(x,.28,.51,.93,26.58,93.24,0xd7b691,15)
      for(const y of [27.21,85.12,89.22,91.8])A.box(0,.08,w,.39,y,y+.38,brass)
      A.detail(()=>{for(const x of both)A.box(w*.454*x,.18,.27,.47,27.68,91.99,0xf4c888,LIGHT)})
    })
    A.box(0,-1,27,17.46,96.61,99.31,sand,TILE)
    plant(A,-5,1,99.3,12.6,6,2.4)
  })
}

function shimao(A,r){
  const q=local(r)
  // Festival City: cut away the north-west atrium wall to give the folded
  // balcony fronts and diagonal escalators *actual* depth in street view.
  const a=q[7],b=q[0],u=b[0]-a[0],v=b[1]-a[1],len=hypot(u,v)
  const back=t=>{const [x,z]=mix(a,b,t);return [x-v*10.9/len,z+u*10.9/len]}
  const body=q.concat([mix(a,b,.068),back(.068),back(.932),mix(a,b,.932)])
  A.prism(body,0,37.43,0x667b86,WALL,5.14,0,1.84,0x818f96)
  A.prism(q,37.37,40.51,0xb3babd,METAL,4,37.4,2.53,0x74828e)
  parapet(A,q,40.52,.51,steel)
  A.walls(q,(w,i)=>{
    if(![1,2,3,4,5,6].includes(i))return
    storefront(A,w-.53,0,6.17,Math.ceil(w/3.3),steel)
    for(const y of [6.21,12.47,22.27,32.14])A.box(0,.18,w,.52,y,y+.52,steel,METAL)
    for(const x of ticks(w,Math.ceil(w/9.22)))A.box(x,.22,.41,.76,6.55,37.79,zinc,METAL)
    A.detail(()=>{for(const x of ticks(w,Math.ceil(w/19)))A.panel(x,.693,.132,7.12,37.25,0xf8f3cb,LAMP)})
  })
  edge(A,q,7,w=>{
    const span=.85*w
    A.frame(0,-10.77,0,()=>storefront(A,span-.24,.0,6.23,19,zinc))
    A.box(0,-5.34,span,11.44,.01,.28,0xaaa69f,TILE)
    for(const y of [9.44,18.65]){
      A.box(0,-8.5,span,5.83,y-.84,y,0x872825)
      A.panel(0,-5.57,span,y-.86,y,0xc8312d,LIGHT)
      A.panel(0,-5.59,span,y+.03,y+1.23,0x698991,GEM,1.66,1.21)
    }
    // Four opposed flights: red stringers, pale metal treads and handrails.
    for(const j of range(2))for(const side of both){
      const x=side*16.36, y=.28+j*9.18, sign=(j?1:-1)*side
      A.frame(x,-4.6,0,()=>{
        for(const k of [0,1]){
          const z=-1.05+2.4*k
          A.bar([-13.45*sign,y+.49,z],[13.45*sign,y+9.61,z],.65,0x6d332f,0,4)
          A.face(0xce342e,LIGHT,[[-13.72*sign,y-.16,z+1.44],[13.72*sign,y+8.96,z+1.44],[13.72*sign,y+10.57,z+1.44],[-13.72*sign,y+1.45,z+1.44]])
          A.bar([-13.66*sign,y+1.52,z+1.47],[13.66*sign,y+10.61,z+1.47],.083,steel,METAL)
          A.detail(()=>{
            for(let i=0;i<32;i++){
              const h=y+(i+.5)*9.18/32
              A.box(sign*((i+.5)*26.95/32-13.475),z,.89,2.17,h+.82,h+1.12,i%2?iron:zinc,METAL)
            }
          })
        }
      })
    }
    for(const x of ticks(span,6)){
      A.cyl(x,-.22,.66,0,27.62,chalk,15,12)
      A.cyl(x,-.22,.95,.16,.92,zinc,METAL,12)
    }
    // Saw-tooth balcony edges in plan; the soffit is filled all the way back.
    const fold=range(11).map(i=>[(.5-i/10)*span,i%2?-2.2:1.26])
    const deck=[[-span/2,-10.88],[span/2,-10.88],...fold]
    for(let j=0;j<2;j++){
      const lo=26.33+5.45*j
      A.prism(deck,lo,lo+1.42,0xc9d1d2,METAL)
      A.prism(scale(deck,.997),lo+1.4,lo+5.39,0x5b7d8c,WALL,3.96,lo+1.42,1.59)
      for(let i=0;i<fold.length-1;i++)A.edge(fold[i],fold[i+1],d=>{
        A.box(0,.12,d+.03,.35,lo+.12,lo+.22,warm,LAMP)
        A.detail(()=>{for(const x of ticks(d,4))A.box(x,.09,.094,.34,lo+1.33,lo+5.42,steel,METAL)})
      })
    }
    for(const side of both){
      A.box(side*w*.467,-1.08,w*.078,5.44,0,40.61,chalk,TILE)
      A.box(side*w*.435,1.41,.42,.84,.12,37.91,steel,METAL)
      A.detail(()=>{for(let i=0;i<8;i++)A.box(side*(w*.43+i*.74),1.72,.067,.16,0,39.77,steel,METAL)})
    }
    A.box(0,.03,w,3.64,37.12,40.63,chalk,TILE)
    for(const h of [37.06,37.47,37.94])A.box(0,1.84,w-.35,.14,h,h+.08,warm,LAMP)
    A.sign('SHIMAO FESTIVAL CITY',0,1.91,27.12,38.3,39.94,ink)
    plaque(A,'世茂广场',-.19*w,-2.54,10.07,16.91,1.7,red)
  })
  edge(A,q,0,w=>{
    storefront(A,w,0,7.48,17,steel)
    const colors=[0x174969,0x902931,0x776c88]
    for(const [i,x] of ticks(w*.96,3).entries())poster(A,x,.48,w*.301,13.41,19.97,colors[i],0xfadba6,['wave','lipstick','perfume'][i])
    A.box(0,.76,w+.17,1.98,7.26,8.06,iron)
    A.box(0,.33,w+.03,1.16,11.87,12.79,steel,METAL)
    A.detail(()=>{
      for(let j=0;j<9;j++)for(let i=0;i<16;i++){
        const pt=k=>[w*(k/16-.5),8.34+j*.32+.36*sin(k*.71),1.24]
        A.bar(pt(i),pt(i+1),.082,chalk,METAL)
      }
    })
    for(const x of ticks(w,4))A.box(x,.17,.4,.65,33.29,37.44,steel,METAL)
    A.sign('世茂广场',0,1.07,15.38,33.71,36.22,warm)
  })
  A.frame(13,3,.274,()=>{
    // The hotel is triangular. A sloping shoulder on each flank ends at
    // the smaller, level roof between the twin antennae, not a box tower.
    const p=[[-35,-22],[34,-22],[36,-18],[4,18],[-5,18],[-37,-18]]
    const crown=[[-13,-22],[14,-22],[16,-19],[4,-5],[-5,-5],[-15,-19]]
    A.prism(p,39.8,201.09,0x548099,GLASS,4.14,39.82,1.51)
    A.skin(p,crown,201.08,246.16,0x668799,WALL,4.14,39.82,1.51)
    A.cap(crown,246.16,zinc)
    for(const [i,t] of p.entries()){
      const c=crown[i]
      A.bar(xyz(t,40.1),xyz(t,201.13),.95,chalk,METAL,6)
      A.bar(xyz(t,201.04),xyz(c,246.55),.99,chalk,METAL,6)
      A.bar(xyz(c,246.27),xyz(crown[(i+1)%p.length],246.27),.82,chalk,METAL)
    }
    for(const s of both){
      const x=s*8.91
      A.cyl(x,-16.32,1.09,238.46,269.72,zinc,METAL,10,.81)
      A.cyl(x,-16.32,.82,269.71,333,0xd0d4d7,METAL,10,.19)
      A.cyl(x,-16.32,.24,332.24,333,0xff6038,LAMP,8)
      A.bar([x,277.21,-16.32],[s*4.47,245.76,-5.64],.48,zinc,METAL)
      A.bar([x,264.15,-16.32],[s*13.82,245.97,-21.2],.44,steel,METAL)
    }
    A.walls(p,(w,i)=>{
      if(w<14)return
      for(const x of ticks(w,Math.ceil(w/7.3)))A.box(x,.25,.29,.78,40.3,201.29,steel,METAL)
      for(const x of both)A.box(x*w*.484,.41,.36,.92,40.21,201.31,0xffefcd,LAMP)
      for(const y of [81.42,133.18,173.53])A.box(0,.12,w,.4,y,y+1.26,0x456372,METAL)
      A.detail(()=>{
        for(const y of ticks(155,36))A.panel(0,.15,w,123+y,123.11+y,steel,METAL)
      })
      if(i===0){
        A.box(0,.36,4.04,1.44,40.09,246.48,chalk)
        for(const s of both)A.bar([s*34.21,201.08,.49],[s*13.17,246.06,.49],.43,0xffecc9,LAMP)
      }
    })
    A.box(0,-15.48,12.63,8.96,245.81,251.42,steel,METAL)
    plant(A,0,-15.46,251.4,7.61,4.26,2.1)
  })
  A.frame(-33,13,.27,()=>{plant(A,0,0,40.5,12,8.2,4.1);plant(A,0,12.6,40.5,17,6.63,3.78)})
}

// First Department Store: B and C are separate addresses; the inset office
// tower has its own footprint. The historic A frontage is NOT re-counted.
function firstB(A,r){
  const q=local(r)
  A.prism(q,0,35.82,0xc3b49d,TILE,3.83,0,1.35,0x847e77)
  A.walls(q,(w,i)=>{
    if(i!==0&&i!==2){
      for(const y of [6.01,31.45,35.33])A.box(0,.12,w,.57,y,y+.38,0xc9bfad);return
    }
    const n=11,p=(w-.81)/n
    storefront(A,w-.56,0,5.17,13,iron)
    A.box(0,.86,w-.2,2.58,4.68,5.14,0xe6ddcf)
    A.box(0,.65,w*.35,2.15,5.07,5.97,0x153f3a)
    A.sign('第一百货',0,1.75,w*.26,5.16,5.89,warm)
    ticks(n*p,n).forEach((x,j)=>{
      const accent=j%4===1
      A.box(x-p*.475,.16,accent?.82:.58,.77,5.18,35.7+(accent?1.36:.1),0xcebea6,15)
      for(let k=0;k<7;k++){
        const y=6.24+4.08*k
        A.panel(x,.06,p*.71,y,y+2.76,j===5?0x4a6a74:0x52616a,WALL,p*.354,2.75)
        A.detail(()=>{
          A.box(x,.075,p*.79,.36,y-.19,y+.06,ivory)
          A.panel(x,.165,p*.68,y+1.91,y+1.97,bronze,METAL)
          A.box(x,.08,.086,.17,y,y+2.77,0x807967)
        })
      }
    })
    for(const y of [5.9,30.25,34.45,35.21])A.box(0,.17,w,.8,y,y+.18,0xecd7ac,15)
    if(!i){
      for(const x of [-11.14,11.14])A.frame(x,.86,0,()=>{
        A.box(0,0,3.69,.62,12.45,31.31,0x1c473e)
        ;[...'第一百货'].forEach((ch,j)=>A.sign(ch,0,.34,2.43,26.88-j*3.08,29.54-j*3.08,chalk))
        A.sign('B',0,.34,1.94,13.17,15.31,warm)
      })
    }
    if(i===2)A.sign('B',0,.95,3.04,27,30.6,warm)
  })
  parapet(A,q,35.82,.36,ivory)
  A.frame(0,0,.269,()=>{
    A.box(-3.2,0,26.34,22,35.76,40.1,0xad9c83,TILE)
    plant(A,15,0,35.82,5.7,13,3.19)
    A.detail(()=>{for(const z of ticks(17,8))A.box(-3,z,21.98,.98,40.1,40.53,0x697f89,GEM)})
  })
}
function firstC(A,r,records){
  const q=local(r)
  A.prism(q,0,36.95,0x81969a,WALL,4.16,0,1.78,0x80878a)
  A.walls(q,(w,i)=>{
    if(w<10)return
    storefront(A,w-.15,0,5.75,Math.round(w/3.16),iron)
    A.box(0,.52,w+.01,1.38,5.12,5.84,0x303638)
    for(const y of [10.65,30.18,35.87])A.box(0,.09,w,.39,y,y+.41,steel,METAL)
    if(i===8)return
    for(const x of ticks(w,Math.ceil(w/8.39)))A.box(x,.16,.67,.62,6.21,36.58,0xcacbc3,METAL)
    A.detail(()=>{for(const y of [6.24,6.49,9.91,10.14,34.6,34.92,35.24])A.panel(0,.62,w,y,y+.11,chalk,METAL)})
  })
  parapet(A,q,36.95,.28,steel)
  edge(A,q,8,w=>{
    // Existing chamfer guides the convex, partly wrapped LED and modern
    // metal frame. Opposite the A building leave the old gap open at grade.
    const profile=rounded(0,-8.62,w+.48,20.82,8.91,7)
    A.prism(profile,8.63,34.53,0xb3aba0,METAL)
    A.walls(profile,(d,i)=>{
      if(i<9||i>22)return
      A.panel(0,.024,d,9.82,31.88,0x4a676a,WALL,1.56,3.81)
      if(d<7){
        A.panel(0,.083,d+.035,11.1,30.69,0x9d4252,LIGHT)
        A.detail(()=>{
          const t=(i-9)/13
          for(let j=0;j<4;j++)A.panel(0,.107,d+.025,13.68+t*7.6+j*.84,14.07+t*7.6+j*.84,j%2?0x67354f:gold,LIGHT)
        })
      }else{
        poster(A,-d*.21,.22,d*.52,10.88,19.32,0xbfc9b8,0xbf4c3c,'perfume')
        poster(A,d*.283,.22,d*.394,10.88,19.32,0x6a3957,0xffe8b8,'lipstick')
      }
      for(const y of [8.79,32.82])A.box(0,.04,d+.12,.44,y,y+.42,ivory,LIGHT)
    })
    A.box(0,.92,w*.93,2.63,5.17,6.27,0x282c2d)
    A.box(0,2.21,w*.927,.23,5.44,5.97,zinc,METAL)
    A.sign('第一百货商业中心',0,1.94,w*.52,33.14,34.45,0x204e46)
    A.sign('C',w*.399,.68,1.35,6.43,8.11,ivory)
    A.detail(()=>{
      for(const x of ticks(w*.89,21))A.cyl(x,1.64,.34,6.2,6.69,0x334c31,0,7,.49)
      for(const x of ticks(w*.81,5))A.box(x,1.53,.21,.4,0,5.29,steel,METAL)
    })
  })
  A.frame(0,0,.265,()=>{
    const skylight=rounded(1,35.2,28.31,25.26,10.32,6)
    A.skin(skylight,skylight,36.78,37.81,0x678383,WALL)
    A.cap(skylight,37.8,0x52686d)
    for(let i=-5;i<=5;i++)A.box(1+i*2.15,35.2,.17,20.3,37.79,38.16,steel,METAL)
    plant(A,10,-58.3,36.91,13.4,5.74,2.78)
    if(!records.has('w1155985243')||!records.has('w490270437'))return
    // The 72 x 15.4 m cantilever over Liuhe Road reaches 43.7 m; no
    // columns are added to the pedestrian clearance on the listed A side.
    for(const z of [-4,12,28,44,60]){
      A.cyl(-23.78,z,.33,0,42.75,iron,METAL,9)
      A.bar([-23.78,37.45,z],[-29.1,43.31,z],.29,iron,METAL)
      A.bar([-23.78,41.27,z],[-39.18,43.37,z],.22,zinc,METAL)
      A.bar([-23.78,43.57,z],[-39.18,43.47,z],.19,steel,METAL)
    }
    for(const x of [-39.18,-33.98,-28.88,-23.78])A.box(x,28,.21,72,43.39,43.7,steel,METAL)
    A.detail(()=>{
      for(const z of ticks(72,24))A.box(-31.46,28+z,15.34,.16,43.26,43.52,iron,METAL)
      for(const x of ticks(15.2,12))A.box(x-31.48,28,.068,72,43.38,43.49,0x9bb4b8,METAL)
    })
    for(const [z,y] of [[3.37,14.3],[22.4,22.86],[52.1,11.71]]){
      A.box(-31.99,z,17.93,3.78,y,y+.5,0x5e5250,METAL)
      A.box(-31.99,z,17.93,3.41,y+.49,y+3.34,0x698387,WALL,2.05,2.84)
      A.box(-31.99,z,17.93,3.84,y+3.33,y+3.82,steel,METAL)
    }
  })
}
function xinYiBai(A,r){
  // The south and north curved crowns emerge through C. No duplicate
  // ground-level extrusion or false high-rise entrance through a shop.
  const q=local(r)
  A.prism(q,35.95,39.42,0x98998e,TILE)
  A.frame(0,0,.267,()=>{
    const inner=rounded(0,0,42.8,39.68,7.1,6)
    A.prism(inner,39.37,90.74,0x60959a,WALL,3.69,39.37,1.58)
    A.walls(inner,(w,i)=>{
      const isLong=w>8
      const n=isLong?Math.round(w/3.6):1
      for(const x of ticks(w,n)){
        A.box(x,.16,isLong?.86:.33,.69,39.41,91.14,0xd9d9cd,15)
        A.detail(()=>{A.box(x,.54,isLong?.27:.14,.21,39.4,91.09,steel,METAL)})
      }
      if(isLong){
        for(let j=0;j<14;j++){
          const y=39.47+j*3.645
          A.box(0,.14,w,.47,y,y+.65,0xd1d2bc)
        }
        for(const s of both)A.box(s*w*.328,.62,.24,.45,39.57,90.92,0xb7eee6,LAMP)
      }
    })
    const drum=radial(0,0,15.69,32,15.05)
    A.prism(drum,90.69,97.85,0x608c96,WALL,3.51,90.69,1.79)
    for(const [x,z] of radial(0,0,15.72,24,15.12))A.cyl(x,z,.32,90.64,98.17,chalk,15,6)
    A.cyl(0,0,16.29,97.84,98.6,chalk,METAL,32)
    A.detail(()=>{for(const r of [11.4,12.6,13.8])A.cyl(0,0,r,98.6,98.83,steel,METAL,32,r-.39,false)})
  })
}
function cinema(A,r){
  const q=local(r)
  A.prism(q,0,23.36,0xb5ad9e,TILE,4,0,1.68,0x827965)
  A.walls(q,(w,i)=>{
    if(i===2||i===3)storefront(A,w-.34,0,5.35,Math.round(w/3.07),iron)
    if(i!==2)for(const y of [7.08,12.8,19.42])A.panel(0,.046,w-.34,y,y+2.46,0x5f7376,GLASS,2.21,2.43)
    for(const y of [5.25,20.89,22.17])A.box(0,.11,w,.5,y,y+.34,ivory)
  })
  edge(A,q,2,w=>{
    const n=7,p=3.58
    A.box(0,.71,28.31,2.05,5.57,6.72,0xa99d93,METAL)
    A.box(0,1.77,27.97,.09,5.89,6.07,0xffcd77,LAMP)
    for(const [j,x] of ticks(n*p,n).entries()){
      A.panel(x,.17,p-.26,6.72,20.81,0x59686e,WALL,1.67,4.71)
      A.box(x-p/2,.41,.67,1.09,6.48,21.91,0xdad6c9,15)
      A.detail(()=>{for(const y of ticks(12.31,9))A.box(x,.55,p-.53,.13,13.73+y,13.82+y,zinc,METAL)})
      if(j===n-1)A.box(x+p/2,.41,.67,1.09,6.48,21.91,0xdad6c9,15)
    }
    ;[...'大上海电影院'].forEach((ch,j)=>A.sign(ch,(j-2.5)*3.59,1.01,3.25,7.54,10.44,0x395bab))
    for(const s of both){
      const x=w*.379*s
      A.box(x,.31,6.91,.69,5.57,20.82,0xc9b9a4,TILE)
      poster(A,x,.85,5.49,7.09,8.21,s<0?0x5c2e40:0x135269,0xffbe69,s>0?'screen':'marquee')
      for(const u of both)A.box(x+u*3.19,.47,.32,1.07,5.29,21.28,sand)
      A.detail(()=>{for(let j=0;j<6;j++)A.box(x,.73,5.91,.27,16.23+j*.56,16.34+j*.56,ivory)})
    }
    for(const s of both)A.cyl(s*4.41,.38,1.24,.0,5.63,0x574036,TILE,14)
    A.detail(()=>{for(const x of ticks(25,21))A.cyl(x,1.48,.124,5.49,5.62,warm,LAMP,8)})
  })
  A.frame(0,0,.26,()=>{
    A.box(3,0,28.77,31.11,23.35,28,0x91887c,TILE)
    plant(A,-17,-9,23.36,5.8,9.2,2.6)
    for(const z of ticks(22,7))A.box(3,z,26.51,.37,28,28.41,zinc,METAL)
  })
}

function lantern(A,x,z,y,r,h,c=ivory,dome=0x395b77,n=12){
  A.frame(x,z,0,()=>{
    const ring=radial(0,0,r*.86,n)
    A.cyl(0,0,r*1.08,y,y+.06*h,c,15,n*2,r)
    A.cyl(0,0,r*.68,y+.054*h,y+h*.45,night,GLASS,n*2)
    for(const [px,pz] of ring)A.cyl(px,pz,r*.081,y+h*.051,y+h*.476,c,16,7,r*.07)
    A.cyl(0,0,r*.94,y+h*.462,y+h*.51,c,15,n*2,r*1.05)
    A.cyl(0,0,r*1.051,y+h*.507,y+h*.536,gold,LAMP,n*2)
    for(const i of range(5)){
      const a=i*1.478/5,b=(i+1)*1.478/5
      const l=r*.94*cos(a),u=r*.94*cos(b),lo=y+h*(.53+.341*sin(a)),hi=y+h*(.53+.341*sin(b))
      A.cyl(0,0,l,lo,hi,dome,METAL,n*2,u,false)
      A.detail(()=>{for(const [dx,dz] of radial(0,0,1,n))A.bar([dx*l,lo,dz*l],[dx*u,hi,dz*u],.061,brass,METAL)})
    }
    A.cyl(0,0,r*.112,y+h*.862,y+h*.913,brass,METAL,8,r*.072)
    A.cyl(0,0,r*.074,y+h*.91,y+h,brass,METAL,8,.039)
  })
}
function newWorld(A,r){
  const q=local(r)
  const main=q.slice(0,5).concat([mix(q[4],q[5],.868),mix(q[7],q[8],.179)],q.slice(8))
  A.prism(main,0,46.07,0xb29877,TILE,3.81,0,1.39,0x827563)
  cornice(A,main,46.08,ivory)
  A.walls(main,(w,i)=>{
    if(w<14||i===5)return
    if(i===0||i>=8){
      A.panel(0,.048,w-.62,8.21,39.95,0xa49f95,PUNCHED,3.94,3.93)
      storefront(A,w-.25,0,6.8,Math.round(w/4.55),iron)
      for(const y of [7.01,40.16,44.16])A.box(0,.17,w,.83,y,y+.47,ivory,15)
      return
    }
    const span=w-.86, n=Math.round(span/7.8),p=span/n
    storefront(A,w-.22,0,7.49,n*2,brass,0x374445)
    A.box(0,.67,w,2.09,6.93,7.75,0xab8b58,METAL)
    for(const [j,x] of ticks(span,n).entries()){
      A.panel(x,.086,p-.9,8.01,36.07,0x3b586a,WALL,(p-.9)/3,4.02)
      A.box(x-p*.5,.22,1.12,1.12,7.25,37.07,sand,16)
      A.box(x-p*.5,.8,.26,.38,8.14,35.72,0xffd075,LAMP)
      A.box(x-p*.5,.58,1.74,1.31,35.87,37.04,brass,15)
      arch(A,x,.42,p*.701,37.35,40.32,2.56,ivory,night,.31,10)
      if((i===4&&j===1)||(i===7&&j===n-2)){
        A.box(x,1.19,p*.86,1.11,7.45,40.19,0x174174)
        for(const u of both)A.box(x+u*p*.42,1.71,.18,.23,7.43,40.21,0xff9b4b,LAMP)
        ;[...'新世界城'].forEach((c,k)=>A.sign(c,x,1.81,p*.74,32.79-k*6.18,38.39-k*6.18,0xffba62))
        A.sign('NEW WORLD',x,1.81,p*.77,8.56,10.11,ivory)
      }
      A.detail(()=>{
        for(const v of both){
          A.box(x+v*p*.367,.29,.13,.47,8.22,35.91,brass,METAL)
          A.box(x+v*p*.127,.33,.075,.21,8.22,35.91,zinc,METAL)
        }
        for(const y of ticks(25.8,7))A.box(x,.18,p-.86,.36,22+y,22.21+y,bronze,METAL)
        for(let k=0;k<4;k++)A.box(x+(k-1.5)*1.3,.32,.44,.94,43.9,44.68,ivory,15)
      })
    }
    for(const h of [7.85,36.37,37.0,43.55,44.71])A.box(0,.3,w,1.26,h,h+.27,0xffce7a,15)
    if(i===4){
      poster(A,w*.164,1.17,26.72,9.04,25.57,0x7d486b,0xf1c274,'skyline')
      poster(A,-w*.197,1.16,21.99,9.02,25.59,0x1e5271,0xe3d2b1,'wave')
    }
    if(i===6)poster(A,-w*.147,1.19,23.73,9.12,25.49,0x78484b,0xf7deb1,'sunset')
  })
  A.frame(0,0,.278,()=>{
    // A radial curtain centre at the Xizang/Nanjing corner; only its
    // exposed arc carries belts and windows. No full 360° billboard.
    A.frame(38.15,43.28,0,()=>{
      A.cyl(0,0,13.76,.0,45.87,0x455766,WALL,32)
      for(const y of [7.41,12.84,18.4,23.9,29.41,34.89,43.18,45.64])A.cyl(0,0,14.16,y,y+.63,0xbeaa87,15,32)
      for(const y of [7.97,35.44,44.06,46.17])A.cyl(0,0,14.29,y,y+.14,gold,LAMP,32)
      for(let i=-1;i<=9;i+=2){
        const s=PI*(i+1)/16
        A.frame(13.86*cos(s),13.86*sin(s),PI/2-s,()=>{
          A.box(0,0,.58,.7,.0,7.68,sand,16)
          arch(A,0,.03,4.16,36.62,39.82,2.28,ivory,night,.22,10)
          A.box(0,.11,4.37,.26,36.27,36.68,brass)
          A.detail(()=>{
            for(let j=0;j<6;j++)A.box(0,.12,5.15,.32,8.55+j*4.86,8.68+j*4.86,zinc,METAL)
          })
        })
      }
      ;[...'新世界城'].forEach((ch,i)=>{
        const a=PI/4+(.5-i/3)*1.13
        A.frame(cos(a)*14.42,sin(a)*14.42,PI/2-a,()=>A.sign(ch,0,.08,3.31,43.97,47.13,0xff923e))
      })
      A.cyl(0,0,11.81,45.71,48.27,sand,15,24,10.77)
      lantern(A,0,0,48.19,9.2,17.83,sand,0x405988,14)
    })
    lantern(A,35,-51,45.94,5.97,12.91,sand,0x405488)
    lantern(A,-40,49,45.94,5.14,11.48,sand,0x405488)
    const upper=rounded(-6.51,-13.7,54.2,38.24,4.61,4)
    A.prism(upper,46,83.12,0xae9c88,PUNCHED,3.72,46,3.18)
    A.walls(upper,w=>{
      if(w<10)return
      A.panel(0,.13,w*.42,46.4,82.98,0x617886,GLASS,1.67,3.71)
      for(const s of both)A.box(w*.22*s,.28,.68,.83,46.1,83.94,ivory,15)
      for(const y of [48,78.91,82.68])A.box(0,.17,w,.56,y,y+.35,ivory)
    })
    A.box(-7,-12,39.72,27.62,83.09,88.04,0xa1917f,TILE)
    plant(A,-2,-13,88.02,23,8.01,2.99)
    for(const x of [-18,15])plant(A,x,23,46.06,16.64,7.31,3.46)
  })
}
function pacific(A,r){
  const q=local(r),u=q[3],v=q[4]
  const a=mix(u,v,.281),b=mix(u,v,.719)
  const p=q.slice(0,4).concat([a,[a[0]-4.04,a[1]-5.9],[b[0]-4.04,b[1]-5.9],b,v])
  A.prism(p,0,37.98,0xc0af99,TILE,4.21,0,1.51,0x81796e)
  A.walls(p,(w,i)=>{
    if(i===0||i===1||i===2||i===8){
      A.panel(0,.04,w-.13,3.21,34.63,0xbca991,PUNCHED,Math.max(1,w/Math.round(w/3.6)),3.94)
      return
    }
    const middle=i===5, side=i===4||i===6,n=middle?5:side?2:3
    const span=w-.49,pitch=span/n
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*pitch
      if(!side)arch(A,x,.25,pitch*.724,.34,5.36,1.62,sand,night,.22)
      for(const k of range(7)){
        const y=8.38+k*4.14
        A.panel(x,.09,pitch*.5,y,y+2.72,0x495969,GLASS,pitch*.249,2.71)
        A.detail(()=>{
          A.box(x,.23,pitch*.62,.6,y-.19,y+.08,ivory)
          A.box(x,.26,pitch*.61,.64,y+2.72,y+2.95,sand)
          for(const s of both)A.panel(x+s*pitch*.263,.14,.16,y,y+2.72,bronze)
        })
      }
      if(!side)stack(A,x-pitch*.46,.45,.47,8.03,27.97,ivory,10)
    }
    for(const h of [7.34,8,27.94,28.71,32.03,36.93])A.box(0,.37,w+.13,h===28.71?1.69:.93,h,h+.34,ivory,15)
    if(!side){
      A.box(0,.62,w+.21,1.42,7.59,7.99,ivory)
      A.box(0,1.27,w,.24,8.82,9.04,sand)
      A.detail(()=>{
        for(const x of ticks(w-.45,Math.round(w/.49)))A.cyl(x,1.27,.091,7.95,8.89,ivory,0,6,.132)
        for(const x of ticks(w-.39,Math.round(w/.64)))A.box(x,.51,.31,1.07,28.11,28.72,ivory)
        for(const h of ticks(6.42,12))A.panel(0,.035,w-.18,h+3.7,h+3.75,0x8e7359)
      })
    }
    if(middle){
      for(const s of both)stack(A,s*4.58,2.35,.66,0,7.69,ivory)
      A.box(0,1.71,11.1,3.88,6.69,7.58,sand)
      plaque(A,'PACIFIC HOTEL',0,3.69,8.91,6.78,.72,bronze,warm)
      A.sign('金门大酒店',0,1.48,13.16,9.28,11.12,0xfbd88a)
      A.detail(()=>{for(const x of ticks(w*.83,14))A.cyl(x,1.28,.22,8,8.47,0x75262d,0,8,.31)})
    }
  })
  cornice(A,p,37.98,ivory)
  const mid=mix(a,b,.5)
  A.frame(mid[0]-6.54,mid[1]-9.48,.598,()=>{
    A.box(0,0,10.74,9.11,37.93,40.92,sand,TILE)
    A.box(0,0,11.2,9.52,40.81,41.27,ivory)
    arch(A,0,4.61,2.21,38.14,39.22,1.08,ivory,iron,.2)
    A.cyl(0,0,4.61,41.21,42.43,sand,15,8,3.4)
    lantern(A,0,0,42.41,3.26,10.91,ivory,0x8e673b,10)
    A.cyl(0,0,.074,53.28,55.43,bronze,METAL,8)
    A.bar([-.66,54.71,0],[.66,54.71,0],.072,bronze,METAL)
    plant(A,-8,-9,37.96,5.53,3.24,1.83)
  })
}
function radisson(A,r,records){
  const q=local(r)
  A.prism(q,0,35.84,0x526875,WALL,4.3,0,2.38,ivory)
  for(const y of [6.06,11.2,22.2,34.67])A.cyl(0,0,20.39,y,y+.61,steel,METAL,32)
  const shaft=radial(0,0,19.47,40)
  A.prism(shaft,35.75,182.96,0xd1c6b1,PUNCHED,3.77,35.75,3.053)
  A.walls(shaft,(w,i)=>{
    if(i%5===0)A.panel(0,.032,w-.095,35.79,182.39,0x4d687b,WALL,w/2,3.77)
    A.box(w*.47,.13,i%5===0?.51:.29,.58,11.11,183.88,ivory,15)
    if(i%5===0)A.panel(w*.43,.469,.21,35.86,182.04,warm,LAMP)
    A.detail(()=>{for(const y of [38.11,76.47,113.84,151.41,180.7])A.box(0,.19,w,.58,y,y+.219,sand)})
  })
  // Revolved section of the restaurant, inverted bell and dark upper dome.
  const section=[
    [182.84,19.89],[184.37,18.79],[186.37,13.36],[193.37,12.06],[196.04,13.77],
    [199.46,19.63],[201.11,21.99],[202.27,23.08],[203.08,23.08],[204.05,22.37],
    [205.63,22.72],[206.11,22.65],[209.11,20.01],[210.15,19.39],[213.07,16.51],
    [215.67,12.1],[217.31,6.21],[217.87,2.28],[219.03,1.74],[228.28,.17]]
  const palette=[[ivory,15],[sand,15],[0xa5947e,METAL],[gold,LIGHT],[0xefc785,16],[0xffc464,LAMP],[0xdac095,15],[ivory,LAMP],[iron,METAL],[0x3c5262,WALL],[gold,LAMP],[0x375870,WALL],[0xc8a761,METAL],[0x34526f,METAL],[0x30475b,METAL],[0x334e5d,METAL],[0x3e5156,METAL],[brass,LAMP],[steel,METAL]]
  for(let i=0;i<section.length-1;i++){
    const [lo,a]=section[i],[hi,b]=section[i+1],[c,k]=palette[i]
    A.cyl(0,0,a,lo,hi,c,k,40,b,false)
  }
  A.detail(()=>{
    for(const [x,z] of radial(0,0,1,32)){
      A.bar([12.16*x,193.51,12.16*z],[22.16*x,201.14,22.16*z],.19,ivory)
      A.bar([20.21*x,209.2,20.21*z],[22.83*x,206.14,22.83*z],.096,steel,METAL)
    }
  })
  const annex=records.get('r17096526:1')
  if(!annex)return
  const x=annex.xy[0]-r.xy[0],z=r.xy[1]-annex.xy[1]
  A.frame(x,z,0,()=>{
    const p=local(annex)
    A.prism(p,0,31.59,0x977d5a,TILE,4.34,0,1.6)
    A.walls(p,(w,i)=>{
      if(w<9)return
      storefront(A,w-.38,.04,5.83,Math.ceil(w/3.3),bronze)
      for(const u of ticks(w,Math.ceil(w/4.51))){
        A.panel(u,.1,2.94,6.13,29.63,0x547485,WALL,1.49,3.91)
        A.box(u-1.71,.17,.51,.71,6.09,30.96,ivory,15)
      }
      if(i===2){
        A.box(0,1.22,21.24,3.36,4.84,5.86,bronze)
        A.sign('RADISSON BLU',0,2.94,12.28,4.98,5.73,ivory)
        A.sign('上海新世界丽笙大酒店',0,.63,22.86,29.87,31.08,warm)
      }
    })
    cornice(A,p,31.61)
    plant(A,1,0,31.61,18.38,7.71,3.37)
  })
  A.frame(x*.5,z*.5,Math.atan2(x,z),()=>{
    const span=hypot(x,z)-32
    A.box(0,0,7.69,span,5.79,6.29,bronze)
    A.box(0,0,7.26,span,6.23,10.13,0x496572,WALL)
    A.box(0,0,7.82,span,10.08,10.61,ivory)
  })
}

function huaXu(A,r){
  const q=local(r)
  A.prism(q,0,18.86,0x799198,WALL,4.38,.18,1.49,0x858885)
  A.walls(q,(w,i)=>{
    if(w>8)storefront(A,w-.1,0,4.54,Math.ceil(w/2.89),0x584c41,0x334447)
    for(const y of [4.46,9.04,13.44,17.98]){
      A.box(0,.18,w+.05,.48,y,y+.63,0x96352d)
      A.panel(0,.44,w,y+.11,y+.2,0xeb6d52,LAMP)
    }
    if(w>10)for(const x of ticks(w,Math.round(w/4.24))){
      A.box(x,.14,.13,.47,4.64,17.95,steel,METAL)
      A.detail(()=>{for(const y of [5.17,9.67,14.1])for(const s of both)A.box(x+1.09*s,.069,.073,.21,y,y+3.72,steel,METAL)})
    }
    if(i===8){
      A.box(0,1,16.34,2.7,3.91,4.56,0x6e5d51,METAL)
      plaque(A,'华旭国际大厦',0,2.33,10.24,3.97,.56,bronze)
      A.sign('PLAZA 336',0,.53,10.1,14.32,16.21,warm)
    }
    if(!i)for(const x of [-23,12,27])poster(A,x,.68,9.43,5.26,11.65,x<0?0x5d3a3c:0x26404e,0xfac276,x<0?'ribbon':x>20?'wave':'skyline')
  })
  A.frame(-5,1,.29,()=>{
    const p=[[-28.7,-9.1],[28.6,-9.1],[28.6,7.43],[25.77,9.33],[-28.7,9.33]]
    A.prism(p,18.75,85.67,0x578090,WALL,4.15,18.77,1.64)
    for(let j=0;j<17;j++)rim(A,p,18.92+4.131*j,19.42+4.131*j,j%4===0?steel:0x3f525b,METAL,.31)
    A.walls(p,(w,i)=>{
      if(w<5)return
      for(const s of both)A.box(s*(w/2-.22),.22,.38,.64,18.86,87.01,i===4?0x874a39:steel,METAL)
      A.detail(()=>{for(const x of ticks(w,Math.ceil(w/3.27)))A.box(x,.07,.072,.26,19.11,85.91,zinc,METAL)})
      if(i===4){
        A.box(w*.34,.47,1.8,1.21,18.47,86.71,0xb14b37,METAL)
        A.panel(w*.34,1.11,.27,18.93,86.27,0xf89b73,LAMP)
      }
      if(i===0||i===3)A.panel(0,.49,w-.57,77.91,84.29,0x938467,WALL,1.44,6.28)
    })
    A.prism(scale(p,.96),85.57,88.04,0x66767c,METAL)
    A.box(3,.21,38.56,11.44,87.98,91.3,steel,METAL)
    for(let j=0;j<7;j++)A.box(3,-5.54,37.71,.14,88.23+j*.42,88.39+j*.42,iron,METAL)
  })
}
function yangTze(A,r){
  // The landmark prow meets Hankou and Yunnan Middle roads at the SE
  // corner (not the NE corner beside Huaxu, even though it is sharper).
  const q=local(r),a=mix(q[4],q[3],.041),b=mix(q[5],q[6],.051)
  const qp=q.slice(0,4).concat([a,b],q.slice(6))
  A.prism(qp,0,28.43,0xdcd4c6,TILE,3.82,0,2.17,0x8a8378)
  cornice(A,qp,28.43,chalk);parapet(A,qp,28.42,.29,ivory)
  A.walls(qp,(w,i)=>{
    if(i!==2&&i!==3&&i!==4&&i!==5){
      if(w>5)A.panel(0,.09,w-.38,4.33,27.86,0xd7cebf,PUNCHED,3.21,3.91)
      return
    }
    const spur=i===4,n=spur?1:Math.round(w/3.6),pitch=w/n
    if(!spur)storefront(A,w-.09,0,4.41,Math.ceil(w/2.78),bronze)
    for(const [j,x] of ticks(w,n).entries()){
      const balcony=spur||j%2===0
      if(balcony)A.box(x,.11,pitch*.89,.43,4.42,27.93,chalk,15)
      const face=balcony?.34:.071
      for(let k=0;k<6;k++){
        const y=4.67+3.801*k
        A.panel(x,face,1.82,y,y+2.96,0x34444c,GLASS,.915,2.91)
        A.detail(()=>{
          A.box(x,face+.031,.066,.12,y,y+2.94,iron)
          A.box(x,face+.029,1.89,.13,y+2.33,y+2.42,iron)
        })
        if(!balcony||k===0||k===5)continue
        const pts=[[-1.42,.16],[1.42,.16],[1.49,.76],[.98,1.37],[0,1.63],[-.98,1.37],[-1.49,.76]].map(([u,z])=>[x+u,z])
        A.prism(pts,y-.28,y+.028,chalk,15)
        A.detail(()=>{
          for(let m=1;m<6;m++)A.edge(pts[m],pts[m+1],L=>{
            for(const h of [.17,.97])A.panel(0,.027,L+.06,y+h,y+h+.054,iron)
            for(const u of ticks(L,3))A.panel(u,.014,.043,y+.02,y+1.038,iron)
          })
          for(const u of [-1,1])A.bar([x+u*.84,y-.86,.35],[x+u*.84,y-.23,1.19],.109,ivory)
          if(k%2!==0){
            A.box(x,1.46,1.55,.45,y+.05,y+.28,0x315039)
            for(const u of ticks(1.33,5))A.cyl(x+u,1.57,.12,y+.22,y+.47+.1*cos(u*4),0xae3940,0,5,.18)
          }
        })
      }
    }
    if(!spur){
      for(const y of [4.39,24.87,27.66])A.box(0,.14,w,.39,y,y+.17,ivory)
      if(i===3||i===5)A.sign('THE YANGTZE',0,.47,w*.36,26.11,27.21,bronze)
      return
    }
    A.frame(0,.09,0,()=>storefront(A,w-.21,0,4.4,3,bronze))
    const awning=rounded(0,1.21,5.83,3.17,1.31,5)
    A.prism(awning,3.47,3.96,0x86232c,LIGHT)
    rim(A,awning,3.44,3.56,iron,0,.11)
    for(const u of both)A.bar([u*2.23,4.72,.22],[u*2.22,3.83,2.16],.047,iron)
    A.sign('扬子饭店',0,2.83,2.69,3.58,3.91,warm)
    for(let j=0;j<3;j++)A.box(0,-1.64,6.09-1.36*j,5.4-j*.36,28.35+j,29.52+j,chalk,15)
    for(const x of [-1.31,0,1.31])A.box(x,1.04,.23,.41,27.77,30.32,brass)
  })
  A.frame(0,0,.31,()=>{plant(A,4,-7,28.42,13,4,2.01);plant(A,12,6,28.42,6.4,6.72,1.58)})
}
function peoplesStage(A,r){
  const q=local(r)
  A.prism(q,0,24.36,0xc6bba8,TILE,4.12,0,2.06,zinc)
  cornice(A,q,24.36)
  A.walls(q,(w,i)=>{
    if(i===0||w<5)return
    A.panel(0,.13,w-.81,3.73,21.87,0xb2a58d,PUNCHED,3.51,3.64)
    for(const h of [3.43,16.1,21.81])A.box(0,.11,w,.49,h,h+.34,ivory)
  })
  edge(A,q,0,w=>{
    for(let i=0;i<5;i++)A.box(0,1.77-.29*i,w-.69,3.55-.58*i,.0,.17*(i+1),0xa69e92)
    for(const x of [-12,0,12]){
      arch(A,x,.22,6.31,.86,7.98,3.01,0x9b8166,0x565d5c,.39,18)
      A.frame(x,.27,0,()=>storefront(A,6.18,.85,5.46,4,0x774936,0x554b47))
      for(const y of [5.57,7.91])A.box(x,.31,6.29,.16,y,y+.18,0x654031,TIMBER)
      A.detail(()=>{
        for(const u of ticks(5.73,5))A.box(x+u,.34,.073,.17,5.44,8.11,0x774936,TIMBER)
        for(const u of both)A.box(x+u*2.56,.24,.45,.71,.85,7.58,0x834832,TIMBER)
      })
    }
    for(const x of [-6,6]){
      for(const s of both)poster(A,x+1.16*s,.31,2.14,2.06,3.64,s>0?0x355d70:0x784252,0xfadf9a,s<0?'stage':'curtain')
      A.sign('人民大舞台',x,.48,4.57,6.09,6.92,brass)
      for(let i=0;i<8;i++){
        const a=i*PI/4
        A.bar([x,7.9,.3],[x+.54*cos(a),7.9+.54*sin(a),.3],.117,brass)
      }
    }
    for(const x of [-16.88,-8.38,8.38,16.88]){
      A.box(x,.12,1.26,.58,11.38,22.97,sand,15)
      stack(A,x,.83,.49,12.36,22.71,ivory)
    }
    for(const [x,d] of [[-12.43,6.78],[0,14.57],[12.43,6.78]]){
      A.panel(x,.21,d,13.58,21.47,0x537383,WALL,d/(x?4:8),3.89)
      A.detail(()=>{for(const u of ticks(d,x?5:9))A.box(x+u,.29,.11,.34,13.58,21.48,brass,METAL)})
      A.box(x,.27,d+.45,1.09,13.22,13.57,ivory)
      A.box(x,.64,d+.93,1.98,21.47,22.31,sand)
    }
    for(const y of [11.52,12.19,22.69,23.38])A.box(0,.29,w,1.24,y,y+.32,ivory,15)
    A.sign('人民大舞台',0,1.39,13.12,11.94,13.23,0xcb5734)
  })
  A.frame(0,0,.246,()=>{
    A.box(0,3,23.26,20.41,24.34,28.81,0x928579,TILE)
    plant(A,15,1,24.32,5.16,8.14,2.28)
    for(const x of ticks(22,9))A.box(x,3,.21,19.87,28.81,29.07,zinc,METAL)
  })
}
function pointed(A,x,z,w,y,h,stone=ivory){
  // Paired Gothic lights beneath a pointed hood, not round-headed arches.
  const spring=y+h*.69
  A.panel(x,z,w,y,spring,night,WALL,w/3,spring-y)
  const v=(s,k)=>[x+s*w*.5*(1-k*k),spring+(y+h-spring)*k,z+.012]
  for(const s of both){
    A.box(x+s*w*.51,z,.151,.34,y-.24,spring,stone)
    for(let j=0;j<5;j++){
      const a=v(s,j/5),b=v(s,(j+1)/5)
      A.face(night,0,s>0?[[x,spring,z],a,b]:[[x,spring,z],b,a])
      const d=p=>[p[0]+.131*s,p[1]+.059,p[2]]
      A.face(stone,0,[a,d(a),d(b),b])
    }
  }
  A.box(x,z,w+.52,.52,y-.24,y+.02,stone)
  A.detail(()=>{
    for(const u of [-.25,0,.25])A.box(x+w*u,z+.079,.081,.171,y,spring,stone)
    for(const u of [-.5,-.25,0,.25]){
      for(const s of both)A.bar([x+w*(u+.125+s*.125),spring,z+.06],[x+w*(u+.125),spring+h*.096,z+.06],.053,stone)
    }
    for(const h0 of [.37,.77])for(const s of both)A.bar([x+s*w*.154,spring+(h0-.19)*h*.31,z+.079],[x,spring+h0*h*.31,z+.079],.046,stone)
  })
}
function moore(A,r){
  const q=local(r)
  A.prism(q,0,8.5,0x92523f,BRICK,3.41,0,1.38,0x674436)
  A.walls(q,w=>{
    if(w<5)return
    for(const x of ticks(w,Math.max(1,Math.floor(w/3.33))))pointed(A,x,.069,1.49,2.16,4.57,0xb7a27f)
    A.box(0,.06,w,.31,7.78,8.06,ivory)
  })
  A.frame(0,0,.394,()=>{
    const masonry=0x9e5037,trim=0xd0b296
    function chapel(x,z,w,d,e,ridge,axis=0,large=false){
      A.frame(x,z,axis,()=>{
        A.box(0,0,w,d,8.26,e,masonry,BRICK)
        for(const s of both){
          A.frame(0,s*d/2,s>0?0:PI,()=>{
            A.face(masonry,BRICK,[[-w/2,e,0],[w/2,e,0],[0,ridge,0]],[0,0,w/1.8,0,w/3.6,(ridge-e)/3.93])
            for(const t of both)A.bar([w*.51*t,e,.16],[0,ridge+.1,.16],.159,trim)
            pointed(A,0,.1,w*.379,large?10.61:8.89,large?11.67:4.08,trim)
          })
          A.face(0x463a34,ROOF,[[s*w*.516,e-.11,-d*.517],[0,ridge+.14,-d*.517],[0,ridge+.14,d*.517],[s*w*.516,e-.11,d*.517]],[0,0,w*1.4,0,w*1.4,d*.764,0,d*.764])
          A.frame(s*w/2,0,s*PI/2,()=>{
            const n=large?5:3
            for(const u of ticks(d,n)){
              pointed(A,u,.083,large?3.24:1.67,large?9.67:8.82,large?8.29:3.44,trim)
              A.box(u-d/(2*n),.25,.71,.92,7.97,e-.29,masonry,BRICK)
              A.box(u-d/(2*n),.29,.77,1.03,e-.63,e-.39,trim)
            }
            A.box(0,.29,d,.86,e-.51,e-.27,trim)
          })
        }
      })
    }
    chapel(.43,-1.7,17.21,30.17,19.43,26.49,PI/2,true)
    chapel(-15.06,-17.9,13.73,28.88,12.9,17.66,PI/2)
    chapel(25.85,14.29,13.28,22.84,12.88,17.33,PI/2)
    A.frame(-19.61,13.95,0,()=>{
      const p=rect(0,0,11.89,12.69)
      A.prism(p,8.21,40.54,masonry,BRICK,4.11,0,1.82,0x4c423b)
      A.walls(p,w=>{
        pointed(A,0,.142,3.41,11.68,13.12,trim)
        pointed(A,0,.142,4.58,28.01,10.31,trim)
        for(const s of both){
          A.box(s*w*.39,.23,.98,1.03,8.39,40.72,0x994c38,BRICK)
          A.box(s*w*.39,.79,.17,.11,8.43,39.78,trim)
          A.box(s*w*.39,.37,1.39,1.21,40.38,42.1,masonry,BRICK)
          A.box(s*w*.39,.43,1.52,1.28,41.88,42.1,trim)
          A.box(s*w*.248,.1,.41,.62,26.72,39.47,trim)
        }
        A.box(0,.12,w,.51,26.37,26.74,trim)
        A.box(0,.17,w,.65,39.02,39.35,trim)
        A.detail(()=>{for(const x of ticks(w*.56,5))A.box(x,.09,.74,.58,40.43,41.33,masonry,BRICK)})
      })
      for(const x of [-3.94,3.94])A.bar([x,40.47,0],[0,42.37,0],.14,iron)
      A.box(0,0,.42,.42,41.89,46.98,0xe23423,LAMP)
      A.box(0,0,3.4,.44,45.13,45.58,0xe23423,LAMP)
    })
    // Smaller gabled threshold and wrought-iron leaves facing Xizang Rd.
    A.frame(-14.21,-1.52,-PI/2,()=>{
      for(const s of both)A.box(3.27*s,.77,.96,2.03,0,5.72,sand,TILE)
      A.face(sand,TILE,[[-3.73,5.48,1.71],[3.73,5.48,1.71],[0,8.91,1.71]])
      for(const s of both)A.bar([s*3.96,5.37,1.87],[0,9.12,1.87],.21,trim)
      pointed(A,0,1.76,5.14,.12,7.18,ivory)
      for(const x of ticks(5,13))A.box(x,1.94,.066,.09,.0,4.4,iron)
      A.box(0,1.96,.13,.14,7.51,8.39,red,LAMP)
      A.box(0,1.97,.63,.15,7.99,8.13,red,LAMP)
    })
  })
}
function agile(A,r){
  const q=local(r)
  A.prism(q,0,38.71,0x7a9297,WALL,4.24,.0,1.68,steel)
  for(const y of [6.61,17.86,22.41,23.43,28.17,37.83])rim(A,q,y,y+.53,0xb8b7ac,METAL,.53)
  A.walls(q,(w,i)=>{
    storefront(A,w-.08,0,6.34,Math.ceil(w/3.15),steel)
    if([14,21,7].includes(i)){
      poster(A,0,.61,w*.78,7.41,10.22,i===21?0x765337:0x1c5861,0xffdf96,i===21?'wave':i===14?'ribbon':'geometry')
      for(const s of both)A.box(w*.42*s,.14,.7,.84,6.58,36.62,sand,15)
    }
    if(i===13){
      A.box(0,2.72,22.41,6.11,5.75,6.36,steel,METAL)
      A.sign('MARRIOTT MARQUIS',0,5.82,14.72,5.81,6.32,warm)
      A.sign('雅居乐国际广场',0,.32,16.73,19.33,21.12,warm)
      for(const x of ticks(20,8))A.box(x,2.91,.14,5.69,6.31,6.58,iron,METAL)
    }
    A.detail(()=>{for(const x of ticks(w,Math.ceil(w/3.28)))A.box(x,.13,.108,.39,23.93,37.74,steel,METAL)})
  })
  A.frame(-4,0,.36,()=>{
    // Cambered south hotel face, recessed ends and repeated stainless
    // horizontal slab eyebrows. A pair of high piers marks the east return.
    const south=range(15).map(j=>{const x=29-j*58/14;return [x,14.5-.0096*x*x]})
    const plan=[[-29,-13],[-25,-16],[23,-16],[29,-9.6],...south]
    A.prism(plan,38.64,133.58,0x477184,WALL,3.64,38.64,1.61)
    for(let j=0;j<=26;j++){
      const y=38.83+j*3.62
      const p=scale(plan,1.021)
      A.skin(p,p,y,y+.49,j%5===0?0xd3cfbf:steel,METAL)
      A.detail(()=>{A.walls(p,w=>A.panel(0,.018,w,y+.45,y+.54,0xb2c7ce,METAL))})
    }
    for(const x of [-29,29]){
      A.box(x,0,2.21,15.62,38.56,135.57,ivory,15)
      A.box(x,3.51,2.68,2.91,38.45,134.64,0x6b8e9d,WALL)
    }
    const peak=scale(plan,.926)
    A.prism(peak,133.49,137.8,zinc,METAL)
    A.walls(peak,w=>A.panel(0,.09,w,134.78,136.91,night,WALL))
    A.frame(-5,12.99,0,()=>A.sign('MARRIOTT',0,2.13,23.61,130.08,132.87,0xfae4ce))
    plant(A,1,26.6,38.67,12.71,7.54,3.21)
  })
}

// The far pass must not turn a 333 m hotel into a 150 m-wide solid box.
// These profiles share the near pass's setbacks, centres and roof elevations.
// No signage, images or material objects are allocated in the overview.
const skyline={
  shimao(A,r){
    A.prism(local(r),0,40.51,0x839196,WALL,5.14)
    A.frame(13,3,.274,()=>{
      const p=[[-35,-22],[34,-22],[36,-18],[4,18],[-5,18],[-37,-18]]
      const t=[[-13,-22],[14,-22],[16,-19],[4,-5],[-5,-5],[-15,-19]]
      A.prism(p,40.47,201.09,0x548099,GLASS,4.14,39.82,1.51)
      A.skin(p,t,201.08,246.16,0x668799,WALL,4.14,39.82,1.51);A.cap(t,246.16,zinc)
      for(const s of both){
        A.cyl(s*8.91,-16.32,1.08,246.12,333,steel,METAL,5,.21)
        A.bar([s*8.91,277.21,-16.32],[4.47*s,245.76,-5.64],.58,zinc,METAL)
        A.bar([s*34.21,201.08,-22.31],[s*13.17,246.06,-22.31],.58,warm,LAMP)
      }
    })
  },
  nanXinYa(A,r){
    A.prism(local(r),0,26.53,0xad937c,PUNCHED)
    A.frame(0,9.1,.259,()=>{
      A.box(0,0,39.4,49.73,26.5,92.11,0xbd9371,PUNCHED,3.86,3.34)
      A.box(0,0,36.4,46.91,92.08,96.7,0x99765b,METAL)
      A.box(0,-1,27,17.46,96.67,99.31,sand,TILE)
    })
  },
  newWorld(A,r){
    A.prism(local(r),0,46.07,0xb29877,PUNCHED)
    A.frame(0,0,.278,()=>{
      A.box(-6.51,-13.7,54.2,38.24,46.03,83.12,0xae9c88,PUNCHED)
      A.box(-7,-12,39.72,27.62,83.06,88.04,0xa1917f,TILE)
      A.box(-2,-13,23,8.01,88.0,91.18,zinc,METAL)
      A.cyl(38.15,43.28,13.79,.0,46.27,0x455766,WALL,16)
      A.cyl(38.15,43.28,11.8,46.19,57.62,sand,PUNCHED,12,8.97)
      A.cyl(38.15,43.28,9.32,57.58,65.12,0x405988,METAL,12,.49)
    })
  },
  pacific(A,r){
    const q=local(r),m=mix(q[3],q[4],.5)
    A.prism(q,0,37.98,0xc0af99,PUNCHED)
    A.cyl(m[0]-6.54,m[1]-9.48,4.76,37.91,48.19,ivory,PUNCHED,8,3.31)
    A.cyl(m[0]-6.54,m[1]-9.48,3.39,48.11,54.12,bronze,METAL,8,.19)
  },
  radisson(A){
    A.cyl(0,0,19.47,0,184.37,0xd1c6b1,PUNCHED,20,19.47)
    A.cyl(0,0,13.36,184.3,194.5,0xa5947e,METAL,16,12.3)
    A.cyl(0,0,12.34,194.44,202.37,0xf1c485,LIGHT,20,23.14)
    A.cyl(0,0,23.14,202.31,209.11,0x39546b,WALL,20,20.1)
    A.cyl(0,0,20.3,209.07,217.8,0x30475b,METAL,20,4.71)
    A.cyl(0,0,1.54,217.76,228.28,steel,METAL,6,.14)
  },
  firstC(A,r){
    A.prism(local(r),0,36.95,0x81969a,WALL)
    A.frame(0,0,.265,()=>A.box(-31.46,28,15.4,72,43.34,43.7,zinc,METAL))
  },
  xinYiBai(A,r){
    A.prism(local(r),35.98,39.44,0x98998e)
    A.frame(0,0,.267,()=>{
      A.prism(rounded(0,0,42.8,39.68,7.1,2),39.37,90.74,0x60959a,WALL)
      A.cyl(0,0,15.7,90.71,98.6,0x789d9c,WALL,16)
    })
  },
  huaXu(A,r){
    A.prism(local(r),0,18.86,0x799198,WALL)
    A.frame(-5,1,.29,()=>{
      A.box(0,0,57.3,18.43,18.78,85.67,0x578090,WALL)
      A.box(3,.21,38.56,11.44,85.64,91.3,steel,METAL)
    })
  },
  pharmacy(A,r){
    const q=local(r),p=mix(q[1],q[0],.158)
    A.prism(q,0,15.65,0xae8f78,PUNCHED)
    A.cyl(p[0]-3.87,p[1]+.06,3.38,15.61,20.42,sand,PUNCHED,10)
    A.cyl(p[0]-3.87,p[1]+.06,3.32,20.39,23.7,0x776b4e,METAL,10,.3)
  },
  moore(A,r){
    A.prism(local(r),0,8.5,0x92523f,BRICK)
    A.frame(0,0,.394,()=>{
      for(const [x,z,w,d,e,ridge] of [[.43,-1.7,30.17,17.21,19.43,26.49],[-15.06,-17.9,28.88,13.73,12.9,17.66],[25.85,14.29,22.84,13.28,12.88,17.33]]){
        A.box(x,z,w,d,8.45,e,0x9e5037,BRICK)
        A.skin(rect(x,z,w,d),rect(x,z,w,.16),e,ridge,0x493732)
      }
      A.box(-19.61,13.95,11.89,12.69,8.31,42.1,0x98452d,BRICK)
      A.box(-19.61,13.95,.42,.42,41.91,46.98,red,LAMP)
      A.box(-19.61,13.95,3.4,.44,45.13,45.58,red,LAMP)
    })
  },
  agile(A,r){
    A.prism(local(r),0,38.71,0x7a9297,WALL)
    A.frame(-4,0,.36,()=>{
      const p=[[-29,-13],[-25,-16],[23,-16],[29,-9.6],[29,6.42],[14,12.62],[0,14.5],[-14,12.62],[-29,6.42]]
      A.prism(p,38.64,133.58,0x477184,WALL,3.64)
      A.prism(scale(p,.926),133.5,137.8,zinc,METAL)
    })
  }
}


export const westEntries=Object.freeze([
  {id:"w51317372",name:"上海世茂国际广场",year:2006,inspectionCamera:{"eye":[-2845.18,5.7,80.1],"target":[-2821.82,18.35,99.43],"fov":84},aliases:["世茂广场","上海康莱德酒店","Shimao International Plaza","Festival City"],height:333,facadeNormal:[-0.26,0.965],address:"南京东路789号",heightSource:"CTBUH · architectural top",measured:true, build:shimao, proxy:skyline.shimao,
    refs:["https://www.kokaistudios.com/zh/portfolio/shimao-festival-city.html","https://www.skyscrapercenter.com/building/shimao-international-plaza/370","https://www.sohu.com/a/377778147_120067661","https://www.shimaogroup.com/smlist/wap_view.php?aid=233","https://sh.focus.cn/zixun/0d18d4f8eb208164.html","https://www.marcotogni.it/shimao-international-plaza/"]},
  {id:"w51317518",name:"宝大祥青少年儿童购物中心",inspectionCamera:{"eye":[-2636.8,4.8,21.03],"target":[-2624.9,13.26,40.1],"fov":89},aliases:["宝大祥","南京东路685号","Baodaxiang"],height:31.64,facadeNormal:[-0.25,0.97],address:"南京东路685号",heightSource:"照片推估，商业街段",excludeAliases:["宝龙大厦"], build:baoDaXiang,
    refs:["https://lzhbwg.mofcom.gov.cn/edi_ecms_web_front/thb/detail/8bb8a8a054ec4da381f58b3ce2ad82c4","https://static.zhoudaosh.com/C463CDDB4C54F4D95C4F9BBE0F18C5BE1651AC861E32673435C52022FD167C8F","https://note.com/kentonagaya/n/nbcc89ed8e6e8","https://v.icbc.com.cn/userfiles/Resources/ICBC/haiwai/Asia/download/CN/2024/Shanghai_branches_cn.pdf#page=2"]},
  {id:"w761632795",name:"上海南新雅皇冠假日酒店（新雅粤菜馆）",inspectionCamera:{"eye":[-2688.42,5.5,34.62],"target":[-2679.1,12.8,57.82],"fov":81},aliases:["新雅粤菜馆","南新雅大酒店","九江路700号","Crowne Plaza Shanghai Nanjing Road"],height:101.87,facadeNormal:[-0.245,0.97],address:"南京东路719号 / 九江路700号",heightSource:"裙楼与酒店塔楼按影像估高", build:nanXinYa, proxy:skyline.nanXinYa,
    refs:["https://www.ihg.com/crowneplaza/hotels/cn/zh/shanghai/shahd/hoteldetail","https://shzr.saq.org.cn/cgbg/2020/index?dwmc=%E4%B8%8A%E6%B5%B7%E6%9D%8F%E8%8A%B1%E6%A5%BC%EF%BC%88%E9%9B%86%E5%9B%A2%EF%BC%89%E8%82%A1%E4%BB%BD%E6%9C%89%E9%99%90%E5%85%AC%E5%8F%B8%E6%96%B0%E9%9B%85%E7%B2%A4%E8%8F%9C%E9%A6%86&handler=Fj&nf=2024#page=4","https://www.ihg.com/crowneplaza/hotels/us/en/shanghai/shahd/hoteldetail","https://www.ihg.com/crowneplaza/hotels/id/in/shanghai/shahd/hoteldetail/photos-tours","https://www.klook.com/en-US/activity/93100-crowne-plaza-shanghai-nanjing-road/"]},
  {id:"w1196827503",name:"茂昌眼镜总店沿街楼",inspectionCamera:{"eye":[-2773,3.45,60.36],"target":[-2747.52,8.73,39.11],"fov":53},aliases:["茂昌眼镜","培罗蒙","南京东路762号","Maochang Optical"],height:18.97,facadeNormal:[0.25,-0.97],address:"南京东路762号一带",heightSource:"照片推估，商业街段", build:optical,
    refs:["https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20251225/07833fd1165e4c348c519ae29a37ccbf.html","https://jp.trip.com/moments/detail/shanghai-2-119122161/","https://sg.trip.com/hotels/shanghai-hotel-detail-75462467/jinglai-hotel-light-luxury/review.html"]},
  {id:"w1196827504",name:"泰康食品公司沿街楼",inspectionCamera:{"eye":[-2757.23,4.56,68.18],"target":[-2771,8.79,47],"fov":52},aliases:["泰康食品","亨达利钟表","Tai Kang"],height:19.35,facadeNormal:[0.254,-0.967],address:"南京东路768号一带",heightSource:"照片推估，商业街段", build:taiKang,
    refs:["https://m.thepaper.cn/baijiahao_17533215","https://web.shobserver.com/sgh/detail?id=1710311","https://jp.trip.com/moments/detail/shanghai-2-119122161/","https://static.zhoudaosh.com/911135DBF09532E212F67270350F6177DAD274E1A19F2793EEE2D68BE6655015"]},
  {id:"w414733199",name:"华美大药房沿街楼",inspectionCamera:{"eye":[-2718.97,4.02,54.3],"target":[-2733.35,10.4,36.36],"fov":61},aliases:["华美大药房","上海帐子","景莱酒店","Huamei Pharmacy"],height:24.27,facadeNormal:[0.27,-0.96],address:"南京东路748号一带",heightSource:"照片推估，商业街段", build:pharmacy, proxy:skyline.pharmacy,
    refs:["https://ditu.amap.com/place/B0H2T5NJ9M","https://sg.trip.com/hotels/shanghai-hotel-detail-75462467/jinglai-hotel-light-luxury/review.html","https://jp.trip.com/moments/detail/shanghai-2-119122161/"]},
  {id:"w1155985243",name:"第一百货商业中心 B 馆",inspectionCamera:{"eye":[-2945.7,9.76,23.08],"target":[-2916.52,17.28,10.95],"fov":73},aliases:["第一百货B馆","市百一店B馆","Shanghai No.1 Shopping Center B"],height:40.1,facadeNormal:[-0.96,-0.27],address:"西藏中路，第一百货商业中心 B 馆",heightSource:"影像及改造层数估高", build:firstB,
    refs:["https://ghzyj.sh.gov.cn/nw2268/20191128/0032-777406.html","https://www.cnr.cn/shanghai/tt/20171207/t20171207_524054151.shtml","https://www.shgbc.org/xiangmujijin/1822.html","https://www.whb.cn/zhuzhan/kandian/20170515/91996.html"]},
  {id:"w490270436",name:"第一百货商业中心 C 馆",inspectionCamera:{"eye":[-2813.3,5.36,87.74],"target":[-2811,16.7,57.83],"fov":72},aliases:["第一百货C馆","东方商厦南东店","Shanghai No.1 Shopping Center C"],height:37.8,facadeNormal:[0.26,-0.97],address:"南京东路800号 · 商场裙楼",heightSource:"商场裙楼，不含新一百办公塔楼", build:firstC, proxy:skyline.firstC,
    refs:["https://ghzyj.sh.gov.cn/nw2268/20191128/0032-777406.html","https://www.cnr.cn/shanghai/tt/20171207/t20171207_524054151.shtml","https://wenhui.whb.cn/third/baidu/201811/17/225016.html","https://paper.cnstock.com/html/2023-02/27/content_1729337.htm","https://whb-oss.oss-cn-shanghai.aliyuncs.com/zhuzhan/kandian/20170515/91996.html","https://www.sohu.com/a/338525097_720180"]},
  {id:"w1156310623",name:"新一百大厦",inspectionCamera:{"eye":[-2743.18,83.27,39.01],"target":[-2833,65.82,-35],"fov":46},aliases:["新一百","Xin Yibai Tower","New No.1 Department Store Tower"],height:98.6,facadeNormal:[0.26,-0.97],address:"南京东路800号 · 办公塔楼",heightSource:"主楼 22 层，写字楼资料；与商业裙楼分开计高",measured:true, build:xinYiBai, proxy:skyline.xinYiBai,
    refs:["https://www.huizuxuanzhi.com/loupan/l642","https://www.xin100dasha.cn/","https://paper.cnstock.com/html/2023-02/27/content_1729337.htm"]},
  {id:"w490348728",name:"大上海电影院",year:1933,inspectionCamera:{"eye":[-2956.8,10.77,-26.2],"target":[-2929,12.67,-34],"fov":72},aliases:["大上海大戏院","Metropol Theater","Metropol Theatre"],height:28,facadeNormal:[-0.96,-0.27],address:"西藏中路500号（另见历史门牌520号）",heightSource:"现代入口及影厅体量估高", build:cinema,
    refs:["https://www.design.upenn.edu/sites/default/files/uploads/news/Exhibition-The%20Rise%20of%20Modernity%2CThe%20First%20of%20Chinese%20Architects%20from%20the%20University%20of%20Pennsylvania.pdf#page=80","https://fgj.sh.gov.cn/yxlsjz/20200331/fe7b4d6f35774b708a2c5122849065bd.html","https://www.trip.com/restaurant/china/shanghai/detail/kendeji-shibaiyidian-kfc-444192/","https://ghzyj.sh.gov.cn/nw2268/20191128/0032-777406.html"]},
  {id:"w51317339",name:"上海新世界城",year:1995,yearKind:"重开",inspectionCamera:{"eye":[-2861.5,12.17,170.2],"target":[-2952,30.51,82.4],"fov":53},aliases:["新世界城","新世界百货","New World City"],height:91.18,facadeNormal:[0.87,-0.49],address:"南京西路2–68号",heightSource:"综合改造工程，最高点；非街面檐口高",measured:true, build:newWorld, proxy:skyline.newWorld,
    refs:["https://www.dfyhtech.com/site/caseDetail/17","https://www.sohu.com/a/428361304_120728028","https://www.vflighting.com/Newsletter/show/36.html","https://jp.trip.com/moments/detail/shanghai-2-130944627/","https://th.trip.com/moments/detail/shanghai-2-121048139/"]},
  {id:"w369342492",name:"金门大酒店",year:1926,inspectionCamera:{"eye":[-3048.3,12.76,202.2],"target":[-3089.65,23.55,148.54],"fov":54},aliases:["金门饭店","华安人寿保险公司","Pacific Hotel"],height:38.16,facadeNormal:[0.56,-0.83],address:"南京西路104号",heightSource:"上海市国资委公开资料；顶部细部按照片推估",measured:true, build:pacific, proxy:skyline.pacific,
    refs:["https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20240117/b213311fda44469483a68126e6bfb614.html","https://www.meet-in-shanghai.net/cn/shanghai-cultural-relics-protection-unit/huaan-life-insurance-company-golden-gate-hotel-157936/","https://inf.news/en/travel/c5ee15339f2a6566dade4e70b142c267.html","https://cj.sina.com.cn/articles/view/2398774943/8efa669f019017rxe","https://pacific.shanghaicityhotels.com/zh/"]},
  {id:"r17096526",name:"上海新世界丽笙大酒店",inspectionCamera:{"eye":[-2922.67,95.32,246.21],"target":[-3072.93,132.67,68.1],"fov":56},aliases:["新世界丽笙","旋景餐厅","Radisson Blu Hotel Shanghai New World"],height:208,facadeNormal:[0.49,-0.87],address:"南京西路88号",heightSource:"文旅推广资料以旋景餐厅 208 米为标高，塔尖另估",extraIds:["r17096526:1"], build:radisson, proxy:skyline.radisson,
    refs:["https://www.meet-in-shanghai.net/cn/news/huangpu-is-the-most-shanghai-wonderful-architecture-award-445562/","https://hotels.ctrip.com/hotels/346391.html","https://www.radissonhotels.com/en-us/hotels/radisson-blu-shanghai-new-world","https://www.easemytrip.ae/hotels/radisson-blu-hotel-shanghai-new-world-69017/","https://www.tripadvisor.com.tw/Hotel_Review-g308272-d575893-Reviews-Radisson_Blu_Hotel_Shanghai_New_World-Shanghai.html"]},
  {id:"w1156317673",name:"华旭国际大厦",year:2008,inspectionCamera:{"eye":[-2848.6,17.1,190.7],"target":[-2778.6,33.17,207.3],"fov":78},aliases:["华旭大厦","Huaxu International Tower"],height:91.3,facadeNormal:[-0.39,0.92],address:"西藏中路336号",heightSource:"按 20 层及图片估高", build:huaXu, proxy:skyline.huaXu,
    refs:["https://www.biwuke.com/191/guanyu.html","https://www.hphxgjds.cn/","https://www.quanhuaoffice.com/nei/23building.html","https://www.xjwlt.com/info/1802/9511.htm","https://sh.esf.fang.com/loupan/office/1210196182.htm"]},
  {id:"w495108905",name:"扬子饭店",year:1933,yearKind:"开业",inspectionCamera:{"eye":[-2672.28,5.58,249.78],"target":[-2699.4,13.9,235],"fov":67},aliases:["扬子精品酒店","The Yangtze Boutique Shanghai","Yangtze Hotel"],height:29.2,facadeNormal:[0.847,-0.532],address:"汉口路740号",heightSource:"OSM 估高，山墙与女儿墙按图", build:yangTze,
    refs:["https://news.xinmin.cn/2023/12/10/32542027.html","https://m.thepaper.cn/newsDetail_forward_22051684","https://www.tripadvisor.cn/Hotel_Review-g308272-d1395506-Reviews-The_Yangtze_Boutique_Shanghai-Shanghai.html","https://www.meadin.com/jd/262296.html","https://the-yangtze-boutique.shanghaicityhotels.com/en/"]},
  {id:"w1156063014",name:"人民大舞台",year:2011,yearKind:"重建开业",inspectionCamera:{"eye":[-2584.07,4.36,124.58],"target":[-2579.27,13.56,139.07],"fov":93},aliases:["人民大舞台剧场","People’s Theatre","People’s Stage"],height:28.81,facadeNormal:[-0.225,0.974],address:"九江路663号",heightSource:"亚洲大厦裙楼剧场；按影像局部推估", build:peoplesStage,
    refs:["https://static.zhoudaosh.com/files/cnews/2019/20190625/822BF9F46B9DDF65F7D62F583789569139995DEE649614CEA744047FB1F88C87/2.html","https://www.hunantoday.cn/news/xhn/202202/17392532.html","https://ditu.amap.com/place/B00155QDCQ","https://www.xinhuanet.com/local/20240823/ae1a5df96eb8409db971b747946e29b0/c.html"]},
  {id:"w1197586458",name:"基督教沐恩堂",year:1930,inspectionCamera:{"eye":[-2842.09,13.6,266.92],"target":[-2792.17,20.26,258.6],"fov":61},aliases:["沐恩堂","慕尔堂","慕爾堂","Moore Memorial Church"],height:42.1,facadeNormal:[-0.92,-0.39],address:"西藏中路316号",heightSource:"教堂西南钟楼标高，十字架另估",measured:true, build:moore, proxy:skyline.moore,
    refs:["https://m.thepaper.cn/baijiahao_21305731","https://www.tripadvisor.com/HotelsNear-g308272-d1793234-Mu_en_Church-Shanghai.html","https://www.tripadvisor.ca/Attraction_Review-g308272-d1793234-Reviews-Mu_en_Church-Shanghai.html","https://touch.travel.qunar.com/comment/10158893769","https://en.ccctspm.org/churchinfo/352"]},
  {id:"w369342458",name:"雅居乐国际广场",inspectionCamera:{"eye":[-2941.3,69.2,-24],"target":[-3053.4,71.91,-40.7],"fov":75},aliases:["上海雅居乐万豪侯爵酒店","雅居乐万豪酒店","Agile International Plaza","Shanghai Marriott Marquis City Centre"],height:137.8,facadeNormal:[0.67,-0.74],address:"西藏中路525号",heightSource:"CMBS 物业资料 · 主楼",measured:true, build:agile, proxy:skyline.agile,
    refs:["https://www.savills.com.cn/consultancy/agile-cmbs.aspx","https://www.siadr.com/projectdetails/5c3d884fe4d1cc078237ecd2/","https://www.shyjlgc.cn/","https://www.quanhuaoffice.com/office/1137.html"]},
])
