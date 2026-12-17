// Eleven independent tower sections. Each plan is in metres relative to the
// corresponding map record, +Z = south. Measured heights and design estimates
// are distinguished in catalog.js / docs/city25.md.
import { TAU, GLASS, WALL, LAMP, LIGHT, TILE, METAL, GEM, PUNCHED, rect, radial, mix, xyz, local, clean } from './fabric.js'
const {sin,cos,PI,hypot}=Math
const nickel=0xc3ced1, shadow=0x29363f, inlay=0x89a1a6, alabaster=0xe1dfd1
const bevel=(x,z,w,d,b)=>[[x-w/2+b,z-d/2],[x+w/2-b,z-d/2],[x+w/2,z-d/2+b],[x+w/2,z+d/2-b],[x+w/2-b,z+d/2],[x-w/2+b,z+d/2],[x-w/2,z+d/2-b],[x-w/2,z-d/2+b]]
const scale=(ring,k,x=0,z=0)=>ring.map(([u,v])=>[x+(u-x)*k,z+(v-z)*k])
// Mechanical yards are recessed below their perimeter lips; no rooftop
// modules are placed on the visible curtain face or projected onto the road.
function plant(A,x,z,y,w,d,count){
  const {box,cyl,detail}=A
  box(x,z,w,d,y-.06,y+.26,shadow)
  for(let i=0;i<count;i++){
    const dx=x+w*((i+.5)/count-.5),u=w/count
    box(dx,z,u-.38,d-.5,y+.25,y+1.53,inlay,METAL)
    detail(()=>{
      const r=Math.min(u-.6,d-.8)*.41
      cyl(dx,z,r,y+1.52,y+1.68,shadow,0,12)
      for(let j=-2;j<=2;j++)box(dx,z+j*r*.32,2*r*Math.sqrt(1-(j*.32)**2),.061,y+1.67,y+1.72,alabaster)
      for(let k=0;k<5;k++)box(dx,z+(d-.5)/2,u-.62,.105,y+.48+.175*k,y+.54+.175*k,shadow)
    })
  }
}
function revolving(A,x,z,r,h){
  A.cyl(x,z,r,.17,h,0x557685,WALL,16)
  for(const y of [.2,h])A.cyl(x,z,r+.10,y,y+.18,nickel,METAL,16)
  for(const a of [0,1,2,3])A.box(x+cos(a*PI/2)*r,z+sin(a*PI/2)*r,.085,.085,.3,h,alabaster)
}
function roofStrip(A,ring,y,h,c,k=0){A.skin(ring,ring,y,h,c,k);A.cap(ring,h,c)}
function steps(A,z,w,n,depth=.34){
  for(let j=0;j<n;j++)A.box(0,z+j*depth,w+.42*j,depth+.018,.025,.18*(n-j)+.025,j%2?0xaaa79d:0xc0bcb2)
}
function vanes(A,ring,y,h,c,width=.13,pitch=1.72){
  A.walls(ring,w=>{
    const n=Math.round(w/pitch)
    for(let i=0;i<n;i++)A.box(w*((i+.5)/n-.5),.079,width,.22,y,h,c,METAL)
  })
}

export function insurance(A,r){
  // A pair of independent round glass drums intersects a narrow office slab.
  // The deep steel transfer trusses stop at the cylindrical ends.
  const {box,frame,prism,cyl,detail,bar,panel,sign,skin,cap}=A
  const a=-.113,foil=0xb9c7c9,smoke=0x517982,ivory=0xc6c2b7
  frame(0,0,a,()=>{
    const plinth=local(r,a)
    prism(plinth,.06,5.88,0x536875,WALL,5.8,0,2.2)
    prism(scale(plinth,1.003),5.88,16.4,ivory,TILE,3.2)
    A.walls(plinth,w=>{
      if(w<3)return
      panel(0,.12,w-.44,6.2,15.64,smoke,GLASS,1.83,3.15)
      detail(()=>{
        const n=Math.ceil(w/3.6)
        for(let i=0;i<=n;i++)box((i/n-.5)*(w-.36),.21,.40,.53,.08,16.8,ivory,TILE)
        box(0,.28,w,.34,15.77,16.27,alabaster)
      })
    })
    prism(scale(plinth,1.014),16.39,16.98,ivory)
    const slab=rect(-.44,1.6,25.44,31.32)
    prism(slab,16.9,185.3,smoke,GLASS,3.88,16.9,1.69,shadow)
    for(const [x,z,rad] of [[-.27,15.4,10.44],[-.86,-13,10.78]]){
      const drum=radial(x,z,rad,28)
      prism(drum,16.8,189.6,0x689099,GLASS,3.88,16.9,2.22)
      for(const y of [48.45,79.42,110.5,141.54,172.64,187.8])
        skin(scale(drum,1.016,x,z),scale(drum,1.016,x,z),y,y+1.15,foil,METAL)
      cyl(x,z,rad+.27,189.5,190.33,alabaster,LAMP,28)
      cyl(x,z,rad-.72,190.3,194,0x4b6471,WALL,28)
      cyl(x,z,rad+.56,194,195.24,nickel,METAL,28)
      cyl(x,z,rad+.22,195.22,196,ivory,0,28,rad-.95)
      detail(()=>{
        vanes(A,drum,17,188,foil,.13,2.28)
        for(let i=0;i<24;i++){
          const t=TAU*i/24
          box(x+(rad-.47)*cos(t),z+(rad-.47)*sin(t),.23,.24,190.25,194.04,ivory)
        }
      })
    }
    for(const dir of [-1,1])frame(-.44+dir*12.72,1.6,dir*PI/2,()=>{
      for(const signX of [-1,1]){
        box(signX*13.35,.2,4.52,.46,17,185.58,0x869399,METAL)
        for(const d of [-1,1])box(signX*13.36+d*1.93,.47,.38,.65,17,188.6,nickel,METAL)
        detail(()=>{
          for(let j=0;j<43;j++){
            panel(signX*13.35,.46,3.20,17.5+3.88*j,19.98+3.88*j,0x253e4a,WALL)
            box(signX*13.35,.63,3.44,.54,20.1+3.88*j,20.34+3.88*j,foil)
          }
        })
      }
      for(let j=0;j<7;j++){
        const y=28.55+j*23.28
        panel(0,.043,22.04,y,y+4.05,0x172735)
        for(const h of [y,y+3.72])box(0,.34,22.14,.91,h,h+.42,foil,METAL)
        for(const sx of [-1,1])bar([sx*10.8,y+.22,.53],[sx*5.28,y+3.81,.53],.37,foil,METAL)
        box(0,.37,.48,.68,y+.15,y+3.72,foil,METAL)
      }
      box(0,.06,30.86,.8,183,185.8,foil,METAL)
      detail(()=>{for(let k=-5;k<=5;k++)box(k*1.96,.09,.13,.2,17.07,182.94,foil)})
    })
    cap(slab,185.85,ivory);plant(A,-.35,1.5,185.86,13,4.5,3)
    frame(-23.17,-.52,-PI/2,()=>{
      box(0,.43,21.67,1.18,.03,15.72,0x394f5c,WALL,3.55,2.3)
      steps(A,4.87,14.2,4)
      cyl(0,1.68,6.54,.08,.81,ivory,0,32)
      cyl(0,1.42,3.48,.8,5.4,smoke,WALL,24)
      cyl(0,1.68,7.62,5.41,5.9,foil,0,32)
      cyl(0,1.68,7.7,5.9,6.01,alabaster,LIGHT,32)
      sign('中国保险大厦',0,1.08,11.3,11.54,13.18)
      detail(()=>{
        for(let i=0;i<13;i++){
          const t=PI*i/12
          bar([3.54*cos(t),3.6,1.4+3.54*sin(t)],[7.35*cos(t),5.47,1.68+7.35*sin(t)],.134,alabaster)
          bar([3.54*cos(t),.73,1.4+3.54*sin(t)],[3.54*cos(t),3.63,1.4+3.54*sin(t)],.083,foil)
        }
      })
    })
  })
}

export function cfic(A,r){
  // A sapphire volume with skew facets and two different girdle rings, not a
  // blue extrusion. The striped newsroom wing has its own roof line.
  const {box,frame,prism,detail,bar,panel,sign,skin,face,cap}=A
  const a=.68
  frame(0,0,a,()=>{
    const podium=local(r,a),steel=0xb3b7b5
    prism(podium,.05,4.44,0x4b6274,WALL,4.41,0,2)
    prism(scale(podium,1.005),4.43,15.62,0x8697a3,GLASS,3.81)
    roofStrip(A,scale(podium,1.015),15.6,16.24,steel,METAL)
    const body=rect(1.84,12.33,31.65,29.82)
    prism(body,16.12,93.83,0x3a5569,WALL,4.06,16.24,2.3)
    for(let i=0;i<=19;i++){
      const h=16.21+4.06*i
      A.skin(scale(body,1.017,1.84,12.33),scale(body,1.017,1.84,12.33),h,h+1.53,steel,METAL)
    }
    for(const sx of [-1,1])box(1.82+sx*15.79,12.33,.49,29.92,16.22,94.1,steel)
    box(1.84,12.33,27.52,25.81,93.82,98.56,shadow,WALL)
    box(1.84,12.33,31.92,29.56,98.45,99.28,0xb66651,METAL)
    detail(()=>{
      for(let j=0;j<=10;j++)box(-13.34+3*j,26.41,.24,.5,93.7,98.46,steel)
      for(let j=1;j<19;j++)box(1.84,27.65,31.78,.43,17.1+4.06*j,17.31+4.06*j,alabaster)
    })
    const cut=(rx,rz,phi)=>radial(-2.14,-10.04,rx,10,rz,phi)
    const rings=[cut(16.66,15.52,.1),cut(20.28,18.59,-.24),cut(19.67,18.06,.07),cut(15.86,14.46,-.26)]
    const colors=[0x2562a3,0x275790,0x4384ba,0x2a649c,0x254879,0x316ea9]
    const levels=[16.2,32,80,99.4]
    for(let j=0;j<3;j++){
      for(let k=0;k<10;k++){
        const i=(k+1)%10,u=rings[j],v=rings[j+1],y=levels[j],h=levels[j+1]
        const p=xyz(u[k],y),q=xyz(v[k],h),b=xyz(v[i],h),d=xyz(u[i],y)
        const U=hypot(u[i][0]-u[k][0],u[i][1]-u[k][1])/1.96,V=(h-y)/4.05
        face(colors[(k+2*j)%6],GEM,[p,q,b],[0,0,0,V,U,V])
        face(colors[(k+2*j+1)%6],GEM,[p,b,d],[0,0,U,V,U,0])
        bar(p,q,.115,0x4981b3,METAL)
        detail(()=>{
          bar(p,b,.071,0x224679)
          const count=Math.round(U)
          for(let k2=1;k2<count;k2++){
            const t=k2/count
            bar(mix(p,d,t),mix(p,b,t),.047,0x224a75)
            bar(mix(p,b,t),mix(q,b,t),.047,0x315683)
          }
        })
      }
    }
    cap(rings[3],99.4,0x426880)
    frame(1.75,28,0,()=>{
      box(0,.62,19.34,1.54,.04,6.26,0x45647b,WALL,3,2.38)
      box(0,1.66,21.46,3.76,5.82,6.18,steel,METAL)
      sign('中国金融信息中心',0,3.59,16.38,5.82,7.31)
      detail(()=>{for(const x of [-4.24,0,4.24])revolving(A,x,1.45,1.47,3.97)})
    })
  })
}

export function jasper(A,r){
  const a=-.572
  const {box,bar,detail,frame,prism,skin,sign,cap}=A
  frame(0,0,a,()=>{
    const pod=local(r,a)
    prism(pod,.055,21.85,0x345661,WALL,4.21,0,2.04)
    const rim=scale(pod,1.015)
    roofStrip(A,rim,21.74,22.55,0x748b91,METAL)
    detail(()=>{
      const lip=scale(pod,1.006)
      for(let j=0;j<11;j++)skin(lip,lip,6.26+1.34*j,6.43+1.34*j,nickel,METAL)
    })
    // Bow towards the avenue, two rounded corners to the river frontage.
    // The apex of the green leaf has no solid rectangular penthouse.
    const leaf=clean([[-28.7,2],[-26.9,-1.7],[-25,-5.9],[-14.55,-6.84],[-3.6,-7.1],
      [4.5,-6.72],[10.2,-5.4],[19,-1.9],[27.4,3.2],[26.57,10.5],[24.78,17.4],
      [21.9,24],[18.05,29.53],[13.34,34.8],[7.7,39.2],[-1.52,35.12],[-9.8,30.5],
      [-16.06,24.43],[-21,17.7],[-25.38,9.7]])
    prism(leaf,22.41,205.75,0x4c8c8c,GLASS,4.18,22.5,1.81,0x43717a)
    const perimeter=scale(leaf,1.012,0,13)
    for(const y of [22.6,79.7,145.9,201.6,205.7]){
      skin(perimeter,perimeter,y,y+.71,nickel,METAL)
      if(y>25)skin(perimeter,perimeter,y-.36,y,0x6bdccb,LAMP)
    }
    const tip=[7.7,39.2]
    for(const [u,v] of [[-28.7,2],[27.4,3.2],tip]){
      box(u,v,.99,1.10,18.7,207.78,alabaster,METAL)
      const end=[u*.56,220,(v-13)*.56+13]
      bar([u,207.6,v],end,.72,nickel,METAL,6)
    }
    const cover=scale(leaf,.54,0,13)
    skin(scale(leaf,.94,0,13),cover,206,219.62,0x678388,GEM)
    cap(cover,219.62,0x66888b)
    skin(cover,cover,219.5,220,alabaster)
    for(let f=0;f<3;f++){
      const [lo,hi]=[[0,8],[8,14],[14,20]][f]
      const u=leaf[lo],v=leaf[hi%20]
      bar(xyz(u,206.3),xyz(cover[hi%20],219.9),.44,nickel,METAL)
      bar(xyz(v,206.3),xyz(cover[lo],219.9),.44,nickel,METAL)
    }
    detail(()=>{
      for(let k=0;k<20;k++){
        const p=leaf[k],q=leaf[(k+1)%20]
        const col=k%3===0?0x9dbcc0:0x92a6a9
        bar(xyz(p,206.45),xyz(cover[k],219.77),.16,alabaster)
        bar(xyz(cover[k],219.81),xyz(cover[(k+1)%20],219.81),.19,nickel)
        for(let i=0;i<4;i++){
          const [x,z]=mix(p,q,i/4)
          box(x,z,.16,.18,22.64,205.65,col,METAL)
        }
      }
      for(let h=22.65;h<205;h+=4.18)skin(scale(leaf,1.005,0,13),scale(leaf,1.005,0,13),h,h+.138,0x98c7c4,METAL)
    })
    frame(-7.17,31.83,-.567,()=>{
      box(0,.17,17.52,2.53,.08,18.98,0x609294,WALL,4.2,2.84)
      box(0,2.87,17.86,4.12,5.82,6.12,nickel,METAL)
      sign('中融·碧玉蓝天',0,1.54,11.82,6.64,8.26)
      detail(()=>{
        for(const x of [-7,-3.55,3.55,7])bar([x,6,4.85],[x,9.24,1.41],.078,nickel)
        for(const x of [-4.14,0,4.14])revolving(A,x,1.74,1.62,4.5)
      })
    })
  })
}

export function taiping(A){
  const {box,frame,face,walls,prism,detail,panel,sign}=A
  frame(0,0,.1324,()=>{
    const lower=rect(0,0,48.96,45.48),slab=bevel(0,0,50.33,47.48,1.28)
    prism(lower,.08,13.58,0x51727c,WALL,5.68,0,2.15)
    prism(slab,13.54,234.6,0x416078,GLASS,4.24,13.62,2.61,shadow)
    const edge=scale(slab,1.014)
    roofStrip(A,edge,234.49,235.55,nickel,METAL)
    roofStrip(A,scale(slab,.982),235.56,237.6,shadow,WALL)
    roofStrip(A,slab,237.46,238,alabaster,LAMP)
    // Alternating folds subdivide individual floors. Return the edge into
    // the spandrel: oblique light reveals broken rather than painted fins.
    walls(slab,(w,i)=>{
      if(w<4){panel(0,.10,w,13.55,234.55,0x7c949e,METAL);return}
      const n=i%4===0?20:18,b=w/n
      for(let j=0;j<=n;j++){
        const x=j*b-w/2
        box(x,.095,.132,.31,13.06,235.26,nickel,METAL)
        if(j%4===2)box(x,-.48,.28,1.24,.09,13.62,nickel,METAL)
      }
      detail(()=>{
        for(let f=0;f<52;f++){
          const y=13.63+f*4.24
          for(let j=0;j<n;j++){
            const x=j*b-w/2+.087,u=x+b-.174,s=(j+f)%2===0,t=s?x:u,v=s?u:x
            const z=.31+.15*cos(f*.33+j*.74)
            face(s?0x829ba8:0xb3bfc2,METAL,[[t,y,.13],[t,y+4.19,.13],[v,y+4.19,z],[v,y,z+.18]])
            face(s?0x426077:0x547185,WALL,[[t,y+.64,.19],[v,y+.64,z+.226],[v,y+3.94,z+.07],[t,y+3.94,.19]],[0,0,1,0,1,1,0,1])
            face(nickel,METAL,[[v,y,.10],[v,y,z+.18],[v,y+4.19,z],[v,y+4.19,.10]])
          }
        }
      })
    })
    box(0,24.49,22,3.8,5.1,5.56,0x97aeb6,METAL)
    panel(0,26.41,20,5.14,5.48,0xf4e5ba,LIGHT)
    box(10.37,24.43,10.63,1.48,.07,2.21,0x3c484f,TILE)
    sign('太平金融大厦',10.37,25.19,8.66,.91,1.9)
    sign('太平金融大厦',0,24.84,20.13,225.76,229)
    detail(()=>{
      for(const x of [-6.12,-2.04,2.04,6.12])revolving(A,x,23.08,1.74,4.77)
      for(let j=0;j<=16;j++)box(j*1.29-10.32,24.53,.106,3.74,5.54,5.66,alabaster)
      for(const x of [-17.32,-14.89,14.89,17.32]){
        A.cyl(x,23.91,.12,.1,10.22,nickel,METAL)
        A.bar([x,10.08,23.91],[x,9.09,24.56],.096,nickel)
      }
    })
  })
}

export function seng(A,r){
  const a=.578
  const {box,frame,prism,detail,panel,bar,sign,face}=A
  const rose=0xc4ac9f,roseLight=0xdec9bc,slate=0x384e61
  frame(0,0,a,()=>{
    const p=local(r,a)
    prism(p,.085,17.82,slate,WALL,3.57,0,2.4)
    A.walls(p,w=>{
      if(w<4)return
      const n=Math.round(w/4.2)
      for(let i=0;i<=n;i++)box(w*(i/n-.5),.07,.78,.63,.1,18.9,rose,TILE)
      for(let j=1;j<=4;j++)box(0,.16,w,.42,j*3.56-.3,j*3.56+.34,roseLight,TILE)
    })
    prism(scale(p,1.01),17.73,18.93,rose,TILE)
    frame(4.08,-8.14,-PI/2,()=>{
      const plan=bevel(0,0,43.54,44.51,2.65)
      // Limestone piers and a dark, recessed vertical ribbon finish against
      // the stepped shoulders below the arched lantern.
      prism(plan,18.81,189.64,rose,PUNCHED,3.88,18.8,3.36)
      for(const dir of [0,1,-1,2])frame(0,0,dir*PI/2,()=>{
        const z=dir%2===0?22.26:21.78
        panel(0,z+.076,6.38,18.93,189.56,0x2d4258,WALL,1.53,3.88)
        for(const sx of [-1,1]){
          box(sx*3.39,z+.14,.49,.63,19,189.94,roseLight,TILE)
          box(sx*18.83,z+.15,1.56,.52,19,189.91,roseLight,TILE)
          box(sx*16.92,z+.22,2.04,.53,172.53,192.42,rose,TILE)
          detail(()=>{
            for(let i=0;i<4;i++){
              const x=sx*(5.29+3.33*i)
              box(x,z+.07,.21,.25,19.4,184.6,roseLight,TILE)
              for(let j=0;j<42;j++)box(x+sx*1.55,z+.136,2.56,.31,19.01+3.88*j,19.27+3.88*j,roseLight,TILE)
            }
          })
        }
      })
      box(0,0,35.55,42.45,189.48,193.18,roseLight,TILE)
      box(0,0,29.68,41.38,193.04,195.52,rose,TILE)
      const vault=t=>[16.91*cos(t),193.22+10.18*sin(t)]
      for(let i=0;i<22;i++){
        const [x,y]=vault(PI*i/22),[u,v]=vault(PI*(i+1)/22)
        face(0x8c9496,METAL,[[x,y,-19.83],[x,y,19.83],[u,v,19.83],[u,v,-19.83]])
        detail(()=>bar([x,y,-19.84],[x,y,19.84],.12,nickel,METAL))
        for(const d of [-1,1]){
          face(roseLight,TILE,[[x,192.94,19.83*d],[x,y,19.83*d],[u,v,19.83*d],[u,192.94,19.83*d]])
        }
      }
      for(const dir of [0,PI])frame(0,0,dir,()=>{
        box(0,20.86,21.22,2.24,187.52,198.76,roseLight,TILE)
        panel(0,22.045,8.47,187.54,194.02,slate,WALL,1.55)
        sign('恒 生',1.88,22.08,10.84,194.36,198.32,0x342a27)
        A.cyl(-6.14,22.08,.92,194.87,197.61,0xa3382d,LAMP,8)
        detail(()=>{for(let i=0;i<9;i++)box(-8+i*2,22.27,.22,.48,180.71,191.36,roseLight)})
      })
    })
    frame(-29.27,18.5,-PI/2,()=>{
      box(0,.19,19.32,1.04,.1,17.61,0x69848b,WALL,3.2,2.58)
      for(const s of [-1,1])bar([0,5.43,.87],[s*6.33,16.62,.87],.21,nickel,METAL)
      box(0,1.54,19.43,3.84,4.48,5.18,nickel)
      sign('恒生银行大厦   Hang Seng Bank Tower',0,3.51,16.83,4.55,5.14,0x2d3441)
      detail(()=>{
        for(const x of [-5.65,-1.88,1.88,5.65])revolving(A,x,.75,1.53,4.16)
        for(let i=0;i<6;i++)box(0,.75,19.18,.21,5.96+2*i,6.10+2*i,alabaster)
      })
    })
  })
}

export function times(A,r){
  // Three setbacks on the service side; a shark-fin vertical cut at the
  // opposite chamfer. The lift motor terrace starts well below the aerial.
  const a=.58
  const {box,bar,prism,skin,frame,detail,sign}=A
  frame(0,0,a,()=>{
    const pod=local(r,a)
    prism(pod,.055,11.93,0x344f62,WALL,3.98,0,2.26)
    roofStrip(A,scale(pod,1.01),11.87,12.56,0xa4adaf,METAL)
    const pl=scale(pod,.94)
    prism(pl,12.53,18.43,0x8c969f,TILE)
    A.walls(pod,(w,i)=>{
      if(w<2)return
      const pieces=Math.round(w/3.66)
      detail(()=>{
        for(let j=0;j<pieces;j++){
          const x=w*((j+.5)/pieces-.5)
          box(x,.2,.17,.54,.11,11.84,inlay,METAL)
          box(x,.36,.081,.11,1.16,10.92,0xb1e3f5,LAMP)
        }
        if(w>8||i<4)box(0,.82,w,1.83,5.26,5.57,nickel,METAL)
      })
    })
    const cuts=[[18.38,-24.6,23.64],[164.58,-24.6,21.06],[196.66,-21.15,20.82],[220.72,-16.66,20.44],[230.12,-16.66,20.44]]
    for(let j=0;j<4;j++){
      const [y,l,rgt]=cuts[j],h=cuts[j+1][0]
      const shaft=[[l+3.83,-27.58],[rgt-6.32,-27.58],[rgt,-21.17],[rgt,13.66],[rgt-7.72,23.36],
        [-5.54,23.36],[l,12.76],[l,-22.89]]
      const colors=[0x42647f,0x5b849f,0x537993,0x3a627f,0x63899e,0x39576c,0x446584,0x6f94ac]
      skin(shaft,shaft,y,h,i=>colors[i],GLASS,4.01,20.26,1.92)
      A.cap(shaft,h,0x708a98)
      const lip=scale(shaft,1.007,0,-1)
      skin(lip,lip,h-1.25,h,0x416071,METAL)
      skin(lip,lip,h-.25,h,0x5eceff,LAMP)
      for(const k of [1,2,4,5,6])box(shaft[k][0],shaft[k][1],.49,.49,y,h+1.3,nickel,METAL)
      detail(()=>{
        vanes(A,shaft,y,h-.57,0x889ba6,.092,2.52)
        const count=Math.round((h-y)/4.01)
        for(let k=1;k<count;k++){
          const y0=y+k*(h-y)/count
          skin(lip,lip,y0,y0+(j>1?.40:.14),j>1?shadow:0x96acb6,METAL)
        }
      })
    }
    for(const [x,z,y] of [[-5.54,23.36,239],[20.44,13.66,235.74],[-16.66,-22.89,234.33]]){
      bar([x,230.5,z],[x,y,z],.16,shadow,METAL,6)
      A.cyl(x,z,.17,y-.39,y,0xff542a,LIGHT,6)
    }
    plant(A,-5,0,230.1,13.64,4.52,3)
    plant(A,7.62,-4.22,230.1,7.28,8.49,2)
    frame(-24.38,29.12,-.52,()=>{
      A.cyl(0,0,11.34,.09,12,0x406d81,WALL,28)
      A.cyl(0,0,12.04,5.84,6.18,nickel,METAL,32)
      sign('时代金融中心',0,12.14,9.62,6.52,7.83)
      box(0,10.41,11.03,3.36,6.27,7.98,shadow)
      detail(()=>{
        for(let j=-5;j<=5;j++)box(11.4*sin(j*.24),11.4*cos(j*.24),.22,.24,.16,11.91,nickel)
        revolving(A,0,11.45,1.74,4.2)
      })
    })
  })
}

// The canal-side pair belongs to a related family of rectilinear glass
// towers. Their fenestration, spandrels, plant screens and entrances differ.
export function icbc(A){
  const {box,frame,prism,detail,walls,sign,panel}=A
  frame(0,0,.23,()=>{
    const bronze=0xa49479,iron=0x5a5244,black=0x2c302f
    const plan=rect(0,0,53.26,49.74)
    prism(scale(plan,.957),.11,10.84,0x4c6063,WALL,5.4,0,2.25)
    prism(plan,10.67,244.73,0x827865,GLASS,4.345,10.67,1.67,0x4c5051)
    const levels=[[10.73,86.05],[87.9,163.79],[165.67,244.72]]
    walls(plan,(w,index)=>{
      const n=index%2===0?4:5,section=w/n
      for(const [y,h] of levels){
        for(let i=0;i<n;i++){
          const x=section*(i+.5)-w/2
          panel(x,.045,section-.61,y,h,(i+index)%2?0x837963:0x99876c,GLASS,section/8,4.345)
          box(x-section/2+.14,.305,.47,.73,y,h,iron,METAL)
          box(x-section/2+.14,.697,.12,.12,y,h,bronze,LAMP)
          detail(()=>{
            for(let j=1;j<9;j++){
              const x0=x+section*(j/9-.5)
              box(x0,.24,j%3===0?.184:.10,j%3===0?.52:.32,y,h,j%3===0?iron:bronze,METAL)
            }
            for(let j=1;j<=17;j++){
              const bottom=y+j*(h-y)/18
              A.panel(x,.076,section-.64,bottom,bottom+.19,iron,METAL)
            }
          })
        }
        box((w-.37)/2,.25,.53,.72,y,h,iron,METAL)
        if(h<240){
          box(0,.12,w,.29,h,h+1.84,black)
          detail(()=>{for(let j=0;j<4;j++)box(0,.25,w,.23,h+.39*j,h+.39*j+.13,iron,METAL)})
        }
      }
      for(let i=0;i<=n;i++)box((i/n-.5)*(w-1.11),-.49,.84,1.52,.1,10.77,iron,METAL)
      if(index!==0&&index!==2)return
      sign('中国工商银行',-3.41,.92,19.63,232.64,236.54,0x24252a)
      const gold=0xd42826
      for(let i=0;i<30;i++){
        const p=t=>[10.47+2.73*cos(t),234.57+2.73*sin(t),.94]
        A.bar(p(TAU*i/30),p(TAU*(i+1)/30),.36,gold,LAMP)
      }
      for(const h of [233.31,235.5])box(10.47,.95,2.85,.42,h,h+.49,gold,LAMP)
      box(10.47,.95,.48,.43,233.32,235.64,gold,LAMP)
    })
    for(const p of [plan,scale(plan,.925)]){
      A.skin(p,p,244.68,249.99,bronze,METAL)
      walls(p,w=>{for(let i=0;i<6;i++)panel(0,.05,w,245.08+i*.75,245.36+i*.75,iron)})
    }
    A.cap(scale(plan,.925),245.04,shadow)
    for(const x of [-16.8,15.3])for(const z of [-10.75,2.39,12.13])plant(A,x,z,245.06,12.62,6.83,3)
    box(0,-3.8,12.2,26.68,244.98,248.59,iron,METAL)
    box(0,25.25,25.84,4.79,5.86,6.34,iron,METAL)
    box(0,27.62,25.92,.17,5.87,6.05,0xffdda3,LIGHT)
    detail(()=>{
      for(const x of [-7.82,-2.62,2.62,7.82])revolving(A,x,24.19,1.86,4.39)
      for(let i=-7;i<=7;i++)box(i*1.76,25.28,.14,4.82,6.22,6.53,bronze)
    })
  })
}

export function life(A){
  const {box,frame,prism,detail,walls,sign,panel}=A
  const carbon=0x273644,silver=0x929ea6
  frame(0,0,.22,()=>{
    const shaft=rect(0,0,49.97,40.87)
    prism(scale(shaft,.943),.08,8.12,0x3e5e66,WALL,4.02,0,1.8)
    prism(shaft,8.08,235.16,0x476075,GLASS,4.41,8.08,1.49,0x4f626b)
    walls(shaft,(w,i)=>{
      const groups=i%2===0?6:5,step=w/groups
      for(const [y,h] of [[8.12,62.1],[64.19,120.42],[122.06,178.56],[180.26,236.4]]){
        for(let j=0;j<groups;j++){
          const x=(j+.5)*step-w/2
          box(x-step/2+.13,.22,j===0?.49:.33,.49,y,h,carbon,METAL)
          box(x-step/2+.34,.46,.125,.111,y,h,silver,METAL)
          detail(()=>{
            for(let k=1;k<6;k++){
              const c=x+(k/6-.5)*step
              box(c,.18,.13,k===3?.47:.28,y,h,k===3?carbon:0x8595a1,METAL)
              box(c-.055,.34,.032,.18,y,h,0xaec4bf,METAL)
            }
          })
        }
        if(h<200)box(0,.09,w,.22,h,h+1.73,carbon)
        else box(0,.027,w,.16,234.14,237.05,silver,METAL)
      }
      if(i===1||i===3){
        for(const f of [-1,1])box(f*(w/2-.53),.17,.36,.39,8.03,237.98,0x889ba3,METAL)
      }
      detail(()=>{
        for(let i=0;i<=groups*2;i++)box((w-1)*(i/(groups*2)-.5),-.66,.21,1.05,.09,8.44,silver,METAL)
        for(const h of [62.18,120.44,178.61])for(let j=0;j<5;j++)panel(0,.228,w,h+j*.35,h+j*.35+.047,silver)
      })
    })
    for(const x of [-13.65,13.65]){
      box(x,-4.1,17.88,19.22,235.11,237.77,0x637580,METAL)
      box(x,-4.1,18.09,19.49,237.76,238,nickel)
    }
    plant(A,.2,11.18,235.14,27.12,5.42,6)
    box(-14.16,20.86,2.24,1.03,.1,8.52,0xe1e4dc,TILE)
    box(-14.16,20.89,2.25,1.07,.1,.92,0x228660,LAMP)
    sign('中国人寿金融中心',0,22.42,13.43,7.12,8.51)
    box(0,20.62,18.14,3.48,6.85,8.54,0x354753,METAL)
    detail(()=>{
      for(const x of [-4.38,0,4.38])revolving(A,x,19.74,1.67,4.56)
      for(let i=0;i<7;i++)box(-14.16,21.405,.52,.11,1.62+i*.77,2.16+i*.77,0x293b39)
      steps(A,21.64,17.84,2)
    })
  })
}

export function chartered(A,r){
  const a=.558,pink=0xcaa896,limestone=0xe2c6b4
  const {box,frame,prism,detail,panel,sign,bar}=A
  frame(0,0,a,()=>{
    const lot=local(r,a)
    prism(lot,.08,13.19,pink,TILE,3.18)
    A.walls(lot,w=>{
      if(w<4)return
      panel(0,.12,w-.57,.8,12.4,0x625e5c,WALL,2.35,4.2)
      const count=Math.floor(w/4)
      for(let j=0;j<=count;j++)box((j/count-.5)*(w-.4),.22,.67,.59,.04,13.46,limestone,TILE)
    })
    const tower=bevel(.18,-4.29,36.71,41.34,1.36)
    prism(tower,13.16,112,0x645f5a,WALL,4.17,13.16,1.81,limestone)
    A.walls(tower,(w,i)=>{
      if(w<4){panel(0,.06,w,13.18,113,limestone,TILE);return}
      const bays=i%4===0?9:10
      for(let j=0;j<=bays;j++){
        const x=w*(j/bays-.5)
        box(x,.21,1.84,.83,13.17,112.7,pink,TILE)
        detail(()=>{
          box(x-.68,.68,.13,.23,13.17,111.84,limestone)
          box(x+.68,.68,.13,.23,13.17,111.84,limestone)
        })
      }
      for(let j=1;j<=23;j++){
        const y=13.17+j*4.17
        panel(0,.094,w,y-.67,y+.58,0xad8c7f,TILE)
        detail(()=>box(0,.128,w,.36,y-.62,y-.41,limestone))
      }
      for(const s of [-1,1])for(let k=0;k<4;k++)
        panel(s*(w/2-4.02),.87,3.15,108.65+k*.81,109.04+k*.81,shadow)
      if(i===6||i===4)sign('Standard Chartered',0,-.68,24.31,114.61,118.06,0x17658a)
    })
    box(.18,-4.29,34.6,39.49,112.03,119.85,0xe2d6c7,TILE)
    box(.18,-4.29,35.39,39.98,119.76,120,pink)
    frame(-18.33,-4.29,-PI/2,()=>{
      box(0,1.09,21.34,1.79,.05,13.63,0x576168,WALL,4.12,2.61)
      const edge=t=>[12.44*sin(t),1.64+4.16*cos(t)]
      for(let i=0;i<18;i++){
        const a=edge(-PI/2+i*PI/18),b=edge(-PI/2+(i+1)*PI/18)
        A.face(0x7c999f,GEM,[[0,6.45,1.57],xyz(a,6.45),xyz(b,6.45)])
        bar(xyz(a,6.42),xyz(b,6.42),.23,limestone)
        detail(()=>bar([0,6.47,1.44],xyz(a,6.48),.09,nickel))
      }
      for(const x of [-6.12,6.12]){
        A.cyl(x,3.47,.76,.19,12.72,pink,TILE,16)
        for(const h of [.18,6.27,12.18])A.cyl(x,3.47,.91,h,h+.43,limestone,0,16)
      }
      box(0,1.68,21.46,4.01,12.35,13.38,limestone,TILE)
      detail(()=>{for(const x of [-2.16,2.16])revolving(A,x,2.08,1.87,4.47)})
    })
  })
}

export function regent(A){
  const {box,frame,prism,detail,panel,sign,walls}=A
  const a=-.316,edge=0xb2bec4,ocean=0x365467
  frame(0,0,a,()=>{
    const shaft=rect(0,0,42.45,41.9)
    prism(scale(shaft,.95),.06,10.51,0x486171,WALL,5.21,0,2.3)
    prism(shaft,10.41,209.52,ocean,GLASS,4.48,10.41,1.52,0x607683)
    walls(shaft,(w,i)=>{
      for(const side of [-1,1]){
        box(side*(w*.5-.13),.15,.39,.48,10.4,210,nickel,METAL)
        box(side*(w*.5-9.11),.17,.32,.54,10.4,209.73,edge,METAL)
        panel(side*(w*.5-4.55),.06,8.62,10.5,209.47,0x4f6979,GLASS,1.44,4.48)
      }
      for(let j=0;j<5;j++)box((j-2)*4.85,.18,.27,.58,10.47,209.66,edge,METAL)
      for(let j=0;j<=22;j++){
        const y=109.04+j*4.48
        box(0,.138,23.96,.39,y,y+.61,nickel,METAL)
        if(j%4===0)panel(0,.35,23.89,y+.12,y+.32,0xffdfac,LAMP)
      }
      detail(()=>{
        for(let k=0;k<44;k++){
          const y=10.58+4.48*k
          box(0,.107,w-.46,.26,y,y+.154,0xb3babc,METAL)
        }
        for(let j=1;j<=25;j++)box((j-13)*1.54,.08,.092,.23,10.42,209.55,0x95a5aa,METAL)
        for(let j=0;j<8;j++)box(0,.296,23.88,.47,138.14+j*.63,138.49+j*.63,0x998c77)
      })
      if(i===0||i===2){
        box(0,.48,24.2,.72,199.19,207.36,0x263847,WALL)
        sign('REGENT',0,.90,22.78,200.42,205.92,0xffce69)
      }
    })
    roofStrip(A,scale(shaft,1.001),209.51,210,edge,METAL)
    for(const x of [-7.44,7.44])box(x,19.31,.67,2.58,.09,10.57,0x705645,METAL)
    box(0,20.85,24.62,4.42,5.53,5.91,0x88623b,METAL)
    box(0,23.08,24.76,.12,5.59,5.79,0xffc482,LIGHT)
    detail(()=>{
      for(const x of [-4.01,0,4.01])revolving(A,x,20.14,1.68,4.42)
      for(let i=0;i<16;i++)box(-11.39+i*1.52,20.74,.14,4.36,5.92,6.09,0x614731)
      steps(A,22.23,20.19,3)
    })
  })
}

export function world(A,r){
  // The old World Finance Tower, *not* the Shanghai World Financial Center.
  // Curved limestone ribbons wrap its green shaft. A mast, not an extra
  // 30 metres of office floors, completes the mapped envelope.
  const {box,frame,prism,skin,bar,detail,sign,panel,cap}=A
  const a=-.558,copper=0xb78871,pearl=0xd8b69a,green=0x326d6e
  frame(0,0,a,()=>{
    const pod=local(r,a)
    prism(pod,.05,22.47,copper,TILE)
    A.walls(pod,w=>{
      if(w<4)return
      panel(0,.06,w-.71,1.46,20.11,0x386469,WALL,1.61,3.76)
      const n=Math.max(1,Math.round(w/5.67))
      for(let i=0;i<=n;i++)box((i/n-.5)*(w-.48),.14,.58,.83,.13,22.84,pearl,TILE)
      detail(()=>{
        for(let j=0;j<5;j++)box(0,.07,w,.45,3.33+j*3.96,4.42+j*3.96,copper,TILE)
        for(let i=1;i<n;i++)bar([(i/n-.5)*w,18.24,.26],[(i/n-.5)*w,22.54,1.56],.24,pearl)
      })
    })
    const lozenge=clean([[-26.2,9.6],[-20.9,19.8],[-14.7,25.4],[-7.9,28.1],[-3.7,36.6],
      [5,30],[8,20],[9,10.3],[7.3,-.6],[2.5,-11],[-2.7,-17.6],[-7.2,-21.7],
      [-14.8,-24.9],[-24.4,-24.4],[-22.5,-16.6],[-26.3,-8.4],[-27,.1]])
    // Subdivide the bent curtain itself, not the plaza perimeter.
    const round=lozenge.flatMap((p,i)=>{
      const q=lozenge[(i+1)%lozenge.length]
      return [mix(p,q,.21),mix(p,q,.79)]
    })
    prism(round,22.47,173.48,green,WALL,3.92,22.47,1.61,0x49676d)
    const ribbon=scale(round,1.011,-10,3.5)
    for(let i=0;i<=38;i++){
      const y=22.57+i*3.92
      skin(ribbon,ribbon,y,y+(i%8===0?1.63:1.19),i%8===0?pearl:copper,TILE)
      detail(()=>{
        const e=scale(round,1.021,-10,3.5)
        skin(e,e,y+1.12,y+1.29,pearl,METAL)
      })
    }
    const crown=scale(round,1.107,-10,3.5)
    skin(round,crown,173.27,184.49,0x507b80,METAL)
    cap(crown,184.49,0x657f81)
    skin(crown,crown,184.42,184.91,nickel,LAMP)
    for(let i=0;i<round.length;i++)bar(xyz(round[i],173.44),xyz(crown[i],184.47),.073,0x6aa6af,METAL)
    box(-26.88,1.29,.74,3.81,109.17,181.72,0x203947,WALL)
    box(-26.94,1.29,.94,.29,109.17,181.72,nickel,LAMP)
    A.cyl(-10.46,3.68,4,184.23,189.62,0x83989b,METAL,16,2.12)
    A.cyl(-10.46,3.68,.62,189.43,202.44,nickel,METAL,8,.32)
    A.cyl(-10.46,3.68,.24,202.4,212,alabaster,METAL,8,.08)
    frame(-26.84,.03,-PI/2,()=>{
      box(0,.75,21.12,5.65,172.89,180.08,0x255569,WALL)
      sign('中国建设银行',0,3.62,18.48,174.15,177.95)
      box(0,.62,22.53,3.08,.04,17.85,0x2b525f,WALL,4.08,3.77)
      box(0,1.79,23.47,4.88,7.04,7.64,pearl,METAL)
      detail(()=>{
        for(const s of [-1,1])for(let k=0;k<6;k++)
          bar([s*(5.82+k*.93),7.48,4.1],[s*(10.23+k*.11),16.63,2.26],.092,nickel)
        for(const x of [-4.8,0,4.8])revolving(A,x,2.22,1.83,4.27)
      })
    })
    plant(A,-9.68,-6.89,184.49,10.1,4.67,2)
  })
}
