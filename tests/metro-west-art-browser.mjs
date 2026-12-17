// Independent contact sheet source. See metro-browser.mjs for in-map
// collision, walk, door and trip checks. No dev server or test hooks needed.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {stations} from '../src/metro-route.js'

const out=process.env.LJZ_CAPTURE_DIR||'.test-output/metro-art'
await mkdir(out,{recursive:true})
const errors=[]
const browser=await chromium.launch({
  channel:'chrome',headless:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']
})
try{
  const page=await browser.newPage({viewport:{width:1100,height:668}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.route('**/*',route=>{
    const url=new URL(route.request().url()),path=url.pathname
    if(url.origin!=='http://127.0.0.1')return route.abort()
    if(path==='/')return route.fulfill({contentType:'text/html; charset=utf-8',body:
      '<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three.module.js"}}</script><style>body{margin:0}</style>'})
    const source=/^\/three\.(module|core)\.js$/.test(path)?'node_modules/three/build':
      /^\/metro-[a-z-]+\.js$/.test(path)?'src':null
    if(!source)return route.fulfill({status:204})
    return route.fulfill({contentType:'text/javascript; charset=utf-8',
      path:fileURLToPath(new URL('../'+source+path,import.meta.url))})
  })
  await page.goto('http://127.0.0.1/')
  const start=await page.evaluate(async()=>{
    const [T,{entrances},{buildStation},{stations,createJourney},{top,grade}]=await Promise.all([
      import('three'),import('/metro-entrances.js'),import('/metro-station.js'),import('/metro-route.js'),import('/metro-access-layout.js')
    ])
    const camera=new T.PerspectiveCamera(61,1100/668,.055,2000)
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(1100,668);document.body.append(renderer.domElement)
    const city=new T.Scene(),root=entrances()
    city.background=new T.Color(0xb9d5e4)
    const sky=new T.HemisphereLight(0xf4f9ff,0xcfc3aa,1.72),sun=new T.DirectionalLight(0xfff2cf,1.97)
    sun.position.set(4,11,5)
    const pavement=new T.Mesh(new T.BoxGeometry(85,.25,33),new T.MeshStandardMaterial({color:0xadafa8}))
    pavement.position.set(0,-.127,14.5)
    // A neutral test ground with the same opening as the city mesh.
    // Keep it out of the visual budget for station interiors.
    for(const sign of [-1,1]){
      const edge=new T.Mesh(new T.BoxGeometry(39,.25,12.07),pavement.material)
      edge.position.set(sign*(3.43+19.5),0,-8.035-14.5)
      pavement.add(edge)
    }
    const back=new T.Mesh(new T.BoxGeometry(85,.25,13),pavement.material)
    back.position.set(0,0,-20.57-14.5);pavement.add(back)
    city.add(root,sky,sun,pavement)
    const status=()=>{
      let tris=0,meshes=0
      root.traverseVisible(o=>{if(o.geometry){tris+=o.geometry.index.count/3;meshes++}})
      return {tris,meshes,detailed:root.children.filter(e=>e.userData.corridor.visible).length}
    }
    camera.position.set(0,1500,500)
    root.userData.updateLOD(camera)
    const overview=status()
    let station,trip
    window.shot=(i,what)=>{
      let scene
      const entry=root.children[i]
      if(what==='entry'||what==='side'||what==='slope'){
        scene=city
        const original=entry.position.clone(),az=entry.rotation.y
        root.children.forEach(e=>e.visible=e===entry)
        camera.position.copy(original)
        root.userData.updateLOD(camera)
        entry.position.set(0,0,0);entry.rotation.y=0
        pavement.position.y=-.127-grade+(stations[i].theme.startsWith('people')?.022:.103)
        if(what==='entry'){
          camera.position.set(-1.38,1.84,8.68);camera.lookAt(0,1.95,-.41)
        }else if(what==='side'){
          camera.position.set(-12.6,5.81,5.3);camera.lookAt(0,1.91,-5.35)
        }else{
          // Same change of basis as the street renderer, but expressed in
          // entrance-local coordinates. The landing is in the interior.
          station?.dispose()
          trip=createJourney(i).state;station=buildStation(trip)
          station.root.position.y=-top;city.add(station.root)
          camera.position.set(0,1.65,-1.82);camera.lookAt(0,-3,-11.54)
        }
        renderer.render(city,camera)
        if(what==='slope'){station.scene.add(station.root);station.root.position.y=0}
        entry.position.copy(original);entry.rotation.y=az
      }else{
        if(what==='hall'){
          camera.position.set(.12,7.65,-24.38);camera.lookAt(.12,8.53,-34)
        }else if(what==='pier'){
          camera.position.set(2.62,7.68,-35.61);camera.lookAt(5.57,8.38,-39.31)
        }else if(what==='platform'){
          camera.position.set(-9.56,1.65,-69.25);camera.lookAt(.51,2.23,-63.1)
        }else if(what==='wall'){
          camera.position.set(11.22,1.65,-62.4);camera.lookAt(12.53,1.92,-58.11)
        }else if(what==='car'){
          station.update({...trip,phase:'docked',doors:1})
          camera.position.set(-8.991,1.649,-75.548);camera.lookAt(.124,1.34,-75.548)
        }else if(what==='led'){
          const centred=stations[i].line===2||stations[i].line===14
          const x=centred?6.5:10.97
          camera.position.set(x-1.49,1.611,-75.548);camera.lookAt(x,centred?2.08:1.96,-75.548)
        }
        scene=station.scene
        renderer.render(scene,camera)
      }
      const {calls,triangles}=renderer.info.render
      const gl=renderer.getContext()
      return {calls,triangles,gl:gl.getError(),url:renderer.domElement.toDataURL('image/jpeg',.94)}
    }
    window.cleanup=()=>{
      station?.dispose();camera.position.set(0,1500,500)
      root.children.forEach(e=>e.visible=true);root.userData.updateLOD(camera)
      const end=status()
      root.userData.dispose();renderer.dispose()
      return end
    }
    return overview
  })
  assert.equal(start.detailed,0)
  assert.ok(start.tris<45000&&start.meshes<=stations.length,JSON.stringify(start))
  const frames=[]
  for(const {i,theme} of stations.filter(s=>s.i>=5)){
    for(const shot of ['entry','side','slope','hall','pier','platform','wall','car','led']){
      const {url,calls,triangles,gl}=await page.evaluate(([i,view])=>window.shot(i,view),[i,shot])
      assert.equal(gl,0)
      assert.ok(triangles>250&&triangles<95000&&calls<=45,JSON.stringify({i,shot,calls,triangles}))
      const name=theme+'-'+shot+'.jpg'
      const bytes=Buffer.from(url.split(',')[1],'base64')
      await writeFile(out+'/'+name,bytes)
      frames.push({name,calls,triangles,bytes:bytes.length})
    }
  }
  const end=await page.evaluate(()=>window.cleanup())
  assert.deepEqual(end,start)
  assert.deepEqual(errors,[])
  await writeFile(out+'/frames.json',JSON.stringify({overview:start,frames},null,2))
  console.log({overview:start,frames:frames.length,maxTriangles:Math.max(...frames.map(f=>f.triangles)),
    maxCalls:Math.max(...frames.map(f=>f.calls)),errors})
} finally { await browser.close() }
