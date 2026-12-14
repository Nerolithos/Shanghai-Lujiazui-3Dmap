import {MathUtils, Vector4} from 'three'

export function neonSchedule(hour) {
  const h=((hour%24)+24)%24
  // An artistic clock, not the real municipal lighting schedule. Fade into
  // midnight, then keep the architectural show OFF until the next evening.
  return MathUtils.smoothstep(h,17.6,18.25)*(1-MathUtils.smoothstep(h,23.86,24))
}
const ids=['pearl','tower','jinmao','swfc','convention']
const halfWidths=[32,38,28,34,78]
export const riverLuminaires=()=>ids.map(()=>new Vector4())
export function fillRiverLuminaires(target,buildings) {
  ids.forEach((id,i)=>{
    const b=buildings.find(b=>b.landmark===id)
    if(b)target[i].set(b.xy[0],-b.xy[1],b.height_m,halfWidths[i])
    else target[i].set(0,0,1,0)
  })
}

export const waterGlints=/* glsl */`
vec3 skylineGlints(vec3 p,vec3 reflected,vec2 q,float ripple,float fine,float swell,float footprint) {
  if(reflected.x<.025)return vec3(0.);
  vec3 light=vec3(0.);
  float glitter=pow(smoothstep(.34,.77,ripple*.59+fine*.41),2.);
  float wave=(fine-.5)*1.15+(ripple-.5)*.62;
  float stripes=.5+.5*cos(q.y*.9+swell*9.+ripple*4.);
  float undulation=mix(.24+.93*pow(stripes,3.),.42,smoothstep(.6,2.4,footprint));
  const vec3 pearl=vec3(1.,.048,.165), cyan=vec3(.079,.51,1.), gold=vec3(1.,.53,.126);
  for(int i=0;i<5;i++){
    vec4 b=uRiverLuminaires[i];
    float t=(b.x-p.x)/max(.025,reflected.x);
    if(t<=0. || b.w<=0.)continue;
    float h=clamp((p.y+max(.018,reflected.y)*t)/b.z,0.,1.3);
    float spread=b.w+min(80.,t*.037);
    float z=p.z+reflected.z*t;
    float axis=(z-b.y)/spread+wave;
    float column=exp(-axis*axis*2.5);
    float lightHeight=smoothstep(.035,.12,h)*(1.-smoothstep(.77,1.03,h));
    vec3 live=i==0?mix(pearl,gold,smoothstep(.62,.89,h)*.47):i==1?mix(gold,vec3(.58,.72,1.),smoothstep(.6,.95,h)*.72):i==2?gold:i==3?cyan:gold;
    vec3 interior=i==3?vec3(.43,.58,.81):mix(vec3(1.,.50,.19),vec3(.65,.76,1.),float(i==1)*.48);
    float lowRise=i==4?exp(-abs(h-.43)*3.):lightHeight;
    light+=column*lowRise*mix(interior*.18,live,uRiverShow)/(1.+t*.00060);
  }
  return light*glitter*undulation*.33;
}
`
