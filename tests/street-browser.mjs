// Fixed street viewpoints for raster and performance comparison. Run after
// npm run build. Optionally set LJZ_URL to compare an earlier static build.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir, readdir, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { preview } from 'vite'

const photos = process.env.LJZ_CAPTURE_DIR || '.test-output/street'
const url = new URL(process.env.LJZ_URL || 'http://127.0.0.1:4192/')
url.searchParams.set('qa', '1')
const server = process.env.LJZ_URL ? null : await preview({
  preview: { host: '127.0.0.1', port: 4192, strictPort: true }
})
const errors = []
const shots = [
  { key: 'plaza', mode: 'walk', hour: 15.1 },
  { key: 'residences', mode: 'walk', xy: [105,-316], bearing: 187, hour: 14.5 },
  { key: 'avenue', mode: 'walk', xy: [182,-300], bearing: 220, hour: 16.2 },
  { key: 'night', mode: 'walk', xy: [105,-316], bearing: 187, hour: 20.4 },
  { key: 'deck', mode: 'tower', hour: 16.2 },
  { key: 'atlas', mode: 'atlas', hour: 16.2 }
]

async function sizes(dir) {
  let total = 0, largest = 0
  for (const e of await readdir(dir, {withFileTypes: true})) {
    const path = resolve(dir, e.name)
    const [n, max] = e.isDirectory() ? await sizes(path) : await stat(path).then(s => [s.size, s.size])
    total += n
    largest = Math.max(largest, max)
  }
  return [total,largest]
}

let chrome
try {
  await mkdir(photos,{recursive:true})
  chrome=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?
    ['--enable-gpu','--use-angle=metal']:['--enable-gpu']})
  const all=[]
  for (const mobile of [false,true]) {
    const page = await chrome.newPage({
      viewport:mobile ? {width:393,height:852} : {width:1440,height:900},
      deviceScaleFactor:Number(process.env.LJZ_DPR||1),hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'
    })
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    await page.goto(url.href)
    await page.waitForSelector('#app[data-ready=true]',{timeout:65000})
    await page.waitForSelector('#loader',{state:'hidden'})
    for (const shot of mobile ? [shots[0],shots[1],shots.at(-1)] : shots) {
      await page.evaluate(({mode,xy,bearing,hour})=>{
        const map=window.__ljz
        map.go(mode,{quiet:true,reset:true,...(xy&&{xy,bearing})})
        map.setTime(hour)
      },shot)
      // Wait through shader compilation and one statistics window after each jump.
      await page.waitForTimeout(2250)
      const entry = await page.evaluate(async()=>{
        const map=window.__ljz,gl=map.renderer.getContext()
        const debug=gl.getExtension('WEBGL_debug_renderer_info')
        const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'not reported'
        const samples=[]
        await new Promise(resolve=>{
          let previous
          const tick=t=>{
            if(previous!==undefined)samples.push(t-previous)
            previous=t
            if(samples.length===100)resolve()
            else requestAnimationFrame(tick)
          }
          requestAnimationFrame(tick)
        })
        samples.sort((a,b)=>a-b)
        const s=map.state()
        return {gpu,position:s.position,draws:s.draws,triangles:s.triangles,quality:s.quality,
          fps:+(100000/samples.reduce((a,b)=>a+b,0)).toFixed(1),
          p95ms:+samples[94].toFixed(1),street:s.street}
      })
      assert.ok(entry.triangles<2300000 && entry.draws<235,JSON.stringify({shot,entry}))
      if (entry.street) {
        const {trees,facades}=entry.street
        assert.ok(trees.total>0 && trees.near<=trees.nearLimit && trees.mid<=trees.midLimit)
        if (shot.mode!=="walk") {
          assert.equal(trees.near+trees.mid,0)
          assert.equal(facades.draws,0)
        } else if (shot.key==="residences") {
          assert.ok(trees.near>0)
          assert.ok(facades.draws>0)
        }
      }
      await page.screenshot({path:photos+'/'+(mobile?'phone-':'')+shot.key+'.png'})
      all.push({view:shot.key,mobile,...entry})
    }
    await page.close()
  }
  console.log(JSON.stringify(all,null,2))
  if(server){
    const [total,largest]=await sizes('dist')
    console.log(JSON.stringify({total,largest}))
    assert.ok(largest<=25*1024**2)
  }
  assert.deepEqual(errors,[])
} finally {
  if(errors.length)console.error(errors)
  await chrome?.close()
  await server?.close()
}
