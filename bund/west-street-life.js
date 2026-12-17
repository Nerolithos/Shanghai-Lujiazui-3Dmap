import {nearNewPortal} from '../src/metro-access-layout.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createGround } from '../src/geography.js'
import { createTrees } from '../src/trees.js'
import west from './data/bund-osm.json' with {type:'json'}

// Visual reconstruction only: trees and lamps are not surveyed street furniture.
// Source centerlines are segmented at crossings; space from arc lengths, not vertices.
const eligible=new Set(west.roads.filter(r=>!r.tags.tunnel && r.tags.location!=='underground'
  && !r.tags.bridge && /^(primary|secondary|tertiary|residential|living_street|unclassified)$/.test(r.kind))
  .map(r=>r.id))
function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

export function planWestStreets(map,canopies=new Map()){
  const {walkable}=createGround(map)
  const trees=[],lamps=[],cells=new Map(),rand=random(32958)
  const key=(x,y)=>Math.floor(x/24)*1000+Math.floor(y/24)
  // Index clearance capsules. Polygon interiors are checked separately. The 6 m
  // expansion covers crown clearance, bridge shoulders and inter-tree spacing.
  function index(a,b,width,kind){
    if(Math.min(a[0],b[0])>-1070)return
    const dx=b[0]-a[0],dy=b[1]-a[1],pad=6+width
    const item={x:a[0],y:a[1],dx,dy,inv:1/(dx*dx+dy*dy||1),width,kind}
    for(let i=Math.floor((Math.min(a[0],b[0])-pad)/24);i<=Math.floor((Math.max(a[0],b[0])+pad)/24);i++)
      for(let j=Math.floor((Math.min(a[1],b[1])-pad)/24);j<=Math.floor((Math.max(a[1],b[1])+pad)/24);j++){
        const k=i*1000+j
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(item)
      }
  }
  for(const r of map.roads)for(let i=1;i<r.points.length;i++)
    index(r.points[i-1],r.points[i],r.width/2+(r.bridge?5:0),'road')
  for(const b of [...map.buildings,...map.water]){
    for(const part of [b,...b.other_outlines||[],...b.siteWalls||[]]){
      const ring=part.outline
      for(let i=0;i<ring.length;i++)index(ring[i],ring[(i+1)%ring.length],0,'wall')
    }
  }
  for(const poses of canopies.values())for(const m of poses){
    const p=[m.elements[12],-m.elements[14]]
    index(p,p,2.6,'plant')
  }
  function valid(x,y,radius,lamp){
    if(x>=-1101||Math.hypot(x+1290.845,y-750.797)<36||Math.hypot(x+1338,y-121)<7||!walkable(x,y))return false
    for(const s of cells.get(key(x,y))||[]){
      const u=x-s.x,v=y-s.y,t=Math.min(1,Math.max(0,(u*s.dx+v*s.dy)*s.inv))
      const d=s.width+(s.kind==='road'?.94:s.kind==='wall'?radius+.7:s.kind==='lamp'&&lamp?18:radius)
      if((u-t*s.dx)**2+(v-t*s.dy)**2<d*d)return false
    }
    return true
  }
  const roads=map.roads.filter(r=>eligible.has(r.id)&&!r.bridge&&!r.walk).sort((a,b)=>b.width-a.width)
  for(const lamp of [true,false])for(const road of roads){
    const boulevard=road.name?.includes('中山东')
    // Place lanterns first; avoid filling the historic elevation with foliage.
    const pitch=lamp?(road.width>=9?29:35):boulevard?19:10.8
    for(const side of [-1,1]){
      let along=pitch*(.22+.55*rand())
      for(let i=1;i<road.points.length;i++){
        const a=road.points[i-1],b=road.points[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
        if(!len)continue
        const nx=-dy/len*side,ny=dx/len*side
        for(;along<len;along+=pitch){
          const offset=road.width/2+(lamp?1.15:1.85+.36*rand())
          const x=a[0]+dx*along/len+nx*offset,y=a[1]+dy*along/len+ny*offset
          const height=lamp?5.61:boulevard?5.6+rand()*1.2:7+rand()*3.3
          const radius=lamp?1.25:height*.43
          if(!valid(x,y,radius,lamp))continue
          const point={x,y,height,angle:lamp?Math.atan2(-ny,-nx):rand()*Math.PI*2,road:road.id}
          if(lamp)lamps.push(point)
          else trees.push({...point,type:rand()<.52?1:3})
          index([x,y],[x,y],radius,lamp?'lamp':'plant')
        }
        along-=len
      }
    }
  }
  // Prune after layout: removing a candidate in the loop would perturb
  // random choices and tree spacing in entirely different districts.
  return {trees:trees.filter(t=>!nearNewPortal(t.x,t.y,t.height*.42)),
    lamps:lamps.filter(p=>!nearNewPortal(p.x,p.y,1.1))}
}

// Exfoliating plane bark over the limb tile of our own atlas. No changes
// to the east-bank trees, which use a separate material and texture.
function planeBark(canvas){
  const ctx=canvas.getContext('2d'),rand=random(35)
  ctx.save();ctx.beginPath();ctx.rect(512,512,512,512);ctx.clip()
  for(let i=0;i<1450;i++){
    ctx.fillStyle=['#ccc7a8','#e2d9ba','#8e8c64','#767254','#99916f'][i%5]
    const x=512+rand()*512,y=512+rand()*512,r=3+rand()*14
    ctx.beginPath()
    for(let k=0;k<14;k++){
      const a=k*Math.PI/7,d=r*(.5+rand()*.6)
      ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d*.54)
    }
    ctx.closePath();ctx.fill()
  }
  ctx.restore()
}

function lantern(){
  const parts=[]
  function turn(y,h,a,b,n=8,x=0){
    parts.push(new T.CylinderGeometry(a,b,h,n,1,true).translate(x,y,0))
  }
  turn(.22,.45,.16,.24,12)
  turn(.51,.14,.105,.17)
  turn(2.97,4.94,.062,.104)
  for(const y of [.18,.56,.85,4.91,5.18,5.37])turn(y,.076,.124,.124)
  turn(5.52,.18,.035,.12)
  const arch=new T.CatmullRomCurve3([[0,5,0],[.4,5.38,0],[.84,5.63,0],[1.21,5.54,0],[1.3,5.30,0]].map(p=>new T.Vector3(...p)))
  parts.push(new T.TubeGeometry(arch,9,.048,5,false))
  turn(5.23,.2,.09,.35,10,1.3)
  turn(5.11,.055,.38,.38,10,1.3)
  turn(4.76,.08,.215,.14,10,1.3)
  for(const z of [-.16,.16])for(const x of [1.17,1.43])
    parts.push(new T.BoxGeometry(.025,.34,.025).translate(x,4.94,z))
  const geo=mergeGeometries(parts)
  for(const p of parts)p.dispose()
  return geo
}

export function createWestStreetLife({scene,map,canopies}){
  const {trees,lamps}=planWestStreets(map,canopies)
  const group=new T.Group();group.name='Puxi · plane avenues and lanterns';scene.add(group)
  const poses=new Map()
  for(const {x,y,height:h,angle,type} of trees){
    const pose=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(h,h,h)).setPosition(x,0,-y)
    if(!poses.has(String(type)))poses.set(String(type),[])
    poses.get(String(type)).push(pose)
  }
  const updateTrees=createTrees(group,poses)
  const atlas=group.children.find(m=>m.material.map)?.material.map
  if(atlas){planeBark(atlas.image);atlas.needsUpdate=true}
  function batch(name,geo,material){
    const mesh=new T.InstancedMesh(geo,material,lamps.length)
    mesh.name=name
    lamps.forEach(({x,y,angle},i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(angle).setPosition(x,0,-y)))
    group.add(mesh)
    return mesh
  }
  const bronze=new T.MeshLambertMaterial({color:0x374743})
  const near=batch('Cast bronze',lantern(),bronze)
  const distant=batch('Distant post',mergeGeometries([
    new T.CylinderGeometry(.07,.11,5.35,4,1,true).translate(0,2.675,0),
    new T.BoxGeometry(1.58,.14,.21).translate(.73,5.18,0)
  ]),bronze)
  const previous=new T.Vector3(Infinity,Infinity,Infinity)
  for(const m of [near,distant]){
    m.computeBoundingSphere()
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  const pose=new T.Matrix4()
  function updatePosts(eye){
    if(previous.distanceToSquared(eye)<36)return
    previous.copy(eye)
    near.count=distant.count=0
    for(const {x,y,angle} of lamps){
      const m=(x-eye.x)**2+(y+eye.z)**2+(eye.y-4)**2<175**2?near:distant
      m.setMatrixAt(m.count++,pose.makeRotationY(angle).setPosition(x,0,-y))
    }
    for(const m of [near,distant]){
      m.visible=m.count>0
      m.instanceMatrix.needsUpdate=true
    }
  }
  const opal=new T.MeshBasicMaterial()
  batch('Puxi · opal glass',new T.CylinderGeometry(.285,.183,.33,10).translate(1.3,4.94,0),opal)
  const level={value:0}
  // One instanced pass for the depth-tested soft aureoles; one for street pools.
  function glow(halo){
    const mat=new T.ShaderMaterial({
      uniforms:{level},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        varying vec2 q;
        varying float fade;
        void main(){
          q=uv*2.-1.;
          vec4 p=modelViewMatrix*instanceMatrix*vec4(1.3,4.94,0.,1.);
          float d=length(p.xyz);
          fade=1.-smoothstep(220.,1800.,d);
          ${halo?`p.xyz-=normalize(p.xyz)*.38;
            p.xy+=position.xy*(3.25+min(14.,d*.022));`:
            `p=modelViewMatrix*instanceMatrix*vec4(2.65+position.x*8.,.152,position.y*11.,1.);`}
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        uniform float level;
        varying vec2 q;
        varying float fade;
        void main(){
          float r=dot(q,q);
          float f=${halo?'exp(-8.*r)*.25+exp(-90.*r)*.68':'pow(max(0.,1.-r),3.)*.19'};
          gl_FragColor=vec4(1.,.71,.39,f*level*fade);
        }`,
      side:halo?T.FrontSide:T.BackSide
    })
    return batch(halo?'Puxi · aureole':'Puxi · paving pool',new T.PlaneGeometry(),mat)
  }
  const halo=glow(true),pool=glow(false)
  const stats={trees:trees.length,lamps:lamps.length,lod:updateTrees.stats,night:0}
  group.userData.streetLife=stats
  function update(camera,night){
    updateTrees(camera)
    updatePosts(camera.position)
    stats.nearPosts=near.count
    stats.night=level.value=T.MathUtils.clamp(night,0,1)
    halo.visible=pool.visible=level.value>.001
    opal.color.set(0xffe1ac).multiplyScalar(.37+4*level.value)
  }
  return {group,stats,update}
}
