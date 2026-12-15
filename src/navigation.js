import * as T from 'three'
import {createSkywalk} from './skywalk.js'
import { createGround, sites, origin, bundOrigin, atlasView } from './geography.js'

const radians=T.MathUtils.degToRad, clamp=T.MathUtils.clamp
const editable=el=>el?.closest?.('input,textarea,select,dialog,[contenteditable]')
const keymap=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']

export function createNavigation({canvas,camera,map,anchors,notify,changed,clearSelection,refresh}) {
  const ground=createGround(map)
  const skywalk=createSkywalk(map,ground)
  let floor=false, atStairs=false, tap=null
  const onSkywalk=()=>Boolean(floor)||atStairs
  const sitesById=new Map(map.buildings.map(b=>[b.id,b]))
  const pointer=new Map(), keys=new Set()
  const analog=new T.Vector2()
  const focus=new T.Vector3()
  const raycaster=new T.Raycaster()
  const street=new T.Plane(new T.Vector3(0,1,0),-.18)
  let walk={...origin},mode='walk',level=0,yaw=origin.bearing,pitch=origin.pitch,fov=76,distance=1000,searchTarget=null
  let previousTouch=null,showMessage=true, district=""
  const [west,south,east,north]=map.bounds
  const walkingLabel=()=>floor ? (floor.id==='waibaidu'?(floor.lane?'外白渡桥 · 桥面':'外白渡桥 · 人行步道'):floor.stairs?'步行天桥 · 楼梯':floor.id==='w48876367'?'陆家嘴环形天桥':'浦东 · 步行天桥') :
    atStairs ? '陆家嘴环形天桥 · 入口' : Math.hypot(walk.x-origin.x,walk.y-origin.y)<135 ? "上海中心 · 南广场" : walk.x< -1120 ? "外滩 · 黄浦江畔" : "陆家嘴街区"
  const veil=document.getElementById('veil')
  const mobile=()=>innerWidth<780
  const readout=()=>{
    const meta=sites[mode]
    const gate=meta?.levels[level]
    const text=meta?.text || (mode==='atlas' ? '浦江两岸 · 全景' : mode==='focus' ? searchTarget.name : walkingLabel())
    const sub=meta ? gate[0]+'  /  '+gate[1]+' m' :
      mode==='walk' ? (floor?'桥面标高  /  约 '+floor.h.toFixed(1)+' m':atStairs?'向前步行上桥':'街道漫步') : mode==='focus'?searchTarget.sub:'鸟瞰  /  约 '+(map.area_km2??4.62)+' km²'
    changed({mode,text,sub,level,levels:meta?.levels,westWalk:mode==='walk'&&walk.x< -1120,onSkywalk:mode==='walk'&&onSkywalk()})
  }
  function store() {
    if (mode==='walk')Object.assign(walk,{bearing:yaw,pitch})
  }
  function change(next,quiet=false) {
    keys.clear()
    analog.set(0,0)
    mode=next
    for(const [id,tower] of anchors)tower.visible=id!==sites[next]?.id
    if (mode!=='walk') notify('')
    if(!quiet && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      veil.getAnimations().forEach(a=>a.cancel())
      veil.animate([{opacity:.5},{opacity:0}],{duration:300,easing:'ease-out'})
    }
    camera.near=next==='walk'?.22:next==='atlas'?1.8:.65
    readout()
    apply()
    refresh?.()
    canvas.focus({preventScroll:true})
  }
  function go(next,options={}) {
    if(next==='skywalk')return skywalk.entrance?go('walk',{...skywalk.entrance,atStairs:true}):false
    if(next==='bund')return go('walk',{xy:[bundOrigin.x,bundOrigin.y],bearing:bundOrigin.bearing,lookUp:bundOrigin.pitch})
    if(!(Object.hasOwn(sites,next) || next==='walk' || next==='atlas'))return false
    if(!options.reset)store()
    clearSelection?.()
    level=options.level??0;searchTarget=null
    const meta=sites[next]
    if(next==='walk') {
      if(options.reset||options.xy){floor=false;atStairs=!!options.atStairs}
      if(options.reset)walk={...origin}
      if(options.xy) {
        floor=skywalk.bridgeSpawn?.(...options.xy)??false
        const [x,y]=floor?options.xy:skywalk.street(...options.xy)
        walk={x,y,bearing:options.bearing??yaw,pitch:options.lookUp??9}
      }
      if(!floor&&!skywalk.underpass(walk.x,walk.y))[walk.x,walk.y]=skywalk.street(walk.x,walk.y)
      district=walkingLabel()
      yaw=walk.bearing;pitch=walk.pitch;fov=mobile()?83:73
    } else if(meta) {
      if(level<0 || level>=meta.levels.length)level=0
      yaw=meta.bearing;pitch=meta.pitch;fov=mobile()?85:70
      if(options.keepAngle){yaw=options.keepAngle[0];pitch=options.keepAngle[1]}
    } else {
      const fit=atlasView(map.bounds,camera.aspect,map.buildings.filter(b=>b.height_m>270).map(b=>[...b.xy,b.height_m]))
      yaw=fit.yaw;pitch=fit.pitch;fov=fit.fov;distance=fit.distance
      focus.fromArray(fit.center)
    }
    change(next,options.quiet)
    return true
  }
  function fly(record,road=false) {
    store()
    const {xy,name}=record
    const pts=road?record.roads.flatMap(r=>r.points):record.outline
    const X=pts.map(p=>p[0]),Y=pts.map(p=>p[1])
    const width=Math.max(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y))
    const h=road?1:record.height_m
    const center=road?[(Math.max(...X)+Math.min(...X))*.5,(Math.max(...Y)+Math.min(...Y))*.5]:xy
    const target=[...center,h*.48]
    focus.set(target[0],target[2],-target[1])
    searchTarget={name:name||'未命名建筑',sub:road?'街道  /  '+record.roads.length+' 个路段':
      ((['osm_height','osm_part_height','literature','documented'].includes(record.height_source))?'模型楼高 ':'估计楼高 ')+(+h.toFixed(1))+' m',record,road}
    fov=56
    distance=clamp(Math.max(100,h*1.46,width*(mobile()?2.12:1.03)),94,4200)
    const n=record.facadeNormal
    const facing=n?Math.atan2(-n[0],-n[1])*180/Math.PI:58
    const [a,p]=ground.fittingAngle(target,distance,facing,road?68:n?18:27,road?null:record.id)
    yaw=a;pitch=-p
    change('focus')
  }
  function apply() {
    if(mode==='walk') {
      camera.position.set(walk.x,floor ? 1.65+floor.h : 1.83,-walk.y)
    } else if(sites[mode]) {
      const meta=sites[mode],building=sitesById.get(meta.id)
      // Exterior-only models have no transparent interiors. At a deck, hide
      // only the enclosing facade. Orbit the sight line around the actual
      // tower axis without shifting the river, neighboring towers or roads.
      const [x,y]=building.xy
      const standoff={tower:19,swfc:4,jinmao:13,pearl:4.3}[mode]
      camera.position.set(x+Math.sin(radians(yaw))*standoff,meta.levels[level][1],-y-Math.cos(radians(yaw))*standoff)
    } else {
      const d=distance*Math.cos(radians(pitch))
      camera.position.set(focus.x-d*Math.sin(radians(yaw)),focus.y-distance*Math.sin(radians(pitch)),focus.z+d*Math.cos(radians(yaw)))
    }
    camera.rotation.set(radians(pitch),-radians(yaw),0,'YXZ')
    camera.fov=fov
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  const orbit=()=> mode==='focus'||mode==='atlas'
  function zoom(n){
    if(orbit())distance=clamp(distance*Math.exp(n),38,5350)
    else fov=clamp(fov*Math.exp(n*.63),28,94)
    apply()
  }
  function turn(dx,dy) {
    const sensitivity=fov/Math.min(innerHeight,800)
    yaw+=(orbit()?-1:1)*dx*sensitivity
    pitch=clamp(pitch-dy*sensitivity,orbit()?-89:-86,orbit()?-8:87)
    apply()
  }
  function pan(dx,dy) {
    if(!orbit())return
    const k=distance*Math.tan(radians(fov)*.5)*2/Math.max(innerHeight,200)
    const u=Math.cos(radians(yaw)),v=Math.sin(radians(yaw))
    focus.x=clamp(focus.x+(-u*dx+v*dy)*k,west,east)
    focus.z=clamp(focus.z+(-v*dx-u*dy)*k,-north,-south)
    apply()
  }
  function toGround(x,y) {
    go('walk',{xy:[x,y],bearing:yaw})
  }
  function clickMap(evt) {
    const bounds=canvas.getBoundingClientRect()
    const uv=new T.Vector2(2*(evt.clientX-bounds.left)/bounds.width-1,1-2*(evt.clientY-bounds.top)/bounds.height)
    raycaster.setFromCamera(uv,camera)
    const p=raycaster.ray.intersectPlane(street,new T.Vector3())
    if(!p||!ground.covered(p.x,-p.z))return
    if(skywalk.bridgeSpawn?.(p.x,-p.z))return toGround(p.x,-p.z)
    const [x,y]=skywalk.street(p.x,-p.z)
    if(Math.hypot(x-p.x,y+p.z)>.85)notify('已落在最近可步行街面',2000)
    toGround(x,y)
  }
  function touch() {
    const [a,b]=pointer.values()
    return b?[(a[0]+b[0])*.5,(a[1]+b[1])*.5,Math.hypot(a[0]-b[0],a[1]-b[1])]:null
  }
  canvas.addEventListener('pointerdown',e=>{
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId)
    pointer.set(e.pointerId,[e.clientX,e.clientY])
    tap=mode==='atlas'&&pointer.size===1&&e.isPrimary&&e.button===0&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey
      ?{id:e.pointerId,x:e.clientX,y:e.clientY,tolerance:e.pointerType==='touch'?9:4}:null
    if(pointer.size===2)previousTouch=touch()
  })
  canvas.addEventListener('pointermove',e=>{
    const last=pointer.get(e.pointerId)
    if(!last)return
    if(tap&&tap.id===e.pointerId){
      if(Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=tap.tolerance)return
      tap=null
    }
    pointer.set(e.pointerId,[e.clientX,e.clientY])
    if(pointer.size===2) {
      const next=touch()
      if(previousTouch) {
        pan(next[0]-previousTouch[0],next[1]-previousTouch[1])
        zoom(clamp(Math.log(Math.max(1,previousTouch[2])/Math.max(1,next[2])),-.4,.4))
      }
      previousTouch=next
    }else if(pointer.size===1){
      const dx=e.clientX-last[0],dy=e.clientY-last[1]
      if(orbit()&&(e.buttons===2||e.buttons===4||e.shiftKey))pan(dx,dy)
      else turn(dx,dy)
    }
  })
  for(const event of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(event,e=>{
    const select=event==='pointerup'&&mode==='atlas'&&tap?.id===e.pointerId&&
      Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=tap.tolerance
    pointer.delete(e.pointerId);previousTouch=null;tap=null
    if(select)clickMap(e)
  })
  canvas.addEventListener('dblclick',e=>{if(mode==='focus')clickMap(e)})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();tap=null;zoom(clamp(e.deltaY*(e.deltaMode===1?.032:.0016),-.3,.3))
  },{passive:false})
  const pad=document.getElementById('touchpad'),nub=pad.firstElementChild
  function moveNub(e) {
    const r=pad.getBoundingClientRect()
    analog.set((e.clientX-r.left-r.width/2)/31,(r.top+r.height/2-e.clientY)/31).clampLength(0,1)
    nub.style.transform='translate('+analog.x*23+'px,'+(-analog.y*23)+'px)'
  }
  pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);moveNub(e)})
  pad.addEventListener('pointermove',e=>{if(pad.hasPointerCapture(e.pointerId))moveNub(e)})
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(ev,()=>{analog.set(0,0);nub.style.transform=''})
  window.addEventListener('keydown',e=>{
    if(editable(e.target)||e.altKey||e.metaKey||e.ctrlKey||!keymap.includes(e.code))return
    e.preventDefault();keys.add(e.code)
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>{keys.clear();pointer.clear();tap=null;analog.set(0,0)})
  document.addEventListener('focusin',e=>{if(editable(e.target))keys.clear()})
  function update(dt) {
    const hit=(a,b)=>+(keys.has(a)||keys.has(b))
    const dx=hit('KeyD','ArrowRight')-hit('KeyA','ArrowLeft')+analog.x
    const dz=hit('KeyW','ArrowUp')-hit('KeyS','ArrowDown')+analog.y
    if(!dx&&!dz)return
    if(mode!=='walk') {
      if(orbit())pan(-dx*dt*370,dz*dt*370)
      else turn(dx*dt*560,-dz*dt*390)
      return
    }
    const rate=(hit('ShiftLeft','ShiftRight')?10.7:4.5)*dt/Math.max(1,Math.hypot(dx,dz))
    const v=Math.sin(radians(yaw)),u=Math.cos(radians(yaw))
    const x=rate*(dz*v+dx*u),y=rate*(dz*u-dx*v)
    const n=Math.ceil(Math.hypot(x,y)/.25)
    function move(u,v){
      const next=skywalk.surface(u,v,floor)
      if(next===null)return false
      walk.x=u;walk.y=v;floor=next
      return true
    }
    for(let i=0;i<n;i++){
      if(move(walk.x+x/n,walk.y+y/n))continue
      if(x)move(walk.x+x/n,walk.y)
      if(y)move(walk.x,walk.y+y/n)
    }
    if(atStairs&&(floor||Math.hypot(walk.x-skywalk.entrance.xy[0],walk.y-skywalk.entrance.xy[1])>6))atStairs=false
    const area=walkingLabel()
    if(area!==district||floor?.stairs){district=area;readout()}
    if(showMessage){showMessage=false;notify('')}
    apply()
  }
  function reset() {
    if(mode==='focus' && searchTarget)fly(searchTarget.record,searchTarget.road)
    else go(mode,{reset:true,level})
  }
  const state=()=>({mode,level,yaw:(yaw%360+360)%360,pitch,fov,distance,
    xy:orbit()?[focus.x,-focus.z]:[camera.position.x,-camera.position.z],
    position:camera.position.toArray(),walk:[walk.x,walk.y],skywalk:floor||null})
  return {go,fly,apply,update,zoom,reset,state,toGround,ground,
    setLevel:i=>go(mode,{level:i,keepAngle:[yaw,pitch]}),
    look:(bearing,tilt)=>{yaw=bearing;pitch=clamp(tilt,-86,86);apply();refresh?.()},
    north:()=>{yaw=0;apply()}}
}
