import {fleetAttributes,fleetSurface,splitFleetDetail} from './fleet-finish.js';
// Illustrative traffic on the mapping snapshot, not live counts or navigation.
// XY here is east/north. Only the renderer converts north to negative scene Z.
const ROAD = /^(?:motorway|trunk|primary|secondary|tertiary|unclassified|residential)(?:_link)?$/;
const vehicleName = /^LP[ _/]*(car|bus|truck)(\d)/i;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const key = (p) => p.x + ':' + p.y + ':' + Math.round(p.h * 10);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a, b, t) => ({ x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t, h:a.h+(b.h-a.h)*t });
const move = (p, edge, length) => ({
  x:p.x+edge.dx*length+edge.dy*edge.offset,
  y:p.y+edge.dy*length-edge.dx*edge.offset,
  h:p.h+length*edge.grade,
});

// Preserve one-way order (including OSM -1, already reversed in the export).
// Never turn a sidewalk, the pedestrian skywalk or a ferry route into a road.
function lanes(roads) {
  const edges = [], nodes = new Map();
  function junction(p) {
    const id = key(p);
    if (!nodes.has(id)) nodes.set(id, {incoming:[], outgoing:[]});
    return nodes.get(id);
  }
  for (const r of roads) {
    if (r.walk || !ROAD.test(r.class) || r.width < (r.oneway ? 3 : 5.55)) continue;
    const n = Math.min(8, Math.max(r.oneway ? 1 : 2, Math.trunc(r.lanes || 1)));
    const tracks = r.oneway ? n : Math.floor(n / 2);
    const lane = r.width / n;
    if (lane < 2.55) continue;
    const h = r.deck_m ?? .24, dz = (r.end_m ?? h) - h;
    const points = [];
    let total = 0;
    for (const [i,[x,y]] of r.points.entries()) {
      const p = { x, y, h:r.profile_m?.[i]??h, s:0 };
      if (points.length) {
        const delta = distance(points.at(-1), p);
        if (delta < .025) continue;
        total += delta;
      }
      p.s=total;
      points.push(p);
    }
    if (!total) continue;
    if (!r.profile_m) for (const p of points) p.h += dz * p.s / total;
    for (let j=1; j<points.length; j++) {
      for (let rev=0; rev<(r.oneway ? 1 : 2); rev++) {
        const a=points[j-1+rev], b=points[j-rev];
        const l=distance(a,b), dx=(b.x-a.x)/l, dy=(b.y-a.y)/l;
        for (let k=0; k<tracks; k++) {
          const edge={a,b,l,dx,dy,grade:(b.h-a.h)/l,road:r,
            offset:lane*((n-1)*.5-k), fraction:(k+.5)/tracks, lane, prev:null, next:null};
          edges.push(edge);
          junction(a).outgoing.push(edge);
          junction(b).incoming.push(edge);
        }
      }
    }
  }
  // Pair individual lanes one-to-one. Exact shared OSM vertices only; no
  // distance-based joins between unrelated carriageways or across water.
  for (const {incoming,outgoing} of nodes.values()) {
    // Visual two-phase timing at genuine crossing junctions; merges keep flowing.
    if (incoming.length>=3 && outgoing.length>=3) {
      const major=incoming.reduce((a,b)=>a.road.width>b.road.width?a:b);
      if (incoming.some(a=>Math.abs(a.dx*major.dx+a.dy*major.dy)<.56)) {
        const phase=(Math.abs(Math.floor(major.b.x*13+major.b.y*3))%28);
        for (const e of incoming) {
          e.stop={phase:(phase+(Math.abs(e.dx*major.dx+e.dy*major.dy)<.65?14:0))%28,
            setback:major.road.width/2+3.3};
        }
      }
    }
    const pairs=[];
    for (const a of incoming) for (const b of outgoing) {
      const dot=a.dx*b.dx+a.dy*b.dy;
      if (dot < -.34) continue; // no U-turns
      const left=a.dx*b.dy-a.dy*b.dx;
      const same=a.road===b.road || (a.road.name && a.road.name===b.road.name);
      const turnBias=left>0 ? 1-a.fraction : a.fraction;
      pairs.push({a,b,cost:1-dot+(same ? 0 : .19)+Math.abs(a.fraction-b.fraction)*.38+
        Math.abs(left)*turnBias*.42+Math.abs(a.offset-b.offset)*.025});
    }
    pairs.sort((a,b)=>a.cost-b.cost);
    for (const {a,b} of pairs) if (!a.next && !b.prev) { a.next=b; b.prev=a; }
  }
  return edges;
}

function arcTable(chain,closed) {
  const pts=[],stops=[];
  let length=0;
  function add(p) {
    const d=pts.length ? distance(pts.at(-1),p) : 0;
    if (pts.length && d<.001) return;
    length+=d;
    pts.push({...p,s:length});
  }
  if (!closed) add(move(chain[0].a,chain[0],0));
  for (let i=0;i<chain.length;i++) {
    const a=chain[i],b=chain[(i+1)%chain.length];
    if (a.stop) {
      const s=length+distance(pts.at(-1)||a.a,move(a.b,a,0))-a.stop.setback;
      if (s>18 && (!stops.length || s-stops.at(-1).s>34)) stops.push({s,phase:a.stop.phase});
    }
    if (!closed && i===chain.length-1) {add(move(a.b,a,0));break;}
    const turn=1-a.dx*b.dx-a.dy*b.dy;
    const trim=Math.min(7,1.7+Math.max(0,turn)*4.1+Math.abs(a.offset-b.offset)*1.75);
    const d0=Math.min(trim,a.l*.48),d1=Math.min(trim,b.l*.48);
    const p0=move(a.b,a,-d0), p3=move(b.a,b,d1);
    // The inner lane of a tight bend can have a very short chord. Limit
    // Bézier handles by that chord so the path never loops back on itself.
    const handle=distance(p0,p3)*.49;
    const p1=move(a.b,a,Math.min(0,handle-d0));
    const p2=move(b.a,b,Math.max(0,d1-handle));
    const steps=turn>.1 || Math.abs(a.offset-b.offset)>.4 ? 9 : 3;
    for (let k=0;k<=steps;k++) {
      const t=k/steps;
      const q=mix(p0,p1,t),r=mix(p1,p2,t),s=mix(p2,p3,t);
      add(mix(mix(q,r,t),mix(r,s,t),t));
    }
  }
  if (closed) add(pts[0]);
  // Reserve long buses / trucks for wider corridors without sharp turns.
  const wide=chain.every(e=>e.lane>=3.03 && e.road.width>6.7 && e.road.class!=='residential' &&
    (!e.next || e.dx*e.next.dx+e.dy*e.next.dy>.78));
  return {pts,length,closed,wide,stops,bridge:chain.every(e=>e.road.bridge)};
}

// Exposed to let the same geometry used at runtime be verified in Node.
export function trafficRoutes(map) {
  const links=lanes(map.roads),routes=[];
  const banks=(map.water||[]).filter(w=>w.class==='river').map(w=>w.outline);
  function follow(first) {
    if (first.seen) return;
    let e=first,total=0;
    const chain=[];
    while (e && !e.seen) {
      e.seen=true;total+=e.l;chain.push(e);e=e.next;
    }
    const cycle=e===first;
    if (total<(cycle ? 90 : 240)) return;
    const route=arcTable(chain,cycle);
    if (route.length>80 && (route.bridge || !banks.some(bank=>crossesBank(route.pts,bank)))) routes.push(route);
  }
  for (const edge of links) if (!edge.prev) follow(edge);
  for (const edge of links) follow(edge);
  return routes;
}

function crossesBank(pts,bank) {
  const {x,y}=pts[0];
  let inside=false;
  for (let j=0,k=bank.length-1;j<bank.length;k=j++) {
    const [u,v]=bank[j],[s,t]=bank[k];
    if ((v>y)!==(t>y) && x<(s-u)*(y-v)/(t-v)+u) inside=!inside;
  }
  if (inside) return true;
  // Test edges too: even a single long segment with both ends on shore must
  // not be allowed to cut straight across the Huangpu.
  for (let i=1;i<pts.length;i++) {
    const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y;
    for (let k=bank.length-1,j=0;j<bank.length;k=j++) {
      const u=bank[k][0],v=bank[k][1],s=bank[j][0],t=bank[j][1];
      if (Math.max(u,s)<Math.min(a.x,b.x) || Math.min(u,s)>Math.max(a.x,b.x) ||
          Math.max(v,t)<Math.min(a.y,b.y) || Math.min(v,t)>Math.max(a.y,b.y)) continue;
      const ex=s-u,ey=t-v,det=dx*ey-dy*ex;
      if (Math.abs(det)<1e-9) continue;
      const l=((u-a.x)*ey-(v-a.y)*ex)/det,r=((u-a.x)*dy-(v-a.y)*dx)/det;
      if (l>=0 && l<=1 && r>=0 && r<=1) return true;
    }
  }
  return false;
}

// Binary search in arc length, not control-point count: adjacent GPS samples
// can be 10 cm or 200 m apart. Mutable out parameters keep frame work bounded.
function at(route,s,out) {
  const {pts,length,closed}=route;
  s=closed ? (s+length)%length : clamp(s,0,length);
  let i=0,j=pts.length-1;
  while (i+1<j) {
    const mid=(i+j)>>1;
    if (pts[mid].s<s) i=mid;
    else j=mid;
  }
  const a=pts[i],b=pts[j],t=(s-a.s)/(b.s-a.s);
  out.x=a.x+t*(b.x-a.x);out.y=a.y+t*(b.y-a.y);out.h=a.h+t*(b.h-a.h);
}

function makeFleet(routes,prototypes) {
  let seed=93617;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const kinds={car:[],taxi:[],truck:[],bus:[]};
  for (const p of prototypes) kinds[p.kind].push(p);
  const count=routes.reduce((sum,r)=>sum+r.length,0);
  const spacing=Math.max(79,count/700);
  const fleet=[];
  for (const route of routes) {
    const n=Math.max(1,Math.round(route.length/spacing));
    const pace=route.wide ? 9.8+random()*3.5 : 6.75+random()*2.7;
    const phase=random(),step=route.length/n,cars=[];
    for (let i=0;i<n;i++) {
      const chance=route.wide ? random() : 1;
      const cityChoice=random();
      let variants=chance<.032 ? kinds.truck : chance<.135 ? kinds.bus : cityChoice<.19 ? kinds.taxi : kinds.car;
      if (!variants.length) variants=kinds.car.length ? kinds.car : prototypes;
      const prototype=variants[Math.floor(random()*variants.length)];
      const s=(step*(i+phase+.44*(random()-.5))+route.length)%route.length;
      const car={prototype,index:prototype.count++,route,s,pace,v:pace,
        length:prototype.length??(prototype.kind==='car'||prototype.kind==='taxi'?4.54:10.9),detailed:false};
      cars.push(car);fleet.push(car);
    }
    // Pair only successive cars, including the cyclic seam. Keep gap on
    // approach to red; never queue behind the end of an open path.
    if (n>1) for (let i=0;i<n;i++) cars[i].next=cars[(i+1)%n];
  }
  return fleet;
}

function integrate(fleet,dt,time) {
  for (const c of fleet) {
    let target=c.pace;
    const {route,s,v}=c;
    for (const signal of route.stops) {
      const d=signal.s-s-c.length*.5;
      if (d<0 || d>52) continue;
      const phase=(time+signal.phase)%28;
      // Amber clearance: do not slam the brakes inside the stopping distance.
      if (phase>=11 && !(phase<14 && d<v*.68))
        target=Math.min(target,Math.sqrt(5.2*d),1.7*d);
    }
    if (c.next) {
      let d=c.next.s-s;
      if (d<0 && route.closed) d+=route.length;
      if (d>0 && d<62) {
        const gap=d-.5*(c.length+c.next.length)-2.65;
        target=Math.min(target,Math.max(0,c.next.v+(gap-.92*v)*.83),Math.max(0,gap/dt));
      }
    }
    c.target=target;
  }
  for (const c of fleet) {
    c.v+=clamp(c.target-c.v,-5.2*dt,2.37*dt);
    c.s+=Math.min(c.v,c.target+1.3)*dt;
    if (c.s>=c.route.length) {
      c.s-=c.route.length;
      if (!c.route.closed) c.v=c.pace;
    }
  }
}

// Merge each real GLB prototype's material groups into one vertex-colour
// mesh. No per-car geometries, no modifications to the imported materials.
function bake(THREE,node) {
  const vertices=[],colors=[],normals=[],indices=[];
  const p=new THREE.Vector3(),normal=new THREE.Vector3(),nmat=new THREE.Matrix3();
  const inv=node.matrixWorld.clone().invert();
  node.traverse(child=>{
    if (!child.isMesh) return;
    const src=child.geometry, position=src.attributes.position;
    const local=new THREE.Matrix4().multiplyMatrices(inv,child.matrixWorld);
    nmat.getNormalMatrix(local);
    const base=vertices.length/3;
    const color=child.material.color || new THREE.Color(0x87929b);
    for (let i=0;i<position.count;i++) {
      p.fromBufferAttribute(position,i).applyMatrix4(local);
      vertices.push(p.x,p.y,p.z);
      colors.push(color.r,color.g,color.b);
      if (src.attributes.normal) normal.fromBufferAttribute(src.attributes.normal,i).applyNormalMatrix(nmat);
      else normal.set(0,1,0);
      normals.push(normal.x,normal.y,normal.z);
    }
    if (src.index) for (const idx of src.index.array) indices.push(base+idx);
    else for (let i=0;i<position.count;i++) indices.push(i+base);
  });
  if (!vertices.length) return null;
  const geometry=new THREE.BufferGeometry();
  for (const [name,data] of Object.entries({position:vertices,normal:normals,color:colors}))
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
  geometry.setIndex(indices);
  return geometry;
}

function findVehicles(THREE,model,keep) {
  model.updateMatrixWorld(true);
  const groups=new Map(),sources=[];
  function walk(node) {
    const tag=vehicleName.exec(node.userData.name || node.name);
    if (!tag) {for (const item of node.children) walk(item);return;}
    const key=tag[1]+tag[2];
    if ((!keep||keep.has(tag[1].toLowerCase()))&&!groups.has(key)) {
      const geometry=bake(THREE,node);
      if (geometry) groups.set(key,{key,kind:tag[1].toLowerCase(),geometry,count:0});
    }
    sources.push({node,visible:node.visible});
  }
  walk(model);
  return {sources,prototypes:Array.from(groups.values())};
}

export function createTraffic(THREE,scene,map,model,templates=[]) {
  const routes=trafficRoutes(map);
  const keep=templates.length ? new Set(['car','bus','truck']) : null;
  if(keep)for(const p of templates)keep.delete(p.kind);
  const {sources,prototypes:legacy}=findVehicles(THREE,model,keep);
  const prototypes=[...legacy,...templates.map(p=>({...p,count:0}))];
  const fleet=prototypes.length ? makeFleet(routes,prototypes) : [];
  const root=new THREE.Group();root.name='Shanghai • Road traffic';
  const lightLevel={value:0};
  const body=fleetSurface(THREE,lightLevel);
  const glass=fleetSurface(THREE,lightLevel,{glass:true});
  function instances(geometry,material,count,name) {
    const mesh=new THREE.InstancedMesh(geometry,material,count);
    mesh.name=name;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  for (const p of prototypes) {
    if (!p.count) continue;
    p.fade=new THREE.InstancedBufferAttribute(new Float32Array(p.count),1);
    p.fade.setUsage(THREE.DynamicDrawUsage);
    fleetAttributes(THREE,p.geometry).setAttribute('approach',p.fade);
    p.mesh=instances(p.geometry,body,p.count,'Traffic / '+p.key);
    if(p.detailGeometry){
      const parts=splitFleetDetail(THREE,p.detailGeometry);
      if(parts.body){
        // Fixed capacity, reused every frame; only vehicles near the view
        // get the high mesh. The low draw never draws those same vehicles.
        p.capacity=Math.min(p.count,24);
        p.detailFade=new THREE.InstancedBufferAttribute(new Float32Array(p.capacity),1);
        p.detailFade.setUsage(THREE.DynamicDrawUsage);
        parts.body.setAttribute('approach',p.detailFade);
        p.detail=instances(parts.body,body,p.capacity,'Traffic close / '+p.key);
        p.detail.receiveShadow=true;
        p.detail.count=0;
        if(parts.windows){
          parts.windows.setAttribute('approach',p.detailFade);
          p.glass=instances(parts.windows,glass,p.capacity,'Traffic glass / '+p.key);
          p.glass.count=0;
        }
      }
    }
  }
  if (fleet.length) {
    for (const {node} of sources) {
      node.visible=false;
      node.traverse(child=>{child.userData.trafficSource=true;});
    }
    scene.add(root);
  }
  const bulbs=new THREE.MeshBasicMaterial({vertexColors:false,toneMapped:false});
  const lamps=instances(new THREE.BoxGeometry(1,1,1),bulbs,fleet.length*4,'Traffic / lights');
  const warm=new THREE.Color(0xffebbd),red=new THREE.Color(0xf34732);
  for (let i=0;i<fleet.length*4;i++) lamps.setColorAt(i,i%4<2 ? warm : red);
  const contactAlpha=new THREE.InstancedBufferAttribute(new Float32Array(fleet.length),1);
  let contact=null;
  if(templates.length&&fleet.length){
    const geo=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);
    geo.setAttribute('contactAlpha',contactAlpha);
    const shader=new THREE.ShaderMaterial({uniforms:{uNight:lightLevel},
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3,
      vertexShader:`
        attribute float contactAlpha;varying float vFade;varying vec2 vUv;
        void main(){vFade=contactAlpha;vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}
      `,
      fragmentShader:`
        uniform float uNight; varying float vFade;varying vec2 vUv;
        void main(){
          vec2 f=abs(vUv);float r=pow(f.x,3.8)+pow(f.y,2.1);
          float strength=(1.-smoothstep(.19,.94,r))*vFade*mix(.35,.21,uNight);
          gl_FragColor=vec4(.013,.018,.023,strength);
        }
      `});
    contact=instances(geo,shader,fleet.length,'Traffic / contact shadow');
    contact.renderOrder=-10;
  }
  const transform=new THREE.Object3D(),lamp=new THREE.Matrix4(),matrix=new THREE.Matrix4();
  const ahead={},behind={},point={};
  let enabled=true,night=0,time=0,disposed=false;
  const stats={vehicles:fleet.length,routes:routes.length,templates:prototypes.length,detailed:0,glass:0,types:{},
    sources:sources.length,signals:routes.reduce((sum,r)=>sum+r.stops.length,0)};
  for(const p of prototypes)stats.types[p.kind]=(stats.types[p.kind]||0)+p.count;
  function setNight(value) {
    night=clamp(Number(value)||0,0,1);
    lamps.visible=night>.025;
    bulbs.color.setScalar(night); lightLevel.value=night;
  }
  function update(dt=0,nightAmount=night,camera=null) {
    if (!enabled || disposed || !fleet.length) return;
    setNight(nightAmount);
    let remaining=clamp(dt,0,.5);
    while (remaining>0) {
      const step=Math.min(.05,remaining);
      time+=step;integrate(fleet,step,time);remaining-=step;
    }
    const eye=camera?.position;
    const nearby=eye&&eye.y<90;
    for(const p of prototypes)p.used=0;
    stats.detailed=stats.glass=0;
    for (let i=0;i<fleet.length;i++) {
      const c=fleet[i],{s,route,prototype:p,index,length}=c;
      const wheelbase=length*.38;
      at(route,s,point);at(route,s+wheelbase,ahead);at(route,s-wheelbase,behind);
      const fade=route.closed ? 1 : clamp((Math.min(s,route.length-s)-7)/13,0,1);
      const dx=ahead.x-behind.x, dy=ahead.y-behind.y;
      transform.position.set(point.x,point.h-.012,-point.y);
      transform.rotation.set(0,Math.atan2(dy,dx),Math.atan2(ahead.h-behind.h,Math.hypot(dx,dy)),'YXZ');
      transform.updateMatrix();
      p.mesh.setMatrixAt(index,transform.matrix);
      if(contact){
        lamp.makeScale(length*.59,1,(p.width??(p.kind==='truck'?2.5:1.88))*.71);
        lamp.setPosition(0,.019,0);
        matrix.multiplyMatrices(transform.matrix,lamp);
        contact.setMatrixAt(i,matrix);
        contactAlpha.setX(i,fade);
      }
      const r=c.detailed?59:51;
      const close=!!(p.detail&&nearby&&fade>.01&&stats.detailed<52&&p.used<p.capacity&&
        (eye.x-point.x)**2+(eye.z+point.y)**2+(eye.y-point.h)**2<r*r);
      p.fade.setX(index,close?0:fade);
      c.detailed=close;
      if(close){
        const j=p.used++;
        p.detail.setMatrixAt(j,transform.matrix);
        p.glass?.setMatrixAt(j,transform.matrix);
        p.detailFade.setX(j,fade);
        stats.detailed++;
        if(p.glass)stats.glass++;
      }
      if (!lamps.visible) continue;
      const car=p.kind==='car'||p.kind==='taxi',truck=p.kind==='truck';
      for (let j=0;j<4;j++) {
        const front=j<2;
        const x=front ? (car?2.262:truck?5.46:5.32) : (car?-2.272:truck?-5.47:-5.302);
        const y=car ? (front ? .63 : .71) : .853;
        lamp.makeScale(.105*fade,(front ? .149 : .126)*fade,(car ? .385 : .451)*fade);
        const fitted=p.lampPoints?.[front?'front':'rear'];
        lamp.setPosition(fitted?.[0]??x,fitted?.[1]??y,(j%2?1:-1)*(fitted?.[2]??(car?.574:.882)));
        matrix.multiplyMatrices(transform.matrix,lamp);
        lamps.setMatrixAt(i*4+j,matrix);
      }
    }
    for (const p of prototypes) if (p.mesh) {
      p.mesh.instanceMatrix.needsUpdate=true;
      p.fade.needsUpdate=true;
      if(p.detail){
        for(const m of [p.detail,p.glass])if(m){
          m.count=p.used;m.visible=p.used>0;m.instanceMatrix.needsUpdate=true;
        }
        p.detailFade.needsUpdate=true;
      }
    }
    if (lamps.visible) lamps.instanceMatrix.needsUpdate=true;
    if(contact){contact.instanceMatrix.needsUpdate=true;contactAlpha.needsUpdate=true;}
  }
  function setEnabled(value) {
    enabled=Boolean(value);
    root.visible=enabled;
  }
  function dispose() {
    if (disposed) return;
    disposed=true;
    scene.remove(root);
    for (const {node,visible} of sources) {
      node.visible=visible;
      node.traverse(child=>{delete child.userData.trafficSource;});
    }
    for(const p of prototypes){
      p.mesh?.dispose();p.geometry.dispose();
      p.detail?.dispose();p.detail?.geometry.dispose();
      p.glass?.dispose();p.glass?.geometry.dispose();
      p.detailGeometry?.dispose();
    }
    lamps.dispose();lamps.geometry.dispose();bulbs.dispose();body.dispose();glass.dispose();
    if(contact){contact.dispose();contact.geometry.dispose();contact.material.dispose();}
  }
  update(0,0);
  return {update,setEnabled,setNight,dispose,stats,root};
}
