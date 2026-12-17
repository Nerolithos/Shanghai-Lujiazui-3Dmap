import * as T from 'three'

// Measured from the source river group in assets/Lujiazui.glb.
// X east, Y height, Z south. These are model levels, not surveyed depths.
export const bankLevels=Object.freeze({grade:0,water:-4.25,bed:-5.25,bottom:-15,
  trimBottom:-13.85,trimTop:-13.43,trimOverhang:.08})
const inputs={
  ground:['UV • paver',0xcac6ba,'paver',11],
  asphalt:['UV • asphalt',0x666c70,'asphalt',16],
  path:['Ink • DCD8CB',0xdcd8cb,'paver'],
  edge:['Ink • 8C8A80',0x8c8a80,'infrastructure'],
  frame:['Ink • 3D484C',0x3d484c,'infrastructure'],
  bed:['Ink • 576864',0x576864,'infrastructure'],
  trim:['Ink • A78E6B',0xa78e6b,'infrastructure']
}
const replaceFrame=new Set([inputs.frame[0],inputs.bed[0],inputs.trim[0]])

// Reuse the decoded east-bank textures and the very same lighting path.
// A west-only offline export has no texture source, so it retains the palette
// as flat materials without requesting or embedding an extra asset.
export function bankFinish(model,light){
  const source=new Map()
  const removed=[]
  model?.traverse(o=>{
    const m=o.material
    if(!o.isMesh||!m?.name)return
    if(!source.has(m.name))source.set(m.name,m)
    if(replaceFrame.has(m.name)&&/^Huangpu[_ ]+River/.test(o.parent?.name||''))removed.push(o)
  })
  const materials={}
  for(const [kind,[label,color,style]] of Object.entries(inputs)){
    const original=source.get(label)||new T.MeshLambertMaterial({name:label,color})
    const m=light?.surface(style,original)||new T.MeshLambertMaterial({side:T.DoubleSide,map:original.map})
    m.color.copy(original.color)
    m.vertexColors=false
    m.name=label
    materials[kind]=m
  }
  function apply(mesh,kind,dx=0,dz=0){
    const metric=inputs[kind][3],p=mesh.geometry.getAttribute('position')
    mesh.material=materials[kind]
    if(metric){
      const uv=new Float32Array(p.count*2)
      for(let i=0;i<p.count;i++){
        uv[i*2]=(p.getX(i)+dx)/metric
        uv[i*2+1]=1+(p.getZ(i)+dz)/metric
      }
      mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    }
    return mesh
  }
  function extendFrame(){
    // Guard against an unexpected future GLB layout: don't overlay the same
    // plane if the old foundation cannot be identified and detached.
    if(removed.length!==replaceFrame.size)return false
    for(const mesh of removed)mesh.removeFromParent()
    return true
  }
  return {materials,apply,extendFrame}
}

export function skirt(edges,bottom,top){
  const p=[]
  for(const [[x,z],[u,v]] of edges){
    if(Math.hypot(u-x,v-z)<.001)continue
    p.push(x,bottom,z,u,bottom,v,x,top,z,u,bottom,v,u,top,v,x,top,z)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.computeVertexNormals()
  return g
}
const perimeter=([w,s,e,n])=>[[[w,-s],[e,-s]],[[e,-s],[e,-n]],[[e,-n],[w,-n]],[[w,-n],[w,-s]]]
export function mapFoundation(bounds,finish,openEast=false){
  const {bed,bottom,trimBottom,trimTop,trimOverhang}=bankLevels
  const group=new T.Group()
  group.name='Two banks · shared physical base'
  const [w,s,e,n]=bounds
  const at=(geo,name,kind,y)=>{
    const mesh=finish.apply(new T.Mesh(geo),kind)
    mesh.name=name;mesh.position.y=y
    mesh.receiveShadow=true;group.add(mesh);return mesh
  }
  const area=()=>new T.PlaneGeometry(e-w,n-s).rotateX(-Math.PI/2).translate((w+e)/2,0,-(s+n)/2)
  // Use the same mesh selector as the original seabed so the metro entry
  // subtractor keeps the underground bore clear after the map widens.
  at(area(),'- / infrastructure','bed',bed)
  at(area(),'Map foundation bottom','frame',bottom)
  at(skirt(perimeter(bounds).filter((_,i)=>!openEast||i!==1),bottom,bed),
    'Map foundation cut','frame',0)
  const b=[w-trimOverhang,s-trimOverhang,e+(openEast?0:trimOverhang),n+trimOverhang]
  at(skirt(perimeter(b).filter((_,i)=>!openEast||i!==1),trimBottom,trimTop),
    'Map foundation bronze inlay','trim',0)
  return group
}
