import * as T from 'three'
import { volumeGLSL } from './weather.js'

// An optional screen-space lens pass. Depth gates both the extent of the blur
// and which neighbors can contribute: a distant building never smears over
// a nearby tree or wall. At zero the original renderer is used as-is.
const vertex = /* glsl */ `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const fragment = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uImage,uDepth;
uniform vec2 uPixel,uRange;
uniform float uNear,uFar,uSoftness;
float distanceAt(vec2 p){
  float d=texture2D(uDepth,p).x;
  return uNear*uFar/max(.00001,uFar-d*(uFar-uNear));
}
void gather(vec2 uv, float depth, inout vec3 sum, inout float total){
  float dd=abs(distanceAt(uv)-depth);
  float scale=max(9.,depth*.043);
  float weight=1.-smoothstep(.32*scale,scale,dd);
  sum+=texture2D(uImage,uv).rgb*weight;
  total+=weight;
}
void main(){
  vec3 center=texture2D(uImage,vUv).rgb;
  float depth=distanceAt(vUv);
  float falloff=smoothstep(uRange.x,uRange.y,depth);
  vec3 color=center;
  if(depth<uFar*.997 && falloff*uSoftness>.007){
    // Fixed taps in pixel space, no stochastic noise or previous frames.
    vec2 radius=uPixel*(.5+falloff*uSoftness*4.6);
    vec3 sum=center*2.;float total=2.;
    gather(vUv+vec2(.94,.34)*radius,depth,sum,total);
    gather(vUv+vec2(-.34,.94)*radius,depth,sum,total);
    gather(vUv+vec2(-.94,-.34)*radius,depth,sum,total);
    gather(vUv+vec2(.34,-.94)*radius,depth,sum,total);
    gather(vUv+vec2(.42,-.71)*radius,depth,sum,total);
    gather(vUv+vec2(-.42,.71)*radius,depth,sum,total);
    color=mix(center,sum/total,falloff*uSoftness);
  }
  #ifdef VOLUME
    color=shafts(color,depth);
  #endif
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export function createViewSoftness(renderer) {
  const size=new T.Vector2()
  const uniforms={
    uImage:{value:null},uDepth:{value:null},uPixel:{value:new T.Vector2()},
    uRange:{value:new T.Vector2()},uNear:{value:.22},uFar:{value:6750},uSoftness:{value:0}
  }
  const pass=new T.Scene()
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0, 2,0, 0,2],2))
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    depthTest:false,depthWrite:false})
  const variants=new Map()
  const unproject=new T.Matrix4()
  function volumePass(volume,camera) {
    const {shadow,uniforms:weather}=volume
    const depth=renderer.shadowMap.enabled && shadow.map?.depthTexture
    const key=depth?'pcf':'open'
    if(!variants.has(key)){
      const pass=new T.ShaderMaterial({
        uniforms:{...uniforms,uSeconds:weather.uSeconds,uCloudMap:weather.uCloudMap,
          uSun:weather.uSun,uShafts:weather.uShafts,uEye:{value:camera.position},
          uLightVP:{value:shadow.matrix},uSunDepth:{value:depth},uUnproject:{value:unproject}},
        vertexShader:vertex,fragmentShader:fragment.replace('float distanceAt',volumeGLSL+'\nfloat distanceAt'),
        defines:depth?{VOLUME:1,SUN_DEPTH:1}:{VOLUME:1},depthTest:false,depthWrite:false
      })
      variants.set(key,pass)
    }
    unproject.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    const variant=variants.get(key)
    variant.uniforms.uSunDepth.value=depth
    variant.uniforms.uEye.value=camera.position
    return variant
  }
  const triangle=new T.Mesh(geometry,material)
  triangle.frustumCulled=false;pass.add(triangle)
  const passCamera=new T.Camera()
  let target,amount=0,goal=0,warmed=false
  const stats={draws:0,triangles:0,active:false,requested:0,amount:0}
  function prepare(width,height){
    if(!target){
      const hdr=renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
      target=new T.WebGLRenderTarget(width,height,{
        type:hdr?T.HalfFloatType:T.UnsignedByteType,
        depthBuffer:true,stencilBuffer:false,generateMipmaps:false,
        samples:0,
        depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)
      })
      // Offscreen draws are linear in Three; tone-map once on the last pass.
      uniforms.uImage.value=target.texture
      uniforms.uDepth.value=target.depthTexture
    } else if(target.width!==width || target.height!==height)target.setSize(width,height)
    uniforms.uPixel.value.set(1/width,1/height)
  }
  function capture(extra=0) {
    stats.draws=renderer.info.render.calls+extra
    stats.triangles=renderer.info.render.triangles+extra
  }
  return {stats,
    warm(scene,camera){
      if(warmed || amount>0 || !renderer.extensions.has('KHR_parallel_shader_compile'))return
      warmed=true
      // Prepare programs when the control opens, without rendering another
      // city frame or allocating a full-size target before it is needed.
      prepare(2,2)
      const original=renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      try { void renderer.compileAsync(scene,camera) }
      finally { renderer.setRenderTarget(original) }
      void renderer.compileAsync(pass,passCamera)
    },
    set(value) { goal=Number.isFinite(value)?T.MathUtils.clamp(value,0,1):0;stats.requested=goal },
    render(scene,camera,mode,dt){
      amount+=(goal-amount)*(1-Math.exp(-dt*13))
      if(Math.abs(goal-amount)<.001)amount=goal
      stats.amount=amount;stats.active=amount>0
      const volume=scene.userData.sunVolume
      const shafts=mode!=='atlas' && volume?.uniforms.uShafts.value>.001
      if(!stats.active&&!shafts){
        renderer.render(scene,camera);capture()
        return
      }
      renderer.getDrawingBufferSize(size)
      prepare(size.x,size.y)
      uniforms.uRange.value.set(...(mode==='atlas'?[2200,4600]:mode==='walk'?[58,620]:[160,1090]))
      uniforms.uNear.value=camera.near;uniforms.uFar.value=camera.far;uniforms.uSoftness.value=amount
      renderer.setRenderTarget(target)
      renderer.render(scene,camera);capture(1)
      renderer.setRenderTarget(null)
      triangle.material=shafts?volumePass(volume,camera):material
      renderer.render(pass,passCamera)
    },
    dispose(){for(const m of variants.values())m.dispose();target?.dispose();material.dispose();geometry.dispose()}
  }
}
