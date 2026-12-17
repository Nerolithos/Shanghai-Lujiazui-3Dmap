import {minimapProjection} from './minimap-projection.js'
import {sites} from './geography.js'
import {sunPosition} from './light.js'
import {stations as metroStops,tracks as metroTracks,lines as metroLines} from './metro-route.js'
export const $=id=>document.getElementById(id)
const symbols={
  weather:'M3 15a4 4 0 0 1 4-4h1a5 5 0 0 1 9.5 1.5A3.5 3.5 0 1 1 18.5 19H7a4 4 0 0 1-4-4ZM8 3v2M3.3 6.1l1.4 1.4M13 5l-1.4 1.4',
  layers:'M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.6 2.6Q12 12.6 12 14M12 17v.1',
  full:'M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5',
  close:'M5 5 19 19M5 19 19 5',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  reset:'M3 10a9 9 0 1 1 2.3 8M3 4v6h6',
  play:'M7 4v16l13-8Z',pause:'M8 5v14M16 5v14',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2M1 12h2M12 21v2M21 12h2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon:'M20 15A9 9 0 1 1 9 3a9 9 0 0 0 11 12Z',
  walk:'M15 4a1.9 1.9 0 1 1-3.8 0A1.9 1.9 0 1 1 15 4ZM4 12l3-4 5-1 3 4 5 1M12 7l-2 7 4 2 2 6M10 14l-2 5-5 2',
  skywalk:'M3 20h3v-4h4v-4h4V8h7M4 10h4m1-4h10m1 2v12M3 20h18',
  bund:'M2 21h20M5 21v-9h14v9M4 12l8-4 8 4M10 8V5h4v3M9 14v5m3-5v5m3-5v5',
  atlas:'M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3V7Zm6-3v13m6-10v13'
}
const icons={
  tower:'M7 22 9 2q2.8 2 6.2 2 1.6 7 1.8 18zM9 3q5.6 9.2 4.5 19M7 22h10',
  swfc:'M7 22 8 3h8l1 19M9.5 5h5l-1 4h-3ZM8 10l6 12M5 22h14',
  jinmao:'M5 22h14M6 22v-6h1v-3h1v-3h1V7h1V5h4v2h1v3h1v3h1v3h1v6M12 5V1M9 10h6M8 13h8M7 16h10M10 16v6M14 16v6',
  pearl:'M12 1v4M12 10v3M12 19v3M9.5 7.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0ZM8.5 16a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0ZM10 19l-3 3m7-3 3 3M6 22h12'
}
function svg(k) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(icons[k]?1.05:1.7)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+(symbols[k]||icons[k])+'"/></svg>'
}
for(const i of document.querySelectorAll('[data-icon]'))i.innerHTML=svg(i.dataset.icon)
let hiding=0
export function notify(text,ms=4400) {
  clearTimeout(hiding)
  if(!text){$('hint').classList.remove('show');return}
  $('hint').textContent=text
  $('hint').classList.add('show')
  hiding=setTimeout(()=>$('hint').classList.remove('show'),ms)
}

export function changed({mode,text,sub,level,levels,westWalk,onSkywalk}) {
  $('app').dataset.view=mode
  $('kicker').textContent=sub;$('place').textContent=text
  for(const b of document.querySelectorAll('[data-go]'))b.setAttribute('aria-pressed',b.dataset.go===(westWalk?"bund":onSkywalk?"skywalk":mode))
  const switcher=$('level-switch')
  switcher.hidden=!(levels?.length>1)
  switcher.innerHTML=switcher.hidden?'':levels.map(([name,h],i)=>'<button data-level="'+i+'" aria-pressed="'+(i===level)+'" title="'+name+' · '+h+' m">'+name.split(' ')[0]+'</button>').join('')
}

function makeMap(map,nav) {
  const el=$('mini')
  const {width:W,height:H,X,Y,at}=minimapProjection(map.bounds)
  el.width=W;el.height=H
  const ctx=el.getContext('2d')
  const base=document.createElement('canvas');base.width=W;base.height=H
  const g=base.getContext('2d')
  function path(p) {
    g.beginPath();g.moveTo(X(p[0][0]),Y(p[0][1]))
    for(const pt of p.slice(1))g.lineTo(X(pt[0]),Y(pt[1]))
  }
  g.fillStyle='#c9d2cd';g.fillRect(0,0,W,H)
  for(const r of map.domain||[]){path(r.outline);g.fillStyle='#e2e0d1';g.fill()}
  for(const l of map.land) {
    if(['grass','park','forest','garden','wood'].includes(l.class)){
      path(l.outline);g.fillStyle='#a6c6a3';g.fill()
    }
  }
  for(const w of map.water) {path(w.outline);g.fillStyle='#84b2bb';g.fill()}
  for(const b of map.buildings){path(b.outline);g.fillStyle='#c0bfb5';g.fill()}
  for(const r of map.roads) {
    if(r.walk)continue
    path(r.points);g.strokeStyle='#fffdf2';g.lineWidth=Math.max(.53,r.width*.185);g.stroke()
  }
  for(const s of Object.values(sites)){
    const [x,y]=map.buildings.find(i=>i.id===s.id).xy
    g.beginPath();g.arc(X(x),Y(y),4,0,2*Math.PI)
    g.fillStyle='#50635c';g.fill();g.strokeStyle='#fbf9ef';g.lineWidth=1;g.stroke()
  }
  const rail=document.createElement('canvas');rail.width=W;rail.height=H
  const rg=rail.getContext('2d')
  for(const def of Object.values(metroLines)){
    rg.lineJoin='round';rg.lineCap='round'
    for(let i=0;i<def.stops.length-1;i++){
      const leg=metroTracks.find(t=>t.from===def.stops[i]&&t.to===def.stops[i+1])
      rg.beginPath()
      leg.path.forEach(([x,y],j)=>j?rg.lineTo(X(x),Y(y)):rg.moveTo(X(x),Y(y)))
      rg.setLineDash([]);rg.strokeStyle='#fffdf4';rg.lineWidth=5.4;rg.stroke()
      rg.setLineDash([7,3.8]);rg.strokeStyle=def.color;rg.lineWidth=3.3;rg.stroke()
    }
  }
  rg.setLineDash([])
  // A station entrance may be a block away from the platform. Mark the
  // actual stops on the rail traces; a fine leader points to the street door.
  for(const a of metroStops){
    const order=metroLines[a.line].stops, i=order.indexOf(a.i)
    const leg=metroTracks.find(t=>i===0?t.from===a.i&&t.to===order[1]:t.from===order[i-1]&&t.to===a.i)
    const [east,north]=i===0?leg.path[0]:leg.path.at(-1)
    const x=X(east),y=Y(north),u=X(a.x),v=Y(a.y)
    if(Math.hypot(u-x,v-y)>8){
      rg.beginPath();rg.moveTo(x,y);rg.lineTo(u,v)
      rg.strokeStyle='#415b56aa';rg.lineWidth=1.25;rg.stroke()
      rg.fillStyle='#fffdf4';rg.fillRect(u-2.6,v-2.6,5.2,5.2)
      rg.fillStyle=a.color;rg.fillRect(u-1.8,v-1.8,3.6,3.6)
    }
    rg.beginPath();rg.arc(x,y,4.5,0,Math.PI*2)
    rg.fillStyle=a.color;rg.fill()
    rg.lineWidth=1.35;rg.strokeStyle='#fffdf4';rg.stroke()
  }
  el.onclick=e=>{
    const r=el.getBoundingClientRect()
    nav.toGround(...at((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height))
  }
  let prior=''
  return () => {
    const {yaw,xy:[x,y],mode,local}=nav.state()
    const railVisible=mode==='atlas'||local
    const key=[x.toFixed(1),y.toFixed(1),yaw.toFixed(1),railVisible,$('inset').hidden].join(',')
    if(prior===key)return
    prior=key
    $('needle').style.transform='rotate('+(-yaw)+'deg)'
    if ($('inset').hidden)return
    ctx.drawImage(base,0,0)
    if(railVisible)ctx.drawImage(rail,0,0)
    ctx.save();ctx.translate(X(x),Y(y))
    ctx.rotate(yaw*Math.PI/180)
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,61,-2.17,-.98);ctx.closePath()
    const grd=ctx.createLinearGradient(0,0,0,-54);grd.addColorStop(0,'#0e756eb7');grd.addColorStop(1,'#0e756e00')
    ctx.fillStyle=grd;ctx.fill()
    ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,10);ctx.lineTo(0,5);ctx.lineTo(-10,10);ctx.closePath()
    ctx.lineWidth=3.7;ctx.lineJoin='round';ctx.strokeStyle='white';ctx.stroke();ctx.fillStyle='#007563';ctx.fill();ctx.restore()
  }
}

export function setupInterface({map,nav,search,light,traffic,softness,warmSoftness}) {
  const walk={title:'浦东漫步'},atlas={title:'全景鸟瞰'}
  const bund={title:'外滩漫步'}
  const skywalk={title:'天桥入口',text:'陆家嘴环形天桥入口'}
  const rows=Object.entries({walk,bund,skywalk,...sites,atlas})
  for(const [k,v] of rows) {
    const btn=document.createElement('button')
    btn.title=v.text||v.title;btn.dataset.go=k
    const sep=document.createElement('div');sep.className='viewgap'
    if(k==='tower'||k==='atlas')$('views').append(sep)
    btn.innerHTML='<span class="ico">'+svg(k)+'</span><span class="vn">'+v.title+'</span>'
    btn.onclick=()=>{nav.go(k, k==='walk'?{reset:true}:{});notify(k==='atlas'?'拖动旋转  ·  右键平移  ·  单击街面落地':k==='skywalk'?'环形天桥入口  ·  沿台阶上桥':(k==='walk'||k==='bund')?(matchMedia('(pointer:coarse)').matches?'左侧摇杆行走  ·  拖动环顾':'拖动转向  ·  WASD 行走'):'拖动环顾  ·  滚轮调整焦距',2450)}
    $('views').append(btn)
  }
  $('level-switch').onclick=e=>{if(e.target.dataset.level)nav.setLevel(Number(e.target.dataset.level))}
  $('brand').onclick=()=>nav.go('walk',{reset:true})
  $('north').onclick=()=>nav.north()
  $('home').onclick=()=>nav.reset()
  $('zoomin').onclick=()=>nav.zoom(-.22);$('zoomout').onclick=()=>nav.zoom(.22)
  const minimap=makeMap(map,nav)
  for(const id of ['help','about'])$(id).onclick=()=>$('manual').showModal()
  $('dismiss').onclick=()=>$('manual').close()
  $('manual').addEventListener('click',e=>{
    if(e.target!==$('manual'))return
    const r=e.target.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
  })
  if(!document.fullscreenEnabled)$('full').hidden=true
  $('full').onclick=async()=>{
    try { if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen() }
    catch { notify('浏览器未允许全屏') }
  }
  function layerPanel(open) {
    $('layers').setAttribute('aria-expanded',open)
    $('layer-panel').hidden=!open
  }
  function weatherPanel(open) {
    $('weather-button').setAttribute('aria-expanded',open)
    $('weather-panel').hidden=!open
    if(open)requestAnimationFrame(()=>warmSoftness?.())
  }
  $('layers').onclick=()=>{weatherPanel(false);layerPanel($('layer-panel').hidden)}
  $('weather-button').onclick=()=>{layerPanel(false);weatherPanel($('weather-panel').hidden)}
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#weather-button,#weather-panel'))weatherPanel(false)})
  const weatherNotes = {
    clear:'晴天保留自然散射。远景柔化不改变云层遮挡。',
    cloudy:'移动的低云可能盖住高楼。云隙中有时能看到光束。',
    rain:'雨丝和潮湿路面会随天气渐变。',
    shafts:'太阳从云隙投下光束。建筑在光束中留下阴影；夜间不发光。'
  }
  function setWeather(mode) {
    if(!Object.hasOwn(weatherNotes,mode))return
    if(!light.setWeather(mode))return false
    for(const b of $('weather-modes').children)b.setAttribute('aria-pressed',b.dataset.weather===mode)
    $('weather-button').classList.toggle('active',mode!=='clear')
    $('weather-note').textContent=weatherNotes[mode]
    $('view-shafts').hidden=mode!=='shafts'
    return true
  }
  function setSoftness(value) {
    const n=Math.max(0,Math.min(100,value))
    const text=n ? n+'%' : '关闭'
    const slider=$('distance-softness')
    slider.value=n;slider.setAttribute('aria-valuetext',text)
    $('distance-value').textContent=text
    softness.set(n*.01)
  }
  $('weather-modes').onclick=e=>{
    const mode=e.target.closest('[data-weather]')?.dataset.weather
    if(!setWeather(mode))return
    if(mode==='shafts'){
      const preview=minutes<7*60||minutes>17*60
      if(preview){play(false);setTime(16.15)}
      notify(preview?'已切到下午，向阳光方向看云隙光':'在白天向阳光方向看云隙光',3600)
    }
  }
  $('view-shafts').onclick=()=>{
    play(false)
    if(minutes<7*60||minutes>17*60)setTime(16.15)
    const sun=sunPosition(minutes/60), deg=180/Math.PI
    const view=nav.state().mode
    if(view==='atlas'||view==='focus')nav.go('walk')
    nav.look(Math.atan2(sun.x,-sun.z)*deg,Math.min(25,Math.max(7,Math.asin(sun.y)*deg*.72)))
    weatherPanel(false)
    notify('面向云隙光  ·  可拖动环顾',2900)
  }
  $('distance-softness').oninput=e=>setSoftness(+e.target.value)
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#layers,#layer-panel'))layerPanel(false)})
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||$('manual').open)return
    if(!$('weather-panel').hidden){weatherPanel(false);$('weather-button').focus();return}
    if(e.target.closest('input'))return
    if(!$('layer-panel').hidden)layerPanel(false)
    else {search.clearSelection();if(nav.state().mode==='focus')nav.go('atlas')}
  })
  $('label-modes').onclick=e=>{
    const mode=e.target.dataset.mode
    if(!mode)return
    for(const el of $('label-modes').children)el.setAttribute('aria-pressed',el===e.target)
    $('layers').classList.toggle('active',mode!=='none')
    search.setLabels(mode)
    if(mode!=='none'&&nav.state().mode==='walk')nav.go('atlas')
    layerPanel(false)
  }
  $('traffic').onchange=e=>traffic.setEnabled(e.target.checked)
  $('minitoggle').onchange=e=>{$('inset').hidden=!e.target.checked}
  $('shadowtoggle').onchange=e=>light.setShadows(e.target.checked)

  let minutes=0,playing=false
  function setTime(hours) {
    minutes=(hours*60%1440+1440)%1440
    const h=Math.floor(minutes/60),m=Math.floor(minutes%60)
    $('time').value=Math.floor(minutes)
    $('clock').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')
    const phase=h<6?'深夜内透':h<7?'晨光':h<11?'上午':h<14?'正午':h<17?'午后':h<19?'黄昏':'夜景亮化'
    $('period').textContent='上海 · '+phase
    $('time').setAttribute('aria-valuetext',$('clock').textContent+' '+phase)
    const night=light.setTime(minutes/60)
    const display=night>.55?'moon':'sun'
    if($('cycle').dataset.phase!==display){$('cycle').dataset.phase=display;$('cycle').innerHTML=svg(display)}
  }
  function play(active) {
    playing=active
    $('play').setAttribute('aria-pressed',active)
    $('play').setAttribute('aria-label',active?'暂停时间':'播放时间')
    $('play').innerHTML=svg(active?'pause':'play')
  }
  $('time').oninput=e=>{play(false);setTime(+e.target.value/60)}
  $('cycle').onclick=()=>{play(false);setTime(light.night()>.35?15.8:20.25)}
  $('play').onclick=()=>play(!playing)
  for(const btn of document.querySelectorAll('[data-minute]'))btn.onclick=()=>{play(false);setTime(+btn.dataset.minute/60)}
  setTime(16+10/60)
  return { setTime, setWeather, setSoftness, getTime:()=>minutes/60, tick(dt) {
    if(playing)setTime((minutes+dt*26)/60)
    minimap()
  }}
}
