import * as T from 'three'

// Heights above local ground, in metres. These are visual weather scenarios,
// not current observations or a claim about the annual mean cloud base.
export const banks = Object.freeze({
  clear: [],
  shafts: [[540,704],[1340,1630]],
  cloudy: [[540, 704], [1340, 1630]],
  rain: [[260, 482], [1060, 1390]]
})
const count=13600
const v=(x,y)=>new T.Vector2(x,y)

function generator(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

// Periodic fBm. R = broad cloud banks, G = variable billow thickness,
// B = fragmentary edges. Generated once, then mip-filtered on the GPU.
function cloudField() {
  const size=512, data=new Uint8Array(size*size*4),rand=generator(1342)
  const sum=new Float32Array(size*size)
  for(let layer=0;layer<7;layer++) {
    const cells=4<<layer, max=cells-1
    const lattice=Float32Array.from({length:cells*cells},()=>rand()-.5)
    const k=cells/size, strength=.49*Math.pow(.61,layer)
    for(let y=0;y<size;y++) {
      const iy=Math.floor(y*k), r0=iy*cells, r1=((iy+1)&max)*cells
      const b=y*k-iy, fy=b*b*(3-2*b)
      for(let x=0;x<size;x++){
        const ix=Math.floor(x*k), ix1=(ix+1)&max, a=x*k-ix
        const fx=a*a*(3-2*a),i=y*size+x
        const row0=(1-fx)*lattice[r0+ix]+fx*lattice[r0+ix1]
        const row1=(1-fx)*lattice[r1+ix]+fx*lattice[r1+ix1]
        const h=row0*(1-fy)+row1*fy
        sum[i]+=h*strength
        if(layer===2)data[i*4+1]=Math.min(255,Math.max(0,128+sum[i]*271))
        if(layer===4)data[i*4+2]=Math.min(255,Math.max(0,128+h*238))
        if(layer===6) {
          data[i*4]=Math.min(255,Math.max(0,127+sum[i]*305))
          data[i*4+3]=255
        }
      }
    }
  }
  const texture=new T.DataTexture(data,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

// Project the same moving broken-cloud field into both the sky and the
// volume. Positive is clear. Use a controlled LOD inside non-uniform ray loops.
const apertures=/*glsl*/`
float opening(vec2 xz, float lod){
  vec2 p=(xz-vec2(7.8,-2.42)*uSeconds)/2460.+vec2(.21,.34);
  float bank=textureLod(uCloudMap,p,lod).r;
  float curl=textureLod(uCloudMap,p*3.41+vec2(.001,.003)*uSeconds,lod+1.).g;
  float tear=textureLod(uCloudMap,p*7.3,lod+2.).g;
  return .445-(bank*.23+curl*.49+tear*.28);
}
`

// Linear HDR pass before tone mapping. March only to the first visible
// surface and test each point against the sun's actual PCF depth map.
export const volumeGLSL=/*glsl*/`
uniform sampler2D uCloudMap;
uniform float uSeconds,uShafts;
uniform vec3 uSun,uEye;
uniform mat4 uUnproject;
#ifdef SUN_DEPTH
uniform highp sampler2DShadow uSunDepth;
uniform mat4 uLightVP;
#endif
`+apertures+/*glsl*/`
float transmittance(vec3 w) {
  float hole=opening(w.xz+uSun.xz*((540.-w.y)/max(.08,uSun.y)),clamp(w.y*.002,0.,1.));
  float light=smoothstep(-.007,.111,hole);
  #ifdef SUN_DEPTH
    vec3 coord=(uLightVP*vec4(w,1.)).xyz;
    float edge=max(abs(coord.x-.5),abs(coord.y-.5));
    if(edge<.50 && coord.z>0. && coord.z<1.){
      float direct=texture(uSunDepth,coord-vec3(0.,0.,.000085));
      light*=mix(direct,1.,smoothstep(.44,.5,edge));
    }
  #endif
  return light;
}
vec3 shafts(vec3 color, float depth){
  vec4 h=uUnproject*vec4(vUv*2.-1.,1.,1.);
  vec3 ray=h.xyz/h.w-uEye;
  float reach=min(1700.,length(ray)*(depth/uFar));
  vec3 dir=normalize(ray);
  if(dir.y>.001)reach=min(reach,max(0.,540.-uEye.y)/dir.y);
  float start=0.;
  if(uEye.y>540. && dir.y<-.001)start=(540.-uEye.y)/dir.y;
  if(reach<=start)return color;
  float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float sum=0.;
  float stride=(reach-start)/32.;
  for(int i=0;i<32;i++){
    float distanceToEye=start+(float(i)+offset)*stride;
    vec3 w=uEye+dir*distanceToEye;
    sum+=transmittance(w)*exp(-distanceToEye*.00155-w.y*.0014);
  }
  float forward=max(dot(dir,uSun),0.);
  float gain=.56+1.20*pow(forward,4.)+.88*pow(forward,16.);
  // Dense near-ground haze; thinner, clearer air above the solar elevation.
  gain*=1.-.83*smoothstep(-.19,.13,dir.y-uSun.y);
  vec3 warm=vec3(1.,.756,.401);
  return color+warm*(gain*sum*stride*.00132*uShafts);
}
`

const weatherGLSL=/*glsl*/`
uniform sampler2D uCloudMap;
uniform float uSeconds, uNight, uDusk, uRain, uBank, uProgress, uAlpha, uVisibility;
uniform vec2 uRange, uWind;
uniform vec3 uSun,uHorizon,uDisk;
varying vec3 vWorld;
vec2 footprint(vec2 xz) {
  return (xz-uWind*uSeconds)/mix(2460.,4850.,uBank)+vec2(.21,.34)+uBank*.35;
}
`

// Several curved cross sections with ordinary depth testing, not painted
// cloud bands in the skybox: rooftops, facades, and the eye can lie between
// slices. World-locked displacement is shared across each bank.
const cloudVertex=weatherGLSL+/*glsl*/`
void main(){
  vec3 world=(modelMatrix*vec4(position,1.)).xyz;
  vec2 uv=footprint(world.xz);
  float displacement=texture2D(uCloudMap,uv+vec2(.17,.42)).g-.5;
  float billow=texture2D(uCloudMap,uv*2.7).g-.5;
  float level=mix(uRange.x,uRange.y,uProgress);
  // Flatten folds close to the eye. Otherwise a grazing ray crosses the
  // same tessellated surface many times and exposes triangle seams.
  float relief=smoothstep(85.,430.,abs(level-cameraPosition.y));
  world.y=level+(displacement*.87+billow*.22)*(uRange.y-uRange.x)*relief;
  vWorld=world;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const cloudFragment=weatherGLSL+apertures+/*glsl*/`
uniform float uShafts;
void main(){
  vec3 ray=vWorld-cameraPosition;
  float dist=length(ray);
  vec3 rd=ray/max(1.,dist);
  vec2 p=footprint(vWorld.xz);
  vec2 slip=vec2(.059,-.026)*(uProgress-.5);
  vec3 broad=texture2D(uCloudMap,p+slip*.44).rgb;
  vec3 curl=texture2D(uCloudMap,p*3.41+slip+vec2(.001,.003)*uSeconds).rgb;
  vec2 fine=texture2D(uCloudMap,p*9.83+curl.rg*.075+slip*1.65).rb;
  float edge=abs(uProgress-.5);
  float density=broad.r+(curl.r-.5)*.50+(fine.r-.5)*.24+(fine.g-.5)*.062;
  float lower=mix(.363,.198,uRain)+.072*uBank+.116*edge;
  float cover=smoothstep(lower-.095,lower+.165,density);
  float broken=uShafts*(1.-uBank);
  cover=mix(cover,1.-smoothstep(-.04,.094,opening(vWorld.xz-uSun.xz*((vWorld.y-540.)/max(.08,uSun.y)),0.)),broken);
  float phase=pow(max(dot(rd,uSun),0.),5.);
  float scatter=.60+.36*min(1.,uProgress+.2)+.62*(curl.g-.5)+.31*(fine.r-.5);
  scatter*=mix(1.18,.63,smoothstep(.39,.82,density));
  float light=max(0.,uSun.y);
  float silver=phase*(1.-cover)*1.1*(1.-.87*uRain);
  vec3 shade=mix(vec3(.74,.816,.88), vec3(.36,.439,.535),uRain);
  shade*=scatter*(.57+.56*light);
  shade+=vec3(.40,.153,.037)*uDusk*(.46+.54*uProgress)*(1.-uRain*.72);
  shade=mix(shade,vec3(.014,.024,.053)*scatter,uNight);
  shade*=1.-.76*broken;
  shade+=uDisk*silver;
  shade=mix(shade,uHorizon,.69*smoothstep(1800.,5250.,dist));
  float opacity=uAlpha*cover*(.92+uRain*.16);
  float eyeGap=abs(cameraPosition.y-mix(uRange.x,uRange.y,uProgress));
  opacity*=smoothstep(5.,58.,eyeGap);
  opacity*=1.-smoothstep(3840.,5660.,dist);
  // Suppress grazing intersections and fade the deck through the eye,
  // so that a lookout never sees a tessellated sheet at the horizon.
  opacity*=smoothstep(.014,.235,abs(rd.y))*smoothstep(6.,119.,dist)*uVisibility;
  gl_FragColor=vec4(shade,clamp(opacity,0.,.86));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

// Project gaps in the low cloud layer along the sun vector and integrate a
// short section of the sight line per depth-tested slice. Keeps the shafts
// aligned to the moving clouds and stops them behind the nearest building.
const rayVertex=weatherGLSL+/*glsl*/`
void main(){
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  vWorld.y=uRange.x*uProgress;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
`
const rayFragment=weatherGLSL+/*glsl*/`
void main(){
  vec3 ray=vWorld-cameraPosition;
  float d=length(ray);
  vec3 rd=ray/max(1.,d);
  vec2 tilt=uSun.xz/max(.14,uSun.y);
  vec2 uv=footprint(vWorld.xz+tilt*(uRange.x-vWorld.y));
  vec2 delta=(rd.xz-tilt*rd.y)*min(92.,d*.19)/2460.;
  float gaps=0.;
  for(int i=-1;i<=1;i++){
    vec2 p=uv+delta*float(i)*.51;
    float f=texture2D(uCloudMap,p).r+(texture2D(uCloudMap,p*3.41+vec2(.001,.003)*uSeconds).r-.5)*.47;
    gaps+=1.-smoothstep(.253,.406,f);
  }
  // The ray bundle narrows towards the solar vanishing point. Integrate
  // a second, smaller aperture there, in the same wind-advected field.
  vec2 fromSun=rd.xz-tilt*rd.y;
  vec2 origin=footprint(cameraPosition.xz+tilt*(uRange.x-cameraPosition.y));
  vec2 arc=fromSun/max(length(fromSun),.002);
  vec2 sampleUV=origin+arc*.051;
  float aperture=texture2D(uCloudMap,3.41*sampleUV+vec2(.001,.003)*uSeconds).g;
  float slit=texture2D(uCloudMap,6.82*sampleUV+vec2(.003,.005)*uSeconds).g;
  float shafts=1.-smoothstep(.26,.55,aperture*.73+slit*.27);
  float forward=clamp(dot(uSun,rd),0.,1.);
  float phase=smoothstep(.59,.986,forward)*(1.-.68*smoothstep(.997,1.,forward));
  float vis=smoothstep(.049,.24,uSun.y)*smoothstep(18.,160.,d)*(1.-smoothstep(800.,2600.,d));
  float light=(phase*(shafts*.028+gaps*.007)+.021*smoothstep(.962,1.,forward))*vis;
  gl_FragColor=vec4(vec3(1.,.815,.56),light*uVisibility*(1.-uRain));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const rainVertex=/*glsl*/`
attribute vec4 aSeed;
uniform float uSeconds,uPixel;
varying float vIntensity;
varying vec2 vStrip;
void main(){
  vec3 box=vec3(59.,34.,59.);
  vec3 wind=vec3(2.74,-13.2,1.1)*(.81+aSeed.w*.45);
  vec3 rel=mod(aSeed.xyz*box+wind*uSeconds-cameraPosition+box*.5,box)-box*.5;
  vec3 world=rel+cameraPosition;
  float dist=length(rel);
  float halfTime=.006+.004*aSeed.w+.00024*min(dist,25.);
  vec4 eye=viewMatrix*vec4(world,1.);
  vec3 dir=mat3(viewMatrix)*wind;
  eye.xyz+=dir*position.y*halfTime;
  vec2 perpendicular=normalize(vec2(dir.y,-dir.x)+vec2(.0001,0.));
  eye.xy+=perpendicular*position.x*(.003+max(.1,-eye.z)*uPixel);
  vIntensity=smoothstep(1.6,4.4,dist)*(1.-smoothstep(18.,29.,dist))*
    smoothstep(.12,.5,world.y)*(1.-smoothstep(14.,17.,abs(rel.y)));
  vIntensity*=.38+.62*aSeed.w;
  vStrip=position.xy;
  gl_Position=projectionMatrix*eye;
}
`
const rainFragment=/*glsl*/`
uniform float uNight,uRain;
varying float vIntensity;
varying vec2 vStrip;
void main(){
  float a=.50*uRain*vIntensity*(1.-abs(vStrip.x))*(.52+.47*vStrip.y);
  gl_FragColor=vec4(mix(vec3(.83,.925,1.),vec3(.22,.39,.57),uNight),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
function drops(uniforms) {
  const rand=generator(5430)
  const geo=new T.InstancedBufferGeometry()
  geo.setIndex([0,1,2,2,1,3])
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
  geo.setAttribute('aSeed',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},rand),4))
  geo.instanceCount=count
  const material=new T.ShaderMaterial({uniforms,vertexShader:rainVertex,fragmentShader:rainFragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const mesh=new T.Mesh(geo,material)
  mesh.name='Weather / rain'
  mesh.renderOrder=400
  mesh.frustumCulled=false
  return mesh
}

export function createWeather(scene,renderer,shared) {
  let mode='clear',last=0,phase=0,wet=0,beams=0
  const root=new T.Group()
  root.name='Weather'
  root.visible=false
  scene.add(root)
  const rendererSize=v(0,0)
  const uniforms={...shared,uCloudMap:{value:null},uVisibility:{value:1},uPixel:{value:.001}}
  const rain=drops(uniforms)
  root.add(rain)
  const stacks=[]
  const plane=new T.PlaneGeometry(11600,11600,80,80).rotateX(-Math.PI/2)
  const slice=new T.PlaneGeometry(6200,6200).rotateX(-Math.PI/2)
  function layer(bank,progress,alpha,ray=false){
    const material=new T.ShaderMaterial({
      uniforms:{...uniforms,uBank:{value:bank},uProgress:{value:progress},uAlpha:{value:alpha},
        uRange:{value:v(0,0)},uWind:{value:bank?v(12,-7):v(7.8,-2.42)}},
      vertexShader:ray?rayVertex:cloudVertex,fragmentShader:ray?rayFragment:cloudFragment,
      transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,
      forceSinglePass:true,blending:ray?T.AdditiveBlending:T.NormalBlending
    })
    const mesh=new T.Mesh(ray?slice:plane,material)
    mesh.name=ray?'Weather / sun shaft':'Weather / bank '+bank
    mesh.frustumCulled=false
    stacks.push({mesh,bank,progress,ray})
    root.add(mesh)
  }
  for(let i=0;i<7;i++) layer(0,i/6,i===0||i===6?.16:.29)
  for(let i=0;i<2;i++) layer(1,.17+.66*i,.42)
  for(let i=0;i<4;i++) layer(0,.14+.22*i,0,true)

  function select(requested){
    if(!Object.hasOwn(banks,requested))return false
    mode=requested
    if(mode!=='clear' && !uniforms.uCloudMap.value)uniforms.uCloudMap.value=cloudField()
    return true
  }
  function update(camera,view) {
    const dt=Math.max(0,Math.min(.10,shared.uSeconds.value-last))
    last=shared.uSeconds.value
    const step=(x,to)=>x+T.MathUtils.clamp(to-x,-dt/.86,dt/.86)
    const oldPhase=phase, oldWet=wet
    phase=step(phase,Number(mode!=='clear'))
    wet=step(wet,Number(mode==='rain'))
    const oldBeams=beams
    beams=step(beams,Number(mode==='shafts'))
    const changed=phase!==oldPhase || wet!==oldWet || oldBeams!==beams
    const fade=T.MathUtils.smoothstep(phase,0,1)
    const water=T.MathUtils.smoothstep(wet,0,1)
    shared.uShafts.value=T.MathUtils.smoothstep(beams,0,1)*T.MathUtils.smoothstep(shared.uSun.value.y,.08,.26)
    shared.uCloud.value=fade
    shared.uRain.value=water
    root.visible=fade>0
    if (!root.visible)return changed
    const eye=camera.position, atlas=view==='atlas'
    uniforms.uVisibility.value=fade*(atlas?.085:view==='focus'?.43:1)
    rain.visible=water>0&&!atlas&&view!=='focus'
    if(rain.visible) {
      renderer.getDrawingBufferSize(rendererSize)
      uniforms.uPixel.value=1.42/(Math.max(1,rendererSize.y)*camera.projectionMatrix.elements[5])
    }
    for(const {mesh,bank,progress,ray} of stacks) {
      const a=T.MathUtils.lerp(banks.cloudy[bank][0],banks.rain[bank][0],water)
      const b=T.MathUtils.lerp(banks.cloudy[bank][1],banks.rain[bank][1],water)
      const y=ray?a*progress:a+(b-a)*progress
      mesh.visible=(!atlas || (!ray && bank===0)) &&
        (!ray || (water<1&&shared.uSun.value.y>.045&&shared.uShafts.value<.01))
      mesh.material.uniforms.uRange.value.set(a,b)
      mesh.position.set(Math.round(eye.x/145)*145,0,Math.round(eye.z/145)*145)
      mesh.renderOrder=100-Math.abs(eye.y-y)*.02
    }
    return changed
  }
  function state() {
    return {mode,volume:shared.uShafts.value,amount:shared.uCloud.value,wetness:shared.uRain.value,banks:banks[mode],drops:root.visible&&rain.visible?count:0,
      cloudSlices:root.visible?stacks.filter(s=>!s.ray&&s.mesh.visible).length:0,
      shaftSlices:root.visible?stacks.filter(s=>s.ray&&s.mesh.visible).length:0}
  }
  return {select,update,state,uniforms}
}
