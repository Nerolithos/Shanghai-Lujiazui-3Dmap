import * as T from 'three'
import {westStair,glassSided,westPortal} from './metro-west-portals.js'
import {stations,lines} from './metro-route.js'
import {batch,disposeTree} from './metro-geometry.js'
import {entryProfile,entryProjection,entryEnd,worldHeight,grade,top} from './metro-access-layout.js'

const ink=0x212a30,stainless=0xa2aaa7,warm=0xfff2d5
const twopi=2*Math.PI,axis=[-1,1],steps=32
const brightText=c=>c===lines[2].color||c===lines[10].color?'#192331':'#fff'
function signage(b,a){
  // Recreated typesetting, not photographic textures. The common Metro
  // mark is kept small and lit like its actual backlit housing.
  const sign=b.plate('lintel',734,96,(g,text)=>{
    const routes=a.lines
    let left=14
    for(const n of routes){
      const c=lines[n].color
      g.fillStyle=c;g.fillRect(left,17,57,62)
      text(n,left+28,50,43,brightText(c),610)
      left+=64
    }
    text('号线',left+35,37,24);text('Line '+routes.join(', '),left+34,67,14)
    text(a.name+'站',373,37,35,'#fff',550)
    text(a.en+' Station',373,72,15,'#f4f6ef',420)
    text(a.exit||'7',628,50,59,'#fff',550);text('号口',683,39,26)
    text('EXIT',683,67,12,'#f1f4f2',490)
  })
  const badge=b.plate('metro',94,94,(g)=>{
    g.clearRect(0,0,94,94)
    g.beginPath();g.arc(47,47,46,0,twopi);g.fillStyle='#fff';g.fill()
    g.beginPath();g.arc(47,47,42,0,twopi);g.fillStyle='#ba1535';g.fill()
    g.strokeStyle='#fff';g.lineWidth=6.8;g.lineJoin='round'
    g.beginPath();g.moveTo(4,48)
    for(const [x,y] of [[19,48],[30,33],[47,49],[63,33],[74,48],[91,48]])g.lineTo(x,y)
    g.stroke()
    g.beginPath();g.arc(47,47,29,.44,Math.PI-.44);g.stroke()
  })
  const board=b.plate('information',150,164,(g,text)=>{
    g.fillStyle='#e8e9e2';g.fillRect(0,0,150,164)
    g.fillStyle=a.color;g.fillRect(5,6,24,24);text(a.line,17,18,15,brightText(a.color),700)
    text(a.name+'站',89,19,17,'#24272a');text(a.en,75,45,11,'#41474a')
    g.strokeStyle='#959e98';g.lineWidth=1
    for(let y=58;y<143;y+=31){g.beginPath();g.moveTo(4,y);g.lineTo(146,y);g.stroke()}
    text('上海轨道交通',75,72,13,'#243139');text('SHANGHAI METRO',75,103,10,'#304051')
    text(a.exit+' 号出入口',75,140,17,'#243139')
  })
  return {sign,badge,board}
}
function panel(b,t,w,y,z){
  b.box(0,y,z+.053,w+.10,.69,.13,0x252d32)
  b.label(t.sign,0,y,z-.019,w,.64)
}
function roundel(b,t,x,y,s,size,angle=0){
  const side=Math.sin(angle),front=Math.cos(angle),slot=[x+side*.046,y,s+front*.046]
  b.tube([x,y,s],slot,size*.485,0x808581,24)
  b.label(t.badge,x-side*.021,y,s-front*.022,size,size,angle)
}
function post(b,u,s,y,r=.043){
  b.tube([u,y,s],[u,y+.87,s],r,stainless,9)
  b.tube([u,y+.865,s],[u,y+.9,s],r*.96,0xd4d9d3,9)
  b.tube([u,y-.024,s],[u,y+.031,s],r*1.65,0x79827c,11)
}
function outsideSteps(b,a,p){
  const {box,quad,rail}=b
  const h=s=>worldHeight(a,s)-grade
  let n=p.rise>.2?4:(p.rise?2:1)
  const end=-.68,start=-p.front,ds=(end-start)/n
  const width=p.kind==='ifc'?4.98:6.88
  for(let i=0;i<n;i++){
    const s=start+(i+.5)*ds,y=h(start+(i+1)*ds)
    box(0,y*.5-.052,s,width,y+.104,ds+.001,[0x999b94,0xa5a59c,0xa2a19a][i%3])
    box(0,y+.005,s-ds*.45,width-.05,.014,.037,0x696f69)
  }
  box(0,p.rise-.063,.662,width,.125,2.695,0xb3b0a3)
  for(let x=-width*.5+.29;x<width*.5-.12;x+=.55){
    box(x,p.rise+.001,-.17,.235,.018,.116,0xcc9d49)
    if(p.front>2)box(x,.009,start+.048,.215,.014,.070,0xcbaa58)
  }
  if((p.kind==='pavilion'&&a.theme!=='east2'&&a.theme!=='people2')||p.kind==='swept'||p.kind==='slate'){
    for(const d of axis){
      const x=d*(p.kind==='swept'?3.33:3.57)
      const span=westStair(a.theme)?p.front-.012:2.65
      box(x,h(-1.35)*.5-.06,-span*.5-.005,.32,h(-1.35)+.15,span,0xa8a69d)
      const points=[[x,.15,start+.04],[x,1.0,start+.04],[x,p.rise+1.0,end],[x,p.rise+1.04,-.07],[x,p.rise+.16,-.07]]
      rail(points,.038,stainless,9)
      for(let j=1;j<7;j++)post(b,x,start+(end-start)*j/7,h(start+(end-start)*j/7),.018)
    }
  }
}
function ifc(b,a,p,t){
  const {box,quad,tube}=b,trim=0x9a9d98
  for(const side of axis){
    box(side*2.68,1.72,.39,.38,3.46,1.12,0xbdb7aa)
    box(side*2.90,1.84,.065,.14,3.68,.19,trim)
    for(let j=0;j<4;j++)box(side*2.47,.7+j*.68,.3,.012,.014,.97,0x555a56)
    box(side*2.41,.97,1.38,.051,.314,2.12,0x6e766f)
  }
  box(0,3.56,.49,5.92,.27,1.62,trim)
  panel(b,t,4.87,3.10,.018)
  // Triangular flutes in pearl stone, etched glass and antiqued bronze.
  const s=.716,w=1.49
  for(let i=0;i<10;i++)for(let j=0;j<3;j++){
    if(j===0&&i>=3&&i<=6)continue
    const x=-7.45+i*w,y=[0,3.61,6.36][j],h=[3.61,6.36,8.34][j],k=(i+j*3)%4
    const m=[x+w*(k%2?.32:.64),y+(h-y)*(k<2?.25:.69),s-.048]
    const corners=[[x,y,s],[x+w,y,s],[x+w,h,s],[x,h,s]]
    const tints=[0x8fb5ba,0xd4cdbd,0x71969a,0x9fbdc3]
    for(let q=0;q<4;q++){
      const q0=corners[q],q1=corners[(q+1)%4]
      quad(q0,q1,m,m,tints[(k+q)%4])
      tube(q0,m,.014,0xb7bfbd,4)
    }
    box(x,(h+y)*.5,s-.026,.04,h-y,.047,trim)
    box(x+w*.5,h,s-.02,w,.041,.044,trim)
    if(i<3&&j===0){
      box(x+w*.5,1.8,s-.07,w-.041,3.59,.057,0x888067)
      for(let m=1;m<13;m++)box(x+m*w/13,1.8,s-.105,.014,3.57,.016,0xb1a88a)
    }
  }
  for(let j=0;j<8;j++)box(0,6.20+j*.06,.660,14.87,.036,.09,0x384346)
  roundel(b,t,3.68,3.89,.50,.79)
  for(let j=0;j<5;j++)box(j*.86-1.72,2.775,.5,.46,.035,.124,warm,'lit')
  box(2.75,1.49,.104,.275,.919,.06,ink);b.label(t.board,2.75,1.49,.067,.275,.91)
}
function gardenPavilion(b,a,p,t){
  const {box,tube}=b,w=8.38,d=p.depth
  box(0,4.19,d*.5+.01,w,.28,d,0xe2e1d9)
  box(0,4.38,d*.5+.01,w+.17,.104,d+.17,0xc5cbc9)
  box(0,4.02,d*.5+.01,w-.21,.081,d-.2,0xacb3ad)
  for(let s=.64;s<d;s+=.72)box(0,4.0,s,w-.32,.041,.017,0x7d8686)
  for(const q of axis){
    const x=q*4.02
    box(x,.35,d*.5,.36,.68,d,0xa3a8a1)
    box(x,1.38,d*.5,.16,.16,d,0xe1e2da)
    box(x,2.68,d*.5,.047,2.54,d-.42,0x7396a4,'glass')
    box(x,3.94,d*.5,.22,.12,d-.06,0xb5bfb6)
    for(let j=0;j<10;j++)box(x,2.34,.31+j*1.74,.148,3.83,.142,0xd3d9d0)
    for(let j=0;j<5;j++){
      tube([q*2.75,4.008,.8+j*3.5],[q*2.75,3.93,.8+j*3.5],.083,0x89928c,12)
      box(q*2.75,3.896,.8+j*3.5,.129,.028,.134,warm,'lit')
    }
    box(q*3.70,.23,d*.5,.49,.45,d,0xb6b5a7)
  }
  box(0,2.345,d-.04,8.18,3.28,.047,0x7d9299,'glass')
  box(0,4.033,d-.04,8.22,.18,.136,0x9aa8a3)
  for(let j=-3;j<=3;j++)box(j*1.039,2.17,d-.083,.075,3.7,.073,0xbac6bf)
  panel(b,t,7.12,3.50,.11)
  roundel(b,t,-3.78,2.58,.025,.7)
  box(3.53,1.75,.17,.48,1.42,.17,0xbfcac2)
  b.label(t.board,3.53,1.75,.078,.43,1.3)
}
function jadePortico(b,a,p,t){
  const {box,tube}=b
  const alabaster=0xc6c4b9,m=0x899990
  // The open mall arcade belongs to the footprint. Preserve street grade
  // under the original floors above and give the walkway a proper soffit.
  box(.61,.053,-6.48,9.71,.105,12.34,0xa6a59a)
  box(.50,6.15,-6.8,9.98,.12,12.25,0xaab5ad)
  box(-4.28,3.04,-6.79,.20,6.08,12.31,0x777e75)
  for(let s=-.5;s> -12.8;s-=.61){
    box(.61,.108,s,9.7,.011,.017,0x85867d)
    box(.50,6.074,s,9.94,.034,.022,0x808d85)
  }
  for(let i=-3;i<=4;i++)box(i*1.12,.11,-6.48,.02,.013,12.33,0x868980)
  for(const s of [-4.9,-9.3]){
    box(4.65,3.14,s,.54,6.26,.61,0xb3b9ad)
    box(4.65,.18,s,.63,.35,.68,0x86938a)
    box(.56,6.049,s-.94,.28,.053,.86,warm,'lit')
  }
  // Broad stone columns and the partially raised rolling shutter in the
  // recessed shopping-arcade entrance, rather than a generic kiosk.
  for(const side of axis){
    const x=side*4.0
    box(x,3.04,.55,.68,6.08,1.27,alabaster)
    box(x,.38,.31,.73,.76,1.55,0x87908c)
    for(let j=1;j<=7;j++)box(x,j*.755,.03,.69,.015,.022,0x787e76)
    box(side*3.87,1.73,3.0,.053,3.15,4.50,0x769b95,'glass')
    box(side*3.9,.49,3.0,.34,.80,4.45,0xadbaa9)
    for(let i=0;i<6;i++)box(side*3.88,1.98,.84+i*.803,.079,3.95,.039,m)
    box(side*3.93,3.14,3.0,.15,.053,4.7,m)
    box(side*4.72,3.01,1.79,.91,6.02,.42,0x4c5553)
    for(let j=0;j<21;j++)box(side*4.70,2.81+j*.132,1.567,.81,.038,.043,0x606966)
  }
  box(0,6.22,2.95,10.27,.33,6.38,0xd1d1c7)
  box(0,6.028,2.78,9.46,.129,6.24,0xa9b0ad)
  box(0,4.63,.43,7.82,2.87,.18,0x6f7879,'glass')
  for(let j=0;j<21;j++)tube([-3.89,3.26+j*.134,.321],[3.89,3.26+j*.134,.321],.017,0x89928b,6)
  for(let j=0;j<9;j++)box(j*.83-3.31,4.60,.325,.047,2.91,.04,0xa1a59f)
  box(0,3.128,.31,7.84,.11,.156,0x9ba49d)
  panel(b,t,6.82,2.99,1.87)
  for(const x of [-2.75,-1.17,1.17,2.75])for(const s of [1.31,2.97,4.71])
    box(x,5.96,s,.265,.055,.489,0xfaf4df,'lit')
  box(4.54,1.06,.4,.62,2.11,.243,0x2a303c)
  b.label(t.board,4.54,1.43,.259,.57,1.28)
  roundel(b,t,4.01,3.98,-.169,.64,Math.PI*.5)
}
function sweptCanopy(b,a,p,t){
  const {box,tube,quad}=b,w=7.86
  // Former Dongchang Road Exit 1: compressed raised front platform,
  // a folded stainless-steel canopy and outward-splayed cylindrical legs.
  const h=s=>3.96-.52*Math.sin(clamp01(s/12)*Math.PI/2)-.74*clamp01((s-.9)/12)
  const corner=(x,s,y=0)=>[x,h(s)+y,s]
  const n=15
  for(let i=0;i<n;i++){
    const s=p.depth*i/n,e=p.depth*(i+1)/n
    quad(corner(-w*.52,s),corner(w*.52,s),corner(w*.52,e),corner(-w*.52,e),0xc3c9c8)
    quad(corner(-w*.5,s,-.283),corner(w*.5,s,-.283),corner(w*.5,e,-.283),corner(-w*.5,e,-.283),0x9fa9a8)
    for(const side of axis){
      const x=side*w*.52
      quad(corner(x,s,-.28),corner(x,e,-.28),corner(x,e),corner(x,s),i%3?0x767e81:0x909a9a)
      if(i%3===0)tube(corner(x,s),corner(x,e),.025,0xaaaead,5)
    }
    box(0,h(s)-.3,s,w,.035,.018,0x808885)
  }
  for(const side of axis){
    const x=3.83*side
    box(x,.28,p.depth*.5,.4,.62,p.depth,0xa8aaa2)
    box(x,.615,p.depth*.5,.49,.128,p.depth+.07,0xc0bfb5)
    for(let j=0;j<4;j++){
      const s=1.20+j*3.16
      tube([x,.70,s+.51],[side*3.40,h(s)-.23,s-.33],.174,0xb6bab5,14)
      box(x,.70,s+.51,.43,.112,.43,0xc1c4bc)
      box(side*2.9,h(s)-.42,s+.35,.19,.053,1.39,warm,'lit')
    }
    box(side*3.52,2.06,1.19,.42,3.11,.62,0xadb0a0)
    box(side*3.52,.72,1.17,.51,.124,.72,0x959c93)
    box(side*3.83,1.09,8.23,.041,.87,9.22,0x789297,'glass')
  }
  box(0,p.rise+2.76,1.18,7.138,.27,.18,0xadb1a6)
  panel(b,t,7.52,3.66,-.025)
  roundel(b,t,4.025,3.55,.654,.73,Math.PI*.5)
}
const clamp01=t=>Math.max(0,Math.min(1,t))
function slateHouse(b,a,p,t){
  const {box,tube}=b
  // Silver panel datum, shallow parapet, steel fenced approach.
  const sides=[3.98,4.62], top=4.91
  for(const side of axis){
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const x=side*(3.82+j*.89),y=(i+.5)*1.18
      box(x,y,.557,.878,1.169,.192,[0x889096,0x93999e,0x969c9e,0x8d969b][(i+j*3)%4])
    }
    box(side*3.37,1.63,.42,.107,3.26,.282,0x63706c)
    box(side*3.50,1.68,4.267,.42,3.36,7.44,0x7e888a)
    box(side*5.99,2.43,4.26,.22,4.86,7.45,0x7b8589)
    const length=side>0?4.6:8.56
    for(let d=0;d<length;d+=.145){
      const s=1.76-d,x=side*sides[side>0?1:0],r=side>0?.038:.04
      box(x,1.19,s,.067,2.39,r*2,0xa5adae)
      if(side<0)box(x,2.17,s,.082,.08,r*2,0xbac2c0)
    }
    box(side*sides[side>0?1:0],.13,1.76-length*.5,.20,.23,length,0x999c92)
    for(let s=.68;s<4.9;s+=1.06)box(side*2.87,3.206,s+.73,.119,.04,.69,warm,'lit')
  }
  for(let j=0;j<11;j++){
    for(const y of [3.65,4.432])box(j*1.01-5.05,y,.54,1.0,.773,.16,0x8e989e)
    box(j*1.01-5.05,4.853,.654,1.0,.31,.3,0x99a1a2)
  }
  box(0,top,4.43,11.92,.152,8.56,0x9da5a8)
  box(0,4.829,8.62,11.91,.46,.185,0x717c80)
  box(0,3.25,.54,6.72,.23,.34,0x697276)
  panel(b,t,6.84,3.51,.34)
  roundel(b,t,5.04,2.44,.33,.96)
  box(3.93,1.31,.427,.48,1.29,.116,0x33403e)
  b.label(t.board,3.93,1.31,.361,.354,1.0)
}
const shells={ifc,garden:gardenPavilion,pavilion:gardenPavilion,portico:jadePortico,swept:sweptCanopy,slate:slateHouse}

// Exterior floor and indoor geometry share this one continuously walkable
// cutaway. The next (second) flight begins precisely at s=14 and y=11.
function firstStair(a){
  const p=entryProfile(a),b=batch(a.name+'站 · 地面至 B1'),{box,quad,rail,tube}=b
  // Exterior and the buried station deliberately share physical placement;
  // interior surface colors already contain soft directional lighting.
  const h=s=>worldHeight(a,s)-grade,start=2,end=12,step=(end-start)/steps
  const [wall,tile]=westStair(a.theme)??[
    [0xccbfae,0xadbec2,0xb7c9c0,0xc9c3b7,0xa4b4bf][p.code],
    [0xbab5a6,0xb2b8b8,0xa7aea5,0xc5bca7,0xa3aeb3][p.code]]
  const openSides=glassSided(a.theme)

  const seam=0x6a706d,slate=0x414a4e
  for(let i=0;i<steps;i++){
    const s=start+step*(i+.5),y=h(start+step*(i+1))
    box(0,y-.094,s,3.24,.188,step+.001,tile)
    box(0,y+.008,s+step*.414,3.23,.017,.044,i===0?0xd6ac47:seam)
    for(let j=-2;j<=2;j++){
      const x=j*.592+.09*Math.sin(i)
      box(x,y+.004,s,.013,.011,step*.87,i%2===0?0x888f86:0xafaca1)
    }
    for(const k of axis){
      const x=k*2.407
      box(x,y-.091,s,1.44,.184,step+.001,0x588080)
      for(let n=-1;n<=1;n++)box(x+n*.433,y+.003,s,.013,.009,step*.96,slate)
      box(x,y+.008,s+step*.45,1.436,.011,.019,0xd7b85b)
    }
  }
  box(0,-5.123,13,6.84,.246,2.032,tile)
  for(let i=-5;i<6;i++)for(const s of [12.25,12.8,13.35,13.9]){
    box(i*.618,-4.997,s,.013,.011,.528,0x7d8982)
    box(i*.618,-4.995,s-.265,.615,.01,.012,0x738079)
  }
  const range=[0,2,3.75,5.5,7.25,9.0,10.5,12,14.06]
  for(const k of axis){
    const x=k*3.429
    for(let i=0;i<range.length-1;i++){
      const s=range[i],e=range[i+1],hs=h(s),he=h(e)
      const up=v=>openSides?Math.min(v+3.53,.826):v+3.53
      const a0=[x,hs-.3,s],a1=[x,he-.3,e],a2=[x,up(he),e],a3=[x,up(hs),s]
      quad(a0,a1,a2,a3,wall,[.60,.56,1,1])
      quad([x-k*.015,hs+.13,s],[x-k*.015,he+.13,e],[x-k*.015,he+.31,e],[x-k*.015,hs+.31,s],slate,[.74,.74,1,1])
      if(!openSides||i>=5){
        const X=x-k*.014
        quad([X,hs+1.51,s],[X,he+1.51,e],[X,he+1.531,e],[X,hs+1.531,s],0x848d88)
      }
      box(x-k*.024,(hs+up(hs))*.5,s,.018,up(hs)-hs,.018,0x7b8780)
      // Daylight reaches the stair through the swept glass sides.
      if(i>(openSides?3:0)){
        const l=k*1.8
        quad([l-.065,hs+3.463,s],[l+.065,hs+3.463,s],[l+.065,he+3.463,e],[l-.065,he+3.463,e],i===1?0xffecb9:warm,1,'lit')
        if(k<0)quad([-3.43,hs+3.518,s],[3.43,hs+3.518,s],[3.43,he+3.518,e],[-3.43,he+3.518,e],0x9ca7a7,[.79,1,.935,.82])
        if(k<0&&i>2)box(0,hs+3.494,s,6.84,.042,.055,0x687880)
      }
    }
    for(const u of [1.67,3.14]){
      const x=k*u
      const path=[0,2,5.5,9,12,14.07].map(s=>[x,h(s)+.95,s])
      rail(path,u>2?.048:.035,u>2?0x3f4c52:0xb4c0bc,9)
      for(let i=0;i<12;i++){
        const s=.26+i*1.231
        post(b,x,s,h(s),u>2?.027:.022)
      }
      for(let i=0;i<path.length-1;i++){
        const [x,y,s]=path[i],[,Y,e]=path[i+1]
        quad([x,y-.815,s],[x,Y-.815,e],[x,Y-.06,e],[x,y-.06,s],0x86a9b7,1,'glass')
      }
    }
    // Covers the level pavement cut where the tiled retaining wall slips
    // below the modeled grade. These dark sill tiles border the aperture.
    for(let j=0;j<16;j++)box(k*3.53,.027,2.28+j*.722,.213,.10,.716,0xa8a89e)
    for(const s of [-.18,1.38]){
      box(k*1.67,h(s)+.44,s,.16,.836,.16,0x929e99)
      box(k*1.67,h(s)+.843,s-.089,.092,.051,.026,k>0?0x6ddec5:0xf1bc82,'lit')
    }
    tube([k*3.28,h(5)+1.86,5],[k*3.28,h(8)+1.86,8],.02,0xa0a49f,6)
  }
  return b.finish()
}
export function entrances(){
  const root=new T.Group();root.name='上海地铁 · 真实入口'
  for(const a of stations){
    const name=a.name+'站 · '+a.exit+' 号口',p=entryProfile(a)
    const placement=entryProjection(a),b=batch(name,{exterior:true}),t=signage(b,a)
    outsideSteps(b,a,p)
    if(westStair(a.theme))westPortal(b,a,p,t,{panel,roundel})
    else shells[p.kind](b,a,p,t)
    // Underlay sits below the lowest step nosing. At a distance the cut
    // always reads as an escalator bank, even with the detailed flight off.
    for(const [x,X,c] of [[-3.432,-1.65,0x435354],[-1.65,1.65,0x7d817d],[1.65,3.432,0x435354]]){
      const q=(u,s)=>[u,worldHeight(a,s)-grade-.249,s]
      for(const [s,e] of [[2,6.4],[6.4,12],[12,14.08]])
        b.quad(q(x,s),q(X,s),q(X,e),q(x,e),c,[1,1,.74,.74])
    }
    const entry=new T.Group();entry.name=name;entry.position.fromArray(placement.position)
    entry.position.y+=top;entry.rotation.y=placement.angle
    entry.userData.metroEntrance=a.i
    const skin=b.finish(),corridor=new T.Group()
    corridor.name=name+' · 近景梯段'
    corridor.visible=false
    entry.add(skin,corridor)
    entry.userData.skin=skin;entry.userData.corridor=corridor
    root.add(entry)
  }
  // Defer the ~12k-triangle escalators (including handrails, inlaid tiles
  // and treads) until needed. Hysteresis prevents camera-bounce rebuilds.
  root.userData.updateLOD=camera=>{
    for(const entry of root.children){
      const {skin,corridor,metroEntrance:i}=entry.userData
      const distance2=camera.position.distanceToSquared(entry.position)
      const near=distance2<(corridor.visible?155*155:112*112)
      if(near&&!corridor.children.length)corridor.add(firstStair(stations[i]))
      corridor.visible=near
      if(distance2>460*460&&corridor.children.length){
        disposeTree(corridor);corridor.clear()
      }
      for(const part of skin.children){
        if(part.name.endsWith(' · signs')||part.name.endsWith(' · light'))
          part.visible=distance2<400*400
        else if(part.name.endsWith(' · glass'))part.visible=distance2<670*670
      }
    }
  }
  root.userData.dispose=()=>disposeTree(root)
  return root
}
