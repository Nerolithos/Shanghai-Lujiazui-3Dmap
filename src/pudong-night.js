// Per-building art direction. These roles select a lighting treatment, not a
// surveyed tenant schedule. Preserved even when the loader merges materials.
const roles=new Map([
  ['w165792123',1], ['w10691100',2], ['w376075961',3], ['w40778038',4],
  ['w164970992',5], // Aurora: amber wash on bronze
  ['w164968674',6], ['w423304682',6], // IFC: paired champagne contours
  ['w520990202',7], ['w164971470',7], // Citigroup / BOCOM: cobalt fins
  ['w448242492',8], ['w164957811',8], // scarlet accents
  ['w40778072',10], // Convention Center
  ['w281580982',9], ['w281583582',9] // warm hotel loggias
])
export function lightingProfile(mesh) {
  let source=mesh
  while(source.parent&&!source.userData.osm_id)source=source.parent
  const {osm_id:id,height_m:h}=source.userData
  if(!id)return [0,0,0]
  const serial=Number(id.slice(1))||0
  return [Math.round(h*10),serial%997,roles.get(id)||0]
}

// Analytic interior mapping. Trace the viewer's ray from the actual opening
// into a partitioned office suite. The ceiling, rear glazing, desks, column
// shadows and lowered shades move relative to the front mullions when walking.
// Used by both the close instanced windows and the distant batched facade.
export const interiorShader=/* glsl */`
float slotPulse(float x,float halfWidth,float filterWidth){
  float f=max(.0001,filterWidth);
  return min(1.,halfWidth/f)*clamp((halfWidth+f-abs(x))/(2.*f),0.,1.);
}
vec3 behindGlass(vec2 suite, vec3 eye, vec3 n, float home, float tenant, float footprint) {
  vec2 enter=vec2(fract(suite.x),clamp(suite.y,.002,.998));
  vec2 slope=-vec2(dot(eye,vec3(n.z,0.,-n.x)),eye.y)/max(.08,abs(dot(n,eye)));
  slope*=vec2(mix(.43,.95,home),1.58);
  vec2 toward=step(vec2(0.),slope);
  vec2 edge=abs(toward-enter)/max(abs(slope),vec2(.00001));
  float d=max(0.,min(1.,min(edge.x,edge.y)));
  vec2 hit=enter+slope*d;
  float ceiling=step(.998,hit.y);
  float floorHit=1.-step(.002,hit.y);
  float rear=step(.999,d);
  float wall=1.-floorHit-ceiling;
  float k=fract(tenant*23.);
  float strip=slotPulse(fract(2.3*d+.14)-.5,.045,.58*footprint);
  float grille=slotPulse(fract(4.*hit.x)-.5,.041,.26*footprint);
  float screen=step(.2,hit.x)*step(hit.x,.72)*step(hit.y,.68)*step(.33,hit.y);
  float source=ceiling*(.90+strip*(1.-grille)*2.35)
    +floorHit*(.19+.09*d)+wall*(.34+.54*hit.y+.15*rear-.27*rear*screen);
  // Mid-room partition and foreground shades are separate depth samples.
  vec2 middle=enter+min(d,.40)*slope;
  float desk=step(.4,d)*step(.16,middle.x)*step(middle.x,.8)*step(middle.y,.31);
  float rib=slotPulse(fract(middle.x*3.)-.5,.032,.4*footprint)*step(.4,d);
  float blinds=smoothstep(.56+.42*k,.61+.42*k,enter.y)*step(.6,tenant);
  source*=1.-.69*desk; source*=1.-.81*rib;
  source=mix(source,.21+.05*sin(enter.y*77.),blinds*.79);
  return vec3(source)*mix(vec3(.86,.94,1.),vec3(1.,.86,.61),home);
}
`

export const skylineHeader=interiorShader+/* glsl */`
uniform float uShow, uCrown;
flat varying vec3 vDistrict;
const vec3 frost=vec3(.61,.82,1.);
const vec3 tungsten=vec3(1.,.62,.244);
const vec3 laser=vec3(.036,.29,1.);
const vec3 vermilion=vec3(1.,.014,.025);
const vec3 fuchsia=vec3(1.,.017,.24);
`

export const skylineShader=/* glsl */`
  if(uNight>.0001) {
    float roof=vDistrict.x*.1;
    float serial=vDistrict.y;
    int role=int(vDistrict.z+.5);
    float y=vPoint.y, elevation=y/max(1.,roof);
    float context=smoothstep(65.,160.,roof);
    float show=uShow;
    // Interior illumination is independent of the decorative floodlights.
    vec3 emission=vec3(0.);
    #ifdef USE_MAP
      vec2 tile=vMapUv*vec2(mix(12.,16.,uHero),8.);
      vec2 fw=max(fwidth(tile),vec2(.0004));
      float fp=max(fw.x,fw.y);
      if(uWarm>.001 && side>.001) {
        float home=role==9?1.:1.-uGlass;
        float floorId=floor(tile.y);
        float wing=floor(tile.x/mix(4.,2.,home));
        float level=randomCell(vec2(serial,floorId));
        float suiteId=randomCell(vec2(wing+.28*serial,floorId));
        float core=1.-smoothstep(.04,.17,abs(fract(tile.x/23.+serial*.2)-.5));
        float evening=smoothstep(.39,.52,level*.72+.39*suiteId);
        float late=smoothstep(.68,.81,level*.72+suiteId*.45);
        // Contiguous office suites and partially occupied whole floors.
        float occupied=mix(late,evening,show)*smoothstep(.10,.24,suiteId);
        float power=.008+.029*core+occupied*(.26+.63*suiteId);
        vec3 kelvin=mix(frost,vec3(1.,.865,.659),smoothstep(.26,.60,level));
        kelvin=mix(kelvin,tungsten,home*.71);
        vec2 uv=fract(tile);
        vec2 margin=mix(vec2(.154,.194),vec2(.041,.12),uGlass);
        vec2 aa=clamp(fw*.5,vec2(.001),vec2(.5));
        vec2 clear=smoothstep(margin-aa,margin+aa,min(uv,1.-uv));
        clear=mix(clear,1.-2.*margin,smoothstep(vec2(.48),vec2(1.1),fw));
        float openPane=clear.x*clear.y;
        vec3 room=vec3(.59);
        if(fp<.43) {
          vec2 inside=vec2(tile.x/mix(4.,2.,home),1.-uv.y);
          room=mix(behindGlass(inside,eye,n,home,suiteId,fp),room,smoothstep(.15,.43,fp));
        }
        float transom=slotPulse(uv.y-.21,.046,.5*fw.y);
        float course=slotPulse(uv.y-.08,.028,.5*fw.y);
        float bay=slotPulse(uv.x-.08,.053,.5*fw.x);
        float baffle=slotPulse(fract(tile.x*.333)-.5,.026,.167*fw.x);
        float lit=power*(.61+.36*show);
        float clustered=mix(lit,.11+.16*show,smoothstep(.68,2.4,fw.y));
        vec3 inside=kelvin*clustered*(openPane*room+transom*.39);
        vec3 trim=vec3(0.);
        if(role==1) {
          // The twisting envelope is registered in 216 UV bays; the double-
          // floor mechanical rings separate the eight stacked hotel/office zones.
          float ledge=mod(y,68.56);
          float belt=1.-smoothstep(1.1,3.8,abs(ledge-4.7));
          float gap=1.-smoothstep(1.9,6.,min(ledge,68.56-ledge));
          float edgeLine=slotPulse(fract(tile.x/72.)-.012,.014,.5*fw.x/72.);
          float atrium=.13+.87*smoothstep(-.64,.98,sin(tile.x*.0873+.7));
          inside*=.23+.82*atrium;
          inside+=vec3(.91,.96,1.)*(openPane*.125+transom*.366)*atrium*(1.-elevation*.58);
          inside+=vec3(.88,.88,.76)*belt*(.18+.51*atrium)*(.28+.48*openPane+.48*transom);
          inside*=1.-.89*gap;
          trim=vec3(1.,.72,.38)*(.57*course+.136*baffle+.035*openPane+.44*belt)+vec3(1.,.91,.73)*edgeLine*1.92;
        } else if(role==2) {
          inside*=.62;
          inside+=frost*(.184*course+.021*transom);
          trim=laser*(.026+.89*course+.13*baffle+.30*smoothstep(416.,491.,y));
        } else if(role==3) {
          inside*=.83;
          inside+=frost*(.115*openPane+.42*transom)*(.6+.4*abs(n.x));
          trim=tungsten*(.077*openPane+.62*transom);
        } else if(role==4) {
          inside*=.58;
          trim=vec3(1.,.48,.16)*(.94*course+.10*openPane);
        } else {
          float mark=smoothstep(.845,.953,elevation);
          vec3 outline=mix(vec3(.54,.71,1.),tungsten,step(.51,fract(serial*.467)));
          float bands=.13+.62*step(.55,fract(serial*.13));
          trim=outline*context*((.24+bands)*course+.117*bay+mark*(.24+.78*course));
          if(role==5) trim=vec3(1.,.35,.007)*(.17+1.43*course+.34*bay);
          if(role==6) trim=vec3(1.,.64,.24)*(.057+1.29*course+.031*bay+.29*mark);
          if(role==7) trim=laser*(.091+.61*course+.42*bay+.94*mark);
          if(role==8) trim=vermilion*(.34+1.14*baffle+.96*course+.59*mark);
          if(role==9) trim=tungsten*(.023+.72*course+.26*mark);
          if(role==5||role==8) inside*=1.-.84*show;
          if(role==7)inside*=1.-.52*show;
        }
        emission+=(inside+show*trim)*side;
      }
      if(role==10)emission+=diffuseColor.rgb*vec3(.88,1.08,1.16)*(.09+.84*show);
      if(uCrown>.5) {
        // The spiral crown has five panels vertically, tapered along its
        // perimeter. Its upper rim and ribs remain brighter than the glass.
        float fin=slotPulse(fract(tile.x*.375)-.5,.082,.1875*fw.x);
        float height=clamp((8.-tile.y)/10.,0.,1.);
        float rim=smoothstep(.72,.99,height);
        emission+=mix(vec3(.003,.007,.013),vec3(.73,.86,1.)*(.026+.26*height+.46*fin+1.34*rim),show);
      }
    #else
      if(uWarm>.001)emission+=vec3(1.,.70,.38)*side*(.135+.20*show);
    #endif
    if(uRibbon>.01 && uCrown<.1){
      if(role==1) {
        // Dark crown above the highest occupied floor after midnight.
        emission+=mix(vec3(.014,.018,.027),vec3(1.,.89,.71)*2.15,show);
      } else if(role==2) {
        emission+=laser*vec3(.85,.88,1.)*(.21+show*1.64);
      } else if(role==3) {
        emission+=mix(frost*(.078+.72*smoothstep(350.,395.,y)),tungsten*(.30+.68*elevation),show);
      } else if(role==4) {
        float ring=smoothstep(.1,.88,abs(n.y));
        float gradient=.064+1.22*pow(.5+.5*cos((y-122.55)*.28),3.);
        vec3 pearl=mix(vermilion,fuchsia,.027+.75*smoothstep(.0,330.,y));
        emission+=mix(frost*.018,(pearl*gradient+vec3(1.,.35,.45)*ring)*1.14,show);
      } else emission+=vec3(1.,.70,.27)*(.084+.43*show);
    }
    if(uRose>.01) {
      vec3 mast=mix(fuchsia,laser,smoothstep(364.,395.,y));
      emission+=mix(0.015*frost,mast*.87,show);
      if(y>462.)emission+=vec3(2.,.35,.13);
    }
    outgoingLight+=emission*uNight;
  }
`
