import {airportPaths} from './airport-paths.js'
import * as T from 'three'
import {duration, replayAt} from './air-replay.js'
import {airframe,dimensions} from './airframe.js'
import {createSpotter} from './air-spotter.js'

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

export function createAirTraffic(scene,map,label,request=fetch,clock=Date.now) {
  const stats={enabled:false,mode:'off',status:'off',count:0,geom:0,baro:0,observed:null,age:null,nearest:null}
  const stage=new T.Group()
  stage.name='Civil air traffic · ADS-B'
  stage.visible=false
  scene.add(stage)
  const spotter=createSpotter(stage)
  const visibleFlights=[]
  let replayStart=null,ambient=null,epoch=0
  let mesh,marks,requesting=null,next=0,snapshot=null,shown='',nearest=null
  const obj=new T.Object3D(),target=new T.Vector3(),relative=new T.Vector3()
  function init(){
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.57,fog:false})
    mesh=new T.InstancedMesh(airframe(false,false),mat,LIMIT)
    mesh.name='Airliners · ground track'
    mesh.frustumCulled=false;mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    // Navigation lights keep distant, subpixel silhouettes legible without
    // enlarging aircraft. Ordinary depth testing lets buildings occlude them.
    const dots=new T.BufferGeometry()
    for(const key of ['position','color']){
      dots.setAttribute(key,new T.BufferAttribute(new Float32Array(LIMIT*4*3),3).setUsage(T.DynamicDrawUsage))
    }
    marks=new T.Points(dots,new T.PointsMaterial({size:2.1,sizeAttenuation:false,
      transparent:true,depthWrite:false,fog:false,vertexColors:true}))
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
    stage.visible=false;nearest=null;stats.nearest=null;visibleFlights.length=0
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
    stopLook()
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
    for(const p of positions){
      if((p.visible??1)>=.035)visibleFlights.push(p)
      if(visibleFlights.length===LIMIT)break
    }
    const shot=spotter.follow(visibleFlights,stats.mode,now)
    stats.spotting=!!shot
    let distance=Infinity,instances=0,lights=0
    for(const p of visibleFlights){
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
      obj.rotation.set(Math.atan2(p.climb,p.speed),-p.course,p.bank??0,'YXZ')
      const dims=dimensions[+p.large],scale=k*(p.visible??1)
      const close=shot?.point===p
      obj.scale.setScalar(scale);obj.updateMatrix()
      if(close){
        shot.jet.material.emissiveIntensity=night*.93
        shot.jet.matrix.copy(obj.matrix);shot.jet.matrixWorldNeedsUpdate=true;shot.jet.visible=true
      }else{
        // The far silhouette shares one batch. Scale body, span and fin
        // independently; never inflate a distant plane for display.
        obj.scale.set(scale*dims.span/dimensions[0].span,scale*dims.fin/dimensions[0].fin,
          scale*dims.length/dimensions[0].length)
        obj.updateMatrix()
        mesh.setMatrixAt(instances++,obj.matrix)
        obj.scale.setScalar(scale);obj.updateMatrix()
      }
      const mark=(x,y,z,r,g,b)=>{
        target.set(x,y,z).applyMatrix4(obj.matrix)
        marks.geometry.attributes.position.setXYZ(lights,target.x,target.y,target.z)
        marks.geometry.attributes.color.setXYZ(lights++,r,g,b)
      }
      const phase=(now+380*stats.count)%1170
      const strobe=phase<55||(phase>165&&phase<220)
      const tipY=dims.width*(p.large?.74:.659),tipZ=dims.length*(p.large?.27:.242)
      if(close||range<9000){
        mark(-dims.span/2,tipY,tipZ,1,strobe?1:.015,strobe?1:.008)
        mark(dims.span/2,tipY,tipZ,strobe?1:.004,1,strobe?1:.06)
        if(phase>525&&phase<650)mark(0,-dims.width*.515,0,2,.012,.002)
      }
      mark(0,dims.width*.286,dims.length*.502,1,.95,.81)
      if(p.geom)stats.geom++;else if(!p.airport)stats.baro++
      stats.count++
    }
    if(!stats.count){status(key);return}
    stats.nearest=nearest
    mesh.count=instances;mesh.instanceMatrix.needsUpdate=true
    marks.geometry.attributes.color.needsUpdate=true
    marks.geometry.setDrawRange(0,lights);marks.geometry.attributes.position.needsUpdate=true
    marks.material.opacity=.25+.74*night
    marks.material.size=shot?3.8:1.85
    stage.visible=mode!=='atlas'
    status(key)
  }
  function look(nav,camera){
    return spotter.start(nav,camera,visibleFlights,stats.mode,clock())
  }
  function stopLook(){spotter.stop();stats.spotting=false}
  return {stats,setEnabled,update,look,replay,useRunways,stopLook,dispose(){
    setEnabled(false);stage.removeFromParent()
    for(const o of stage.children){
      o.geometry.dispose();o.material.map?.dispose();o.material.emissiveMap?.dispose();o.material.dispose();o.dispose?.()
    }
  }}
}
