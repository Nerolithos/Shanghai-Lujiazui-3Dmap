import {dimensions,detailedJet} from './airframe.js'
import {Vector3} from 'three'
import {sites} from './geography.js'

const toDegrees=180/Math.PI
const events=['pointerdown','wheel','keydown']

// Spotter's lens: choose a sightline from the current location, never move a
// flight to make it more visible. A narrowing field of view needs more depth
// precision at 4–6 km; check foreground obstructions before moving the near
// plane. An actual occluder, input or source change ends the shot.
export function createSpotter(stage){
  let shot=null
  const centre=new Vector3(), jets=[]
  function blocked(nav,eye,p){
    if(!nav.ground?.blocked)return false
    const dx=p.x-eye.x,dy=p.y-eye.y,dz=p.z-eye.z
    const self=sites[nav.state().mode]?.id
    const steps=Math.ceil(Math.hypot(dx,dz)/3)
    for(let i=1;i<steps;i++){
      const s=i/steps
      if(eye.y+s*dy>650&&dy>=0)break
      if(nav.ground.blocked(eye.x+s*dx,-eye.z-s*dz,eye.y+s*dy,self))return true
    }
    return false
  }
  function stop(){
    if(!shot)return
    for(const type of events)globalThis.removeEventListener?.(type,stop,true)
    const {camera,nav,zoom,near,mode,jet}=shot
    jet.visible=false
    const state=nav.state()
    camera.zoom=zoom
    if(state.mode===mode&&!state.local){
      if(camera.near===shot.lensNear)camera.near=near
      nav.apply?.()
    }
    camera.updateProjectionMatrix()
    shot=null
  }
  function start(nav,camera,positions,mode,now){
    stop()
    if(!positions.length||nav.state().local)return false
    if(['atlas','focus'].includes(nav.state().mode))nav.go('walk',{quiet:true})
    const eye=camera.position
    const candidates=positions.filter(p=>(p.visible??1)>.5&&p.y>eye.y)
      .sort((a,b)=>eye.distanceTo(a)-eye.distanceTo(b))
    // A brief clear gap between towers is a poor subject. Check the next
    // several seconds as well, using only the current velocity for scoring.
    const unobstructed=p=>[0,1,2,4,6,9].every(t=>!blocked(nav,eye,{
      x:p.x+Math.sin(p.course)*p.speed*t,
      y:p.y+p.climb*t,z:p.z-Math.cos(p.course)*p.speed*t
    }))
    let chosen=candidates.find(unobstructed)
    if(!chosen&&nav.go&&positions.some(p=>p.y>650)){
      // The tower is the same observation deck used for historic replay.
      // Keep the observer's ground position for the normal return shortcut.
      nav.go('tower',{quiet:true})
      chosen=positions.filter(p=>(p.visible??1)>.5&&p.y>eye.y)
        .sort((a,b)=>eye.distanceTo(a)-eye.distanceTo(b)).find(p=>!blocked(nav,eye,p))
    }
    if(!chosen)chosen=candidates.find(p=>!blocked(nav,eye,p))
    if(!chosen)return false
    const x=chosen.x-eye.x,z=chosen.z-eye.z
    nav.look(Math.atan2(x,-z)*toDegrees,Math.atan2(chosen.y-eye.y,Math.hypot(x,z))*toDegrees)
    const i=+chosen.large
    if(!jets[i]){jets[i]=detailedJet(chosen.large);stage.add(jets[i])}
    const {yaw,pitch,mode:view}=nav.state()
    shot={camera,nav,zoom:camera.zoom,near:camera.near,mode:view,source:mode,
      point:chosen,jet:jets[i],started:now,previous:now,checked:now,
      yaw,pitch,eye:eye.clone(),fov:camera.fov,lensNear:camera.near}
    for(const type of events)globalThis.addEventListener?.(type,stop,true)
    return true
  }
  function follow(positions,source,now){
    if(!shot)return
    const {camera,nav,point,jet,eye}=shot
    const state=nav.state()
    if(now-shot.started>20000||now<shot.previous||source!==shot.source||state.local||
       state.mode!==shot.mode||state.yaw!==shot.yaw||state.pitch!==shot.pitch||
       !camera.position.equals(eye)||camera.fov!==shot.fov||camera.near!==shot.lensNear)return stop()
    // No tracking identifiers are needed. For local paths use their stable
    // runway name. For live snapshots drop the shot on a discontinuity.
    const dt=(now-shot.previous)/1000
    let p,best=200+400*dt
    const x=point.x+dt*point.speed*Math.sin(point.course),z=point.z-dt*point.speed*Math.cos(point.course)
    for(const candidate of positions){
      if(candidate.airport!==point.airport||candidate.large!==point.large)continue
      const miss=Math.hypot(x-candidate.x,point.y+point.climb*dt-candidate.y,z-candidate.z)
      if(miss<best){p=candidate;best=miss}
    }
    if(!p||(p.visible??1)<.45)return stop()
    if(now-shot.checked>=160){
      if(blocked(nav,eye,p))return stop()
      shot.checked=now
    }
    shot.point=p;shot.previous=now
    const range=eye.distanceTo(p)
    const zoom=.69*Math.min(camera.aspect,1)*range*2*Math.tan(camera.fov/(2*toDegrees))/dimensions[+p.large].length
    const t=Math.min(1,(now-shot.started)/650)
    camera.zoom=shot.zoom+(Math.max(shot.zoom,zoom)-shot.zoom)*t*t*(3-2*t)
    // Keep the normal clipping range during the initial wide part of zoom.
    camera.near=shot.lensNear=Math.max(shot.near,Math.min(128*t*t,range*.1))
    camera.lookAt(centre.set(p.x,p.y,p.z));camera.updateProjectionMatrix();camera.updateMatrixWorld()
    return {point:p,jet}
  }
  return {start,follow,stop}
}
