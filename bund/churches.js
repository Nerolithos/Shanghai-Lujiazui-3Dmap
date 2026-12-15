// Local survey axes: X along the nave, Z across. All elevations in metres.
// Historical references, centre lines and uncertainties: docs/churches.md.
import * as T from 'three'
import { heritageMaterial,metricUV } from './materials.js'

const stone=0xe2c9a5, chalk=0xf4e6cb, sill=0x988577, iron=0x393a3a, wood=0x593525
const pi=Math.PI, cos=Math.cos,sin=Math.sin
function workshop(r,origin,bearing,brick,slate){
  const g=new T.Group(), buffers=new Map()
  g.name=r.name;g.position.set(origin[0],0,origin[1]);g.rotation.y=-bearing
  function tri(c,...p){
    const kind=c===brick?'brick':c===slate?'slate':typeof c==='string'?'glass':'limestone'
    if(!buffers.has(kind))buffers.set(kind,{p:[],c:[]})
    const data=buffers.get(kind),rgb=new T.Color(c)
    for(const v of p){data.p.push(...v);data.c.push(rgb.r,rgb.g,rgb.b)}
  }
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,d,e,a)}
  function solid(c,x,z,y,w,l,h){
    const a=[x-w/2,y,z-l/2],b=[x+w/2,y,z-l/2],d=[x+w/2,y,z+l/2],e=[x-w/2,y,z+l/2]
    const [A,B,D,E]=[a,b,d,e].map(([u,v,t])=>[u,v+h,t])
    quad(c,a,A,B,b);quad(c,b,B,D,d);quad(c,d,D,E,e);quad(c,e,E,A,a);quad(c,A,E,D,B);quad(c,a,b,d,e)
  }
  function spire(x,z,y,a,b,h,c,n=8){
    const p=(r,i,k)=>[x+cos(pi*(2*i+1)/n)*r,k,z+sin(pi*(2*i+1)/n)*r]
    for(let i=0;i<n;i++){
      tri(c,p(a,i,y),p(b,i,y+h),p(a,i+1,y))
      if(b)tri(c,p(b,i,y+h),p(b,i+1,y+h),p(a,i+1,y))
    }
  }
  // Normal angle a; façade basis is shared by relief, reveals and stained glass.
  function face(x,z,a){
    const p=(u,y,d)=>[x+cos(a)*d-sin(a)*u,y,z+sin(a)*d+cos(a)*u]
    function trim(u,y,w,h,c=stone,d=.1,t=.12){
      const [X,,Z]=p(u,y,d)
      solid(c,X,Z,y,Math.abs(cos(a))*t+Math.abs(sin(a))*w,Math.abs(sin(a))*t+Math.abs(cos(a))*w,h)
    }
    function disk(u,y,r,d,c,n=24){
      for(let i=0;i<n;i++){
        const pt=j=>p(u+r*cos(2*pi*j/n),y+r*sin(2*pi*j/n),d)
        tri(c,p(u,y,d),pt(i+1),pt(i))
      }
    }
    function rose(u,y,r,d=.12){
      disk(u,y,r*1.13,d,sill);disk(u,y,r*1.07,d+.012,chalk);disk(u,y,r,d+.024,'#273240')
      for(let j=0;j<12;j++){
        const t=j*pi/6, v=u+r*.733*cos(t),h=y+r*.733*sin(t)
        disk(v,h,r*.185,d+.042,stone,10);disk(v,h,r*.14,d+.056,j%2?'#6c4851':'#47708a',10)
        for(let k=0;k<2;k++){
          const pt=(l,a)=>p(u+r*l*cos(a),y+r*l*sin(a),d+.038+k*.009)
          tri(k?'#66757a':stone,pt(.04,t),pt(.63,t+.18-k*.06),pt(.63,t-.18+k*.06))
        }
      }
      disk(u,y,r*.29,d+.06,chalk);disk(u,y,r*.2,d+.08,'#994b38')
    }
    function arch(u,y,w,h,style='point',d=.05){
      const round=style.startsWith('round'),door=style.includes('door'),slats=style==='bell'
      const R=w/2,rise=round?R:.8*w, spring=y+h-rise
      const path=(t,s,off)=>p(u+(R+s)*sin(t),spring+(rise+s)*cos(t)*(round?1:1-.53*Math.abs(sin(t))),off)
      const c=door?wood:slats?iron:'#374451',m=round?chalk:stone
      quad(c,p(u-R,y,d),p(u-R,spring,d),p(u+R,spring,d),p(u+R,y,d))
      for(let i=0;i<14;i++){
        const t=(i-7)*pi/14,v=t+pi/14
        tri(c,p(u,spring,d),path(t,0,d),path(v,0,d))
        quad(i%2&&style==='stripe'?brick:m,path(t,0,d+.03),path(t,.14,d+.03),path(v,.14,d+.03),path(v,0,d+.03))
        quad(sill,path(t,0,d),path(t,0,d+.03),path(v,0,d+.03),path(v,0,d))
      }
      for(let j of [-1,1])trim(u+j*(R+.056),y,.112,spring-y,m,d+.01,.1)
      trim(u,y-.116,w+.38,.145,m,d+.026,.21)
      trim(u,y,.066,h-.07,door?iron:m,d+.022,.052)
      if(slats)for(let i=y+.2;i<spring;i+=.29)trim(u,i,w,.085,0x6e6860,d+.05,.07)
      else if(!door)for(let i=y+.65;i<spring;i+=.9)trim(u,i,w,.043,iron,d+.03,.05)
      else for(let j of [.24,.74])trim(u,y+j*(spring-y),w,.087,iron,d+.06,.05)
    }
    return {trim,arch,rose,disk,p}
  }
  // Separate clerestory and transept shells; stone coping follows both pitches.
  function hall(x,z,L,W,e,ridge,a=0){
    const {p}=face(x,z,a)
    solid(brick,x,z,0,a?W:L,a?L:W,e)
    solid(sill,x,z,.05,(a?W:L)+.23,(a?L:W)+.23,.61)
    solid(stone,x,z,e-.31,(a?W:L)+.25,(a?L:W)+.25,.25)
    for(let s of [-1,1]){
      const l=s*L/2,w=s*(W/2+.2)
      tri(brick,p(-W/2,e-.03,l),p(0,ridge,l),p(W/2,e-.03,l))
      quad(slate,p(0,ridge,-L/2-.2),p(w,e-.14,-L/2-.2),p(w,e-.14,L/2+.2),p(0,ridge,L/2+.2))
      for(let k of [-1,1])quad(stone,p(0,ridge+.1,l+s*.24),p(w,e-.06,l+s*.24),p(w,e-.37,l+s*.24),p(0,ridge-.21,l+s*.24))
    }
    solid(iron,x,z,ridge-.07,a?.18:L+.6,a?L+.6:.18,.19)
  }
  function cross(x,z,y,size){
    solid(iron,x,z,y,.105,.105,size);solid(iron,x,z,y+size*.64,.12,.57*size,.105)
  }
  function tower(x,z,w,h,tip,mode){
    const red=mode==='holy', cream=mode==='joseph', body=cream?stone:brick
    solid(body,x,z,0,w,w,h)
    for(let y of [1,h*.42,h*.64,h-.66,h-.28])solid(cream?chalk:stone,x,z,y,w+.38,w+.38,.18)
    for(let i=0;i<4;i++){
      const a=i*pi/2,f=face(x+cos(a)*w/2,z+sin(a)*w/2,a)
      for(let side of [-1,1]){
        f.trim(side*(w*.5-.16),0,.46,h,cream?chalk:brick,.13,.43)
        for(let y of [1,h*.42,h*.64,h-.68])f.trim(side*(w*.5-.16),y,.64,.23,stone,.16,.59)
        f.arch(side*w*.188,h*.69,w*.24,h*.25,cream?'round':'bell')
        if(red)f.arch(side*w*.18,h*.46,w*.18,h*.14)
      }
      if(!red)f.rose(0,h*.53,w*.238)
      if(!(cream&&i===0))f.arch(0,1.05,w*.27,h*.28,cream?'round':'point')
      const X=x+cos(a+pi/4)*(w*.63),Z=z+sin(a+pi/4)*(w*.63)
      solid(body,X,Z,h,.67,.67,1.22);spire(X,Z,h+1.22,.56,0,red?3:1.7,slate,4)
    }
    spire(x,z,h,w*.54,w*.44,1.23,slate)
    spire(x,z,h+1.23,w*.44,.045,tip-h-2.86,slate)
    for(let t of [.23,.46,.7]){
      const r=w*.44*(1-t)+.078
      spire(x,z,h+1.23+(tip-h-2.86)*t,r,r-.019,.12,iron)
    }
    cross(x,z,tip-1.67,1.67)
  }
  function finish(){
    for(const [kind,data] of buffers){
      const geo=new T.BufferGeometry()
      for(let k of ['position','color'])geo.setAttribute(k,new T.Float32BufferAttribute(k==='position'?data.p:data.c,3))
      geo.computeVertexNormals()
      const mat=heritageMaterial(0xffffff,kind).clone()
      mat.vertexColors=true;mat.side=T.DoubleSide;metricUV(geo,mat)
      if(kind==='glass'){mat.emissive.set(0x2c2119);mat.emissiveIntensity=.38}
      const mesh=new T.Mesh(geo,mat);mesh.name=r.name+' · '+kind;mesh.castShadow=mesh.receiveShadow=true
      g.add(mesh)
    }
    return g
  }
  return {solid,hall,face,tower,cross,finish,quad,brick,slate}
}

function trinity(r){
  const {hall,face,tower,cross,finish,solid,quad,brick,slate}=workshop(r,[-809.51,-110.145],-.281,0xb85940,0x54585b)
  hall(-20.08,0,40.16,12,11.6,19)
  hall(-42.94,.78,6.52,11.9,8.65,14.3)
  hall(-34.39,9.95,9.5,11.97,7.54,13.65,pi/2)
  const chapel=face(-34.39,14.7,pi/2)
  chapel.rose(0,9.7,1.55)
  for(let i=-2;i<=2;i++)chapel.arch(i*1.94,1.5,1.25,5.12)
  for(let s of [-1,1]){
    solid(brick,-20.04,s*7.15,0,40.08,4.1,7.32)
    solid(sill,-20.04,s*10.88,0,40.08,3.5,.32)
    const side=face(-20.04,s*12.45,s*pi/2)
    quad(slate,side.p(-20.15,5.32,.24),side.p(20.15,5.32,.24),side.p(20.15,9.68,-6.56),side.p(-20.15,9.68,-6.56))
    const clerestory=face(-20.04,s*6,s*pi/2)
    for(let i=0;i<10;i++){
      const u=(i-4.5)*4
      clerestory.disk(u,10.55,.72,.09,stone);clerestory.disk(u,10.55,.53,.12,'#424748')
      if(s>0&&i>6)continue
      side.arch(u,1.14,1.41,4.94,'stripe',-3.18)
      // Through-arches: masonry above the soffit, no flat black backing.
      for(let j=-6;j<6;j++){
        const pt=k=>side.p(u+k/3,4.95-2.32*(1-Math.sqrt(1-Math.abs(k/6))) ,.04)
        const up=k=>side.p(u+k/3,5.31,.04)
        quad(brick,pt(j),up(j),up(j+1),pt(j+1))
        const edge=k=>pt(k).map((a,i)=>i===1?a+.21:a)
        quad(j%2?stone:0x873f31,pt(j),edge(j),edge(j+1),pt(j+1))
      }
      for(let k of [u-2,u+2]){
        if(i&&k===u-2)continue
        side.trim(k,.3,.46,2.65,stone,0,.51)
        for(let y of [.3,.49,2.62,2.83])side.trim(k,y,.72,.18,chalk,0,.7)
      }
    }
    side.trim(0,5.17,40.16,.17,sill,.04,.44)
  }
  const east=face(0,0,0),west=face(-46.2,.78,pi)
  east.rose(0,14.05,1.65);west.rose(0,10.44,1.52)
  for(let j=-2;j<=2;j++){
    east.arch(j*1.76,6.58,1.34,6.19-Math.abs(j)*.94,'stripe')
    west.arch(j*1.83,1.18,1.27,6.88-Math.abs(j)*.72)
  }
  for(let i=-1;i<=1;i++)east.arch(3.32*i,.38,2.85,5.41,'door')
  for(let s of [-1,1]){
    east.arch(s*7.61,.47,2.36,5.92,'stripe')
    for(let u of [5.42,8.97]){
      east.trim(s*u,0,.68,u===5.42?11.84:7.35,brick,.21,.87)
      for(let y of [.38,3.22,6.09])east.trim(s*u,y,.87,.23,stone,.29,1.02)
    }
  }
  for(let k of [-1,1]){
    const transept=face(-34.39+k*5.985,11.79,k>0?0:pi)
    for(let j of [-1,1])transept.arch(j*1.35,1.36,1.53,5.15,'stripe')
  }
  cross(.07,0,18.99,1.38)
  tower(-3.69,-16.78,6.89,26.62,48,'holy')
  return finish()
}
function union(r){
  const {hall,face,tower,cross,finish,brick}=workshop(r,[-630.60,-857.7],1.927,0x8c8170,0x53585b)
  hall(12,-.13,23.9,10.72,8.28,15.18)
  hall(14.43,-.1,19.94,9.1,7.9,13.47,pi/2)
  tower(3.27,-7.03,4.17,17.25,33,'union')
  const front=face(.05,-.13,pi)
  front.rose(0,10.11,1.82)
  for(let j=-1;j<=1;j++)front.arch(j*2.36,.29,1.93,j?5.57:6.93,j?'point':'door')
  for(let s of [-1,1]){
    const gable=face(14.43,s*9.97-.1,s*pi/2)
    for(let j=-1;j<=1;j++)gable.arch(j*2.14,1.77,1.62,j?5.24:6.74)
    gable.rose(0,9.94,.94)
    for(let x of [2.19,5.08,7.95,20.34,22.6]){
      const f=face(x,s*5.36-.13,s*pi/2)
      f.arch(0,1.39,1.41,5.71)
      f.trim(1.02,0,.42,6.82,brick,.22,.58);f.trim(1.02,6.8,.48,.21,stone,.23,.65)
    }
    front.trim(s*4.7,0,.64,8.55,brick,.22,.86)
    front.trim(s*4.7,8.54,.76,.22,stone,.22,.97)
  }
  const back=face(23.95,-.13,0)
  back.rose(0,10.35,1.37)
  for(let j of [-1,0,1])back.arch(j*2.16,1.5,1.38,6.65)
  for(let s of [-1,1])for(let k of [-1,1]){
    const side=face(14.43+k*4.55,-.1+s*7.75,k>0?0:pi)
    for(let j of [-1,1])side.arch(j*.92,1.27,1.23,5.7)
  }
  cross(0,0,15.11,1.08)
  return finish()
}
function joseph(r){
  const {hall,face,tower,cross,finish}=workshop(r,[-448.2,535.35],-.334,0xaa9386,0x555255)
  hall(-25.82,-.81,35.38,10.34,10.02,13.52)
  hall(-30.67,-.43,29.54,8.93,9.84,13.55,pi/2)
  hall(-4.22,0,22.03,8,8.11,11.48,pi/2)
  tower(-2.69,-.79,5.6,21.7,33,'joseph')
  const front=face(-.22,0,0)
  for(let s of [-1,1]){
    const f=face(-30.67,-.43+s*14.77,s*pi/2)
    f.rose(0,9.94,1.78)
    for(let i of [-1,0,1])f.arch(i*2.14,1.32,1.56,6.35,'round')
    const end=face(-4.22,s*11.015,s*pi/2)
    end.rose(0,8.64,.81)
    for(let j of [-1,0,1]){
      end.arch(j*2.13,.73,1.31,2.87,'round')
      end.arch(j*2.13,4.56,1.22,2.53,'round')
      face(-8.22,s*(6.95+j*1.65),pi).arch(0,1.42,1.13,5.18,'round')
      face(-39.2+j*2.31,-.81+s*5.17,s*pi/2).arch(0,1.78,1.48,6.36,'round')
    }
    end.trim(0,4.01,8.2,.24,chalk,.12,.28)
    for(let k of [-1,1]){
      const t=face(-30.67+k*4.465,-.43+s*9.8,k>0?0:pi)
      for(let j of [-1,0,1])t.arch(j*2.49,1.58,1.55,6.47,'round')
      for(let j of [-1,1])t.trim(3.94*j,0,.54,9.63,stone,.16,.43)
    }
    for(let i=0;i<5;i++){
      const side=face(-10.03-i*3.55,-.81+s*5.17,s*pi/2)
      side.arch(0,1.78,1.82,6.36,'round')
      side.trim(1.61,.18,.56,9.65,stone,.27,.66)
      for(let y of [.64,6.84,9.41])side.trim(1.61,y,.76,.21,chalk,.29,.84)
    }
    for(let i=0;i<3;i++){
      const u=s*(4.42+i*2.44)
      front.arch(u,.22,1.63,3.76,i===1?'rounddoor':'round')
      front.arch(u,4.73,1.21,2.61,'round')
      front.trim(u+s*1.12,0,.39,7.89,chalk,.11,.42)
    }
    front.trim(s*7.04,4.25,7.78,.2,chalk,.19,.38)
    cross(-30.67,-.43+s*14.77,13.5,1)
  }
  const apse=face(-43.51,-.81,pi)
  apse.rose(0,9.87,1.57)
  for(let j of [-1,0,1])apse.arch(j*2.34,1.24,1.81,6.18,'round')
  face(.11,-.79,0).arch(0,.16,3.31,5.38,'rounddoor',.18)
  return finish()
}
export const churchEntries=[
  {id:'w292718778',name:'圣三一堂',height:48,year:1869,aliases:['圣三一大教堂','圣三一座堂','红礼拜堂','圣三一教堂','九江路219号','Holy Trinity Cathedral'],build:trinity,source:'https://www.ccctspm.org/churchinfo/396'},
  {id:'w11636804',name:'原新天安堂',height:33,aliases:['新天安堂','联合教堂','南苏州路107号','Union Church','Former Union Church'],build:union,source:'https://www.archina.com/index.php?a=works&g=ela&id=10185&m=index'},
  {id:'w446934320',name:'若瑟堂',height:33,aliases:['洋泾浜天主堂','洋泾浜圣若瑟堂','圣若瑟堂','圣约瑟教堂','四川南路36号',"Saint Joseph's Church"],build:joseph,source:'https://m.thepaper.cn/newsDetail_forward_7844983'}
]
