// At-grade paving reconstruction. The east and west mall have distinct
// patterns. All alignment comes from the original OSM road ways, including
// the break at Henan Mid Rd. Coordinates and obstacles stay in map metres.
import * as T from 'three'
import { createGround } from './geography.js'
import { kit, geometry, LAMP, METAL, TIMBER } from './city25/fabric.js'

export const promenadeRoadIds=Object.freeze(['w177993351','w226657316','w27041875'])
export const WALK_PAVING_Y=.154
const GOLDEN_WIDTH=4.2, MIN_LANE=2.65
const clamp=T.MathUtils.clamp
const vector=(a,b)=>[b[0]-a[0],b[1]-a[1]]
const cross=([a,b],[x,y])=>a*y-b*x
const hypot=Math.hypot
const scalar=(a,b,j)=>[a[0]+b[0]*j,a[1]+b[1]*j]
const stable=s=>((Math.imul(s,1664525)+1013904223)>>>0)/2**32
function linePoint(line,chain,d){
  d=clamp(d,0,chain.at(-1));
  let i=1;while(i<chain.length-1&&chain[i]<d)i++;
  const a=line[i-1],b=line[i],u=(d-chain[i-1])/(chain[i]-chain[i-1]);
  return scalar(a,vector(a,b),u)
}
function path(line){
  line=line.filter((a,i)=>i===0||hypot(...vector(a,line[i-1]))>.03);
  if(line[0][0]<line.at(-1)[0])line=line.toReversed()
  const chain=[0];for(let j=1;j<line.length;j++)chain.push(chain.at(-1)+hypot(...vector(line[j-1],line[j])));
  const length=chain.at(-1);
  const point=d=>linePoint(line,chain,d);
  const section=d=>{
    const p=point(d),v=vector(point(d-.96),point(d+.96)),l=hypot(...v)||1;
    return {p,v:[v[0]/l,v[1]/l],n:[v[1]/l,-v[0]/l]}
  };
  return {line,chain,length,point,section};
}
function nearMotorCuts(roads,P){
  const {line,chain,length}=P, spans=[]
  for(const r of roads){
    if(r.walk||r.bridge||r.points.length<2||r.class==='service')continue
    for(let j=1;j<r.points.length;j++){
      const a=r.points[j-1],dv=vector(a,r.points[j]),mq=hypot(...dv);
      if(mq<.03)continue;
      for(let i=1;i<line.length;i++){
        const a0=line[i-1],v=vector(a0,line[i]),q=hypot(...v),angle=cross(v,dv);
        if(Math.abs(angle)<.50*q*mq)continue
        const d=vector(a0,a),jOn=cross(d,v)/angle,iOn=cross(d,dv)/angle;
        if(jOn<-.65/mq||jOn>1+.65/mq||iOn<-.45/q||iOn>1+.45/q)continue
        const station=chain[i-1]+iOn*q,w=(r.width*.5+.48)*q*mq/Math.abs(angle);
        spans.push({start:Math.max(0,station-w),end:Math.min(length,station+w),road:r.id})
      }
    }
  }
  const merged=[]
  for(const s of spans.sort((a,b)=>a.start-b.start)){
    if(s.end-s.start<.04)continue
    if(merged.length&&s.start<=merged.at(-1).end)merged.at(-1).end=Math.max(s.end,merged.at(-1).end);
    else merged.push({...s})
  }
  return merged
}
function clearWidth(g,p,n,side,limit){
  if(g.blocked(...p))return .24
  let d=.30;
  while(d<limit){
    if(g.blocked(...scalar(p,n,d*side)))return Math.max(.24,d-.58)
    d+=.49
  }
  return limit
}
function interpolate(values){
  let a=0;
  return d=>{
    while(a>0&&d<values[a].d)a--;
    while(a<values.length-2&&d>values[a+1].d)a++;
    const p=values[a],q=values[Math.min(values.length-1,a+1)],u=clamp((d-p.d)/Math.max(.001,q.d-p.d),0,1);
    return [T.MathUtils.lerp(p.left,q.left,u),T.MathUtils.lerp(p.right,q.right,u)];
  }
}
export function planPromenade(map){
  const walk=createGround(map),byId=new Map(map.roads.map(r=>[r.id,r]));
  const items=[],posts=[],benches=[],stones=[],bins=[];
  for(const [idx,id] of promenadeRoadIds.entries()){
    const row=byId.get(id)
    if(!row||row.points.length<2)continue;
    const P=path(row.points),L=P.length;
    const west=idx===2;
    const cuts=nearMotorCuts(map.roads,P)
    const station=new Set([0,L,...P.chain]);
    for(let d=1.8;d<L;d+=1.8)station.add(d);
    const ordered=[...station].sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>.03)
    if(ordered.at(-1)!==L)ordered.push(L)
    const widths=ordered.map(d=>{
      const {p,n}=P.section(d);
      return {d,left:clearWidth(walk,p,n,-1,west?13.6:10.12),right:clearWidth(walk,p,n,1,west?13.6:10.12)};
    });
    // Preserve the envelope under three samples to smooth incidental map-node
    // spikes without extrapolating into an actual wall.
    const lower=widths.map((r,i)=>({
      d:r.d,left:Math.min(r.left,(widths[Math.max(0,i-1)].left+widths[Math.min(widths.length-1,i+1)].left)*.5+.24),
      right:Math.min(r.right,(widths[Math.max(0,i-1)].right+widths[Math.min(widths.length-1,i+1)].right)*.5+.24)}))
    const ends=interpolate(lower), sections=[]
    const blocked=(s,r=.01)=>cuts.some(o=>s+r>o.start&&s-r<o.end);
    let prev=0;
    for(const cut of [...cuts,{start:L,end:L}]) {
      if(cut.start-prev>.6){
        const a=prev,b=cut.start,times=[a,...ordered.filter(d=>a+.035<d&&d<b-.035),b];
        sections.push(times.map(d=>{
          const {p,n}=P.section(d);
          const [L,R]=ends(d);
          // The west 1999 promenade's 4.2 m red-granite signature sits
          // slightly north of the geometric centre, not over shop fronts.
          const center=west?clamp(2.18,-L+2.75,Math.max(-L+2.75,R-2.75)):0;
          const gLeft=Math.min(center-GOLDEN_WIDTH/2,-.04);
          const gRight=center+GOLDEN_WIDTH/2;
          const divs=west?[-L,Math.max(-L,gLeft-.16),Math.max(-L,gLeft),Math.min(R,gRight),Math.min(R,gRight+.16),R]
            :[-L,Math.max(-L,-7.75),Math.max(-L,-6.25),Math.min(R,6.25),Math.min(R,7.75),R];
          const profile=divs.map(t=>scalar(p,n,t));
          return {d,p,n,profile,left:L,right:R,center};
        }))
      }
      prev=Math.max(prev,cut.end);
    }
    // Place long-axis furniture after all boundaries are known. Avoid doors,
    // cross-streets, and the park boundary at Century Square. No collections
    // of randomized props across the central clear walking lane.
    let lampCount=0;
    for(let d=(idx===0?27:16);d<L-9;d+=(west?25.8:25.5)+stable(lampCount++ +idx*83)*3.6){
      if(blocked(d,5.7))continue
      const {p,n,v}=P.section(d),[l,r]=ends(d);
      const offset=west?Math.min(2.22,r-1.9):0;
      if(l<MIN_LANE||r<MIN_LANE||r-offset<1.8)continue
      const xy=scalar(p,n,offset);
      if(!walk.walkable(...xy))continue;
      posts.push({xy,along:d,west,angle:Math.atan2(v[0],v[1]),side:idx===0?-1:1});
    }
    for(let d=43;d<L-7;d+=43+Math.round(stable(d+idx*177)*15)){
      if(blocked(d,7.4))continue
      const {p,n,v}=P.section(d),[l,r]=ends(d);
      const south=d%2<1;
      const offset=west?(south?Math.min(2.43,r-2.0):-Math.min(7.91,l-2.2)):Math.min((south?r:l)-1.6,8.75)*(south?1:-1)
      if(Math.min(l,r)<4.2||Math.abs(offset)<2.1)continue
      if(p[0]<-2356&&p[0]>-2508&&offset<0)continue // Century Sq on the south frontage
      const xy=scalar(p,n,offset);
      if(!walk.walkable(...xy))continue;
      const angle=Math.atan2(v[0],v[1])+Math.PI*.5
      benches.push({xy,west,angle,style:west?d%5:idx==1?1:0});
      if(d%5>1){
        const side=scalar(xy,v,2.55);
        if(walk.walkable(...side))bins.push({xy:side,angle});
      }
    }
    // Decorative access covers; part of the design, not fabricated survey.
    for(let d=23;d<L-4;d+=27){
      if(blocked(d,1.2))continue
      const {p,n,v}=P.section(d);const [l,r]=ends(d);
      const o=west?Math.min(1.14,r-.56):-Math.min(l-.82,7.85);
      if(walk.blocked(...scalar(p,n,o)))continue
      stones.push({xy:scalar(p,n,o),angle:Math.atan2(v[0],v[1]),west,style:Math.round(d)%3});
    }
    items.push({id,length:L,west,cuts,sections,renderPaving:idx!==0})
  }
  return {items,posts,benches,bins,stones}
}

function pavingMaterial(){
  const m=new T.MeshStandardMaterial({name:'南京路 · 荔枝面花岗岩 / 金带',vertexColors:true,roughness:.76,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'nanjing-stone-v1'
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 nTrav; varying vec2 nStone;\n'+s.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nnTrav=uv;nStone=position.xz;')
    s.fragmentShader='varying vec2 nTrav; varying vec2 nStone;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=nTrav*vec2(1.08,1.69);
      p.x+=mod(floor(p.y+1e-4),2.)*.48;
      vec2 seam=min(fract(p),1.-fract(p));
      float grain=fract(sin(dot(floor(p),vec2(122.70,19.51)))*7338.56);
      float a=max(fwidth(p.x),fwidth(p.y));
      float coarse=1.-smoothstep(.44,1.15,a);
      float grit=sin(nStone.x*101.+sin(nStone.y*47.))*sin(nStone.y*83.+sin(nStone.x*11.));
      float gritMix=(1.-smoothstep(.025,.134,max(fwidth(nStone.x),fwidth(nStone.y))))*.105;
      float fines=sin(nStone.x*.54+cos(nStone.y*.711))*sin(nStone.y*.92);
      float joints=1.-smoothstep(.007,.034+min(.045,a*.8),min(seam.x,seam.y));
      diffuseColor.rgb*=.985+(grain-.47)*.182*coarse-joints*.263*coarse+grit*gritMix+.046*fines;
    `)
  }
  return m
}

function pavingGeometry(item){
  const ps=[],uv=[],col=[],idx=[],c=new T.Color();
  const palettes=item.west?[0xb2a99a,0xb9a99a,0xa26b59,0xb6a89a,0xb3aa9c]:
    [0xc3b49b,0x938474,0xc8b7a0,0x938474,0xb8aa94]
  let base=0
  for(const sections of item.sections){
    for(let j=1;j<sections.length;j++){
      const a=sections[j-1],b=sections[j];
      for(let k=0;k<5;k++){
        if(hypot(...vector(a.profile[k],a.profile[k+1]))<.04&&hypot(...vector(b.profile[k],b.profile[k+1]))<.04)continue
        c.setHex(palettes[k]);
        for(const [point,v] of [[a.profile[k],a],[b.profile[k],b],[b.profile[k+1],b],[a.profile[k+1],a]]){
          ps.push(point[0],WALK_PAVING_Y,-point[1]);
          uv.push(v.d+.09*k,(point[0]-v.p[0])*v.n[0]+(point[1]-v.p[1])*v.n[1]);
          col.push(c.r,c.g,c.b)
        }
        const signed=(a,b,c)=>(ps[a*3]-ps[b*3])*(ps[c*3+2]-ps[b*3+2])-(ps[a*3+2]-ps[b*3+2])*(ps[c*3]-ps[b*3]);
        if(Math.abs(signed(base,base+1,base+2))>.000002)idx.push(base,base+1,base+2);
        if(Math.abs(signed(base,base+2,base+3))>.000002)idx.push(base,base+2,base+3);
        base+=4;
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(ps,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
  return g
}
function lantern(A,west){
  const y=WALK_PAVING_Y,metal=west?0x826a45:0x575859,lens=0xffd689,h=west?5.78:6.34;const n=8;
  A.cyl(0,0,.2,y,y+.18,0x8e8372,0,10,.163)
  A.cyl(0,0,.138,y+.18,y+.65,metal,METAL,n,.079)
  A.cyl(0,0,.079,y+.652,h-.3,metal,METAL,n,.061)
  A.cyl(0,0,.078,h-.32,h,metal,METAL,n,.050)
  if(west){
    for(const side of [-1,1]){
      const x=side*.54;
      A.bar([0,h-.99,0],[x,h-.365,0],.048,metal,METAL);
      A.box(x,0,.38,.27,h-.371,h-.286,metal,METAL)
      A.box(x,0,.33,.203,h-.484,h-.369,lens,LAMP)
      A.box(x,0,.455,.346,h-.285,h-.197,metal,METAL)
      A.box(x,0,.34,.244,h-.216,h-.159,0x9b8054,METAL)
    }
  }else{
    A.box(0,0,1.64,.153,h-.085,h+.031,metal,METAL)
    for(const x of [-.59,.59])A.box(x,0,.386,.127,h-.118,h-.081,0xffdf9f,LAMP)
  }
}
function bench(A,west,style){
  const y=WALK_PAVING_Y,w=west&&style>2?2.04:2.61,d=.59;
  for(const x of [-w*.355,w*.355]){
    A.box(x,0,.44,.47,y,y+.375,0x79776d)
    A.box(x,0,.47,.521,y+.352,y+.399,0x969187)
  }
  if(!west&&style){
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const x=s*(w*.34+j*.23),z=s*j*.193;
      A.box(x,z,.19,.57,y+.417,y+.468,0x875137,TIMBER)
    }
  }
  for(let j=-2;j<=2;j++){
    const z=j*.113;
    A.box(0,z,w,.102,y+.398,y+.471,j%2===0?0x835a46:0x76503d,TIMBER)
  }
  if(west&&style>1){
    for(const x of [-w*.377,w*.377]){
      A.bar([x,y+.32,-d*.26],[x,y+.943,-d*.49],.039,0x635744,METAL);
      A.bar([x,y+.69,-d*.27],[x,y+.675,d*.32],.032,0x5e5a50,METAL);
    }
    for(let j=0;j<2;j++)A.box(0,-d*.49,w,.08,y+.73+j*.123,y+.815+j*.123,0x805340,TIMBER)
  }
}
function drain(A,west,style){
  const y=WALK_PAVING_Y,r=.392+style*.048;
  A.cyl(0,0,r,y-.002,y+.013,west?0x76644d:0x93877a,0,16)
  A.cyl(0,0,r*.88,y+.014,y+.022,west?0x51463c:0x675d53,0,16)
  for(let j=0;j<7;j++){
    const az=j*.55,l=r*(.67-.003*j);
    const xy=[Math.sin(az)*l,Math.cos(az)*l];
    A.bar([xy[0]*.43,y+.032,xy[1]*.43],[xy[0],y+.032,xy[1]],.013,0x9c8a69,METAL,3)
  }
}
function disposal(A){
  const y=WALK_PAVING_Y,c=0x645c50;
  A.box(0,0,.46,.58,y,y+.725,c,METAL)
  A.box(0,0,.51,.639,y+.724,y+.824,0x7f7e73,METAL)
  A.panel(0,.301,.241,y+.57,y+.724,0x383631)
  A.panel(0,.302,.229,y+.32,y+.37,0x929988)
}
export function createPromenadeSurface(map,sharedMaterial,lit){
  const group=new T.Group(),plan=planPromenade(map),stone=pavingMaterial();
  const {items,posts,benches,bins,stones}=plan
  group.name='南京东路 · 两段铺装与街具';
  let pavementTriangles=0,streetTriangles=0
  for(const item of items){
    if(!item.renderPaving)continue;
    const mesh=new T.Mesh(pavingGeometry(item),stone);
    mesh.receiveShadow=true;mesh.name=item.west?'南京路金带 – 1999':'南京东路东拓 – 2020';
    group.add(mesh);pavementTriangles+=mesh.geometry.index.count/3
  }
  const N=kit({xy:[0,0]},()=>[0,0,0,0]);
  for(const q of posts)N.frame(q.xy[0],-q.xy[1],q.angle,()=>lantern(N,q.west))
  for(const q of benches)N.frame(q.xy[0],-q.xy[1],q.angle,()=>bench(N,q.west,q.style))
  for(const q of stones)N.frame(q.xy[0],-q.xy[1],q.angle,()=>drain(N,q.west,q.style))
  for(const q of bins)N.frame(q.xy[0],-q.xy[1],q.angle,()=>disposal(N))
  if(N.bins[0].ix.length){
    const m=new T.Mesh(geometry(N.bins[0]),sharedMaterial);
    m.name='黄铜灯具 / 榉木座椅 / 城市暗纹窨井盖';m.receiveShadow=true;
    streetTriangles+=N.bins[0].ix.length/3;group.add(m);
  }
  // One draw call for all subtly luminous lamps' small grazing pools, no
  // extra real-time point lights/shadow maps. Fade after midnight, not off.
  const pools=new T.InstancedMesh(new T.PlaneGeometry(7.2,5.6).rotateX(-Math.PI*.5),
    new T.ShaderMaterial({uniforms:{lit},
      vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float lit;varying vec2 p;void main(){gl_FragColor=vec4(.86,.62,.36,.265*lit*pow(max(0.,1.-dot(p,p)),3.));}`,
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),posts.length);
  posts.forEach((p,i)=>pools.setMatrixAt(i,new T.Matrix4().setPosition(p.xy[0],WALK_PAVING_Y+.007,-p.xy[1])));
  pools.name='南京路 · 背景暖光罩';pools.computeBoundingSphere();pools.visible=false;if(posts.length)group.add(pools)
  const summary={pavementTriangles,streetTriangles,meters:items.reduce((s,x)=>s+x.length,0),lamps:posts.length,seats:benches.length,drains:stones.length,skippedCrossings:items.reduce((s,x)=>s+x.cuts.length,0)}
  return {group,summary,plan,update(night,hour){
    lit.value=night*(hour<5.7 ? .72 : 1);pools.visible=lit.value>.001;
  }}
}
