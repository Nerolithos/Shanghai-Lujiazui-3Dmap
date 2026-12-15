// Dongchang, Qixia Road. Map coordinates enter once; all geometry is in metres.
import * as T from 'three'
const {sin,cos,PI}=Math
const red=0xa95c55, cap=0xeadfcf, granite=0xc6bbae, slate=0x576571, trim=0x52483f, white=0xfcf7e9
const frame=(x,z,a)=>(u,v)=>[x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)]
function layer(group,name,material=new T.MeshLambertMaterial({vertexColors:true})) {
  const p=[],c=[],idx=[],rgb=new T.Color()
  function quad(a,b,d,e,color){
    const k=p.length/3
    rgb.setHex(color)
    for(const v of [a,b,d,e]){p.push(...v);c.push(rgb.r,rgb.g,rgb.b)}
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geo.setIndex(idx);geo.computeVertexNormals()
    const m=new T.Mesh(geo,material)
    m.castShadow=m.receiveShadow=true;m.name=name;group.add(m)
  }
  return {quad,finish,material}
}
function tools(layer,F){
  const pt=(x,y,z)=>{const [a,b]=F(x,z);return [a,y,b]}
  function box(x,y,z,w,h,d,col){
    const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h
    const ring=Y=>[pt(a,Y,l),pt(a,Y,r),pt(b,Y,r),pt(b,Y,l)]
    const u=ring(t),v=ring(y)
    layer.quad(...u,col)
    for(let k=0;k<4;k++){const j=(k+1)%4;layer.quad(v[k],v[j],u[j],u[k],col)}
    if(y>1)layer.quad(...v.reverse(),col)
  }
  function line(x,z,a,b,y,w,h,col){
    const dx=a-x,dz=b-z,L=Math.hypot(dx,dz)
    const f=frame((x+a)/2,(z+b)/2,Math.atan2(dz,dx))
    tools(layer,(u,v)=>F(...f(u,v))).box(0,y,0,L,h,w,col)
  }
  return {box,line,pt}
}
function sign(group,F,x,y,z,w,h,title){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#dfd4c1';ctx.fillRect(0,0,1024,128)
  ctx.fillStyle='#7b422d';ctx.font='bold 64px "Songti SC", serif';ctx.textAlign='center'
  ctx.fillText(title,512,87,986)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map}))
  const [a,b]=F(x,z),[e,n]=F(x+1,z)
  panel.position.set(a,y,b);panel.rotation.y=PI-Math.atan2(n-b,e-a);group.add(panel)
}
export function buildDongchangCampus(record,catalog){
  const campus=new T.Group(), school=new T.Group(), annexe=new T.Group()
  campus.add(school,annexe);campus.selection=school;campus.annexe=annexe
  campus.name='Dongchang · Qixia campus'
  const shell=layer(school,'Terracotta · limestone · cornices')
  // Fine mortar at walking distance only. Fade before a brick approaches pixel size.
  shell.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 schoolP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nschoolP=position;')
    s.fragmentShader='varying vec3 schoolP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(diffuseColor.r > diffuseColor.g * 2.1){
        vec2 xy = vec2(dot(schoolP.xz,vec2(1.31,.53)),schoolP.y);
        vec2 tile = xy / vec2(.36,.135);
        tile.x += .5*mod(floor(tile.y),2.);
        float fade=1.-smoothstep(.3,1.4,fwidth(xy.y)/.135);
        vec2 p=abs(fract(tile)-.5);
        float joint = smoothstep(.41,.49,max(p.x,p.y));
        float shade=fract(sin(dot(mod(floor(tile),37.),vec2(2.41,17.32)))*138.23);
        diffuseColor.rgb *= 1.+fade*(.15*joint+.14*(shade-.5));
      }`)
  }
  const glass=layer(school,'Classroom glazing',new T.MeshPhongMaterial({vertexColors:true,specular:0x8396a0,shininess:25}))
  const yard=layer(campus,'Forecourt and perimeter'),sport=layer(campus,'Track · pitches · hoops'),lab=layer(annexe,'Retained finance lab')
  const [[ex,ez],[sx,sz]]=record.outline
  const A=Math.atan2(sz-ez,ex-sx),F=frame(sx,-sz,A)
  const {box:b}=tools(shell,F),{box:g}=tools(glass,F)
  // Local +x runs along the street; the school portico faces -z.
  function range(x,z,w,d,h){
    b(x,.17,z,w,7.74,d,granite);b(x,7.91,z,w,h-7.91,d,red)
    b(x,7.64,z,w+.45,.33,d+.45,cap)
    b(x,h-.35,z,w+.54,.38,d+.54,cap)
    b(x,h+.03,z,w+.24,.62,d+.24,granite)
    b(x,h+.65,z,w-.6,.04,d-.6,0x918e86)
    b(x,h+.61,z,w+.42,.16,d+.42,cap)
    b(x,h+.77,z,w-.78,.03,d-.78,0x998e84)
  }
  range(29.5,10.16,59,20.32,25.7)
  range(73.5,10.16,29,20.32,21.6)
  range(8.3,36,16.6,31.36,21.65);range(50.7,36,16.6,31.36,25.55)
  range(29.5,61.66,59,20,25.5)
  // Each facade owns its own local axes; negative depth is outwards.
  function elevation(x,z,angle,n,span,floors,main=false){
    const L=frame(x,z,angle),G=(u,v)=>F(...L(u,v))
    const {box}=tools(shell,G),pane=tools(glass,G).box,step=span/n
    for(let i=0;i<n;i++){
      const u=(i+.5)*step, stair=main&&(i===2||i===6)
      if(stair)box(u,.4,-.09,step-.95,24.9,.24,0x786967)
      for(let j=0;j<floors;j++){
        if(main&&j<2&&i>=3&&i<=5)continue
        const base=j<2?j*3.72+.86:8.73+(j-2)*4.25
        const w=step-(stair?1.4:1.82),h=stair?3.54:j<2?2.64:2.31,v=stair?-.24:-.06
        pane(u,base,v,w,h,.14,(i+j)%3===0?0x486074:0x394a5e)
        box(u,base-.12,v-.12,w+.19,.14,.36,j<2?cap:0x804642)
        box(u,base+h*.68,v-.09,w,.081,.105,0xb4ada3)
        for(let k=1;k<4;k++)box(u+w*(k/4-.5),base,v-.12,k===2?.21:.083,h,.14,k===2&&!stair?(j<2?granite:red):0xaba9a3)
        if(!stair&&j>=2)box(u,base+h+.06,-.1,w+.08,.12,.28,0x8e433d)
      }
      if(i>0)box(i*step,8,-.12,.32,floors===6?17.3:13.3,.25,0xbb6356)
    }
  }
  elevation(0,0,0,9,59,6,true);elevation(59,0,0,5,29,5)
  elevation(88,0,PI/2,4,20.32,5);elevation(88,20.32,PI,5,29,5)
  elevation(59,20.32,PI/2,9,51.34,6);elevation(59,71.66,PI,10,59,6)
  elevation(0,71.66,-PI/2,12,71.66,5)
  elevation(16.6,51.68,-PI/2,5,31.36,5);elevation(42.4,20.32,PI/2,5,31.36,5)

  elevation(16.6,51.66,0,4,25.8,6);elevation(42.4,20.32,PI,4,25.8,6)
  b(29.5,.3,-.21,19.8,6.63,.55,trim);g(29.5,.43,-.56,17.8,5.93,.22,0x27394a)
  for(let i=-6;i<=6;i++)b(29.5+i*1.42,.44,-.73,.11,5.97,.1,granite)
  for(const dx of [-10,-7.9,-5.5,-3.35,3.35,5.5,7.9,10])b(29.5+dx,.21,-3.83,.78,7,.87,cap)
  b(29.5,6.72,-2.29,21.6,1.49,4.75,cap)
  sign(school,F,29.5,7.46,-4.68,12.2,1.4,'华东师范大学附属东昌中学')
  for(let k=0;k<4;k++)b(29.5,.18+k*.09,-5.85+k*.41,19,.11,.43,granite)
  // Recessed roof plant, vents, skylights and flashing.
  for(const [x,z,h] of [[6,12,26.5],[52,12,26.5],[29,59,26.3],[76,10,22.4]]){
    b(x,h,z,9,1.73,5,granite);b(x,h+1.73,z,9.34,.16,5.3,cap)
    for(let i=-2;i<=2;i++){b(x+i*1.44,h,z-3.7,1.27,.89,1.1,cap);b(x+i*1.44,h+.89,z-3.7,.91,.04,.81,slate)}
    for(let i=-2;i<=2;i++)b(x,h+.88+i*.18,z+2.53,5,.095,.09,slate)
  }
  const old=catalog.get('w957008801')
  if(old){
    const contour=old.outline.map(([x,y])=>new T.Vector2(x,-y))
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(contour,[])){
      const [p,q,r]=[i,k,j].map(t=>[contour[t].x,15.25,contour[t].y])
      lab.quad(p,q,r,r,granite)
    }
    contour.forEach((p,i)=>{
      const q=contour[(i+1)%contour.length],L=p.distanceTo(q)
      const box=tools(lab,frame(p.x,p.y,Math.atan2(q.y-p.y,q.x-p.x))).box
      box(L/2,.16,0,L+.14,15.09,.25,red)
      box(L/2,15,0,L+.56,.59,.61,cap)
      const n=Math.max(1,Math.round(L/3.63))
      for(let k=0;k<n;k++)for(let f=0;f<4;f++){
        box((k+.5)*L/n,1.1+f*3.6,0,L/n*.71,2.1,.34,0x45596c)
        box((k+.5)*L/n,1.1+f*3.6,0,.11,2.1,.4,cap)
      }
    })
  }
  const {box:y,line}=tools(yard,F)
  for(const side of [-1,1]){
    const x=36+side*18
    y(x,.19,-26,23,.11,30,0x779558)
    y(x,.31,-42,13,3.12,6,red);y(x,3.43,-42,13.64,.4,6.44,cap)
    y(x,.97,-45.07,10.78,1.89,.18,slate)
    for(let k=-5;k<=5;k++)y(x+k*.98,.94,-45.2,.09,2,.09,granite)
    y(36+side*8.2,3.48,-42.15,8.4,.41,6.1,cap)
    y(36+side*4.4,.18,-44,.36,3.42,.36,cap)
    y(36+side*4.4,.18,-40,.36,3.42,.36,cap)
  }
  // Paving, steps, framing hedges and paired gate canopies.
  line(29.5,-5.72,36,-39,.255,7,.078,0x978e83)
  for(let k=0;k<23;k++){
    const x=29.68+k*.277,z=-6.72-k*1.42
    line(x-3.4,z-.665,x+3.4,z+.665,.333,.044,.012,granite)
  }
  for(const side of [-1,1]){
    const x=36+side*18
    y(x,.3,-32,20,.19,1.34,cap)
    y(x,.49,-32,19.4,.58,1.03,0x507038)
    for(let k=0;k<7;k++){
      y(x+side*8,.34,-12-k*2.66,.64,.1,2.08,0xc2bba8)
      y(x+side*5,.33,-12-k*2.66,.85,.61,2.5,k%2?0x769453:0x58733d)
    }
    y(36+side*9.4,3.89,-42,4,.08,4.3,0x83a056)
    y(36+side*20,3.84,-42,8.22,.08,4.5,0xaaa394)
    y(36+side*20,3.9,-42,7.83,.05,4.25,0x718a47)
    y(36+side*5.35,.19,-43,1.58,2.51,.21,trim)
  }
  function fence(X,x,z,a,v){
    const length=Math.hypot(x-a,z-v),n=Math.ceil(length/3)
    for(const h of [.27,1.12,2.25])X.line(x,z,a,v,h,.11,.09,trim)
    for(let i=0;i<=n*5;i++){
      const s=i%5?.047:.16
      X.box(x+(a-x)*i/(5*n),.19,z+(v-z)*i/(5*n),s,2.23,s,trim)
    }
  }
  fence({box:y,line},-5,-46,31.6,-46);fence({box:y,line},40.4,-46,76,-46)
  const field=frame(1057,98.42,-.0867),court=tools(sport,field)
  const {box:q,line:stripe,pt}=court
  q(0,.19,0,48,.13,92,0x628c5a)
  // Paint is actual concentric geometry: infield stays continuous when looking down.
  function arc(x,z,r,w,Y,col,start=0,end=2*PI){
    const point=(a,R)=>pt(x+cos(a)*R,Y,z+sin(a)*R)
    for(let i=0;i<48;i++){
      const u=start+(end-start)*i/48,v=start+(end-start)*(i+1)/48
      sport.quad(point(u,r),point(v,r),point(v,r+w),point(u,r+w),col)
    }
  }
  for(let j=-1;j<=5;j++){
    const r=j<0?17.62:17.64+j*1.14,w=j<0?5.8:.092,H=j<0?.337:.35,col=j<0?0xbd5342:white
    arc(0,22,r,w,H,col,0,PI);arc(0,-22,r,w,H,col,PI,2*PI)
    for(const s of [-1,1])q(s*(r+w*.5),H-.01,0,w,.01,44,col)
  }
  for(let k=-5;k<=5;k++)q(k*3,.32,0,3,.015,42,k%2?0x699952:0x749e59)
  const mark=(x,z,u,v)=>stripe(x,z,u,v,.34,.105,.012,white)
  mark(-14,0,14,0);arc(0,0,4,.11,.355,white)
  for(const s of [-1,1]){
    mark(s*14,-20,s*14,20);mark(-14,s*20,14,s*20)
    mark(-6,s*15,6,s*15);mark(s*6,15,s*6,20);mark(s*6,-15,s*6,-20)
    for(const side of [-1,1])q(side*2.06,.34,s*20,.1,2.16,.1,white)
    q(0,2.49,s*20,4.2,.11,.12,white)
    const z=s*28.2
    q(0,.33,z,25,.035,11.9,0x53887c)
    for(const v of [-1,1]){
      q(v*8.9,.365,z,4.6,.02,4,0x416897)
      stripe(-11.2,z+v*5.12,11.2,z+v*5.12,.39,.1,.01,white)
      stripe(v*11.2,z-5.12,v*11.2,z+5.12,.39,.1,.01,white)
      q(v*11.65,.37,z,.24,3.85,.24,0x226859);q(v*10.8,3.43,z,1.9,.18,.18,0x226859)
      q(v*9.82,3.17,z,.12,1.2,1.86,white);arc(v*9.45,z,.24,.065,3.41,0xcf532b)
      arc(v*6.5,z,1.93,.09,.394,white)
    }
    arc(0,z,1.87,.1,.396,white);stripe(0,z-5.1,0,z+5.1,.39,.1,.01,white)
  }
  fence(court,24,-45,24,45);fence(court,24,45,-20,45)
  const aux=tools(sport,frame(1003,134.72,-.408))
  aux.box(0,.2,0,46,.14,21,0x44836b)
  for(let i=-2;i<=2;i++){
    const x=i*8.6
    aux.box(x,.34,0,6.45,.03,13.8,white);aux.box(x,.37,0,6.17,.02,13.52,0x437998)
    for(const z of [-4,0,4])aux.box(x,.39,z,6.3,.012,.1,white)
    aux.box(x,.39,0,.1,.011,13.7,white)
  }
  // Join the city’s existing twig atlas and LOD pool instead of more draw calls.
  campus.canopies=new Map()
  function tree(G,x,z,i){
    const [u,v]=G(x,z),h=8.8+sin(i*13+u*.31)*1.35
    const key=(i%2?1:4)+':dongchang'
    if(!campus.canopies.has(key))campus.canopies.set(key,[])
    campus.canopies.get(key).push(new T.Matrix4().makeRotationY(u+v)
      .scale(new T.Vector3(h,h,h)).setPosition(u,.22,v))
  }
  for(let i=0;i<11;i++)tree(field,26,-41+i*8,i)
  for(let i=0;i<7;i++)tree(field,-27,-34+i*10,i)
  for(const v of [-1,1])for(let i=0;i<4;i++)tree(F,36+v*(12+i%2*9),-13-i*7.4,i)

  for(const m of [shell,glass,lab,yard,sport])m.finish()
  campus.userData.setNight=t=>glass.material.emissive.setRGB(.079*t,.063*t,.045*t)
  return campus
}
