// Behind the pedestrian street: 16 individual massing studies on the actual
// OpenStreetMap way outlines. No downloaded images or geometry in the runtime.
// Yaw rotates local south toward east. Search normals use east/north instead.
import {
  BRICK, GEM, GLASS, LAMP, LIGHT, METAL, PUNCHED, SCREEN, SIGN, TILE, TIMBER, WALL,
  TAU, local, loop, mix, radial, rect, xyz,
} from '../city25/fabric.js'

const {PI,cos,sin,sqrt,atan2,min,max,round,hypot}=Math
const ground=.135, bronze=0x816043, gilt=0xc99a50, buff=0xd7c6aa, stone=0xbaa994
const dark=0x34363a, mullion=0x536067, recess=0x332e29, pane=0x536c79, warm=0xffc373
const pair=[-1,1]
const each=(n,f)=>{for(let i=0;i<n;i++)f(i)}
const row=(n,span,f,mid=0)=>each(n,i=>f(mid+((i+.5)/n-.5)*span,i,span/n))
const centered=(A,r,a,f)=>A.frame(0,0,a,()=>f(local(r,a)))
const inset=(q,k,x=0,z=0)=>q.map(p=>mix([x,z],p,k))
const companion=(r,records,id)=>local({...records.get(id),xy:r.xy})
function coping(A,q,y,thick,depth,color,kind=0){
  A.walls(q,w=>A.box(0,0,w+depth*.65,depth,y,y+thick,color,kind))
}
// A semicircular fanlight with a projecting archivolt, keyed voussoirs and
// radial metal glazing bars. Width and rise are independent for segmental bays.
function fan(A,x,z,w,y,rise,rim,frame,fill,material=GEM,n=14){
  const point=(t,f=0,d=0)=>[x+(w*.5+f)*cos(t),y+(rise+f)*sin(t),z+d]
  each(n,i=>{
    const a=PI*i/n,b=PI*(i+1)/n
    A.face(fill,material,[[x,y,z],point(a),point(b)])
    A.face(frame,0,[point(a,0,.11),point(a,rim,.11),point(b,rim,.11),point(b,0,.11)])
    A.face(0x796956,0,[point(a),point(b),point(b,0,.11),point(a,0,.11)])
    A.face(frame,TILE,[point(a,rim,-.07),point(a,rim,.11),point(b,rim,.11),point(b,rim,-.07)])
  })
  A.detail(()=>{
    for(let i=1;i<8;i++){
      const t=PI*i/8
      A.bar([x,y,z+.032],point(t,0,.032),.034,mullion,METAL)
      A.bar(point(t,0,.12),point(t,rim,.12),.015,bronze)
    }
    A.box(x,z+.072,.22,.2,y+rise-.052,y+rise+rim+.087,frame)
  })
}
function entrance(A,x,z,w,base,top,n,metal,glass=pane){
  A.panel(x,z,w,base,top,glass,GEM)
  A.box(x,z+.088,w,.2,top-.15,top,metal,METAL)
  each(n+1,i=>A.box(x+(i/n-.5)*w,z+.081,.114,.205,base,top,metal,METAL))
  A.detail(()=>{
    A.box(x,z+.105,w,.099,base+.12,base+.26,metal,METAL)
    A.box(x,z+.12,w,.091,base+2.47,base+2.57,metal,METAL)
    row(n,w,(xx,i,b)=>{
      const u=xx+(i%2?-1:1)*(b*.5-.23)
      A.box(u,z+.227,.04,.075,base+.79,base+1.53,gilt,METAL)
      for(const y of [.83,1.48])A.box(u,z+.14,.043,.145,base+y,base+y+.041,gilt,METAL)
      A.panel(xx,z+.009,b-.15,base+1.29,base+1.4,0x959995)
    },x)
  })
}
// Stone columns with separate shaft, torus, abacus and recessed neck.
function column(A,x,z,r,y,h,col=stone,flute=false){
  A.box(x,z,2.6*r,2.6*r,y,y+.66*r,col,TILE)
  A.cyl(x,z,1.23*r,y+.66*r,y+.99*r,col,0,12,r)
  A.cyl(x,z,r,y+.99*r,h-1.2*r,col,0,14,r*.84)
  A.cyl(x,z,r*.85,h-1.2*r,h-.47*r,col,0,14,r*1.25)
  A.box(x,z,2.6*r,2.6*r,h-.47*r,h,col,TILE)
  A.detail(()=>{
    for(const [Y,k] of [[y+.97*r,1.08],[h-1.29*r,.998],[h-.59*r,1.25]])
      A.cyl(x,z,r*k,Y,Y+.128*r,buff,0,14)
    if(flute)each(14,i=>{
      const a=(i+.5)*TAU/14
      A.bar([x+r*cos(a),y+1.3*r,z+r*sin(a)],[x+.84*r*cos(a),h-1.55*r,z+.84*r*sin(a)],r*.043,0x96836a)
    })
  })
}
function ribbon(A,x,z,w,y,h,col,k=0){
  A.box(x,z,w,.23,y,h,col,k)
  A.detail(()=>A.box(x,z+.129,w+.04,.085,y-.027,y+.022,dark,METAL))
}
function barrel(A,x,z,w,d,y,rise,n=10,metal=mullion){
  const at=(i,s)=>[x+w*(i/n-.5),y+rise*sin(i*PI/n),z+s*d/2]
  each(n,i=>A.face(i%2?0x6f8b92:0x75949a,WALL,[at(i,-1),at(i,1),at(i+1,1),at(i+1,-1)],
    [i,0,i,d/2.5,i+1,d/2.5,i+1,0]))
  for(const s of pair)each(n,i=>{
    const a=at(i,s),b=at(i+1,s)
    A.face(pane,GEM,[[x,y-.06,z+s*d/2],a,b])
    A.bar(a,b,.095,metal,METAL)
  })
  A.detail(()=>each(n+1,i=>A.bar(at(i,-1),at(i,1),.07,metal,METAL)))
}
function roofPlant(A,x,z,w,d,y,top,n){
  A.box(x,z,w,d,y,top,0x85827b,SCREEN)
  A.detail(()=>{
    row(n,w,(u,i,p)=>{
      const r=min(d*.34,p*.35)
      A.cyl(u,z,r,top,top+.12,mullion,METAL,10)
      A.cyl(u,z,r*.87,top+.12,top+.145,dark,SCREEN,10)
      each(4,j=>A.bar([u,top+.17,z],[u+cos(j*PI*.5)*r,top+.17,z+sin(j*PI*.5)*r],.04,0xb8b7ae))
    },x)
  })
}

// 九江路 555: a crown of bent lances, alternating paired spines & bay
// stacks on the round tower. The gold half-dome sits on a SEPARATE wing.
function centralHotel(A,r,records){
  const green=0x40636c, alabaster=0xcebdaa, trim=0xab9075
  const annex=companion(r,records,'w160895228')
  A.prism(annex,ground,6.2,0x8c7565,TILE)
  A.prism(annex,6.2,20.55,0x525d60,GLASS,4.74,6.2,2.08,0x8d8881)
  for(const y of [6.06,10.7,15.4,20.32])coping(A,annex,y,.39,.69,alabaster)
  A.walls(annex,(w,i)=>{
    if(i>=13&&i<24)return
    row(max(1,round(w/4)),w,(x,j,b)=>{
      A.box(x-b*.5,.11,.47,.47,.17,20.62,alabaster,TILE)
      A.panel(x,.055,b-.65,.8,5.52,green,WALL)
      A.detail(()=>{
        A.box(x,.12,b-.47,.19,4.83,5.04,gilt,METAL)
        for(const y of [6.5,11.08,15.84])A.box(x,.25,b-.4,.14,y,y+.073,trim,METAL)
      })
    })
  })
  const X=-31.1,Z=4
  A.cyl(X,Z,10.24,19.65,31.65,green,WALL,28)
  A.cyl(X,Z,10.58,31.25,31.93,gilt,METAL,28)
  each(16,i=>A.frame(X,Z,i*TAU/16,()=>A.box(0,10.1,.48,.64,20.33,31.49,alabaster)))
  const dome=(i,n)=>radial(X,Z,10.34*cos(i*PI/2/n),32)
  each(7,i=>A.skin(dome(i,8),dome(i+1,8),31.93+9.5*sin(i*PI/16),
    31.93+9.5*sin((i+1)*PI/16),j=>j%4===0?0xc99849:0xd9ad61,METAL))
  A.cyl(X,Z,2.03,41.2,41.49,gilt,METAL,20,.76)
  A.detail(()=>each(16,j=>each(7,i=>{
    A.bar(xyz(dome(i,8)[2*j],31.96+9.5*sin(i*PI/16)),
      xyz(dome(i+1,8)[2*j],31.96+9.5*sin((i+1)*PI/16)),.062,bronze,METAL)
  })))
  // Round plan below the guest floors is retained even where the wing joins.
  A.prism(local(r),ground,6.2,0x765849,TILE)
  A.cyl(0,0,19.46,6.17,24.8,0xad9885,PUNCHED,40)
  A.cyl(0,0,19.94,24.45,25.34,alabaster,0,40)
  A.prism(radial(0,0,17.8,48),25.34,83.6,green,GLASS,3.64,25.34,2.15)
  A.prism(radial(0,0,16.9,48),83.6,100.72,0x46585e,WALL,3.4,83.6,1.65)
  for(const y of [83.3,90.6,100.44])A.cyl(0,0,17.86,y,y+.43,alabaster,METAL,40)
  A.cyl(0,0,12.58,100.51,103.16,0x717070,SCREEN,32)
  roofPlant(A,0,0,13,7,103.16,104.7,2)
  each(8,i=>A.frame(0,0,2.595+i*TAU/8,()=>{
    for(const s of pair){
      A.box(s*5.35,16.93,1.33,2.59,24.97,84.44,alabaster,TILE)
      A.box(s*5.35,18.29,.47,.2,25.6,83.7,trim,METAL)
      A.box(s*4.36,16.78,.37,2.25,25.14,86.53,buff)
      A.box(s*6.04,18.33,1.06,1.49,5.38,24.39,alabaster)
      A.detail(()=>{
        each(16,k=>{
          const y=25.76+k*3.64
          A.box(s*5.35,18.19,1.04,.42,y,y+2.35,dark,METAL)
          A.panel(s*5.35,18.43,.81,y+.1,y+2.3,green,GEM)
          A.box(s*5.35,18.59,1.26,.94,y-.23,y+.07,trim)
        })
      })
    }
    for(const x of [-1.4,1.4])A.box(x,17.76,.38,.64,25.33,83.66,alabaster)
    A.detail(()=>{
      for(const y of [6.22,12.35,18.53,24.57])A.box(0,19.36,11.91,.39,y,y+.19,gilt,METAL)
      row(3,10.9,x=>{
        const z=sqrt(19.46**2-x*x)
        A.box(x,z,2.72,.32,6.47,24.17,0x62584c,METAL)
        A.panel(x,z+.18,2.48,6.67,24,green,GLASS,1.24,3.46)
      })
    })
    if(i===0){
      A.box(0,19,12,1.27,ground,5.78,bronze,TILE)
      entrance(A,0,19.7,9.7,.24,4.49,6,gilt)
      A.sign('王宝和大酒店',0,19.8,8.7,4.64,5.62,0xffdb90)
      A.box(0,21.27,14.4,4.81,4.08,4.35,green,WALL)
      row(9,14.35,x=>A.box(x,21.27,.103,4.85,4.03,4.44,gilt,METAL))
      for(const x of [-6.5,6.5])column(A,x,22.89,.32,.18,4.08,trim)
    }
  }))
  each(24,i=>A.frame(0,0,i*TAU/24,()=>{
    const top=106.28+2.12*cos(i*TAU/6),z=16.91
    A.box(0,z,.85,.81,83.53,top-3.7,alabaster,TILE)
    A.box(0,z+.43,.26,.07,84.1,top-3.72,0xf7b976,LAMP)
    A.skin(rect(0,z,.85,.81),rect(0,18.51,.87,.75),top-3.7,top-.43,buff)
    A.box(0,18.5,.93,.94,top-.44,top,gilt,METAL)
    A.detail(()=>{
      A.bar([0,top-3.69,z+.48],[0,top-.36,18.99],.072,warm,LAMP)
      for(const h of [84,90,99])A.box(0,z+.19,.98,.81,h,h+.14,trim,METAL)
    })
  }))
}

// 九江路 505: the adjacent angular block is not the gold-domed hotel.
// Double-height ballroom above a shadowed colonnade, then staggered pairs
// of satin-metal fins, not a random office-window texture.
function grandHotel(A,r){
  centered(A,r,-2.707,q=>{
    const bronzeBlack=0x423631,rib=0xb2a6a1
    A.prism(inset(q,.923),ground,7.45,0x47555b,WALL,3.67,.18,2.2)
    A.prism(q,7.45,15.23,0x796859,WALL,7.78,7.45,2.14)
    A.prism(q,15.23,58.72,0x47485a,GLASS,3.94,15.23,1.52,0x76716f)
    for(const [y,h,d] of [[7.18,.57,.74],[14.61,.78,1.2],[58.46,.92,.76]])
      coping(A,q,y,h,d,bronzeBlack,METAL)
    A.walls(q,(w,i)=>{
      const n=w>56?13:8
      row(n,w,(x,j,b)=>{
        const u=x-b/2
        A.box(u,-.64,1.19,1.97,.15,7.36,0xc9b9a3,TILE)
        A.box(u,-.38,1.31,1.88,.15,.73,bronzeBlack,METAL)
        A.box(u,.088,.204,.51,7.27,58.72,bronzeBlack,METAL)
        A.box(x,.052,.134,.21,7.76,14.81,gilt,METAL)
        each(6,k=>{
          const y=15.36+7.87*k,t=min(58.43,y+7.6)
          const side=((j*3+i+k*5)%7<3?-1:1)
          const color=[rib,0xcabfb4,0x998e90,0xa59b95][(j*7+i+k*3)%4]
          const width=b*((j+2*k)%4===0?.41:.29)
          A.box(x+side*(b*.45-width/2),.146,width,.356,y,t,color,TILE)
          A.detail(()=>{
            A.box(x+side*b*.457,.319,.088,.087,y,t,0x66585a,METAL)
            A.box(x-side*b*.27,.152,.1,.25,y,t,bronzeBlack,METAL)
            A.box(x,.142,b-.14,.44,y-.16,y+.089,bronzeBlack,METAL)
            A.panel(x-side*b*.31,.074,b*.29,y+.27,min(t,y+3.52),0x64606a,WALL)
          })
        })
      })
      if(i===2||i===3){
        A.box(0,-1.28,14.18,1.97,.15,6.78,bronzeBlack,METAL)
        entrance(A,0,-.19,11.03,.18,5.83,6,gilt)
        A.box(0,1.23,16.55,5.28,5.71,6.01,bronzeBlack,METAL)
        A.box(0,3.84,16.51,.164,5.8,5.93,warm,LIGHT)
        A.sign('上海大酒店',0,.46,9.94,7.99,9.07,0xffdb85)
        for(const x of [-7.5,7.5])A.bar([x,8.93,-.1],[x,6.02,3.71],.068,bronze,METAL)
      }
      if(i===1||i===2){
        A.box(-w*.24,.26,17.32,.4,55.9,58.16,bronzeBlack,METAL)
        A.sign(i===2?'GRAND CENTRAL HOTEL':'上海大酒店',-w*.24,.485,16.4,56.15,57.91,0xffc955)
      }
    })
    A.box(0,0,46,24,58.68,60.68,0x6f6962,SCREEN)
    barrel(A,0,0,31,17,60.7,2.2,12,bronzeBlack)
    for(const x of pair)roofPlant(A,x*24.1,0,8.3,24,58.72,61.31,2)
  })
}

// 汉口路: the green mansard & four pinacles read from the west; the little
// arched theatre door and paired poster lightboxes face the long south side.
function asiaHouse(A,r){
  const jade=0x357169,sand=0xd7c5a7,marble=0xc1ae94,wood=0x835746
  centered(A,r,.254,q=>{
    A.prism(q,ground,10.71,marble,TILE)
    A.prism(q,10.71,72.71,sand,TILE)
    for(const y of [8.91,10.31,25.27,43.57,61.87,72.34])
      coping(A,q,y,.37,y>70?1.11:.53,0xe3d0ab)
    A.walls(q,(w,i)=>{
      const n=w<30?5:8
      row(n,w-6.8,(x,j,b)=>{
        for(const [base,stories] of [[11.1,4],[25.72,5],[44.02,5],[62.32,3]]){
          const top=base+3.65*stories-.92
          A.panel(x,.053,b*.69,base,top,0x3a6a67,GLASS,b*.345,(top-base)/stories)
          A.box(x-b*.37,.079,.16,.34,base-.12,top+.12,0xb6a380)
          A.detail(()=>{
            each(stories,k=>{
              const y=base+k*(top-base)/stories
              A.box(x,.096,b*.7,.37,y-.04,y+.102,buff)
              A.box(x,.124,b*.68,.14,y+.65,y+.73,0x7a8a81,METAL)
            })
            A.box(x,.09,.085,.127,base,top,0x7b8e88,METAL)
          })
        }
      })
      if(i===2||i===0){
        ;[...'亚洲大厦'].forEach((ch,j)=>A.sign(ch,w/2-1.85,.14,1.56,68-j*3.03,70.16-j*3.03,0x27474d))
      }
      if(i!==1){
        row(n,w-3.6,(x,j,b)=>{
          A.panel(x,.044,b*.73,1.16,5.86,0x435c5a,WALL)
          A.box(x,.12,b*.8,.38,1,1.23,buff)
        })
        return
      }
      // Animated-signage look, with abstract (not copied) theatre posters.
      for(const x of [-12.2,-.65,11.31]){
        const z=.19
        A.panel(x,z,5.91,.23,5.91,wood,TIMBER)
        fan(A,x,z,5.81,5.91,2.83,.38,0xaca18b,0x765745,TIMBER)
        for(const dx of pair)A.box(x+dx*2.98,.16,.27,.33,.16,5.97,bronze,METAL)
        entrance(A,x,z+.111,4.38,.21,3.77,4,wood)
        A.box(x,.34,3.41,.15,3.31,4.5,0x463632)
        A.sign(x===-.65?'星空间':'剧场',x,.45,2.53,3.41,4.39,x===-.65?0x99e4e0:0xf8b270)
        A.detail(()=>{
          row(6,5.22,u=>A.box(u,.268,.068,.092,4.54,5.85,wood),x)
          A.box(x,.287,5.86,.16,5.68,5.95,wood)
        })
      }
      for(const x of [-7.6,-5.38,4.34,6.54]){
        A.box(x,.15,2.18,.36,3.42,6.66,0x382f2c,METAL)
        A.panel(x,.346,2.04,3.54,6.52,x>0?0x7a3340:0x293752,LAMP)
        A.detail(()=>{
          A.bar([x-.91,4.1,.411],[x+.89,6.08,.411],.085,x>0?0xf4a874:0x91a9ad,LIGHT)
          A.bar([x-.22,3.67,.42],[x+.98,5.05,.42],.048,buff,LAMP)
          A.sign(x>0?'MUSICAL':'THEATRE',x,.451,1.84,5.71,6.01)
        })
      }
    })
    const a=rect(0,0,33.61,21.78),b=rect(0,0,27.98,15.77)
    A.box(0,0,33.97,22.52,72.66,73.38,marble)
    A.skin(a,b,73.38,79.73,jade,SCREEN)
    A.cap(b,79.73,0x6d8278)
    for(const s of pair)for(const t of pair){
      const x=s*16.12,z=t*10.4
      A.box(x,z,1.93,2.22,72.6,75.96,sand)
      A.cyl(x,z,1.32,75.96,80.53,buff,0,4,.138)
      A.cyl(x,z,.088,80.5,82.07,gilt,METAL,5)
    }
    A.detail(()=>loop(a,(v,u,i)=>{
      const m=i%2?12:18
      each(m,k=>A.bar(xyz(mix(v,u,k/m),73.5),xyz(mix(b[i],b[(i+1)%4],k/m),79.84),.055,0x678c7c,METAL))
    }))
    roofPlant(A,0,0,12,5,79.73,81.05,2)
  })
}

// 黄浦体育馆. The Shanghai sports yearbook describes the rebuilt four-
// storey main building's bullet columns and suspended angled ventilation
// screen. Model them in section instead of painting a regular high-rise grid.
function huangpuGym(A,r){
  const col=0xe2e1d8,teal=0x44727c,shade=0x697f86
  centered(A,r,1.703,q=>{
    A.prism(q,ground,5.62,0x848b85,TILE)
    A.prism(q,5.62,21.45,0x496574,WALL,5.19,5.62,2.06,0xa9aca6)
    coping(A,q,5.23,.58,.94,col);coping(A,q,21.04,.8,1.38,col)
    A.walls(q,(w,i)=>{
      if(w<7)return
      const n=max(1,round(w/6.27))
      if(i===4||i===1||i===6){
        row(n,w,(x,j,b)=>{
          A.cyl(x,.46,.38,ground,1.42,shade,METAL,10,.57)
          A.cyl(x,.46,.57,1.42,18.96,col,0,12,.67)
          A.cyl(x,.46,.67,18.96,21.31,col,0,12,.21)
          const u=x+b*.5
          if(j<n-1){
            A.panel(u,.078,b-.9,.86,5.28,teal,WALL,1.56,4.28)
            A.detail(()=>{
              for(let k=0;k<21;k++){
                const y=6.11+k*.681
                const a=x+.497,t=x+b-.49
                A.face(k%3?0xadb9b5:0x95adaf,METAL,[[a,y,.84],[t,y,.84],[t,y+.352,.294],[a,y+.352,.294]])
                A.panel(u,.847,b-.984,y-.067,y,0xe6e9df)
              }
              A.box(u,.41,.143,.61,5.88,20.81,shade,METAL)
            })
          }
        })
        for(const y of [6.05,10.74,15.44,20.19])ribbon(A,0,.76,w,y,y+.17,col,METAL)
      }else A.panel(0,.06,w-.7,1.23,4.55,0x355666,WALL)
      if(i===4){
        A.box(0,.49,18.73,1.69,.15,5.27,teal,METAL)
        entrance(A,0,1.35,15.78,.18,4.63,10,dark)
        A.box(0,2.47,21.54,4.58,4.43,4.94,shade,METAL)
        A.box(0,1.3,23.21,.376,5.03,7.25,0x20556b)
        A.sign('上海市黄浦体育馆',0,1.55,18.05,5.4,7.05)
        A.detail(()=>{
          row(7,19.3,x=>A.box(x,2.62,.093,4.12,4.32,4.45,col,LIGHT))
          A.box(0,4.78,21.59,.126,4.5,4.65,col,LIGHT)
        })
      }
    })
    barrel(A,0,0,56.5,44.02,21.49,4.45,20,shade)
    for(const x of [-16,-7,7,16]){
      A.box(x,-24,7.88,3.24,21.45,23.07,mullion,SCREEN)
      A.detail(()=>row(4,7.63,u=>A.box(u,-24,1.62,2.9,23.07,23.23,teal,GEM),x))
    }
    A.detail(()=>row(9,44,z=>{
      each(12,k=>{
        const v=t=>[56.5*(t/12-.5),21.65+4.45*sin(PI*t/12),z]
        A.bar(v(k),v(k+1),.106,col,METAL)
      })
    }))
  })
}

// 新光: library plate 30 distinguishes the blind clipped corner from the
// narrow central arch on Ningbo Rd. Red-yellow diamonds are masonry inlays.
function strand(A,r){
  const ochre=0xd89257,cream=0xe8d5b8,taupe=0xb9a994
  centered(A,r,.285,q=>{
    A.prism(q,ground,5.05,0x93836c,TILE)
    A.prism(q,5.05,15.6,ochre,BRICK,4,5.05,1.57,0x998877)
    coping(A,q,4.78,.49,.88,cream)
    coping(A,q,5.39,.18,.47,taupe)
    coping(A,q,15.49,.46,.95,cream)
    A.walls(q,(w,i)=>{
      if(i<2)return
      const side=i===2||i===5,n=side?5:(i===3?1:3)
      row(n,w,(x,j,b)=>{
        A.box(x-b/2,.07,.59,.46,5.23,15.44,taupe,TILE)
        A.detail(()=>{
          // Each tile is flush with its bay, including the narrow corner.
          const count=max(2,round(b/1.09))
          each(9,t=>row(count,b-.45,(u,_,pitch)=>{
            const v=6.1+t*1.05
            A.face((t+j)%3?0xf1ba73:0xeeb377,BRICK,[
              [u-pitch*.42,v,.054],[u,v+.442,.054],[u+pitch*.42,v,.054],[u,v-.442,.054]])
          },x))
        })
        if(i===3)return
        if(!side&&j===1){
          A.box(x,.112,b*.72,.38,5.23,15.41,0xc6bdb1,TILE)
          A.panel(x,.32,b*.51,6.17,8.91,0x453d3c,WALL)
          A.panel(x,.32,b*.51,11.15,12.91,0x453d3c,WALL)
          fan(A,x,.32,b*.51,12.91,1.49,.36,cream,dark)
        }else if(side&&j<3){
          row(2,b*.65,(u,k,c)=>{
            A.box(u,.08,c*.82,.23,6.78,13.32,0x824329,BRICK)
            A.panel(u,.221,c*.64,6.98,13.15,0x477074,WALL,c*.32,2.1)
            A.box(u,.21,c*.87,.54,6.58,6.86,cream)
            fan(A,u,.209,c*.64,13.15,.91,.234,cream,pane)
          },x)
        }else for(const y of [6.74,11.12])row(3,b*.72,(u,k,c)=>{
          A.box(u,.11,c*.79,.22,y,y+2.69,0x83452d,BRICK)
          A.panel(u,.248,c*.63,y+.12,y+2.53,0x477074,WALL,c*.31,2.45)
          A.box(u,.21,c*.9,.42,y-.12,y+.09,cream)
        },x)
        A.detail(()=>{
          const u=x-b/2
          each(9,k=>A.box(u,.39,.49,.22,5.59+1.07*k,5.72+1.07*k,cream))
          A.box(u,.31,.82,.35,14.95,15.38,cream)
        })
      })
      const m=max(1,round(w/4.55))
      row(m,w,(x,j,b)=>{
        A.panel(x,.057,b-.39,.34,3.69,0x3c4141,WALL,1.21,3.35)
        A.box(x-b/2,.14,.46,.53,.16,3.78,cream,TILE)
        A.detail(()=>A.box(x,.18,b,.67,3.47,3.72,taupe))
      })
      ribbon(A,0,.27,w,3.74,4.83,0xe1b474)
      if(i===3){
        entrance(A,0,.26,w-.47,.16,3.44,2,bronze)
        A.box(0,.432,5.61,.58,3.62,4.96,cream)
        A.sign('新光影艺苑',0,.756,5.18,3.79,4.84,0xb33727)
      }
      if(i===4||i===2){
        const x=i===4?w/2-2:-w/2+1
        A.box(x,.91,.91,1.4,3.71,5.53,0xa52921)
        A.sign('新光',x,1.65,.79,4.44,4.93)
      }
    })
    const lan=rect(-.31,8.91,18.33,22.91)
    A.prism(lan,15.59,18.67,0xe8af6d,TILE)
    coping(A,lan,18.62,.35,.72,cream)
    A.walls(lan,w=>row(3,w-2,(x,j,b)=>A.panel(x,.055,b-.52,16.45,17.95,0x426166,WALL)))
    barrel(A,0,-9.86,14.72,12.02,15.61,1.64,9,bronze)
  })
}

// 东北斜角的申报馆. Real trabeation, recessed multi-light steel windows,
// acanthus-like returns and a modillion cornice over the five-floor frame.
function shenbao(A,r){
  const q=local(r),light=0xcfbea4,base=0x968679,grey=0x867b6d
  A.prism(q,ground,5.23,base,TILE)
  A.prism(q,5.23,21.87,light,TILE,3.9,5.23,2.19,0x867e72)
  for(const [y,h,d,c] of [[.18,.42,.45,grey],[4.77,.52,.96,base],[5.31,.19,1.22,buff],
    [9.74,.32,.7,stone],[10.03,.32,1.17,buff],[19.53,.27,.83,base],[20.44,.21,1.66,stone],
    [20.63,.34,2.32,light],[21.77,.24,.56,buff]])coping(A,q,y,h,d,c,TILE)
  A.walls(q,(w,i)=>{
    const n=[6,1,5,6,6][i],isCut=i===1
    row(n,w,(x,j,b)=>{
      const u=x-b/2
      A.box(u,.18,.91,.63,.17,4.94,base,TILE)
      A.box(u,.21,1.22,.79,.21,.99,grey,TILE)
      A.box(u,.203,1.23,.81,4.33,4.74,light)
      if(isCut||j===2&&(i===0||i===2)){
        entrance(A,x,.143,b-.99,.2,4.23,2,0x4b4038)
        A.box(x,.2,b-.92,.35,3.45,4.42,recess)
        A.sign(isCut?'申报馆':'THE PRESS',x,.398,b-1.28,3.61,4.29)
      }else{
        A.panel(x,.07,b-1.31,.86,4.33,0x404b4e,WALL,(b-1.31)/3,3.45)
        A.box(x,.143,b-1.02,.39,.69,.94,grey)
      }
      for(const [y,h] of [[6.17,9.16],[10.82,13.37],[13.96,16.42],[16.98,19.27]]){
        const W=isCut?2.41:b-1.65
        A.box(x,.077,W+.39,.245,y-.18,h+.14,base,TILE)
        A.panel(x,.22,W,y,h,0x547078,WALL,W/4,h-y)
        A.box(x,.29,W+.43,.53,y-.23,y-.028,light)
        A.detail(()=>{
          for(const s of pair)A.box(x+s*(W+.17)/2,.24,.098,.154,y-.07,h+.14,buff)
          for(const t of [-.25,0,.25])A.box(x+t*W,.258,.063,.093,y,h,mullion,METAL)
          A.box(x,.261,W,.099,h-.62,h-.55,mullion,METAL)
          A.box(x,.217,W+.6,.43,h+.086,h+.196,stone)
        })
      }
      A.box(u,.301,.76,.63,10.31,19.48,0xc4af96,TILE)
      A.box(u,.37,.99,.77,10.34,10.77,base)
      A.box(u,.38,1.16,.87,18.97,19.54,buff,TILE)
      A.detail(()=>{
        for(const s of pair){
          A.box(u+s*.246,.61,.073,.123,10.72,19.03,buff)
          A.bar([u,.191+18.7,.805],[u+s*.38,19.37,.848],.069,base)
          A.box(u+s*.3,.489,.19,.472,4.08,4.39,light)
        }
        row(5,b,(v,k)=>{
          A.box(v,.535,.25,.99,19.83,20.46,light,TILE)
          A.box(v,.726,.32,.71,20.31,20.47,buff)
          A.bar([v,19.71,.29],[v,20.16,.973],.109,0xbaa68e)
        },x)
      })
    })
  })
  A.frame(0,0,.33,()=>{
    barrel(A,-.85,.28,11.43,14.54,21.877,1.94,11)
    roofPlant(A,10.11,6.43,5.78,6.32,21.87,23.47,2)
    A.box(-10.7,-9.29,8.37,7.75,21.87,24.18,base,TILE)
  })
}
// The Raffles tower has two almost straight punched faces alternating with
// two convex glass shoulders. The next OSM way is the shopping centre; it
// remains attached at the south and is NOT counted or duplicated here.
function raffles(A,r){
  const pearl=0xc9c9bd, teal=0x6399a2,shadow=0x325761
  centered(A,r,-1.148,q=>{
    const top=201.7, pitch=(top-9.7)/44
    A.prism(q,ground,9.7,0x496d74,WALL,4.8,ground,1.92)
    A.prism(q,9.7,top,teal,GLASS,pitch,9.7,1.57,0x899698)
    A.walls(q,(w,i)=>{
      const straight=i===7||i===16
      if(straight){
        // The lift-core side is read as a five-by-nine grid even from the
        // square. The reveal within each cell carries secondary mullions.
        A.panel(0,.092,w,9.5,top,0x416677,GLASS,w/25,pitch)
        row(6,w*1.2,u=>{
          A.box(u,.19,1.22,.73,ground,top+4.4,pearl,TILE)
          A.detail(()=>A.box(u-.38,.56,.087,.07,ground,top+4.3,mullion,METAL))
        })
        each(10,j=>{
          const y=9.7+j*5*pitch
          if(y>top+.01)return
          A.box(0,.24,w,.56,y-.62,y+.54,pearl,TILE)
        })
        for(const s of pair){
          const u=s*(w*.5-1.26)
          A.box(u,.33,1.81,1.02,top-31,211.7,pearl,TILE)
          A.box(u,.33,.95,.63,211.7,215.4,pearl,METAL)
        }
        entrance(A,0,.18,11.23,ground,6.41,6,mullion)
        A.box(0,1.44,14,3.95,5.24,5.61,pearl,METAL)
        A.sign('来福士广场',0,.19,9.07,6.46,8.12)
        A.detail(()=>row(9,12.56,x=>A.bar([x,5.6,3.39],[x,7.53,.12],.053,mullion,METAL)))
      } else {
        // Short facets carry continuous silver ribbons across the rounded
        // corner, with tighter pairs at the mechanical floors.
        each(11,t=>{
          const y=9.7+pitch*4*t
          A.box(0,.11,w+.129,.36,y,y+.7,pearl,METAL)
          A.detail(()=>each(3,j=>A.box(0,.056,w+.06,.185,y+(j+1)*pitch,
            y+(j+1)*pitch+.33,0xcad9d5,METAL)))
        })
        A.box(-w/2,.04,.16,.28,ground,top,0xc6cfcb,METAL)
        A.detail(()=>row(max(1,round(w/1.8)),w,x=>{
          A.box(x,.082,.082,.155,ground,top,0x9eb3b0,METAL)
        }))
      }
      if(i===6||i===8||i===16){
        const x=i===16?-w*.5+.7:0
        const high=i===6?222:218
        A.box(x,.08,1.83,1.73,ground,high,0xb5b9b5,TILE)
        A.box(x,.94,.95,.33,top-7,high-.52,shadow,SCREEN)
        A.box(x,1.16,.132,.099,top-7,high-.52,warm,LIGHT)
      }
    })
    const crown=inset(q,.973)
    A.prism(crown,top,211.21,0x465b64,SCREEN)
    coping(A,q,top,.54,.87,pearl)
    coping(A,crown,210.4,.88,.64,mullion,METAL)
    A.walls(crown,(w,i)=>{
      if(i===16||i===7||i===6)return
      row(max(1,round(w/2.31)),w,(x,j,b)=>{
        A.box(x-b/2,.07,.19,.27,top,211.25,pearl,METAL)
        A.detail(()=>A.bar([x-b/2,top,.13],[x+b/2,210.41,.13],.049,0x9ba9ab,METAL))
      })
    })
    for(const s of pair)roofPlant(A,s*11,-s*3,15,9.21,211.21,213.7,4)
    A.detail(()=>row(5,15.4,x=>A.box(x,4.6,.18,12.9,211.27,211.41,dark,METAL)))
  })
}
// The paired narrow piers either side of the stair windows are brick rather
// than a generic Deco crown. The west corner is chamfered down to street level.
function chinaTheatre(A,r){
  const brick=0x774538,lime=0xc9bdab, red=0xa64738
  centered(A,r,.392,q=>{
    A.prism(q,ground,4.72,0xa99c8c,TILE)
    A.prism(q,4.72,16.24,brick,BRICK,4,4.72,1.73,0x807975)
    for(const [y,h,d] of [[.16,.27,.34],[4.57,.4,1.14],[11.63,.27,.75],[12.04,.13,.54],[15.85,.58,.69]])
      coping(A,q,y,h,d,lime)
    const attic=inset(q,.95)
    A.prism(attic,16.24,18.4,0xc5b29a,TILE)
    coping(A,attic,18.38,.18,.62,lime)
    A.box(.13,-10.77,18.8,14.1,18.4,22.63,0x8b7460,BRICK)
    roofPlant(A,.13,-11.19,13,6,22.63,23.87,4)
    // A recessed slim casement and its shallow curved hood.
    function sash(x,z,w,y,h,hood=false){
      A.box(x,z,w+.24,.165,y-.092,h+.066,hood?lime:0x855843,hood?TILE:BRICK)
      A.panel(x,z+.092,w,y,h,0x392f2b,GEM)
      A.box(x,z+.121,w+.27,.33,y-.14,y,lime)
      if(hood)fan(A,x,z+.146,w,h,.3,.143,lime,recess,0,9)
      A.detail(()=>{
        A.box(x,z+.113,.064,.098,y,h,mullion,METAL)
        for(const k of [.29,.68])A.box(x,z+.128,w,.093,y+k*(h-y),y+k*(h-y)+.057,mullion,METAL)
      })
    }
    A.walls(q,(w,i)=>{
      if(i!==2){
        const n=i===4?4:max(1,round(w/4.67))
        row(n,w,(x,j,b)=>{
          if(i!==4||j===n-1)entrance(A,x,.046,b*.61,.22,3.56,2,bronze,recess)
          if(i!==4||!j||j===n-1)sash(x,.082,1.19,6.05,8.2)
          sash(x,.082,1.27,12.71,14.27)
        })
        return
      }
      const m=-.61
      for(const s of pair){
        const x=m+5.38*s
        A.box(x,.07,2.14,.95,4.84,18.98,brick,BRICK)
        for(const y of [5.49,10.18,15.53])sash(x,.54,.85,y,y+1.67,true)
        for(const y of [17.75,18.52,18.95])A.box(x,.099,2.42,1.29,y,y+.25,lime)
        const lo=rect(x,-.43,2.41,2.55),hi=rect(x,-.43,.189,.188)
        A.skin(lo,hi,19.14,23.37,0x85766a,METAL)
        A.cyl(x,-.43,.127,23.37,23.81,bronze,METAL,6)
        A.detail(()=>lo.forEach((p,j)=>A.bar(xyz(p,19.17),xyz(hi[j],23.37),.064,lime)))
        row(2,5.1,u=>sash(u,.095,1.38,12.76,14.29),m+s*9.52)
        sash(m+s*8.06,.087,.86,6.55,8.52)
        sash(m+s*4.51,.098,.82,1.48,3.42)
        A.box(m+s*8.48,.084,3.44,.33,.4,3.86,recess,METAL)
        A.panel(m+s*8.48,.26,3.19,.57,3.65,s>0?red:0x49495f,TIMBER)
        A.sign(s>0?'戏剧':'舞台',m+s*8.48,.279,2.78,1.64,2.48)
      }
      A.box(m,.06,8.56,.42,4.5,18.66,brick,BRICK)
      row(3,6.86,(x,j)=>{
        sash(x,.33,1.21,6.12,9.85)
        sash(x,.33,1.05,10.66,12.24)
        A.box(x,.429,1.21,.16,12.36,12.64,lime)
        A.detail(()=>each(4,t=>A.box(x+(t-1.5)*.261,.415,.12,.19,12.87,13.64,0x996152,BRICK)))
      },m)
      for(const y of [13.99,14.39,15.14,15.57,17.94])A.box(m,.292,8.74,.39,y,y+.212,lime)
      A.panel(m,.301,8.71,15.78,17.91,lime,TILE)
      A.sign('1930',m,.341,2.18,16.38,17.39,0x765a44)
      for(const s of pair){
        A.bar([m+s*1.35,17.41,.37],[m+s*3.64,16.15,.37],.078,stone)
        A.bar([m+s*2.28,16.54,.37],[m+s*3.6,16.55,.37],.078,stone)
      }
      each(3,i=>A.box(m,.19,6.22-i*.12,1.72-i*.45,.135+i*.137,.277+i*.137,lime,TILE))
      entrance(A,m,.128,5.4,.55,3.78,4,dark)
      A.box(m,.27,11.88,.69,3.79,4.66,0x746458,TILE)
      A.sign('GREAT THEATRE OF CHINA',m,.635,8.13,3.91,4.57)
      A.box(m,.49,8.42,.48,4.68,5.94,0x817466,TILE)
      A.sign('中国大戏院',m,.765,6.73,4.83,5.83,0xffdc84)
      A.detail(()=>row(9,7.53,x=>A.box(x,.783,.092,.126,4.66,4.714,warm,LAMP),m))
    })
  })
}
// Art-gallery era of the People's Park greenhouse. The entrance is on
// the short square projection, not across the rounded glass gallery.
function greenhouse(A,r){
  centered(A,r,.632,q=>{
    const tint=0x597b78,iron=0x252f31, bright=0xc1c6c0
    const curve=q.slice(1,7).concat([[.01,-14.05]])
    A.prism(q,ground,.57,0x70695f,TILE)
    A.prism(q,.57,13.81,tint,WALL,4.42,.57,1.9,0x789594)
    A.prism(curve,13.81,15.1,0x667a7b,GEM,1.42,13.81,2,0x879e9f)
    coping(A,q,13.79,.152,.17,iron,METAL)
    coping(A,curve,15.02,.17,.26,iron,METAL)
    A.walls(q,(w,i)=>{
      const front=i===7, arc=i>0&&i<6
      const n=max(2,round(w/(front?2.59:2.18)))
      for(let j=0;j<=n;j++){
        const x=(j/n-.5)*w
        A.box(x,.061,.084,.207,.57,arc?15.12:13.81,iron,METAL)
        if(arc&&j===0){
          A.box(x,.077,.63,.35,.57,15.12,bright,METAL)
          A.detail(()=>each(7,k=>A.box(x,.25,.63,.049,1.83+k*2.01,1.86+k*2.01,mullion,METAL)))
        }
      }
      const stride=(13.8-.57)/6
      each(6,k=>A.box(0,.09,w,.129,.57+k*stride,.647+k*stride,iron,METAL))
      A.detail(()=>row(n,w,(x,j,b)=>{
        // Vary reflected sky, shade and warm exhibition lights in tall shards.
        if(j%3!==1){
          const y=arc?13.59:13.65
          A.face((j+i)%2?0x91a6a4:0x708880,GEM,[[x-b*.48,y,.034],[x+b*.47,y,.034],
            [x-b*.48,5.01+(j%2)*4.42,.034]])
        }
        if((i+j)%4===1&&!front)A.panel(x,.048,b*.36,.75,3.1,0xd0ad6f,LIGHT)
        if(front||i===8||i===0)each(2,k=>{
          const y=4.98+4.41*k
          const d=(j+k)%2?1:-1
          A.bar([x-b*.5*d,y,.09],[x+b*.5*d,y+4.41,.09],.044,iron,METAL)
        })
      }))
      if(!front)return
      // Eight translucent-looking panes and the two diagonal suspension
      // stays above the main doors are read as a single hovering visor.
      A.box(0,.19,13.54,.21,.51,4.92,0x2f3937,GEM)
      entrance(A,0,.34,7.5,.21,4.41,6,iron)
      A.box(0,1.62,13.37,3.32,4.31,4.43,0x86a09f,GEM)
      row(9,14.9,x=>A.box(x,1.63,.079,3.45,4.25,4.48,iron,METAL))
      for(const s of pair){
        A.bar([s*6.54,4.27,3.32],[s*6.54,7.84,.037],.071,iron,METAL)
        A.box(s*5.07,.398,2.21,.16,.37,3.37,s<0?0xa43a29:0x2a3537)
      }
      A.box(0,3.34,13.51,.17,4.21,4.51,iron,METAL)
      // Granite sill and forecourt break the reflection at foot level.
      A.box(0,1.55,21.68,5,.133,.192,0x9d978d,TILE)
      for(const s of pair){
        A.box(s*7.13,1.92,3.28,1.1,.187,.59,0x78756a,TILE)
        A.box(s*7.13,1.92,3.37,1.15,.59,.68,0xa89780,TIMBER)
      }
      A.detail(()=>row(10,21.2,u=>A.box(u,2.34,.023,3.4,.19,.197,0x746e66)))
      A.sign('MoCA SHANGHAI',-5.05,.494,2.11,2.21,2.58)
      A.sign('上海当代艺术馆',5.07,.504,2.11,2.26,2.62)
      each(3,k=>A.box(0,.23,9.6-k*.083,2.14-k*.46,.14+.12*k,.267+.12*k,mullion,TILE))
    })
    barrel(A,-11.77,1.86,18.43,30.54,13.81,.93,12,iron)
    // Orient the roof steel in the long direction of the original orangery.
    A.detail(()=>row(10,29.4,z=>A.box(-11.77,z,18.37,.12,14.63,14.79,iron,METAL),1.86))
  })
}
// Four white magnolias: each squared trumpet curls down toward a much
// narrower throat. Parametric boundaries leave the four almond-shaped
// gaps open, so a roof view retains the actual square lattice underneath.
function exhibition(A,r){
  const white=0xd6d6ce,silver=0xb6c3c8,blue=0x51778d
  centered(A,r,.65,q=>{
    const core=rect(0,0,57.43,58.13)
    A.prism(q,ground,.57,0x887c70,TILE)
    A.prism(core,.57,26.15,blue,WALL,4.31,.57,2.71,0x999f9b)
    A.box(0,0,55.21,56.1,26.14,29.47,0x637986,GLASS,3.31)
    A.box(0,0,57.52,57.9,29.44,29.79,silver,METAL)
    A.box(0,0,47.98,48.47,29.79,34.22,0x728392,WALL,4.41)
    A.box(0,0,50.04,50.41,34.22,34.69,silver,METAL)
    A.walls(core,(w,i)=>{
      // Smooth bays flanked by two exposed glazed stair cores.
      const front=i===2
      for(const s of pair){
        A.box(s*19.09,.14,18.91,.98,.57,26.07,0xbabbb6,TILE)
        A.box(s*7.54,.22,5.25,1.03,6.28,26.03,0xc8c9c5,TILE)
        for(const y of [6.27,12.31,18.39,24.43]){
          A.box(s*16.78,.527,23.68,.48,y,y+.43,white)
          A.detail(()=>row(2,12.01,u=>{
            if(y>24)return
            A.panel(u,.688,5.27,y+1.18,y+5.11,0xaeb3b1,TILE,1.32,.99)
            each(8,t=>A.panel(u,.702,5.18,y+1.26+t*.476,y+1.323+t*.476,0x9a9f9e,METAL))
            A.box(u,.691,5.39,.12,y+1.04,y+1.19,silver,METAL)
          },s*22.1))
        }
        for(const x of [5.13,10.29,15.91,22.2,28.37])A.box(s*x,.63,.41,.49,.63,26.17,white)
        const u=s*13
        A.box(u,.65,5.06,2.99,.57,32.14,0x7896a4,WALL,3.12,1.37)
        A.box(u,.86,5.93,3.97,32.14,32.57,white)
        for(const t of pair)A.box(u+2.51*t,2.17,.17,.23,.61,32.29,white,METAL)
        each(10,j=>{
          const y=.63+3.14*j
          A.box(u,2.18,5.64,.32,y,y+.15,white,METAL)
          A.detail(()=>{
            const anchor=[u,y+1.58,2.25]
            for(const t of pair){
              A.bar([u+t*2.5,y+.13,2.21],anchor,.073,silver,METAL)
              A.bar([u+t*2.5,y+3.12,2.21],anchor,.073,silver,METAL)
            }
          })
        })
        if(front){
          A.box(s*21.93,.692,10.91,.24,.64,5.97,0x475e6b,GLASS,5.33)
          A.box(s*7.43,.764,.83,1.81,.61,6.49,white)
        }
      }
      const arc=Array.from({length:9},(_,j)=>[(j-4)*1.235,.69+sin(j*PI/8)*1.28]).reverse()
      for(let j=0;j<8;j++)A.edge(arc[j],arc[j+1],b=>{
        A.panel(0,0,b,6.23,26.06,blue,GLASS,b,6.13)
        for(const y of [6.3,12.38,18.46,24.53]){
          A.box(0,.04,b+.036,.22,y,y+.36,silver,METAL)
          A.box(0,.041,b+.041,.134,y+.36,y+.56,0xc1ddde,LIGHT)
        }
        A.box(-b*.5,.02,.086,.192,6.33,26.19,mullion,METAL)
      })
      if(front){
        entrance(A,0,.65,10.29,.55,5.7,8,mullion)
        A.box(0,1.7,15.04,3.48,5.27,5.73,0x4f737c,METAL)
        A.sign('上海城市规划展示馆',0,3.47,11.01,5.31,5.69)
        each(4,j=>A.box(0,.17,17.73-j*.12,4.11-j*.77,.13+j*.105,.247+j*.105,stone,TILE))
      }
    })
    function flower(cx,cz){
      A.box(cx,cz,7.12,7.12,34.64,35.85,white,TILE)
      const n=12
      // Parametric ribs: concave in plan, convex in elevation at corners.
      const petal=(u,v)=>{
        const ex=1-.187*(1-v*v),ez=1-.187*(1-u*u)
        const kx=u*ex,kz=v*ez
        return [cx+14.83*kx,35.11+4.03*(kx*kx+kz*kz),cz+14.83*kz]
      }
      const v=j=>2*j/n-1
      each(n,i=>each(n,j=>{
        const a=petal(v(i),v(j)),b=petal(v(i+1),v(j)),c=petal(v(i+1),v(j+1)),d=petal(v(i),v(j+1))
        A.face(white,0,[a,d,c,b])
        A.face(0xccc4b3,0,[a,b,c,d].map(([x,y,z])=>[x,y-.21,z]))
        if(!i||!j||i===n-1||j===n-1){
          if(!i)A.bar(a,d,.145,white,METAL)
          if(!j)A.bar(a,b,.145,white,METAL)
          if(i===n-1)A.bar(b,c,.145,white,METAL)
          if(j===n-1)A.bar(c,d,.145,white,METAL)
        }
        if(i===n/2||j===n/2)A.detail(()=>A.bar(a,i===n/2?d:b,.045,silver,METAL))
      }))
      for(const sx of pair)for(const sz of pair)A.bar([cx+sx*2.5,34.63,cz+sz*2.5],
        [cx+sx*14.82,43.13,cz+sz*14.82],.131,white,METAL)
    }
    for(const x of pair)for(const z of pair)flower(x*15.73,z*15.73)
    row(23,64.8*23/22,(x,i)=>{
      const rim=i===0||i===22
      A.box(x,0,rim?.346:.202,64.98,42.82,43.24,white,METAL)
      A.box(0,x,64.98,rim?.346:.202,42.86,43.3,white,METAL)
      if(i%2===0)A.detail(()=>pair.forEach(s=>A.box(s*32.18,x,.06,1.04,42.84,43.18,0xffd899,LAMP)))
    })
  })
}
// Four-storey playhouse: the Fuzhou Road doors belong to the narrow curved
// corner outlier. The much larger block set behind it is the auditorium.
function tianchan(A,r){
  const milk=0xdfccb0, plum=0x463236, mail=0x724c34
  centered(A,r,-2.72,q=>{
    const hall=q.filter((_,i)=>i>=11&&i<=17),front=[...q.slice(0,6),...q.slice(18)]
    A.prism(q,ground,4.48,0xab957e,TILE)
    A.prism(q,4.48,13.47,0xd5c2a4,TILE,3.02,4.48,1.97,0x8e7e71)
    A.prism(hall,13.47,17.52,stone,BRICK)
    barrel(A,4.14,-5.23,34.76,36.7,17.52,4.95,18,0x746359)
    // The raised front parapet and rear hall are separate shapes.
    const upper=inset(front,.873,-18,22)
    A.prism(upper,13.47,16.79,0xc1ad94,TILE)
    coping(A,upper,16.73,.27,.49,milk)
    coping(A,q,4.21,.33,.62,milk)
    coping(A,q,8.44,.46,.7,milk)
    coping(A,q,13.18,.32,.9,milk)
    function light(x,w,y,h,z=.075){
      A.box(x,z,w+.15,.205,y-.14,h+.13,mail,TIMBER)
      A.panel(x,z+.124,w,y,h,0x403f40,GEM)
      A.box(x,z+.108,w+.28,.31,y-.14,y,milk)
      A.detail(()=>{
        for(const s of pair)A.box(x+s*w*.17,z+.142,.074,.072,y,h,plum,METAL)
        A.box(x,z+.143,w,.093,h-.57,h-.48,plum,METAL)
      })
    }
    A.walls(q,(w,i)=>{
      if(i<=4||i===22){
        const n=i<4?1:i===4?3:4
        row(n,w,(x,j,b)=>{
          if(i<=3){
            entrance(A,x,.114,b-.15,ground,3.48,2,plum)
            for(const s of pair)A.box(x+s*b*.447,.146,.119,.279,ground,3.62,milk,TILE)
          }else if(j===0||j===n-1)entrance(A,x,.092,b*.86,.18,3.47,2,mail)
          else light(x,b*.62,.75,3.61)
          light(x,min(1.63,b*.63),5.19,7.73)
          light(x,min(1.52,b*.67),9.41,11.83)
        })
        A.box(0,.588,w+.18,1.42,3.55,4.81,plum,METAL)
        A.box(0,1.294,w+.27,.11,3.55,3.63,gilt,METAL)
        A.box(0,1.294,w+.269,.115,4.76,4.82,gilt,METAL)
        A.detail(()=>row(max(5,round(w/.23)),w,x=>{
          A.box(x,1.26,.052,.06,3.407,3.551,0xffd69f,LAMP)
          A.box(x,1.318,.057,.058,3.79,4.71,mail,METAL)
        }))
        if(i===4||i===22){
          A.sign(i===22?'TIANCHAN YIFU THEATRE':'上海天蟾逸夫舞台',0,1.368,w*.87,3.84,4.54)
        }else{
          const label=['舞台','逸夫','蟾','天'][i]
          A.sign(label,0,1.386,label.length===1?1.09:w*.895,3.69,4.68)
          A.box(0,.294,w+.26,.24,5.01,8.13,0x4d3739,METAL)
          A.panel(0,.427,w+.031,5.19,8.01,0x6c3532,TIMBER)
          A.sign(['台','舞','剧','京'][i],0,.441,1.39,5.89,7.5,0xe6cda5)
        }
        A.box(0,.329,w+.247,.68,8.74,8.94,buff)
        A.detail(()=>row(round(w/.257),w,x=>A.box(x,.513,.041,.047,8.93,9.67,mail,METAL)))
        A.box(0,.512,w+.088,.07,9.65,9.73,mail,METAL)
      }else if(w>5.5){
        const n=max(2,round(w/3.94))
        row(n,w,(x,j,b)=>{
          if(j%4===0)entrance(A,x,.081,min(b*.77,3.2),ground,3.48,2,mail)
          else A.panel(x,.062,b*.43,1.07,3.31,pane,SCREEN)
          if(i!==12)light(x,1.13,5.5,7.71)
          light(x,1.37,9.72,11.74)
          A.box(x-b*.5,.072,.4,.37,.21,13.17,0xc7b18e,TILE)
        })
      }
    })
    A.walls(upper,(w,i)=>row(max(1,round(w/3.92)),w,x=>light(x,1.13,14.12,15.97)))
    A.edge(q[0],q[4],w=>{
      A.box(0,1.18,w+.52,1.91,12.41,12.79,0xd8c5af)
      A.face(milk,TILE,[[-w*.55,12.72,2.08],[w*.55,12.72,2.08],[0,15.37,2.08]])
      for(const s of pair){
        A.bar([0,15.43,2.18],[s*w*.56,12.79,2.18],.138,mail,METAL)
        A.bar([0,15.16,2.15],[s*w*.51,12.67,2.15],.075,milk)
      }
      A.detail(()=>each(12,j=>{
        const p=j=>[.49*cos(TAU*j/12),13.73+.49*sin(TAU*j/12),2.19]
        A.bar(p(j),p(j+1),.046,bronze,METAL)
        A.bar([0,13.73,2.19],p(j),.023,gilt,METAL)
      }))
    })
  })
}
// Huangpu Theatre: a hard corner becomes a continuous window stack. The
// original OSM chord lengths are preserved under the cream-coloured canopy.
function huangpuTheatre(A,r){
  const sand=0xd5ad73,marble=0xdcc8a5,grille=0x383434
  centered(A,r,.33,q=>{
    const corner=[[6.25,6.87],...q.slice(2,7)]
    A.prism(q,ground,3.59,0xba9569,TILE)
    A.prism(q,3.59,15.97,sand,TILE,4.11,3.59,2.63,0x887a68)
    A.prism(corner,15.97,19.61,0xd4b27d,TILE)
    coping(A,corner,19.49,.19,.39,marble)
    coping(A,q,3.31,.32,.62,marble)
    A.box(-.37,-3.07,11.49,18.7,15.97,17.19,0xbca583,TILE)
    roofPlant(A,1.31,-5.13,6.64,4.3,17.19,18.36,3)
    A.walls(q,(w,i)=>{
      if(i>=2&&i<=5){
        const j=i-2,centre=i===2?-.927:i===5?.52:0
        const span=i===2?3.69:i===5?2.71:w
        // Each doorway follows its actual chord; the four casements share
        // a single curved canopy, fixing gaps between fanned projections.
        if(i===3||i===4)entrance(A,0,.118,w-.16,ground,3.33,3,grille,recess)
        else {
          A.box(0,.052,2.29,.17,1.05,2.93,grille,METAL)
          A.panel(0,.144,2.08,1.17,2.8,i===2?0x5f7684:0x844439,TIMBER)
        }
        A.box(centre,.085,span,.235,4.03,17.39,grille,METAL)
        each(9,t=>{
          const y=4.59+t*1.397
          A.panel(centre,.209,span-.081,y,y+1.21,0x475462,GEM)
          A.detail(()=>{
            A.box(centre,.235,span-.089,.197,y-.06,y+.026,grille,METAL)
            row(3,span,v=>A.box(v,.232,.064,.079,y,y+1.24,0x463f36,METAL),centre)
            A.box(centre,.242,span-.144,.081,y+.31,y+.372,mullion,METAL)
          })
        })
        A.box(centre-span*.5,.174,.34,.69,3.97,17.67,marble,TILE)
        if(i===5)A.box(centre+span*.5,.174,.34,.67,3.94,17.76,marble,TILE)
        A.box(0,.89,w+1.018,1.87,3.41,4.09,marble)
        A.box(0,1.81,w+.92,.21,3.92,4.11,0xd4c8b0,TILE)
        A.sign(['ATRE','THE','GPU','HUAN'][j],0,1.94,w*.99,3.53,4.03,0x393637)
        A.sign(['场','剧','浦','黄'][j],centre,1.93,1.29,4.11,5.48)
        A.detail(()=>{
          for(const t of pair)A.box(centre+t*.32,1.817,.053,.07,4.04,4.94,grille,METAL)
          row(3,w,(u,k,b)=>A.cyl(u,1.31,.127,3.36,3.426,warm,LAMP,8))
        })
      }else if(i===6||i===1){
        const n=i===6?5:7
        A.box(0,.127,w+.32,.6,15.67,16.09,marble)
        A.box(0,.084,w+.17,.46,12.28,12.53,marble)
        row(n,w,(x,j,b)=>{
          A.box(x-b/2,.109,.46,.53,.2,15.67,0xb9996f,TILE)
          entrance(A,x,.051,b*.765,ground,3.16,3,grille)
          for(const y of [4.52,8.42,12.95]){
            A.box(x,.083,b*.72,.261,y-.092,y+2.09,grille,METAL)
            A.panel(x,.231,b*.66,y,y+1.97,pane,GEM)
            A.box(x,.333,b*.82,.77,y-.109,y+.053,marble)
            A.detail(()=>row(3,b*.69,u=>A.box(u,.242,.059,.1,y,y+2.07,grille,METAL),x))
          }
        })
        if(i===6){
          A.box(w*.19,.669,w*.46,.36,6.92,11.93,0x4b3930,METAL)
          A.panel(w*.19,.868,w*.44,7.12,11.73,0x984733,TIMBER)
          A.sign('金城大戏院',w*.19,.892,w*.36,8.92,10.15)
          A.box(w*.19,.392,5.81,1.14,13.83,14.34,sand)
        }
      }
    })
  })
}
// The square plinth encloses two through-axes. Above it the bronze-vessel
// motif is a real open annulus, not a cylinder painted onto the roof.
function museum(A,r){
  const sandstone=0xceb392,trim=0xe1c5a4,shadow=0x8d7763,green=0x71968c
  centered(A,r,.645,q=>{
    A.prism(q,ground,.89,shadow,TILE)
    // North is the sunken plaza, south the ceremonial entrance. Both doors
    // and the bronze-coloured spandrels sit back from the block corners.
    A.box(0,-5.01,75.82,76.1,.89,11.19,sandstone,TILE)
    A.box(0,-5.19,61.7,62.1,11.19,22.18,sandstone,TILE)
    for(const s of pair){
      A.box(s*51.4,20.48,27.31,32.08,.89,6.58,0xb69c81,TILE)
      A.box(s*51.4,20.48,27.74,32.61,6.58,6.98,trim,TILE)
      A.box(s*51.4,20.48,25.88,31.08,6.98,7.1,green,METAL)
      A.frame(s*65.21,20.5,s*PI*.5,()=>{
        A.panel(0,.01,27.62,2.23,4.57,0x62544b,GLASS,3.08,2.34)
        row(10,30.61,t=>A.box(t,.09,.32,.31,1.1,6.2,sandstone,TILE))
      })
    }
    each(4,j=>A.frame(0,-5.04,j*PI/2,()=>{
      if(j%2===0){
        A.box(0,37.68,13.41,1.63,.94,16.01,0x3a4a50,GLASS,2.98,2.14)
        A.box(0,39.13,11.1,1.62,.86,4.64,0x5a5244,GEM)
        entrance(A,0,39.98,8.05,.88,4.37,6,bronze,recess)
        A.box(0,40.67,9.17,2,4.36,4.62,gilt,METAL)
        A.sign(j===0?'上海博物馆':'SHANGHAI MUSEUM',0,38.57,8.27,5.01,5.98,0xffdd99)
        each(6,i=>A.box(0,40.48,10.54-i*.062,4.41-i*.621,.145+i*.124,.275+i*.124,sandstone,TILE))
        for(const s of pair){
          A.box(s*23.39,39.17,32.81,3.87,.84,10.94,sandstone,TILE)
          A.box(s*23.39,40.93,32.91,.52,2.11,2.45,shadow)
          A.box(s*23.39,40.97,32.92,.48,10.72,11.18,trim)
          A.detail(()=>row(7,31.7,x=>{
            A.box(x,41.109,.052,.052,2.46,10.61,shadow)
            A.box(x,41.149,.32,.26,4.77,5.09,bronze,METAL)
          },s*23.39))
          A.box(s*6.41,38.03,1.03,4.52,.89,15.78,trim,TILE)
        }
      }
      A.box(0,30.58,58.42,1.84,11.19,16.14,0x555d56,GLASS,4.9,2.53)
      row(12,58.08,u=>A.box(u,31.71,.49,1.36,11.18,15.86,0xb09b81,TILE))
      for(const s of pair)column(A,s*3.23,38.31,.64,11.19,15.94,sandstone)
    }))
    A.frame(0,-5.04,0,()=>{
      const ring=(radius,n=80)=>radial(0,0,radius,n)
      const outer=ring(42.03),inner=ring(35.93)
      function annulus(y,r1,r2,col){
        const a=ring(r1),b=ring(r2)
        loop(a,(p,t,j)=>A.face(col,0,[xyz(p,y),xyz(b[j],y),xyz(b[(j+1)%a.length],y),xyz(t,y)]))
      }
      A.skin(outer,outer,15.79,22.34,sandstone,TILE,2.05,15.79,1.64)
      A.skin([...inner].reverse(),[...inner].reverse(),15.79,22.34,shadow,TILE)
      annulus(22.34,42.03,35.93,0xbfa88e)
      annulus(15.79,35.93,42.03,shadow)
      for(const y of [15.78,16.08,21.83,22.22]){
        const band=ring(42.18)
        A.skin(band,band,y,y+.148,y<16?shadow:trim)
        annulus(y+.148,42.18,41.89,trim)
      }
      // Shallow square key-fret rhythm around the bronze entablature.
      A.walls(outer,w=>{
        A.box(-w*.5,.038,.074,.13,16.19,21.79,shadow)
        A.detail(()=>{
          for(const y of [17.03,19.97]){
            for(const s of pair){
              A.box(s*1.14,.057,.118,.18,y,y+1.03,trim)
              A.box(s*.68,.063,1.03,.18,y+.04,y+.16,trim)
              A.box(s*.89,.071,.49,.189,y+.97,y+1.08,trim)
            }
          }
          A.panel(0,.075,w*.77,18.69,19.02,0xb29474,TILE)
        })
      })
      // The four handles are open arches, hole visible from both sides.
      each(4,j=>A.frame(0,0,j*PI/2,()=>{
        const at=(t,r,z)=>[r*cos(t),22.23+r*sin(t),39.04+z]
        each(24,i=>{
          const a=i*PI/24,b=(i+1)*PI/24
          for(const s of pair)A.face(trim,TILE,[at(a,5.54,s*1.21),at(a,7.27,s*1.21),at(b,7.27,s*1.21),at(b,5.54,s*1.21)])
          for(const r of [5.54,7.27])A.face(r>6?sandstone:shadow,TILE,
            [at(a,r,-1.21),at(a,r,1.21),at(b,r,1.21),at(b,r,-1.21)])
          A.detail(()=>A.bar(at(a,6.86,1.237),at(b,6.86,1.237),.034,shadow))
        })
      }))
      const central=rect(0,0,49.52,49.52)
      A.prism(central,22.18,23.78,stone,TILE)
      A.box(0,0,48.19,48.19,23.78,23.97,green,METAL)
      barrel(A,0,0,16.31,19.54,23.97,1.55,14,0x8d9885)
      for(const s of pair)for(const t of pair)A.box(s*15.14,t*15.14,15.8,15.8,23.97,24.18,0x699285,METAL)
    })
  })
}
// The small curved ceremonial front and the 18-storey slab behind it
// belong to one municipal building. Never extrude the whole parcel to 72 m.
function government(A,r){
  const pearl=0xd0c9bd,base=0xb8b6ad,glass=0x455969
  centered(A,r,.657,q=>{
    A.prism(q,ground,.62,0xa7a094,TILE)
    const wing=(cx,w,z0,z1)=>{
      const q=rect(cx,(z0+z1)/2,w,z1-z0)
      A.prism(q,.62,16.88,base,TILE)
      coping(A,q,16.52,.57,.81,pearl)
      A.walls(q,(w,i)=>{
        const n=max(2,round(w/(i%2===0?5.88:6.12)))
        row(n,w,(x,j,b)=>{
          A.panel(x,.048,b*.79,1.71,14.87,glass,GLASS,b*.399,3.29)
          A.box(x-b*.5,.157,.67,1.19,.67,16.53,pearl,TILE)
          A.detail(()=>each(3,k=>A.box(x,.179,b*.84,.38,4.88+k*3.29,5.23+k*3.29,base)))
        })
      })
      roofPlant(A,cx,(z0+z1)*.5,13.42,6.79,16.88,18.91,5)
    }
    for(const s of pair)wing(s*68.27,39.09,-40.37,26.45)
    wing(0,98.25,6.83,24.94)
    // The corner zones stop one storey lower; two blue-grey recesses
    // visibly separate them from the taller central blade.
    A.box(0,-5.69,98.05,28.67,.62,65.81,glass,GLASS,3.85)
    for(const [cx,w,depth,n,top] of [[0,48.73,30.86,12,72.5],[-38.81,21.09,29.83,5,68.52],[38.81,21.09,29.83,5,68.52]]){
      const q=rect(cx,-5.63,w,depth)
      A.prism(q,.62,top,pearl,TILE)
      A.walls(q,(span,i)=>{
        const m=i%2===0?n:7
        if(i%2&&cx!==0&&i===(cx>0?3:1))return
        row(m,span-.52,(x,j,b)=>{
          const head=top-2.72
          A.panel(x,.051,b*.645,3.26,head-13.8,glass,GLASS,b*.323,(head-17.06)/(cx===0?14:13))
          A.box(x,.097,b*.65,.221,head-13.25,head,0x5b6973,GLASS,3.34,b*.33)
          A.box(x-b*.5,.108,.49,.33,1.21,head+.18,pearl,TILE)
          A.detail(()=>{
            const count=cx===0?14:13,step=(head-17.06)/count
            each(count,k=>{
              const y=3.27+step*k
              A.box(x,.103,b*.705,.283,y,y+step*.24,base,TILE)
            })
            A.box(x-b*.321,.092,.091,.29,head-13.49,head,0xa3a5a2,METAL)
            A.box(x+b*.322,.097,.079,.27,head-13.5,head,0xeeeeeb)
          })
        })
      })
      coping(A,q,top-1.66,.38,.43,pearl)
      A.box(cx,-5.73,w-1.94,depth-1.85,top-.16,top-.041,base,TILE)
    }
    // Entrance canopy brackets and curved ashlar panels on the true bulge.
    const front=[[25.82,22.8],...q.slice(9,17),[-25.91,22.8]]
    A.prism(front,12.17,26.71,0xc7bfae,TILE,1.14,12.17,2.21,0xb7b3aa)
    A.box(-.43,27.91,50.02,9.71,.62,12.17,0x746f64,TILE)
    entrance(A,0,32.82,18.33,.62,10.32,10,bronze,glass)
    A.walls(front,(w,i)=>{
      if(i===front.length-1)return
      A.box(0,.17,w+.23,.42,12.15,12.74,base)
      A.box(0,.181,w+.18,.54,12.74,12.99,pearl)
      A.box(0,.074,w+.23,.31,26.41,26.83,pearl)
      if(i===4)return
      const n=w>9?3:1
      row(n,w,(x,j,b)=>{
        A.box(x,.016,1.25,1.67,.62,13.43,pearl,TILE)
        A.box(x,.01,1.47,1.98,12.41,13.81,base,TILE)
        A.box(x,.09,1.65,2.19,13.81,14.04,pearl,TILE)
        A.detail(()=>each(6,k=>A.box(x,.88,1.28,.081,1.13+1.95*k,1.19+1.95*k,base)))
      })
    })
    A.box(0,41.75,10.02,1.48,10.92,12.28,0x968b7d,METAL)
    A.frame(0,42.51,0,()=>each(18,i=>{
      const pt=j=>[.54*cos(j*TAU/18),11.61+.54*sin(j*TAU/18),.04]
      A.face(0xad4f37,0,[[0,11.61,.04],pt(i),pt(i+1)])
      A.bar(pt(i),pt(i+1),.059,gilt,METAL)
    }))
    each(4,i=>A.box(0,42.47,20.09-i*.07,3.21-i*.59,.135+i*.124,.265+i*.124,pearl,TILE))
  })
}
// The Great World has an independent six-sided OSM part. Use the true
// footprint to locate the open column rings and the entrance below, not a
// generic lantern in the middle of the roof.
function greatWorld(A,r,records){
  const cream=0xe0caac,amber=0xc9ab89,ink=0x513e31
  const tower=local({...records.get('w1197556192'),xy:r.xy},.521)
  const [cx,cz]=[0,1].map(k=>tower.reduce((s,p)=>s+p[k],0)/6)
  centered(A,r,.521,q=>{
    const ring=k=>inset(tower,k,cx,cz)
    const faces=new Map([[0,7],[6,9],[10,16],[11,3],[19,2],[20,2]])
    A.prism(q,ground,5.18,0xb59b7f,TILE)
    A.prism(q,5.18,19.72,0xd1b28e,TILE,2.15,5.18,1.98,0xbeafa1)
    for(const y of [4.89,9.64,14.34,19.08]){
      coping(A,q,y,.41,1.09,cream)
      A.detail(()=>coping(A,q,y+.386,.108,1.19,0xffbb62,LIGHT))
    }
    A.walls(q,(w,i)=>{
      if(i>=13&&i<=17)return
      const n=faces.get(i)
      if(n)row(n,w,(x,j,b)=>{
        if(j%5===1)entrance(A,x,.046,b*.74,ground,3.77,2,ink)
        else{
          A.box(x,.08,b*.62,.217,.84,3.93,ink,TIMBER)
          A.panel(x,.205,b*.55,1.11,3.73,pane,GEM)
          A.box(x,.206,.129,.14,1.11,3.86,ink)
        }
        // Slender jambs over the tall sash windows, double in the centre
        // of each third bay. Projecting deck lines wrap the curved corner.
        for(const y of [6.11,10.79,15.51]){
          A.box(x,.029,b*.59,.267,y,y+2.84,0x74513b,TIMBER)
          A.panel(x,.177,b*.53,y+.13,y+2.69,j%4===2?0x51463a:0x3d3a35,GEM)
          A.box(x,.22,b*.72,.56,y-.129,y+.035,cream)
          A.detail(()=>{
            A.box(x,.207,.091,.102,y,y+2.72,ink,TIMBER)
            A.box(x,.226,b*.54,.13,y+1.98,y+2.08,ink,TIMBER)
          })
        }
        const u=x-b*.5
        if((i===10||i===0)&&j%4===0){
          A.cyl(u,.2,.34,.17,19.23,cream,0,10,.291)
          for(const y of [.16,4.59,9.41,14.06,18.88])A.box(u,.18,.91,.91,y,y+.34,cream,TILE)
        }
      })
      else if(w>5.6){
        const k=round(w/4.2)
        row(k,w,(x,j,b)=>A.panel(x,.056,b*.53,1.09,18.82,0x5d5852,PUNCHED,b*.53,4.43))
      }
      if(i===0||i===10){
        const u=i===10?-24.4:7.41
        A.box(u,-.56,12.1,.55,19.61,20.11,ink,METAL)
        A.sign('大世界',u,-.093,11.73,20.07,23.3,0xee3832)
        row(6,12,v=>{
          A.box(v,-.43,.077,.12,19.78,22.47,ink,METAL)
          A.bar([v,22.3,-.41],[v,19.66,-2.31],.066,ink,METAL)
        },u)
      }
    })
    // A glazed, six-sided entrance and a colonnade continuing through the
    // fascia. Mirrored cross-rails are open, not painted Xs on a solid box.
    A.prism(ring(1.037),ground,20.47,0x594837,GEM)
    A.walls(ring(1.051),(w,i)=>{
      if(i===2||i===3||i===4)entrance(A,0,.11,w*.77,ground,4.31,3,bronze,recess)
      for(const y of [5.4,10.2,14.9])A.panel(0,.023,w*.91,y,y+3.41,0x4a483e,GLASS,w*.303,3.41)
    })
    for(const y of [4.87,9.65,14.34,19.02])A.prism(ring(1.212),y,y+.51,cream,TILE)
    for(const [x,z] of ring(1.14))column(A,x,z,.43,.18,19.51,cream)
    const levels=[[19.45,26.11,1.14],[26.11,32.57,.863],[32.57,39.24,.701],[39.24,45.28,.554]]
    for(const [y,h,k] of levels){
      const edge=ring(k)
      A.prism(ring(k*1.14),y,y+.43,cream,TILE)
      A.prism(ring(k*1.184),y+.37,y+.57,amber)
      A.prism(ring(k*1.155),y+.56,y+.68,0xf5cc82,LIGHT)
      A.prism(ring(k*.44),y+.64,h,0x796047,BRICK)
      A.walls(ring(k*.445),w=>A.panel(0,.017,w*.69,y+1.49,h-.63,0x465856,GEM))
      for(const [x,z] of edge){
        const r=.33*sqrt(k)
        A.cyl(x,z,r,y+.64,h,cream,0,10,r*.87)
        A.cyl(x,z,r*1.39,y+.63,y+1.01,cream,0,10,r)
        A.cyl(x,z,r*.97,h-.52,h,cream,0,10,r*1.33)
      }
      A.walls(edge,(w,i)=>{
        A.box(0,-.15,w,.29,h-.39,h-.043,cream)
        A.box(0,.024,w,.149,y+1.38,y+1.49,cream)
        A.detail(()=>{
          const n=max(2,round(w/1.57))
          row(n,w,(x,j,b)=>{
            for(const s of pair)A.bar([x-b*.5*s,y+.669,.044],[x+b*.5*s,y+1.37,.044],.041,cream)
            A.box(x-b*.5,.044,.076,.117,y+.65,y+1.43,cream)
            for(const s of pair)A.bar([x,h-.85,.005],[x+b*.48*s,h-.36,.005],.074,amber)
          })
        })
      })
    }
    A.prism(ring(.643),45.15,45.77,cream,TILE)
    A.skin(ring(.58),ring(.119),45.77,53.53,amber,METAL)
    ring(.58).forEach((p,i)=>A.bar(xyz(p,45.77),xyz(ring(.119)[i],53.53),.11,cream,METAL))
    A.cyl(cx,cz,.59,53.52,53.82,cream,METAL)
    A.cyl(cx,cz,.37,53.82,55,gilt,METAL,8,.031)
    barrel(A,-6.52,-2.17,15.2,45.26,19.72,1.46,12,bronze)
    roofPlant(A,13.42,-41.1,15.22,7.14,19.72,21.21,4)
    roofPlant(A,8.3,38.17,14.9,8.61,19.72,21.07,3)
  })
}
// The relocated concert hall retains the historic north face and adds a
// south entrance. The central arch, two flanking pediments and a continuous
// grey basement are kept independent from the receding recital-hall roof.
function concertHall(A,r){
  const marble=0xe0d9cc, flint=0xaaa49e, trim=0xf2ebdf, slate=0x665b50
  centered(A,r,.644,q=>{
    A.prism(q,ground,4.78,flint,TILE)
    A.prism(q,4.78,16.25,0xc7bca9,TILE,1.44,4.78,2.41,0x948675)
    A.prism(inset(q,.978),16.25,19.95,marble,TILE)
    for(const [y,d] of [[4.37,1.26],[5.03,.65],[15.81,1.2],[16.29,1.83],[19.87,.783]]){
      coping(A,q,y,.274,d,trim)
      A.detail(()=>coping(A,q,y-.103,.091,d*.99,0xffc887,LIGHT))
    }
    A.box(.31,-1.23,31.43,51.38,19.91,21.23,flint,TILE)
    barrel(A,.31,-2.91,28.26,39.11,21.23,1.6,16,slate)
    function sash(x,w,y,h,z){
      A.box(x,z,w+.33,.37,y-.15,h+.14,marble,TILE)
      A.panel(x,z+.197,w,y,h,0x41413e,GEM)
      A.box(x,z+.204,w+.34,.51,y-.13,y+.013,trim)
      A.detail(()=>{
        A.box(x,z+.234,.067,.11,y,h,slate,METAL)
        for(const k of [.33,.67])A.box(x,z+.222,w,.083,y+(h-y)*k,y+(h-y)*k+.063,slate,METAL)
      })
    }
    A.walls(q,(w,i)=>{
      if(i===5||i===13){
        const count=i===5?7:10
        row(count,w,(x,j,b)=>{
          const u=x-b*.5
          if(j%3===2)entrance(A,x,.118,b*.48,ground,3.53,2,slate)
          else sash(x,1.37,1.14,3.53,.069)
          for(const s of pair){
            sash(x+s*.99,1.29,6.11,9.12,.09)
            sash(x+s*.99,1.29,11.65,14.41,.089)
          }
          A.box(u,.105,.716,.68,4.86,15.77,marble,TILE)
          A.box(u,.179,.95,.89,15.13,15.84,trim)
          A.detail(()=>row(2,3.21,t=>sash(t,.99,17.27,18.92,-.14),x))
        })
      }else if(w>4.84&&i!==10){
        const n=max(1,round(w/3.16))
        row(n,w,x=>{
          sash(x,1.12,1.19,3.51,.084)
          sash(x,1.35,6.41,9.32,.084)
          sash(x,1.35,11.21,14.06,.084)
        })
      }
    })
    // The outboard pilaster pairs support the tympanum ledge; the two
    // central fluted shafts are detached from the inset bronze transoms.
    function portico(front){
      A.box(0,.07,20.09,1.29,.15,21.6,marble,TILE)
      A.box(0,.55,15.91,.59,4.23,16.11,0xa59a89,TILE)
      for(const s of pair){
        A.box(s*8.59,.73,1.57,1.12,4.34,15.77,marble,TILE)
        A.box(s*8.59,.78,1.98,1.49,15.22,15.92,trim)
        column(A,s*2.63,1.36,.58,4.91,15.91,flint,true)
      }
      row(3,15.39,(x,j)=>{
        entrance(A,x,.77,3.3,.43,3.81,2,slate,recess)
        sash(x,2.67,6.27,12.57,.946)
        if(j===1)fan(A,x,1.17,2.68,12.56,1.516,.261,trim,0x424643,GEM,16)
        else{
          A.box(x,1.03,3.47,.79,12.49,12.86,trim)
          for(const s of pair)A.bar([x,13.91,1.41],[x+s*1.79,12.84,1.41],.143,trim)
        }
        row(2,2.44,u=>sash(u,.82,17.29,19.06,.68),x)
        if(!front){
          A.box(x,1.776,2.98,.086,6.91,14.43,j===1?0x89382c:0x91342d,TIMBER)
          A.box(x,1.776,3.39,.203,14.42,14.53,bronze,METAL)
          A.sign(['弦乐','交响','室内乐'][j],x,1.843,2.59,11.39,12.44)
        }
      })
      for(const y of [4.17,4.61,15.78,16.17,19.74,21.42])A.box(0,.96,20.61,2.25,y,y+.266,trim)
      A.box(0,1.2,20.02,.96,19.91,21.49,marble,TILE)
      A.sign('上海音乐厅',0,1.72,9.73,20.06,21.31,0x655443)
      A.box(0,2.42,27.45,7.42,.137,.18,0xafa396,TILE)
      A.detail(()=>row(16,26.58,u=>A.box(u,3.52,.021,5.19,.179,.186,0x867e74)))
      A.detail(()=>row(39,20.08,u=>A.box(u,1.81,.212,.42,15.51,15.89,marble)))
      each(3,j=>A.box(0,.99,18.1-j*.15,2.44-j*.61,.135+j*.095,.241+j*.095,flint,TILE))
    }
    A.frame(-1,-35.77,-3.043,()=>portico(true))
    A.frame(1.37,34.29,-.029,()=>portico(false))
  })
}

export const contextEntries=Object.freeze([
  {id:'w160895229',name:'上海王宝和大酒店',aliases:["王宝和大酒店","王宝和","Central Hotel Shanghai","九江路555号"],
   address:'九江路555号',height:108.4,facadeNormal:[0.5,0.866],year:1999,build:centralHotel,yearKind:'开业',extraIds:['w160895228'],farColor:0x9a9389,
   refs:[
     "https://www.meet-in-shanghai.net/cn/hotels/shanghai-wangbaohe-hotel-191734/",
     "https://hotel.cncn.com/hotel-315378",
     "https://m.centralhotelshanghai.cn/",
     "https://cn.tripadvisor.com/Hotel_Review-g308272-d302998-Reviews-Central_Hotel_Shanghai-Shanghai.html"
    ]},
  {id:'w137191549',name:'上海大酒店',aliases:["Grand Central Hotel Shanghai","九江路505号"],
   address:'九江路505号',height:63,facadeNormal:[-0.42,0.907],year:2009,build:grandHotel,yearKind:'开业',farColor:0x70676a,
   refs:[
     "https://www.shanghai.gov.cn/newshanghai/pdf/20200818094440450838.pdf#page=10",
     "https://hotel.cncn.com/hotel-315377",
     "https://m.en.grandcentralshanghai.cn/picture-1.html",
     "https://grand-central.shanghaicityhotels.com/en/"
    ]},
  {id:'w1156063015',name:'亚洲大厦',aliases:["星空间","小剧场","韭菜大厦","Asia Building","汉口路650号"],
   address:'汉口路650号',height:82.07,facadeNormal:[0.25,-0.968],year:2006,build:asiaHouse,farColor:0xc9b99f,
   refs:[
     "https://www.mct.gov.cn/wlbphone/wlbydd/xxfb/qglb/sh/202202/t20220224_931196.html",
     "https://news.inewsweek.cn/wh/2025-04-22/25084.shtml",
     "https://www.thepaper.cn/newsDetail_forward_30673376",
     "https://www.quanhuaoffice.com/office/28.html"
    ]},
  {id:'w378107239',name:'上海市黄浦体育馆',aliases:["黄浦体育馆","黄浦市民健身中心","Huangpu Sports Center","山东中路311号"],
   address:'山东中路311号',height:26.21,facadeNormal:[0.991,0.132],year:2012,build:huangpuGym,yearKind:'改建',farColor:0x97a6a4,
   refs:[
     "https://tyj.sh.gov.cn/cmsres/e9/e93f21def0424431978e7e4e0a9ebc07/6ddd55d9fd1a77869815fff9607fa7f6.pdf#page=207",
     "https://www.shhuangpu.gov.cn/uploadfile/de2d24bb-b3a2-4ac8-a4f5-5e15bc8fa8bf/2014%E5%B9%B4%E9%BB%84%E6%B5%A6%E7%BB%9F%E8%AE%A1%E5%B9%B4%E9%89%B4.pdf#page=72",
     "https://www.smartshanghai.com/venue/22670/citizens-fitness-center-of-huangpu-shandong-zhong-lu"
    ]},
  {id:'w373833614',name:'新光影艺苑',aliases:["新光电影院","新光大戏院","Strand Theatre","Xinguang Cinema","宁波路586号"],
   address:'宁波路586号',height:18.97,facadeNormal:[0.28,-0.96],year:1930,build:strand,farColor:0xca966c,
   refs:[
     "https://data.library.sh.cn/entity/theater/en35d3v0eud14egz",
     "https://opendata.library.sh.cn/download/docs/2021/%E7%8E%8B%E4%B8%BD%E5%8D%8E%E3%80%8A%E5%BC%80%E6%94%BE%E6%95%B0%E6%8D%AE%E4%B9%8B%E4%BA%8E%E6%95%B0%E5%AD%97%E4%BA%BA%E6%96%87%E2%80%94%E2%80%94%E6%95%B0%E6%8D%AE%E5%9F%BA%E7%A1%80%E8%AE%BE%E6%96%BD%E5%BB%BA%E8%AE%BE%E7%9A%84%E6%98%9F%E8%BE%B0%E5%A4%A7%E6%B5%B7%E3%80%8B20210616.pdf#page=30"
    ]},
  {id:'w414733200',name:'申报馆',aliases:["申报馆大楼","申报大楼","Shun Pao Building","The Press","汉口路309号"],
   address:'汉口路309号',height:24.18,facadeNormal:[0.565,0.825],year:1918,build:shenbao,farColor:0xb6a595,
   refs:[
     "https://sh.people.com.cn/n2/2025/0109/c350122-41103232.html",
     "https://m.thepaper.cn/newsDetail_forward_29844497",
     "https://finance.sina.com.cn/jjxw/2025-01-05/doc-inecxuqp2458355.shtml"
    ]},
  {id:'w445860578',name:'上海来福士广场办公楼',aliases:["来福士广场","Raffles City Shanghai","西藏中路268号","上海来福士"],
   address:'西藏中路268号',height:222,facadeNormal:[-0.85,0.527],year:2003,build:raffles,heightSource:'osm_height',yearKind:'开业',farColor:0x69969e,
   refs:[
     "https://www.capitaland.com/cn/zh/lease/offices-listing/rafflescityshanghai-copy-copy.html",
     "https://www.hplfsgc.cn/index.html",
     "https://www.sh-laifushi.cn/",
     "https://www.bangonglouchuzu.com/huangpu/173.html"
    ]},
  {id:'w495108006',name:'中国大戏院',aliases:["中国大戏院大剧场","Great Theatre of China","牛庄路704号","牛庄路700号"],
   address:'牛庄路704号',height:24.08,facadeNormal:[0.38,-0.925],year:1930,build:chinaTheatre,farColor:0x8f5c46,
   refs:[
     "https://www.shobserver.cn/wx/detail.do?id=89524",
     "https://sh.people.com.cn/n2/2022/1201/c350122-40216707.html",
     "https://news.sina.com.cn/o/2018-05-16/doc-iharvfhu0693011.shtml",
     "https://u.osu.edu/mclc/2018/05/26/historic-shanghai-theater-makes-a-comeback/"
    ]},
  {id:'w40324703',name:'上海当代艺术馆（人民公园馆址）',aliases:["上海当代艺术馆","MoCA Shanghai","人民公园玻璃温室","南京西路231号"],
   address:'南京西路231号人民公园内',height:15.19,facadeNormal:[0.59,-0.807],year:2005,build:greenhouse,yearKind:'设馆',farColor:0x608481,
   refs:[
     "https://www.meet-in-shanghai.net/cn/guide/unlock-the-art-gallery-museum-hidden-in-shencheng-park-269193/",
     "https://sh.people.com.cn/n2/2024/1105/c134768-41032176.html",
     "https://www.mutualart.com/Organization/MoCA-Shanghai/29E070FCBE283848",
     "https://www.synotrip.com/shanghai-china/lisa-zhang/mocashanghai-museum-contemporary-art"
    ]},
  {id:'w39763847',name:'上海城市规划展示馆',aliases:["城市规划馆","Shanghai Urban Planning Exhibition Center","人民大道100号"],
   address:'人民大道100号',height:43.3,facadeNormal:[0.605,-0.797],year:2000,build:exhibition,heightSource:'documented',yearKind:'开馆',farColor:0xc3c7c5,
   refs:[
     "https://ghzyj.sh.gov.cn/zsdw/20191102/0032-357216.html",
     "https://www.yunguanvr.com/alliance/",
     "https://www.jfdaily.com/sgh/detail?id=672262",
     "https://www.whb.cn/zhuzhan/cs/20200225/328085.html"
    ]},
  {id:'w868525509',name:'上海天蟾逸夫舞台',aliases:["天蟾逸夫舞台","天蟾舞台","大新舞台","Tianchan Yifu Theatre","福州路701号"],
   address:'福州路701号',height:22.565,facadeNormal:[0.364,0.931],year:1926,build:tianchan,yearKind:'开台',farColor:0xc9b79f,
   refs:[
     "https://whlyj.sh.gov.cn/wlyw/20220926/89dd4412004141479ebd670585beaa03.html",
     "https://sh.people.com.cn/n2/2021/0115/c350122-34531044.html",
     "https://sghexport.shobserver.com/html/baijiahao/2022/02/03/651123.html",
     "https://whlyj.sh.gov.cn/gqfc/20250905/32ad6ff65a6345848f5429782d2a8959.html",
     "https://www.whb.cn/zhuzhan/xinwen/20180131/188245.html"
    ]},
  {id:'w414733191',name:'黄浦剧场',aliases:["金城大戏院","Huangpu Theatre","北京东路780号"],
   address:'北京东路780号',height:19.68,facadeNormal:[-0.3,-0.954],year:1933,build:huangpuTheatre,yearKind:'始建',farColor:0xcdb181,
   refs:[
     "https://data.library.sh.cn/entity/theater/ndyxyk107xfx2ulp",
     "https://english.shanghai.gov.cn/en-CultureHeritage/20250527/5410d7cbc8624b97998cafa531929582.html",
     "https://m.sohu.com/a/517262547_101437",
     "https://you.ctrip.com/sight/shanghai2/110647.html"
    ]},
  {id:'w161090899',name:'上海博物馆（人民广场馆）',aliases:["上海博物馆","上海博物馆人民广场馆","Shanghai Museum","人民大道201号"],
   address:'人民大道201号',height:29.5,facadeNormal:[0.601,-0.799],year:1996,build:museum,yearKind:'开馆',farColor:0xc7b294,
   refs:[
     "https://www.siadr.com/projectdetails/5d9f3867e4d1cc030e241f1c/",
     "https://www.shanghaimuseum.net/resource/museum_files/resource_files/20150521/b4d46165-dbee-49f4-83b1-e7639018f6be.pdf#page=47",
     "https://museum.njucm.edu.cn/2023/1206/c6300a119265/page.htm",
     "https://www.citynewsservice.cn/articles/hai-streets-a-heritage-rich-stroll-from-peoples-square-to-the-bund-amyy856m"
    ]},
  {id:'w178801539',name:'人民大厦（上海市人民政府）',aliases:["上海市人民政府","上海市政府大楼","上海人民大厦","People's Mansion","人民大道200号"],
   address:'人民大道200号',height:72.5,facadeNormal:[0.611,-0.792],year:1995,build:government,yearKind:'启用',farColor:0xc0bfb9,
   refs:[
     "https://www.siadr.com/projectdetails/5d9ee89ee4d1cc030e241efe/",
     "https://zjw.sh.gov.cn/cmsres/a2/a226ccd1eb564d9186e91d0df1a936cf/b4403a105f37f06f6cb75deef1e52dee.pdf#page=59",
     "https://companies.caixin.com/2023-04-25/102032071.html",
     "https://4travel.jp/travelogue/11199322",
     "https://zh.wikipedia.org/wiki/%E4%BA%BA%E6%B0%91%E5%A4%A7%E5%8E%A6_%28%E4%B8%8A%E6%B5%B7%29"
    ]},
  {id:'w369238007',name:'上海大世界',aliases:["大世界","大世界游乐场","上海大世界游乐场","Great World","西藏南路1号"],
   address:'西藏南路1号',height:55,facadeNormal:[-0.94,0.342],year:1928,build:greatWorld,yearKind:'改建',extraIds:['w1197556192'],farColor:0xbda37f,
   refs:[
     "https://paper.xinmin.cn/html/xmwb/2024-08-13/16/190663.html",
     "https://m.thepaper.cn/detail/33096566",
     "https://www.shanghai.gov.cn/nw31406/20200820/0001-31406_1216017.html",
     "https://www.culture-shock-shanghai.com/blog/shanghai-s-unique-constructions-the-great-world",
     "https://news.sina.com.cn/o/2019-02-15/doc-ihrfqzka5948815.shtml"
    ]},
  {id:'w133465370',name:'上海音乐厅',aliases:["凯迪拉克·上海音乐厅","南京大戏院","Shanghai Concert Hall","延安东路523号"],
   address:'延安东路523号',height:22.93,facadeNormal:[-0.623,0.782],year:1930,build:concertHall,farColor:0xcbbda8,
   refs:[
     "https://english.shanghai.gov.cn/en-Theaters/20231207/2124d001594945bc8cf9b779e0461d11.html",
     "https://sghexport.shobserver.com/html/baijiahao/2020/09/07/258016.html",
     "https://www.archdaily.cn/cn/959348/shang-hai-yin-le-ting-xiu-shan-gong-cheng-tong-ji-da-xue-jian-zhu-she-ji-yan-jiu-yuan",
     "https://www.thepaper.cn/newsDetail_forward_26747796",
     "https://www.sohu.com/a/767284226_121123808"
    ]},
])
