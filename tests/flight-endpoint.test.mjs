import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pullFlights,requestCadence} from '../functions/api/flights.js'

test('flight relay sends a fixed geographic query, caches empty truth, and forwards no client data',async()=>{
  const now=Date.now()
  const r=await pullFlights('application-test-key',async(url,{headers,signal})=>{
    assert.match(url,/^https:\/\/api\.adsb\.lol\/v2\/point\/31\.2375\/121\.5005\/45$/)
    assert.equal(headers['x-api-key'],'application-test-key')
    assert.equal(headers.Accept,'application/json')
    assert.ok(signal)
    return Response.json({now,ac:[]})
  })
  assert.equal(r.status,200)
  assert.deepEqual(await r.json(),{now,ac:[]})
  assert.ok(requestCadence()>=180)
})
test('upstream error or HTML is not represented as a valid observed zero',async()=>{
  const quota=await pullFlights(undefined,async()=>new Response('',{status:429,headers:{'Retry-After':'91'}}))
  assert.equal(quota.status,429)
  assert.equal(quota.headers.get('Retry-After'),'91')
  const html=await pullFlights(undefined,async()=>new Response('<html>Unavailable</html>'))
  assert.equal(html.status,502)
})
