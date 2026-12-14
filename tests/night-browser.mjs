import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright-core'

const root=process.env.MAP_URL||'http://127.0.0.1:5175'
const out=new URL('../.test-output/pudong-night-v5/',import.meta.url)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
async function run(options,label) {
  const page=await browser.newPage({...options,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
  await page.goto(root+'/?qa=1')
  await page.locator('#app[data-ready=true]').waitFor({timeout:45000})
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const state=()=>page.evaluate(()=>{
    const {scene,state,renderer}=window.__ljz
    const lamps=scene.getObjectByName('Street lamps')
    let show
    scene.traverse(o=>{if(o.material?.uniforms?.uRiverLuminaires)show=o.material.uniforms.uRiverShow.value})
    return {...state(), gl:renderer.getContext().getError(),show, lampLayers:lamps.children.map(o=>o.count),
      weatherVolume:scene.userData.sunVolume.uniforms.uShafts.value}
  })
  await page.locator('[data-go=bund]').click()
  await page.evaluate(()=>{
    const {nav}=window.__ljz
    nav.look(93,13)
  })
  if(label==='desktop'){
    // Fixed cross-river exhibition camera: same projection at 21:00 and 00:30.
    await page.evaluate(()=>{
      const {camera}=window.__ljz
      camera.position.set(-1240,6,-142)
      camera.lookAt(-240,233,-190)
      camera.fov=50;camera.updateProjectionMatrix()
    })
  }
  const observed=[]
  for(const [name,h,night,neon] of [['21-00',21,true,1],['23-59',23+59/60,true,null],['00-30',.5,true,0],['04-30',4.5,true,0],['07-00',7,false,0]]){
    // Use the same range control as an actual drag, not the shader directly.
    await page.locator('#time').evaluate((el,v)=>{
      el.value=String(Math.round(v*60));el.dispatchEvent(new Event('input',{bubbles:true}))
    },h)
    await frame()
    const s=await state()
    assert.equal(s.gl,0);assert.equal(s.lamps.lit,night)
    assert.equal(s.lamps.count,1016)
    assert.deepEqual(s.lampLayers,[1016,1016,1016])
    if(neon!==null)assert.equal(s.show,neon)
    else assert.ok(s.show>0&&s.show<.18)
    assert.ok(s.draws<200)
    observed.push({name,show:s.show,night:s.night,draws:s.draws,lamps:s.lamps})
    if(['21-00','00-30'].includes(name)){
      await page.waitForTimeout(500)
      await page.screenshot({path:new URL(label+'-'+name+'.png',out).pathname})
    }
  }
  assert.deepEqual(errors,[])
  console.log(label,JSON.stringify(observed))
  await page.close()
}
try{
  await run({viewport:{width:1360,height:900}},'desktop')
  await run({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true},'touch')
} finally {await browser.close()}
