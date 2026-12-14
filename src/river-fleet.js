import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {contains} from './geography.js'

// Illustrative, not AIS or navigational guidance. These east/north stations
// follow two offsets inside cross-sections of the joined Huangpu polygons.
// Rounded ends stay *inside* the mapped water, avoiding spawn/despawn jumps.
const stations=[
  [-113,-926],[-288,-744],[-485,-572],[-710,-379],[-907,-150],[-1025,94],
  [-1065,318],[-992,549],[-804,705],[-581,803],[-489,859],[-481,923],
  [-542,970],[-709,945],[-914,856],[-1102,720],[-1194,556],[-1226,321],
  [-1202,109],[-1110,-121],[-952,-352],[-716,-569],[-472,-771],[-249,-964],[-156,-981]
]
const mod=(x,n)=>(x%n+n)%n

// A 39 m half-length barge with 7.5 m beam radius needs <40 m clearance.
// Check the whole bend against both banks, islands and mapped piers rather
// than testing just the control points. Allow 2 m on top for sampling.
export function riverCourse(map) {
  const curve=new T.CatmullRomCurve3(stations.map(([x,y])=>new T.Vector3(x,y,0)),true)
  curve.arcLengthDivisions=2200
  const length=curve.getLength(), count=Math.ceil(length)
  const ring=map.water.find(w=>w.class==='river'&&contains(w.outline,...stations[0]))
  if(!ring)return null
  const segments=[]
  for(const r of [ring.outline,...(ring.holes||[]),...(map.docks||[]).map(p=>p.outline)]){
    if(r!==ring.outline&&contains(r,...stations[0]))return null
    for(let i=0,j=r.length-1;i<r.length;j=i++){
      const [x,y]=r[j],dx=r[i][0]-x,dy=r[i][1]-y
      segments.push({x,y,dx,dy,inv:1/(dx*dx+dy*dy||1),
        x0:Math.min(x,x+dx)-90,x1:Math.max(x,x+dx)+90,
        y0:Math.min(y,y+dy)-90,y1:Math.max(y,y+dy)+90})
    }
  }
  let min2=90**2
  const points=curve.getSpacedPoints(count)
  for(let i=0;i<=count;i+=3){
    const {x,y}=points[i]
    for(const s of segments) {
      if(x<s.x0||x>s.x1||y<s.y0||y>s.y1)continue
      const k=Math.min(1,Math.max(0,((x-s.x)*s.dx+(y-s.y)*s.dy)*s.inv))
      min2=Math.min(min2,(s.x+k*s.dx-x)**2+(s.y+k*s.dy-y)**2)
    }
  }
  const clearance=Math.sqrt(min2)-2
  if(clearance<43)return null // incompatible banks: retain original display
  for(let i=0;i<count;i++){
    const a=points[mod(i-3,count)],b=points[mod(i+3,count)]
    const d=Math.hypot(b.x-a.x,b.y-a.y)
    points[i].dx=(b.x-a.x)/d;points[i].dy=(b.y-a.y)/d
  }
  function pose(s,out={}){
    const u=mod(s,length)*count/length, base=Math.floor(u), t=u-base
    const a=points[base%count],b=points[(base+1)%count]
    out.x=a.x+(b.x-a.x)*t;out.y=a.y+(b.y-a.y)*t
    out.dx=a.dx+(b.dx-a.dx)*t;out.dy=a.dy+(b.dy-a.dy)*t
    return out
  }
  return {length,clearance,pose}
}

const lamps={glass:[.67,.39,.128],navgreen:[.012,1.75,.39],red:[1.99,.012,.012],white:[2.1,1.88,1.58]}
function hull(source){
  const parts=[]
  const transform=source.matrixWorld.clone().invert()
  source.traverse(part=>{
    if(!part.isMesh)return
    const g=part.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(transform,part.matrixWorld))
    const n=g.attributes.position.count
    const color=new Float32Array(n*3), light=new Float32Array(n*3)
    const lamp=lamps[part.material.name.split(' / ').at(-1)]
    for(let i=0;i<n;i++) {
      part.material.color.toArray(color,i*3)
      if(lamp)light.set(lamp,i*3)
    }
    g.setAttribute('color',new T.BufferAttribute(color,3))
    g.setAttribute('lamp',new T.BufferAttribute(light,3))
    parts.push(g)
  })
  const g=mergeGeometries(parts)
  for(const part of parts)part.dispose()
  return g
}

const steps=16
// The foam ribbon samples where each stern *was*, rather than a rigid decal
// intersecting the hull on turns. One dynamic draw for all six ferries and
// three barges, with directional flecks, soft broken edges and no depth writes.
function wakes(vessels,night,clock){
  const count=vessels.length*(steps+1)*2,uv=[],idx=[]
  const geom=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  for(let j=0;j<vessels.length;j++)for(let i=0;i<=steps;i++){
    const k=uv.length/2
    uv.push(-1,i/steps,1,i/steps)
    if(i<steps)idx.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  geom.setAttribute('position',pos)
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.setIndex(idx)
  const material=new T.ShaderMaterial({
    uniforms:{night,clock},side:T.DoubleSide,transparent:true,depthWrite:false,
    forceSinglePass:true,vertexShader:`
      varying vec2 flow;
      void main(){flow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,fragmentShader:`
      varying vec2 flow;uniform float night, clock;
      void main(){
        float f=flow.y, x=abs(flow.x);
        float p=f*18.-clock*2.3;
        float chop=sin(p*2.4+flow.x*4.)*sin(p*3.1-flow.x*7.);
        float crest=exp(-pow(abs((x-.72-.045*chop)*9.),2.));
        float tail=(1.-smoothstep(.07,.74,x))*(1.-f)*.37;
        float a=(crest*.48+tail)*(.8+.2*chop)*(1.-smoothstep(.02,1.,f));
        gl_FragColor=vec4(mix(vec3(.76,.92,.83),vec3(.13,.24,.36),night),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geom,material)
  mesh.frustumCulled=false;mesh.name='Stern wakes'
  return mesh
}

export function createRiverFleet(scene,model,map){
  const course=riverCourse(map)
  const sources={barge:[],ferry:[]},currents=[]
  for(const node of model.children){
    const name=node.userData.name||node.name
    if(/^LP[ _/]*Cargo[ _]*Barge/i.test(name))sources.barge.push(node)
    if(/^LP[ _/]*Riverbus/i.test(name))sources.ferry.push(node)
    if(/^River[ _]*currents$/i.test(name))currents.push(node)
  }
  if(!course||!sources.barge.length||!sources.ferry.length)return {stats:{count:0},update(){}}
  const group=new T.Group();group.name='Huangpu · illustrative river traffic'
  const water=map.water_z, night={value:0}, clock={value:0}
  const body=new T.MeshStandardMaterial({vertexColors:true,metalness:.12,roughness:.63})
  body.customProgramCacheKey=()=> 'lit-riverbus-1'
  body.onBeforeCompile=s=>{
    s.uniforms.vesselNight=night
    s.vertexShader='attribute vec3 lamp;varying vec3 vLamp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLamp=lamp;')
    s.fragmentShader='uniform float vesselNight;varying vec3 vLamp;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=vLamp*vesselNight;\n#include <opaque_fragment>')
  }
  const vessels=[]
  for(const [kind,items] of Object.entries(sources)){
    const mesh=new T.InstancedMesh(hull(items[0]),body,items.length)
    mesh.name=kind;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    group.add(mesh)
    for(let i=0;i<items.length;i++){
      const cargo=kind==='barge'
      const slot=cargo?3*i:3*Math.floor(i/2)+1+i%2
      vessels.push({mesh,kind,i,slot,aft:cargo?39:17,width:cargo?7.5:4.2,s:0})
    }
  }
  const foam=wakes(vessels,night,clock)
  group.add(foam)
  for(const node of [...currents,...sources.barge,...sources.ferry])node.userData.trafficSource=true
  scene.add(group)
  const stats={enabled:true,count:vessels.length,staticWakesReplaced:currents.length,
    routeMetres:Math.round(course.length),bankClearance:Math.floor(course.clearance),illustrative:true}
  const matrix=new T.Matrix4(),p={}
  let travel=0
  function setEnabled(value){stats.enabled=group.visible=Boolean(value)}
  function update(dt,level){
    if(!group.visible)return
    night.value=level;clock.value+=dt;travel=mod(travel+dt*5.65,course.length)
    const position=foam.geometry.attributes.position
    let k=0
    for(const boat of vessels){
      const {mesh,i,slot,aft,width}=boat
      // Share the cycle, with fixed phase offsets: no catch-up collisions.
      boat.s=mod(travel+(slot+.29)*course.length/vessels.length,course.length)
      course.pose(boat.s,p)
      matrix.makeRotationY(Math.atan2(p.dy,p.dx))
      matrix.setPosition(p.x,water+Math.sin(clock.value*.94+slot)*.044,-p.y)
      mesh.setMatrixAt(i,matrix)
      for(let j=0;j<=steps;j++){
        const f=j/steps
        course.pose(boat.s-f*(32+aft*.8),p)
        const x=p.x-p.dx*(aft-.6),y=p.y-p.dy*(aft-.6),w=width+12*f
        position.setXYZ(k++,x+p.dy*w,water+.071,-y+p.dx*w)
        position.setXYZ(k++,x-p.dy*w,water+.071,-y-p.dx*w)
      }
    }
    group.children[0].instanceMatrix.needsUpdate=group.children[1].instanceMatrix.needsUpdate=true
    position.needsUpdate=true
  }
  update(0,0)
  return {group,stats,update,vessels,course,setEnabled}
}
