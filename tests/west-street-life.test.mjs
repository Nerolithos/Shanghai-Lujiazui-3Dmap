import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createWaterfront,assembleMap} from '../src/waterfront.js'
import {planWestStreets} from '../bund/west-street-life.js'
import {createGround} from '../src/geography.js'

test('Puxi posts and tree wells stay on dry ground and clear mapped carriageways, paths and bridge shoulders',()=>{
  const east=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)))
  const west=createWaterfront()
  const map=assembleMap(east,west),ground=createGround(map)
  const {trees,lamps}=planWestStreets(map)
  assert.ok(trees.length>950&&lamps.length>400)
  assert.deepEqual(planWestStreets(map),{trees,lamps})
  const segments=[]
  for(const r of map.roads){
    for(let i=1;i<r.points.length;i++){
      const [ax,ay]=r.points[i-1],[bx,by]=r.points[i]
      if(Math.min(ax,bx)>-1070)continue
      const dx=bx-ax,dy=by-ay,radius=r.width/2+(r.bridge?5:0)+.93
      segments.push({ax,ay,dx,dy,radius,id:r.id})
    }
  }
  for(const {x,y} of [...trees,...lamps]){
    assert.ok(ground.walkable(x,y))
    for(const {ax,ay,dx,dy,radius,id} of segments){
      const t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)))
      if((x-ax-t*dx)**2+(y-ay-t*dy)**2<radius*radius)
        assert.fail('overlap with '+id+' at '+x+','+y)
    }
  }
})
