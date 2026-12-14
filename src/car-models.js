// Original street-scale studies, not scans. All dimensions in metres, nose +X.
// Cabin stations: backlight foot, rear header, roof apex, windshield header, cowl.
import {BufferGeometry,Float32BufferAttribute,Color,Vector3} from 'three';

const profiles=[
  ['sport',4.72,1.83,1.44,0x315e96,[-1.71,-.96,-.24,.43,1.13],1.45,.90],
  ['city',4.27,1.81,1.57,0xe1e6e4,[-1.95,-1.53,-.48,.44,1.36],1.36,.94],
  ['arc',4.72,1.85,1.44,0xb63340,[-1.97,-1.04,-.34,.39,1.37],1.44,.91],
  ['executive',5.06,1.88,1.49,0x323842,[-1.89,-1.08,-.32,.47,1.19],1.54,.92],
  ['wave',4.80,1.88,1.46,0x85aeb9,[-1.93,-1.02,-.36,.35,1.26],1.46,.94],
];
const ink=0x15202b, satin=0x8a96a4, chrome=0xdce3e9, pane=0x7793a3;
const tire=0x20242a, led=0xf3faff, red=0xff2931;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const up=[0,1,0];

function build([key,length,width,h,paint,[tail,r0,mid,r1,cowl],axle,belt],near) {
  const pos=[],color=[],finish=[],uv=[],cache=new Map();
  const end=length/2-.035,w=width/2,ev=key==='wave'||key==='arc',hatch=key==='city';
  const a=new Vector3(),b=new Vector3(),n=new Vector3();
  // Subdivide the cabin and long grille strips before fitting the silhouette.
  // UVs stay in full-pane space so the glass shader never repeats by segment.
  let cabin=false;
  function face(out,tint,f,...points){
    if(near && points.length===4){
      const [v0,v1,v2,v3]=points;
      const count=(a,b,c,d)=>{
        const extent=i=>Math.max(Math.abs(a[i]-b[i]),Math.abs(c[i]-d[i]));
        if(cabin)return Math.max(1,Math.ceil(extent(0)/.226));
        if(points.every(p=>Math.abs(p[0])>=end-.001))return Math.max(1,Math.ceil(extent(2)/.184));
        return 1;
      };
      const nx=count(v0,v1,v3,v2),ny=count(v0,v3,v1,v2);
      if(nx>1||ny>1){
        const p=(u,v)=>mix(mix(v0,v1,u),mix(v3,v2,u),v);
        for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
          const l=i/nx,r=(i+1)/nx,d=j/ny,t=(j+1)/ny;
          patch(out,tint,f,[p(l,d),p(r,d),p(r,t),p(l,t)],l,r,d,t);
        }
        return;
      }
    }
    patch(out,tint,f,points);
  }
  function patch(out,tint,f,points,l=0,r=1,d=0,t=1) {
    if(!cache.has(tint))cache.set(tint,new Color(tint).toArray());
    const rgb=cache.get(tint);
    const reversed=a.fromArray(points[1]).sub(b.fromArray(points[0])).cross(n.fromArray(points[2]).sub(b)).dot(n.fromArray(out))<0;
    const ids=points.length===3?[0,1,2]:[0,1,2,0,2,3];
    if(reversed)ids.reverse();
    for(const i of ids) {
      pos.push(...points[i]);color.push(...rgb);finish.push(f);
      uv.push(i===1||i===2?r:l,i>=2?t:d);
    }
  }
  // Closed, slightly tapered upholstered volumes and hard trim.
  function block(x,y,z,l,d,t,tint,f=3,lean=0) {
    const p=(i,j,k)=>[x+(i*l+j*lean)/2,y+j*d/2,z+k*t/2];
    for(const s of [-1,1]){
      face([s,0,0],tint,f,p(s,-1,-1),p(s,1,-1),p(s,1,1),p(s,-1,1));
      face([0,s,0],tint,f,p(-1,s,-1),p(1,s,-1),p(1,s,1),p(-1,s,1));
      face([0,0,s],tint,f,p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s));
    }
  }
  const arch=.378,rad=.335;
  const stations=[-end,-end+.22,0,end-.22,end];
  if(near)stations.push(-end+.085,tail,cowl,end-.085);
  if(near) for(const x of [-axle,axle]){
    stations.push(x-arch,x+arch);
    for(let i=0;i<=10;i++)stations.push(x+arch*Math.cos(Math.PI*i/10)*.996);
  }
  stations.sort((a,b)=>a-b);
  function section(x,s){
    const dx=Math.abs(Math.abs(x)-axle),tip=Math.max(0,Math.abs(x)-end+.22)/.22;
    const u=w-.129*tip**1.66;
    const y=near&&dx<arch-.0001?.335+Math.sqrt(arch**2-dx**2):.158;
    const hood=Math.max(0,(x-cowl)/(end-cowl));
    const top=belt-(ev?.242:.159)*(.36*hood+.64*hood**3)-.069*Math.max(0,(tail-x)/(end+tail))**2;
    const p=(v,z)=>[x,v,s*z];
    return [p(y,u-.045+.04*Math.min(1,(y-.158)/.2)),p(top-(ev?.052:.092),u),p(top-.021,u-.035),p(top-.005,u-.10),p(top+.014,0)];
  }
  for(const s of [-1,1]){
    const side=[0,0,s],nose=[s,0,0];
    let prev;
    for(const x of stations.filter((v,i)=>!i||v-stations[i-1]>.00001)) {
      const ring=section(x,s);
      if(prev) {
        for(let j=0;j<4;j++){
          if(near&&j===0&&Math.abs(x)>end-.45&&Math.abs(prev[0][0])>end-.45){
            for(const [k,t] of [[0,.18],[.18,.45],[.45,.7],[.7,.89],[.89,1]])
              face(side,paint,0,mix(prev[0],prev[1],k),mix(ring[0],ring[1],k),
                mix(ring[0],ring[1],t),mix(prev[0],prev[1],t));
          }else if(near&&j===3){
            for(let m=0;m<4;m++)face(up,paint,0,mix(prev[j],prev[j+1],m/4),mix(ring[j],ring[j+1],m/4),
              mix(ring[j],ring[j+1],(m+1)/4),mix(prev[j],prev[j+1],(m+1)/4));
          }else face(j<2?side:up,paint,0,prev[j],ring[j],ring[j+1],prev[j+1]);
        }
        if(near){
          const inset=p=>[p[0],p[1],p[2]*.72];
          face([0,-1,0],ink,2,prev[0],ring[0],inset(ring[0]),inset(prev[0]));
          if(ring[0][1]>.18||prev[0][1]>.18){
            const hub=[x>0?axle:-axle,.335,s*w*.72];
            face(side,ink,2,inset(ring[0]),inset(prev[0]),hub);
            const lip=p=>[p[0]+(p[0]-hub[0])*.062,p[1]+(p[1]-hub[1])*.068,p[2]+s*.006];
            const rim=p=>[p[0],p[1],p[2]+s*.01];
            face(side,paint,0,rim(ring[0]),rim(prev[0]),lip(prev[0]),lip(ring[0]));
          }
        }
      }
      prev=ring;
    }
    const cap=section(s*end,1);
    for(let j=0;j<3;j++){
      const rev=p=>[p[0],p[1],-p[2]];
      if(near&&j===0){
        const edge=t=>mix(cap[0],cap[1],t);
        for(const [k,t] of [[0,.18],[.18,.45],[.45,.7],[.7,.89],[.89,1]])
          face(nose,paint,0,edge(k),edge(t),rev(edge(t)),rev(edge(k)));
      }else face(nose,paint,0,cap[j],cap[j+1],rev(cap[j+1]),rev(cap[j]));
      if(j===2){
        for(const dir of [-1,1]){
          const outer=dir===1?cap[3]:rev(cap[3]);
          const steps=near?4:1;
          const low=[s*end,cap[3][1],0];
          for(let m=0;m<steps;m++){
            const p=mix(outer,cap[4],m/steps),q=mix(outer,cap[4],(m+1)/steps);
            const bottom=mix(outer,low,(m+1)/steps);
            if(m===0)face(nose,paint,0,p,q,bottom);
            else face(nose,paint,0,p,q,bottom,mix(outer,low,m/steps));
          }
        }
      }
    }
    // Recessed cabin with separate pillar trim and glass, tapering across roof.
    cabin=true;
    const roofWidth=w-(hatch?.194:.235);
    const p0=[tail,belt-.027,s*(w-.061)],p1=[r0,h-(ev?.116:.078),s*roofWidth],
      p2=[mid,h-.038,s*(roofWidth+.024)],p3=[r1,h-(ev?.105:.076),s*roofWidth],
      p4=[cowl,belt-.03,s*(w-.062)];
    const center=p=>[p[0],p[1]+.038,0];
    for(const [l,r] of [[p1,p2],[p2,p3]]){
      const shoulder=p=>[p[0],p[1]+.023,p[2]*.922];
      face(up,paint,0,l,r,shoulder(r),shoulder(l));
      face(up,ev?ink:paint,ev?3:0,shoulder(l),shoulder(r),center(r),center(l));
    }
    const posts=near?.037:.06;
    for(const [low,high,dir] of [[p0,p1,-1],[p4,p3,1]]){
      const edge=p=>mix(p,center(p),posts);
      face([dir,1,0],paint,0,low,high,edge(high),edge(low));
      face([dir,1,0],pane,1,edge(low),edge(high),center(high),center(low));
    }
    const sill=t=>mix(p0,p4,t),rear=sill(hatch?.058:.115),front=sill(.962);
    const pillar=(mid-tail)/(cowl-tail);
    face(side,paint,0,p0,rear,mix(p1,p2,.13),p1);
    face(side,paint,0,front,p4,p3,mix(p3,p2,.06));
    for(const [i,j,k,l] of [[rear,sill(pillar-.017),mix(p2,p1,.061),mix(p1,p2,.13)],
                            [sill(pillar+.017),front,mix(p3,p2,.06),mix(p2,p3,.061)]]){
      const low=mix(i,l,.078),low2=mix(j,k,.078),hi=mix(k,j,.063),hi2=mix(l,i,.063);
      face(side,pane,1,low,low2,hi,hi2);
      face(side,ev?ink:chrome,3,i,j,low2,low);
      face(side,paint,0,hi,hi2,l,k);
    }
    face(side,ink,3,sill(pillar-.017),sill(pillar+.017),mix(p2,p3,.061),mix(p2,p1,.061));
    cabin=false;
    // Lamps with slim wraparound returns.
    for(const dir of [-1,1]){
      const y=dir===1?(ev?.517:.599):.695;
      const q=(z,dy,delta=0)=>[dir*(end+.016+delta),y+dy+(ev&&dir>0?.11*(z-.38):0),s*z];
      const inner=key==='executive'?.418:.366;
      const lamp=(tint,f,d,lo,hi)=>face([dir,0,0],tint,f,q(inner,lo,d),q(w-.16,lo+.025,d),q(w-.16,hi+.042,d),q(inner,hi,d));
      lamp(ink,3,0,-.061,.065);
      lamp(dir>0?led:red,4,.004,-.008,near?.022:.053);
      if(!near)continue;
      const corner=(x,dy)=>[dir*(end-x),y+dy+(ev&&dir>0?.04:0),s*(w-.129+.129*(1-(1-x/.22)**1.66)+.006)];
      for(const [x,t] of [[0,.085],[.085,.22]]){
        const slope=a=>a*(dir>0?(ev?.56:.35):.076);
        face(side,ink,3,corner(x,slope(x)-.04),corner(t,slope(t)),corner(t,slope(t)+.064),corner(x,slope(x)+.07));
        const bead=(a,b)=>{const v=corner(a,b);v[2]+=s*.005;return v;};
        face(side,dir>0?led:red,4,bead(x,slope(x)+.017),bead(t,slope(t)+.017),bead(t,slope(t)+.042),bead(x,slope(x)+.042));
      }
      if(dir===1&&key==='sport') for(const z of [.417,.578])
        face([1,0,0],led,4,q(z,-.038,.008),q(z+.036,-.035,.008),q(z+.064,.032,.008),q(z+.035,.032,.008));
      if(dir<0&&(ev||hatch))face([-1,0,0],red,4,q(0,0,.01),q(.4,0,.01),q(.4,.018,.01),q(0,.018,.01));
    }
    for(const x of [-axle,axle]){
      const slices=near?20:8;
      const wheel=(i,r,z)=>[x+Math.cos(i*2*Math.PI/slices)*r,rad+Math.sin(i*2*Math.PI/slices)*r,s*(w+z)];
      for(let i=0;i<slices;i++){
        const strip=(r,z,r2,z2,tint,f)=>face(side,tint,f,wheel(i,r,z),wheel(i+1,r,z),wheel(i+1,r2,z2),wheel(i,r2,z2));
        const radial=[Math.cos((i+.5)*2*Math.PI/slices),Math.sin((i+.5)*2*Math.PI/slices),0];
        face(radial,tire,2,wheel(i,rad,-.199),wheel(i+1,rad,-.199),wheel(i+1,rad,0),wheel(i,rad,0));
        if(near){
          strip(rad,0,.309,.016,tire,2);
          strip(.309,.016,.224,.017,tire,2);
          strip(.224,.017,.211,.017,satin,3);
          face(side,ink,3,wheel(i,.211,.017),wheel(i+1,.211,.017),wheel(i,0,.017));
          if(i%(ev?2:4)===0){
            strip(.063,.024,.211,.019,ev?satin:chrome,3);
            face(side,satin,3,wheel(i,.064,.024),wheel(i+1,.064,.024),wheel(i+2,.21,.019));
          }
          face(side,satin,3,wheel(i,.063,.026),wheel(i+1,.063,.026),wheel(i,0,.026));
        }else{
          face(side,tire,2,wheel(i,rad,.02),wheel(i+1,rad,.02),wheel(i,0,.02));
          face(side,satin,3,wheel(i,.211,.025),wheel(i+1,.211,.025),wheel(i,0,.025));
        }
      }
    }
    if(!near)continue;
    // Seats and head restraints visible through both side windows.
    for(const x of [mid+.22,r0+.14]){
      block(x,belt+.054,s*.382,.135,.342,.455,key==='executive'?0x8f6b4f:0x3c4651,3,-.069);
      block(x-.036,belt+.244,s*.382,.122,.145,.241,0x343b46,3,-.021);
    }
    const mx=cowl-.237;
    block(mx,belt+.042,s*(w-.032),.105,.04,.17,ink);
    block(mx,belt+.086,s*(w+.049),.117,.094,.186,paint,0,-.032);
    block(mx-.071,belt+.086,s*(w+.049),.01,.073,.15,satin);
    for(const x of [mid+.19,mid-.69]){
      block(x,belt-.115,s*(w+.004),.157,.027,.017,ev?ink:chrome);
      block(x-.01,belt-.13,s*(w+.004),.129,.006,.018,ink);
    }
    for(const x of [mid,cowl-.18,Math.max(-axle+.45,tail+.32)]){
      const bottom=.239;
      const gap=(u,y)=>[u,y,s*(w+.002-.045*(belt-(ev?.052:.092)-y)/(belt-(ev?.052:.092)-.158))];
      face(side,ink,3,gap(x,bottom),gap(x+.007,bottom),gap(x+.007,belt-.091),gap(x,belt-.091));
    }
    block(0,.199,s*(w-.033),2*(axle-.41),.052,.029,ink);
  }
  if(near){
    block(0,.26,0,(end-.17)*2,.19,w*1.41,ink);
    block(.42,belt+.018,0,.48,.076,.238,ink);
    block(cowl-.32,belt+.012,0,.29,.079,1.39,ink);
    block((tail+cowl)/2,belt+.023,0,cowl-tail-.295,.022,1.51,0x262c32);
    // Front graphics: twin vertical inlets, chrome slats, light bar or swept fins.
    const grille=(z,y,l,d,tint,f=3,offset=.009)=>block(end+offset,y,z,.005,d,l,tint,f);
    grille(0,.298,1.24,.143,ink);
    if(key==='sport'){
      for(const s of [-1,1]){
        grille(s*.178,.561,.345,.215,chrome);
        grille(s*.178,.561,.319,.192,ink,3,.016);
        for(let i=1;i<=7;i++) grille(s*(i*.04+.017),.561,.009,.176,satin,3,.022);
      }
    }else if(key==='executive'){
      grille(0,.534,.804,.294,chrome);
      grille(0,.534,.777,.266,ink,3,.015);
      for(const y of [.459,.529,.599]) grille(0,y,.739,.015,satin,3,.021);
    }else if(hatch){
      grille(0,.619,.742,.025,led,4);
      grille(0,.42,1.009,.042,ink);
    }else if(key==='wave'){
      for(const s of [-1,1]) for(let i=0;i<3;i++){
        const p=(z,d)=>[end+.015,.394+i*.048+d,s*z];
        face([1,0,0],led,4,p(.476+i*.039,0),p(.718,.023),p(.718,.037),p(.476+i*.039,.012));
      }
    }
    for(const s of [-1,1]){
      block(s*(end+.029),s>0?.352:.445,0,.009,.112,.426,ev||hatch?0x6dd196:0x28549a);
      block(s*(end+.031),s>0?.221:.218,0,.007,.043,1.31,ink);
    }
  }
  // Shape the whole greenhouse together. A continuous arch carries the header
  // into the windscreen; the same deformation also fits the trim and pillars.
  const clamp=t=>Math.min(1,Math.max(0,t));
  const stationsX=[tail,r0,mid,r1,cowl];
  const roofY=[belt-.027,h-(ev?.116:.078),h-.038,h-(ev?.105:.076),belt-.03];
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2],u=Math.abs(z)/w;
    if(x>tail&&x<cowl&&y>belt){
      const j=stationsX.findIndex(v=>v>x);
      const old=roofY[j-1]+(roofY[j]-roofY[j-1])*(x-stationsX[j-1])/(stationsX[j]-stationsX[j-1]);
      const t=(x-mid)/(x>mid?cowl-mid:tail-mid);
      const target=belt-.029+(h-.038-belt+.029)*(1-t**(ev?1.92:hatch&&x<mid?4.5:2.48));
      pos[i+1]+=(target-old)*clamp((y-belt)/Math.max(.06,old-belt));
      pos[i+2]*=1-.039*clamp((y-belt)/.42);
    }
    // Rounded leading corners and a lower return around the number plate.
    const f=clamp((Math.abs(x)-end+.438)/.438);
    if(f>0){
      const dip=Math.max(0,y-.43),chin=Math.max(0,.336-y);
      pos[i]-=Math.sign(x)*f*f*((x>0?(ev?.247:.16):.114)*u*u
        +(x>0&&ev?1.78:.65)*dip*dip+2.46*chin*chin);
    }
  }
  const geo=new BufferGeometry();
  for(const [k,v,size] of [['position',pos,3],['finish',finish,1],['color',color,3],['uv',uv,2]])
    geo.setAttribute(k,new Float32BufferAttribute(v,size));
  geo.computeVertexNormals();
  // Share normals across adjacent body panels, but not across creases,
  // unpainted parts or the glass/paint boundary.
  if(near){
    const normals=geo.attributes.normal,groups=new Map();
    for(let i=0;i<finish.length;i++)if(finish[i]<=1){
      const hash=finish[i]+':'+pos.slice(i*3,i*3+3).map(x=>Math.round(x*10000)).join('/');
      if(!groups.has(hash))groups.set(hash,[]);
      groups.get(hash).push([i,new Vector3().fromBufferAttribute(normals,i)]);
    }
    for(const vs of groups.values())for(const [i,v] of vs){
      const sum=new Vector3();
      for(const [,other] of vs)if(v.dot(other)>.38)sum.add(other);
      sum.normalize();normals.setXYZ(i,sum.x,sum.y,sum.z);
    }
  }
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}

export function createCarTemplates(){
  return profiles.map(profile=>{
    const [key,length,width]=profile;
    const ev=key==='arc'||key==='wave';
    const lamp=dir=>{
      const z=.589,y=dir<0?.716:ev?.563:.623;
      const corner=(dir<0?.114:ev?.247:.16)*(2*z/width)**2;
      const roll=(dir>0&&ev?1.78:.65)*(y-.43)**2;
      return [dir*(length/2-.015-corner-roll),y,z];
    };
    return {key:'car-'+key,kind:'car',length,width,geometry:build(profile,false),detailGeometry:build(profile,true),
      lampPoints:{front:lamp(1),rear:lamp(-1)}};
  });
}
