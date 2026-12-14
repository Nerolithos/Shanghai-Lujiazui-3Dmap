import { neonSchedule } from './river-night.js'
import * as T from 'three'

// Registration and observation-belt elevations follow the original keyed GLB
// (/assets/landmarks.md). The glazing tessellation is a visual reconstruction,
// not a survey or an as-built panel schedule. Each plane is a geodesic facet.
// Keep the coarser existing sphere behind the thin insulated-glass skin.
const bodies=[
  [0,95.49,0,25,17,[[88.9,97.4]]],
  [0,274.32,0,22.5,16,[[255.92,268.4],[271.3,275.335]]],
  [0,347.78,0,7.75,7,[[346.15,351.62]]]
]
for(let i=0;i<3;i++){
  const a=(-48.175+120*i)*Math.PI/180
  bodies.push([46.922*Math.cos(a),16.166,-46.922*Math.sin(a),8.555,7,[]])
}
for(let i=0;i<5;i++){
  const y=133.75+22.436*i
  bodies.push([0,y,0,6.606,6,[[y-1.062,y+1.129]]])
}

const warm=new T.Color(0xb94b69), cool=new T.Color(0x643750)
function clip(loop,h,above){
  const out=[]
  for(let k=0;k<loop.length;k++){
    const a=loop[k], b=loop[(k+1)%loop.length]
    if(above?a.y>=h:a.y<=h)out.push(a)
    if((a.y<h&&b.y>h)||(a.y>h&&b.y<h))out.push(a.clone().lerp(b,(h-a.y)/(b.y-a.y)))
  }
  return out
}
export function pearlSkin(){
  const data=[{pos:[],color:[]},{pos:[],color:[]}]
  let seed=40778038
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function tri(bucket,a,b,c,tint){
    if(new T.Triangle(a,b,c).getArea()<1e-7)return
    const d=data[bucket]
    for(const v of [a,b,c]){d.pos.push(v.x,v.y,v.z);d.color.push(tint.r,tint.g,tint.b)}
  }
  const frame=new T.Color(0xd2a99c), reveal=new T.Color(0x532f42)
  let panes=0
  for(const [x,y,z,r,detail,bands] of bodies){
    const center=new T.Vector3(x,y,z)
    const geo=new T.IcosahedronGeometry(r+.083,detail).rotateZ(Math.atan(1/1.61803398875))
    const attr=geo.getAttribute('position')
    for(let k=0;k<attr.count;k+=3){
      const face=[0,1,2].map(i=>new T.Vector3().fromBufferAttribute(attr,k+i).add(center))
      let pieces=[face]
      // True horizontal cuts keep the viewing galleries clear of red glass.
      for(const [lo,hi] of bands)pieces=pieces.flatMap(p=>[clip(p,lo,false),clip(p,hi,true)].filter(a=>a.length>2))
      for(const p of pieces){
        const mid=p.reduce((v,u)=>v.add(u),new T.Vector3()).multiplyScalar(1/p.length)
        const normal=mid.clone().sub(center).normalize()
        const tint=warm.clone().lerp(cool,.20+.57*rng()).multiplyScalar(.77+.29*normal.y+.42*rng())
        const inset=p.map(a=>a.clone().lerp(mid,.056))
        const rim=p.map(a=>a.clone().lerp(mid,.038).addScaledVector(normal,.027))
        for(let i=1;i<p.length-1;i++)tri(0,inset[0],inset[i],inset[i+1],tint)
        for(let i=0;i<p.length;i++){
          const j=(i+1)%p.length
          for(const [outer,inner,c] of [[p,rim,frame],[rim,inset,reveal]]){
            tri(1,outer[i],outer[j],inner[j],c);tri(1,outer[i],inner[j],inner[i],c)
          }
        }
        panes++
      }
    }
    geo.dispose()
  }
  const root=new T.Group();root.name='Oriental Pearl · laminated triangular curtain wall'
  root.userData={panes,spheres:bodies.length}
  data.forEach(({pos,color},index)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.computeVertexNormals();g.computeBoundingSphere()
    const m=new T.MeshStandardMaterial({name:index?'Pearl · champagne bevel':'Pearl · rose mirror glass',
      roughness:index?.36:.215,metalness:index?.35:.19,vertexColors:true})
    const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;mesh.name=m.name
    root.add(mesh)
  })
  return root
}

export function addPearlDetail(anchor,source){
  const skin=pearlSkin()
  skin.applyMatrix4(source.matrixWorld)
  anchor.add(skin)
  const night={value:0},neon={value:0}
  for(const [i,mesh] of skin.children.entries()){
    const m=mesh.material
    m.customProgramCacheKey=()=> 'pearl-prism-'+i
    m.onBeforeCompile=s=>{
      s.uniforms.uPearlNight=night
      s.uniforms.uPearlNeon=neon
      s.fragmentShader='uniform float uPearlNight,uPearlNeon;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float skyline=smoothstep(-.19,.22,reflected.y);
        float horizon=exp(-10.*abs(reflected.y-.06));
        float fres=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        vec3 sky=mix(vec3(.041,.029,.038),vec3(.19,.32,.5),skyline);
        sky+=vec3(.43,.34,.29)*horizon;
        outgoingLight+=(1.-uPearlNight)*sky*(.055+.55*fres+${i?'.014':'.082'});
        float facets=.26+1.45*diffuseColor.r+.19*fres;
        float latitude=.5+.5*inverseTransformDirection(normal,viewMatrix).y;
        vec3 wash=mix(vec3(1.,.008,.016),vec3(.68,.013,.39),latitude);
        vec3 led=${i?'vec3(2.10,.38,.35)':'wash*facets*(.043+1.54*pow(1.-latitude,2.))'};
        outgoingLight+=uPearlNight*mix(vec3(.012,.014,.017)*facets,led,uPearlNeon);
        #include <opaque_fragment>`)
    }
  }
  return {skin,update:(value,hours=20)=>{night.value=value;neon.value=neonSchedule(hours)}}
}
