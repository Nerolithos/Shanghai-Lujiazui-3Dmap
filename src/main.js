import './site.css'
import * as THREE from 'three'
import { $, changed, notify, setupInterface } from './interface.js'
import { batchCity, loadCity } from './city.js'
import { createSearch } from './search.js'
import { createNavigation } from './navigation.js'
import { createLight } from './light.js'
import { createFacades } from './facades.js'
import { prepareSkywalk } from './skywalk.js'
import { addPearlDetail } from './pearl-detail.js'
import { createStreetLamps } from './street-lamps.js'
import { createViewSoftness } from './view-softness.js'

function phase(progress, text) {
  document.querySelector('progress').value = progress
  $('phase').textContent = text
}
function fail(error) {
  console.error(error)
  $('loader').hidden=false
  $('loader').classList.remove('done')
  phase(0,error.message||'无法启动三维地图')
  $('retry').hidden=false
  $('retry').onclick=()=>location.reload()
}
const frame = ()=>new Promise(resolve=>requestAnimationFrame(resolve))

async function start(){
  const canvas=$('city')
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
  if (!gl) throw new Error('请启用浏览器硬件加速或换用支持 WebGL 2 的浏览器。')
  const renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:false,antialias:true})
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.setClearColor(0xd4dde0,1)
  const scene=new THREE.Scene()
  const camera=new THREE.PerspectiveCamera(70,1,.25,6750)
  const light=createLight(scene,renderer)
  const [{map:east,model},{assembleMap,createWaterfront},{createRiverFleet},{createAirTraffic},{createFleetTemplates},{createTraffic},{createPudongLandmarks,applyPudongLandmarkHeights},{createWestStreetLife},{createDongchangSite,applyDongchangMetadata,schoolSite}]=
    await Promise.all([loadCity(phase),import('./waterfront.js'),import('./river-fleet.js'),import('./air-traffic.js'),import('./fleet-templates.js'),import('./traffic.js'),import('./pudong-landmarks.js'),import('../bund/west-street-life.js'),import('./dongchang-site.js')])
  phase(.70,'正在接合黄浦江两岸与外滩立面')
  await frame()
  const west=createWaterfront({renderScene:scene,light})
  const eastBuildings=applyDongchangMetadata(applyPudongLandmarkHeights(east.buildings))
  const map=assembleMap({...east,buildings:eastBuildings},west)
  $('download-data').href=URL.createObjectURL(new Blob([JSON.stringify(map)],{type:'application/json'}))
  light.setMap(map)
  const westStreet=createWestStreetLife({scene,map,canopies:west.canopies})
  const traffic=createTraffic(THREE,scene,map,model,createFleetTemplates())
  const fleet=createRiverFleet(scene,model,map)
  const air=createAirTraffic(scene,map,$('air-status'))
  prepareSkywalk(model,map)
  const streetLamps=createStreetLamps(scene,model)
  const pudong=createPudongLandmarks(eastBuildings)
  const school=createDongchangSite(eastBuildings)
  scene.add(pudong.root,school.group)
  const replaced=new Set([...pudong.replaced,...school.replaced])
  const canopies=new Map([...west.canopies,...school.group.canopies||[]])
  const city=batchCity(scene,model,light,canopies,replaced)
  const {buildingNodes,anchors}=city
  for(const [id,anchor] of pudong.viewAnchors){
    if(anchor.userData.overlay&&anchors.has(id))anchor.add(anchors.get(id))
    anchors.set(id,anchor)
  }
  const pearlSource=buildingNodes.get('w40778038')
  const pearl=addPearlDetail(anchors.get('w40778038'),pearlSource)
  // Selection operates on the retained source object, not the render batches.
  const pearlPick=pearl.skin.clone(true)
  pearlPick.applyMatrix4(pearlSource.matrixWorld.clone().invert())
  pearlSource.add(pearlPick)
  pearlSource.updateMatrixWorld(true)
  west.registerSelections(buildingNodes)
  for(const [id,pick] of pudong.selections)buildingNodes.set(id,pick)
  buildingNodes.set(schoolSite.id,school.selection)
  if(school.group.annexe)buildingNodes.set(schoolSite.annex,school.group.annexe)
  const facades=createFacades({scene,map,buildingNodes,exclude:replaced})
  let search
  const nav=createNavigation({canvas,camera,map,anchors,notify,changed,refresh:light.refresh,
    clearSelection:()=>search?.clearSelection()})
  search=createSearch({THREE,scene,camera,map,buildingNodes,ground:nav.ground,
    focusBuilding:b=>nav.fly(b),focusRoad:r=>nav.fly(r,true),
    clearFocus:()=>{},container:$('search')})
  const softness=createViewSoftness(renderer)
  const controls=setupInterface({map,nav,search,light,traffic,softness,
    warmSoftness:()=>softness.warm(scene,camera)})
  const airLook=$('air-look'),airReplay=$('air-replay'), airLive=$('air-traffic')
  const runwayMode=()=>air.useRunways ? air.useRunways() : air.setEnabled(false)
  airLive.onchange=e=>e.target.checked?air.setEnabled(true):runwayMode()
  runwayMode()
  airReplay.onclick=async()=>{
    if(air.stats.status==='replay'){
      runwayMode();return
    }
    airLive.checked=false
    if(!air.replay)return
    await air.replay()
    nav.go('tower')
    for(let i=0;i<3;i++)nav.zoom(-.28)
    air.update(camera,light.night(),nav.state().mode)
    air.look?.(nav,camera)
  }
  $('river-traffic').onchange=e=>fleet.setEnabled?.(e.target.checked)
  airLook.onclick=()=>{
    if(!air.look?.(nav,camera))notify('当前没有可查看的民航航迹',2700)
  }
  let quality=1,active=true
  function resize(){
    const w=canvas.clientWidth, h=Math.max(1,canvas.clientHeight)
    const dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2650000/(w*h)))
    renderer.setPixelRatio(Math.max(.55,dpr*quality))
    renderer.setSize(w,h,false)
    camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize',resize)
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();active=false;fail(new Error('图形上下文被浏览器释放，请点击重新加载。'))
  })
  phase(.85,'正在准备黄浦江畔的光影')
  nav.go('walk',{quiet:true})
  let count=0,elapsed=0,last=0,mark=0,fps=0,steps=0,slowWindows=0
  function draw(time) {
    const dt=last?Math.min(.10,(time-last)*.001):1/60
    last=time;elapsed+=dt
    nav.update(dt)
    controls.tick(dt)
    const {mode}=nav.state()
    light.update(camera,mode,elapsed)
    pearl.update(light.night(),controls.getTime())
    pudong.update(light.night(),controls.getTime())
    school.group.userData.setNight?.(light.night())
    streetLamps.update(light.night())
    westStreet.update(camera,light.night())
    traffic.update(dt,light.night(),camera)
    fleet.update(dt,light.night())
    air.update(camera,light.night(),mode)
    const hideAirLook=!air.stats.count
    if(airLook.hidden!==hideAirLook)airLook.hidden=hideAirLook
    const replaying=String(air.stats.status==='replay')
    if(airReplay.getAttribute('aria-pressed')!==replaying)airReplay.setAttribute('aria-pressed',replaying)
    city.updateTrees(camera)
    facades.update(camera,light.night(),mode,controls.getTime())
    search.update(dt)
    softness.render(scene,camera,mode,dt)
    count++;steps++
    if(!mark)mark=time
    if(time-mark>1600){
      fps=steps*1000/(time-mark);steps=0;mark=time
      // The first weather/lens render may compile new shaders. Only reduce
      // resolution for sustained low throughput, not a single setup spike.
      slowWindows=fps<21 ? slowWindows+1 : 0
      if(count>14 && slowWindows>=2 && quality>.68 && !document.hidden) {
        quality*=.86;slowWindows=0;resize()
      }
    }
  }
  function loop(time) {
    if(!active)return
    if(!document.hidden)draw(time)
    requestAnimationFrame(loop)
  }
  await frame()
  draw(performance.now())
  phase(.98,'上海中心 · 南广场')
  await frame()
  $('loader').classList.add('done')
  setTimeout(()=>$('loader').hidden=true,520)
  notify(matchMedia('(pointer:coarse)').matches?'左侧摇杆行走 · 拖动环顾':'拖动环顾 · WASD 行走 · Shift 加速',5500)
  const get=()=>({...nav.state(),time:controls.getTime(),night:light.night(),fps,
    frames:count,quality,draws:softness.stats.draws,triangles:softness.stats.triangles,
    weather:light.weatherState?.(),softness:{...softness.stats},
    assets:{...city.report,buildings:buildingNodes.size,anchors:anchors.size,waterfront:west.stats,pudong:pudong.stats},
    street:{trees:{...city.updateTrees.stats},facades:{...facades.stats},west:{...westStreet.stats}},
    traffic:traffic.stats, air:{...air.stats}, fleet:{...fleet.stats}, lamps:{count:streetLamps.count, lit:streetLamps.group.visible}, selection:search.getSelection()?.name || null})
  if(new URL(location.href).searchParams.has('qa')){
    window.__ljz={state:get,go:nav.go,setTime:controls.setTime,setWeather:controls.setWeather,setSoftness:controls.setSoftness,search,nav,renderer,scene,camera,facades,trees:city.updateTrees,map,air,fleet,traffic}
  }
  $('app').dataset.ready='true'
  requestAnimationFrame(loop)
}

start().catch(fail)
