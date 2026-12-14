import {airportPaths} from './airport-paths.js'
import * as T from 'three'
import {duration, replayAt} from './air-replay.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const MAX_AGE=35, MAX_RANGE=30000, LIMIT=24
const toRad=Math.PI/180, knot=1852/3600, foot=.3048
const valid=Number.isFinite
const altitude=v=>valid(v)&&v>200&&v<=50000

// Flight positions refer to observation time, not the map's lighting clock.
// North corresponds to -Z and track is clockwise from true north.
export function projectFlight(a,map,observed,now=Date.now()) {
  if(!a||![observed,now,a.seen_pos,a.lat,a.lon,a.gs,a.track].every(valid)||
    a.seen_pos<0||a.track<0||a.track>=360||a.gs<=50||a.gs>720||a.alt_baro==='ground')return null
  const age=(now-observed)/1000+a.seen_pos
  if(age>MAX_AGE||age< -2)return null
  const geom=altitude(a.alt_geom)
  if(!geom&&!altitude(a.alt_baro))return null
  const [lon,lat]=map.origin,[mx,my]=map.meters_per_degree
  const t=Math.max(0,age),course=a.track*toRad
  const speed=a.gs*knot,rate=geom?a.geom_rate:a.baro_rate
  const climb=valid(rate)&&Math.abs(rate)<=6000?rate*foot/60:0
  const x=(a.lon-lon)*mx+Math.sin(course)*speed*t
  const z=-(a.lat-lat)*my-Math.cos(course)*speed*t
  const y=(geom?a.alt_geom:a.alt_baro)*foot+climb*t
  if(y<60||Math.hypot(x,z)>MAX_RANGE)return null
  return {x,y,z,age:t,geom,course,speed,climb,track:a.track,large:a.category==='A5'}
}

// A generic 38 m airliner, nose toward -Z. A single opaque batch includes
// the swept wings, stabilisers, twin nacelles, paint and cabin window stripe.
function airliner(){
  const parts=[]
  function add(g,paint){
    const b=g.index?g.toNonIndexed():g
    b.deleteAttribute('uv')
    const c=new T.Color(paint),rgb=new Float32Array(b.attributes.position.count*3)
    for(let j=0;j<rgb.length;j+=3)c.toArray(rgb,j)
    b.setAttribute('color',new T.BufferAttribute(rgb,3))
    parts.push(b)
  }
  function panel(a,b,c,d,color){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...c,...d,...a],3))
    g.computeVertexNormals();add(g,color)
  }
  const enamel=0xe3eaf0,blue=0x165682,metal=0x9daebc
  const points=[[-19,.04],[-18.4,1],[-16,1.8],[-14,1.95],[10,1.95],[15,1.2],[19,.28],[19.2,0]]
  add(new T.LatheGeometry(points.map(([z,r])=>new T.Vector2(r,z)),12).rotateX(Math.PI/2),enamel)
  for(const s of [-1,1]){
    panel([s,-.52,-5],[s*17,-.12,4.8],[s*17,.04,6.15],[s,-.28,3.75],metal)
    panel([s*17,-.12,4.8],[s*17.8,1.15,5.65],[s*17.8,1.1,6.2],[s*17,.04,6.15],blue)
    panel([s,.62,12.1],[s*6.5,.89,16.8],[s*6.5,.9,18],[s,.64,16.2],metal)
    add(new T.CylinderGeometry(.95,1.19,4.05,12).rotateX(Math.PI/2).translate(5.7*s,-1.36,-2.05),enamel)
    add(new T.CircleGeometry(.92,12).translate(5.7*s,-1.36,-4.09),0x183146)
    add(new T.BoxGeometry(.09,.39,21).translate(1.89*s,.47,-1.7),blue)
  }
  panel([0,.6,9],[0,7.3,15.4],[0,7.32,17.5],[0,.35,18],blue)
  const g=mergeGeometries(parts)
  for(const p of parts)p.dispose()
  return g
}

export function createAirTraffic(scene,map,label,request=fetch,clock=Date.now) {
  const stats={enabled:false,mode:'off',status:'off',count:0,geom:0,baro:0,observed:null,age:null,nearest:null}
  const stage=new T.Group()
  stage.name='Civil air traffic · ADS-B'
  stage.visible=false
  scene.add(stage)
  let replayStart=null,ambient=null,epoch=0
  let mesh,marks,requesting=null,next=0,snapshot=null,shown='',nearest=null
  const obj=new T.Object3D(),target=new T.Vector3(),relative=new T.Vector3()
  function init(){
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.57,fog:false})
    mesh=new T.InstancedMesh(airliner(),mat,LIMIT)
    mesh.name='Airliners · ground track'
    mesh.frustumCulled=false;mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Navigation lights keep distant, subpixel silhouettes legible without
    // enlarging aircraft. Ordinary depth testing lets buildings occlude them.
    const dots=new T.BufferGeometry()
    dots.setAttribute('position',new T.BufferAttribute(new Float32Array(LIMIT*3),3))
    marks=new T.Points(dots,new T.PointsMaterial({size:2.1,sizeAttenuation:false,
      transparent:true,depthWrite:false,fog:false,color:0xffedb8}))
    marks.frustumCulled=false;marks.name='Airliner lights'
    stage.add(mesh,marks)
  }
  function status(key){
    stats.status=key
    const age=stats.age===null?'':' · 快照 '+stats.age+' 秒前'
    const closest=stats.nearest
    const text={
      runways:'机场航路',off:'关闭',loading:'读取附近民航航迹…',unavailable:'航迹服务不可用',
      empty:'附近暂无民航观测'+age,stale:'航迹过期，已隐藏'+age,limit:'航迹服务暂时限流',
      replay:closest?'回放 09.13 '+new Date(stats.observed+28800000).toISOString().slice(11,19)
        +' · 几何高度 '+Math.round(closest.y)+' m · 航迹 '+Math.round(closest.track)+'°':'历史回放',
      live:closest?stats.count+' 架 · 最近'+(closest.geom?'几何':'气压')+'高度 '+Math.round(closest.y)+' m · 航迹 '+Math.round(closest.track)+'° · '+Math.floor(closest.age)+' 秒前观测，位置推算':''
    }[key]
    const caption=stats.mode==='runways'?'机场航路':text
    if(label&&shown!==caption)label.textContent=shown=caption
  }
  function clear(){
    stage.visible=false;nearest=null;stats.nearest=null
    stats.count=stats.geom=stats.baro=0
  }
  async function refresh(){
    if(!stats.enabled||requesting)return
    const ctrl=new AbortController()
    requesting=ctrl
    const timer=setTimeout(()=>ctrl.abort(),10000)
    next=clock()+30000
    try{
      const res=await request('/api/flights',{signal:ctrl.signal,credentials:'omit',cache:'no-store'})
      if(!stats.enabled||requesting!==ctrl)return
      if(res.status===429){
        const delay=Number(res.headers.get('Retry-After'))
        next=clock()+1000*Math.max(180,valid(delay)?delay:0)
        clear();snapshot=null;status('limit');return
      }
      if(!res.ok)throw Error('Flight source unavailable')
      const data=await res.json()
      if(!stats.enabled||requesting!==ctrl)return
      if(!Array.isArray(data?.ac)||!valid(data.now)||data.now<1e12||data.now>clock()+2000)
        throw TypeError('Missing or future ADS-B snapshot')
      snapshot=data;stats.observed=data.now
    } catch{
      if(stats.enabled&&requesting===ctrl){snapshot=null;clear();status('unavailable')}
    } finally{
      clearTimeout(timer)
      if(requesting===ctrl)requesting=null
    }
  }
  function setEnabled(enabled){
    replayStart=null
    stats.enabled=!!enabled
    stats.mode=enabled?'live':ambient?'runways':'off'
    requesting?.abort();requesting=null
    clear();snapshot=null;stats.observed=stats.age=null
    status(enabled?'loading':'off')
    if(enabled)return refresh()
  }
  function useRunways(){
    if(!ambient){ambient=airportPaths(map);epoch=clock()}
    setEnabled(false);status('runways')
  }
  function replay(){
    setEnabled(false)
    replayStart=clock();stats.mode='replay'
    stats.enabled=true
    status('replay')
  }
  function update(camera,night,mode){
    if(!stats.enabled&&!ambient)return
    const now=clock()
    const playing=replayStart!==null
    if(playing){
      if(now-replayStart>duration){setEnabled(false);return}
      snapshot=replayAt(now-replayStart)
      stats.observed=snapshot.now
    }else if(stats.enabled&&now>=next&&!requesting)void refresh()
    const sampleTime=playing?snapshot.now:now
    stats.age=playing||!snapshot?null:Math.max(0,Math.floor((now-snapshot.now)/1000))
    clear()
    let positions=[]
    let key=stats.enabled?stats.status:'runways'
    if(snapshot){
      if(stats.age>MAX_AGE)key='stale'
      else {
        positions=snapshot.ac.map(a=>projectFlight(a,map,snapshot.now,sampleTime)).filter(Boolean)
        key=positions.length?(playing?'replay':'live'):
          snapshot.ac.some(a=>a&&stats.age+a.seen_pos>MAX_AGE)?'stale':'empty'
      }
    }
    if(!positions.length&&ambient&&!playing){
      positions=ambient((now-epoch)/1000)
      stats.mode='runways'
    }else stats.mode=playing?'replay':positions.length?'live':'off'
    let distance=Infinity
    for(const p of positions){
      if(p.visible<.035)continue
      if(!mesh)init()
      target.set(p.x,p.y,p.z)
      relative.subVectors(target,camera.position)
      const range=relative.length()
      if(range<distance&&(p.visible??1)>.1){nearest=p;distance=range}
      // The scene ends at 6.75 km; rescale both centre and dimensions by the
      // same radial factor past that plane. Bearing and angular size are
      // unchanged. Never lower altitude to make a flight enter the viewport.
      const k=Math.min(1,camera.far*.92/Math.max(range,1))
      obj.position.copy(camera.position).addScaledVector(relative,k)
      obj.rotation.set(Math.atan2(p.climb,p.speed),-p.course,0,'YXZ')
      obj.scale.setScalar(k*(p.large?1.58:1)*(p.visible??1));obj.updateMatrix()
      mesh.setMatrixAt(stats.count,obj.matrix)
      marks.geometry.attributes.position.setXYZ(stats.count,obj.position.x,obj.position.y,obj.position.z)
      if(p.geom)stats.geom++;else if(!p.airport)stats.baro++
      if(++stats.count===LIMIT)break
    }
    if(!stats.count){status(key);return}
    stats.nearest=nearest
    mesh.count=stats.count;mesh.instanceMatrix.needsUpdate=true
    marks.geometry.setDrawRange(0,stats.count);marks.geometry.attributes.position.needsUpdate=true
    marks.material.opacity=.36+.63*night
    stage.visible=mode!=='atlas'
    status(key)
  }
  function look(nav,camera){
    if(!nearest)return false
    const {mode}=nav.state()
    if(mode==='atlas'||mode==='focus')nav.go('walk',{quiet:true})
    const pos=camera.position,x=nearest.x-pos.x,z=nearest.z-pos.z
    nav.look(Math.atan2(x,-z)/toRad,Math.atan2(nearest.y-pos.y,Math.hypot(x,z))/toRad)
    return true
  }
  return {stats,setEnabled,update,look,replay,useRunways,dispose(){
    setEnabled(false);stage.removeFromParent()
    for(const o of stage.children){o.geometry.dispose();o.material.dispose()}
  }}
}
