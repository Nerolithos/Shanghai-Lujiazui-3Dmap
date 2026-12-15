// Guxiang Building: modelling axes +X towards #89, +Z across Jiujiang Road.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { heritageMaterial, metricUV } from './materials.js'

export function buildFtc(record, context) {
  const [a,b,, ,c] = record.rings[0]
  const w=Math.hypot(c[0]-a[0],c[1]-a[1]), d=Math.hypot(b[0]-a[0],b[1]-a[1])
  const root=new T.Group(), bins=new Map()
  root.name='古象大楼 · 外滩FTC'
  root.userData.buildingId=record.id
  root.position.set((a[0]+c[0])/2,0,(a[1]+c[1])/2)
  root.rotation.y=Math.atan2(a[1]-c[1],c[0]-a[0])
  const mat=heritageMaterial, stone=mat(0xe3d6c2), trim=mat(0xf1e7d4), joint=mat(0xb1a08e),
    block=mat(0xd2bda6,'ashlar'), bronze=mat(0x8d643e,'metal'), frame=mat(0x433830,'metal'),
    dark=mat(0x262221), glass=[0x365063,0x294053,0x52748a].map(k=>mat(k,'glass')),
    leaf=mat(0x526441,"limestone"), oak=mat(0x976747,'wood'), canvas=mat(0xfff1cf)
  let basis=new T.Matrix4()
  function add(m,g,x,y,z,rx=0,rz=0){
    g.rotateX(rx).rotateZ(rz).translate(x,y,z).applyMatrix4(basis)
    metricUV(g,m)
    if(!bins.has(m))bins.set(m,[])
    bins.get(m).push(g.index?g.toNonIndexed():g)
  }
  const box=(m,x,y,z,u,h,v,rx=0,rz=0)=>add(m,new T.BoxGeometry(u,h,v),x,y,z,rx,rz)
  const round=(m,x,y,z,r,h,rb=r,n=20)=>add(m,new T.CylinderGeometry(r,rb,h,n),x,y,z)
  function label(str,x,y,z,u,h,bg,ink){
    if(typeof document==='undefined')return
    const el=document.createElement('canvas')
    el.width=512;el.height=Math.round(512*h/u)
    const ctx=el.getContext('2d')
    ctx.fillStyle=bg;ctx.fillRect(0,0,512,el.height)
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink
    ctx.font='bold '+Math.floor(el.height*.64)+'px sans-serif'
    ctx.fillText(str,256,el.height*.54,475)
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    add(new T.MeshBasicMaterial({map}),new T.PlaneGeometry(u,h),x,y,z)
  }
  // Two wings stand proud of the four-storey recessed order.
  box(block,0,4.23,-d/2-.19,w,8.46,d-.38)
  box(stone,0,15.85,-d/2-.93,w,14.8,d-1.86)
  for(const s of [-1,1]){
    box(stone,s*(w/2+4.04)/2,15.85,-1,w/2-4.04,14.8,2)
    for(const x of [4.17,8.27,12.15])box(trim,s*x,15.8,.065,.31,14.7,.13)
    for(let y=9;y<23;y+=.78)box(joint,s*8.22,y,.004,7.49,.018,.017)
  }
  function sash(x,y,z,width,height,i){
    box(frame,x,y,z+.025,width,height,.065)
    box(glass[i%3],x,y,z+.066,width-.14,height-.14,.025)
    box(frame,x,y+.28*height,z+.1,width,.065,.055)
    box(trim,x,y-height/2-.045,z+.08,width+.19,.1,.25)
  }
  for(let row=0;row<5;row++){
    const y=10.48+row*3.56
    for(const s of [-1,1]){
      for(const x of [5.56,6.98,9.29,10.71])sash(s*x,y,0,1.29,2.13,row+(x>9?1:0))
      for(const x of [.88,2.24])sash(s*x,y,row===4?0:-1.86,1.15,2,row+1)
    }
  }
  for(const s of [-1,1]){
    const x=s*2.99
    round(stone,x,15.86,-.63,.53,13.38,.64,40)
    for(const [y,r,h] of [[8.8,.8,.27],[9.01,.73,.15],[9.14,.67,.1],[22.49,.61,.15],[22.68,.69,.24],[22.86,.79,.13]])
      round(trim,x,y,-.63,r,h,r,32)
    box(stone,x,23,-.63,1.61,.18,1.61)
  }
  for(let i=-8;i<=8;i++)round(trim,i*.265,8.75,.08,.046,.63,.076,8)
  box(trim,0,9.1,.08,4.63,.13,.21)
  box(stone,0,25,-d/2,w,3.8,d)
  for(const [y,v,h] of [[8.31,.2,.14],[8.49,.39,.21],[23.21,.22,.19],[23.39,.49,.17],[26.88,.28,.21]])
    box(trim,0,y,-d/2,w+v*2,h,d+v*2)
  // Full curved openings, not rectangular windows with a decorative arch on top.
  function opening(x,r,top,portal){
    const arc=new T.Shape()
    arc.moveTo(-r,0);arc.lineTo(-r,top);arc.absarc(0,top,r,Math.PI,0,true);arc.lineTo(r,0)
    add(glass[0],new T.ShapeGeometry(arc,24),x,0,-.353)
    const ring=new T.Shape()
    ring.moveTo(-r,top);ring.absarc(0,top,r,Math.PI,0,true)
    ring.lineTo(r+.17,top);ring.absarc(0,top,r+.17,0,Math.PI,false)
    add(frame,new T.ExtrudeGeometry(ring,{depth:.44,bevelEnabled:false,curveSegments:18}),x,0,-.34)
    for(const sign of [-1,1])box(frame,x+sign*(r+.085),top/2,-.12,.17,top,.44)
    for(let k=0;k<13;k++){
      const t=(k+.5)*Math.PI/13
      box(block,x+(r+.39)*Math.cos(t),top+(r+.39)*Math.sin(t),.04,.42,(r+.18)*.237,.19,0,t)
    }
    for(let k=-1;k<=1;k++)box(frame,x+k*r*.49,(top+r*Math.sqrt(1-k*k*.24))/2,-.29,.06,top+r*Math.sqrt(1-k*k*.24),.09)
    box(frame,x,top,-.29,2*r,.09,.09)
    if(!portal)box(bronze,x,4.94,-.2,r*2,1.11,.09)
  }
  for(const s of [-1,1]){
    for(const x of [5.97,9.25])opening(x*s,1.25,6.22,false)
    for(const [x,u] of [[3.61,1.88],[7.61,.45],[11.53,1.75]])box(block,x*s,3.085,-.15,u,6.17,.52)
    box(canvas,s*7.62,4.22,1.15,7.62,.12,2.61,.19)
    box(canvas,s*7.62,3.87,2.43,7.62,.26,.09)
    for(const x of [4.2,11.03])box(bronze,s*x,3.65,1.21,.047,.05,2.71,-.25)
    for(const x of [3.31,11.53]){
      round(oak,x*s,.35,1.01,.44,.68,.32,10)
      for(let i=0;i<5;i++)add(leaf,new T.DodecahedronGeometry(.32),x*s+.26*Math.cos(3*i),.85+.16*i,1+.25*Math.sin(3*i))
    }
    const tx=s*7.57
    round(frame,tx,.47,2.03,.057,.93);round(oak,tx,.96,2.03,.58,.09)
    for(const offset of [-1,1]){
      box(oak,tx+offset,.56,2.03,.52,.09,.49)
      box(oak,tx+offset*1.21,.89,2.03,.07,.65,.49)
      for(const i of [-.2,.2])for(const j of [-.19,.19])box(frame,tx+offset+i,.29,2.03+j,.04,.55,.04)
    }
  }
  opening(0,2.45,5.21,true)
  for(let k=0;k<4;k++)box(joint,0,.075+.14*k,.79-.23*k,5.08,.15,1.71-.46*k)
  box(bronze,0,4.45,.41,5.02,1.96,1.53)
  box(trim,0,4.5,1.18,4.94,1.84,.04)
  label('外滩 FTC',0,4.58,1.21,4.87,1.06,'#e1def7','#554e6c')
  for(const x of [-1.21,0,1.21])box(frame,x,4.47,1.225,.037,1.88,.046)
  // Glazed double doors, transom and paired brass pulls below the light box.
  for(const s of [-1,1]){
    box(frame,s*1.21,2,-.19,.11,2.93,.15)
    box(bronze,s*.16,1.66,-.08,.043,.71,.04)
    for(const y of [1.36,1.97])box(bronze,s*.16,y,-.18,.042,.04,.21)
    box(bronze,s*1.2,.69,-.19,2.35,.18,.13)
  }
  box(frame,0,3.05,-.16,4.92,.12,.13)
  box(bronze,0,3.41,.39,4.93,.08,1.48)
  label('69',-3.26,1.91,.126,.53,.34,'#19452f','#ffffff')
  // Upper terrace, setback pavilion and lateral fenestration (estimates).
  box(stone,0,28.65,-11.5,15,3.52,17)
  box(trim,0,30.47,-11.5,15.48,.19,17.48)
  box(stone,0,31.5,-14,7.7,2,6)
  for(let i=-4;i<=4;i++)sash(i*1.54,28.72,-3,1.28,2.21,i+4)
  for(const s of [-1,1]){
    box(stone,0,27.55,-d/2+s*(d/2-.14),w,1.15,.26)
    box(stone,s*(w/2-.14),27.55,-d/2,.26,1.15,d-.55)
    for(let j=0;j<4;j++){
      box(oak,s*10,27.27,-3-j*6,1,.61,4)
      for(let n=0;n<6;n++)add(leaf,new T.DodecahedronGeometry(.54),s*10,27.69,-1.35-j*6-n*.65)
    }
    basis.makeRotationY(s*Math.PI/2).setPosition(s*w/2,0,-d/2)
    for(let j=0;j<5;j++)for(let i=-3;i<=3;i++)sash(i*3.15,10.48+3.56*j,0,1.64,2,j)
  }
  basis.makeRotationY(Math.PI).setPosition(0,0,-d)
  for(let j=0;j<5;j++)for(let i=-4;i<=4;i++)sash(i*2.59,10.48+3.56*j,0,1.52,2,j)
  for(const [material,pieces] of bins){
    const mesh=new T.Mesh(mergeGeometries(pieces),material)
    mesh.castShadow=mesh.receiveShadow=!material.isMeshBasicMaterial
    root.add(mesh)
  }
  return root
}
