import { filterFlights } from '../../src/air-filter.js'

const SOURCE='https://api.adsb.lol/v2/point/31.2375/121.5005/45'
export const requestCadence=key=>key ? 90 : 180
let inflight, backoffUntil=0, backoff
const reply=(body,status,ttl=0,headers={})=>Response.json(body,{
  status,headers:{'Cache-Control':ttl?`public, max-age=${ttl}`:'no-store',
    'X-Content-Type-Options':'nosniff',...headers}
})

export async function pullFlights(key,fetcher=fetch) {
  try {
    const r=await fetcher(SOURCE,{signal:AbortSignal.timeout(6000),redirect:'error',
      headers:{Accept:'application/json',...(key?{'x-api-key':key}:{})}})
    if(r.status===429) {
      const retry=r.headers.get('Retry-After')
      return reply({error:'limit'},429,0,retry?{'Retry-After':retry}:{})
    }
    if(!r.ok)return reply({error:'upstream'},502)
    const body=await r.json()
    if(!Number.isFinite(body?.now)||!Array.isArray(body.ac))return reply({error:'invalid'},502)
    return reply(filterFlights(body),200,requestCadence(key))
  } catch {
    return reply({error:'unavailable'},502)
  }
}

// One fixed geographic region: query strings never make additional cache keys.
// Anonymous visitors share the edge cache. Never accept a client-supplied URL
// or forward browser headers; neither credentials nor raw aircraft IDs leave.
export async function onRequestGet({request,env={},waitUntil}) {
  const url=new URL(request.url)
  url.search='';url.hash='';url.pathname='/api/flights'
  const canonical=new Request(url)
  const cache=globalThis.caches?.default
  const previous=await cache?.match(canonical).catch(()=>undefined)
  if(previous)return previous
  if(backoff && Date.now()<backoffUntil)return backoff.clone()
  if(!inflight) {
    inflight=(async()=>{
      const result=await pullFlights(env.ADSB_LOL_API_KEY)
      if(!result.ok){
        const header=result.headers.get('Retry-After'), number=Number(header)
        const retry=header ? (Number.isFinite(number)?number:(Date.parse(header)-Date.now())/1000) : 0
        const seconds=Math.max(result.status===429?180:50,Number.isFinite(retry)?retry:0)
        backoff=result.clone()
        backoffUntil=Date.now()+seconds*1000
      }
      if(result.ok&&cache){
        const saved=cache.put(canonical,result.clone()).catch(()=>{})
        if(waitUntil)waitUntil(saved)
        else await saved
      }
      return result
    })().finally(()=>{inflight=null})
  }
  return (await inflight).clone()
}
