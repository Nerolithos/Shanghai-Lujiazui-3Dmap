// All template components share one opaque material. Only local glass uses
// actual alpha blending; distant glass is a cheap tinted surface.
export function fleetAttributes(T,g){
  const n=g.attributes.position.count
  if(!g.attributes.finish)g.setAttribute('finish',new T.BufferAttribute(new Float32Array(n),1))
  if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
  return g
}

export function splitFleetDetail(T,source){
  fleetAttributes(T,source)
  const {finish,position}=source.attributes
  const indices=source.index?.array??Uint32Array.from({length:position.count},(_,i)=>i)
  const body=[],windows=[]
  for(let i=0;i<indices.length;i+=3){
    const [a,b,c]=[indices[i],indices[i+1],indices[i+2]]
    const pane=[a,b,c].every(k=>Math.abs(finish.getX(k)-1)<.1)
    ;(pane?windows:body).push(a,b,c)
  }
  const part=index=>{
    if(!index.length)return null
    const g=new T.BufferGeometry()
    for(const [name,data] of Object.entries(source.attributes))
      g.setAttribute(name,data)
    g.setIndex(index)
    return g
  }
  return {body:part(body),windows:part(windows)}
}

export function fleetSurface(T,night,{glass=false}={}){
  const mat=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,
    roughness:.36,metalness:.16,transparent:glass,depthWrite:!glass,
    side:T.FrontSide})
  mat.customProgramCacheKey=()=>glass?'sh-fleet-glass-v2':'sh-fleet-enamel-v2'
  mat.onBeforeCompile=s=>{
    s.uniforms.uFleetNight=night
    s.vertexShader='attribute float approach, finish; varying float vApproach, vFinish; varying vec2 vFleetUv; varying vec3 vFleetLocal;\n'+
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvApproach=approach;vFinish=finish;vFleetUv=uv;vFleetLocal=position;')
    s.fragmentShader='uniform float uFleetNight; varying float vApproach, vFinish; varying vec2 vFleetUv; varying vec3 vFleetLocal;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(vApproach < .998 && fract(dot(floor(gl_FragCoord.xy),vec2(.75487767,.56984029)))>=vApproach)discard;
        float pane=1.-step(.48,abs(vFinish-1.));
        float enamel=1.-step(.36,abs(vFinish));
        float tyre=1.-step(.48,abs(vFinish-2.));
      `)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.63,mix(.27,.15,pane),max(enamel,pane));roughnessFactor=mix(roughnessFactor,.86,tyre);')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=.06+.25*enamel+.20*pane;')
      .replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        float grazing=pow(1.-clamp(abs(dot(eye,normal)),0.,1.),3.);
        vec3 ref=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float sky=smoothstep(-.15,.46,ref.y);
        float horizon=exp(-16.*abs(ref.y-.06));
        vec3 reflection=mix(vec3(.016,.026,.032),vec3(.19,.30,.42),sky)+vec3(.18,.17,.15)*horizon;
        // A soft reflection band, not pasted onto the vehicle. It follows
        // the viewer and the panel normal as the car goes around a bend.
        float skyLine=smoothstep(.22,.58,abs(ref.y)-.07*ref.z);
        reflection+=vec3(.19,.23,.255)*skyLine*horizon;
        reflection*=1.-.78*uFleetNight;
        float metersPerPixel=length(fwidth(vFleetLocal));
        float grain=sin(vFleetLocal.x*271.+vFleetLocal.z*299.)
          *sin(vFleetLocal.y*211.+vFleetLocal.z*153.);
        float detail=1.-smoothstep(.006,.026,metersPerPixel);
        float lowerChassis=1.-smoothstep(.13,.43,vFleetLocal.y);
        outgoingLight*=1.+enamel*(.014*grain*detail-.07*lowerChassis);
        outgoingLight+=reflection*(pane*(.05+.26*grazing)+enamel*(.025+.21*grazing+.17*sky*sky));
        ${glass?`
        // Dark ceramic frit near each pane's actual UV perimeter. Clear
        // centres reveal modeled seat backs and dashboard, including side parallax.
        vec2 uv=clamp(vFleetUv,0.,1.);
        float rim=1.-smoothstep(.017,.049,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
        diffuseColor.a=clamp(.31+.53*grazing+.39*rim+.04*uFleetNight,0.,.9);
        outgoingLight=mix(outgoingLight*.62+reflection*.27,vec3(.017,.025,.028),rim*.72);
        `:''}
        #include <opaque_fragment>
      `)
  }
  return mat
}
