import {nearNewPortal} from './metro-access-layout.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {poly} from '../bund/map.js'
import west from '../bund/data/bund-osm.json' with {type:'json'}
import {twoBanks} from './waterfront.js'
import {contains,createGround} from './geography.js'
import {createTrees} from './trees.js'

const previousEdge=-1897.6675
const squareGreen=new Set(['w137191767','w160964954','w160964956','w160895400'])
const ahead=p=>p[0]+twoBanks.dx<previousEdge+.05
const world=([x,z])=>[x+twoBanks.dx,twoBanks.dy-z]
const color=(row,i)=>new T.Color((row.name?.includes('公园')?[0x71854f,0x7f915c,0x79894f]:[0x829154,0x8b9a5e,0x80925c])[i%3])
export function chooseInlandParks(source=west){
  return (source.greenery??[]).filter(g=>!squareGreen.has(g.id)&&g.rings[0].length>=4&&g.rings[0].every(ahead))
}
export function addInlandPlaces(map){
  const named=new Map([
    ['w137191767',{name:'世纪广场',xy:[-2421.4,-24.4],aliases:['南京路世纪广场','Century Square','shijiguangchang']}],
    ['w39763744',{name:'人民公园',xy:[-3000,-303],aliases:["People’s Park","People's Park",'renmingongyuan']}]
  ])
  map.places=(west.greenery??[]).filter(a=>named.has(a.id)).map(a=>{
    const outline=a.rings[0].map(world)
    return {id:a.id,outline,holes:a.rings.slice(1).map(r=>r.map(world)),...named.get(a.id)}
  })
  return map
}
export function createInlandParks(scene,map){
  const root=new T.Group()
  root.name='浦西西拓 · 公共绿地和人行路径'
  const patches=chooseInlandParks(), posed=new Map(), pieces=[]
  const navigation=createGround(map)
  let seed=8529
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const index=new Map()
  const key=(x,y)=>Math.floor(x/28)+':'+Math.floor(y/28)
  for(const road of map.roads){
    for(let i=1;i<road.points.length;i++){
      const [x,y]=road.points[i-1],[u,v]=road.points[i]
      if(Math.min(x,u)>previousEdge)continue
      const dx=u-x,dy=v-y,margin=road.width*.5+3
      const edge={x,y,dx,dy,d:1/(dx*dx+dy*dy||1),margin}
      for(let a=Math.floor((Math.min(x,u)-margin)/28);a<=Math.floor((Math.max(x,u)+margin)/28);a++)
        for(let b=Math.floor((Math.min(y,v)-margin)/28);b<=Math.floor((Math.max(y,v)+margin)/28);b++){
          const k=a+':'+b
          if(!index.has(k))index.set(k,[])
          index.get(k).push(edge)
        }
    }
  }
  const nearRoad=(x,y)=>(index.get(key(x,y))??[]).some(p=>{
    const a=x-p.x,b=y-p.y,t=Math.min(1,Math.max(0,(p.dx*a+p.dy*b)*p.d))
    return Math.hypot(a-t*p.dx,b-t*p.dy)<p.margin
  })
  const occupied=new Set()
  let trees=0
  for(const [i,row] of patches.entries()){
    const g=poly(row.rings).translate(twoBanks.dx,.022,-twoBanks.dy)
    const pos=g.getAttribute('position'), rgb=[]
    const c=color(row,i)
    for(let j=0;j<pos.count;j++){
      const k=.98+.039*Math.sin(pos.getX(j)*.083+pos.getZ(j)*.161)
      rgb.push(c.r*k,c.g*k,c.b*k)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    pieces.push(g)
    const [border,...holes]=row.rings.map(r=>r.map(world))
    const xd=border.map(p=>p[0]), yd=border.map(p=>p[1])
    const extent=[Math.min(...xd),Math.min(...yd),Math.max(...xd),Math.max(...yd)]
    if((extent[2]-extent[0])*(extent[3]-extent[1])<850)continue
    for(let x=extent[0]+4;x<extent[2]-4;x+=10.5){
      for(let y=extent[1]+4;y<extent[3]-4;y+=10.5){
        const u=x+(rand()-.5)*4,v=y+(rand()-.5)*4,k=Math.floor(u/8)+':'+Math.floor(v/8)
        if(trees>=220||occupied.has(k)||!navigation.walkable(u,v)||nearRoad(u,v)||
          ![[0,0],[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]].every(([a,b])=>contains(border,u+a,v+b)&&!holes.some(h=>contains(h,u+a,v+b))))continue
        const scale=6.1+rand()*4.7,type=rand()<.62?'1':'3'
        const mat=new T.Matrix4().makeRotationY(rand()*Math.PI*2).scale(new T.Vector3(scale,scale,scale)).setPosition(u,.027,-v)
        if(!posed.has(type))posed.set(type,[])
        posed.get(type).push(mat);trees++;occupied.add(k)
      }
    }
  }
  // Filter after generation to preserve the PRNG stream elsewhere.
  for(const [id,treesInPatch] of posed){
    const keep=treesInPatch.filter(m=>!nearNewPortal(m.elements[12],-m.elements[14],4.7))
    trees-=treesInPatch.length-keep.length
    if(keep.length)posed.set(id,keep)
    else posed.delete(id)
  }
  if(pieces.length){
    const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.96}))
    pieces.forEach(g=>g.dispose())
    mesh.name='Puxi · mapped park ground';mesh.receiveShadow=true;root.add(mesh)
  }
  scene.add(root)
  return {root,update:posed.size?createTrees(root,posed):()=>{},stats:{patches:patches.length,trees}}
}
