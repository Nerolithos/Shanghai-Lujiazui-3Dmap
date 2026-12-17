import {extensionTracks} from './metro-extension-tracks.js'
import {stations,branches,destinationsFrom,nextStop,lines} from './metro-network.js'
export {stations,lines,destinationsFrom} from './metro-network.js'

export function worldAt(a,u,d) { return [a.x-u*a.ny+d*a.nx,a.y+u*a.nx+d*a.ny] }
export function localAt(a,x,y) {
  const dx=x-a.x,dy=y-a.y
  return [-dx*a.ny+dy*a.nx,dx*a.nx+dy*a.ny]
}
export function streetBarrier(x,y){
  for(const a of stations){
    if(Math.abs(x-a.x)>21||Math.abs(y-a.y)>21)continue
    const [u,d]=localAt(a,x,y),w=Math.abs(u)
    if(a.i===0){
      if(w<2.45&&d>=-.4&&d<=.98)return true
      if(w>=2.45&&w<3.07&&d>=-.45&&d<1.96)return true
      if(w>=3.07&&w<7.6&&d>=-.45&&d<1.14)return true
    }else{
      if(w<4.45&&d<.37&&d>=-16.7&&(w>3.41||d< -2.1))return true
      if(w>3.4&&w<4.05&&d>=0&&d<4.8)return true
    }
  }
  return false
}
export function entranceNear(x,y){
  for(const a of stations) {
    if(Math.abs(x-a.x)>12||Math.abs(y-a.y)>12)continue
    const [u,d]=localAt(a,x,y)
    if(Math.abs(u)<(a.i?3.36:2.44)&&d>=a.mouth-1.8&&d<a.mouth+6.0)
      return {station:a.i,enter:d<=a.mouth,u,d}
  }
  return null
}

// W→E: w584100104; E→W: w761728395. Retain the two separate bores, not a
// straight chord across the river. Endpoints are Line 14 stop positions.
const traces=[
  [[-249.9,-60],[-297.9,-103.9],[-484,-275.6],[-553.5,-323.5],[-633.4,-366.7],[-726.7,-411.2],[-817.9,-445.4],[-907.2,-472.7],[-985.5,-491.9],[-1053.3,-508.3],[-1062.1,-510.9],[-1124.4,-529.8],[-1235.8,-569.5],[-1332.2,-598.9],[-1410.4,-622.8],[-1550.9,-664.2]],
  [[-1547.2,-674.8],[-1407,-634.3],[-1238.8,-582.2],[-1120.4,-542.5],[-1050.1,-519.8],[-982.6,-503.5],[-903.9,-484.2],[-814,-456.7],[-722,-422.2],[-628,-377.4],[-547.2,-333.7],[-476.5,-285],[-284.8,-112.2],[-238.1,-67.9]]
]
const specs=[[0,1,'w761728395',traces[0]],[1,0,'w584100104',traces[1]],...branches,...extensionTracks]
export const tracks=specs.map(([from,to,osm,path,provenance])=>{
  const cumulative=[0]
  for(let i=1;i<path.length;i++)cumulative.push(cumulative[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
  const length=cumulative.at(-1)
  return {from,to,osm,path,cumulative,length,...provenance}
})
export const getLeg=(from,to)=>tracks.findIndex(v=>v.from===from&&v.to===to)
// Station IDs preserve old links; only the ordered service determines travel.
export function travelSign(leg){
  const {from,to}=tracks[leg],seq=lines[stations[from].line].stops
  return Math.sign(seq.indexOf(to)-seq.indexOf(from))
}

export const durationFor=leg=>Math.max(15,tripSecs*tracks[leg].length/tracks[0].length)
// Existing departures keep their first destination. Else default to
// the next stop in line order, reversing only at the end of the line.
export function defaultDestination(i){
  const seq=lines[stations[i].line].stops
  const p=seq.indexOf(i)
  return i===0?1:seq[p+1]??seq[p-1]
}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const mix=(a,b,k)=>a+(b-a)*k
export function trackPosition(i,t){
  const {path,cumulative,length}=tracks[i]
  const d=clamp(t,0,1)*length
  const j=Math.max(1,cumulative.findIndex(v=>v>=d))
  const w=(d-cumulative[j-1])/(cumulative[j]-cumulative[j-1])
  return path[j].map((v,k)=>mix(path[j-1][k],v,w))
}

export const doorPitch=4.56,trainS=75.54,edge=73.70,tripSecs=23
export const doorAt=x=>clamp(Math.round(x/doorPitch),-2,2)*doorPitch
export const flights=[[2,12,16,11],[14,24,11,6],[46,58,6,0]]
export function heightAt(s){
  for(const [a,b,h,l] of flights){
    if(s<=a)return h
    if(s<=b)return mix(h,l,(s-a)/(b-a))
  }
  return s>74?.04:0
}
export function stationWalkable(x,s){
  const u=Math.abs(x)
  if(s<-.2||s>edge-.24)return false
  if(s<24.4)return u<1.37 || (u>1.99&&u<2.86)
  if(s<45.7){
    if(u>7.56)return false
    if(s>31.74&&s<33.96&&Math.abs(u%1.60-.8)<.35)return false
    if(u>4.8&&u<6.35&&(Math.abs(s-28)<1.05||Math.abs(s-39.3)<1.05))return false
    if(u>6.45&&s>26&&s<35)return false
    return true
  }
  if(s<58.32)return u<1.37 || (u>1.99&&u<2.86)
  if(u>20.5)return false
  if(s<60.25&&u>3.35)return false
  if(s>62.9&&s<65.1&&(Math.abs(u-4.56)<1.01||Math.abs(u-13.68)<1.01))return false
  if(u>10.6&&u<15.35&&s>65.2&&s<66.6)return false
  return true
}

// Local x along the platform, s forward from street to train, y up.
// The player rides in car coordinates. The visible platform moves in the
// opposite direction and swaps while deep in the tunnel, never at the door.
export function createJourney(origin=0,{x=0,s=1}={}){
  if(!stations[origin])throw new RangeError('Unknown metro platform: '+origin)
  const first=defaultDestination(origin)
  const state={station:origin,target:first,destination:first,leg:getLeg(origin,first),phase:'waiting',age:0,x,s,doors:0,progress:0,onboard:false,exit:false}
  const destinations=()=>destinationsFrom(state.station)
  function selectDestination(id){
    if(state.onboard||!destinations().includes(id))return false
    state.destination=id
    state.target=nextStop(state.station,id)
    state.leg=getLeg(state.station,state.target)
    return true
  }
  let assist=null
  function phase(p){state.phase=p;state.age=0}
  function valid(x,s){
    if(s<=edge-.24)return !['closing','riding','arriving'].includes(state.phase)&&stationWalkable(x,s)
    if(Math.abs(x)>11.06||s>trainS+1.17)return false
    const gap=Math.abs(x-doorAt(x))
    if(s<trainS-1.03)return state.doors===1&&gap<.55
    if(s<trainS-.63||s>trainS+.63)return gap<.68
    return true
  }
  function move(dx,ds,auto=false){
    if(!auto)assist=null
    if(state.exit)return
    // Sweep each axis so a low-FPS sprint cannot hop a gate, wall or door.
    const n=Math.max(1,Math.ceil(Math.hypot(dx,ds)/.12))
    for(let i=0;i<n;i++){
      if(valid(state.x+dx/n,state.s))state.x+=dx/n
      if(valid(state.x,state.s+ds/n))state.s+=ds/n
      if(state.s<.12){state.exit=true;break}
      if(state.s>trainS-.89&&state.phase==='docked'){state.onboard=true;phase('boarding')}
      if(state.s<edge-.28&&state.onboard){
        state.onboard=false
        selectDestination(state.destination===state.station
          ? tracks[state.leg]?.from??defaultDestination(state.station)
          : state.destination)
        phase('docked')
      }
    }
  }
  function useDoor(){
    if(state.doors!==1)return false
    const {s,x}=state,d=doorAt(x)
    if(state.onboard)assist=[[x,trainS],[d,trainS],[d,71.2]]
    else if(s>=67&&Math.abs(x)<11.4)
      assist=s<=edge-.24?[[d,s],[d,trainS]]:[[d,trainS]]
    else return false
    return true
  }
  function update(dt){
    if(state.exit)return
    if(assist){
      const [u,v]=assist[0],dx=u-state.x,ds=v-state.s,d=Math.hypot(dx,ds),step=Math.min(1,dt*3.9/(d||1))
      move(dx*step,ds*step,true)
      if(d<.04){assist.shift();if(!assist.length)assist=null}
    }
    state.age+=dt
    const k=state.age
    switch(state.phase){
      case 'waiting':if(state.s>52)phase('approaching');break
      case 'approaching':if(k>=5.2)phase('opening');break
      case 'opening':
        state.doors=Math.min(1,k/1.1)
        if(state.doors===1)phase('docked')
        break
      case 'boarding':
        if(assist||state.s<trainS-.92)state.age=0
        else if(k>=4)phase('closing')
        break
      case 'closing':
        state.doors=Math.max(0,1-k/1.15)
        if(state.doors===0)phase('riding')
        break
      case 'riding':{
        const p=Math.min(1,k/durationFor(state.leg))
        state.progress=p*p*(3-2*p)
        if(p===1) { state.station=state.target;state.progress=0;phase('arriving') }
        break
      }
      case 'arriving':
        state.doors=clamp((k-.32)/1.15,0,1)
        if(state.doors===1)phase('landed')
        break
      case 'landed':
        if(state.onboard&&!assist&&state.s>trainS-.92&&k>=8&&state.destination!==state.station){
          state.target=nextStop(state.station,state.destination)
          state.leg=getLeg(state.station,state.target)
          phase('closing')
        }
        break
    }
  }
  function mapPosition(){
    if(state.phase==='riding')return trackPosition(state.leg,state.progress)
    // The public stair really is georeferenced. Blend toward the actual
    // directional stop once underground, instead of jumping on departure.
    const a=stations[state.station],l=tracks[state.leg],b=l.from===state.station?l.path[0]:l.path.at(-1)
    const p=worldAt(a,state.x,a.mouth-state.s)
    const t=clamp((state.s-14)/47,0,1)
    return [mix(p[0],b[0],t),mix(p[1],b[1],t)]
  }
  const position=()=>[state.x,heightAt(state.s)+1.59+(state.phase==='riding'?.009*Math.sin(state.age*8):0),-state.s]
  return {state,move,update,position,mapPosition,useDoor,destinations,selectDestination,destination:()=>state.destination}
}
