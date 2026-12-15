// Architectural relief on the *existing* calibrated Blender shells. No second
// curtain or duplicate night shader. Working coordinates: east, north, up.
import * as T from 'three'
const {cos,sin,PI}=Math, tau=PI*2
const ivory=0xe8e4d7, steel=0x9daeb5, ink=0x293842, brass=0xbeaa8d, frost=0xc3cfd0
function atelier(record,overlay){
  const g=new T.Group(), [ox,oy]=record.xy
  g.name=record.name+' · relief'
  g.userData.overlay=overlay
  const clock={value:new T.Vector2()}, layers=new Map(), tint=new T.Color()
  g.userData.setNight=(n,s)=>clock.value.set(n,s)
  function face(a,b,c,d,color,layer='stone'){
    if(!layers.has(layer))layers.set(layer,{vertices:[],rgb:[],idx:[]})
    const {vertices,rgb,idx}=layers.get(layer),k=vertices.length/3
    tint.setHex(color)
    for(const [x,y,h] of d?[a,b,c,d]:[a,b,c]){
      vertices.push(x+ox,h,-y-oy);rgb.push(tint.r,tint.g,tint.b)
    }
    idx.push(k,k+1,k+2)
    if(d)idx.push(k,k+2,k+3)
  }
  function strip(a,b,bottom,top,color,l){
    face([...a,bottom],[...b,bottom],[...b,top],[...a,top],color,l)
  }
  function rail(a,b,r,color,l,n=4){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const u=new T.Vector3(0,0,1)
    if(Math.abs(axis.z)>.97)u.set(0,1,0)
    u.cross(axis).normalize()
    const v=axis.clone().cross(u)
    const p=(x,i)=>x.map((t,j)=>t+r*(cos(tau*i/n)*u.getComponent(j)+sin(tau*i/n)*v.getComponent(j)))
    for(let i=0;i<n;i++)face(p(a,i),p(a,i+1),p(b,i+1),p(b,i),color,l)
  }
  function finish(){
    for(const [name,{vertices,rgb,idx}] of layers){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      geo.setIndex(idx);geo.computeVertexNormals()
      const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
        shininess:name==='glass'?70:18,specular:name==='glass'?0x697783:0x252423})
      {
        mat.customProgramCacheKey=()=> 'architectural-'+name
        mat.onBeforeCompile=s=>{
          s.uniforms.reliefTime=clock
          s.vertexShader='varying vec3 reliefP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n reliefP=position;')
          s.fragmentShader='varying vec3 reliefP; uniform vec2 reliefTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',name==='stone'?`
            // Warm honed granite: subtle speckle, no tiled image or fine distant shimmer.
            vec3 tileSample=floor(reliefP*28.);
            float mica=fract(sin(dot(mod(tileSample,128.),vec3(5.13,81.79,21.44)))*3451.);
            outgoingLight*=1.+(mica-.5)*.186*(1.-smoothstep(7.,38.,length(vViewPosition)));
            #include <opaque_fragment>`:name==='glass'?`
            vec3 ray=reflect(-normalize(vViewPosition),normal);
            vec3 r=inverseTransformDirection(ray,viewMatrix);
            float sky=smoothstep(-.055,.23,r.y);
            float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
            float panel=fract(12.*sin(dot(floor(reliefP.xz*.67),vec2(.73,.87))));
            outgoingLight+=vec3(.29,.42,.51)*(.14+fres+.42*sky)*(.86+.14*panel)*(1.-.94*reliefTime.x);
            // Two scales of reflected context, softened with angular distance.
            // Analytic silhouettes, not an additional scene render.
            float az=atan(r.z,r.x)*15.+.055*(reliefP.x+reliefP.z);
            float block=fract(sin(floor(az)*49.37)*675.);
            float proj=r.y+.0017*reliefP.y;
            float top=.048+block*.20+.03*step(.31,fract(az))*step(fract(az),.69);
            float skyline=smoothstep(-.015,.008,proj)*(1.-smoothstep(top-.004,top+.004,proj));
            float floorline=smoothstep(.59,.75,fract(proj*87.));
            vec3 reflected=mix(vec3(.04,.062,.082),vec3(.29,.42,.52),smoothstep(-.04,.23,proj));
            reflected=mix(reflected,vec3(.028,.046,.065)+vec3(.085)*floorline,skyline);
            outgoingLight=mix(outgoingLight,reflected,(.47+.23*fres)*(1.-reliefTime.x));
            outgoingLight+=diffuseColor.rgb*.22*reliefTime.x;
            #include <opaque_fragment>`: `
            outgoingLight+=diffuseColor.rgb*(.13+reliefTime.x*(.65+1.3*reliefTime.y));
            #include <opaque_fragment>`)
        }
      }
      const m=new T.Mesh(geo,mat)
      m.name=g.name+' / '+name;m.receiveShadow=true;m.castShadow=name==='stone';g.add(m)
    }
    return g
  }
  return {face,strip,rail,finish}
}

// Gensler: https://www.gensler.com/projects/shanghai-tower
// Low silver swept soffit, cylindrical pier, grid of recessed lights:
// https://www.officezj.com/news/885 . Canopy span and bays photo-fitted.
function shanghai(rec){
  const {face,rail,finish}=atelier(rec,true)
  function p(i,h,e=0){
    const f=h/632,u=tau*i/108,a=u-(32.09+120*f)*PI/180
    const r=e+45.45*(1-.45*f-.032*sin(PI*f))*
      (1+.113*cos(3*u)+.031*cos(6*u)+.006*cos(9*u)-([71,72].includes(i)?.081:0))
    return [r*cos(a),r*sin(a),h]
  }
  // Truss belts behind the outer curtain and the rolled cap along its helical cut.
  const rim=i=>632-43*((i-72)/108)**.88
  function top(i,d=0){
    const a=-(rim(i)-587)*tau/3/632,[x,y]=p(i%108,587,d),f=1-.0004*(rim(i)-587)
    return [(x*cos(a)-y*sin(a))*f,(x*sin(a)+y*cos(a))*f,rim(i)-.224]
  }
  for(let i=72;i<180;i++){
    rail(top(i),top(i+1),.23,frost,'lamp')
    if(i%3===0)rail(p(i%108,587,.19),top(i,.17),.105,steel)
  }
  for(const h of [69,137,206,274,343,411,480,548]){
    for(let i=0;i<108;i++){
      const j=(i+1)%108
      face(p(i,h-.68,.18),p(j,h-.68,.18),p(j,h-.39,.18),p(i,h-.39,.18),0x88b9c6,'lamp')
      if(i%2===0)rail(p(i,h-3.8,.23),p(j,h-.8,.23),.11,steel)
      else rail(p(i,h-.8,.23),p(j,h-3.8,.23),.11,steel)
    }
  }
  for(let i=0;i<108;i++){
    const j=(i+1)%108
    for(const h of [3.6,6.7,9.8,12.55])
      rail(p(i,h,.27),p(j,h,.27),.096,frost)
    rail(p(i,.03,.26),p(i,12.7,.26),.113,steel)
    if(i%36<31)rail(p(i,13,.13),p(i,34,.13),.074,steel)
  }
  // Porte cochère faces the south plaza; the start point stays clear.
  const v=(s,t,z)=>[s,-t,z]
  const edge=s=>52.5-2.9*(s/27)**2
  const roof=(s,t)=>6.25+1.46*(s/27)**6+.45*((t-35)/17)**2
  for(let i=-27;i<27;i++){
    const c=(x,k,h=0)=>v(x,k?edge(x):33,roof(x,k?edge(x):33)+h)
    face(c(i,0),c(i+1,0),c(i+1,1),c(i,1),i%2?0x57595a:0x676c6c)
    face(c(i,0,.72),c(i+1,0,.72),c(i+1,1,.72),c(i,1,.72),steel)
    face(c(i,1),c(i+1,1),c(i+1,1,.72),c(i,1,.72),i%3?frost:steel)
    rail(c(i,1),c(i+1,1),.06,ivory,'lamp')
    if(i===-27||i===26){
      const x=i<0?i:i+1
      face(c(x,0),c(x,1),c(x,1,.72),c(x,0,.72),frost)
    }
    for(let t=43;t<edge(i)-.9;t+=1.45){
      const z=roof(i,t)-.18
      face(v(i,t,z),v(i+.18,t,z),v(i+.18,t+.18,z),v(i,t+.18,z),0xffd990,'lamp')
    }
  }
  for(const s of [-23,0,23]){
    for(const [h,k,r,c] of [[.03,.49,2.38,ink],[.49,1,1.8,steel],[1,6.9,1.57,brass],[5.89,6.22,1.66,ink]]){
      rail(v(s,46,h),v(s,46,k),r,c,'stone',24)
    }
  }
  for(const s of [-14,12]){
    for(const side of [-1,1]){
      const x=s+side*5.8
      face(v(x,43,.05),v(x,33,.05),v(x,33,6.4),v(x,43,6.4),0x395260,'glass')
      rail(v(x,43,.05),v(x,43,6.45),.116,steel)
    }
    for(let i=-4;i<4;i++){
      const a=s+i*1.45,b=a+1.45,t=43
      face(v(a,t,.05),v(b,t,.05),v(b,t,6.42),v(a,t,6.42),0x324858,'glass')
      rail(v(a,t,.06),v(a,t,6.4),.094,frost)
      rail(v(a,t,3.35),v(b,t,3.35),.085,ivory,'lamp')
      rail(v(a+.2,t+.13,.96),v(a+.2,t+.13,1.89),.047,brass)
    }
  }
  return finish()
}

// SOM: https://www.som.com/projects/jin-mao-tower/
// Circular glazed transom and external granite cheeks:
// https://shanghaijinmaodasha.51cbd.com/static/picture/44.jpg
function jinmao(rec){
  const {face,rail,finish}=atelier(rec,true)
  const levels=[0,69,127,176,218,252,280.7,304.7,324,339.4,351.4,360.4,367.2]
  for(let side=0;side<4;side++){
    const a=side*PI/2
    const v=(x,y,z)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z]
    const panel=(x,y,b,t,h,c,l)=>face(v(x,y,t),v(x,b,t),v(x,b,h),v(x,y,h),c,l)
    for(let i=0;i<12;i++){
      const h=levels[i+1],r=30.7-1.14*i-Math.max(0,i-8)*.842
      for(const q of [-1,1]){
        // Stepped stainless fins terminate in flared pagoda shoulders.
        const f=(u,z)=>v(r+.915,u*q*r,h+z)
        const s=(u,z)=>v(r*.896+.914,q*u*r,h+z)
        for(const [p,min,max] of [[f,.002,.327],[s,.33,.896]]){
          for(const [lo,hi,col] of [[-1.77,-1.23,ink],[-1.23,-.86,steel],[-.83,-.58,ivory],[-.58,-.26,brass]]){
            face(p(min,lo),p(max,lo),p(max,hi),p(min,hi),col,col===ivory?'lamp':'stone')
          }
          for(let n=0;n<6;n++){
            const u=min+(max-min)*n/6
            rail(p(u,-2.1),p(u,-.3),.103,steel)
          }
        }
        for(let k=0;k<3;k++){
          const x=r*.896+.28,y=q*r*(.87-k*.039)
          rail(v(x,y,h-5.1),v(x,y,h+1.37-k*.57),.163,ivory)
          rail(v(x,y,h-3.5),v(x-.26,y-q*1.43,h-.76),.105,brass)
        }
        for(let k=0;k<5;k++){
          const y=q*r*(.422+k*.087)
          rail(v(.898*r,y,levels[i]),v(.898*r,y,h-1),.072,frost)
        }
      }
    }
    // Inset glazing, stone reveals, twin revolving doors and the luminous moon gate.
    panel(46.19,-7.9,7.9,.06,8,0x23323b,'glass')
    for(let k=-16;k<16;k++){
      const y=.47*k
      panel(46.22,y,y+.44,3.34,7.99,k%3?0x687e86:0xa6aba5,'glass')
      for(let h=3.34;h<8;h+=.47)panel(46.25,y,y+.44,h,h+.033,frost)
    }
    const circle=(i,r,x)=>v(x,r*cos(i*tau/64),6.04+r*sin(i*tau/64))
    for(let k=0;k<64;k++){
      const c=(r,x)=>circle(k,r,x),d=(r,x)=>circle(k+1,r,x)
      face(c(3.22,46.4),d(3.22,46.4),d(3.79,46.4),c(3.79,46.4),steel)
      face(c(3.79,46.4),d(3.79,46.4),d(3.79,46.05),c(3.79,46.05),ink)
      face(c(3.22,46.34),d(3.22,46.34),v(46.34,0,6.04),null,0xe9b677,'lamp')
      rail(c(3.22,46.45),d(3.22,46.45),.062,ivory)
    }
    for(let i=-4;i<=4;i++){
      const y=i*.695,z=Math.sqrt(3.22**2-y*y)
      rail(v(46.39,y,6.04-z),v(46.39,y,6.04+z),.046,ink)
      rail(v(46.39,-z,6.04+y),v(46.39,z,6.04+y),.051,ink)
    }
    for(const q of [-1,1]){
      const y=1.63*q
      for(let k=0;k<16;k++){
        const c=(i,z)=>v(46.24+.84*cos(i*PI/16),y+1.32*sin(i*PI/16),z)
        face(c(k-8,.05),c(k-7,.05),c(k-7,3.05),c(k-8,3.05),k%4===0?0x534e48:0x314350,'glass')
        rail(c(k-8,3.07),c(k-7,3.07),.155,brass)
        if(k%4===0)rail(c(k-8,0),c(k-8,3.1),.085,steel)
      }
      for(let h=0;h<8;h++){
        panel(46.43,q*5.74,q*8.92,h,h+.986,h%2?0x575c60:0x626669)
        face(v(46.43,q*5.74,h),v(46.43,q*5.74,h+.986),v(46.05,q*5.74,h+.986),v(46.05,q*5.74,h),ink)
      }
      panel(46.26,3.55*q,5.42*q,.05,3.22,0x445360,'glass')
      for(const w of [3.4,5.54])rail(v(46.31,w*q,0),v(46.31,w*q,3.46),.125,frost)
      rail(v(46.35,4.03*q,1.04),v(46.35,4.03*q,1.87),.049,brass)
    }
  }
  return finish()
}

// https://www.jeannouvel.com/en/projects/shanghai-pudong-art-museum/
// https://www.meet-in-shanghai.net/cn/pudong-new-area/museum-of-art-pudong-193151/
// Huangpu-facing double gallery: 55 m nominal, 6 + 12 m clear. Dimensions
// follow the 54.406 m west edge; roof lights and stone joints are illustrative.
function museum(rec){
  const {face,strip,rail,finish}=atelier(rec,false)
  const poly=rec.outline.map(([x,y])=>[x-rec.xy[0],y-rec.xy[1]])
  const interp=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t)
  function cap(p,z,c){
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(p.map(([x,y])=>new T.Vector2(x,y)),[]))
      face([...p[i],z],[...p[j],z],[...p[k],z],null,c)
  }
  cap(poly,29.55,0xc3c1b8)
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    const P=(d,e=0)=>[a[0]+((b[0]-a[0])*d+(b[1]-a[1])*e)/len,a[1]+((b[1]-a[1])*d-(b[0]-a[0])*e)/len]
    const v=(d,e,h)=>[...P(d,e),h]
    const wall=(d,f,e,h,t,c,l)=>strip(P(d,e),P(f,e),h,t,c,l)
    wall(0,len,-.035,0,29.55,0x696b6a)
    const step=len/Math.ceil(len/3.3)
    for(let j=0;j<Math.round(len/step);j++){
      const u=j*step,w=u+step
      for(let k=0;k<20;k++){
        if(i===1&&k>=4&&k<=16)continue
        if(i===1&&k<=1&&j>0&&j<Math.round(len/step)-1)continue
        if((i===13||i===0)&&k>=1&&k<=2)continue
        if(i===13&&k===0)continue
        if(i===12&&k===12&&j>=2)continue
        wall(u+.016,w-.016,0,k*1.5,k*1.5+1.486,[ivory,0xe1ded2,0xe5e2d6,0xebe7dc][(j*13+k*7+j*k)%4])
      }
    }
    rail(v(0,0,29.90),v(len,0,29.90),.096,ivory)
    if(i===1){
      wall(step,len-step,.03,0,3,0x35434a,'glass')
      for(let u=step;u<len-step;u+=step/2)rail(v(u,.14,0),v(u,.14,3),.078,steel)
      wall(step,len-step,.14,2.97,3.04,ivory,'lamp')
      for(const [h,t] of [[6,12],[13.5,25.5]]){
        const pane=len/24
        for(let j=0;j<24;j++){
          const u=j*pane
          wall(u,u+pane,.035,h,t,[0x507480,0x4f727c,0x496870,0x476977][j%4],'glass')
          rail(v(u,.09,h),v(u,.09,t),.043,steel)
        }
        // A continuous, non-periodic ice-crack pattern spanning glass seams.
        const node=(x,y)=>v(len*(x+(x>0&&x<9?.25*sin(9*x+31*y):0))/9,.135,
          h+3*(y+(y>0&&y<(t-h)/3?.36*sin(31*x+17*y):0)))
        for(let y=0;y<(t-h)/3;y++)for(let x=0;x<9;x++){
          const mid=interp(node(x,y),node(x+1,y+1),.3+.17*cos(9*x+y))
          for(const a of [node(x,y),node(x+1,y),node(x,y+1)])rail(a,mid,.017,frost)
          rail(mid,node(x+1,y+1),.014,steel)
        }
        for(const z of [h,t]){
          rail(v(0,.18,z),v(len,.18,z),.135,ivory)
          rail(v(0,.31,z),v(len,.31,z),.046,0xffe6ae,'lamp')
        }
      }
      wall(0,len,.03,12,13.5,ink)
      for(let j=0;j<9;j++)wall(0,len,.1,12+.16*j,12.056+.16*j,steel)
    }
    if(i===0||i===13||i===12){
      const h=i===0?1.5:i===12?18:0,top=i===12?19.5:4.5
      for(let j=i===12?4:0;j<Math.round(len/step)*2;j++){
        const u=j*step*.5,end=u+step*.5
        wall(u,end,.04,h,top,0x273b44,'glass')
        rail(v(u,.1,h),v(u,.1,top),.049,steel)
        if(i===13&&Math.abs(u-len*.5)<6){
          rail(v(u+.18,.18,.9),v(u+.18,.18,1.76),.041,brass)
          wall(u,end,.12,3,3.13,ivory,'lamp')
        }
      }
      if(i===13){
        const x=len*.5-13,y=x+26
        face(v(x,0,4.4),v(x,4,4.4),v(y,4,4.4),v(y,0,4.4),ivory)
        wall(x,y,4,4.3,4.58,ivory)
        rail(v(x,3.9,4.28),v(y,3.9,4.28),.075,0xffefce,'lamp')
      }
    }
  }
  for(let i=0;i<5;i++){
    const x=-23+i*8
    const p=[[x,-17],[x+5,-17],[x+5,14],[x,14]]
    cap(p,29.95,0x849598)
    for(let k=0;k<4;k++)strip(p[k],p[(k+1)%4],29.55,29.95,ivory)
    for(let y=-17;y<14;y+=1.5)rail([x,y,29.97],[x+5,y,29.97],.07,frost)
  }
  return finish()
}
export const iconEntries=[
  {id:'w165792123',name:'上海中心大厦',parts:[],build:shanghai,view:'tower',overlay:true},
  {id:'w376075961',name:'金茂大厦',parts:[],build:jinmao,view:'jinmao',overlay:true},
  {id:'w803292747',name:'浦东美术馆',parts:[],build:museum}
]
