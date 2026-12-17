// Photographic massing, rescaled to the common 6.86 m cut and walkable
// envelopes. Everything is written into each entrance's normal four batches.
const sides=[-1,1],ink=0x222c31,silver=0xabb3b5,steel=0x687278,lamp=0xfff5d9
const red=0x8d3132,pearl=0xd1cec5
const curve=(s,n)=>Math.min(1,Math.max(0,(s-1.01)/n))
const tints={people2:[0x777f7c,0xa7aba4],east2:[0xb5bfbd,0xadaca0],
  people8:[0xc3c4bc,0xbdbeb5],world8:[0xcecbbe,0xc2c4ba],
  tiantong10:[0xd8ddd6,0xa7a999],east10:[0xdfddd1,0xbcb9aa],
  garden10:[0xbb5350,0xbfbeb6],world14:[0xc6c5c0,0xc8c3b6]}
export const westStair=theme=>tints[theme]
export const glassSided=theme=>theme==='people8'||theme==='east10'||theme==='garden10'

function sidePosts(b,t,a,h,stone=pearl,s=.45){
  for(const q of sides){
    b.box(q*3.741,h/2,s,.578,h,1.01,stone)
    b.box(q*3.741,.307,s,.59,.614,1.04,steel)
    b.box(q*3.444,h/2,s,.042,h,.995,silver)
    b.box(q*3.74,h-.24,s-.525,.575,.021,.055,steel)
    if(q===1)b.label(t.board,3.739,1.84,s-.524,.507,.874)
    // Small pendant weatherproof fixture either side of the lintel.
    b.tube([q*2.76,h+.025,s-.38],[q*2.76,h-.76,s-.38],.021,steel,6)
    b.box(q*2.76,h-.78,s-.38,.148,.099,.153,0xd9dcd3)
    b.box(q*2.76,h-.86,s-.38,.113,.097,.123,ink)
  }
}
function stoneSide(b,h,d,c){
  for(const q of sides){
    b.box(q*3.832,h/2,d/2,.711,h,d,c)
    b.box(q*3.833,.17,d/2,.726,.34,d,steel)
    for(let j=1;j<h/.786;j++)b.box(q*4.189,j*.786,d/2,.012,.013,d-.02,steel)
    for(let s=.96;s<d-.02;s+=1.169)b.box(q*4.189,h/2,s,.011,h,.013,steel)
  }
  b.box(0,h/2,d-.061,8.23,h,.119,c)
}
function soffit(b,d,h){
  for(const q of sides){
    for(let j=.92;j<d-.2;j+=2.215){
      const x=q*2.36
      b.box(x,h-.043,j,.225,.047,.834,steel)
      b.box(x,h-.073,j,.175,.024,.749,lamp,'lit')
    }
  }
}

// A shallow transverse barrel arch on a dark stone plinth, Exit 7 of
// People's Square. The real underground mall continues beyond this portal.
function parkArch(b,t,p,{panel,roundel}){
  const {box,tube,quad}=b,d=p.depth-.035
  stoneSide(b,3.67,d,0x6f756f)
  const apex=(j,s,y=0)=>[(j-10)*.417,4.597-.904*((j-10)/10)**2+y,s]
  for(let j=0;j<20;j++){
    const front=-.53
    quad(apex(j,front),apex(j+1,front),apex(j+1,d),apex(j,d),0x737b7d,[.9,.98,.93,.87])
    quad(apex(j,front,-.14),apex(j+1,front,-.14),apex(j+1,d,-.14),apex(j,d,-.14),0x3e494c)
    quad(apex(j,front),apex(j+1,front),apex(j+1,front,-.14),apex(j,front,-.14),silver)
    quad(apex(j,d),apex(j+1,d),apex(j+1,d,-.14),apex(j,d,-.14),steel)
    if(!(j%2))tube(apex(j,front),apex(j,d),.019,0x848e8d,5)
  }
  for(const q of sides){
    box(q*3.81,1.75,.05,.739,3.5,.585,0x5b6364)
    box(q*3.69,1.32,-1.178,.46,.13,2.39,0x505b5c)
    box(q*3.69,.639,-1.178,.431,1.26,2.39,0x414d4c)
    for(const i of [-1,0,1])box(q*3.809,1.76+.637*i,-.257,.716,.016,.016,ink)
    tube([q*1.64,4.29,.22],[q*1.64,3.567,.22],.026,silver)
    box(q*1.64,3.577,.22,.18,.07,.185,steel)
    for(let j=0;j<4;j++)box(q*3.396,1.694,j*1.422+.872,.04,1.57,.092,lamp,'lit')
  }
  box(0,3.84,.473,8.21,.903,.142,0x354144)
  box(0,3.406,.184,8.31,.977,.46,steel)
  panel(b,t,6.88,3.41,-.077)
  for(let j=0;j<6;j++)box(0,2.597+.059*j,.39,6.79,.039,.091,silver)
  roundel(b,t,-3.784,3.421,-.35,.73)
  b.label(t.board,-3.78,1.902,-.255,.55,.769)
  soffit(b,8,3.534)
}

// At East Nanjing Road Exit 2 the 8.4 m portal sits IN the shopping
// centre. The facing project is limited to 0.60 m beyond the wall.
function arcade(b,t,p,{panel,roundel}){
  const {box,tube}=b,d=p.depth-.03
  stoneSide(b,4.172,d,0x969f9d)
  box(0,4.191,(d-.59)/2,8.381,.205,d+.588,silver)
  box(0,3.722,-.338,8.372,.928,.451,0x788589)
  for(const q of sides){
    const x=q*3.82
    box(x,1.673,-.159,.75,3.349,.746,0xa7b7b5)
    box(x,.146,-.171,.767,.292,.735,0x596566)
    box(x,3.782,-.573,.705,.862,.042,0xc2c7c6)
    for(let j=0;j<4;j++)box(x,.658+j*.646,-.536,.74,.014,.011,steel)
    for(let i=0;i<4;i++){
      const x=q*(3.439+i*.199)
      box(x,1.778,-.536,.014,2.865,.022,0x7d9090)
    }
    for(const u of [3.349,3.253,3.157]){
      tube([q*u,.077,-.23],[q*u,1.702,-.23],.025,silver)
      box(q*u,.952,-.23,.052,.068,.068,ink)
    }
    box(q*3.271,1.723,-.23,.289,.041,.073,silver)
  }
  box(0,3.435,4.37,6.91,.177,9.881,0xa0b0ae)
  for(let j=0;j<9;j++){
    const s=j*.93-.182
    box(0,3.342,s,6.87,.016,.018,0x607170)
    for(const q of sides)box(q*2.813,3.329,s+.42,.134,.025,.112,lamp,'lit')
  }
  panel(b,t,6.91,3.739,-.567)
  roundel(b,t,-3.816,3.735,-.579,.564)
  b.label(t.board,3.82,1.61,-.557,.547,.748)
}
function gullwing(b,a,p,t,{panel,roundel}){
  const {box,quad,tube}=b,d=p.depth-.03,ru=a.theme==='garden10'
  const na=a.theme==='east10',pitch=na?2.11:ru?2.46:2.25
  const h=s=>4.16-.05*Math.max(0,s-1)-pitch*(.5-.5*Math.cos(Math.PI*curve(s,14)))
  const col=ru?0x868e95:na?0xa8aeac:0xc1c6c3,front=na?-.538:-1.528
  const pt=(x,s,y=0)=>[x,h(s)+y,s]
  sidePosts(b,t,a,h(.25)-.259,ru?steel:na?0x929c9d:0xbfc6c4,.488)
  const w=4.10,dy=.224,n=22
  for(let i=0;i<n;i++){
    const s=front+(d-front)*i/n,e=front+(d-front)*(i+1)/n
    quad(pt(-w,s),pt(w,s),pt(w,e),pt(-w,e),col)
    quad(pt(-w,s,-dy),pt(w,s,-dy),pt(w,e,-dy),pt(-w,e,-dy),0xb3b0a1)
    for(const q of sides){
      const x=q*w,m=q*3.837
      quad(pt(x,s,-dy),pt(x,e,-dy),pt(x,e),pt(x,s),0xa2acad,[.7,.76,1,.98])
      tube(pt(x,s,-.032),pt(x,e,-.032),.036,silver,5)
      quad(pt(m,s,-dy),pt(m,e,-dy),pt(m,e,-.391),pt(m,s,-.391),col)
      tube(pt(m,s,-.391),pt(m,e,-.391),.038,steel,6)
      if(i%4===1)tube(pt(q*2.57,s,-.264),pt(q*2.57,e,-.264),.042,lamp,6,'lit')
    }
    for(const fraction of [0,.5]){
      const z=s+(e-s)*fraction
      box(0,h(z)-dy-.009,z,7.58,.042,.027,0x818277)
    }
  }
  for(const end of [front,d])box(0,h(end)-dy/2,end,w*2,dy,.05,col)
  if(!na)tube(pt(-w,front,-.12),pt(w,front,-.12),.119,0xb6beba,10)
  for(const q of sides){
    const x=q*3.804
    box(x,.409,d/2,.648,.823,d,ru?red:0xadb0a6)
    box(x,.836,d/2,.694,.076,d,silver)
    for(let j=0;j<9;j++){
      const z=.963+(d-1)*j/9,e=.963+(d-1)*(j+1)/9
      if(h(z)-.389<.84)break
      quad([x,.832,z],[x,.832,e],pt(x,e,-.39),pt(x,z,-.39),ru?red:0x7fa3a9,1,ru?undefined:'glass')
      box(x,(h(z)+.462)/2,z,.083,h(z)-1.206,.043,col)
      if(ru)box(x+q*.033,1.003,z,.074,.201,.096,0xadb7b8)
      else box(x+q*.333,.428,z,.017,.792,.014,0x696f6c)
    }
    roundel(b,t,q*4.186,3.824,1.189,.71,q*1.571)
  }
  box(0,.518,d-.101,8.117,1.041,.113,col)
  const top=h(7.25)-.194
  box(0,(top+.872)/2,7.26,7.67,top-.872,.07,0x414d4e)
  const caution=b.plate('safety',556,74,(g,text)=>{
    g.fillStyle='#1a2730';g.fillRect(0,0,556,74)
    g.fillStyle=a.color;g.fillRect(0,0,8,74);g.fillRect(548,0,8,74)
    text('请握紧扶手   ·   注意脚下',278,26,23,'#ffe3a2')
    text('HOLD THE HANDRAIL    /    MIND YOUR STEP',278,54,13,'#eee8da')
  })
  box(0,1.642,7.185,5.31,.798,.087,0x657274)
  b.label(caution,0,1.647,7.122,5.158,.693)
  panel(b,t,6.817,3.322,.013)
}
// Dashijie's 8 line has a slender visor and tiled returns, 14 a deeper
// granite corner with a radiused fascia. The latter is not a scaled copy.
function granite(b,a,p,t,{panel,roundel}){
  const {box,quad}=b,d=p.depth-.041,newest=a.theme==='world14',h=newest?4.455:3.948
  const c=newest?0xb7b4a9:0xc1c7c5
  stoneSide(b,h-.14,d,c)
  sidePosts(b,t,a,3.609,c,.529)
  if(newest){
    // Chamfered quarter circle on the left-hand jamb.
    const X=-2.846,R=1.34
    const pt=(i,y)=>[X-R*Math.sin(i*Math.PI/20),y,-.518-R*Math.cos(i*Math.PI/20)]
    for(let j=0;j<3;j++){
      const y=3.376+.362*j,Y=y+.351
      for(let i=0;i<10;i++){
        quad(pt(i,y),pt(i+1,y),pt(i+1,Y),pt(i,Y),c,[.94,.98,1,1])
        if(j===2||j===0){
          const H=j===2?Y:y
          quad(pt(i,H),pt(i+1,H),[X,H,-.518],[X,H,-.518],j===2?c:0x747676)
        }
      }
      for(let k=0;k<6;k++)box(X+.5835+1.167*k,y+.178,-1.152,1.157,.351,1.399,c)
    }
    box(.667,3.884,-1.772,6.993,1.045,.104,steel)
    box(-3.987,2.222,-.214,.39,4.444,.616,c)
    for(const q of sides){
      for(let j=1;j<5;j++)box(q*3.757,j*.682,.011,.591,.012,.018,steel)
    }
    box(0,h-.031,d/2-.254,8.368,.062,d+.5,c)
    roundel(b,t,-4.18,2.401,.967,.75,-Math.PI/2)
  }else{
    box(0,3.891,(d-2.14)/2,8.416,.233,d+2.142,pearl)
    box(0,3.755,(d-2.05)/2,8.191,.066,d+2.07,0x898e8a)
    for(let i=-3;i<=3;i++)box(i*1.127,3.891,-2.145,.012,.224,.023,steel)
    for(const q of sides){
      box(q*4.171,1.835,d*.565,.064,2.737,d*.691,0x9d3939)
      roundel(b,t,q*4.181,2.031,1.17,.855,q*Math.PI/2)
    }
  }
  panel(b,t,6.795,newest?2.967:3.199,.004)
  soffit(b,8,3.586)
}

// The exact Tiantong Road no. 2 headhouse elevation could not be matched;
// adapt the station's photographed enamel stairs and mall-gallery lightbox.
function tiantong(b,a,p,t,{panel,roundel}){
  const {box}=b,d=p.depth-.06
  stoneSide(b,3.877,d,0xaeb1a9)
  sidePosts(b,t,a,3.702,0xe6e6df,.508)
  box(0,3.89,(d-.87)/2,8.363,.21,d+.87,0x686f73)
  for(let j=0;j<7;j++)box(0,3.559+.057*j,-.864,8.37,.036,.099,0x545d60)
  for(const q of sides){
    for(let j=0;j<4;j++)box(q*3.391,2.622,1.346+1.95*j,.061,.148,1.47,lamp,'lit')
    box(q*3.396,2.304,2.15,.029,.088,4.29,0x9180ad)
    box(q*3.798,1.781,.008,.47,3.55,.078,0xc6cbca)
  }
  panel(b,t,6.669,3.071,-.076)
  roundel(b,t,-3.795,3.067,-.141,.671)
}

export function westPortal(b,a,p,t,kit){
  if(a.theme==='people2'||a.theme==='people8')parkApron(b,a,p)
  if(a.theme==='people2')parkArch(b,t,p,kit)
  else if(a.theme==='east2')arcade(b,t,p,kit)
  else if(glassSided(a.theme))gullwing(b,a,p,t,kit)
  else if(a.theme==='tiantong10')tiantong(b,a,p,t,kit)
  else granite(b,a,p,t,kit)
  if(a.theme!=='east2'){
    for(const q of sides){
      const x=q*1.67
      b.rail([[x,.055,-2.218],[x,.99,-2.218],[x,1.03,-2.134],[x,1.03,-.19],[x,.85,-.12]],.031,silver,7)
      for(let i=1;i<=7;i++)b.box(x,.505,-2.201+i*.253,.021,.975,.032,silver)
    }
  }
}

// Tie the park landings back into the existing OSM sidewalk ribbons, rather
// than ending the stone at a patch of lawn. These are shallow paving details
// only, below street eye level with no extension to the portal collider.
function parkApron(b,a,p){
  const {box,quad}=b,arch=a.theme==='people2',d=arch?9.65:6.95,y=-.047
  const end=-p.front,mid=(end-d)/2,span=d+end
  box(0,y-.066,mid,8.25,.132,span,0x8a8b83)
  const cols=arch?17:12,rows=arch?19:9
  const slab=(x,s,w,l,c,h=y+.004)=>quad([x,h,s],[x+w,h,s],[x+w,h,s+l],[x,h,s+l],c)
  for(let j=0;j<rows;j++){
    const z=-d+span*j/rows
    for(let k=0;k<cols;k++){
      const x=-3.922+k*7.844/cols
      const c=arch?[0xbdbbb3,0xc9c7be,0xc1bfb6,0xb9b6b1]:[0xd1ccc0,0xd9d4c8,0xe0dccd,0xdad6ca]
      slab(x+.006,z+.005,7.844/cols-.012,span/rows-.01,c[(k*23+j*31+k*j*29)%4])
    }
  }
  for(const q of sides){
    box(q*4.006,y-.029,mid,.17,.092,span-.018,0xa19f92)
    box(q*3.33,y+.006,-2.813,.238,.017,.49,0x6f797a)
    for(let j=0;j<7;j++)slab(q*3.33-.098,-3.015+.061*j,.196,.018,0x383c3b,y+.017)
  }
  for(let i=0;i<13;i++)slab(-3.16+.491*i,-2.641,.226,.081,0xc09a52,y+.019)
  // [left,right] in local (x,s), last pair lies on w513764745 / w144731399.
  const join=arch?[
    [[-4.10,-d],[3.98,-d]],[[.54,-12.27],[4.81,-9.73]],[[5.26,-12.64],[5.74,-10.04]],
    [[10.21,-12.53],[10.18,-10.09]],[[16.44,-12.41],[17.33,-10.15]]
  ]:[
    [[-4.10,-d],[4.10,-d]],[[-3.07,-8.41],[.43,-8.725]],[[-3.74,-11.072],[-1.67,-11.94]]
  ]
  for(let j=1;j<join.length;j++){
    const [A,B]=join[j-1],[C,D]=join[j],P=([x,s],v=0)=>[x,y+v,s]
    quad(P(A),P(B),P(D),P(C),arch?0xc7c5bb:0xd3cfc4)
    for(const [u,v] of [[A,C],[B,D]]){
      quad(P(u),P(v),P(v,-.133),P(u,-.133),0x858680)
      b.tube(P(u),P(v),.03,0xb0ada4,5)
    }
    for(let i=1;i<5;i++){
      const t=i/5,mix=(u,v,r)=>[u[0]*(1-r)+v[0]*r,y+.005,u[1]*(1-r)+v[1]*r]
      quad(mix(A,C,t),mix(B,D,t),mix(B,D,t+.004),mix(A,C,t+.004),0x969891)
    }
  }
  if(!arch)return
  // Low foliage is set back behind the retaining walls. No stem projects
  // into the walking corridor or onto the approaching pedestrian ribbon.
  for(const q of sides){
    for(let i=0;i<24;i++){
      const x=q*(4.588+.235*Math.sin(i*5.247)),s=-2.12+.739*i,h=.38+.23*Math.sin(i*.56)**2
      const color=[0x597248,0x4e6a43,0x728353,0x456543][(i+q+5)%4]
      for(let j=0;j<6;j++){
        const at=(n,r,Y)=>{
          const t=n*Math.PI/3+i*.217,d=r*(.82+.13*Math.sin(i+4*t))
          return [x+d*Math.cos(t),Y,s+d*Math.sin(t)]
        }
        const A=at(j,.65,h*.639),B=at(j+1,.65,h*.639)
        quad(at(j,.441,-.159),at(j+1,.441,-.159),B,A,color,[.37,.46,.94,.87])
        quad(A,B,[x,h,s+.05],[x,h,s+.05],color,[.93,.82,1.26,1.26])
      }
    }
  }
}
