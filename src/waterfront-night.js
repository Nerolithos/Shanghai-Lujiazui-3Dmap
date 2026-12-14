// A visual interpretation of Shanghai's warm conservation-area lighting.
// Reference (photo, no asset copied): Shanghai municipal government, Xinmin Evening News.
// https://english.shanghai.gov.cn/en-Latest-WhatsNew/20261009/208318deaed3427f938f2d06955ed8c7.html
// World-space lighting works after batching; no per-window lights or extra passes.
const wash=/* glsl */`
if (uBundNight>.001) {
  vec3 p=vBundPoint;
  vec3 n=normalize(transformNormalByInverseViewMatrix(normal, viewMatrix));
  float east=smoothstep(-.3,.87,n.x);
  float wall=1.-smoothstep(.37,.94,abs(n.y));
  float along=mix(p.x,p.z,smoothstep(.33,.84,abs(n.x)));
  float distanceFade=1.-smoothstep(130.,730.,length(cameraPosition-p));
  vec2 room=floor(vec2(along*.257,(p.y+1.)*.245));
  float seed=fract(52.982*fract(dot(room,vec2(.06711056,.00583715))));
  float wet=1.-uBundRain*.14;
  vec3 warm=vec3(1.,.328,.067);
  #ifdef BUND_GLASS
    // Leave unoccupied rooms dark and vary the tone/brightness of the rest.
    float lit=smoothstep(.73,.78,seed);
    vec3 hue=mix(vec3(1.,.40,.105),vec3(1.,.71,.39),fract(seed*5.8));
    outgoingLight+=uBundNight*wet*(lit*hue*(.09+.32*seed*seed)+warm*.015)*wall;
  #else
    // Graze projecting cornices from below. Flat top faces remain cool.
    float exposure=.11+.89*east;
    float scallop=abs(fract((along+p.x*.107)/6.4)-.5);
    float rise=max(0.,p.y-.4);
    float uplight=(1.-smoothstep(.03,.18+min(rise*.056,.51),scallop))*exp(-rise*.115);
    float rib=pow(max(0.,n.x),6.);
    float ledge=max(0.,-n.y);
    float monument=smoothstep(30.,47.,p.y);
    float glaze=.38+.62*distanceFade;
    float wash=(.17+.20*rib+.16*monument+uplight*1.24*glaze)*wall+ledge*.96;
    vec3 stone=diffuseColor.rgb;
    vec3 response=mix(stone,sqrt(stone),.47);
    // Metal stays dark. Patinated copper picks up a cool rim instead.
    #ifdef BUND_ROOF
      response*=.13;
    #endif
    float reach=exposure*(1.-smoothstep(.87,.99,n.y));
    // The two central landmarks have individually placed bands: project
    // along their OSM frontage tangent, excluding their garden-side walls.
    float bankU=abs((-p.z-53.45)*.9922-(p.x+1412.)*.12462);
    float bank=(1.-smoothstep(41.,42.,bankU))*smoothstep(-1458.,-1429.,p.x);
    float customsU=abs((-p.z-124.95)*.9934-(p.x+1423.)*.114);
    float customs=(1.-smoothstep(18.,19.,customsU))*smoothstep(-1456.,-1438.,p.x);
    float colonnade=(1.-smoothstep(8.,11.,bankU))*smoothstep(7.,9.,p.y)*(1.-smoothstep(21.,26.,p.y));
    float gallery=exp(-abs(p.y-26.8)*.68);
    float drum=smoothstep(29.,32.,p.y)*(1.-smoothstep(37.,38.,p.y));
    float base=exp(-abs(p.y-5.)*.24);
    float sill=exp(-abs(p.y-10.4)*1.7);
    float dial=exp(-abs(p.y-61.72)*.39);
    float beam=.4+.6*pow(abs(cos(along*.89)),6.);
    float accent=bank*(gallery*.7+base*.30+drum*.48+smoothstep(39.,44.,p.y)*.70)
                +customs*(dial*.84+exp(-abs(p.y-37.)*.6)*.91);
    vec3 ivory=vec3(.90,.85,.695)*(bank*(colonnade*.34+drum*.46)+customs*(sill*2.3+dial*.7));
    vec3 amber=warm*(wash*1.48+accent*beam*2.25);
    outgoingLight+=uBundNight*wet*reach*response*(amber+ivory*beam);

  #endif
}
`

export function dressBund(scene,uniforms) {
  const group=scene.getObjectByName('West bank · batched heritage materials')
  if(!group)return
  const seen=new Set()
  group.traverse(mesh=>{
    if(!mesh.isMesh||seen.has(mesh.material))return
    const m=mesh.material
    seen.add(m)
    const kind=m.userData.materialStudy
    const variant=kind==='glass'?'BUND_GLASS':/^(metal|copper|slate|wood)$/.test(kind)?'BUND_ROOF':'BUND_STONE'
    const prior=m.onBeforeCompile, oldKey=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>oldKey+':Bund2:'+variant
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer)
      shader.uniforms.uBundNight=uniforms.uNight
      shader.uniforms.uBundRain=uniforms.uRain
      shader.vertexShader='varying vec3 vBundPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nvBundPoint=(modelMatrix*vec4(transformed,1.)).xyz;')
      shader.fragmentShader='#define '+variant+'\nvarying vec3 vBundPoint;uniform float uBundNight,uBundRain;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',wash+'\n#include <opaque_fragment>')
    }
    m.needsUpdate=true
  })
}
