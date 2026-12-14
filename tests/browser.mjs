// End-to-end smoke: run against the actual dist/ build, with an isolated
// local Chrome session. LJZ_URL can instead point to a preview already running.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {preview} from 'vite'

const root='.test-output/final/'
await mkdir(root,{recursive:true})
const server=process.env.LJZ_URL ? null : await preview({preview:{
  port:4191,host:'127.0.0.1',strictPort:true
}})
const url=new URL(process.env.LJZ_URL||server.resolvedUrls.local[0])
url.searchParams.set('qa','1')
const errors=[]
let browser
try {
  browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']})
  async function load(touch=false) {
    const page=await browser.newPage({viewport:touch?{width:393,height:852}:{width:1440,height:900},
      hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'})
    page.setDefaultTimeout(10000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.goto(url.href)
    await page.waitForSelector('#app[data-ready=true]',{timeout:65000})
    await page.waitForSelector('#loader',{state:'hidden'})
    return page
  }
  const read=p=>p.evaluate(()=>window.__ljz.state())
  const shot=async(p,n)=>{
    await p.waitForTimeout(410)
    await p.screenshot({path:root+n+'.png'})
  }
  const page=await load()
  const start=await read(page)
  assert.equal(start.mode,'walk')
  assert.deepEqual(start.walk,[120,-280])
  assert.equal(start.assets.buildings,1437)
  assert.equal(start.assets.anchors,4)
  assert.ok(start.traffic.vehicles>500 && start.traffic.sources>1000)
  const car=()=>page.evaluate(()=>{
    const group=window.__ljz.scene.getObjectByName('Pudong • Road traffic')
    return Array.from(group.children[0].instanceMatrix.array.slice(0,160))
  })
  const firstCars=await car()
  await shot(page,'Street')
  assert.notDeepEqual(firstCars,await car())
  await page.mouse.move(700,400)
  await page.mouse.down();await page.mouse.move(836,354,{steps:6});await page.mouse.up()
  assert.notEqual((await read(page)).yaw,start.yaw)
  await page.mouse.wheel(0,-150)
  await page.waitForTimeout(130)
  assert.ok((await read(page)).fov<start.fov)
  await page.keyboard.down('w');await page.waitForTimeout(510);await page.keyboard.up('w')
  const next=await read(page)
  assert.ok(Math.hypot(next.walk[0]-start.walk[0],next.walk[1]-start.walk[1])>.35)
  console.log('Street: real pointer, zoom, keyboard, 1,439 building nodes and traffic motion verified.')
  for (const [id,h] of [['tower',561],['swfc',474],['jinmao',340.1],['pearl',351]]) {
    await page.click('[data-go='+id+']')
    assert.equal((await read(page)).position[1],h)
    if(id==='tower'){
      await page.click('[data-level="1"]')
      assert.equal((await read(page)).position[1],546)
      await page.click('[data-level="2"]')
      assert.equal((await read(page)).position[1],583.4)
    }
    if(id==='pearl')await page.click('#cycle')
    await shot(page,id)
  }
  assert.ok((await read(page)).night>.9)
  await page.click('[data-go=atlas]')
  await shot(page,'Night')
  await page.click('#play')
  const t=(await read(page)).time
  await page.waitForTimeout(360)
  assert.notEqual((await read(page)).time,t)
  await page.click('#play')
  await page.fill('#time','1032')
  assert.equal(await page.textContent('#clock'),'17:12')
  await page.waitForTimeout(2250)
  await shot(page,'Atlas')
  console.log('Observation deck altitudes and clock verified; atlas metrics:',await read(page))
  await page.click('#layers')
  await page.uncheck('#traffic')
  assert.equal(await page.evaluate(()=>window.__ljz.scene.getObjectByName('Pudong • Road traffic').visible),false)
  await page.check('#traffic')
  await page.click('[data-mode=height]')
  await page.locator('.lz-pin:visible').first().waitFor()
  await page.fill('#map-search','世纪大到')
  await page.locator('.lz-hit').first().click()
  assert.equal((await read(page)).selection,'世纪大道')
  await shot(page,'Avenue')
  await page.fill('#map-search','shanghaizhongxin')
  await page.locator('.lz-hit').first().click()
  assert.match((await read(page)).selection,/上海中心/)
  await shot(page,'Search')
  await page.keyboard.press('Escape')
  assert.equal((await read(page)).selection,null)
  await page.fill("#map-search","上海新帝豪")
  await page.locator(".lz-hit").first().click()
  const residential = await read(page)
  assert.match(residential.selection,/上海新帝豪/)
  assert.equal(residential.mode,"focus")
  assert.equal(residential.street.facades.draws,0)
  assert.ok(await page.evaluate(()=>window.__ljz.scene.getObjectByName("Search • selection").children.length>0))
  await page.keyboard.press("Escape")
  await page.click('#brand')
  assert.deepEqual((await read(page)).walk,start.walk)
  await page.click('#help');await page.waitForSelector('dialog[open]');await page.click('#dismiss')
  console.log('Traffic layers, roof labels, street typo, pinyin, Escape and home verified.')
  await page.close()
  const mobile=await load(true)
  await shot(mobile,'Mobile')
  const cd=await mobile.context().newCDPSession(mobile)
  const pad=await mobile.locator('#touchpad').boundingBox()
  assert.ok(pad)
  const x=pad.x+pad.width/2,y=pad.y+pad.height/2
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-29}]})
  await mobile.waitForTimeout(415)
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  assert.ok((await read(mobile)).walk[1]>start.walk[1])
  await mobile.tap('[data-go=tower]')
  assert.equal((await read(mobile)).position[1],561)
  await mobile.tap('[data-go=atlas]')
  await shot(mobile,'MobileAtlas')
  assert.equal((await read(mobile)).mode,'atlas')
  console.log('393px touch emulation: joystick, deck and atlas passed.')
  assert.deepEqual(errors,[])
} finally {
  if(errors.length)console.error(errors.slice(0,3))
  await browser?.close()
  await server?.close()
}
