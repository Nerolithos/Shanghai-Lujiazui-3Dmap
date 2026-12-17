import {stations,heightAt,stationWalkable,worldAt,localAt} from './metro-route.js'

export const grade=.18,eye=1.65,top=16,bottom=11,entryEnd=14
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t))
const infill={kind:'pavilion',half:4.22,front:2.5,depth:15.6,rise:0,code:1}
const profiles={
  oak:       {kind:'ifc',         half:3.63, front:.55, depth:10.65, rise:0,    code:0},
  waves:     {kind:'pavilion',    half:4.18, front:3.75,depth:16.4, rise:0,    code:1},
  jade:      {kind:'portico',     half:5.15, front:2.28,depth:9.1,  rise:0,    code:2, apron:12.95},
  porcelain: {kind:'swept',       half:4.10, front:2.64,depth:13.1, rise:.48,  code:3},
  silver:    {kind:'slate',       half:5.98, front:2.72,depth:9.1,  rise:.135, code:4}
}
export const entryProfile=a=>profiles[a.theme]||infill
export const entryPlan=(a,u,s)=>worldAt(a,u,a.mouth-s)
export function entryCoords(a,x,y){const [u,d]=localAt(a,x,y);return [u,a.mouth-d]}
// The positive side of x is the same on the entrance and on the station.
// x,y inputs here are world east / world north movement, not camera angles.
export const entryVector=(a,x,y)=>[-x*a.ny+y*a.nx,-x*a.nx-y*a.ny]
export const inward=a=>(a.az+180)%360
export function worldHeight(a,s){
  const {rise,front}=entryProfile(a)
  const step=s<=2?clamp((s+front)/(front-.68)):1-clamp((s-2)/4.4)
  return grade+(heightAt(s)-top)+rise*step
}
export function enterAt(a,u,s,elev=eye){
  const [x,y]=entryPlan(a,u,s)
  return [x,worldHeight(a,s)+elev,-y]
}
// Physically excavated top. The stair enclosure lines the sides; the deeper
// end is covered by a sloped soffit with more than two metres of clearance.
export const entryCut={half:3.43,start:2,end:14.07}
export function entrySample(a,u,s){
  const p=entryProfile(a),x=Math.abs(u)
  if(s< -(p.apron??p.front)-.05||s>entryEnd+.02||x>p.half+.03)return null
  if(s<0){
    const side=p.kind==='ifc'?2.37:p.apron&&s<-1.9?5.16:3.27
    if(x>=side+.02)return false
    return {h:worldHeight(a,s)}
  }
  if(s<2.42&&p.kind==='ifc'&&x>1.41)return false
  if(s>=.01&&!stationWalkable(u,s))return false
  return {h:worldHeight(a,s)}
}
export function findEntry(stations,x,y,radius=28,max=entryEnd+.15){
  let best=null
  for(const a of stations){
    if(Math.abs(x-a.x)>radius||Math.abs(y-a.y)>radius)continue
    const [u,s]=entryCoords(a,x,y)
    const gap=Math.hypot(u,s)
    if(Math.abs(u)<6.3&&s>=-radius&&s<max&&(!best||gap<best.gap))best={a,u,s,gap}
  }
  return best
}
export function entryProjection(a){
  const [x,y]=entryPlan(a,0,0)
  return {position:[x,grade-top,-y],angle:Math.atan2(a.nx,-a.ny)}
}


// Keep the seeded western street/park layout intact except for trees and
// posts too close to the actual entry or approach. Does not suppress any
// old station scenery and does not expand the collision footprint.
const infillStations=stations.filter(a=>a.i>=5)
export function nearNewPortal(x,y,margin=0){
  for(const a of infillStations){
    if(Math.abs(x-a.x)>26||Math.abs(y-a.y)>26)continue
    const [u,s]=entryCoords(a,x,y),p=entryProfile(a)
    if(Math.abs(u)<=p.half+margin&&s>=-a.approach-margin&&s<=p.depth+margin)return true
  }
  return false
}
