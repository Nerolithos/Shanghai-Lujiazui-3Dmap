import { skylineHeader, skylineShader } from './pudong-night.js'
import { dressBund } from './waterfront-night.js'
import * as T from 'three'
import { createWeather } from './weather.js'
import { fillRiverLuminaires, neonSchedule, riverLuminaires, waterGlints } from './river-night.js'

const { clamp, smoothstep } = T.MathUtils
const V = (x, y, z) => new T.Vector3(x,y,z)
const C = s => new T.Color(s)

// A continuous equinoctial sun path for Shanghai, no online weather or ephemeris.
export function sunPosition(hours) {
  const latitude = 31.2375 * Math.PI / 180
  const a = (hours - 12) * Math.PI / 12
  return V(-Math.sin(a), Math.cos(a)*Math.cos(latitude), Math.cos(a)*Math.sin(latitude))
}

const environment = /* glsl */`
uniform float uNight, uDusk, uSeconds, uAtlas, uRain, uCloud;
uniform vec3 uSun, uHorizon, uTop, uDisk;
float randomCell(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float field(vec2 p) {
  vec2 f=fract(p), i=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(randomCell(i),randomCell(i+vec2(1,0)),f.x),
             mix(randomCell(i+vec2(0,1)),randomCell(i+vec2(1)),f.x),f.y);
}
vec3 daylight(vec3 d) {
  float h=max(0.,d.y);
  vec3 sky=mix(uHorizon,uTop,pow(h,.52));
  float sunAngle=clamp(dot(d,uSun),0.,1.);
  float sunset=pow(sunAngle,6.)*(1.-smoothstep(0.,.54,h));
  sky+=vec3(1.,.265,.062)*sunset*uDusk*.52;
  sky+=uDisk*(.32*pow(sunAngle,17.)+.83*pow(sunAngle,248.));
  return sky;
}
`
const customVertex = /* glsl */`
varying vec3 vPoint;
void main() {
  vec4 p=modelMatrix*vec4(position,1.);
  vPoint=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`

const skyFragment = environment + /* glsl */`
varying vec3 vPoint;
void main() {
  vec3 d=normalize(vPoint-cameraPosition);
  vec3 sky=daylight(d);
  float sun=dot(uSun,d);
  sky+=uDisk*9.*smoothstep(.99987,.99995,sun)*(1.-uRain);
  if (d.y>.012) {
    vec2 p=d.xz/(d.y+.085)*vec2(3.,7.);
    float f=field(p)+field(2.15*p)*.48+field(4.77*p)*.22+field(11.24*p)*.105;
    float cloud=smoothstep(.86,1.40,f)*smoothstep(.01,.22,d.y);
    sky=mix(sky,vec3(.91,.975,1.07)*(.55+max(0.,uSun.y)*.47)+vec3(.39,.10,.04)*uDusk,cloud*(1.-uNight)*.52*(1.-uCloud));
    vec2 star=d.xz/(.4+d.y)*376.;
    float s=randomCell(floor(star));
    // In city light only occasional stars survive, above the horizon haze.
    sky+=smoothstep(.99935,.99997,s)*uNight*.047*smoothstep(.19,.62,d.y)*(1.-uCloud*.88)
      *(1.-smoothstep(.025,.30,length(fract(star)-.5)));
    float glow=exp(-5.9*d.y)*(.50+field(d.xz*5.1)*.47);
    sky+=vec3(.020,.015,.009)*glow*uNight;
    sky+=vec3(.009,.012,.016)*uNight*smoothstep(.80,1.45,f)*smoothstep(.06,.39,d.y)*(.38+.62*uCloud);
  }
  // Let the cut edge of the GIS model dissolve into atmospheric ground, not a
  // fabricated extension of Shanghai.
  sky=mix(sky,uHorizon*.78,smoothstep(.02,.53,-d.y));
  if(uAtlas>.5 && d.y<-.01) {
    // A subdued 250 m survey grid outside the model boundary, not a
    // fabricated 'extension' of the city.
    vec2 grid=(cameraPosition.xz-d.xz*cameraPosition.y/d.y)/250.;
    vec2 width=max(fwidth(grid),vec2(.0005));
    vec2 dist=abs(fract(grid-.5)-.5)/width;
    float lines=1.-smoothstep(.04,.80,min(dist.x,dist.y));
    vec3 paper=mix(vec3(.66,.71,.72),vec3(.012,.024,.040),uNight);
    paper=mix(paper,vec3(.76,.69,.57),uDusk*(1.-uNight)*.60);
    paper*=1.+mix(-.096,.21,uNight)*lines;
    sky=mix(sky,paper,smoothstep(.06,.24,-d.y));
  }
  gl_FragColor=vec4(sky,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
const waterFragment = environment + /* glsl */`
varying vec3 vPoint;
uniform sampler2D uGlow;
uniform vec4 uRegion;
uniform float uRiverShow;
uniform vec4 uRiverLuminaires[5];
${waterGlints}
void main(){
  vec3 ray=vPoint-cameraPosition, v=normalize(-ray);
  vec2 xy=vPoint.xz;
  float t=uSeconds*.49;
  // Gradually remove small ripples below a pixel. Stable broad currents
  // survive at distance without the diagonal moiré of unfiltered sine waves.
  float footprint=length(fwidth(xy));
  float near=1.-smoothstep(.4,2.85,footprint);
  vec2 q=mat2(.805,-.593,.593,.805)*xy;
  float swell=field(q*.015+t*.013)+field(q*.045-t*.03)*.32;
  float ripples=field(q*vec2(.075,.128)+t*.14);
  float fine=field(q*vec2(.17,.67)+vec2(.3,-.12)*t);
  vec2 slopes=vec2(swell-.66,ripples-.5)*.074+vec2(fine-.5,ripples-.5)*.1*near;
  slopes+=uRain*near*.13*(vec2(fine,ripples)-.5);
  vec3 r=reflect(-v,normalize(vec3(slopes.x,1.,slopes.y)));
  vec3 bed=mix(vec3(.050,.124,.125),vec3(.093,.17,.147),swell*.79);
  bed=mix(bed,vec3(.002,.009,.019),uNight);
  float spec=pow(max(0.,dot(r,uSun)),194.);
  vec3 river=mix(bed,daylight(r),.088+.62*pow(1.-max(v.y,.0),3.));
  river+=uDisk*spec*2.45;
  vec2 sampleXY=vec2(xy.x,-xy.y)+vec2(swell-.64,ripples-.5)*37.;
  vec2 uv=(sampleXY-uRegion.xy)/uRegion.zw;
  vec3 shoreLights=texture2D(uGlow,uv).rgb;
  vec2 banks=shoreLights.rg;
  float glint=smoothstep(.38,.96,mix(ripples,fine,near*.62));
  river+=uNight*(banks.x*vec3(1.,.484,.114)+banks.y*vec3(.281,.529,.85))*(.004+.032*glint)*(.45+swell);
  if (uNight>.002 && uAtlas<.5) {
    // Reflect the direction and luminous parts of the actual Pudong skyline,
    // not a screen-space image. Broken horizontal ripples widen each streak.
    river+=uNight*skylineGlints(vPoint,r,q,ripples,fine,swell,footprint);
  }
  // Distorted warm streaks point back to mapped historic blocks, not the ponds.
  float faceWest=smoothstep(.02,.59,v.x);
  float crest=pow(smoothstep(.42,.91,ripples*.42+fine*.58),3.);
  river+=vec3(1.,.35,.052)*uNight*shoreLights.b*(.0015+.105*crest)*faceWest*(.33+.67*glint);
  river=mix(river,uHorizon,min(.48,1.-exp(-dot(ray,ray)*.000000046))*(1.-.795*uAtlas));
  gl_FragColor=vec4(river,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
const facade = environment + /* glsl */`
varying vec3 vPoint;
uniform float uGlass, uHero, uWarm, uRibbon, uRose;
${skylineHeader}
`
const dress = /* glsl */`
{
  vec3 n=normalize(transformNormalByInverseViewMatrix(normal,viewMatrix));
  vec3 eye=normalize(cameraPosition-vPoint);
  float side=1.-smoothstep(.45,.85,abs(n.y));
  float rise=smoothstep(.1,115.,vPoint.y);
  // Slightly cooler glass at the crown and a warm reflection toward the sun.
  if(uGlass>.01) {
    vec3 reflected=reflect(-eye,n);
    float fresnel=pow(1.-clamp(dot(eye,n),0.,1.),3.);
    vec3 color=daylight(reflected)*vec3(.75,.88,.98);
    float weight=uGlass*(.061+.071*rise+.135*fresnel);
    outgoingLight=outgoingLight*(.94+.10*rise)+color*weight;
    outgoingLight+=pow(max(0.,dot(uSun,reflected)),18.)*uDisk*.29;
  }
  ${skylineShader}
  outgoingLight*=.9+.1*smoothstep(.1,6.,vPoint.y);
}
#include <opaque_fragment>
`

// Break the repeated pavement image with two world-locked scales of
// stone variation. Derivative filtering keeps the grit from shimmering
// during a street walk or leaking into the observation decks.
const paving = /* glsl */ `
uniform vec4 uRegion; uniform sampler2D uGlow;
varying vec3 vPavingPoint;
uniform float uRain, uNight, uSeconds, uAsphalt;
uniform vec3 uHorizon;
float stoneHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float stoneNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(stoneHash(i),stoneHash(i+vec2(1,0)),f.x),
    mix(stoneHash(i+vec2(0,1)),stoneHash(i+1.),f.x),f.y);
}
`
function weatherPaving(material,uniforms,asphalt) {
  material.customProgramCacheKey=()=> "lujiazui-paving-2"
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{uAsphalt:{value:+asphalt}})
    shader.vertexShader="varying vec3 vPavingPoint;\n"+shader.vertexShader.replace(
      "#include <project_vertex>", "#include <project_vertex>\nvPavingPoint=(modelMatrix*vec4(transformed,1.)).xyz;")
    shader.fragmentShader=paving+shader.fragmentShader.replace("#include <color_fragment>", /* glsl */ `
      #include <color_fragment>
      vec2 pavingXY=vPavingPoint.xz;
      float footprint=length(fwidth(pavingXY));
      if (uAsphalt<.5 && footprint<.47 && cameraPosition.y<12.) {
        mat2 grainAngle=mat2(.94,.342,-.342,.94);
        float locality=(1.-smoothstep(.12,.46,footprint))*(1.-smoothstep(4.,12.,cameraPosition.y));
        float large=stoneNoise(grainAngle*pavingXY*.37);
        float chips=stoneNoise(grainAngle*pavingXY*18.8);
        float patina=.048*smoothstep(.51,.87,large);
        float fine=(chips-.5)*.097*(1.-smoothstep(.008,.053,footprint));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.968+fine+.08*large)-patina*vec3(.52,.87,1.16),locality);
      }
    `).replace('#include <opaque_fragment>', /* glsl */ `
      if(uRain>.001) {
        // Patchy wetness in world space; the image in the film of water
        // approximates skylight rather than reflecting invented buildings.
        vec2 p=vPavingPoint.xz;
        vec3 toEye=normalize(cameraPosition-vPavingPoint);
        float local=1.-smoothstep(34.,113.,length(cameraPosition-vPavingPoint));
        float film=stoneNoise(p*.41)+.23*stoneNoise(p*1.08)+.13*stoneNoise(p*4.3);
        float pool=smoothstep(.60,.82,film)*local;
        float sheen=pow(1.-abs(toEye.y),4.);
        float splash=0.;
        if(local>.08) {
          vec2 grid=p*2.8;
          vec2 cell=floor(grid);
          float clock=uSeconds*2.6+stoneHash(cell)*17.;
          vec2 shift=vec2(stoneHash(cell+floor(clock)),stoneHash(cell-floor(clock)))-.5;
          vec2 radial=fract(grid)-.5-shift*.47;
          float age=fract(clock);
          float ridge=abs(length(radial)-.31*age);
          splash=(1.-smoothstep(.011,.056,ridge))*(1.-age)*local;
        }
        float w=(.035+.37*sheen+.18*pool+.13*splash)*mix(1.,.55,uAsphalt);
        vec3 reflection=uHorizon*vec3(.88,.96,1.)+vec3(.027,.043,.068)*uNight;
        outgoingLight=mix(outgoingLight,mix(outgoingLight*vec3(.50,.56,.64),reflection,w),uRain);
        outgoingLight+=uRain*uNight*vec3(.065,.052,.039)*pool*sheen;
        // Reflections only on paths facing luminous buildings; broken up by
        // the same puddle field as the street shader, never painted into UVs.
        vec2 patchUV=(vec2(p.x,-p.y)-uRegion.xy)/uRegion.zw;
        float edgeLamp=texture2D(uGlow,patchUV).b;
        float streak=.5+.5*cos(p.y*1.31+p.x*.18+pool*5.);
        outgoingLight+=vec3(1.,.37,.081)*uRain*uNight*edgeLamp*max(0.,toEye.x)
          *(.018+.46*pow(streak,5.))*pool*(.27+.73*sheen);
      }
      #include <opaque_fragment>
    `)
  }
  return material
}

export function createLight(scene,renderer) {
  const uniforms={
    uShafts:{value:0},uRain:{value:0},uCloud:{value:0},uAtlas:{value:0},uGlow:{value:null},uRegion:{value:new T.Vector4()},
    uSun:{value:V(-1,1,0)},uDisk:{value:C(0xffefda)},uHorizon:{value:C(0xf7ebdc)},
    uTop:{value:C(0x4387cc)},uDusk:{value:0},uNight:{value:0},uSeconds:{value:0}
  }
  uniforms.uRiverShow={value:0}
  uniforms.uRiverLuminaires={value:riverLuminaires()}
  const weather=createWeather(scene,renderer,uniforms)
  const sky = new T.Mesh(new T.SphereGeometry(4880,32,16),new T.ShaderMaterial({
    vertexShader:customVertex, fragmentShader:skyFragment, uniforms,side:T.BackSide,depthWrite:false
  }))
  sky.frustumCulled = false
  sky.renderOrder = -100
  scene.add(sky)
  const sun = new T.DirectionalLight(0xffeed9,3.7)
  sun.castShadow = true
  const sunShadow = sun.shadow
  scene.userData.sunVolume={uniforms:weather.uniforms,shadow:sunShadow}
  sunShadow.mapSize.set(2048,2048)
  sunShadow.normalBias=.22
  sunShadow.bias=-.000089
  sunShadow.radius=2
  const hemi = new T.HemisphereLight(0xe1f2ff,0xe0d3b2,1.55)
  const edge = new T.DirectionalLight(0xb6dfff,.72)
  edge.position.set(520,480,-290)
  scene.add(sun,sun.target,hemi,edge)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  scene.fog = new T.FogExp2(0xcde0e5,.00049)
  let mode='walk', shadowOn=true, dirty=true, lastUpdate=-1, current=16.15
  const focus=V(0,0,0)
  const areaFocus=V(0,120,0)
  let wideRange=1510
  const prep = new T.Color()
  function setTime(hour,refreshShadow=true) {
    current=hour
    const s=sunPosition(hour)
    uniforms.uRiverShow.value=neonSchedule(hour)
    const night=1-smoothstep(s.y,-.147,.079)
    const dusk=smoothstep(s.y,-.15,.023)*(1-smoothstep(s.y,.064,.46))
    const light=smoothstep(s.y,-.062,.26)
    uniforms.uSun.value.copy(s)
    uniforms.uNight.value=night
    uniforms.uDusk.value=dusk
    uniforms.uTop.value.set(0x428ed4).lerp(prep.set(0x5d88a9),dusk).lerp(prep.set(0x030e25),night)
    uniforms.uHorizon.value.set(0xe2eef3).lerp(prep.set(0xffb58b),dusk).lerp(prep.set(0x192a48),night)
    uniforms.uDisk.value.set(0xfff0ce).lerp(prep.set(0xff9b47),dusk).multiplyScalar(1.22*(1-night))
    hemi.color.set(0xe6f1ff).lerp(prep.set(0xb8c9ee),dusk).lerp(prep.set(0x7a9fd8),night)
    hemi.groundColor.set(0xe0d0b7).lerp(prep.set(0xde9976),dusk).lerp(prep.set(0x3e4363),night)
    hemi.intensity=1.43+.41*light-.97*night
    edge.intensity=.18+.44*light-.04*night
    sun.color.set(0xfff4de).lerp(prep.set(0xffbd76),dusk).lerp(prep.set(0xb2cfff),night)
    sun.intensity=3.32*light+1.11*dusk+.41*night
    scene.fog.color.set(0xd1e3eb).lerp(prep.set(0xf1bb9e),dusk).lerp(prep.set(0x12233d),night)
    if(uniforms.uCloud.value) {
      const rain=uniforms.uRain.value, cloud=uniforms.uCloud.value
      uniforms.uTop.value.lerp(prep.set(0x768da4).multiplyScalar(.18+.82*light),.26*cloud+.67*rain)
      uniforms.uHorizon.value.lerp(prep.set(0xb7c5cc).multiplyScalar(.09+.91*light),.16*cloud+.67*rain)
      sun.intensity*=1-.32*cloud-.56*rain
      edge.intensity*=1-.18*cloud-.34*rain
      hemi.intensity*=1+.04*cloud+.06*rain
      uniforms.uDisk.value.multiplyScalar(1-.70*cloud-.265*rain)
      const beams=uniforms.uShafts.value
      uniforms.uHorizon.value.multiplyScalar(1-.58*beams)
      uniforms.uTop.value.multiplyScalar(1-.49*beams)
      scene.fog.color.multiplyScalar(1-.49*beams)
      hemi.intensity*=1-.47*beams
      edge.intensity*=1-.52*beams
      sun.intensity*=1+.68*beams
      uniforms.uDisk.value.multiplyScalar(1+beams)
      scene.fog.color.lerp(uniforms.uHorizon.value,.14*cloud+.63*rain)
    }
    renderer.toneMappingExposure=1.04+.09*dusk+.15*night
    if(refreshShadow)dirty=true
    return night
  }

  function setWeather(mode) {
    if(!weather.select(mode))return false
    setTime(current)
    return true
  }

  function setMap({buildings,bounds}) {
    dressBund(scene,uniforms)
    fillRiverLuminaires(uniforms.uRiverLuminaires.value,buildings)
    // These west-bank planes use different source materials from the east.
    const pavement=scene.getObjectByName('West bank · OSM extents, grade assumed')
    if (pavement) weatherPaving(pavement.material,uniforms,false)
    for(const tag of ['main road surfaces','minor road surfaces','path road surfaces']){
      const strip=scene.getObjectByName(tag)
      if(strip)weatherPaving(strip.material,uniforms,tag!=='path road surfaces')
    }
    // Cache a low-frequency field of luminous facades near the bank. It is
    // anchored to the real building coordinates but is not ray tracing.
    const N=192, data=new Uint8Array(N*N*4)
    const [x0,y0,x1,y1]=bounds
    areaFocus.set((x0+x1)/2,120,-(y0+y1)/2)
    wideRange=Math.max(1510,Math.hypot(x1-x0,y1-y0)*.55)
    uniforms.uRegion.value.set(x0,y0,x1-x0,y1-y0)
    for(const {xy:[x,y],height_m:h,landmark} of buildings) {
      const heritage=landmark==='heritage'
      if(h<31&&!heritage)continue
      const u=(x-x0)/(x1-x0)*N, v=(y-y0)/(y1-y0)*N
      const r=heritage?20:10+Math.min(20,h*.093)
      const channel=Math.cos(y*.57+x*.32)<.16 ? 0 : 1
      for(let j=Math.max(0,Math.floor(v-r));j<Math.min(N,v+r+1);j++) {
        for(let i=Math.max(0,Math.floor(u-r));i<Math.min(N,u+r+1);i++) {
          const m=1-((u-i)**2+(v-j)**2)/(r*r)
          if(m<=0)continue
          if(heritage){
            const blue=(j*N+i)*4+2
            data[blue]=Math.min(255,data[blue]+m*m*142)
          }
          const k=(j*N+i)*4+channel
          data[k]=Math.min(255,data[k]+m*m*Math.min(242,h*1.33))
        }
      }
    }
    const tex=new T.DataTexture(data,N,N)
    tex.minFilter=tex.magFilter=T.LinearFilter
    tex.needsUpdate=true
    uniforms.uGlow.value=tex
  }

  function surface(label, original) {
    if (label==='water') return new T.ShaderMaterial({uniforms, vertexShader:customVertex, fragmentShader:waterFragment, side:T.DoubleSide})
    const glazing=/^(?:pearl|jade|navy|mist|bronze|[jtf]glass|tlight|tdeep|lobby|iccOcean|crown)$/.test(label)
    const windows=/^(?:ivory|brick|chalk|salmon|gallery|works|pearl|jade|navy|mist|bronze|[jtf]glass|tlight|tdeep|lobby|fcut)$/.test(label)
    const ribbon=label==='heroTrim'||label==='crown'
    const rose=/^(?:rose|plum|petal|pearlMetal)$/.test(label)
    const hero=original.name.startsWith('Pudong')
    const tex=original.map
    if (tex) tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
    if (!windows&&!glazing&&!ribbon&&!rose) {
      const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:tex})
      return (label==="paver"||label==="asphalt") ? weatherPaving(mat,uniforms,label==="asphalt") : mat
    }
    const mat=new T.MeshStandardMaterial({
      vertexColors:true, side:T.DoubleSide, map:tex,
      metalness:glazing?.13:.015,roughness:glazing?.32:.76
    })
    mat.userData.district=true
    mat.customProgramCacheKey=()=> 'pudong-suites-1'
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms,{
        uShow:uniforms.uRiverShow,uCrown:{value:+(label==='crown')},
        uHero:{value:+hero},uGlass:{value:+glazing},uWarm:{value:windows?(hero?.81:.78):0},
        uRibbon:{value:ribbon?.67:0},uRose:{value:rose?.87:0}
      })
      shader.vertexShader='attribute vec3 district;flat varying vec3 vDistrict;varying vec3 vPoint;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vDistrict=district;vPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
      shader.fragmentShader=facade+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',dress)
    }
    return mat
  }
  const direction=V(0,0,0)
  function update(camera, view, elapsed) {
    sky.position.copy(camera.position)
    uniforms.uAtlas.value=+(view==='atlas')
    uniforms.uSeconds.value=elapsed
    const previous=uniforms.uShafts.value
    if(weather.update(camera,view)||previous!==uniforms.uShafts.value)setTime(current,false)
    const local=view==='walk'
    if (view!==mode || (local && Math.hypot(camera.position.x-focus.x,camera.position.z-focus.z)>66)) {
      mode=view;dirty=true
    }
    scene.fog.density = (local ? .00054 : view==='atlas' ? .000115 : .00034) * (1 - .18*uniforms.uNight.value)
    if(view!=='atlas') scene.fog.density*=1+uniforms.uCloud.value*.21+uniforms.uRain.value*1.14
    if (dirty && elapsed-lastUpdate>.11) {
      const close=view==='focus'&&camera.position.y<210
      const r=local?(weather.state().mode==="shafts"?680:315):close?500:wideRange
      if (local) focus.set(camera.position.x,50,camera.position.z)
      else if(close)focus.set(camera.position.x,45,camera.position.z)
      else focus.copy(areaFocus)
      Object.assign(sunShadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:5300})
      sunShadow.camera.updateProjectionMatrix()
      sunShadow.normalBias=local?.135:.62
      direction.copy(uniforms.uSun.value)
      if (direction.y<0) direction.negate()
      direction.y=Math.max(.14,direction.y)
      sun.position.copy(focus).addScaledVector(direction,2520)
      sun.target.position.copy(focus)
      renderer.shadowMap.needsUpdate=shadowOn
      lastUpdate=elapsed;dirty=false
    }
  }
  function setShadows(active) {
    shadowOn=active;sun.castShadow=active
    renderer.shadowMap.enabled=active
    dirty=true
  }
  setTime(current)
  return {setTime,update,surface,setMap,setShadows,setWeather,weatherState:weather.state,night:()=>uniforms.uNight.value,refresh:()=>{dirty=true}}
}
