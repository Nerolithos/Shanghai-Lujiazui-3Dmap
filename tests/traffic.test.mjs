import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {trafficRoutes,createTraffic} from '../src/traffic.js';

const map=JSON.parse(readFileSync(new URL('../assets/provenance.json',import.meta.url)));
const street={class:'primary',oneway:true,walk:false,lanes:1,width:4.25,deck_m:.24,points:[[0,0],[400,0]]};

test('only full-width roads, direction preserved, right-hand lanes and elevation changes',()=>{
  const roads=[
    {...street,walk:true}, {...street,class:'cycleway'}, {...street,class:'footway',bridge:true},
    {...street,class:'steps'}, {...street,width:2.2}, {...street,oneway:false,width:7.5,lanes:2},
  ];
  const paths=trafficRoutes({roads});
  assert.equal(paths.length,2);
  const points=paths.map(path=>path.pts);
  assert.equal(points[0][0].y,-1.875);
  assert.equal(points[1][0].y,1.875);
  assert.ok(points[1][0].x>points[1].at(-1).x);
  const [single]=trafficRoutes({roads:[{...street,points:[[400,0],[0,0]],deck_m:7,end_m:4}]});
  assert.deepEqual(single.pts.map(p=>p.h),[7,4]);
  assert.ok(single.pts.at(-1).x<single.pts[0].x);
});

test('no interpolation across an unconnected gap or the river',()=>{
  const water=[{class:'river',outline:[[150,-8],[151,-8],[151,8],[150,8]]}];
  assert.equal(trafficRoutes({roads:[street],water}).length,0);
  const [bridge]=trafficRoutes({roads:[{...street,bridge:true,deck_m:9}],water});
  assert.ok(bridge.pts.every(p=>p.h===9));
  const a={...street,points:[[0,0],[158,0]]},
    b={...street,points:[[158.02,0],[158.02,180]]};
  assert.equal(trafficRoutes({roads:[a,b]}).length,0);
  b.points[0][0]=158;
  const [turn]=trafficRoutes({roads:[a,b]});
  assert.ok(turn.pts.length>=8);
  assert.ok(turn.pts.every(p=>Math.min(Math.abs(158-p.x),Math.abs(p.y))<2));
});

test('actual Pudong roads produce repeatable continuous right-of-way paths',()=>{
  const routes=trafficRoutes(map);
  assert.ok(routes.length>=60 && routes.some(p=>p.closed));
  const laneMeters=routes.reduce((t,p)=>t+p.length,0);
  assert.ok(laneMeters>40000);
  assert.deepEqual(trafficRoutes(map).map(r=>r.length),routes.map(r=>r.length));
  for (const r of routes) {
    assert.ok(r.pts.every(p=>p.h===.24)); // no traffic on elevated pedestrian decks
    assert.ok(r.pts.every((p,i)=>!i || p.s>r.pts[i-1].s));
    for (let i=2;i<r.pts.length;i++) {
      const [a,b,c]=r.pts.slice(i-2,i+1);
      assert.ok((b.x-a.x)*(c.x-b.x)+(b.y-a.y)*(c.y-b.y)>0,
        'inner turn must not double back on itself');
    }
    if (r.closed) assert.ok(Math.hypot(r.pts[0].x-r.pts.at(-1).x,r.pts[0].y-r.pts.at(-1).y)<.001);
  }
});

// Use the actual shipped GLB vertex buffers, submeshes and materials, not stand-in boxes.
// Narrow the scene to relevant nodes for Node, which lacks HTML image decoding.
async function loadStreetActors() {
  const b=readFileSync(new URL('../assets/Lujiazui.glb',import.meta.url));
  const n=b.readUint32LE(12),json=JSON.parse(b.toString('utf8',20,20+n));
  const selected=json.nodes.map((node,i)=>/^LP[ _/]*(?:car|bus|truck)\d/i.test(node.name)?i:-1).filter(i=>i>=0);
  const boat=json.nodes.findIndex(node=>node.name==='LP / Riverbus');
  assert.ok(boat>=0 && selected.length>1000);
  json.scenes=[{nodes:[...selected,boat]}];json.scene=0;
  const data=Buffer.from(JSON.stringify(json));
  const padded=Math.ceil(data.length/4)*4;
  const subset=Buffer.concat([b.subarray(0,20),data,Buffer.alloc(padded-data.length,32),b.subarray(20+n)]);
  subset.writeUInt32LE(subset.length,8);subset.writeUInt32LE(padded,12);
  const glb=await new GLTFLoader().parseAsync(subset.buffer.slice(subset.byteOffset,subset.byteOffset+subset.byteLength),'');
  return {model:glb.scene,expected:selected.length};
}

test('runtime uses real GLB fleet, lamps, smooth motion, toggling and disposal',async t=>{
  const {model,expected}=await loadStreetActors();
  const scene=new THREE.Scene();scene.add(model);
  const start=performance.now();
  const traffic=createTraffic(THREE,scene,map,model);
  t.diagnostic(JSON.stringify({init:performance.now()-start,...traffic.stats}));
  assert.equal(traffic.stats.sources,expected);
  assert.equal(traffic.stats.templates,15);
  assert.ok(traffic.stats.vehicles>400 && traffic.stats.vehicles<1000);
  assert.equal(model.children.filter(c=>c.visible).length,1);
  assert.match(model.children.find(c=>c.visible).name,/Riverbus/i);
  const root=scene.children.find(c=>c!==model);
  assert.ok(root.children.length<=16);
  const lamp=root.children.find(c=>c.name.includes('lights'));
  assert.equal(lamp.visible,false);
  const cars=root.children.filter(c=>c!==lamp);
  assert.ok(cars.every(m=>m.isInstancedMesh && m.geometry.getAttribute('color').count>100));
  const p=new THREE.Matrix4();
  let moved=0;
  const prev=cars.map(m=>m.instanceMatrix.array.slice());
  traffic.update(.05,1);
  assert.equal(lamp.visible,true);
  for (let i=0;i<cars.length;i++) {
    const m=cars[i];
    for (let j=0;j<m.count;j++) {
      m.getMatrixAt(j,p);
      const before=prev[i];
      const x=before[j*16+12],z=before[j*16+14];
      const dx=p.elements[12]-x,dz=p.elements[14]-z;
      assert.ok(Math.abs(p.elements[13]-.228)<1e-4);
      if (m.geometry.attributes.approach.getX(j)<.01) continue;
      assert.ok(Math.hypot(dx,dz)<.7);
      if (dx*p.elements[0]+dz*p.elements[2]>.03) moved++;
    }
  }
  assert.ok(moved>traffic.stats.vehicles*.85);
  traffic.setEnabled(false);
  const frozen=cars[0].instanceMatrix.array.slice();
  traffic.update(.12,0);assert.equal(root.visible,false);
  assert.deepEqual(frozen,cars[0].instanceMatrix.array);
  traffic.setEnabled(true);traffic.update(.12,0);assert.equal(lamp.visible,false);
  const run=performance.now();
  for (let i=0;i<150;i++) traffic.update(.1,1);
  t.diagnostic('150 night updates: '+(performance.now()-run).toFixed(1)+' ms');
  assert.ok(root.children.every(m=>m.instanceMatrix.array.every(Number.isFinite)));
  traffic.dispose();traffic.dispose();
  assert.equal(scene.children.length,1);assert.ok(model.children.every(c=>c.visible));
});

test('Shanghai templates replace road bodies, retain static-source suppression and batch nearby real glass',async t=>{
  const {createFleetTemplates}=await import('../src/fleet-templates.js');
  const templates=createFleetTemplates();
  assert.equal(templates.length,11);
  assert.equal(new Set(templates.map(x=>x.key)).size,11);
  const {model,expected}=await loadStreetActors();
  const scene=new THREE.Scene();scene.add(model);
  const flow=createTraffic(THREE,scene,map,model,templates);
  const {root,stats}=flow;
  assert.equal(stats.sources,expected);
  assert.equal(model.children.filter(c=>c.visible).length,1);
  for(const k of ['car','taxi','bus','truck'])assert.ok(stats.types[k]>0);
  const lod=root.children.filter(x=>x.name.startsWith('Traffic close / '));
  assert.equal(lod.length,11);
  const taxi=root.children.find(x=>x.name.startsWith('Traffic / Taxi'));
  assert.ok(taxi);
  const m=new THREE.Matrix4(),camera=new THREE.PerspectiveCamera();
  let j=0;while(j<taxi.count-1&&taxi.geometry.attributes.approach.getX(j)<.9)j++;
  taxi.getMatrixAt(j,m);camera.position.setFromMatrixPosition(m);camera.position.y+=2.4;
  flow.update(0,0,camera);
  assert.equal(taxi.geometry.attributes.approach.getX(j),0);
  assert.ok(stats.detailed>0&&stats.detailed<=52);
  assert.ok(stats.glass>0&&stats.glass<=stats.detailed);
  const closeGlass=root.getObjectByName(taxi.name.replace('Traffic /','Traffic glass /'));
  assert.ok(closeGlass.visible&&closeGlass.material.transparent&&!closeGlass.material.depthWrite);
  assert.ok(closeGlass.geometry.index.count>12);
  assert.ok(lod.every(x=>x.count<=24));
  camera.position.y=600;flow.update(.03,1,camera);
  assert.equal(stats.detailed,0);assert.equal(stats.glass,0);
  assert.ok(lod.every(x=>!x.visible));
  const low=root.children.filter(x=>x.name.startsWith('Traffic / ')&&!/shadow|lights/.test(x.name));
  const farTris=low.reduce((n,x)=>n+(x.geometry.index?.count??x.geometry.attributes.position.count)*x.count/3,0);
  assert.ok(farTris<650000);
  assert.ok(root.getObjectByName('Traffic / lights').visible);
  t.diagnostic(JSON.stringify({types:stats.types,farTris,fullFleet:stats.vehicles}));
  flow.dispose();assert.ok(model.children.every(c=>c.visible));
});
