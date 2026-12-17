import './metro.css'
import {stations,trainS,createJourney,travelSign} from './metro-route.js'
import {lines} from './metro-network.js'
import {findEntry,entrySample,entryPlan,entryVector,entryProjection,enterAt,entryEnd,inward,grade,top,eye} from './metro-access-layout.js'

const $=id=>document.getElementById(id)
const coarse=()=>matchMedia('(pointer:coarse)').matches
const editable=e=>e.target.closest?.('input, textarea, select, dialog, [contenteditable]')
const normalize=t=>(t%360+360)%360
const color=a=>a?.color??'#827a04'
function el(tag,name,brief){
  const v=document.createElement(tag)
  if(name)v.id=name
  if(brief)v.textContent=brief
  return v
}
const stopName=a=>a.name+'站'
const exitName=a=>a.exit+' 号口'
const style=(tag,shade)=>{
  tag.style.setProperty('--line-color',shade)
  tag.style.setProperty('--line-ink',shade===lines[2].color||shade===lines[10].color?'#202927':'#fff')
}

// Only portals and their cutaways live in the outdoor scene throughout.
// The light tunnel, concourse, train and route controller are demand loaded.
export function createMetro({scene,nav,notify,camera}){
  const button=el('button','metro')
  button.className='paper';button.type='button';button.title='地铁 · '+Object.keys(lines).join(' / ')+' 号线'
  button.setAttribute('aria-label','地铁');button.setAttribute('aria-expanded','false')
  button.setAttribute('aria-controls','metro-picker')
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2.5" width="14" height="15.5" rx="3.5"/><path d="M5 11h14M9 18l-3 3.5M15 18l3 3.5M8 20h8M10 5h4"/><circle cx="8.5" cy="14.5" r=".75"/><circle cx="15.5" cy="14.5" r=".75"/></svg><span>地铁</span>'
  $('nav-tools').append(button)
  const picker=el('div','metro-picker');picker.hidden=true;picker.className='paper'
  // One direct line switch avoids scrolling past a dozen unrelated stops
  // on a small screen. Keep the chosen line while walking between portals.
  const index=el('nav','metro-lines'),sections=new Map()
  index.setAttribute('aria-label','选择线路')
  picker.append(index)
  function showLine(number){
    for(const [id,{jump,list}] of sections){
      list.hidden=number!==id
      jump.setAttribute('aria-pressed',String(!list.hidden))
    }
    picker.scrollTop=0
  }
  for(const [number,line] of Object.entries(lines)){
    const list=el('div','metro-stops-'+number)
    list.setAttribute('role','group');list.setAttribute('aria-label',number+' 号线站口')
    const jump=el('button',null,number+' 号线')
    jump.type='button';jump.dataset.line=number
    jump.setAttribute('aria-controls',list.id)
    style(jump,line.color)
    jump.onclick=()=>showLine(number)
    index.append(jump);picker.append(list)
    sections.set(number,{jump,list})
    for(const i of line.stops){
      const a=stations[i],row=el('button'),name=el('span',null,stopName(a))
      name.append(el('small',null,a.en))
      row.type='button';row.dataset.station=i
      row.title=number+' 号线 · '+stopName(a)+' · '+a.road+' '+exitName(a)
      row.append(name,el('span',null,exitName(a)+' ↗'))
      row.onclick=()=>visit(i)
      list.append(row)
    }
  }
  showLine(sections.keys().next().value)
  $('nav-tools').append(picker)
  const panel=el('div','metro-panel');panel.className='paper';panel.hidden=true
  panel.innerHTML='<em id="metro-badge"></em><div class="metro-copy"><b id="metro-name"></b><small id="metro-status" role="status"></small><div id="metro-track" hidden><i></i></div><div id="metro-destinations" hidden></div></div><button id="metro-action" type="button"></button>'
  $('app').append(panel)
  const action=$('metro-action'),track=$('metro-track'),choices=$('metro-destinations'),badge=$('metro-badge')
  function menu(open){
    picker.hidden=!open
    button.setAttribute('aria-expanded',String(open))
  }
  button.onclick=()=>menu(picker.hidden)
  const dismiss=e=>{if(!picker.hidden&&!e.target.closest?.('#metro,#metro-picker'))menu(false)}
  document.addEventListener('pointerdown',dismiss)
  let exterior=null,excavation=null,loading=null,inside=null,journey=null,request=null,disposed=false
  let stationModule=null,fetching=null,floorErrorAt=-Infinity,errorAt=-Infinity
  let lastPhase='',lastLabel='',lastChoices='',disembarked=false,anchor=null,usingOutdoor=false
  function warm(){
    if(disposed||exterior||loading||performance.now()-floorErrorAt<3000)return loading
    loading=Promise.all([import('./metro-entrances.js'),import('./metro-carve.js')]).then(([m,carver])=>{
      if(disposed)return
      const model=m.entrances()
      excavation=carver.carveMetroGround(scene,stations)
      exterior=model;scene.add(exterior)
    }).catch(err=>{console.error('Metro entrances unavailable',err);floorErrorAt=performance.now()}).finally(()=>{loading=null})
    return loading
  }
  function prepare(){
    if(stationModule||disposed||performance.now()-errorAt<3000)return Promise.resolve(stationModule)
    if(!fetching)fetching=import('./metro-station.js').then(m=>stationModule=m).catch(err=>{
      errorAt=performance.now();console.error('Metro interior unavailable',err)
      notify('站内加载失败。请退回街面后再试。',3600)
      return null
    }).finally(()=>{fetching=null})
    return fetching
  }
  function pick(x,y,limit=entryEnd+.02){
    return findEntry(stations,x,y,Math.max(29,limit+1),limit)
  }
  function sample(x,y){
    if(!exterior)return null
    const near=pick(x,y)
    return near&&entrySample(near.a,near.u,near.s)
  }
  nav.setStreetAccess?.(sample,(x,y)=>{
    // Only override the district readout directly in front of a doorway.
    const p=pick(x,y,1)
    if(p&&Math.abs(p.u)<4.9&&p.s>=-p.a.approach-1.5)
      return stopName(p.a)+' · '+exitName(p.a)
  })
  nav.setStreetBarrier?.((x,y)=>{
    const p=pick(x,y)
    return !!(p&&p.s>-.34&&sample(x,y)!==null)
  })
  function visit(i){
    if(!stations[i]||disposed)return
    request=null;menu(false)
    const a=stations[i]
    warm();prepare()
    const [u,s]=a.approachAt??[0,-Math.abs(a.approach-a.mouth)]
    nav.go('walk',{xy:entryPlan(a,u,s),bearing:normalize(inward(a)+(a.approachYaw??0)),lookUp:-4,streetOnly:true})
    notify('走下楼梯进入 '+stopName(a)+' '+exitName(a),2900)
  }
  function leave(){
    request=null
    if(inside){inside.root.removeFromParent();inside.dispose()}
    journey=inside=anchor=null
    usingOutdoor=false
    delete $('app').dataset.metro
    lastPhase=lastLabel=lastChoices='';disembarked=false
    panel.hidden=true;choices.hidden=true;menu(false)
  }
  function street(){
    if(!journey)return
    const q=journey.state,a=stations[q.station],xy=entryPlan(a,q.x,q.s)
    nav.releaseLocalNavigation(xy)
    leave()
    const change=stations.find(b=>b.name===a.name&&b.line!==a.line)
    if(change){
      showLine(String(change.line))
      notify('换乘 '+change.line+' 号线：'+change.road+' '+exitName(change)+' · 可从「地铁」定位',4100)
    }
  }
  function door(){
    if(!journey||!journey.useDoor())return
    const q=journey.state
    // A traveller can leave at an intermediate station too.
    if(q.onboard&&q.phase==='landed')nav.look(stations[q.station].az,-5)
    $('city').focus({preventScroll:true})
  }
  action.onclick=door
  const keys=e=>{
    if(editable(e)||e.altKey||e.metaKey||e.ctrlKey||e.repeat||$('manual').open)return
    if(e.code==='Escape'&&!picker.hidden){menu(false);return}
    if(e.code==='KeyE'&&!action.hidden&&!panel.hidden){e.preventDefault();door()}
  }
  window.addEventListener('keydown',keys)
  function worldPose(){
    const q=journey.state,a=stations[q.station]
    if(q.s<=entryEnd)return enterAt(a,q.x,q.s)
    const [x,h,y]=journey.position(),R=entryProjection(a)
    if(q.phase==='riding'){
      const [sx,sy]=journey.mapPosition()
      return [sx,R.position[1]+h+eye-1.59,-sy]
    }
    const [wx,wy]=entryPlan(a,x,-y)
    return [wx,grade-top+h+eye-1.59,-wy]
  }
  function place(state,navState){
    const q=state,a=stations[q.station],prev=anchor
    const m=entryProjection(a),p=inside.root
    const outdoor=q.phase!=='riding'&&q.s<(usingOutdoor?22.0:21.55)
    if(prev!==a.i){
      if(prev!=null){
        const was=stations[prev],angle=navState.yaw-inward(was)
        nav.look(inward(a)+angle,navState.pitch)
      }
      anchor=a.i
    }
    p.rotation.y=m.angle
    p.position.fromArray(m.position)
    if(q.phase==='riding'){
      const [x,y]=journey.mapPosition(),base=enterAt(a,q.x,q.s)
      p.position.x+=x-base[0];p.position.z-=y+base[2]
    }
    if(p.parent!==(outdoor?scene:inside.scene))(outdoor?scene:inside.scene).add(p)
    usingOutdoor=outdoor
    p.updateMatrixWorld(true)
  }
  async function enter(i){
    if(journey||request||disposed||performance.now()-errorAt<3000)return
    const token={i};request=token
    try{
      const mod=stationModule||await prepare()
      if(!mod||request!==token||disposed||journey||!exterior)return
      const ns=nav.state(),p=pick(...ns.xy)
      if(ns.mode!=='walk'||ns.skywalk||p?.a.i!==i||p.s<.22||entrySample(p.a,p.u,p.s)===false)return
      const trip=createJourney(i,{x:p.u,s:p.s}),world=mod.buildStation(trip.state)
      journey=trip;inside=world
      const adapter={
        leave,near:.16,
        move:(dx,dy)=>trip.move(...entryVector(stations[trip.state.station],dx,dy)),
        position:worldPose,
        mapPosition:trip.mapPosition,
        reset:()=>{const q=trip.state,a=stations[q.station];nav.look(inward(a)+(q.onboard?90:0),q.onboard?0:-7)}
      }
      place(trip.state,ns)
      if(!nav.setLocalNavigation(adapter)){leave();return}
      $('app').dataset.metro='inside'
      notify('');menu(false)
    }catch(err){
      leave()
      console.error('Metro interior unavailable',err);errorAt=performance.now()
      notify('站内加载失败。请退回街面后再试。',3600)
    }finally{if(request===token)request=null}
  }
  function destinations(visible){
    if(!journey||!visible){choices.hidden=true;return}
    const q=journey.state,ids=journey.destinations(),id=q.station+':'+q.destination
    if(id!==lastChoices){
      lastChoices=id
      choices.replaceChildren(...ids.map(i=>{
        const a=stations[i],btn=el('button',null,a.name)
        btn.type='button';btn.dataset.destination=i
        btn.setAttribute('aria-pressed',String(i===q.destination))
        btn.title='选择前往 '+stopName(a)
        btn.onclick=()=>{journey?.selectDestination(i);destinations(true);$('city').focus({preventScroll:true})}
        return btn
      }))
    }
    choices.hidden=ids.length===0
  }
  function label(a,name,info,cta='',ride=false,choose=false){
    const value=[a.i,name,info,cta,ride].join('|')
    if(value!==lastLabel||panel.hidden){
      lastLabel=value;panel.hidden=false
      badge.textContent=a.line;style(badge,color(a))
      $('metro-name').textContent=name;$('metro-status').textContent=info
      action.hidden=!cta;action.textContent=cta?(coarse()?'':'E · ')+cta:''
      track.hidden=!ride
      style(track,color(a));style(choices,color(a))
    }
    destinations(choose)
  }
  function update(dt,navState){
    if(!exterior)warm()
    else if(camera)exterior.userData.updateLOD?.(camera)
    if(!journey){
      const active=navState.mode==='walk'&&!navState.skywalk&&!navState.local
      const p=active?pick(...navState.xy):null
      if(!p){panel.hidden=true;request=null;return}
      const {a,u,s}=p,delta=normalize(navState.yaw-a.az)
      if(Math.abs(u)<6.2&&s> -21)prepare()
      if(exterior&&s>=.45&&entrySample(a,u,s))enter(a.i)
      if(!journey&&Math.abs(u)<4.89&&s> -8&&s<9&&!(s<.13&&(delta<84||delta>276))){
        label(a,stopName(a)+' · '+exitName(a),request&&!stationModule?'正在加载站厅…':'沿台阶下行进站')
      }else if(!journey)panel.hidden=true
      return
    }
    journey.update(dt)
    if(journey.state.exit){street();return}
    const q=journey.state,a=stations[q.station],last=lastPhase
    place(q,navState)
    const relative=normalize(nav.state().yaw-inward(a))
    if(q.phase!==last){
      lastPhase=q.phase
      if(q.phase==='riding'&&(relative>334||relative<26)){
        const sign=travelSign(q.leg)
        nav.look(inward(a)+(sign>0?90:270)+(trainS-q.s)*7,-8)
      }
      if(q.phase==='landed'&&q.station===q.destination)nav.look(a.az,-5)
      if(last==='landed'&&q.phase==='docked')disembarked=true
      if(q.phase==='boarding')disembarked=false
    }
    inside.update(q,dt)
    if(usingOutdoor)nav.apply()
    const name=stopName(a),to=stations[q.target],final=stations[q.destination]
    const next=to?.name||final?.name||a.name
    const heading=Math.cos(relative*Math.PI/180),outbound=heading<-.18||disembarked&&heading<.3
    const platform=a.platform+' 站台',hall=a.hall+' 站厅'
    if(q.phase==='riding'){
      label(a,a.name+' → '+next,'列车运行中 · 下一站 '+next,'',true)
      track.firstElementChild.style.transform='scaleX('+q.progress+')'
    }else if(q.phase==='closing'||q.phase==='arriving'){
      label(a,name,q.phase==='closing'?'车门关闭 · 即将发车':'列车到站 · 正在开门','',true)
      track.firstElementChild.style.transform='scaleX('+(q.phase==='closing'?0:1)+')'
    }else if(q.phase==='landed'){
      const through=q.onboard&&q.destination!==q.station
      const landed=a.lines.length>1?'已到站 · 出站后可地面换乘':'已到站 · 沿出口标识返回街面'
      label(a,name,through?'可下车，或留在车内前往 '+final.name:landed,'下车')
    }else if(q.onboard){
      label(a,a.name+' → '+next,'车门即将关闭 · '+Math.ceil(Math.max(0,4-q.age))+' 秒','下车')
    }else if(q.s<24.4){
      label(a,name,outbound?'沿楼梯上行至 '+exitName(a)+' 街面':exitName(a)+' · 沿楼梯下行至站厅')
    }else if(q.s<45.7){
      const info=outbound?(q.s>33?'穿过闸机，前往 '+exitName(a):'沿前方楼梯上行回到街面')
        :(q.s<32?'通过绿色闸机，前往站台':'沿中央楼梯下至 '+platform)
      label(a,name+' · '+hall,info)
    }else if(q.s<58.32){
      label(a,name,outbound?'沿楼梯上行至 '+hall:a.line+' 号线 · '+platform)
    }else{
      const ready=q.phase==='docked',inReach=q.s>67&&Math.abs(q.x)<11.4
      const info=outbound?'沿出口指示前往 '+exitName(a):Math.abs(q.x)>11.4?'请前往站台中部乘车':
        ready?'朝车门走，上车前往 '+final.name:'列车进站 · 请在黄线后等候'
      label(a,name+' · '+platform,info,ready&&inReach?'上车':'',false,true)
    }
  }
  return {get interior(){return usingOutdoor?null:inside?.scene??null},update,visit,
    state:()=>journey?{...journey.state,xy:nav.state().xy,outdoor:usingOutdoor}:null,
    stats:()=>({entrances:exterior?.children.length||0,terrain:excavation?.stats??null}),
    dispose(){
      disposed=true
      if(journey){nav.setLocalNavigation(null);leave()}
      nav.setStreetAccess?.(null);nav.setStreetBarrier?.(null)
      window.removeEventListener('keydown',keys);document.removeEventListener('pointerdown',dismiss)
      button.remove();picker.remove();panel.remove();exterior?.removeFromParent()
      exterior?.userData.dispose?.();excavation?.dispose()
    }}
}
