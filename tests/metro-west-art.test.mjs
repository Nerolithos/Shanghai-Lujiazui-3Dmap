// Headless geometry/UV regressions only. metro-west-art-browser.mjs also
// exercises real text, image atlases and shading in Chrome/WebGL.
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Raycaster} from 'three'
import {stations,lines} from '../src/metro-route.js'
import {worldHeight,grade} from '../src/metro-access-layout.js'
import {entrances} from '../src/metro-entrances.js'
import {createTrain} from '../src/metro-train.js'
import {disposeTree} from '../src/metro-geometry.js'
import {westFinish} from '../src/metro-west-art.js'
import {westStair} from '../src/metro-west-portals.js'

function stubCanvas(t){
  const old=globalThis.document
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},
    {get:(o,k)=>o[k]??(()=>{})})
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
}

test('portal detail is lazy, hysteretic and released after departure',t=>{
  stubCanvas(t)
  const root=entrances(),camera={position:new Vector3()}
  t.after(()=>root.userData.dispose())
  assert.equal(root.children.length,stations.length)
  assert.ok(root.children.every(e=>!e.userData.corridor.children.length))
  for(const entry of root.children){
    const {corridor}=entry.userData
    const place=y=>{
      camera.position.copy(entry.position)
      camera.position.y+=y
      root.userData.updateLOD(camera)
    }
    place(600)
    assert.equal(corridor.children.length,0)
    place(122)
    assert.equal(corridor.visible,false)
    place(97)
    const detail=corridor.children[0]
    assert.ok(detail&&corridor.visible)
    let live=0
    detail.traverse(o=>{
      if(!o.geometry)return
      live++
      o.geometry.addEventListener('dispose',()=>live--)
    })
    assert.ok(live>0)
    place(132)
    assert.ok(corridor.visible)
    place(160)
    assert.ok(!corridor.visible)
    place(30)
    assert.equal(corridor.children[0],detail)
    place(600)
    assert.equal(corridor.children.length,0)
    assert.equal(live,0)
  }
})

test('each new entrance has a distinct finish and clear eye-height descent',t=>{
  stubCanvas(t)
  const root=entrances(),set=new Set()
  t.after(()=>root.userData.dispose())
  const ray=new Raycaster()
  for(const a of stations.slice(5)){
    assert.ok(westStair(a.theme)&&westFinish[a.theme])
    set.add(westFinish[a.theme].join(' '))
    const entry=root.children[a.i]
    root.userData.updateLOD({position:entry.position})
    entry.updateMatrixWorld(true)
    const toWorld=(x,s)=>entry.localToWorld(new Vector3(x,worldHeight(a,s)-grade+1.65,-s))
    for(const x of [-2.4,0,2.4]){
      const path=[-1.5,2,6.4,12,14].map(s=>toWorld(x,s))
      for(let i=0;i<path.length-1;i++){
        const from=path[i],to=path[i+1],delta=to.clone().sub(from)
        ray.far=delta.length()
        ray.set(from,delta.normalize())
        const hit=ray.intersectObject(entry,true)[0]
        assert.ok(!hit,a.theme+' at x='+x+' into '+hit?.object.name)
      }
    }
  }
  assert.equal(set.size,stations.length-5)
})

test('the LED display follows station state without redrawing or changing unrelated signs',t=>{
  stubCanvas(t)
  for(const n of [2,8,10,14]){
    const train=createTrain(n),first=lines[n].stops[0],second=lines[n].stops[1]
    const mesh=train.car.children[0].children.find(o=>o.material?.map)
    const uv=mesh.geometry.getAttribute('uv'),map=mesh.material.map,version=map.version
    const showed=new Set()
    const idx=(n===8||n===10)?16:32
    const rest=uv.array.slice(idx)
    for(const id of lines[n].stops){
      for(const current of [false,true]){
        train.show(id,current)
        const v=uv.version
        showed.add(uv.array.slice(0,8).join(','))
        for(let j=8;j<idx;j+=8)assert.deepEqual(uv.array.slice(j,j+8),uv.array.slice(0,8))
        train.show(id,current)
        assert.equal(uv.version,v)
        assert.deepEqual(uv.array.slice(idx),rest)
        assert.equal(map.version,version)
      }
    }
    assert.ok(first!==second&&showed.size===2*lines[n].stops.length)
    const prev=uv.version
    train.show(stations.find(a=>a.line!==n).i,false)
    assert.equal(uv.version,prev)
    disposeTree(train.car)
  }
})
