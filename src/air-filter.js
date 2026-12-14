// Shared edge/dev sanitizer. Never forward registration, address, route,
// callsign, receiver, exact aircraft type or other personal identifiers.
const commercial=/^(?:A(?:2[12]0|3(?:0[06]|1[89]|2[01]|3[0239]|4[0256]|5[9K]|88)|1[9]N|2[01]N|[23]5K)|B(?:73[4-9]|74[48]|75[23]|76[234]|77[237WL]|78[89X]|3[89]M|3XM)|E(?:1[79][05]|19[025]|29[05])|C919|AJ27|ARJ2|CRJ[279X])$/
const callsign=/^[A-Z]{3}\d{1,4}[A-Z]?$/
const finite=Number.isFinite
const feet=x=>finite(x)&&x>200&&x<=50000
export function filterFlights(payload) {
  if(!payload||!Array.isArray(payload.ac)||!finite(payload.now)||payload.now<1e9)
    throw new TypeError('Invalid flight snapshot')
  const now=payload.now<1e11?payload.now*1000:payload.now
  const ac=[]
  for(const a of payload.ac) {
    if(!a||a.type!=='adsb_icao'||(a.dbFlags&13)||!commercial.test(a.t)
      ||!callsign.test(String(a.flight||'').trim())||!['A3','A4','A5'].includes(a.category))continue
    if(a.alt_baro==='ground'||(!feet(a.alt_geom)&&!feet(a.alt_baro)))continue
    if(![a.lat,a.lon,a.gs,a.track,a.seen_pos].every(finite)||!(a.gs>50&&a.gs<=720)||
       a.track<0||a.track>=360||a.seen_pos<0||a.seen_pos>35||
       Math.abs(a.lat-31.2375)>.8||Math.abs(a.lon-121.5005)>.9) continue
    const p={lat:a.lat,lon:a.lon,gs:a.gs,track:a.track,category:a.category,seen_pos:a.seen_pos}
    for(const key of ['alt_geom','alt_baro'])if(feet(a[key]))p[key]=a[key]
    for(const key of ['geom_rate','baro_rate'])if(finite(a[key])&&Math.abs(a[key])<=6000)p[key]=a[key]
    ac.push(p)
  }
  return {now,ac}
}
