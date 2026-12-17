import * as T from 'three'
import {batch} from './metro-geometry.js'
import {doorPitch,trainS as S,lines,stations} from './metro-route.js'

const ivory=0xf4f2e8,steel=0xc1c5c2,black=0x20282d,olive=0xabb744
// Shared platform door spacing is deliberate: rolling stock here is an
// interpretation for the walkable set, not an engineering dimension model.
// Line 8 AC15/08C03 and Line 10 AC13/10A01 have different fit-outs.
const stock={
  2:{floor:0x4d5052,belt:0x7ba248,door:0x333d40,trim:0x738376,
    seats:[0x384d38,0x557150,0x729262,0xaacc8d,0x94b478,0x8aaa72,0x809c66,0x91b074,0xabc692]},
  8:{floor:0x637580,rail:0x1c60b1,belt:0x2173ae,door:0x283943,trim:0x345777,
    seats:[0x364c60,0x547791,0x78a4bd,0x9fc4dd,0x8bb7d2,0x88b0d0,0x72a2c5,0x81b0d3,0xa6c9dc]},
  10:{floor:0x424347,rail:0xccd1cb,belt:0xb482ba,door:0x222632,trim:0x7c737a,
    seats:[0x574965,0x8f749a,0xb491be,0xd4b4de,0xc6a4d1,0xc0a0c9,0xb995ca,0xc0a4cf,0xdebee3]}
}
function fitOut(b,x,sg,number){
  const {box,quad,rail,tube}=b,car=stock[number],azure=number===8
  const z=v=>S+sg*v
  for(const dir of [-1,1]){
    const u=x+dir*1.386
    const foot=[u,.443,z(.813)]
    // Seat-end screens, paired flared uprights, bonded grip sleeves. Keep
    // the central aisle and the centre of every working door free of bars.
    if(number===2){
      quad([u,.284,z(1.39)],[u,.38,z(.794)],[u,.553,z(.799)],[u,1.039,z(1.234)],ivory)
      quad([u,.284,z(1.39)],[u,1.039,z(1.234)],[u,1.039,z(1.391)],[u,1.039,z(1.391)],ivory)
      rail([[u,.577,z(.804)],[u,.811,z(.986)],[u,1.041,z(1.23)],[u,1.041,z(1.391)]],.017,steel,8)
    }else if(!azure){
      quad([u,.436,z(1.39)],[u,.39,z(.794)],[u,1.034,z(.8)],[u,1.141,z(1.39)],0xe9e8df)
      rail([[u,1.036,z(.799)],[u,1.082,z(.995)],[u,1.14,z(1.39)]],.017,0xb9bdb9,7)
      rail([[u,.456,z(1.39)],[u,.405,z(.838)],[u,.462,z(.793)],[u,.99,z(.793)]],.021,steel,7)
    }else{
      quad([u,.381,z(1.394)],[u,.406,z(.811)],[u,.768,z(.816)],[u,.98,z(1.391)],0xedece7)
    }
    const bend=[foot,[u,.791,z(.79)],[u,1.087,z(.79)],[u,1.26,z(.816)],[u,1.49,z(.88)],
      [u,1.701,z(.983)],[u,1.91,z(1.112)],[u,2.067,z(1.206)]]
    rail(bend,.023,steel,9)
    rail([[u,1.082,z(.79)],[u,1.166,z(.78)],[u,1.995,z(.713)],[u,2.048,z(.716)]],.021,steel,8)
    if(azure){
      tube([u,.483,z(.794)],[u,1.126,z(.791)],.042,car.rail,10)
      for(const y of [.481,1.113])box(u,y,z(.793),.086,.031,.087,car.trim)
    }
    tube([u,2.025,z(.715)],[u,2.205,z(.716)],.019,steel,7)
  }
  // Canted glossy valance, a cool reflection inset, upper luggage vents.
  box(x,2.064,z(1.32),2.901,.054,.131,car.trim)
  for(let i=-2;i<=2;i++){
    const u=x+i*.496
    quad([u-.234,.897,z(1.364)],[u+.234,.897,z(1.364)],[u+.088,1.734,z(1.366)],[u-.353,1.734,z(1.366)],0xc2d6d6,.47,'glass')
  }
}
function trainFinish(b,kind){
  const {box,quad}=b,car=stock[kind],azure=kind===8
  for(const q of [-1,1]){
    const z=v=>S+q*v
    box(0,2.241,z(.176),22.651,.029,.349,azure?0x888e91:0x888984)
    for(const [v,w,c] of [[.072,.026,0xacaeac],[.211,.049,0x7b8282],[.314,.034,0xadb2b2]]){
      box(0,2.217,z(v),22.68,.028,w,c)
    }
    for(let i=0;i<22;i++){
      const x=-10.47+i*.99
      box(x,2.214,z(.177),.012,.028,.348,0x616969)
      if(azure&&i%3===0){
        box(x,2.166,z(.513),.455,.061,.111,0x677475)
        for(let j=0;j<5;j++)box(x-.191+j*.092,2.127,z(.513),.036,.024,.111,steel)
      }
      if(!azure){
        const t=(i%2)*.058
        quad([x,2.213,z(.021)],[x+.82,2.213,z(.045)],[x+.88,2.213,z(.11+t)],[x+.104,2.213,z(.174+t)],
          car.trim,[.83,1.28,1.1,.79])
      }
    }
    for(const d of [-1,1]){
      const x=11.087*d
      box(x,1.091,z(1.146),.172,2.081,.51,0xe0e1de)
      box(x-.09*d,1.324,z(1.146),.021,.642,.283,0x839092)
      box(x-.11*d,1.311,z(1.146),.016,.573,.219,0xeff5f0)
      for(let k=0;k<6;k++)box(x-.123*d,1.452-k*.056,z(1.146),.009,.024,.142,car.trim)
    }
  }
}


function route(b,line) {
  return b.plate('route',630,70,(g,text)=>{
    g.fillStyle='#f8f8f4';g.fillRect(0,0,630,70)
    g.fillStyle=line.color;g.fillRect(18,32,594,4)
    const names=line.stops.map(id=>stations[id].name)
    for(let i=0;i<names.length;i++){
      const x=64+502*i/(names.length-1)
      g.fillStyle='#b74c41'
      g.beginPath();g.arc(x,34,6,0,Math.PI*2);g.fill()
      text(names[i],x,i%2?54:15,14,'#2d373b',550,110)
    }
  })
}
function shellWindow(b,x,s,sig,stripe){
  const {box}=b
  box(x,.39,s,3.05,.78,.09,ivory)
  box(x,2.02,s,3.05,.5,.09,ivory)
  const u=s+sig*.059
  box(x,.56,u,3.05,.114,.022,stripe)
  for(const sign of [-1,1]){
    box(x+sign*1.244,1.28,s,.57,1.05,.095,ivory)
    box(x+sign*.962,1.28,s,.065,1.05,.11,black)
    box(x,1.28+sign*.511,s,1.98,.06,.11,black)
  }
  box(x,1.28,s,1.90,1.01,.01,0x4c8797,'glass')
}
// The reference car uses a warm, speckled rubber floor and soft lamp bands.
function rubberFloor(number){
  const mat=new T.MeshBasicMaterial({color:stock[number]?.floor??0x343539,toneMapped:false})
  mat.customProgramCacheKey=()=> 'metro-cabin-floor-v1'
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 matpos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nmatpos=position.xy;')
    shader.fragmentShader='varying vec2 matpos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      float grain=fract(52.982*fract(dot(floor(matpos*181.),vec2(.06711056,.00583715))));
      float dots=smoothstep(.955,1.,grain)*clamp(.004/max(.0001,length(fwidth(matpos))),.25,1.);
      float stripe=exp(-pow(8.*abs(abs(matpos.y)-.49),2.));
      diffuseColor.rgb*=.55+.37*smoothstep(.0,.51,1.09-abs(matpos.y));
      diffuseColor.rgb+=vec3(1.,.93,.85)*(.046*stripe+(.13+.06*stripe)*dots);
    `)
  }
  const m=new T.Mesh(new T.PlaneGeometry(22.87,2.89),mat)
  m.rotation.x=-Math.PI/2
  m.position.set(0,.041,-S)
  return m
}
function seat(b,x,sgn,number){
  const {box,quad,tube,rail}=b
  const z=v=>S+sgn*v
  const layers=[[1.39,.23],[.94,.27],[.82,.39],[.824,.461],[.98,.436],[1.21,.44],[1.295,.49],[1.32,.58],[1.357,.846],[1.39,.88]]
  const tints=stock[number]?.seats??[0x406877,0x578f9a,0x74b9c8,0xa6e2e6,0x94d4dc,0x8bcdd7,0x81c1cd,0x88cdd4,0xaeecf0]
  box(x,.18,z(1.232),2.74,.29,.38,0xc8c9bd)
  for(let i=1;i<layers.length;i++){
    const [u,y]=layers[i-1],[v,w]=layers[i]
    const shine=[.62,.63,.76,1.11,.96,.83,.92,1.02,1.14,.98]
    if(number===2){
      // Gently scalloped green shells on the Line 2 benches.
      for(let j=0;j<30;j++){
        const A=j*2.776/30-1.388,B=A+2.776/30
        const p=(U,Y,Z,k)=>{
          const lip=.5+.5*Math.cos(k*Math.PI*.4)
          return [x+U,Y+lip*.016,z(Z-lip*.021)]
        }
        const l=.82+.13*Math.cos((j+.5)*Math.PI*.4)
        quad(p(A,y,u,j),p(B,y,u,j+1),p(B,w,v,j+1),p(A,w,v,j),tints[i-1],
          [l*shine[i-1],l*shine[i-1],l*shine[i],l*shine[i]])
      }
      continue
    }
    quad([x-1.388,y,z(u)],[x+1.388,y,z(u)],[x+1.388,w,z(v)],[x-1.388,w,z(v)],tints[i-1],
      [shine[i-1],shine[i-1],shine[i],shine[i]])
  }
  if(stock[number]){
    fitOut(b,x,sgn,number);return
  }
  for(const d of [-1,1]){
    const xx=x+d*1.392
    quad([xx,.27,z(1.41)],[xx,.41,z(.82)],[xx,.54,z(.84)],[xx,.91,z(1.41)],0x83c9d1)
    const curved=[]
    for(let i=0;i<=8;i++){
      const a=i*Math.PI/16
      curved.push([xx,.46+.5*Math.sin(a),z(1.36-.56*Math.cos(a))])
    }
    rail(curved,.021,steel)
    tube([xx,.96,z(1.36)],[xx,.96,z(1.45)],.024,steel)
    tube([xx,.44,z(.81)],[xx,1.215,z(.81)],.018,steel)
    tube([xx,1.215,z(.81)],[xx,1.35,z(1.408)],.018,steel)
  }
}
function handles(b,x0,x1,s,number){
  const {box,tube,rail}=b
  tube([x0,2.043,s],[x1,2.043,s],.022,steel,9)
  for(let x=x0+.36;x<x1;x+=.56){
    if(stock[number]){
      // Rectangular ad-grips, stepped clamps and lower rounded loop.
      const c=number===8?0xd2dbdc:0xbacac5
      box(x,2.039,s,.061,.075,.064,0x657073)
      box(x,1.974,s,.044,.087,.029,black)
      box(x,1.911,s,.162,.115,.03,c)
      box(x,1.912,s,.143,.091,.033,number===2?0x92232f:ivory)
      box(x,1.891,s,.112,.012,.036,number===2?ivory:stock[number].trim)
      box(x,1.921,s,.066,.013,.037,number===2?ivory:stock[number].belt)
      rail([[x-.075,1.871,s],[x-.081,1.805,s],[x-.065,1.781,s],[x+.065,1.781,s],[x+.081,1.805,s],[x+.075,1.871,s]],.012,c,7)
      continue
    }
    box(x,1.972,s,.038,.148,.028,0x313b3a)
    box(x,2.048,s,.053,.053,.06,0x465151)
    rail([[x-.015,1.925,s],[x-.086,1.81,s],[x-.07,1.786,s],[x+.07,1.786,s],[x+.086,1.81,s],[x+.015,1.925,s],[x-.015,1.925,s]],.012,0xaee6f1,6)
  }
}
function trainDoor(b,x,s,dir,stripe){
  const {box}=b
  box(x,.411,s,.774,.791,.057,0xdcdedb)
  box(x,1.95,s,.774,.32,.057,ivory)
  box(x,1.294,s,.501,.972,.015,0x5199a3,'glass')
  for(const k of [-1,1]){
    box(x+.325*k,1.288,s,.125,.995,.054,0xe6e9e3)
    box(x+.26*k,1.29,s,.032,.98,.065,black)
    box(x,1.295+.478*k,s,.552,.032,.065,black)
  }
  box(x-dir*.368,1.04,s,.025,2.07,.07,black)
  box(x,.556,s+(s<S?-1:1)*.036,.75,.117,.012,stripe)
  box(x,1.94,s,.14,.035,.069,0xe4bd42)
}
function ends(b,dir){
  const {box,tube}=b
  const x=dir*11.35
  box(x,1.1,S,.18,2.4,2.85,0xb1baba)
  box(x-dir*.1,1.16,S,.045,2.15,1.57,0x374644)
  for(const k of [-1,1]){
    box(x-dir*.14,1.06,S+k*.377,.025,2.078,.72,0xd6dbd6)
    box(x-dir*.169,1.33,S+k*.377,.017,.9,.612,0x445251)
    box(x-dir*.19,1.33,S+k*.377,.012,.83,.551,0x223434)
    tube([x-dir*.19,.4,S+k*.866],[x-dir*.19,1.84,S+k*.866],.021,steel)
  }
}
function neighbour(b,dir,stripe,number){
  const {box,quad}=b
  const x=dir*22.97
  box(x,.137,S,22.79,.29,2.96,0xb9c5c6)
  box(x,1.04,S,22.77,1.92,2.895,0x475058)
  box(x,2.22,S,22.77,.54,2.96,ivory)
  box(x,1.26,S-1.475,22.79,1.04,.01,0x587987)
  box(x,.4,S-1.48,22.79,.77,.035,ivory)
  box(x,.568,S-1.51,22.79,.11,.025,stripe)
  box(x,1.906,S-1.49,22.79,.21,.03,ivory)
  for(let i=-2;i<=2;i++){
    const u=x+i*doorPitch
    for(const sign of [-1,1]){
      box(u+sign*1.035,1.32,S-1.49,.60,1.11,.032,ivory)
      box(u+sign*.38,1.29,S-1.504,.07,1.05,.03,ivory)
    }
    box(u,1.082,S-1.505,.033,2.10,.028,black)
  }
  if(stock[number]){
    const azure=number===8,c=stock[number]
    for(const i of [-2,-1,0,1,2]){
      const u=x+i*doorPitch
      for(const side of [-1,1]){
        box(u+side*1.51,1.314,S-1.526,1.361,1.066,.027,0x182733)
        box(u+side*1.51,1.314,S-1.547,1.281,.93,.018,azure?0x47616e:0x566174)
      }
      box(u,.967,S-1.561,1.576,1.87,.016,c.door)
      for(const side of [-1,1]){
        box(u+side*.373,1.31,S-1.575,.572,.939,.015,0x4a656f)
        box(u+side*.373,.378,S-1.578,.697,.72,.015,azure?ivory:steel)
        box(u+side*.373,.575,S-1.592,.698,.124,.011,stripe)
      }
      box(u,2.537,S,.941,.171,1.68,steel)
    }
  }
  // Side-view end contours, windscreen and livery of the visible car noses.
  const p=(v,y,s)=>[dir*(34.35+v),y,S+s]
  const profile=number===2?[[0,-.18],[.55,-.05],[.68,.126],[.78,.747],[.613,2.121],[.348,2.351],[0,2.5]]:
    number===8?[[0,-.16],[.49,-.09],[.608,.139],[.616,.771],[.461,2.159],[.182,2.446],[0,2.524]]:
    number===10?[[0,-.15],[.65,-.087],[.739,.168],[.781,.693],[.637,2.123],[.319,2.431],[0,2.53]]:
    [[0,-.18],[.97,-.06],[1.18,.16],[1.2,.61],[.84,1.98],[.44,2.41],[0,2.49]]
  for(let i=1;i<profile.length;i++){
    const [a,y]=profile[i-1],[c,z]=profile[i]
    quad(p(a,y,-1.47),p(c,z,-1.47),p(c,z,1.47),p(a,y,1.47),i===4?0x29354a:number===10&&i===3?stripe:0xaab4bd)
    quad(p(0,y,-1.47),p(a,y,-1.47),p(c,z,-1.47),p(0,z,-1.47),i===4?0x637183:ivory)
  }
  if(stock[number]){
    const u=profile[3][0],v=profile[4][0],n=dir*(34.35+u)
    for(const d of [-1,1]){
      const s=1.061*d
      quad(p(u+.012,.784,s-.334),p(u+.012,.784,s+.334),p(v+.018,2.069,s+.249),p(v+.018,2.069,s-.249),0x18282d)
      box(n,.598,S+s,.047,.24,.668,0x193a50)
      box(n+dir*.029,.617,S+s,.048,.109,.396,0xffefcc,'lit')
      box(n+dir*.035,.582,S+s+d*.216,.041,.065,.118,0xffdeb2,'lit')
      box(n-.014*dir,.376,S+s,.041,.037,.599,stripe)
    }
    box(n+dir*.031,.414,S,.038,.68,.021,black)
    quad(p(-1.27,.56,-1.536),p(u-.003,.39,-1.536),p(u,.591,-1.536),p(-1.27,.689,-1.536),stripe)
    box(dir*34.87,.026,S,.334,.233,.45,0x3c464c)
    return
  }
  quad(p(-1.2,.6,-1.533),p(.86,.126,-1.533),p(1.18,.36,-1.533),p(-.83,.7,-1.533),stripe)
  box(dir*35.47,.438,S-.96,.1,.1,.39,0xffedcd,'lit')
  box(dir*35.47,.438,S+.96,.1,.1,.39,0xffedcd,'lit')
}
// Onboard LED next-stop display. Reuse the existing cabin atlas. Only
// eight UV scalars per display change when crossing a stop or switching
// direction. No texture upload, animation loop or separate mesh.
function ledPanels(b,number){
  const states=new Map(),order=lines[number].stops
  const warm=number===14||number===2
  for(const id of order){
    const a=stations[id]
    for(const current of [false,true]){
      const key=id+':'+Number(current)
      states.set(key,b.plate('led:'+key,422,61,(g,text)=>{
        g.fillStyle='#141b1d';g.fillRect(0,0,422,61)
        const c=warm?'#ff6453':'#f8d18c'
        text(current?'本站':'下一站',74,22,23,c,570)
        text(current?'THIS STOP':'NEXT STOP',74,47,13,c,410)
        text(a.name,270,21,26,c,590,270)
        text(a.en,270,47,14,c,410,270)
        if(warm){
          g.fillStyle='#00000036'
          for(let j=0;j<61;j+=4)g.fillRect(0,j,422,1)
        }
      }))
    }
  }
  const first=states.values().next().value
  let count=0
  for(const q of [-1,1]){
    if(warm){
      for(const x of [-6.5,6.5]){
        if(q<0)b.box(x,2.124,S,.202,.208,1.13,0xbcc2bf)
        b.label(first,x+q*.106,2.118,S,1.018,.149,q*Math.PI/2)
        count++
      }
    }else{
      b.box(q*11.035,1.991,S,.112,.189,1.47,0x858b8b)
      b.label(first,q*10.971,1.992,S,1.33,.169,-q*Math.PI/2)
      count++
    }
  }
  // These are intentionally the first labels emitted by the car batch.
  let last=null
  return (mesh,id,current)=>{
    const key=id+':'+Number(current)
    if(last===key||!states.has(key))return
    const uv=mesh.geometry.getAttribute('uv')
    for(let j=0;j<count;j++)uv.array.set(states.get(key),j*8)
    uv.addUpdateRange(0,count*8);uv.needsUpdate=true;last=key
  }
}


export function createTrain(number=14){
  const line=lines[number],stripe=stock[number]?.belt??(number===14?olive:Number.parseInt(line.color.slice(1),16))
  const car=new T.Group();car.name='Line '+number+' · passenger compartment'
  const b=batch('Line '+number+' · Shanghai Metro')
  const {box,quad,tube,label}=b
  const map=route(b,line)
  const sign=b.plate('screen',310,84,(g,text)=>{
    g.fillStyle='#1b3644';g.fillRect(0,0,310,84)
    g.fillStyle=line.color;g.fillRect(0,0,52,84)
    text(String(number),26,42,29,'#182123');text(line.stops.map(i=>stations[i].name).join(' · '),180,29,20,'#fff',600,245)
    text('SHANGHAI METRO   /   LINE '+number,180,59,14,'#a7e6e3')
  })
  const safety=b.plate('courtesy',205,58,(g,text)=>{
    g.fillStyle='#f7f5ed';g.fillRect(0,0,205,58);text('爱心专座',102,17,22,'#536728')
    text('PRIORITY SEATS',102,43,13,'#465034')
  })
  const moving=[batch('列车左门'),batch('列车右门')]
  box(0,-.04,S,23,.15,3,0x333339)
  box(0,2.337,S,23,.135,3,0xe9e8df)
  b.group.add(rubberFloor(number))
  if(stock[number])trainFinish(b,number)
  const alert=b.plate('alarm',120,182,(g,text)=>{
    g.fillStyle='#f4efdf';g.fillRect(0,0,120,182);g.fillStyle='#b4352c';g.fillRect(0,0,120,44)
    text('紧急呼叫',60,16,18);text('EMERGENCY',60,34,10)
    for(let i=0;i<8;i++){
      g.fillStyle='#626964';g.fillRect(17,55+i*6,i===7?52:87,3)
    }
    g.fillStyle='#192029';g.beginPath();g.arc(60,139,22,0,Math.PI*2);g.fill()
    g.fillStyle='#c53226';g.beginPath();g.arc(60,139,16,0,Math.PI*2);g.fill()
  })
  const display=ledPanels(b,number)
  for(const sg of [-1,1]){
    const s=S+sg*1.438
    const z=v=>S+sg*v
    box(0,2.244,z(.754),22.8,.054,.297,0xfffff8,'lit')
    box(0,2.246,z(.533),22.8,.028,.114,0x7a7d78)
    for(let j=0;j<5;j++)box(0,2.22,z(.481+.024*j),22.8,.014,.011,0x363c3e)
    for(let j=0;j<12;j++)box(-11+j*2,2.212,z(.754),.016,.017,.299,0x92968d)
    quad([-11.38,2.24,z(.927)],[11.38,2.24,z(.927)],[11.38,2.06,z(1.447)],[-11.38,2.06,z(1.447)],0xe3e4db)
    for(let i=-2;i<=2;i++){
      const x=i*doorPitch
      for(const d of [-1,1]){
        trainDoor(sg===-1?moving[(d+1)/2]:b,x+d*.39,s+sg*.065,d,stripe)
        box(x+d*.802,1.06,s,.037,2.10,.128,0x495157)
        if(d===sg){
          box(x+d*1.084,1.56,s-sg*.061,.206,.311,.024,0x968e8a)
          label(alert,x+d*1.084,1.56,s-sg*.076,.191,.292,sg<0?Math.PI:0)
        }
      }
      box(x,2.162,s,1.664,.168,.094,ivory)
      label(map,x,2.129,s-sg*.089,1.426,.162,sg<0?Math.PI:0)
      box(x,.044,z(1.35),1.55,.017,.2,steel)
      for(let k=0;k<8;k++)box(x-.7+k*.2,.055,z(1.253),.094,.009,.047,0xd9aa3d)
    }
    for(let i=-2;i<=1;i++){
      const x=(i+.5)*doorPitch
      shellWindow(b,x,s,sg,stripe)
      seat(b,x,sg,number)
      handles(b,x-1.38,x+1.38,z(.716),number)
      const angle=sg<0?Math.PI:0
      box(x,1.946,s-sg*.063,.834,.226,.024,0x788483)
      label(sign,x,1.946,s-sg*.081,.798,.203,angle)
      if(i===-2||i===1)label(safety,x+1.213,1.29,s-sg*.068,.393,.121,angle)
    }
    for(const d of [-1,1])box(d*10.635,1.095,s,1.46,2.23,.10,ivory)
    ends(b,sg);neighbour(b,sg,stripe,number)
    for(const i of [-1,1]){
      const x=i*10.12
      tube([x,.057,z(.839)],[x,2.255,z(.839)],.024,steel)
    }
  }
  const cabin=b.finish(),signs=cabin.children.find(m=>m.material?.map)
  car.add(cabin)
  const doors=moving.map(d=>d.finish());car.add(...doors)
  return {car,show:(id,current)=>display(signs,id,current),open(t){doors[0].position.x=-t*.815;doors[1].position.x=t*.815}}
}

export function createTunnel(){
  const b=batch('运行区间 · 灯槽与隧道衬砌')
  for(const side of [-1,1]){
    const s=S+side*2.64
    b.box(0,1.3,s,148,5.8,.16,0x151c20)
    for(let i=-19;i<19;i++){
      const x=i*3.82
      b.box(x,1.15,s-side*.14,.18,4.36,.17,0x303939)
      b.box(x-.37,1.27,s-side*.15,.09,1.6,.1,0x3a4142)
      if(i%2===0){
        b.box(x,1.49,s-side*.28,1.38,.098,.08,0xf4ffef,'lit')
        b.box(x,1.36,s-side*.23,1.78,.041,.052,0x8fa8a4,'lit')
      }
      if(i%3===0)b.box(x+1.3,.78,s-side*.29,.32,.47,.16,0x7e5034)
    }
    for(const y of [.48,.56,.66,1.84,1.95])b.box(0,y,s-side*.25,148,.044,.055,0x525056)
  }
  return b.finish()
}
