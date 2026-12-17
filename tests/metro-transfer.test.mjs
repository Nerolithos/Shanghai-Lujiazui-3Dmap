import test from 'node:test'
import assert from 'node:assert/strict'
import east from '../assets/provenance.json' with {type:'json'}
import {createWaterfront,assembleMap} from '../src/waterfront.js'
import {createGround} from '../src/geography.js'
import {createSkywalk} from '../src/skywalk.js'
import {addInlandPlaces} from '../src/puxi-inland.js'
import {centurySquareSite} from '../src/nanjing-century-square.js'
import {stations} from '../src/metro-route.js'
import {findEntry,entryPlan,entrySample} from '../src/metro-access-layout.js'

// Find one continuous path between the two public approaches, avoiding water,
// buildings and other station enclosures. This is a traversability regression,
// not an instruction to follow the route on a real road.
test('a continuous outdoor transfer is possible at all six shared metro stops',()=>{
  const map=addInlandPlaces(assembleMap(east,createWaterfront()))
  const {siteWalls,...square}=centurySquareSite
  map.siteWalls=[...(map.siteWalls||[]),square,...siteWalls]
  const walk=createSkywalk(map,createGround(map))
  function clear(x,y){
    const p=findEntry(stations,x,y)
    if(p){
      const q=entrySample(p.a,p.u,p.s)
      if(q!==null)return p.s<0&&!!q
    }
    return walk.surface(x,y,false)===false
  }
  // Ground-level polylines, in local east/north metres. These sample routes
  // were found on the app's collision surface, not a routing API, and aren't
  // shipped in the client. Check the shared, reversible path at <= 20 cm intervals.
  const paths={
    陆家嘴:[[-141.196,153.607],[-249.196,307.607],[-265.196,319.607],[-277.196,329.607]],
    豫园:[[-1398.246,-635.682]],
    浦东南路:[
      [911.889,-143.131],[919.889,-101.131],[883.889,56.869],[865.889,68.869],
      [855.889,66.869],[823.889,60.869],[813.889,62.869],[811.889,78.869],
      [859.889,116.869],[865.889,130.869],[869.889,182.869],[871.889,190.869],
      [869.889,210.869],[895.889,218.869],[895.889,246.869],[909.889,250.869],
      [903.889,270.869],[865.889,264.869],[863.889,278.869],[861.889,312.869],
      [829.889,350.869],
    ],
    人民广场:[],
    南京东路:[[-1951.8,386.337],[-1939.8,398.337]],
    大世界:[],
  }
  const approach=a=>entryPlan(a,0,-Math.abs(a.approach-a.mouth))
  let count=0
  for(const a of stations){
    const b=stations.find(s=>s.i>a.i&&s.name===a.name)
    if(!b)continue
    assert.notEqual(a.line,b.line)
    const path=[approach(a),...paths[a.name],approach(b)]
    for(let j=1;j<path.length;j++){
      const [x,y]=path[j-1],[u,v]=path[j]
      const n=Math.ceil(Math.hypot(u-x,v-y)/.2)
      for(let i=0;i<=n;i++){
        const X=x+(u-x)*i/n,Y=y+(v-y)*i/n
        assert.ok(clear(X,Y),a.name+' transfer blocked at '+X+', '+Y)
      }
    }
    count++
  }
  assert.equal(count,6)
})
