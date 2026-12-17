// Century Square, viewed north from the gold band. The architectural order here
// comes from the roofline photographs, not the nearest (often offset) shop pins.
// Local x,z coordinates are east/south; all shared-wall returns follow the OSM way.
import { BRICK, GEM, GLASS, LAMP, LIGHT, METAL, PUNCHED, ROOF, SCREEN, TILE, TIMBER,
  WALL, local, mix, TAU } from '../city25/fabric.js'

const { cos, sin, PI } = Math
const stone = 0xe1d1b7, cream = 0xf3e5cd, bronze = 0x937656, dark = 0x333539
const zinc = 0x778085, milk = 0xeeeae0, copper = 0x967061, ink = 0x1a222c
const glass = 0x415966, gold = 0xffd38a, burgundy = 0x792733, grade = .135
const count = (n, f) => { for (let i = 0; i < n; ++i) f(i) }
const row = (n, w, f, x = 0) => count(n, i => f(x + ((i + .5) / n - .5) * w, i))
const edge = (A,q,i,f) => A.edge(q[i],q[(i+1)%q.length],f)
const corners = (A,q,ids,f) => ids.forEach(i => edge(A,q,i,w=>f(w,i)))
const pair = f => { f(-1); f(1) }
const band = (A,w,y,h,d,c,k=0) => A.box(0,d*.43,w,d*1.14,y,h,c,k)
const sill = (A,w,y,d,c) => {
  band(A,w,y-.20,y-.06,d*.71,c)
  band(A,w,y-.06,y+.075,d,c)
  A.detail(()=>band(A,w,y-.24,y-.2,d*.58,bronze,METAL))
}
// The wall and roof use the exact polygon, including concavities. Back-of-house
// windows are shader cutouts. Front windows are separate, framed reveals below.
function fabric(A,q,h,front,tone,roof=0x817975,pitch=4.05,bay=3.4) {
  A.prism(q,grade,h,tone,BRICK,4,grade,1.75,roof)
  A.walls(q,(w,i)=>{
    if (!front.includes(i) && w>5 && h>9)
      A.panel(0,.018,w-.33,3.85,h-1.06,tone,PUNCHED,bay,pitch)
    A.box(0,-.035,w+.09,.21,h-.16,h+.31,tone,TILE)
    A.detail(()=>A.box(0,-.036,w+.1,.25,h+.31,h+.373,zinc,METAL))
  })
}
function sash(A,x,w,y,h,s=bronze,pane=glass,lights=2,z=.07) {
  A.panel(x,z,w,y,h,pane,WALL,w/lights,h-y)
  A.detail(()=>{
    pair(t=>A.box(x+t*w*.5,z+.06,.115,.19,y-.07,h+.085,s,METAL))
    A.box(x,z+.045,w+.16,.16,h-.027,h+.087,s,METAL)
    A.box(x,z+.06,w+.24,.26,y-.119,y+.019,s)
    A.panel(x,z+.09,w,y+(h-y)*.707,y+(h-y)*.707+.065,s,METAL)
    for(let j=1;j<lights;j++) A.panel(x+w*(j/lights-.5),z+.086,.06,y,h,s,METAL)
  })
}
function shop(A,x,w,h,n,frame,pane=glass,z=.04,display=0) {
  A.panel(x,z,w,.21,h,pane,WALL,w/n,h)
  A.box(x,z+.1,w+.03,.22,grade,.33,frame)
  A.box(x,z+.1,w+.03,.22,h-.21,h,frame)
  row(n+1,w+w/n,(u)=>A.box(u,z+.113,.133,.246,.24,h-.11,frame,METAL),x)
  A.detail(()=>{
    A.panel(x,z+.102,w,h-.92,h-.82,frame,METAL)
    row(n,w,(u,i)=>{
      A.panel(u,z+.115,w/n*.91,h-.61,h-.538,gold,LIGHT)
      if (i===Math.floor(n/2)) {
        A.box(u,z+.089,.067,.137,.26,h-.9,frame,METAL)
        pair(s=>A.box(u+s*.115,z+.21,.041,.04,1.05,1.85,gold,METAL))
      } else {
        A.panel(u,z+.061,w/n*.9,.38,.83,i%2?dark:bronze)
        A.panel(u,z+.064,w/n*.81,.83,.874,cream,LIGHT)
        if(display) showcase(A,u,w/n*.756,h,z+.078,display,i)
      }
    },x)
  })
}
function showcase(A,x,w,h,z,kind,i) {
  const y=h-.99
  if (kind===1) {
    // Backlit shelves and stacks of gift boxes. The opaque window surface is
    // a dark recess; the door remains clear, with no interior collision.
    for (let t=0;t<3;t++) {
      const v=.95+t*(y-1.01)/3
      A.panel(x,z,w,v,v+.067,0xf8c080,LIGHT)
      row(4,w,(u,j)=>{
        const c=[0xb14d3a,0xb38e49,0x425d56,0x986444][(i+j+t*3)%4]
        const a=w*.206
        A.panel(u,z+.009,a,v+.09,v+.38,c)
        A.panel(u,z+.018,a,v+.31,v+.352,gold,METAL)
        A.panel(u,z+.024,a*.15,v+.1,v+.364,cream)
      },x)
    }
  } else if (kind===2) {
    const a=Math.min(w*.38,.64),v=y-.45
    A.panel(x,z,w*.89,v+.19,v+.236,bronze,METAL)
    pair(t=>A.bar([x,v+.13,z],[x+t*a*.79,v-.14,z],.025,gold,METAL))
    const c=[0xab9884,0xbc7055,0x9daeb8,0x6b756d][i%4]
    A.face(c,TIMBER,[[x-a*.48,v,z+.02],[x+a*.48,v,z+.02],[x+a*.65,v-1.12,z+.02],[x-a*.65,v-1.12,z+.02]])
    pair(t=>A.face(c,0,[[x+t*a*.43,v,z+.035],[x+t*a*.83,v-.175,z+.035],[x+t*a,v-.59,z+.035],[x+t*a*.5,v-.47,z+.035]]))
    A.panel(x,z+.064,.032,v-1.06,v-.1,cream)
  } else {
    const a=Math.min(w*.43,.71)
    A.panel(x,z,w*.87,.94,1.12,0xb29873,METAL)
    A.face(0xe3d9c6,0,[[x-.44*a,1.12,z+.01],[x+.44*a,1.12,z+.01],[x+.7*a,1.86,z+.01],[x-.7*a,1.86,z+.01]])
    pair(t=>A.bar([x+t*a*.59,1.84,z+.021],[x,1.43,z+.022],.03,gold,LIGHT))
    disk(A,x,1.43,z+.038,.055,.074,gold,LIGHT,8)
  }
}
function arch(A,x,w,y,h,r,color,trim,z=.14,depth=.13,n=14) {
  const spring=h-r
  A.panel(x,z,w,y,spring,color)
  const point = (t,off,d)=>[x+(w*.5+off)*cos(t),spring+(r+off)*sin(t),d]
  count(n,i=>{
    const a=PI*i/n,b=PI*(i+1)/n
    A.face(color,0,[[x,spring,z],point(a,0,z),point(b,0,z)])
    A.face(trim,0,[point(a,0,z),point(a,0,z+depth),point(b,0,z+depth),point(b,0,z)])
    A.face(trim,0,[point(a,0,z+depth),point(a,.21,z+depth),point(b,.21,z+depth),point(b,0,z+depth)])
  })
  pair(s=>A.box(x+s*(w*.5+.105),z+depth*.5,.21,depth,y,spring,trim))
}
// Shallow water-tank plinths, braced in the roofs' own reference frames.
function plant(A,x,z,w,d,y,h,n) {
  A.box(x,z,w,d,y,y+h,zinc,METAL)
  A.box(x,z,w+.1,d+.11,y+h,y+h+.11,0xa7a9a5)
  A.detail(()=>row(n,w-.2,u=>{
    const r=Math.min((w-.25)/n,d)*.32
    A.cyl(u,z,r,y+h+.11,y+h+.235,dark,0,10)
    A.cyl(u,z,r*.27,y+h+.235,y+h+.273,zinc,METAL,7)
    count(4,j=>A.frame(u,z,j*PI/4,()=>A.box(0,0,r*1.93,.051,y+h+.235,y+h+.253,0xa9afb1)))
  },x))
}
function border(A,x,z,w,y,h,c,b=.16) {
  pair(s=>A.box(x+s*w*.5,z,b,b,y,h,c,METAL))
  for(const v of [y,h])A.box(x,z,w+b,b,v-b*.5,v+b*.5,c,METAL)
}
// A billboard is part of the building; no borrowed photo texture or online media.
// Colour fields, cut-paper discs and optical rings wrap round the actual screen.
function disk(A,x,y,z,w,h,c,k=LIGHT,n=24) {
  count(n,i=>{
    const a=TAU*i/n,b=TAU*(i+1)/n
    A.face(c,k,[[x,y,z],[x+cos(a)*w,y+sin(a)*h,z],[x+cos(b)*w,y+sin(b)*h,z]])
  })
}
function strip(A,z,w,y,h,c,p=.08) {
  A.box(0,z,w,p,y,h,c,METAL)
  A.panel(0,z+p*.5+.01,w-.035,y+.025,h-.025,c,LAMP)
}

// 626–636: three doors and a deep cut corner, not a single pastry shop.
// Stone portico turns to Middle Zhejiang Road. Top two storeys have different
// bay heights. The marketed atrium is read from above through a ribbed lantern.
function springArcade(A,r) {
  const q=local(r)
  const ivory=0xe3cfb7
  fabric(A,q,24.06,[9,0,1,2],ivory,0x99918b)
  corners(A,q,[9,0,1,2],(w,i)=>{
    const n=({9:4,0:1,1:1,2:6})[i], bay=w/n
    const cut=i===1
    band(A,w,4.37,6.18,.7,ivory,TILE)
    for(const h of [4.38,6.18,19.92,20.4,23.92])sill(A,w+.11,h,h===20.4?.7:.49,h===19.92?bronze:stone)
    row(n,w,(x,j)=>{
      shop(A,x,bay-.61,4.31,cut?5:3,0x7d674e,0x445452,.04,1)
      const clear=cut?bay*.64:bay*.57
      if(cut) {
        arch(A,x,clear,6.25,17.52,3.24,0x373f46,stone,.084,.26,18)
        A.sign('沈大成',.066,.744,6.41,4.318,6.08,0x775230)
        A.sign('沈大成',0,.765,6.41,4.38,6.14,0xffd476)
        A.detail(()=>{
          // Black perforated panel inside the arched surround.
          row(22,clear-.2,u=>A.panel(u,.112,.045,6.28,14.17,0x665f56,METAL))
          row(7,w-1.15,u=>A.box(u,.40,.14,.14,4.211,4.24,gold,LIGHT))
        })
      } else {
        A.panel(x,.037,clear+.39,6.42,17.35,0x87776b)
        sash(A,x,clear,6.66,17.1,0x826f5e,0x405661,2,.124)
        A.box(x,.22,clear+.42,.39,14.93,15.47,stone,TILE)
        A.detail(()=>{
          A.box(x,.32,clear+.65,.31,14.85,15.08,cream)
          row(7,clear+.04,u=>A.box(u,.28,.083,.095,6.38,7.14,stone),x)
          A.box(x,.27,clear+.22,.15,7.11,7.19,cream)
        })
      }
      sash(A,x,clear,18.13,19.62,stone,glass,cut?5:2)
      sash(A,x,clear,21.19,23.41,stone,0x5c7275,cut?5:2)
      const left=x-bay*.5+.23
      A.box(left,.138,.58,.48,grade,19.86,ivory,TILE)
      A.box(left,.22,.83,.52,17.43,17.85,cream)
      A.detail(()=>{
        pair(t=>A.box(left+t*.17,.401,.061,.076,6.57,17.39,cream))
        row(3,.62,u=>A.box(u,.421,.09,.15,17.18,17.48,stone),left)
        A.box(left,.18,.7,.49,.22,1.18,0xbda995,TILE)
        A.box(left,.42,.19,.116,4.13,4.332,cream,LIGHT)
      })
      if (i===2 && j!==0) A.panel(x,.268,bay*.8,3.33,4.11,j%2?0x795032:0x914d36,TIMBER)
    })
    if(i===9){
      A.sign('三阳南货',-w*.18+.056,.73,8.02,4.56,5.93,bronze)
      A.sign('三阳南货',-w*.18,.759,8.02,4.61,5.98,gold)
      A.sign('626',w*.36,.762,2.33,4.72,5.87,bronze)
    }
    if (i===2) A.sign('沈大成',w*.31,.758,5.58,4.59,5.93,gold)
    if (i===0) A.sign('糕团',0,.761,2.87,4.79,5.88,gold)
    A.detail(()=>row(Math.max(2,Math.floor(w/.79)),w-.44,x=>A.box(x,.34,.274,.25,19.57,19.8,cream)))
  })
  A.frame(-2.1,10.1,.24,()=>{
    A.box(0,0,12.2,9.6,24.06,24.44,bronze,METAL)
    count(8,i=>{
      const a=i*PI/8,b=(i+1)*PI/8
      const p=(t,z)=>[5.82*cos(t),24.44+1.75*sin(t),z]
      A.face(0x89aaad,GEM,[p(a,4.57),p(b,4.57),p(b,-4.57),p(a,-4.57)])
      A.detail(()=>row(6,10.2,z=>A.bar(p(a,z),p(b,z),.066,cream)))
    })
    pair(s=>count(8,i=>A.face(0x79999b,0,[[0,24.44,s*4.57],...([i,i+1].map(j=>[5.82*cos(j*PI/8),24.44+1.75*sin(j*PI/8),s*4.57]))])))
  })
  A.frame(-6.1,-12.5,.26,()=>{
    A.box(0,0,15.1,5.65,24.06,26.24,0xac9e90,TILE)
    plant(A,12,0,6.1,3.66,24.06,1.73,2)
    A.detail(()=>row(15,14.14,x=>A.panel(x,2.86,.43,24.43,25.85,0x5f5d58,METAL)))
  })
}

// 616 • DUTS: cream orthogonal frame across the blind facade, stepped recess
// over the dispensary, glazed capsule on the right. Local commercial artwork
// intentionally replaced by a pharmacy wayfinding band.
function dispensary(A,r) {
  const q=local(r)
  fabric(A,q,29.34,[0,1],0xc7cbc9,0x857f7a)
  edge(A,q,0,w=>{
    const b=w/8
    shop(A,0,w-.36,4.24,9,dark,0x3c5055,.04,1)
    A.box(0,.56,w+.12,1.34,4.23,4.59,milk,METAL)
    A.box(0,.29,w,.84,4.59,9.84,0x8c382e,METAL)
    A.panel(0,.732,w-.16,4.68,9.74,0xad342a,LAMP)
    A.sign('上海市第一医药商店',.17,.789,w*.65,6.61,8.91,milk)
    A.sign('SHANGHAI  No. 1   DISPENSARY',.15,.794,w*.49,5.28,6.53,cream)
    pair(t=>{
      const x=t*w*.417
      disk(A,x,7.2,.784,1.59,1.59,milk)
      A.panel(x,.814,2.13,6.88,7.52,0xd2472c,LAMP)
      A.panel(x,.817,.64,6.14,8.26,0xd2472c,LAMP)
    })
    A.panel(0,.052,w,9.85,29.26,0x8ac6ae,WALL,b,3.91)
    row(8,w,(x,i)=>{
      const start=i===7?3:i<2?2:i<5?1:0
      const y=13.57+start*3.89
      A.box(x-b*.5+.107,.162,.214,.76,y-.08,29.49,milk,TILE)
      for(let j=start;j<4;j++) {
        const lo=13.57+j*3.89
        A.box(x,.143,b-.22,.339,lo+.21,lo+3.87,0xd4cabe,TILE)
        A.box(x,.213,b,.71,lo,lo+.26,milk)
        A.detail(()=>{
          A.panel(x,.327,b-.25,lo+.25,lo+.54,0x9b938a,METAL)
          A.box(x,.371,b-.23,.107,lo+.54,lo+.615,cream,METAL)
        })
      }
    })
    // Stacked cylindrical window strip; only the exposed semicircle projects.
    const v=(a,Y)=>[w*.5-b*.5+cos(a)*b*.47,Y,.083+sin(a)*.92]
    count(9,j=>{
      const a=j*PI/9,c=(j+1)*PI/9
      A.face(0x69919f,GLASS,[v(a,10),v(c,10),v(c,25.2),v(a,25.2)],[0,0,1,0,1,4,0,4])
      count(4,l=>{
        const y=13.39+3.88*l
        A.face(milk,0,[v(a,y),v(c,y),v(c,y+.437),v(a,y+.437)])
        A.detail(()=>A.bar(v(a,y+.03),v(c,y+.03),.063,zinc,METAL))
      })
    })
    A.sign('第一医药',-w*.155,.18,w*.322,10.2,12.9,cream)
    sill(A,w+.03,29.19,.62,milk)
    A.detail(()=>row(12,w-.15,x=>A.cyl(x,1,.129,4.17,4.24,cream,LIGHT,7)))
  })
  edge(A,q,1,w=>{
    shop(A,0,w-.25,4.26,2,dark)
    A.box(0,.192,w,.49,4.5,9.86,0xb83332,LAMP)
    A.panel(0,.178,w,9.94,18.6,0x80a898,GLASS,w*.5,2.93)
  })
  A.frame(.61,8.45,.25,()=>{
    A.box(0,0,16.75,11.5,29.34,29.64,zinc,METAL)
    A.box(0,0,16.31,11.16,29.64,29.81,0x5d777e,GEM,2.23,1.42)
    row(11,17.38,x=>A.box(x,0,.078,11.26,29.81,29.92,0xc9caca))
    A.detail(()=>row(7,12.6,z=>A.box(0,z,16.5,.089,29.82,29.935,0xafb6b2)))
    plant(A,1,-16,9.1,3.69,29.34,1.81,3)
    plant(A,-6,-20,4,3.42,29.34,1.48,2)
  })
}

// The masonry portal and the taller perpendicular office slab are on the
// same outline at 592. Neither is the narrow studio/flagship to its east.
function fashionCourt(A,r) {
  const q=local(r)
  fabric(A,q,21.47,[4,3],0xbcad9f,0x777068)
  edge(A,q,4,w=>{
    shop(A,0,w-.63,5.17,8,0x534639,0x484646,.04,2)
    A.box(0,.8,w,1.87,5.12,6.84,milk,TILE)
    A.box(0,1.69,w+.1,.156,5.13,5.26,0xe9ddc0,LIGHT)
    A.sign('ZARA',0,1.785,6.14,5.34,6.77,dark)
    pair(s=>{
      const x=s*w*.34
      A.box(x,.068,w*.268,.51,6.84,21.37,0x9b8975,TILE)
      arch(A,x,w*.212,7,20,1.5,0xe0cba5,stone,.365,.22)
      A.panel(x,.432,w*.188,7.08,18.4,0xd6bf93,LIGHT)
      A.detail(()=>{
        row(11,w*.197,u=>A.panel(u,.481,.09,7.01,18.32,0xf3deb5,METAL),x)
        row(5,w*.209,u=>A.cyl(u,.542,.119,6.91,6.997,gold,LIGHT,7),x)
      })
    })
    const b=w*.358
    A.panel(0,.024,b,6.84,21.47,ink,WALL,1.67,4.88)
    A.box(0,-1.83,b,4.22,21.47,29.74,0xc6b092,TILE)
    A.panel(0,.32,b*.66,21.54,28.26,0x393838,WALL,1.18,3.39)
    pair(s=>{
      A.box(s*b*.451,.43,b*.167,1.42,6.84,29.33,0xd5be9f,TILE)
      A.box(s*b*.337,.6,.31,.81,6.84,28.47,bronze,METAL)
      A.detail(()=>row(5,b*.117,x=>A.box(x,1.156,.065,.14,7.11,28.77,0xe3ccae),s*b*.451))
    })
    A.box(0,.37,.92,.95,6.87,28.15,0xbfaa91,TILE)
    for(const y of [21.14,28.41,29.61])sill(A,b+.94,y,1.42,stone)
    A.detail(()=>row(13,b+.47,x=>A.box(x,.982,.21,.62,29.01,29.43,bronze)))
    A.frame(.2,-15.77,0,()=>{
      A.box(0,0,7.97,23.47,21.47,21.61,zinc,METAL)
      row(11,8.52,x=>A.box(x,0,.074,23.37,21.61,21.7,0xaaa699))
    })
  })
  A.frame(-5,-12.94,.236,()=>{
    const w=24.3
    A.box(0,0,w,13.12,21.47,39.43,0xc2b9a9,PUNCHED,3.58,3.18)
    A.box(0,6.65,w,.25,21.47,39.43,0xc7bfaf,TILE)
    row(6,w-.97,x=>{
      count(5,j=>sash(A,x,3.23,21.96+j*3.48,24.37+j*3.48,0xb6aa95,0x405956,2,6.81))
    })
    A.box(0,0,w+.24,13.32,39.43,39.73,stone)
    A.box(-8.24,-.4,5.86,10.52,39.73,42.32,0xbfb5a5,PUNCHED,2.53,2.01)
    plant(A,3.9,-2.49,9.33,3.15,39.73,1.59,3)
    A.detail(()=>row(10,w-.57,x=>A.box(x,6.11,.093,.098,39.73,40.41,zinc)))
  })
}

function silkStudio(A,r) {
  const q=local(r)
  fabric(A,q,22.71,[2],0xb6b4ad,0x746e69)
  edge(A,q,2,w=>{
    shop(A,0,w-.33,4.92,4,dark,glass,.04,2)
    A.box(0,.047,w,.233,4.92,20.69,0xaaa19a,TILE)
    A.panel(0,.191,w-.78,5.39,19.88,0x3c4a50,WALL,w/4,3.61)
    count(4,j=>{
      const h=5.48+j*3.6
      A.box(0,.35,w-.46,.64,h,h+.5,stone,TILE)
      A.detail(()=>row(4,w-.44,x=>A.box(x,.604,w*.225,.124,h+.39,h+.51,cream,LIGHT)))
    })
    row(5,w*1.19,x=>A.box(x,.325,.39,.754,4.91,20.68,0xd1c8ba,TILE))
    A.box(0,.256,w,.635,20.19,23.87,milk,TILE)
    A.sign('LILY',0,.604,w*.54,21.21,23.47,dark)
    A.sign('商务时装',0,.609,w*.391,20.29,21.23,dark)
    A.box(0,.47,w,1.194,4.62,4.98,0xdad2c7,METAL)
    A.box(0,.64,w,.412,3.83,4.63,0x292d32,METAL)
    A.sign('LILY',0,.92,3.26,3.84,4.62,milk)
    // Blue vertical silk-company sign, bracketed at three levels.
    A.frame(-w*.43,1.79,.045,()=>{
      A.box(0,0,2.1,.286,5.17,20.25,0x2e4367,LAMP)
      for(const h of [5.55,12.39,19.9])A.box(0,-.81,.18,1.63,h,h+.21,zinc,METAL)
      Array.from('丝绸商厦').forEach((ch,i)=>A.sign(ch,0,.166,1.52,16.86-i*3.28,19.09-i*3.28,milk))
    })
    A.detail(()=>{
      row(6,w*.97,x=>A.box(x,.94,.55,.16,4.58,4.61,gold,LIGHT))
      row(8,w*.96,x=>A.bar([x,22.98,-.2],[x,22.71,-3.44],.075,zinc,METAL))
    })
  })
  A.frame(-1,-6,.185,()=>{
    A.box(0,0,9.8,14.87,22.71,23.61,0xb2afa5,PUNCHED)
    plant(A,0,-10.42,7.24,3.16,22.71,1.38,3)
    A.detail(()=>row(9,9.51,x=>A.box(x,0,.064,14.84,23.61,23.72,0x7f7c76,METAL)))
  })
}

// 558's western neighbour: silver rainscreen, a five-axis staggered shop
// elevation and two exposed round rooftop tanks. No window preset on front.
function sunshine(A,r) {
  const q=local(r),silver=0xbfc4ce
  fabric(A,q,22.46,[5],0x9c9b96,0x6e706f)
  edge(A,q,5,w=>{
    const step=w/5
    A.box(0,.19,w,.52,grade,22.59,silver,TILE)
    row(5,w,(x,i)=>{
      const c=i===2?0x394052:i%2?0xcdd0d1:0xabafb9
      A.box(x,.39,step-.16,.286,5.37,22.44,c,METAL)
      shop(A,x,step-.26,5.38,2,ink,i%2?0x375764:0x53535a,.554,2)
      count(4,j=>{
        const low=5.66+j*4.08+(i%2?.46:0)
        const high=low+(i===2?2.74:i%2?3.08:2.11)
        sash(A,x,step*.8,low,high,0xb7baca,0x395264,2,.552)
        if(i===2&&j===1)A.sign('FILA',x,.87,step*.77,low+.9,high-.43,0xff9c7e)
      })
      pair(t=>A.box(x+t*(step*.5-.081),.432,.137,.648,grade,22.56,0xe2e4e7,METAL))
      A.detail(()=>{
        pair(t=>A.box(x+t*(step*.5-.081),.759,.042,.053,.65,21.81,i%2?0xadcad8:0xe3d0ba,LAMP))
        row(4,step-.43,u=>A.box(u,.573,.08,.08,4.13,4.91,zinc,METAL),x)
      })
    })
    A.box(0,.12,w+.13,1.49,22.47,26.57,0x3c3d40,METAL)
    A.sign('FILA',0,.913,w*.647,22.87,26.33,milk)
    A.panel(-3.87,.94,3.08,25.69,26.06,0xe05142,LAMP)
    A.box(0,1.01,w*.45,.94,5.21,5.54,zinc,METAL)
    A.detail(()=>row(10,w-.76,x=>{
      A.bar([x,25.82,-.52],[x,22.46,-4.16],.071,zinc,METAL)
      A.bar([x,22.49,-.42],[x,25.82,-.42],.062,zinc,METAL)
    }))
  })
  A.frame(.75,5.6,.172,()=>{
    pair(t=>{
      const x=t*3.52
      A.cyl(x,0,2.32,22.46,24.87,0xb2946b,METAL,14)
      A.cyl(x,0,2.43,24.87,25.46,0xcda878,METAL,14,.53)
      A.cyl(x,0,.53,25.46,25.83,zinc,METAL,10)
      A.detail(()=>{
        for(const y of [22.91,24.23]) A.cyl(x,0,2.37,y,y+.117,bronze,METAL,14,2.37,false)
        count(14,i=>A.frame(x,0,i*TAU/14,()=>A.bar([0,24.91,2.31],[0,25.49,.51],.038,bronze,METAL)))
      })
    })
    plant(A,0,6.55,11,3.72,22.46,1.25,4)
    A.box(-1,-13,10.5,4.25,22.46,24.16,0x908b83,TILE)
  })
}

// 558: deep blue double-height collector's display, folded metal soffit,
// inset stage terrace, lightbox and glazed retractable roof. No character art.
function touristHall(A,r) {
  const q=local(r),blue=0x1b3978,frame=0xe1d4c3
  fabric(A,q,25.04,[2],0xc6b7ac,0x968981)
  edge(A,q,2,w=>{
    const a=w*.55,x=-w*.166
    A.panel(0,.049,w-.21,grade,11.51,0x333441,WALL,2.15,5.49)
    A.box(x,.34,a,.61,.17,10.18,blue,TILE)
    A.panel(x,.658,a-.43,.42,9.94,blue,LAMP)
    A.panel(x,.685,a*.87,1.14,7.85,0x234051,WALL,3.22,5.49)
    shop(A,x+a*.214,a*.322,3.67,3,cream,0x344458,.721)
    A.box(x-a*.119,.87,a*.689,.49,7.45,9.56,0x952e27,METAL)
    A.sign('TOP TOY',x-a*.119,1.151,a*.625,7.67,9.34,0xffe9c7)
    border(A,x,.73,a-.46,.48,9.93,0x95c7d7,.09)
    // Clockwork display in the glazed shopfront. Layered discs are an
    // original graphic and avoid persistent photograph/animation downloads.
    for(const [u,v,s] of [[-.345,3.62,1.71],[-.213,5.62,1.26],[-.04,3,1.45]]){
      const U=x+u*a
      disk(A,U,v,.722,s,s,0xbe682a)
      disk(A,U,v,.761,s*.64,s*.64,0xf7b84d)
      disk(A,U,v,.794,s*.37,s*.37,0x294777)
      A.detail(()=>count(8,j=>disk(A,U+s*.825*cos(j*PI/4),v+s*.825*sin(j*PI/4),.754,.13,.13,gold,LIGHT,8)))
    }
    A.detail(()=>{
      pair(t=>count(11,j=>disk(A,x+t*(a*.5-.51),1.04+.78*j,.826,.103,.119,gold,LIGHT,8)))
      count(8,j=>{
        const l=x+a*.5+.16+j*.98
        const z=j%2?.94:.15,z2=1.09-z
        A.face(j%2?0x535154:0x9e9b92,METAL,[[l,5.2,z],[l+.98,5.2,z2],[l+.98,10.36,z2],[l,10.36,z]])
      })
    })
    pair(t=>A.box(t*(w*.5-.62),.434,1.19,1.15,grade,26.49,frame,TILE))
    A.box(0,.342,w-.18,1.1,10.19,10.57,bronze,METAL)
    A.box(0,.38,w-.78,.758,10.57,11.45,0x673238,TIMBER)
    A.detail(()=>row(63,w-2.6,(x,i)=>A.box(x,.8,.34,.36,10.84,11.45+.148*cos(i*.73),i%2?0x943a4d:0x673747)))
    A.box(0,.324,w-2.04,1.02,11.53,25.82,dark,METAL)
    A.panel(0,.856,w-3.41,12.14,25.24,0x952e51,LAMP)
    const pattern=[[-7.34,21.14,1.96,2.88],[-3.75,16.09,3.18,1.68],[-.4,20.37,1.61,1.81],[3.65,22.37,1.9,1.9],[6.8,16.32,3.49,2.48],[6.06,20.55,2.14,1.31]]
    pattern.forEach(([x,y,a,b],i)=>{
      // Raised resin type: progressively shifted highlights and a matching
      // bevel across the aperture. This unbranded ad is deliberately static.
      const t=.867+i*.023
      const steps=[0x681332,0xad3343,0xd9495c,0xef6d71,0xff9891]
      const n=20, offset=j=>[x-j*.104,y+j*.126,t+j*.0034]
      const oval=(u,j,rad)=>{
        const [X,Y,Z]=offset(j),angle=TAU*u/n
        return [X+cos(angle)*a*rad,Y+sin(angle)*b*rad,Z]
      }
      count(n,u=>{
        count(4,j=>A.face(steps[j],LIGHT,[oval(u,j,1),oval(u+1,j,1),oval(u+1,j+1,1),oval(u,j+1,1)]))
        A.face(u<9?0xffa79e:0xf48077,LIGHT,[oval(u,4,1),oval(u+1,4,1),oval(u+1,4,.67),oval(u,4,.67)])
        A.face(0xeb5a57,LIGHT,[oval(u,4,.67),oval(u+1,4,.67),oval(u+1,4,.46),oval(u,4,.46)])
        A.face(0x791c43,LIGHT,[oval(u,4,.46),oval(u+1,4,.46),offset(4)])
      })
    })
    A.sign('TOP TOY',-6.94,1.054,5.32,12.78,13.84,0xffe5b6)
    border(A,0,.902,w-3.4,12.14,25.24,0x906655,.31)
    A.box(0,.53,w,1.36,25.85,26.74,frame,TILE)
    A.box(0,.724,w-2.14,.433,25.45,25.85,0x67503e,METAL)
    A.detail(()=>row(16,w-3.5,x=>A.box(x,.92,.47,.28,25.64,25.79,0x242a31)))
    // barrel-vaulted movable glass box with independent bronze glazings
    const roof=(i,z)=>[-10.91+21.82*i/14,26.63+1.53*sin(PI*i/14),z]
    count(14,i=>{
      const a=roof(i,-6),b=roof(i+1,-6)
      A.face(0x809699,GEM,[a,b,roof(i+1,-15.84),roof(i,-15.84)],[i,0,i+1,0,i+1,4,i,4])
      A.face(0x846753,WALL,[[a[0],25.04,-6],[b[0],25.04,-6],b,a],[i,0,i+1,0,i+1,1,i,1])
      A.bar(a,b,.113,copper,METAL)
      A.detail(()=>{
        A.bar(a,roof(i,-15.84),.071,copper,METAL)
        A.bar(a,[a[0],25.05,a[2]],.078,copper,METAL)
      })
    })
    for(const t of [-1,1]) A.box(t*10.84,-10.95,.21,9.87,25.04,26.63,bronze,METAL)
    A.box(0,-15.9,21.85,.22,25.04,26.63,0x816b54,WALL)
    plant(A,1.33,-21.82,13.03,4.45,25.04,1.36,4)
  })
}

// 550 and 542–546 share one unsplit OSM outline. They get different roof
// levels, fenestration, shop sills and lightboxes, but count as ONE selection.
function jewelAndScreen(A,r) {
  const q=local(r)
  fabric(A,q,17.58,[5],0xb5a592,0x918e86)
  edge(A,q,5,w=>{
    const d=w*.554,x=-(w-d)/2,b=w-d
    A.frame(x,0,0,()=>{
      A.box(0,-8.05,d,16.28,17.58,21.96,0xbaad9f,TILE)
      A.box(0,.13,d,.62,grade,21.97,0x693636,METAL)
      A.panel(0,.478,d-.37,3.46,21.78,0x8a353f,WALL,d/6,4.5)
      row(7,d*1.09,(x,j)=>{
        A.box(x,.55,.157,.36,3.73,21.94,j===0?gold:copper,METAL)
        A.detail(()=>A.panel(x,.749,.052,3.82,21.86,0xd9ba81,LIGHT))
      })
      shop(A,.24,d-.97,3.69,5,bronze,0x42262b,.463,3)
      for(const Y of [7.24,11.82,16.45,21.94])A.box(0,.562,d,.37,Y-.13,Y,0x70323a,METAL)
      A.box(-d*.39,.709,d*.174,.664,grade,21.91,bronze,METAL)
      A.box(0,.716,d,.61,3.39,4.23,burgundy)
      A.sign('CHOW TAI FOOK',0,1.03,d*.686,3.52,4.19,gold)
      A.detail(()=>{
        row(12,d*.157,u=>A.box(u,1.021,.083,.177,.38,21.88,0xdcb77e,METAL),-d*.39)
        row(4,d*.77,u=>A.box(u,.767,.25,.16,3.27,3.39,cream,LIGHT))
      })
      plant(A,0,-10.76,8.61,3.03,21.96,1.16,3)
    })
    A.frame(d*.5,0,0,()=>{
      shop(A,0,b-.32,3.86,4,dark)
      A.box(0,.109,b,.48,3.61,19.76,0x333b46,METAL)
      A.panel(0,.372,b-1.02,5.29,19.34,0x315675,LAMP)
      count(7,i=>{
        const x=-3.97+1.26*i,y=8.44+.211*i+1.98*sin(i*1.56)
        const h=15.97+1.31*sin(i*2.3)
        A.face(i%2?0x85bbd2:0xabcbd5,LIGHT,[[x-.21,y,.41],[x+.86,y-.91,.41],[x+.43,h,.41],[x-.92,h+1.34,.41]])
      })
      A.sign('上海',0,.467,b*.59,11.23,13.54,milk)
      row(3,b-.95,u=>A.panel(u,.434,b*.18,3.78,4.99,0x80b5b6,SCREEN))
      border(A,0,.411,b-.97,5.19,19.41,zinc,.141)
      A.detail(()=>{
        row(5,b-.83,u=>A.box(u,.486,.062,.072,5.27,19.32,ink,METAL))
        row(5,13.76,v=>A.box(0,.486,b-.98,.074,v,v+.066,ink,METAL),12.22)
        pair(t=>A.bar([t*b*.47,19.64,.01],[t*b*.42,17.58,-2.04],.086,zinc,METAL))
      })
      plant(A,-.21,-7.39,6.79,4.02,17.58,1.02,2)
    })
  })
}

// The LED actually curves around Fujian Middle Road. Slice a *single*
// blossom composition parametrically along its length rather than drawing
// a different ad, or stretching a shop name, across each bevel.
function bakery(A,r) {
  const q=local(r),faces=[7,6,5,4,3,2]
  fabric(A,q,13.13,faces,0xcfaba0,0x807a75)
  let start=0
  corners(A,q,faces,(w,i)=>{
    const n=i===7?3:1
    row(n,w,x=>{
      const b=w/n
      shop(A,x,b-.224,3.48,b>2.9?2:1,bronze,0x46474a,.04,1)
      for(const y of [4.73,9.17])sash(A,x,b*.704,y,y+3.12,stone,0x424952,2)
      A.box(x-b*.5+.075,.122,.268,.367,3.83,12.88,stone,TILE)
      A.detail(()=>{
        A.box(x,.207,b*.776,.219,8.07,8.92,0xd8bcaf,TILE)
        A.box(x,.308,b*.668,.118,8.17,8.81,0xc1a095,TILE)
        row(5,b*.707,u=>A.box(u,.351,.047,.048,4.43,5.04,bronze,METAL),x)
        A.box(x,.36,b*.735,.053,5.02,5.08,bronze,METAL)
      })
    })
    band(A,w+.17,3.44,4.49,.529,0xeee3cd,TILE)
    if(i===7)A.sign('真老大房',0,.571,5.42,3.49,4.45,0xc27039)
    if(i===5)A.sign('糕点',0,.593,1.82,3.5,4.39,0xb35035)
    for(const y of [4.49,12.86,13.17])sill(A,w+.21,y,.497,stone)
    A.box(0,.186,w+.18,.489,13.19,19.36,0x323e4d,METAL)
    const X=start
    // Each quad represents a real angular LED segment; bands stay coherent
    // round the corner even when standing very close to its eastern return.
    const p=t=>[t-w/2,14.81+1.25*sin((X+t)*.54),.473]
    const slices=Math.ceil(w*1.5)
    count(slices,j=>{
      const a=w*j/slices,b=w*(j+1)/slices
      A.face(0x9c3757,LAMP,[[a-w/2,13.45,.473],[b-w/2,13.45,.473],p(b),p(a)])
      A.face(0xdf8f81,LIGHT,[p(a),p(b),[b-w/2,19.17,.473],[a-w/2,19.17,.473]])
    })
    if(i===7)A.sign('真老大房',0,.525,w*.861,14.68,17.64,milk)
    else {
      const cx=0,cy=16.27+.614*sin(X)
      count(5,j=>disk(A,cx+w*.213*cos(TAU*j/5),cy+w*.244*sin(TAU*j/5),.49,.165*w,.46,0xffdcd1,LIGHT,8))
      disk(A,cx,cy,.509,.208,.208,gold,LIGHT,8)
    }
    band(A,w+.23,19.23,19.45,.537,bronze,METAL)
    A.detail(()=>{
      row(Math.max(1,Math.floor(w/.55)),w-.1,x=>A.box(x,.194,.19,.368,12.51,12.81,cream))
      row(n,w,x=>A.bar([x,17.7,-.043],[x,13.13,-2.13],.065,zinc,METAL))
    })
    start+=w
  })
  A.frame(-1,-2,.165,()=>plant(A,0,0,6.4,2.69,13.13,.97,3))
}

// 345, Middle Fujian: the asymmetric two-storey window, arched relief and
// hanging board belong to Yangzhou Restaurant, not to the bakery on the corner.
function yangzhou(A,r) {
  const q=local(r),mortar=0x9d9a91,frame=0x473f38
  fabric(A,q,13.38,[1],mortar,0x675f53)
  edge(A,q,1,w=>{
    const x=-w*.164
    band(A,w,.16,.48,.22,0x7e786e)
    for(const [u,b,n] of [[-w*.41,w*.143,2],[w*.237,w*.46,6]]) {
      A.box(u,.23,b+.37,.69,.47,10.68,frame,METAL)
      A.panel(u,.587,b,.64,10.43,0x56636a,WALL,b/n,4.82)
      row(n+1,b+b/n,v=>A.box(v,.618,.103,.217,.58,10.47,dark,METAL),u)
      A.box(u,.68,b+.17,.27,4.98,5.24,frame,METAL)
      A.detail(()=>{
        for(const y of [3.71,4.93,6.33,9.65])A.box(u,.711,b,.08,y,y+.061,bronze,METAL)
        row(n,b,v=>A.panel(v,.677,b/n-.22,5.49,6.27,0xe3d5c4,LIGHT),u)
        count(9,j=>A.panel(u,.64,b,6.56+j*.328,6.655+j*.328,0x7b817e))
      })
    }
    A.box(x,.24,4.34,.53,.15,4.47,stone,TILE)
    A.panel(x,.521,2.75,.17,3.41,0x402d26,TIMBER)
    shop(A,x,2.33,3.31,2,bronze,0x322c28,.532)
    A.sign('扬州饭店',x,.621,3.31,3.47,4.36,0xaf3325)
    arch(A,x,4.78,4.42,5.84,1.27,0xb49f89,cream,.29,.23)
    A.box(x,.44,5.43,.69,4.28,4.59,cream)
    disk(A,x,8.21,.094,1.09,1.09,0x614138,METAL)
    disk(A,x,8.21,.134,.86,.86,0xe9bea5,LIGHT)
    A.detail(()=>{
      count(16,j=>disk(A,x+.677*cos(j*PI/8),8.21+.677*sin(j*PI/8),.181,.132,.132,0x6d3e39,TIMBER,7))
      count(11,i=>A.bar([x,4.62,.53],[x+2.07*cos((i+1)*PI/12),4.62+1.09*sin((i+1)*PI/12),.53],.05,cream))
      pair(s=>{
        A.box(x+s*1.86,.48,.46,.38,.21,4.33,cream,TILE)
        count(8,i=>A.panel(x+s*1.86,.701,.46,.69+i*.43,.706+i*.43,bronze))
      })
    })
    const blade=w*.436
    for(const y of [4.53,9.78])A.box(blade,1.41,.123,2.87,y,y+.146,bronze,METAL)
    A.frame(blade,1.85,PI/2,()=>{
      A.box(0,0,2.09,.438,4.19,10.14,frame,METAL)
      pair(s=>A.frame(0,0,s===1?0:PI,()=>{
        A.panel(0,.223,1.85,4.34,9.97,0xf3dbbe,LIGHT)
        Array.from('扬州饭店').forEach((ch,j)=>A.sign(ch,0,.254,1.37,8.45-j*1.284,9.72-j*1.284,0xaa2e27))
      }))
    })
    for(const h of [10.71,11.38,13.16])sill(A,w,h,.56,mortar)
    row(6,w-.92,x=>A.panel(x,.036,w*.143,11.51,12.92,0x4f565b,WALL,1.01,1.52))
  })
  A.frame(-.36,-1.74,.168,()=>{
    A.box(0,0,11.14,5.92,13.38,14.42,0x665f58,TILE)
    plant(A,-.42,4.97,7.35,2.12,13.38,1.2,4)
    A.detail(()=>row(11,11,x=>A.box(x,0,.089,5.94,14.42,14.49,zinc,METAL)))
  })
}

// 518–522 / 512: preserve the return and the lantern of the jewellery house.
// The modern sports store occupies the remainder of this single OSM footprint;
// this is not the much-publicised Nike 001 building on West Nanjing Road.
function phoenix(A,r) {
  const q=local(r),plaster=0xe4d4b8,coffee=0x49342c
  fabric(A,q,18.76,[0,1,2,3,9,10],0xc4b494,0x787268)
  const classic=(w,n)=>{
    const b=w/n
    band(A,w+.11,grade,4.84,.21,plaster,TILE)
    shop(A,0,w-.18,3.36,Math.max(n*2,2),0x845f3d,0x524839,.229,3)
    for(const h of [4.8,9.14,13.49,17.97,18.55])sill(A,w+.22,h,h===18.55?.86:.61,plaster)
    row(n,w,(x,i)=>{
      A.box(x-b*.5+.09,.405,.34,.55,4.88,17.97,stone,TILE)
      count(3,j=>{
        const y=5.02+4.32*j
        const pw=Math.min(b*.83,b-.67)
        sash(A,x,pw,y+.12,y+3.68,coffee,0x3d3936,pw>2?3:2,.12)
        if (j===2) return
        A.box(x,.513,pw+.35,.99,y+.012,y+.195,plaster,TILE)
        A.detail(()=>{
          A.box(x,.941,pw+.32,.084,y+.955,y+1.079,coffee,METAL)
          row(7,pw+.291,v=>A.box(v,.944,.056,.067,y+.15,y+1.02,coffee,METAL),x)
          pair(s=>A.box(x+s*(pw*.5-.08),.554,.134,.799,y+.931,y+1.028,coffee,METAL))
          // Vegetation occupies the lower half of the balcony rail.
          row(6,pw-.04,(u,j)=>A.box(u,.866,pw/5.95,.212,y+.217,y+.44+.094*sin(i+j),j%2?0x526943:0x86925a),x)
        })
      })
      A.detail(()=>{
        const u=x-b*.5+.09
        row(5,.323,v=>A.box(v,.695,.032,.059,5.21,13.27,cream),u)
        for(const y of [5.11,13.18,17.04]) A.box(u,.49,.563,.557,y,y+.263,cream)
      })
    })
    A.detail(()=>row(Math.max(2,Math.floor(w/.56)),w-.11,x=>A.box(x,.469,.176,.25,17.61,17.87,cream)))
  }
  corners(A,q,[0,1,2,3,10],(w,i)=>classic(w,i===3?2:1))
  edge(A,q,9,w=>{
    const a=w*.464,b=w-a
    A.frame(-b*.5,0,0,()=>{
      classic(a,4)
      A.sign('老凤祥银楼',.36,.282,a*.593,3.39,4.64,0xbc812f)
      A.box(a*.5-.79,.936,1.86,.551,4.82,19.35,coffee,METAL)
      Array.from('老凤祥银楼').forEach((ch,j)=>A.sign(ch,a*.5-.79,1.24,1.58,15.21-j*2.43,17.39-j*2.43,gold))
      const u=a*.5-.79
      disk(A,u,18.37,1.263,.787,.787,0xcf4538)
      disk(A,u,18.37,1.299,.472,.472,gold)
      A.detail(()=>pair(t=>row(20,13.17,v=>disk(A,u+t*.797,12.02+v,1.264,.055,.055,gold,LIGHT,6))))
    })
    A.frame(a*.5,0,0,()=>{
      A.box(0,.17,b,.59,grade,19.22,dark,METAL)
      A.panel(0,.506,b-.41,.34,18.32,0x4c606c,GLASS,1.91,4.31)
      shop(A,0,b-.48,4.66,6,ink,glass,.522,2)
      A.box(0,.492,b,.32,4.69,8.04,0x24282b,METAL)
      A.sign('NIKE',0,.677,b*.37,4.91,7.73,milk)
      row(9,b-.31,x=>A.box(x,.59,.089,.19,8.06,18.71,zinc,METAL))
      A.detail(()=>count(11,j=>{
        const u=-b*.5+.04+j*(b-.09)/11,V=u+(b-.09)*.89/11
        A.face(0x89939b,METAL,[[u,8.4,.64],[V,8.4,.64],[V+.95,16.94,.67],[u+.95,16.94,.67]])
      }))
      plant(A,0,-7.25,9.16,4.14,18.76,1.72,3)
    })
  })
  const x=-11.08,z=10.84
  A.cyl(x,z,4.8,18.76,19.14,plaster,0,24)
  A.cyl(x,z,3.52,19.14,20.18,0xc3aa84,TILE,24)
  A.cyl(x,z,2.28,20.18,20.57,cream,0,16)
  A.cyl(x,z,1.26,20.57,23.68,0x3d4448,GEM,12)
  count(8,i=>A.frame(x,z,i*PI/4,()=>{
    A.cyl(0,1.781,.17,20.52,23.72,plaster,0,8)
    A.detail(()=>{
      for(const y of [20.55,23.32])A.cyl(0,1.781,.307,y,y+.24,cream,0,8)
      A.box(0,3.16,.13,.11,19.77,20.21,gold,LIGHT)
    })
  }))
  A.cyl(x,z,2.26,23.68,24.024,plaster,0,16)
  A.cyl(x,z,2,24.024,24.78,bronze,METAL,16,.41)
  A.cyl(x,z,.272,24.78,25.51,gold,METAL,8,.083)
}

// Approach from the street. The Hong Temple pin is BEHIND this commercial
// building; keep its historical name out of the shop signage.
function tianhui(A,r) {
  const q=local(r),clay=0x926351
  fabric(A,q,14.48,[4],clay,0x645955)
  edge(A,q,4,w=>{
    const b=w/3
    band(A,w,grade,4.78,.144,0x826555,TIMBER)
    row(3,w,(x,i)=>{
      const recess=i===2
      shop(A,x,b-.59,3.46,recess?2:3,0x795743,recess?0x242424:0x43494e,.18,recess?0:2)
      A.box(x-b*.5+.238,.268,.436,.63,grade,13.95,0xe0cdb6,TILE)
      count(2,j=>{
        const y=5.22+j*4.14
        if(j===0) sash(A,x,b-.99,y,y+3.14,stone,0x4f5653,3,.12)
        else arch(A,x,b-.99,y,y+3.79,.99,0x49484b,stone,.16,.161,11)
        A.box(x,.322,b-.68,.64,y-.221,y-.066,cream)
        A.detail(()=>{
          pair(s=>A.box(x+s*(b*.5-.971),.264,.071,.078,y+.07,y+2.83,bronze,METAL))
          A.panel(x,.267,b-1.03,y+2.15,y+2.24,stone)
        })
      })
    })
    band(A,w,3.52,4.65,.613,0x544133,TIMBER)
    A.sign('天惠天',-.12,.648,4.41,3.58,4.61,gold)
    for(const y of [4.67,9.01,13.78,14.46]) sill(A,w,y,.64,stone)
    A.detail(()=>{
      row(23,w-.47,x=>A.box(x,.364,.211,.261,13.31,13.69,stone))
      row(6,w-.68,x=>A.box(x,.41,.283,.28,3.39,3.52,gold,LIGHT))
    })
    A.frame(-1.93,-5.74,0,()=>{
      A.box(0,0,8.7,4.46,14.48,15.771,0xab8b79,BRICK)
      plant(A,6.21,.41,2.98,2.08,14.48,1.31,1)
    })
  })
}

// Raised Xieshan-like eave profile: curved cross section, continuous axial
// ridge, kicked corners, tiled rakes and closely spaced painted rafter tails.
function tiledHall(A,w,d,y,rise) {
  const N=14,K=5
  const point=(i,j,s)=>{
    const t=(2*i/N)-1,u=j/K
    return [t*(w*.5-u*1.54), y+rise*(.37*u+.63*u*u)+Math.abs(t)**5*(.69-.5*u), s*d*.5*(1-u)]
  }
  pair(s=>{
    count(N,i=>{
      count(K,j=>{
        const v=[point(i,j,s),point(i+1,j,s),point(i+1,j+1,s),point(i,j+1,s)]
        A.face(0x4c5351,ROOF,s===1?v:v.slice().reverse(),[i*6,j,i*6+6,j,i*6+6,j+1,i*6,j+1])
        A.detail(()=>A.bar(v[0],v[3],.055,0x757a70,METAL))
      })
      const a=point(i,0,s),b=point(i+1,0,s)
      A.bar(a,b,.127,0x778079,0,6)
      A.detail(()=>A.bar([a[0],a[1]-.186,a[2]],[b[0],b[1]-.186,b[2]],.074,0x813d26,TIMBER))
    })
    pair(k=>{
      const i=k<0?0:N
      count(K,j=>{
        const a=point(i,j,s),b=point(i,j+1,s)
        A.bar(a,b,.156,0x899086,0,6)
        A.face(k<0?0x9d3a2b:0xe6dbc6,0,[a,b,[b[0],y-.33,b[2]],[a[0],y-.33,a[2]]])
      })
      const a=point(i,0,s)
      A.bar(a,[a[0]+k*.39,a[1]+.536,a[2]+s*.31],.115,0x696b5f,0,6)
    })
  })
  A.bar(point(0,K,1),point(N,K,1),.232,0x71756f,0,8)
}
function hongTemple(A,r) {
  const q=local(r),red=0x8e3522
  A.prism(q,grade,.616,0x81776b,TILE)
  // The 1964 entrance is on the *west* side, not behind the windows of
  // Tianhuitian. The Paper's lane photograph shows a plain cinnabar return,
  // inset black plank doors and the small brass 48, not a grand temple gate.
  edge(A,q,3,w=>{
    const c=1.39,u=c-1.31,v=c+1.31
    A.box((u-w*.5)/2,-.73,w*.5+u,1.46,grade,5.76,0x98382b)
    A.box((v+w*.5)/2,-.73,w*.5-v,1.46,grade,5.76,0x98382b)
    A.box(c,-.73,2.62,1.46,3.69,5.76,0x98382b)
    A.box(c,-.266,2.62,.181,grade,3.69,0x231d19,TIMBER)
    A.box(c,-.089,2.65,.706,grade,.319,0x89837b,TILE)
    A.panel(c+.832,-.126,.465,2.61,3.12,0x302f28,METAL)
    A.sign('48',c+.829,-.102,.405,2.795,3.039,gold)
    A.sign('石潭弄',c+.829,-.099,.391,2.619,2.754,gold)
    A.box(0,-.69,w+.16,1.73,5.76,5.91,0x635e53,TILE)
    A.box(0,-.58,w+.39,1.76,5.91,6.06,0x525b55,ROOF)
    A.detail(()=>{
      row(12,2.614,x=>A.box(x,-.16,.032,.047,.34,3.68,0x3a2d26,TIMBER),c)
      pair(t=>{
        A.box(c+t*.118,-.116,.139,.068,1.529,1.847,0x75634f,METAL)
        A.bar([c+t*.118,1.58,-.081],[c+t*.118,1.78,.041],.037,gold,METAL)
      })
      row(37,w,x=>A.bar([x,6.08,-.78],[x,6.08,.371],.087,0x777565,ROOF,6))
      for(const y of [4.37,4.49]) A.bar([-w*.499,y,.088],[w*.499,y,.088],.036,0x443e39,METAL)
      A.box(u-.41,.091,.408,.207,3.625,4.19,0xdccbb5)
      A.bar([u-.41,4.19,.091],[u-.41,4.53,.091],.053,dark,METAL)
      A.bar([-3.17,3.84,.026],[-3.17,3.501,.537],.063,bronze,METAL)
      A.cyl(-3.17,.537,.224,3.374,3.521,0x657272,METAL,9,.08)
      A.cyl(-3.17,.537,.09,3.326,3.382,gold,LIGHT,9)
    })
  })
  A.frame(0,0,.43,()=>{
    A.box(0,-.19,15.42,8.13,.61,5.66,0x91362b,BRICK)
    tiledHall(A,18.43,10.54,5.49,3.38)
    pair(t=>A.frame(0,-.12,t===1?0:PI,()=>{
      row(5,15.38,(x,i)=>{
        A.panel(x,4.195,2.59,.71,4.64,red,TIMBER)
        A.panel(x,4.218,2.26,1.95,4.07,0x42362b,TIMBER)
        A.detail(()=>{
          row(7,2.18,u=>A.box(u,4.253,.048,.069,1.96,4.08,0xa45334,TIMBER),x)
          row(6,1.96,v=>A.box(x,4.273,2.24,.074,v,v+.046,0xab5a39,TIMBER),3)
        })
        const u=x-1.54
        A.cyl(u,4.541,.213,.64,4.78,red,TIMBER,10)
        A.cyl(u,4.541,.296,.616,.99,0x898176,0,10)
      })
      A.cyl(7.691,4.541,.213,.64,4.78,red,TIMBER,10)
      A.box(0,4.47,15.91,.441,4.61,5.47,red,TIMBER)
      A.box(0,4.789,4.91,.199,4.26,5.44,0x342e25,TIMBER)
      A.sign('虹庙',0,4.903,2.41,4.31,5.39,gold)
      A.detail(()=>row(12,15.67,x=>{
        A.box(x,4.566,.447,.884,4.95,5.187,red,TIMBER)
        A.box(x,4.531,.717,.432,5.17,5.397,gold,METAL)
      }))
    }))
  })
}

// The narrow gap parcel immediately before 490–496 has no reliable tenant
// pin. Keep its search name descriptive; the canopy carries no invented name.
function laneShop(A,r) {
  const q=local(r)
  fabric(A,q,12.73,[0,1],0xb5947b,0x77665d)
  edge(A,q,0,w=>{
    band(A,w,grade,4.05,.245,0xa28b79,TILE)
    shop(A,0,w-.56,3.44,4,bronze,0x434749,.279,2)
    band(A,w,3.42,4.27,.51,0x79523b,TIMBER)
    row(3,w-.48,(x,i)=>{
      const b=i===1?3.53:2.19
      for(const y of [4.87,8.43]) {
        sash(A,x,b,y,y+2.83,0x744739,0x4c5558,3,.15)
        A.box(x,.359,b+.193,.719,y-.27,y-.07,stone,TILE)
        A.detail(()=>{
          A.box(x,.681,b+.079,.06,y+.61,y+.68,dark,METAL)
          row(8,b+.084,u=>A.box(u,.68,.043,.065,y-.07,y+.61,dark,METAL),x)
          pair(s=>A.box(x+s*(b*.5-.08),.44,.259,.66,y-.52,y-.27,0xcdab85))
        })
      }
      const U=x+1.49
      if(i<2)A.box(U,.19,.344,.38,4.31,12.36,0xd0b394,TILE)
    })
    for(const y of [4.27,11.82,12.54])sill(A,w,y,.51,stone)
    A.box(0,.184,3.27,.433,12.59,13.26,stone)
    A.box(0,.244,2.93,.436,13.26,13.49,cream)
    A.detail(()=>{
      row(20,w-.2,(x,i)=>{
        const b=w*.049
        A.face(i%2?0x815043:0xede3ce,TIMBER,[[x-b/2,3.83,.59],[x+b/2,3.83,.59],[x+b/2,3.25,1.35],[x-b/2,3.25,1.35]])
        A.panel(x,1.35,b,3.03,3.25,i%2?0x815043:0xede3ce)
      })
      row(14,w-.32,x=>A.box(x,.352,.21,.246,11.56,11.78,cream))
    })
  })
  A.frame(-.19,-.96,.389,()=>{
    A.box(.58,0,4.18,4.06,12.73,14.19,0xb9a28d,BRICK)
    row(3,3.91,x=>A.panel(x,2.061,.821,12.97,13.89,glass,WALL),.58)
    plant(A,-2.82,-1,1.68,2.93,12.73,.95,1)
  })
}

// 490: two pale round-headed portals frame a backlit scissors niche. Beyond
// them a second, flatter plane carries old steel windows and black iron rails.
function scissors(A,r) {
  const q=local(r),biscuit=0xe9dacb,grey=0x635f59
  fabric(A,q,17.07,[9],0x978574,0x706960)
  edge(A,q,9,w=>{
    A.box(0,.036,w,.23,grade,6.43,grey,BRICK)
    A.box(0,.136,w,.34,.161,.59,biscuit,TILE)
    for(const x of [-w*.327,0,w*.327]){
      arch(A,x,1.64,.83,3.94,.89,0xffdfae,biscuit,.198,.18)
      A.panel(x,.219,1.39,.99,3.06,0xffdfac,LIGHT)
      // Brass-inlaid scissor engraving.
      A.detail(()=>pair(s=>{
        disk(A,x+s*.247,1.58,.253,.212,.389,bronze,METAL,14)
        disk(A,x+s*.247,1.58,.268,.163,.314,0xffdc9d,LIGHT,14)
        A.bar([x+s*.202,1.89,.29],[x-s*.155,3.41,.29],.032,bronze,METAL)
      }))
    }
    pair(s=>{
      const x=s*w*.164,b=3.23
      arch(A,x,b,grade,5.21,1.239,0xd1baa4,biscuit,.26,.34)
      A.box(x,.245,b+.14,.477,3.32,4.13,0xbfa997,TILE)
      A.panel(x,.536,2.29,3.37,4.15,0x222324)
      A.sign('张小泉',x,.57,1.91,3.4,4.12,gold)
      shop(A,x,b-.19,3.25,3,0x3e3027,0x342824,.48,1)
      A.box(x,.569,3.64,.487,3.153,3.29,biscuit)
      pair(t=>{
        A.box(x+t*1.767,.477,.381,.518,grade,3.917,biscuit,TILE)
        A.box(x+t*1.767,.591,.527,.518,3.919,4.124,biscuit)
      })
      A.detail(()=>{
        A.box(x,.526,.263,.47,4.89,5.612,cream)
        for(const i of [-2,-1,1,2]){
          const a=PI*.5+i*.38
          A.bar([x+1.61*cos(a),3.97+1.26*sin(a),.606],[x+1.82*cos(a),3.97+1.5*sin(a),.606],.037,stone)
        }
      })
    })
    // A passage rather than an occupied retail bay on the bank-side return.
    const x=w*.429
    A.box(x,.136,2.281,.282,grade,5.46,stone,TILE)
    A.panel(x,.317,2.078,.16,3.62,0x201e20)
    A.sign('保安坊',x,.348,1.81,3.95,4.66,0x473c31)
    shop(A,-w*.429,2.16,3.81,2,dark,glass,.26)
    for(const h of [5.89,6.37,16.37,16.91])sill(A,w,h,.467,biscuit)
    count(3,j=>row(5,w-.68,(u,i)=>{
      const y=6.8+j*3.17
      sash(A,u,2.21,y,y+2.59,0x403630,0x4c5356,3,.073)
      A.box(u,.248,2.69,.643,y-.187,y-.029,biscuit,TILE)
      A.detail(()=>{
        row(7,2.5,v=>A.box(v,.522,.042,.052,y-.041,y+.64,dark,METAL),u)
        A.box(u,.522,2.61,.08,y+.61,y+.689,dark,METAL)
        if(i%2)A.box(u,.141,2.64,.278,y+2.68,y+2.771,biscuit,TILE)
      })
    }))
    A.detail(()=>row(11,w-.63,x=>{
      A.bar([x,5.71,.169],[x,5.51,.889],.052,dark,METAL)
      A.cyl(x,.879,.135,5.28,5.54,dark,METAL,7,.089)
      A.cyl(x,.879,.129,5.25,5.284,gold,LIGHT,7)
    }))
    A.frame(-.4,-4.391,0,()=>plant(A,0,0,9.2,3.28,17.07,.98,4))
  })
  A.frame(-5.84,-10.9,.343,()=>A.box(0,0,11.54,6.83,17.07,18.75,0x9a7568,PUNCHED,2,2.08))
}

// 480: small-pane windows in a red brick field. Stone ribs continue into
// the parapet. The late ICBC fascia sits BELOW the historical composition.
function womensBank(A,r) {
  const q=local(r),red=0x974c38,cast=0xa29583
  fabric(A,q,25.52,[0],red,0x7e726a,3.96,2.89)
  edge(A,q,0,w=>{
    const b=w/5
    band(A,w,grade,5.31,.44,0x947f68,TILE)
    row(5,w,(x,i)=>{
      if(i===2)shop(A,x,b-.46,3.98,2,0x50473f,0x3a4c51,.505)
      else sash(A,x,b-.58,.84,3.58,bronze,0x485358,3,.493)
      A.box(x,.423,b-.57,.588,5.03,5.42,stone)
      count(5,j=>{
        const y=5.97+3.724*j
        sash(A,x,b-.828,y,y+2.647,0x4b4038,0x464d51,3,.088)
        A.box(x,.114,b-.729,.294,y+2.69,y+2.83,cast,TILE)
        A.detail(()=>{
          for(const v of [y+.67,y+1.363])A.panel(x,.212,b-.862,v,v+.056,0x51453a,METAL)
          if(j!==4)row(7,b-.711,u=>A.box(u,.067,.194,.154,y+2.94,y+3.39,0xab664e,BRICK),x)
        })
      })
    })
    row(6,w*1.169,(x,i)=>{
      const h=(i===2||i===3)?26.73:25.99
      A.box(x,.251,.596,.598,grade,h,cast,TILE)
      A.box(x,.347,.832,.787,grade,.927,0xa59685,TILE)
      A.box(x,.441,.723,.51,h-.7,h-.36,stone,TILE)
      A.detail(()=>row(3,.429,v=>A.box(v,.561,.054,.109,5.62,h-.81,stone,TILE),x))
    })
    band(A,w,4.018,5.226,.699,0xd5ccbc,TILE)
    A.sign('中国工商银行',.5,.727,7.18,4.064,5.169,0x20262a)
    disk(A,-3.59,4.61,.734,.516,.516,0xb52b25,LAMP,14)
    A.panel(-3.59,.749,.626,4.56,4.67,milk)
    for(const h of [5.398,23.97,25.24])sill(A,w,h,.718,cast)
    A.box(0,.173,b+.66,.53,25.36,26.51,0x9b624d,BRICK)
    A.detail(()=>row(15,w-.21,x=>A.panel(x,.386,.37,24.25,24.923,bronze,METAL)))
  })
  A.frame(-1.71,-6.38,.341,()=>{
    A.box(-2.66,-2.32,10.1,8.69,25.52,28.04,0x9d7966,BRICK)
    A.box(-2.66,-2.32,10.29,8.83,28.04,28.25,cast)
    plant(A,5.17,3.33,4.82,3.59,25.52,1.84,2)
    A.detail(()=>row(4,9.13,u=>A.panel(u,2.078,1.27,26.04,27.69,0x3e4344,WALL,1.01,1.67),-2.66))
  })
}

// 505 • The top of the lower mirrored sheet is a true diagonal, not a
// texture on a cuboid. The long axis of the slab follows the pedestrian street.
function hyland(A,r) {
  const q=local(r),al=0xb9c3ce,high=0x516d86,navy=0x2b3d51
  fabric(A,q,20.88,[6,5,4,3,2,1,0],0xbac2c9,0x979693)
  A.walls(q,(w,i)=>{
    A.panel(0,.082,w,grade,5.53,navy,WALL,w/Math.ceil(w/1.95),5.18)
    A.box(0,.203,w+.08,.558,5.42,6.32,al,METAL)
    A.panel(0,.094,w,6.32,20.88,al,TILE,1.45,4.8)
    for(const y of [9.43,13.02,16.62]) {
      const size=i===3?.61:i===6?.74:.369
      A.panel((i===3||i===4?-1:1)*w*(1-size)*.38,.146,w*size,y,y+.681,0x455768,GEM,1.34,.68)
    }
    sill(A,w,20.68,.649,al)
    A.detail(()=>row(Math.max(1,Math.floor(w/1.46)),w-.38,x=>A.panel(x,.133,.046,6.32,20.51,0x8e9aa6,METAL)))
    if(i===6){
      shop(A,0,w-.61,4.16,16,zinc,0x525a60,.172)
      A.box(0,.27,16.16,.37,4.14,6.37,milk,METAL)
      A.sign('RADISSON COLLECTION',0,.514,11.24,5.28,6.16,ink)
      A.sign('上海丽笙精选海仑宾馆',0,.519,8.21,4.31,5.18,ink)
      A.box(0,.465,12.73,.995,13.37,19.42,al,TILE)
      A.panel(0,.977,11.76,13.76,18.92,0x344964,GLASS,1.44,5.16)
      A.sign('HYLAND',0,1.04,7.63,15.17,17.54,gold)
      A.detail(()=>{
        for(const y of [13.39,19.44])A.box(0,.555,13.39,1.16,y,y+.168,0x8492a1,METAL)
        pair(t=>A.box(t*10.8,.378,5.11,.865,.38,1.31,0x606550,TIMBER))
        row(7,11.62,x=>A.cyl(x,.207,.137,3.91,4.18,gold,LIGHT,8))
      })
    } else if(i===3||i===4) {
      A.panel(0,.354,w,6.19,19.81,al,TILE,1.08,4.38)
      if(i===3){
        A.sign('RADISSON',-.42,.407,w*.67,15.65,17.85,navy)
        A.sign('COLLECTION',-.42,.407,w*.67,13.84,15.71,navy)
      }
      for(const y of [8.97,12.71])A.panel(0,.401,w*.83,y,y+.46,0x536578,WALL)
    }
  })
  A.frame(0,0,.4,()=>{
    // Mirrored upper block and darker north-service blade.
    A.box(6.37,.26,26.41,26.36,20.88,106.89,high,GLASS,3.554,1.426)
    A.box(11.47,.31,12.18,23.41,106.89,109.16,0x576573,METAL)
    A.box(17.68,-6.24,5.23,13.46,20.88,107.31,navy,GEM,3.554,1.312)
    A.box(5.31,-13.471,22.85,1.11,20.88,106.93,0x344f6b,GEM,3.554,1.39)
    A.box(.42,-13.92,4.8,.644,20.88,106.5,navy,METAL)
    const north=[[-13.42,-11.61],[-6.79,-11.61],[-6.79,13.7],[-13.42,13.7]]
    const roof=z=>89.5-z*.67
    count(4,j=>{
      const [x,z]=north[j],[X,Z]=north[(j+1)%4]
      const a=roof(z),b=roof(Z),u=Math.hypot(x-X,z-Z)/1.34
      A.face(0x4e6e8b,GEM,[[x,20.88,z],[x,a,z],[X,b,Z],[X,20.88,Z]],[0,0,0,(a-20.88)/3.54,u,(b-20.88)/3.54,u,0])
      A.bar([x,a,z],[X,b,Z],.163,al,METAL)
      A.bar([x,20.88,z],[x,a,z],.208,navy,METAL)
    })
    A.face(zinc,METAL,north.map(([x,z])=>[x,roof(z),z]))
    A.frame(-6.91,.31,-PI/2,()=>{
      A.panel(0,.037,25.93,97.89,106.51,0x5d758d,GEM,1.33,3.461)
      A.sign('RC',-6.01,.102,4.17,102.49,105.46,milk)
    })
    A.detail(()=>{
      row(19,25.03,z=>A.box(-13.49,z,.138,.079,21,roof(z),0x68849b,METAL),1.06)
      row(16,22.17,x=>A.box(x,-14.123,.082,.14,21,106.64,zinc,METAL),5.28)
      pair(t=>A.box(t*12.99+6.37,13.49,.25,.18,20.93,106.84,al,METAL))
      count(24,j=>A.box(6.37,13.504,26.19,.093,22.48+j*3.54,22.568+j*3.54,0x7996a9,METAL))
    })
    // Terrace trees are anchored in the podium garden, not added to the
    // street-level foliage/road collision system.
    A.box(-18.78,-.31,6.61,31.83,20.88,21.51,0x727c53)
    A.box(-.14,18.14,32.41,5.46,20.88,21.42,0x788351)
    A.detail(()=>{
      row(8,29.71,(z,i)=>{
        const x=-18.79+1.21*sin(i*1.71),h=23.48+.55*cos(i*1.7)
        A.cyl(x,z,.121,21.51,h,0x5b4232,TIMBER,6)
        A.cyl(x,z,.72,h-.73,h+.117,i%2?0x485b32:0x596c38,0,8,1.224)
        A.cyl(x,z,1.224,h+.117,h+1.136,0x79874c,0,8,.34)
      })
    })
    plant(A,10.72,.93,7.72,5.71,109.16,1.51,3)
  })
}

// Faceted mountain display across the dark commercial grid. The ridges are
// continuous, original coloured triangles; no merchant campaign art is copied.
function snowRange(A,w,z,y,h) {
  const ridge=[.21,.28,.26,.32,.38,.42,.46,.57,.49,.61,.67,.72,.86,.75,.62,.55,.52,.42,.35,.32,.21,.18,.25,.21,.16]
  const x=i=>w*(i/24-.5),v=i=>y+(h-y)*ridge[i]
  A.panel(0,z,w,y,h,0x9eaabe,LIGHT)
  count(24,i=>{
    const a=[x(i),v(i),z+.014],b=[x(i+1),v(i+1),z+.014]
    const c=[x(i),y+(v(i)-y)*.46,z+.014],d=[x(i+1),y+(v(i+1)-y)*.46,z+.014]
    const l=[x(i),y,z+.014],m=[x(i+1),y,z+.014]
    A.face(i<12?0xffb394:0x5486b4,LIGHT,[a,b,c])
    A.face(i%3?0x768cc8:0xb5ade4,LIGHT,[b,d,c])
    A.face(i%4?0x5261ac:0x3790bc,LAMP,[l,m,d])
    A.face(i%2?0x6677bc:0x344e95,LIGHT,[l,d,c])
    A.bar(a,b,.051,milk,LIGHT)
  })
}
function manhattan(A,r) {
  const q=local(r),frame=0x4b4847
  fabric(A,q,31.38,[0,1,2],0x81776e,0x7d7671)
  corners(A,q,[2,1,0],(w,i)=>{
    band(A,w,.16,31.36,.273,frame,TILE)
    const n=[8,1,9][i],b=w/n
    row(n,w,(x,j)=>{
      const f=j===0||j===n-1
      A.box(x-b*.5+.12,.253,.442,.54,4.21,30.95,dark,METAL)
      count(4,v=>{
        const y=14.54+v*4.01
        A.box(x,.257,b-.88,.324,y-.217,y+3.43,f?0x6d5b50:0x9c8d82,TILE)
        sash(A,x,b-1.657,y+.224,y+3.1,0x423b3b,0x424850,2,.443)
      })
    })
    for(const y of [4.21,13.67,30.86,31.36])sill(A,w+.145,y,.643,dark)
    if(i===2){
      const width=w*.641,center=-w*.116
      shop(A,0,w-.17,4.18,15,zinc,0x50545a,.334,2)
      A.frame(center,0,0,()=>{
        A.box(0,.51,width,.969,4.44,13.33,0x45484d,METAL)
        snowRange(A,width-.37,1.01,4.63,13.11)
        A.sign('波司登',-width*.36,1.139,5.17,10.55,12.41,milk)
        A.sign('BOSIDENG',-width*.36,1.143,5.31,9.44,10.51,milk)
        A.detail(()=>row(11,width-.39,u=>A.panel(u,1.097,.043,4.68,13.11,0x636a77,METAL)))
      })
      A.box(-w*.472,.43,w*.052,.83,4.37,21.17,dark,METAL)
      A.frame(-w*.474,1.93,-PI/2,()=>{
        A.box(0,0,3.52,.614,10.16,25.82,dark,METAL)
        pair(t=>A.frame(0,0,t===1?0:PI,()=>{
          A.sign('波司登',0,.341,3.21,10.93,12.43,milk)
          Array.from('BOSIDENG').forEach((letter,i)=>A.sign(letter,0,.366,1.63,23.61-i*1.435,25.02-i*1.435,milk))
          A.detail(()=>row(21,11.69,y=>A.panel(0,.331,3.12,y,y+.071,0x7a8383,METAL),19))
        }))
      })
      const U=w*.342
      A.box(U,.474,10.31,.55,4.42,13.14,0x95413f)
      A.panel(U,.768,9.61,4.81,12.83,0xa84c53,LAMP)
      A.sign('MINISO',U,.797,8.12,8.31,10.37,milk)
      A.sign('名创优品',U,.798,5.51,6.53,8.11,milk)
    } else {
      shop(A,0,w-.33,4.17,n*2,dark,0x3a4851,.34)
      A.panel(0,.324,w-.34,4.451,13.53,0x50616a,GLASS,1.77,4.43)
      if(i===0){
        A.box(0,.517,w*.51,.522,5.39,8.27,frame,METAL)
        A.sign('曼克顿广场',0,.805,13.6,5.52,8.12,milk)
      }
      row(n+1,w+b,v=>A.box(v,.416,.232,.431,4.25,13.55,dark,METAL))
    }
  })
  A.frame(-1,-.58,.386,()=>{
    A.box(0,0,32.04,21.13,31.38,33.16,0x85817c,TILE)
    plant(A,4,-15.32,18.6,5.37,31.38,2.17,4)
    plant(A,-11,15.67,12.36,4.59,31.38,2.19,3)
    A.box(0,0,21.79,12.6,33.16,33.61,0x547680,GEM)
    row(10,21.64,x=>A.box(x,0,.088,12.72,33.61,33.76,zinc,METAL))
    A.detail(()=>row(6,12.47,z=>A.box(0,z,21.77,.09,33.63,33.762,zinc,METAL)))
  })
}

// 398–400, not 386: the separate red-granite/strip-glass office building
// behind Shen Da Cheng. The hotel door turns the north-west chamfer.
function redGranite(A,r) {
  const q=local(r),red=0x884c42
  A.prism(q,grade,65.45,red,TILE,3.6,grade,1.31,0x716765)
  A.walls(q,(w,i)=>{
    const front=i<=5
    const n=Math.max(2,Math.round(w/1.52))
    A.panel(0,.041,w,grade,5.77,0x35516a,GEM,1.91,5.64)
    count(16,j=>{
      const y=6.08+j*3.637
      A.panel(0,.042,w,y,y+1.968,0x45637c,GLASS,w/n,2.21)
      if(front) A.box(0,.103,w+.014,.228,y-.13,y+.026,0x65433c,METAL)
    })
    if(front) {
      row(n,w,x=>A.box(x,.127,.078,.127,grade,65.441,0xaf9e93,METAL))
      A.detail(()=>count(16,j=>{
        const y=6.08+j*3.637
        A.panel(0,.131,w,y+1.944,y+2.031,zinc,METAL)
        A.panel(0,.081,w,y+2.768,y+2.805,0x62352d)
      }))
    }
    A.box(0,.045,w+.13,.33,65.33,65.75,0x94796e)
    if (i===0) {
      const x=-w*.184
      A.frame(x,0,0,()=>{
        A.box(0,.311,10.42,.63,.16,6.59,0x754536,TIMBER)
        shop(A,0,6.17,3.84,4,bronze,0x936d56,.681)
        A.box(0,.983,8.62,2.22,3.65,4.18,0x97734c,METAL)
        A.box(0,1.09,8.42,1.891,4.18,5.84,0x254467,LAMP)
        A.sign('汉庭酒店',0,2.086,6.16,4.28,5.76,milk)
        A.detail(()=>{
          row(18,8.46,u=>A.box(u,.68,.073,.119,5.84,6.56,bronze,METAL))
          row(7,7.74,u=>A.cyl(u,1.61,.104,3.612,3.65,gold,LIGHT,8))
        })
      })
    } else if(i===2||i===3) {
      A.box(0,.285,w,.457,4.21,5.38,0x965948,TILE)
      pair(t=>A.cyl(t*w*.387,.383,.242,grade,4.26,red,METAL,10))
      if(i===2) A.sign('春申江大厦',0,.545,w*.855,4.36,5.29,gold)
    }
  })
  A.frame(-.24,.62,.26,()=>{
    A.box(0,0,21.92,28.9,65.45,69.41,red,TILE)
    A.box(0,0,22.16,29.14,69.41,69.68,zinc,METAL)
    pair(t=>A.frame(0,0,t*PI/2,()=>A.panel(0,10.984,26.94,66.16,68.52,0x446581,GLASS,1.49,2.46)))
    A.box(0,-1,15.38,15.18,69.68,72.64,0x755247,SCREEN)
    plant(A,.73,10.39,14.34,4.21,69.68,1.79,4)
    A.detail(()=>row(13,16.42,u=>A.box(u,-1,.134,15.16,72.64,72.78,zinc,METAL)))
  })
}

// Aerial + both street directions: the oblique and vertical photographs
// resolve false nearest-neighbour matches on this unusually compact block.
const square='https://www.archdaily.com/1041842/the-ecological-kaleidoscope-of-east-nanjing-road-century-square-reborn-embt-plus-tjad'
const retrofit='https://m.thepaper.cn/baijiahao_25926333'
const plate='https://www.lightthecity.cn/info?id=1044'
// Side streets and narrow setbacks need deliberate sightlines. These are
// inspection views only: they never move the player or alter the search pin.
const inspection = {
  1196401624:{eye:[-2320,3,-27],target:[-2336,11,-57],fov:57},
  1196417814:{eye:[-2323.51,2.83,-80.73],target:[-2318.19,3.295,-79.61],fov:77},
  159947152:{eye:[-2375,44,-93],target:[-2304,52,-11],fov:66},
  160964963:{eye:[-2262,7,-75],target:[-2255,12,-52],fov:83},
  756801863:{eye:[-2608,34,-122],target:[-2552,36,-77],fov:68}
}
function entry(id,name,aliases,height,build,address,refs,facadeNormal=[.17,-.985]) {
  return {id:'w'+id,name,aliases:[...aliases,address],height,build,address,refs,facadeNormal,
    ...(inspection[id]?{inspectionCamera:inspection[id]}:{}),measured:false,heightSource:'heritage_visual'}
}
export const centerEntries = Object.freeze([
  entry(1196661446,'沈大成与三阳南货（原春申江大楼）',['沈大成','三阳南货','森之峡谷','南京东路636号','Shen Da Cheng'],26.24,springArcade,'南京东路626–636号',
    [retrofit,square,'https://english.shanghai.gov.cn/en-Snack-travelinshanghai/20250124/040bd3004128468d9c9628b568979e07.html','https://sghexport.shobserver.com/html/baijiahao/2023/12/18/1207493.html'],[-.61,-.79]),
  entry(1196661447,'上海市第一医药商店',['第一医药','Shanghai No. 1 Dispensary'],31.26,dispensary,'南京东路616号',
    [square,plate,'https://www.archina.com/index.php?a=show&g=works&id=14657&m=index','https://wenhui.whb.cn/zhuzhan/yiliao/20230510/520498.html']),
  entry(1196661448,'ZARA 南京东路店',['Zara','Zara Shanghai East Nanjing'],42.32,fashionCourt,'南京东路592号',
    [square,plate,'https://www.zara.cn/cn/zh/stores-locator/zara-shanghai-east-nanjing-s3962','https://you.ctrip.com/sight/shanghai2/3739.html']),
  entry(1196661449,'丝绸商厦（LILY）',['Lily','上海丝绸商厦','Silk Mansion'],24.33,silkStudio,'南京东路588号',
    [square,'https://shanghai.chinatax.gov.cn/zcfw/zcfgk/jckss/201512/t420910.html','https://www.sohu.com/a/347463010_186647']),
  entry(1196661450,'阳光大厦（FILA）',['斐乐','FILA 上海一号店','阳光大厦'],26.57,sunshine,'南京东路580号',
    [square,retrofit,'https://finance.eastmoney.com/a/202601303637683161.html']),
  entry(1196661451,'旅游纪念品商厦（TOP TOY）',['TOP TOY','TOPTOY','旅游纪念品商厦'],28.26,touristHall,'南京东路558号',
    [square,retrofit,'https://xl-muse.com/index.php?ac=article&at=read&did=399','https://th.trip.com/moments/detail/shanghai-2-133825883/']),
  entry(1196661452,'周大福与原三星大楼',['周大福','原三星大楼','南京东路550号','Chow Tai Fook'],23.39,jewelAndScreen,'南京东路542–550号',
    [square,retrofit,'https://www.ctf.com.cn/zh-hans/news/info_24618.html']),
  entry(1196661453,'真老大房',['真老大房南京东路店','Zhen Lao Da Fang'],19.45,bakery,'南京东路536号',
    [square,retrofit,'https://www.sohu.com/a/420191861_635142','https://www.mapple.net/global/article/47518/'],[.61,-.79]),
  entry(1196661454,'扬州饭店',['扬州饭店福建中路店','Yangzhou Restaurant'],14.85,yangzhou,'福建中路345号',
    ['https://ditu.amap.com/place/B00155HD16','https://hillsshanghai.com/blogs/explore-shanghai/where-to-eat-2','https://www.hungryonion.org/t/shanghai-yangzhou-fan-dian/45494'],[.945,.327]),
  entry(1196401624,'老凤祥银楼名品楼与耐克体验店',['老凤祥名品楼','南京东路512号','Nike 南京东路体验店','老凤祥银楼名品楼'],25.51,phoenix,'南京东路512、518–522号',
    [retrofit,'https://m.thepaper.cn/baijiahao_24776983','https://www.51ldb.com/shsldb/xf/content/0196619a2222c0010000d7c90f012edc.htm','https://www.nike.com/retail/s/耐克上海南京东路体验店'],[-.55,-.835]),
  entry(1196417813,'天惠天沿街商楼',['天惠天','虹庙前街'],16.06,tianhui,'南京东路 · 虹庙南侧',
    ['https://www.openstreetmap.org/way/1196417813','https://www.openstreetmap.org/node/476784282','https://www.sohu.com/a/502782837_121124422'],[.4,-.916]),
  entry(1196417814,'保安司徒庙旧址（虹庙）',['红庙','虹庙','保安司徒庙','Hong Temple'],9.23,hongTemple,'石潭弄48号',
    ['https://www.meet-in-shanghai.net/cn/district-level-cultural-relics-protection-point/the-site-of-the-former-szeto-temple-292206/','https://www.sixthtone.com/news/1002967/the-many-lives-of-hong-temple','https://www.openstreetmap.org/node/11101896468','https://www.thepaper.cn/newsDetail_forward_13131020'],[-.958,-.285]),
  entry(1197009294,'石潭弄口窄面商楼',['石潭弄沿街建筑'],14.19,laneShop,'南京东路 · 巾帼大楼西邻',
    ['https://www.openstreetmap.org/way/1197009294','https://www.sohu.com/a/502782837_121124422','https://www.sohu.com/a/595377086_120370336'],[.39,-.921]),
  entry(1197009293,'巾帼大楼（张小泉）',['张小泉','巾帼大楼','南京东路490号','张小泉剪刀'],18.75,scissors,'南京东路490–496号',
    ['https://www.zhangxiaoquan.cn/service','https://www.sohu.com/na/448463082_114778','https://www.sohu.com/a/595377086_120370336'],[.374,-.927]),
  {...entry(756801872,'女子银行旧址（工商银行）',['女子商业储蓄银行','保安坊','工商银行南京东路支行','女子银行大楼'],28.25,womensBank,'南京东路480号',
    ['https://www.meet-in-shanghai.net/cn/district-level-cultural-relics-protection-point/former-site-of-the-womens-bank-766182/','https://www.sohu.com/a/714714757_121124391','https://www.sohu.com/a/448061114_99917329'],[.356,-.934]),year:1929},
  {...entry(159947152,'上海丽笙精选海仑宾馆',['海仑宾馆','Radisson Collection Hyland Shanghai','Sofitel Hyland'],110.94,hyland,'南京东路505号',
    ['https://www.radissonhotels.com/en-us/hotels/radisson-collection-hyland-shanghai','https://www.sig-am.com/uploadfile/2025/0620/20250620014706360.pdf#page=4','https://www.klook.com/hotels/detail/620184-radisson-collection-hyland-shanghai/','https://www.1000meetings.com.sg/meeting-destination/28364/radisson-collection-hyland-shanghai/'],[-.68,.734]),year:1993,yearKind:'试营业'},
  entry(160964963,'曼克顿广场（波司登登峰店）',['曼克顿广场','波司登','BOSIDENG','南京东路463号','名创优品','Manhattan Plaza'],33.84,manhattan,'南京东路463–479号',
    ['https://openformatdesign.com/zh/projects/project-1/bosideng-shanghai-summit-ascent-flagship','https://nowre.com/fashion/1002032/bosidengnandongdengfengdianqimu/','https://poi.mapbar.com/shanghai/MAPISPZEYPZICATMSATEC'],[-.356,.934]),
  entry(756801863,'春申江大厦（浙江中路）',['春申江大厦','汉庭酒店南京路步行街中心店','浙江中路400号','Chunshenjiang Tower'],72.78,redGranite,'浙江中路398–400号',
    ['https://www.chunshenjiang.cn/','https://www.amap.com/place/B00152C821','https://hotels.ctrip.com/hotels/5015764.html'],[-.97,-.249]),
])
