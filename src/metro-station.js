import * as T from 'three'
import {batch,disposeTree} from './metro-geometry.js'
import {stations,lines,tracks,travelSign,destinationsFrom,flights,doorPitch,edge} from './metro-route.js'
import {westFinish,westName,westHall,westPlatform,westPier,westPoster} from './metro-west-art.js'
import {createTrain,createTunnel} from './metro-train.js'

const ivory=0xedece4,white=0xf5f7f2,steel=0xabb5b5,ink=0x182022,olive=0x777242,amber=0xf2ba46
const angles=[-1,1]
const rev=Math.PI
const waves=.22

// A view-dependent, single-pass approximation of polished granite. Reflect
// the skylight bands on the actual floor plane. No per-frame mirror camera.
// Centre-lines and apparent spread (metres) of the actual ceiling lights,
// separately for the concourse and the platform. This is a single floor pass.
const bandPlans={
  people2:   [[2.19,6.5,.57,1.],[2.19,6.5,.57,1.]],
  east2:     [[4.03,7.13,.097,2.],[1.28,-2.56,.124,3.]],
  people8:   [[.92,3.58,.092,4.],[.92,3.58,.092,4.]],
  world8:    [[6.41,4.565,.21,2.],[6.41,4.565,.21,2.]],
  tiantong10:[[1.96,6.18,.095,2.],[1.96,6.18,.095,2.]],
  east10:    [[1.93,4.91,.09,0.],[1.93,4.91,.09,0.]],
  garden10:  [[5.99,0,.212,5.],[5.99,0,.212,5.]],
  world14:   [[0,5.8,.47,0.],[0,5.8,.47,0.]]
}

function terrazzo(width,from,to,y,garden,platform,theme){
  const western=westFinish[theme]
  const mat=new T.MeshBasicMaterial({color:western?0xa7a6a2:garden?0xa5a7a6:0xaea292,toneMapped:false})
  mat.customProgramCacheKey=()=> 'metro-terrazzo-r4'
  mat.onBeforeCompile=shader=>{
    const plan=bandPlans[theme]?.[platform?1:0]??[0,0,0,-1]
    Object.assign(shader.uniforms,{
      garden:{value:+garden},platform:{value:+platform},floorWidth:{value:width},floorCentre:{value:(from+to)*.5},
      pierTint:{value:new T.Color(western?.[4]??0xc2bbb0)},luminaires:{value:new T.Vector4(...plan)}
    })
    // Project camera into the tile basis, not world XZ. Otherwise entry
    // azimuth would rotate the reflected strips away from their luminaires.
    const shared='varying vec3 floorEye;varying vec2 tilePos;uniform float floorCentre;\n'
    shader.vertexShader=shared+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      tilePos=position.xy;
      vec3 eyeToOrigin=cameraPosition-modelMatrix[3].xyz;
      floorEye=vec3(dot(eyeToOrigin,modelMatrix[0].xyz),dot(eyeToOrigin,modelMatrix[2].xyz),-floorCentre-dot(eyeToOrigin,modelMatrix[1].xyz));`)
    shader.fragmentShader=shared+'uniform float garden,platform,floorWidth; uniform vec3 pierTint; uniform vec4 luminaires;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p = vec2(tilePos.x,-floorCentre-tilePos.y);
        vec2 st = p / vec2(1.0,.75);
        vec2 fw = max(fwidth(st),vec2(.0001));
        vec2 seam = (0.5-abs(fract(st)-.5))/fw;
        float grout = 1.-smoothstep(0.,1.,min(seam.x,seam.y));
        float fleck = fract(52.982 * fract(dot(floor(p*245.),vec2(.06711056,.00583715))));
        float grain = (fleck-.5) * clamp(.009/length(fw),.024,.214);
        vec2 slope=(p-floorEye.xz)/max(.14,abs(floorEye.y));
        vec2 reflected = p+slope*mix(3.78,3.51,platform);
        float axis=mix(reflected.x,reflected.y+66.,platform);
        float along=mix(reflected.y+35.,reflected.x,platform);
        float rangeFade=smoothstep(.035,.36,inversesqrt(1.+dot(slope,slope)));
        float glow;
        if(luminaires.w<0.){
          float drip=.34*sin(reflected.x*.73+sin(reflected.y*.34));
          float strip=abs(fract((axis+garden*drip)*.266)-.5);
          glow=.25*exp(-strip*strip*185.)+.105*exp(-strip*strip*22.);
        }else{
          float kind=luminaires.w;
          float A=abs(abs(axis)-luminaires.x),B=abs(abs(axis)-luminaires.y);
          float lampPatch=1.;
          if(kind==1.)lampPatch=1.-smoothstep(.66,1.28,abs(mod(along+mix(11.,21.29,platform)-1.64+1.835,3.67)-1.835));
          if(kind==2.)B=length(vec2(B,mod(along+mix(11.,21.29,platform)+.3,2.2)-1.1));
          if(kind==3.){ A=abs(axis+1.28); B=min(abs(axis-2.56),abs(axis-5.8)); }
          if(kind==4.){ A=abs(abs(axis)-.92-.44*sin(along*.16));B=abs(abs(axis)-3.58-.42*sin(along*.16-1.4)); }
          if(kind==5.)B=length(vec2(B*.67,max(0.,abs(mod(along+mix(11.,21.29,platform)+.706,2.852)-1.426)-.382)));
          float dist=min(A,B);
          float blur=.085+.045*min(9.,length(slope));
          float spread=luminaires.z;
          glow=lampPatch*(.143*(1.-smoothstep(.18*spread,spread+blur,dist))+.062*(1.-smoothstep(0.,spread+.73,dist)));
          glow*=1.-smoothstep(mix(9.,19.,platform),mix(12.,22.,platform),abs(along));
        }
        float ao = mix(.53,1.,smoothstep(0.,1.6,floorWidth*.5-abs(p.x)));
        float shade = mix(.92+.075*cos(p.y*.86),.90+.07*cos(p.x*1.38),platform);
        float u=abs(p.x);
        vec2 gates=vec2(abs(mod(u,1.6)-.8)-.19,abs(p.y+32.82)-.91);
        vec2 columns=abs(vec2(u-5.58,min(abs(p.y+28.),abs(p.y+39.3))))-vec2(.55,.62);
        vec2 flares=abs(vec2(abs(mod(u,9.12)-4.56),p.y+64.))-.54;
        vec2 bench=abs(vec2(u-12.97,p.y+65.94))-vec2(1.83,.42);
        vec2 c1=platform>.5?flares:columns;
        vec2 c2=platform>.5?bench:gates;
        float nearBase=min(length(max(c1,0.)),length(max(c2,0.)));
        ao*=.92+.08*smoothstep(0.,1.48,nearBase);
        ao*=.49+.51*smoothstep(0.,.36,nearBase);
        float border=platform>.5?min(73.7+p.y,-p.y-58.):min(46.+p.y,-p.y-24.);
        ao*=.65+.35*smoothstep(0.,1.,border);
        vec2 reader=p+slope*.82;
        float green=(1.-platform)*exp(-39.*pow(abs(mod(reader.x,1.6)-.8),2.))*exp(-.69*pow(abs(reader.y+31.96),2.));
        vec2 post=p+slope*.94;
        vec2 centre=mix(vec2(abs(post.x)-5.58,min(abs(post.y+28.),abs(post.y+39.3))),
          vec2(abs(mod(post.x,9.12)-4.56),abs(post.y+64.)),platform);
        float stain=1.-smoothstep(.34,1.67,length(centre));
        float grainTile=fract(49.52*fract(dot(floor(st),vec2(.27,.83))));
        diffuseColor.rgb *= shade-grout*.137+grain+.035*(grainTile-.5);
        diffuseColor.rgb += (glow*vec3(1.,.985,.95)+.008*garden)*rangeFade*(.75+fleck*.31)+vec3(.021,.143,.094)*green;
        diffuseColor.rgb=mix(diffuseColor.rgb,pierTint*.52,.226*stain);
        diffuseColor.rgb *= ao;
      `)
  }
  const m=new T.Mesh(new T.PlaneGeometry(width,to-from),mat)
  m.rotation.x=-Math.PI/2;m.position.set(0,y,-(from+to)*.5);m.name='Granite · diffused strip reflection'
  return m
}

function signage(b,a){
  const head=(name,sub,col='#fff')=>b.plate(name,488,78,(g,text)=>{
    text(name,244,29,35,col,610);text(sub,244,61,17,'#f1f1dd',400)
  })
  const route=lines[a.line], isRiver=a.line===14||a.line===2
  const options=destinationsFrom(a.i).map(i=>stations[i].name).join(' / ')
  const line=head('↓   '+a.line+' 号线  '+options,'LINE '+a.line+'   ·   '+a.platform+' PLATFORM')
  const out=head('↑   出口    '+a.exit+'    EXIT',a.road,'#ffe57c')
  const door=head(a.name,a.en)
  const tile=b.plate('tile',480,86,(g,text)=>{
    g.fillStyle='#f8f9f2';g.fillRect(0,0,480,86)
    g.fillStyle=a.color;g.fillRect(0,76,480,10)
    text(a.name,131,28,34,'#172627',650);text(a.en,131,58,17,'#172627',440)
    text(a.line+'  ·  '+options,352,29,18,'#354445',600,232)
    text(a.platform+'  /  PLATFORM',353,58,14,'#354445',420)
  })
  const work=b.plate('mountains',420,236,(g,text)=>{
    if(westFinish[a.theme])return westPoster(g,text,a)
    const grad=g.createLinearGradient(0,0,0,236)
    grad.addColorStop(0,a.i?'#4f829b':'#e89087');grad.addColorStop(.56,'#ffe0bb');grad.addColorStop(1,'#98b8b9')
    g.fillStyle=grad;g.fillRect(0,0,420,236)
    g.fillStyle='#fff2ce';g.beginPath();g.arc(259,83,33,0,Math.PI*2);g.fill()
    for(let k=0;k<5;k++){
      g.fillStyle=['#d7a8a296','#a392a997','#84768cbc','#405b7bce','#203d57'][k]
      g.beginPath();g.moveTo(0,236)
      for(let x=0;x<=420;x+=2)g.lineTo(x,116+22*k+28*Math.cos(.025*x+k*.84)-12*Math.sin(.089*x+1.6*k)+4*Math.sin(.406*x+k))
      g.lineTo(420,236);g.fill()
    }
    text('申 城   ·   江 南',106,46,21,'#fff4db');text('SHANGHAI',106,72,10,'#fff5ea')
    g.fillStyle='#0d595f';g.fillRect(0,212,420,24);text('上海地铁      SHANGHAI METRO     /     '+a.line,211,224,12)
  })
  const map=b.plate('map',380,234,(g,text)=>{
    g.fillStyle='#f1f3ea';g.fillRect(0,0,380,234);g.fillStyle='#19252a';g.fillRect(0,0,380,32)
    text(a.line+' 号线   /   '+a.hall+' 站厅  ·  '+a.platform+' 站台',190,17,16)
    const stops=route.stops.map((id,i)=>[52+i*276/(route.stops.length-1),i<2&&isRiver?132:101,stations[id]])
    if(isRiver){
      g.fillStyle='#c5dfeb';g.beginPath();g.moveTo(190,32);g.lineTo(222,32);g.lineTo(191,234);g.lineTo(155,234);g.fill()
      text('黄浦江',180,193,13,'#2a667a')
    }
    g.strokeStyle=a.color;g.lineWidth=7;g.beginPath()
    stops.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()
    for(const [x,y,stop] of stops){
      g.fillStyle=stop.i===a.i?'#ce3f32':'#fff';g.beginPath();g.arc(x,y,8,0,Math.PI*2);g.fill();g.lineWidth=2;g.stroke()
      text(stop.name,x,y-24,15,'#212e31',550)
      text(stop.en,x,y+24,9,'#354445',450,85)
    }
  })
  const arrow=b.plate('gate',56,56,(g,text)=>text('↑',28,30,49,'#57fdba',800))
  const restricted=b.plate('middle',318,56,(g,text)=>{
    g.fillStyle='#efc13e';g.fillRect(0,0,318,56)
    text('请至站台中部乘车',159,17,22,'#273435')
    text('BOARD AT CENTRE',159,42,13,'#303933')
  })
  const caution=b.plate('caution',206,40,(g,text)=>{
    g.fillStyle='#eebf45';g.fillRect(0,0,206,40)
    text('请勿倚靠    KEEP CLEAR',103,21,15,'#2e3539')
  })
  const clay=a.theme==='silver'?b.plate('clay seal',512,156,(g,text)=>{
    g.fillStyle='#593c33';g.fillRect(0,0,512,156)
    g.strokeStyle='#ebd9c3';g.lineWidth=5;g.strokeRect(7,7,498,142)
    text('浦东南路',256,56,75,'#f0dfcc',640);text('South Pudong Road',256,118,34,'#f0dfcc',450)
  }):null
  const marble=a.theme==='porcelain'?b.plate('pale veined stone',256,352,(g,text)=>{
    g.fillStyle='#d4d0c5';g.fillRect(0,0,256,352)
    for(let i=0;i<46;i++){
      const offset=(i*53)%600-170
      g.strokeStyle=i%5===0?'#776e626a':i%3===0?'#dfdcd4aa':'#8a82734a'
      g.lineWidth=i%7===0?1.6:.5+.8*Math.abs(Math.sin(i))
      g.beginPath()
      for(let j=0;j<=26;j++){
        const y=j*14,x=offset+.42*y+14*Math.sin(j*.46+i*.93)+3.9*Math.sin(j*1.98+i*1.14)
        j?g.lineTo(x,y):g.moveTo(x,y)
      }
      g.stroke()
    }
    for(let y of [67,151,235,318]){g.fillStyle='#80766b';g.fillRect(0,y,256,1)}
  }):null
  return {line,out,door,tile,work,map,arrow,restricted,caution,clay,marble,lettering:westName(b,a)}
}
function stairs(b,a){
  const {box,quad,tube,rail}=b
  const stone=a.theme!=='oak'?0xb9bebd:0xc1b6a8
  for(const [start,end,h,l] of flights.slice(1)){
    const n=Math.round((h-l)/.15625),ds=(end-start)/n,dh=(h-l)/n
    for(let j=0;j<n;j++){
      const s=start+ds*(.5+j),y=h-(j+.5)*dh
      box(0,y-.09,s,3.21,.18,ds+.001,stone)
      box(0,y+.002,s+ds*.4,3.18,.012,.038,j%8===0?amber:0x75796f)
      for(const d of angles){
        box(d*2.43,y-.09,s,1.41,.18,ds+.001,0x5e686b)
        box(d*2.43,y+.002,s+ds*.42,1.39,.012,.026,0xf0cc69)
      }
    }
    for(const d of angles){
      for(const u of [1.67,3.13]){
        const x=d*u
        rail([[x,h+.95,start-.38],[x,h+.95,start],[x,l+.95,end],[x,l+.95,end+.38]],u<2?.047:.058,u<2?0xc1c7c8:ink,8)
        quad([x,h,start],[x,l,end],[x,l+.9,end],[x,h+.9,start],0xb7d8e0,1,'glass')
        tube([x,h+.13,start],[x,l+.13,end],.078,0xb8c1bc)
        for(let j=0;j<=8;j++){
          const t=j/8,sy=h+(l-h)*t,ss=start+(end-start)*t
          tube([x,sy-.08,ss],[x,sy+.96,ss],.029,steel,6)
        }
      }
      const x=d*3.43
      quad([x,h-.42,start],[x,l-.42,end],[x,l+3.62,end],[x,h+3.62,start],a.i?0xc7cbd0:0xddc7a7,[.54,.54,1,1])
      for(let j=0;j<9;j++){
        const t=j/9,ys=h+(l-h)*t,s=start+(end-start)*t
        box(x-d*.012,ys+1.66,s,.012,3.82,.016,0x797c7a)
      }
      quad([x,h+.09,start],[x,l+.09,end],[x,l+.22,end],[x,h+.22,start],0x657275)
      const lane=d*1.84
      quad([lane-.091,h+3.49,start],[lane+.091,h+3.49,start],[lane+.091,l+3.49,end],[lane-.091,l+3.49,end],0xfffdf3,1,'lit')
    }
    quad([-3.45,h+3.54,start],[3.45,h+3.54,start],[3.45,l+3.54,end],[-3.45,l+3.54,end],0xadb1ad)
    for(let i=1;i<=11;i++)box(0,h+3.525+(l-h)*i/11,start+(end-start)*i/11,6.88,.045,.039,0x797e7b)
  }

}
const palettes={
  ...westFinish,
  oak:[0xb17b3e,0xba914e,0xbb9265,0xc09368],
  waves:[0xaabbbe,0x444848,0xeaf0f5,0x353737],
  jade:[0xb1a797,0x735155,0x777b7c,0x664c54],
  porcelain:[0xdcd7c8,0x767a71,0xa8a39a,0x465075],
  silver:[0xb7c1cb,0x4d5d65,0xd9e3e8,0x40576a]
}
function hall(b,a,t){
  const {box,label,tube,quad}=b
  const [wall,trim,ceiling]=palettes[a.theme]
  b.group.add(terrazzo(16,23.98,46.02,6,a.theme!=='oak',false,a.theme))
  box(0,10.16,35,16,.22,22,0x303539)
  for(const side of angles){
    const x=side*7.98
    box(x,8,35,.12,4.1,22,wall)
    for(const s of [24,46]){
      box(side*5.7,8,s,4.54,4.05,.13,trim)
      box(0,9.85,s,6.9,.57,.13,0x8a8c82)
    }
    for(let j=0;j<13;j++){
      const s=24+j*1.65
      if(a.theme==='oak'&&j%3===2)quad([x*.994,6,s],[x*.994,6,s+1.5],[x*.994,10,s+3.55],[x*.994,10,s+2],ivory)
      box(side*7.885,8,s,.02,4,.015,0x676b6a)
    }
    // Black reveals, warm light and diagonal bands wrapping the arched
    // side soffit, taken from the Lujiazui station hall photo.
    box(side*7.857,6.088,35,.058,.176,21.96,0x494944)
    box(side*7.84,6.22,35,.074,.032,21.96,0xe7e0d0)
    if(a.theme==='oak'){
      const curl=(i,s,depth=0)=>[side*(6.68+(1.18-depth)*Math.cos(i*Math.PI/18)),8.55+(1.42-depth)*Math.sin(i*Math.PI/18),s]
      for(let j=0;j<9;j++){
        quad(curl(j,24.08),curl(j,45.95),curl(j+1,45.95),curl(j+1,24.08),0xb68b54,1-.042*j)
        for(let k=0;k<5;k++){
          const s=25.7+4.25*k
          quad(curl(j,s,.024),curl(j,s+.08,.024),curl(j+1,s+.08,.024),curl(j+1,s,.024),0xfff8d8,1,'lit')
          if(!j)box(side*7.844,8.086,s+.04,.037,.928,.082,0xfff8d8,'lit')
        }
      }
      for(let k=0;k<4;k++){
        const s=24.16+k*5.46
        quad([side*7.883,6.22,s],[side*7.883,6.22,s+1.54],[side*7.883,8.56,s+3.22],[side*7.883,8.56,s+1.68],0xeee2cd)
      }
    }
    for(const s of [28,39.3]){
      if(westFinish[a.theme]){westPier(b,a,t,side*5.58,s,true);continue}
      box(side*5.58,8.02,s,1.10,4.03,1.22,a.i?0xe1e6e3:white)
      box(side*5.58,6.12,s,1.18,.24,1.3,0x726e67)
      box(side*5.58,9.46,s,1.12,.45,1.25,a.i?ink:0x5c5a58)
      box(side*5.58,6.53,s-.625,.31,.18,.032,0x227254)
    }
    for(let i=0;i<4;i++){
      const s=27+i*1.06
      box(side*7.39,7.08,s,.92,2.16,.965,0x576968)
      box(side*6.9,7.315,s,.07,.78,.74,ink)
      box(side*6.848,7.315,s,.04,.55,.63,0x68bbd6,'lit')
      box(side*6.91,6.699,s,.16,.149,.47,0x2c3539)
      box(side*6.90,7.94,s,.072,.12,.81,0x74d59e,'lit')
    }
    const local=westFinish[a.theme]
    for(const s of local?[35.82]:[27.2,35.8,43.5]){
      const x=side*(local?3.96:3.44)
      box(x,8.54,s,2.24,1.31,.16,ink)
      label(local&&side<0?t.map:t.work,x,8.54,s-.087,2.17,1.22)
      label(local&&side>0?t.map:t.work,x,8.54,s+.087,2.17,1.22,rev)
      for(const p of angles)tube([x+p*.7,9.18,s],[x+p*.7,10.08,s],.025,ink)
    }
  }
  for(let i=0;i<10;i++){
    const x=(i-4.5)*1.6
    box(x,6.48,32.82,.36,.96,1.84,0x939f9f)
    box(x,6.06,32.82,.378,.116,1.88,0x4f5d62)
    box(x,6.14,32.82,.365,.027,1.866,0xc9d3d4)
    for(const d of angles){
      box(x+d*.173,6.509,32.82,.03,.733,1.817,0xadb7b7)
      box(x+d*.171,6.48,32.82+d*.73,.041,.82,.018,0x7b8787)
      box(x,6.736,32.82+d*.921,.34,.4,.033,0x2c3a41)
      box(x,6.461,32.82+d*.922,.138,.025,.024,0x324642)
    }
    box(x,6.98,32.82,.37,.08,1.84,0x334240)
    box(x,7.03,32.32,.28,.044,.28,0x89dfcc,'lit')
    label(t.arrow,x,6.741,31.878,.258,.263)
    label(t.arrow,x,6.741,33.762,.258,.263,rev)
    box(x,7.092,32.26,.232,.086,.184,0x163038)
    box(x,7.138,32.248,.177,.008,.092,0x59e2ce,'lit')
    for(const side of angles)box(x+side*.215,6.59,32.92,.083,.65,.052,0x7fcac1,'glass')
    for(const d of angles)box(x-.149*d,6.72,32.82+d*.94,.015,.38,.012,0x64f9af,'lit')
  }
  for(const y of [31,44]){
    box(0,8.95,y,4.65,.76,.13,ink)
    label(t.line,0,8.95,y-.073,4.58,.71)
    label(t.out,0,8.95,y+.073,4.58,.71,rev)
    for(const d of angles)tube([d*1.8,9.3,y],[d*1.8,10.07,y],.021,ink)
  }
  if(westFinish[a.theme])return westHall(b,a,t)
  for(let i=-46;i<=46;i++){
    const x=i*.17
    if(a.theme==='waves'){
      for(let j=0;j<20;j++){
        const s=24+j*1.1
        const h=w=>9.82+.115*Math.sin(.48*w+x*.74)+.069*Math.sin(x*2.21-w*.13)
        quad([x,h(s),s],[x,h(s+1.1),s+1.1],[x,h(s+1.1)+.26,s+1.1],[x,h(s)+.26,s],0xeaf0f5,[1,1,.67,.67])
      }
    }else box(x,9.92,35,.075,.238,22,a.theme==='oak'?(i%4?0xbb9265:0xad8056):ceiling)
  }
  for(const x of [-6.3,-2.21,2.21,6.3])box(x,9.68,35,.149,.049,21.9,0xfffff7,'lit')
}
function flared(b,x,s){
  const lines=[[.12,.53],[.18,.54],[1.27,.54],[1.96,.58],[2.48,.74],[2.92,1.04],[3.21,1.54],[3.41,2.09],[3.51,2.44]]
  for(let j=1;j<lines.length;j++){
    const [a,r]=lines[j-1],[z,w]=lines[j]
    const p=(j,r,h)=>[x+r*Math.cos(j*Math.PI/12),h,s+r*Math.sin(j*Math.PI/12)]
    for(let i=0;i<24;i++){
      const light=.835+.15*Math.cos((i-3)*Math.PI/12)
      b.quad(p(i,r,a),p(i+1,r,a),p(i+1,w,z),p(i,w,z),white,[light-.04,light-.04,light,light])
    }
  }
  b.box(x,.078,s,1.12,.156,1.12,0x484d4b)
}
function platform(b,a,t){
  const {box,label,quad,tube}=b
  const [wall,,ceiling,trim]=palettes[a.theme], gateH=a.line===2?1.51:2.21
  b.group.add(terrazzo(44,58,edge+.02,0,a.theme==='waves',true,a.theme))
  box(0,3.93,66,44,.17,16.8,0x293236)
  box(0,3.67,58,44,.39,.18,0x7c7d74)
  for(const side of angles){
    box(side*12.62,1.8,58.06,18.44,3.6,.24,trim)
    box(side*21.26,1.93,66,.18,3.9,16.2,wall)
    box(side*6.14,1.75,58.23,4.42,.98,.081,0x273334)
    label(t.door,side*6.14,1.75,58.286,4.23,.78,rev)
    box(side*12.62,.093,58.226,18.42,.186,.114,0x505654)
    for(let u=3.52;u<21;u+=1.36)box(side*u,1.79,58.195,.017,3.56,.015,a.i?0x181e22:0x917258)
    for(const x of [4.56,13.68]){
      if(westFinish[a.theme])westPier(b,a,t,side*x,64)
      else if(a.theme==='waves')flared(b,side*x,64)
      else{
        box(side*x,1.9,64,1.07,3.8,1.13,0xecf0eb)
        box(side*x,.12,64,1.18,.24,1.23,0x595857)
        box(side*x,2.36,64,1.09,.5,1.16,trim)
        if(a.i>=2){
          box(side*x,2.98,64,1.11,.09,1.18,Number.parseInt(a.color.slice(1),16))
          box(side*x,1.15,64.578,.74,.31,.021,trim)
          if(t.marble){
            label(t.marble,side*x,1.71,64.575,1.063,3.03,rev)
            label(t.marble,side*x,1.71,63.425,1.063,3.03)
          }
          if(!t.marble)label(t.door,side*x,1.15,64.595,.70,.28,rev)
        }
      }
    }
    box(side*12.97,.43,65.94,4.15,.13,1.04,0x9ca09d)
    box(side*12.97,.22,65.94,3.37,.36,.64,0x4b5559)
    for(let i=0;i<15;i++)box(side*12.97,.502,65.48+.066*i,4.13,.025,.035,steel)
    box(side*18.99,1.59,58.36,3.18,2.08,.13,ink)
    label(t.map,side*18.99,1.59,58.44,3.04,1.91,rev)
    box(side*9,2.76,67.24,4.42,.732,.12,ink)
    label(t.line,side*9,2.76,67.17,4.36,.68)
    label(t.out,side*9,2.76,67.31,4.36,.68,rev)
    for(const p of angles)tube([side*9+p*1.7,3.12,67.24],[side*9+p*1.7,3.8,67.24],.024,ink)
  }
  box(0,2.84,59.02,4.42,.72,.18,ink)
  label(t.out,0,2.84,59.12,4.33,.665,rev)
  label(t.line,0,2.84,58.92,4.33,.665)
  for(const p of angles)tube([p*1.72,3.15,59.02],[p*1.72,3.85,59.02],.022,ink)
  // Yuyuan's sweeping white baffles and trumpet columns contrast with
  // Lujiazui's linear oak battens and diagonal ochre wall bands.
  if(a.theme==='waves'){
    for(let i=0;i<65;i++){
      const z=58.4+i*.24
      const pt=(x,v)=>{
        const s=z+.408*Math.cos(.576*x+.18*z)+.146*Math.sin(1.22*x-.37*z)
        return [x,3.475+waves*Math.sin(.5*x+.29*z)+.075*Math.sin(1.26*x-.13*z)+v,s]
      }
      for(let j=0;j<80;j++){
        const x=j*.54-21.6,q=x+.54,k=.91+.06*Math.cos(.42*x+.31*z)
        const A=pt(x,0),B=pt(q,0),C=pt(q,.35),D=pt(x,.35)
        quad(A,B,C,D,0xf4f9fd,[k,k,.46,.49])
        quad(A,B,[B[0],B[1],B[2]+.055],[A[0],A[1],A[2]+.055],0xfcfdff)
      }
    }
  }else if(a.theme==='oak'){
    for(let i=0;i<112;i++)box(0,3.69,58.22+i*.143,43.1,.27,.079,i%3?0xc09368:0xa97f5b)
    for(const d of angles)for(let i=0;i<8;i++){
      const x=d*(4.44+i*2.02)
      quad([x,.12,58.19],[x+d*.56,.12,58.19],[x+d*2.1,3.55,58.19],[x+d*1.53,3.55,58.19],0xe9d6af)
    }
  }
  if(a.theme==='jade'){
    for(let i=0;i<43;i++){
      const x=(i-21)*1.0
      box(x,3.57,66,.073,.26,15.8,ceiling)
      box(x+.48,3.81,66,.90,.072,15.8,i%3===0?0x5b6062:0x62686a)
    }
    for(const d of angles){
      box(d*12.4,2.80,58.221,17.5,.085,.058,0x609039)
      for(let j=0;j<24;j++)for(let k=0;k<4;k++)
        box(d*(3.54+j*.74),.53+k*.59,58.217,.725,.571,.026,[0xc5bbad,0xbcb09e,0xb3aa9c][(j+k)%3])
    }
    for(let i=0;i<12;i++)box(-20+i*3.62,3.45,68.45,1.12,.08,3.27,0xf3fbff,'lit')
  }else if(a.theme==='porcelain'){
    for(let i=0;i<72;i++){
      const s=58.45+i*.219
      box(0,3.62,s,43.2,.16,.205,i%3?ceiling:0x9a958e)
    }
    for(let i=0;i<12;i++){
      const x=-20+i*3.62
      box(x,3.484,67.7,1.53,.08,1.63,0xfff6e2,'lit')
      box(x+1.56,3.506,62.7,.61,.12,1.08,0x383d3e)
      for(let j=0;j<10;j++)box(x+1.29+j*.059,3.435,62.7,.03,.033,1.025,0x68706d)
    }
    for(const d of angles)for(let g=0;g<9;g++)box(d*(4.54+g*1.87),.77,58.216,1.64,.87,.048,g%2?0xd1cec2:0xe9e4d9)
  }else if(a.theme==='silver'){
    for(let i=0;i<12;i++){
      const x=-19.8+i*3.6
      for(const [from,len] of [[60.3,3.66],[68.9,6.35]])
        box(x,3.72,from,3.57,.15,len,ceiling)
      box(x,3.62,64.27,3.58,.16,2.98,0x343c40)
      for(let j=0;j<14;j++)box(x-1.72+j*.248,3.516,64.27,.062,.049,2.94,0x566167)
      box(x,3.514,66.11,3.57,.08,.70,0xf7fdff,'lit')
      box(x,3.515,70.34,3.57,.08,1.21,0xecfaff,'lit')
    }
    for(const d of angles){
      for(let j=0;j<18;j++)
        box(d*(3.46+j*.97),1.9,58.213,.956,3.67,.039,j%4?0x9ea9ae:0xadb9bc)
      for(const x of [9.9,17.5]){
        box(d*x,1.85,58.411,3.42,.99,.062,0xa08871)
        label(t.clay,d*x,1.85,58.453,3.30,.92,rev)
      }
    }
  }
  if(westFinish[a.theme])westPlatform(b,a,t)
  else if(a.line===14&&a.theme!=='silver')
    for(const s of [59.65,62.08,66.85,69.28,72.39])box(0,3.39,s,43.4,.049,.157,0xfffef8,'lit')
  if(a.line===2){
    box(0,.011,69.3,42,.019,.25,0x8e966f)
    for(let i=0;i<95;i++)box(-20.75+i*.443,.023,69.3,.325,.007,.184,0x7c8862)
  }
  box(0,.009,edge-.58,43,.018,.086,amber)
  box(0,.007,edge-.795,43,.014,.212,0xdac47d)
  for(let i=-4;i<=4;i++){
    const x=i*doorPitch
    box(x,2.67,edge,doorPitch,.95,.2,ivory)
    label(t.tile,x,2.703,edge-.106,4.395,.754)
    box(x,3.359,edge,doorPitch,.47,.19,ink)
    for(const d of angles){
      const z=x+1.53*d
      box(z,gateH*.5+.03,edge,1.46,gateH,.037,0x557b83,'glass')
      box(z,.48,edge-.03,1.46,.88,.066,0x303b40)
      for(let j=0;j<11;j++)box(z,.095+.047*j,edge-.074,1.35,.019,.023,0x20272d)
      box(z,1.03,edge-.065,1.46,.061,.026,amber,'lit')
      box(z+.758*d,gateH*.5,edge,.128,gateH+.045,.128,0x242f34)
      box(x+.86*d,gateH*.5,edge,.091,gateH+.045,.09,0x2b333b)
      if(Math.abs(i)<=2){
        box(x+d*.94,.016,edge-1.48,.063,.031,.91,amber)
        quad([x+d*.77,.033,edge-1.22],[x+d*1.1,.033,edge-1.22],[x+d*.94,.033,edge-.96],[x+d*.94,.033,edge-.96],amber)
        label(t.caution,z,.733,edge-.082,.719,.138)
      }else{
        // Only the five pairs of doors of the walkable car are enabled.
        box(x+.395*d,gateH*.5,edge-.049,.79,gateH,.041,0x436870,'glass')
        box(x+.395*d,.303,edge-.062,.79,.606,.053,0x313c41)
        box(x+.395*d,1.03,edge-.077,.791,.073,.027,amber)
        box(x+.018*d,gateH*.5,edge-.073,.032,gateH+.018,.041,0x172625)
        if(d===1)label(t.restricted,x,1.526,edge-.09,1.386,.243)
      }
      if(i%2===0&&d===1&&(!westFinish[a.theme]||Math.abs(i)===2)){
        const y=a.line===2?1.28:1.543
        label(t.work,z,y,edge-.09,1.1,a.line===2?.35:.62)
      }
    }
  }
  for(const d of angles)box(d*21,1.8,edge,1.24,3.7,.22,0x232d30)
  box(0,1.43,78.12,115,5.8,.4,0x273133)
  for(let i=-8;i<=8;i++){
    box(i*doorPitch,1.86,77.86,.21,4.4,.24,0x626966)
    box(i*doorPitch+2.2,1.74,77.855,3.86,.13,.172,0x8ea593)
  }
}
function station(i){
  const a=stations[i],b=batch(a.name+' · 站厅与站台')
  const t=signage(b,a)
  stairs(b,a)
  hall(b,a,t)
  platform(b,a,t)
  const root=b.finish()
  const dh=a.line===2?1.51:2.15
  const slider=angles.map(d=>{
    const leaf=batch(a.name+' · 滑动屏蔽门')
    for(let i=-2;i<=2;i++){
      const x=doorPitch*i+.399*d
      leaf.box(x,dh*.5,edge-.04,.787,dh,.031,0x6a9199,'glass')
      leaf.box(x,.204,edge-.05,.79,.403,.053,0x354046)
      leaf.box(x,1.02,edge-.084,.78,.056,.022,amber,'lit')
      for(const p of angles)leaf.box(x+p*.38,dh*.5,edge-.063,.032,dh+.045,.041,0x172625)
    }
    return leaf.finish()
  })
  root.add(...slider)
  return {root,open(v){slider[0].position.x=-v*.805;slider[1].position.x=v*.805}}
}
export function buildStation(state){
  const scene=new T.Scene(),root=new T.Group()
  scene.name='Shanghai Metro';scene.background=new T.Color(0x141f26)
  scene.fog=new T.Fog(0x27363b,30,100)
  scene.add(root)
  const train=createTrain(stations[state.station].line),tunnel=createTunnel()
  let hub=state.station,stop=station(hub)
  root.add(stop.root,train.car,tunnel)
  function update(q){
    const key=tracks[q.leg]?q.leg:tracks.findIndex(e=>e.from===q.station)
    const leg=tracks[key],sign=travelSign(key)
    const rolling=q.phase==='riding'
    const p=rolling?q.progress:0
    const target=rolling&&p>=.5?leg.to:q.station
    if(target!==hub){
      root.remove(stop.root);disposeTree(stop.root)
      hub=target;stop=station(hub);root.add(stop.root)
    }
    const dist=leg.length
    const shift=(p<.5?-p:1-p)*dist*sign
    stop.root.visible=Math.abs(shift)<82;stop.root.position.x=shift
    tunnel.visible=rolling&&Math.abs(shift)>19
    tunnel.position.x=(-sign*p*dist)%(3.82*6)
    train.car.visible=q.phase!=='waiting'
    train.car.position.x=q.phase==='approaching'?-sign*86*Math.pow(Math.max(0,1-q.age/5.2),2):0
    const here=q.phase==='arriving'||q.phase==='landed'
    train.show(here?q.station:leg.to,here)
    stop.open(q.doors);train.open(q.doors)
  }
  update(state)
  return {scene,root,update,dispose:()=>disposeTree(root)}
}
