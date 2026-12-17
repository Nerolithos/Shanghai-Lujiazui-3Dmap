// Four independent facade studies, plus the Art Deco annex across Zhejiang Road.
// Photographic / archival scope is recorded in docs/nanjing-promenade.md.
import {BRICK,GLASS,LAMP,LIGHT,METAL,TILE,TIMBER,WALL, clean, loop, local, mix, radial, rect, xyz} from './city25/fabric.js'

const {sin,cos,PI,hypot}=Math
const neutral=0x8f8c80, oldIron=0x263432, warmer=0xceb487
const WARM=15, MUSEUM=16;
const bronze=0x63543e, gold=0xe7b977, glass=0x59636b, skyGlass=0x71848d, dark=0x262c2c
const tone=(palette,index)=>palette[((index%palette.length)+palette.length)%palette.length]
const group=(p,n)=>Array.from({length:n},(_,i)=>(i+.5)*p/n-p/2)
const shade=(hex,k)=>((Math.max(0,Math.min(255,Math.round((hex>>>16)*k)))<<16)|(Math.max(0,Math.min(255,Math.round(((hex>>>8)&255)*k)))<<8)|Math.max(0,Math.min(255,Math.round((hex&255)*k))))
const dot=([x,z],[a,b])=>x*a+z*b
const norm=(a,b)=>{const d=hypot(b[0]-a[0],b[1]-a[1]);return d<.001?[1,0]:[(b[1]-a[1])/d,(a[0]-b[0])/d]}
function inset(q,d){
  return q.map((p,i)=>{
    const u=norm(q[(i+q.length-1)%q.length],p),v=norm(p,q[(i+1)%q.length]);
    const r=d/Math.max(.42,1+dot(u,v));
    return [p[0]-r*(u[0]+v[0]),p[1]-r*(u[1]+v[1])]
  })
}
function landmarkEdge(q,direction){
  let best;
  loop(q,(a,b,i)=>{
    const n=norm(a,b),score=Math.max(0,dot(n,direction))**3*hypot(a[0]-b[0],a[1]-b[1]);
    if(!best||score>best.score)best={a,b,i,n,score};
  });
  return best
}
function vertex(q,d){return q.reduce((p,a)=>dot(a,d)>dot(p,d)?a:p,q[0])}
function verge(A,q,y,h,d,color,k=0){
  let u=0;
  loop(q,(a,b,i)=>{
    const n=norm(a,b),l=hypot(a[0]-b[0],a[1]-b[1]),B=[a[0]+n[0]*d,a[1]+n[1]*d],C=[b[0]+n[0]*d,b[1]+n[1]*d];
    A.face(color,k,[xyz(B,y),xyz(B,h),xyz(C,h),xyz(C,y)],[u,y,u,h,u+l,h,u+l,y]);
    A.face(shade(color,1.05),k,[xyz(a,h),xyz(b,h),xyz(C,h),xyz(B,h)]);
    A.face(shade(color,.77),0,[xyz(B,y),xyz(C,y),xyz(b,y),xyz(a,y)]);
    // Miter-free rounded corners are small stone step facets, not cracks.
    const V=norm(b,q[(i+2)%q.length]);
    if(Math.abs(V[0]-n[0])+Math.abs(V[1]-n[1])>1e-5){
      const P=[b[0]+V[0]*d,b[1]+V[1]*d];
      A.face(color,k,[xyz(C,y),xyz(C,h),xyz(P,h),xyz(P,y)]);
      A.face(shade(color,1.05),k,[xyz(b,h),xyz(P,h),xyz(C,h)]);
    }
    u+=l;
  });
}
function roof(A,q,y,wall,trim){
  const walk=inset(q,.48);
  A.cap(walk,y+.087,0x797369,TILE);
  verge(A,q,y-.26,y-.08,.22,trim);verge(A,q,y-.08,y+.80,.084,wall);
  verge(A,q,y+.80,y+.92,.126,trim)
}
function cuts(A,q,minY,on){
  // Roof service equipment deliberately lies inboard of street silhouettes.
  const {a,b,n}=landmarkEdge(q,[0,1])
  const w=hypot(a[0]-b[0],a[1]-b[1]),p=mix(a,b,.63);
  A.frame(p[0]-n[0]*Math.min(7,w*.3),p[1]-n[1]*Math.min(7,w*.3),Math.atan2(n[0],n[1]),()=>{
    const wh=Math.min(5.8,w*.25);
    A.box(0,0,wh,3.1,minY,minY+1.53,on,BRICK);
    A.box(0,0,wh+.22,3.31,minY+1.53,minY+1.66,0x8f9088);
    for(const x of [-1,1])A.box(x*wh*.24,.8,.41,.89,minY+1.66,minY+2.01,0x535957,METAL);
    A.panel(.0,1.574,Math.min(1.7,wh*.45),minY+.28,minY+1.0,0x494643,TIMBER)
  })
}
function sill(A,x,z,w,y,frame,reach=.36){
  A.box(x,z+reach*.28,w,reach,y-.086,y+.034,frame)
}
function fenestra(A,x,z,w,y,h,{frame,window=glass,cross=true,light=false,jamb=.095,sillDepth=.36,camber=0}={}){
  const k=light?WALL:GLASS;
  A.panel(x,z+.014,w+2*jamb,y-jamb,y+h+jamb,frame);
  A.panel(x,z+.027,w,y,y+h,window,k,w*.5,h*.65);
  sill(A,x,z,w+.25,y,frame,sillDepth)
  if(cross)A.detail(()=>{
    A.panel(x,z+.052,.038,y,y+h,shade(frame,.69),METAL);
    A.panel(x,z+.049,w,.55*h+y,.55*h+y+.049,shade(frame,.62),METAL);
    if(camber)A.box(x,z+.045,w+.18,.20,h+y+.06,h+y+.15,frame);
  });
}
function arch(A,x,z,w,y,h,{rise=w*.31,jamb=.22,deep=.26,frame=0xcbbda2,window=glass,bull=false,dayOnly=false}={}){
  const r=w/2,s=y+h-rise,segments=bull?14:10;
  const k=dayOnly?0:WALL;
  const pos=(i,rr=r,rr2=rise,zz=z)=>[x+cos(PI*i/segments)*rr,s+sin(PI*i/segments)*rr2,zz];
  const uv=pts=>pts.flatMap(([u,v])=>[(u-x+r)/w*2.1,(v-y)/h*1.64]);
  const pane=[[x-r,y,z],[x+r,y,z],[x+r,s,z],[x-r,s,z]];
  A.face(window,k,pane,uv(pane));
  let prev=pos(0),outer=pos(0,r+jamb,rise+jamb,z+deep);
  for(let i=1;i<=segments;i++){
    const next=pos(i),edge=pos(i,r+jamb,rise+jamb,z+deep),solid=next.map((v,j)=>j===2?z+deep:v),inners=prev.map((v,j)=>j===2?z+deep:v);
    A.face(window,k,[[x,s,z],prev,next],uv([[x,s,z],prev,next]));
    A.face(i%3===0?shade(frame,.94):frame,0,[inners,solid,edge,outer]);
    A.face(shade(frame,.72),0,[prev,next,solid,inners]);
    prev=next;outer=edge;
  }
  for(const sign of [-1,1]){
    A.box(x+sign*(r+jamb/2),z+deep*.49,jamb,deep,y,s,frame);
    A.box(x+sign*(r+jamb/2),z+deep*.6,jamb+.08,deep+.13,s-.075,s+.08,frame);
  }
  A.detail(()=>{
    A.box(x,z+deep*.97,jamb*1.22,.25,s+rise+.02,s+rise+jamb+.16,shade(frame,1.08));
    if(!dayOnly){
      A.panel(x,z+.05,.05,y,y+h-.07,oldIron,METAL);
      A.panel(x,z+.055,w-.04,s-.018,s+.025,oldIron,METAL);
      for(const side of [-1,1])A.bar([x,s,z+.05],[x+side*.39*w,s+.56*rise,z+.05],.020,oldIron,METAL);
    }
  })
}
function stroke2d(A,x,y,X,Y,z,w,c){
  const d=hypot(X-x,Y-y),u=(Y-y)*w/(2*d),v=(x-X)*w/(2*d);
  A.face(c,METAL,[[x-u,y-v,z],[x+u,y+v,z],[X+u,Y+v,z],[X-u,Y-v,z]]);
}
function balco(A,x,z,w,y,depth,col,iron=oldIron,banister='cast'){
  A.box(x,z+depth/2,w,depth,y-.19,y,col);
  A.box(x,z+depth/2,w+.13,depth+.12,y-.07,y+.034,shade(col,1.042));
  const q=z+depth-.056,hh=banister==='stone'?.86:1.03;
  A.box(x,q,w-.10,.10,y+hh-.070,y+hh,iron)
  A.box(x,q,w-.10,.080,y+.103,y+.15,iron)
  for(const s of [-1,1]){
    A.box(x+s*(w*.5-.08),q,.13,.13,y,y+hh+.05,iron);
    if(depth>.38)A.box(x+s*(w*.5-.08),z+depth*.51,.080,Math.max(.12,depth-.16),y+hh-.069,y+hh,iron)
    A.box(x+s*w*.31,z+depth*.22,.21,depth*.45,y-.41,y-.19,shade(col,.88))
  }
  A.detail(()=>{
    let count=Math.min(19,Math.max(3,Math.floor(w/(banister==='stone'?.34:.32))));
    for(const s of group(w-.23,count)){
      const l=x+s;
      if(banister==='stone'){
        A.box(l,q,.12,.15,y+.13,y+.245,iron);
        A.box(l,q,.09,.10,y+.245,y+.716,iron);
        A.box(l,q,.12,.15,y+.716,y+.82,iron);
      }else{
        A.panel(l,q+.009,.026,y+.14,y+hh-.05,iron,METAL);
        if(count<16){
          stroke2d(A,l-.09,y+.45,l,y+.63,q+.028,.026,iron);
          stroke2d(A,l,y+.63,l+.09,y+.45,q+.028,.026,iron);
          stroke2d(A,l+.09,y+.45,l,y+.29,q+.028,.026,iron);
          stroke2d(A,l,y+.29,l-.09,y+.45,q+.028,.026,iron);
        }
      }
    }
  })
}
function pier(A,x,z,w,y,h,facade,vein,kind='square',coat=BRICK){
  const pad=kind==='square'?.49:.60;
  if(kind==='round'){
    A.cyl(x,z,w*.5,y+.30,h-.37,facade,coat,10,w*.42);
    A.cyl(x,z,w*.63,y+.087,y+.31,vein,0,10,w*.51);
    A.cyl(x,z,w*.61,h-.36,h-.12,vein,0,10,w*.72);
  }else{
    A.box(x,z,w,pad,y+.31,h-.34,facade,coat,1.9,1.1);
    A.box(x,z+.045,w+.181,pad+.108,y+.095,y+.31,vein);
    A.box(x,z+.05,w+.114,pad+.125,h-.36,h-.115,vein);
  }
  A.box(x,z+.09,w+.23,pad+.165,h-.12,h,vein);
  A.box(x,z,w+.27,pad+.17,y,y+.095,vein);
  A.detail(()=>{
    if(kind==='round'){
      for(const s of [-1,1])A.box(x+s*w*.62,z+.045,w*.25,.071,h-.28,h-.15,shade(vein,.89));
      return
    }
    for(let i=1;i<=3;i++)A.panel(x+w*(i-2)*.233,z+pad/2+.006,.024,y+.46,h-.49,shade(facade,.84));
  })
}
function carved(A,x,z,w,y,h,col){
  const d=w*.50,t=h*.50
  A.face(col,0,[[x-d,y,z],[x,y+t,z+.11],[x+d,y,z]]);
  A.face(shade(col,.79),0,[[x-d,y,z],[x+d,y,z],[x,y-t,z+.11]]);
  const dx=w*.145;
  A.detail(()=>{
    A.bar([x-d,y,z],[x-dx,y-t*.27,z+.107],.051,col,0,3);
    A.bar([x+dx,y-t*.27,z+.107],[x+d,y,z],.051,col,0,3);
    A.bar([x-dx,y-t*.27,z+.11],[x+dx,y-t*.27,z+.11],.047,col,0,3);
  })
}
function frontalShop(A,x,w,base,trim,{deep=.23,style='glass',darkGlass=0x453f3b,h=4.4,display=0}={}){
  const jamb=.22,y=.18
  A.panel(x,-deep,w-.04,y,h,dark,0);
  if(style==='arch'){
    arch(A,x,.045,w*.76,y+.06,h-.30,{rise:Math.min(.82,w*.21),frame:base,window:darkGlass,deep:.18,jamb:w*.05})
  }else{
    A.panel(x,.047,w*.90,y+.14,h-.26,darkGlass,WALL,w*.21,h*.84)
    for(const d of [-.299,.299])A.box(x+d*w,.08,.07,.112,y+.29,h-.32,trim,METAL)
    A.box(x,.089,w*.90,.136,h-.89,h-.81,trim,METAL)
  }
  sill(A,x,.01,w*.91,y+.29,trim,.41)
  if(display){
    A.panel(x,.073,w*.63,y+.57,y+.93,display,LIGHT)
    A.detail(()=>{
      A.box(x,.11,w*.94,.19,h*.70,h*.727,gold,METAL);
      for(const s of [-.18,.18]){
        A.box(x+s*w,.101,.084,.173,y+1.02,y+1.21,gold,METAL)
      }
    })
  }
  A.box(x-w*.5,-.02,jamb,.572,y,h+.09,base,BRICK,1.21)
}
function nightRail(A,x,z,w,y,heat=0xe7ad68){
  A.panel(x,z,w,y,y+.026,heat,LAMP);
  A.detail(()=>{
    for(const d of group(w,Math.max(1,Math.floor(w/5.6)))) A.box(x+d,z-.018,.158,.085,y-.07,y+.03,neutral)
  });
}
function roundels(A,x,z,y,r,face=0xe3d9c4){
  const n=32,fan=(ri,h,tint,k=0)=>{
    for(let i=0;i<n;i++){
      const p=j=>[x+ri*cos(2*PI*j/n),y+ri*sin(2*PI*j/n),h];
      A.face(tint,k,[[x,y,h],p(i),p(i+1)]);
    }
  }
  fan(r,z,bronze);fan(r*.89,z+.013,face);
  for(let i=0;i<12;i++){
    const a=PI*i/6,pt=(r,h)=>[x+sin(a)*r,y+cos(a)*r,h];
    A.bar(pt(r*.69,z+.034),pt(r*.81,z+.034),r*.023,dark,0,3);
    if(i===2||i===10)A.bar(pt(0,z+.052),pt(r*(i===2?.66:.47),z+.052),r*.030,dark,0,4);
  }
}
function belvedere(A,x,z,y,w,col,trim,mode='stone'){
  A.frame(x,z,0,()=>{
    const base=rect(0,0,w,w*.91);
    A.prism(base,y,y+.66,col);
    const h1=y+w*.69, y1=y+.66,r1=w*.366;
    A.prism(radial(0,0,r1,8,r1*.89,PI/8),y1,h1-1.01,shade(col,.88),BRICK,1.14,y1,1.0);
    A.walls(base,(len,i)=>{
      if(mode==='stone'||i===0){
        const dw=len*.48;
        arch(A,0,-.19,dw,y1+.07,h1-y1-.15,{rise:.66,jamb:.17,deep:.209,frame:trim,window:0x302f2b,dayOnly:true});
        for(const s of [-1,1])pier(A,s*dw*.84,-.162,.37,y1,h1,trim,col,'round',MUSEUM);
      }
    })
    A.prism(rect(0,0,w*1.05,w*.96),h1-.09,h1+.16,trim);
    const y2=h1+.18,h2=y2+w*.53,r=w*.327
    for(let i=0;i<8;i++){
      const a=(i+.5)*PI/4;
      A.cyl(cos(a)*r,sin(a)*r,.18,y2,h2,col,MUSEUM,8,.14)
      A.cyl(cos(a)*r,sin(a)*r,.23,y2,y2+.17,trim,0,7);
      A.cyl(cos(a)*r,sin(a)*r,.225,h2-.11,h2+.015,trim,0,7);
    }
    A.cyl(0,0,w*.406,h2,h2+.23,trim,0,12)
    for(const [j,v] of [[0,1],[1,.94],[2,.76],[3,.44],[4,.22]].entries()){
      const a=h2+.23+j*w*.098,b=a+w*.098;
      A.cyl(0,0,w*.37*v[1],a,b,shade(col,j%2?.95:1),0,16,w*.37*([.94,.76,.44,.22,.11][j]),false)
    }
    A.cyl(0,0,w*.042,h2+.70*w,h2+.96*w,trim,0,8,w*.019)
    A.cyl(0,0,.053,h2+.95*w,h2+1.31*w,bronze,0,6,.015)
  })
}

export function wingOn(A,r){
  const q=local(r),body=27.50,cream=0xbfb4a0,stone=0xd1c3ab,face=0xd2c7b5,plinth=0x7a6f62;
  const entrance=landmarkEdge(q,[0,-1]);
  const rounded=q.flatMap((a,i)=>{
    const b=q[(i+1)%q.length],n=norm(a,b),length=hypot(b[0]-a[0],b[1]-a[1]);
    return n[0]>.28&&n[1]<-.43&&length<12&&length>3.1?[{a,b,score:dot(n,[.55,-.83])}]:[];
  }).sort((a,b)=>b.score-a.score)[0]??entrance;
  A.prism(inset(q,.34),.151,body,cream,BRICK,2.0,2,1.16,0x80796d)
  for(const [y,h,reach,col] of [
    [.15,.46,.111,plinth],[4.61,4.86,.438,stone],[5.01,5.13,.345,face],[9.48,9.60,.315,face],
    [15.01,15.22,.257,stone],[21.22,21.56,.49,face],[25.86,26.12,.53,stone],[26.18,26.41,.71,face]
  ])verge(A,q,y,h,reach,col)
  roof(A,q,body,stone,face)
  A.walls(q,(w,i)=>{
    const normal=norm(q[i],q[(i+1)%q.length]);
    const nearStreet=normal[1]<-.21||normal[0]>.58;
    if(w<1.35)return
    const n=Math.max(1,Math.round(w/(nearStreet?4.35:4.8))),span=w/n;
    for(const [j,u] of group(w,n).entries()){
      const wide=nearStreet&&span>3.08,thick=wide?.49:.27;
      frontalShop(A,u,span-.04,stone,bronze,{h:4.54,darkGlass:tone([0x43494a,0x49413a,0x4e4d49],i+j),display:wide?0x915a32:0})
      if(wide){
        pier(A,u-span*.48,.112,thick,5.09,21.15,stone,face,'square',WARM);
        arch(A,u,.041,span*.65,5.67,3.21,{rise:.51,frame:face,deep:.149,jamb:.174,window:0x514d4a});
        for(const v of [
          [9.93,2.90],[15.64,3.34],[19.27,1.72],[22.13,2.71]
        ])fenestra(A,u,.143,span*(v[0]>20?.48:.61),v[0],v[1],{frame:stone,window:tone([0x4e5658,0x5a625c,0x596468],j+v[0]*10|0),cross:true,camber:.12});
        const d=(i===entrance.i)?1.16:(nearStreet&&w<8)?1.18:.65;
        balco(A,u,-.03,span*.93,4.96,d,stone,face,'stone')
        if(j%2===0||i!==entrance.i)balco(A,u,-.034,span*.69,9.51,.64,stone)
        balco(A,u,-.06,span*.77,15.105,.57,stone)
        A.detail(()=>{
          carved(A,u,.337,span*.64,19.2,.399,shade(face,.82))
          carved(A,u,.25,.57,21.094,.42,face)
          for(const x of [-.29,.29])A.box(u+span*x,.19,.14,.37,24.85,25.78,shade(face,.89))
        })
        nightRail(A,u,.42,span*.79,5.125,0xdfb474)
        A.panel(u,.080,span*.79,5.16,5.55,stone,WARM,1.02,.23)
        A.box(u,.169,span*.79,.49,25.65,25.91,face,MUSEUM)
        A.detail(()=>{
          for(const [k,f] of [9.98,16.0].entries()){
            const left=u-span*.318,right=u+span*.318;
            const up=f+(k===0?2.92:3.24),tone=shade(face,1.012);
            const points=j%2===0?[[left,up],[u,up+.46],[right,up]]:[[left,up],[u-.17*span,up+.17],[u,up+.24],[u+.17*span,up+.17],[right,up]];
            for(let l=1;l<points.length;l++)stroke2d(A,...points[l-1],...points[l],.277,.17,tone)
            A.box(u,.302,.24,.45,up+.026,up+.337,tone);
          }
        })
      }else {
        for(const [j,y] of [5.7,9.9,15.54,19.25,22.1].entries())
          fenestra(A,u,.037,span*.53,y,j===4?2.62:Math.min(2.75,3.3),{frame:stone,cross:true,window:0x536063});
      }
    }
    if(i===entrance.i){
      const x=w*.18;A.box(x,.566,Math.min(12,w*.39),.394,4.58,5.43,0x5f3d29);
      A.sign('永安百货',x,.777,Math.min(10,w*.35),4.70,5.41,gold)
      nightRail(A,x,.791,Math.min(10,w*.35),4.47,0xe7be79)
    }
  })
  const p=vertex(q,[-.63,-1]), e=vertex(q,[.57,-1]);
  const qiyun=mix(p,[0,0],.145),tianyun=mix(e,[0,0],.145);
  // The 2005 restoration kept the ornate rounded entry as well as roof labels.
  A.edge(rounded.a,rounded.b,w=>{
    if(w<3.11)return;
    const W=Math.min(7.51,w*.81);
    A.box(0,.932,W,.22,4.82,5.83,0x554234);
    A.box(0,1.057,W-.11,.083,4.88,5.79,0x574435,METAL);
    A.sign('永安百货',0,1.111,W-.32,4.97,5.76,0xecc377);
    A.box(0,1.138,W*.942,.095,4.84,4.902,0xe0a36a,LAMP);
  });
  belvedere(A,...qiyun,body+.06,5.85,face,stone);
  belvedere(A,...tianyun,body+.11,4.68,shade(face,.98),stone);
  A.frame(...qiyun,PI,()=>{
    A.sign('绮云阁',0,2.99,2.58,body+.75,body+1.29,gold)
  })
  A.detail(()=>{
    const k=inset(q,3.1);
    // Modern terrace clusters and discrete roof service enclosure.
    const {a,b,n}=entrance,w=hypot(a[0]-b[0],a[1]-b[1]);
    const at=mix(a,b,.44);
    A.frame(at[0]-n[0]*6.8,at[1]-n[1]*6.8,Math.atan2(n[0],n[1]),()=>{
      A.box(0,0,w*.33,4.4,body+.09,body+1.02,0x928472,TILE)
      A.box(0,0,w*.33+.24,4.61,body+1.02,body+1.16,0xcbbea9)
    });
    verge(A,k,body+.08,body+.295,.10,0x94877b);
  })
}

export function sincere(A,r){
  const q=local(r),body=30.5,porcelain=0xc8c4b9,ivory=0xdad3c6,plinth=0x90887d;
  A.prism(inset(q,.45),.153,body,porcelain,BRICK,2.15,3.7,1.52,0x7b756d)
  for(const [y,h,d,c] of [
    [.15,.43,.15,plinth],[4.55,4.76,.37,ivory],[5.14,5.25,.50,ivory],[10.55,10.65,.21,porcelain],
    [15.53,15.83,.43,ivory],[15.83,16.04,.68,ivory],[24.3,24.57,.37,porcelain],[28.80,29.05,.48,ivory]
  ])verge(A,q,y,h,d,c)
  roof(A,q,body,porcelain,ivory);
  A.walls(q,(w,i)=>{
    const n=norm(q[i],q[(i+1)%q.length]);
    if(w<1.4)return
    const south=n[1]>.21,east=n[0]>.57, corner=south&&east;
    const u=Math.max(1,Math.round(w/(south?5.25:4.29))),p=w/u;
    for(const [j,x] of group(w,u).entries()){
      const deluxe=south||east;
      frontalShop(A,x,p-.11,ivory,0x8d7344,{deep:.31,h:4.55,style:'arch',darkGlass:0x52575b,display:deluxe?0x895827:0});
      const transom=p*(deluxe?.69:.57),isPort=corner&&j===0&&p>3;
      if(deluxe&&p>2.4){
        pier(A,x-p*.486,.169,p*.103,5.39,15.52,porcelain,ivory,'square',WARM);
        arch(A,x,.015,transom,5.82,9.20,{rise:isPort?1.6:.85,jamb:isPort?.32:.193,frame:ivory,deep:.187,window:0x58636c});
        if(isPort)for(const s of [-1,1])pier(A,x+s*p*.37,.349,.61,5.3,13.9,porcelain,ivory,'round',MUSEUM);
        A.box(x,.165,transom,.194,10.04,10.16,ivory);
        balco(A,x,-.03,p*(isPort?.97:.88),4.86,isPort?1.32:.71,ivory,ivory,'stone');
        balco(A,x,.16,p*.71,10.57,.64+j%2*.10,porcelain,oldIron)
        balco(A,x,.08,p*.73,16.04,.59,ivory,oldIron)
        nightRail(A,x,.425,p*.85,5.19,0xdec7f0)
        A.box(x,.155,transom*.87,.274,15.41,15.58,ivory,MUSEUM);
        if(j%2===1)A.box(x,.173,p*.59,.24,26.83,27.10,ivory,WARM);
        if(isPort){
          const path=[[-p*.465,13.89],[-p*.329,14.67],[-p*.21,15.01],[0,15.19],[p*.21,15.01],[p*.329,14.67],[p*.465,13.89]];
          for(let j=1;j<path.length;j++)stroke2d(A,...path[j-1],...path[j],.425,.204,ivory)
          A.sign('东亚饭店',0,.533,p*.72,14.65,15.36,0xd6a77f)
        }
      }else{
        for(const k of [5.75,10.83])fenestra(A,x,.13,transom,k,3.21,{frame:ivory,window:glass,cross:true});
      }
      for(const [j,y] of [17.07,21.55,25.42].entries()){
        fenestra(A,x,.06,transom*.858,y,j===2?2.43:2.83,{frame:ivory,window:tone([0x4d5355,0x566069,0x5f6d6c],i+j),cross:true});
        if(deluxe) A.detail(()=>carved(A,x,.129,transom*.52,y+3.08-(j===2?.25:0),.32,ivory));
      }
      if(deluxe&&p>2.4)A.detail(()=>{
        A.box(x-p*.485,.051,.083,.213,16.07,29.11,shade(ivory,.90));
        A.box(x,.113,p*.36,.31,15.23,15.57,porcelain)
      })
    }
    if(corner&&w>3.5){
      A.box(0,1.02,w*.86,.27,4.44,5.11,0x5d5648);
      A.sign('上海时装商店',0,1.164,w*.82,4.48,5.06,0xe9c879)
      A.sign('东亚饭店',0,.388,w*.70,13.77,14.47,0xd6a77f)
    }
  })
  // Moxing Tower: square clock base, shrinking open colonnades, round crown.
  const p=mix(vertex(q,[.72,1]),[0,0],.14);
  A.frame(...p,0,()=>{
    A.box(0,0,7.77,7.21,30.55,31.51,ivory)
    A.box(0,0,6.27,6.08,31.52,34.15,porcelain,BRICK)
    A.box(0,0,7.05,6.84,34.16,34.40,ivory)
    for(const a of [0,PI/2,PI,1.5*PI])A.frame(0,0,a,()=>{
      const z=a%PI===0?3.084:3.182;
      roundels(A,0,z,32.99,.77)
      for(const j of [-2.61,2.61]) A.box(j,z-.08,.204,.24,31.53,34.17,ivory)
    })
    for(const [j,[y,h,s]] of [[34.40,38.50,2.61],[38.72,42.69,1.91],[42.89,45.19,1.12]].entries()){
      const n=j===0?8:12;
      A.cyl(0,0,s*.64,y,h,0x64615b,MUSEUM,8,s*.64);
      for(const [x,z] of radial(0,0,s,n)){
        A.cyl(x,z,j===0?.235:.149,y,h,porcelain,MUSEUM,7,j===0?.187:.108);
        A.cyl(x,z,j===0?.313:.185,y,y+.22,ivory,0,8);
      }
      A.cyl(0,0,s*(j===0?1.34:1.19),h,h+.218,ivory,0,n,s*1.15);
    }
    A.cyl(0,0,1.12,45.39,45.82,ivory,0,16,.59);
    A.cyl(0,0,.597,45.82,46.42,porcelain,0,12,.113);
    A.cyl(0,0,.048,46.42,47.64,bronze,0,6,.016);
  })
  A.detail(()=>cuts(A,q,body+.1,0x9e9a8d))
}

export function sunSun(A,r){
  const q=local(r),body=26.75,tint=0xd7d1bf,tint2=0xc4c1b4,brass=0xb3262b,lip=0xbdb4a4;
  const main=landmarkEdge(q,[0,1]);
  A.prism(inset(q,.286),.153,body,tint,BRICK,2.0,1.8,1.55,0x7c796c)
  for(const [y,h,d,c] of [[.15,.33,.134,lip],[4.35,4.63,.29,tint],[4.74,5.01,.52,tint],
    [21.40,21.61,.30,tint],[23.01,23.33,.632,tint2],[23.45,23.63,.73,tint]])verge(A,q,y,h,d,c)
  roof(A,q,body,tint2,tint)
  A.walls(q,(w,i)=>{
    if(w<1.7)return
    const n=norm(q[i],q[(i+1)%q.length]);const onStreet=n[1]>.44||Math.abs(n[0])>.6;
    const nBay=Math.max(1,Math.round(w/(onStreet?3.06:3.6))),p=w/nBay;
    for(const [j,x] of group(w,nBay).entries()){
      frontalShop(A,x,p-.045,tint2,0x563f38,{h:4.39,darkGlass:j%3===0?0x503d34:0x493f38,display:0xb16e36});
      for(const [floor,y] of [5.47,9.51,13.63,17.71,22.01,24.22].entries()){
        fenestra(A,x,.04,p*(floor===4?.60:.657),y,floor===4?1.02:floor===5?1.25:2.43,
          {frame:floor===2||floor===4?lip:tint,window:tone([0x4a5254,0x5a6368,0x59615e],j+i),cross:floor!==4,jamb:.105});
        if(floor<4)A.detail(()=>{
          const p0=p*.56;
          A.box(x,.083,p0,.11,y-.60,y-.211,shade(tint2,.87));
          for(const s of [-1,0,1])A.panel(x+s*p0*.29,.145,.072,y-.526,y-.26,tint,METAL)
        })
      }
      if(p>2.0){
        pier(A,x-p*.493,.071,p*.105,5.0,23.42,tint,tint2,'square',WARM)
        A.box(x+p*.285,.29,p*.18,.57,22.91,23.23,shade(tint,.91))
      }
      if(onStreet&&j%3!==2)nightRail(A,x,.375,p*.81,4.74,0xda825c)
    }
    if(i===main.i){
      A.box(0,.314,w-.51,.30,4.50,5.36,tint)
      A.box(0,.512,Math.min(14,w*.44),.096,4.48,5.53,brass)
      A.sign('上海第一食品商店',0,.567,Math.min(13.23,w*.418),4.55,5.42,0xffe5cf)
      A.sign('Shanghai First Foodhall',-w*.333,.473,w*.257,4.67,5.26,0xbb262b)
      A.sign('Shanghai First Foodhall',w*.333,.473,w*.257,4.67,5.26,0xbb262b)
    }
    if(n[0]>.68&&n[1]>.11&&w<12&&w>2.5){
      // The current slim Foodhall blade spans five upper levels, not the historic antenna.
      const z=.62,l=Math.min(1.43,w*.40);
      A.box(.38,z,l,.44,6.69,23.07,brass);
      A.box(.38,z+.203,l-.053,.08,6.81,23.01,0x9c252a,METAL);
      A.panel(.38-l*.434,z+.247,.019,6.86,22.97,0xd55339,LAMP);
      A.panel(.38+l*.434,z+.247,.019,6.86,22.97,0xde5b41,LAMP);
      const label='第一食品商店';
      for(const [j,letter] of [...label].entries())A.sign(letter,.38,z+.265,l*.74,20.93-j*1.47,21.82-j*1.47,0xfff3e4)
    }
  })
  const mainMid=mix(main.a,main.b,.50),tAng=Math.atan2(main.n[0],main.n[1]);
  const x=mainMid[0]-main.n[0]*4.7,z=mainMid[1]-main.n[1]*4.7;
  A.frame(x,z,tAng,()=>{
    const tiers=[[26.82,30.62,8.4,4.63],[30.76,34.7,6.24,4.22]]
    for(const [j,[a,b,w,d]] of tiers.entries()){
      A.box(0,0,w-.51,d-.34,a,b,tint2,BRICK)
      A.box(0,0,w+.21,d+.26,b,b+.15,tint)
      for(const [x,s] of [[w*.50,d*.5],[-w*.5,d*.5]]){
        A.box(x-.04,0,.41,d,a,b,tint);
        A.box(x-.04,d*.5,.54,.37,b-.43,b,shade(tint,.98))
      }
      for(const u of group(w-.91,j===0?3:2)){
        fenestra(A,u,d*.50,j===0?1.58:1.66,a+.32,b-a-.59,{window:0x4e626b,frame:tint,cross:false});
      }
    }
  })
  for(const d of [[1,1],[-1,1]]){
    const p=mix(vertex(q,d),[0,0],.135);
    A.frame(...p,tAng,()=>{
      A.box(0,0,3.77,3.78,26.88,29.51,tint);
      A.box(0,0,4.05,4.09,29.51,29.72,tint2);
      for(const u of [-.99,.99])fenestra(A,u,1.914,.58,27.36,1.67,{frame:tint,window:0x57616a,cross:false});
    })
  }
}

function panelRail(A,x,z,w,y,h,color){
  A.box(x,z,w,.179,y,y+.152,color);A.box(x,z,w,.22,h-.085,h,color)
  const n=Math.max(2,Math.round(w/.29))
  for(const u of group(w-.12,n))A.panel(x+u,z+.054,.063,y+.125,h-.07,color)
}
export function dahSun(A,r){
  const raw=local(r),q=[],clay=0xb29a77,clayHi=0xcab898,shadow=0x8e7760,ground=0x4b4640,leaf=0x357d59,body=34.95;
  const pivot=vertex(raw,[-.85,.68]);
  const d2=(p,q)=>hypot(p[0]-q[0],p[1]-q[1]);
  // Isolate the wraparound Art Deco crown; two short shoulder segments join
  // the measured curved pieces without putting the crown on the entire facade.
  loop(raw,(a,b)=>{
    const len=d2(a,b);q.push(a);
    if(len>19&&d2(a,pivot)<9)q.push(mix(a,b,5.75/len));
    if(len>19&&d2(b,pivot)<15)q.push(mix(a,b,1-5.75/len));
  })
  const marks=q.map((a,i)=>{
    const b=q[(i+1)%q.length],n=norm(a,b);
    return d2(mix(a,b,.5),pivot)<19.2 && d2(a,b)<12.0 && n[1]>-.245&&n[0]<.363;
  });
  const start=marks.findIndex((x,i)=>x&&!marks[(i+marks.length-1)%marks.length]);
  const crest=[];
  if(start>=0){
    let i=start;
    for(;marks[i]&&crest.length<q.length;i=(i+1)%q.length)crest.push(q[i]);
    crest.push(q[i]);
  }
  A.prism(inset(q,.231),.15,body,clay,TILE,1.29,.73,1.17,0x83806e);
  for(const [y,h,d,c] of [[.151,.41,.133,ground],[4.43,4.72,.38,ground],[4.72,4.91,1.03,clayHi],
    [29.6,29.77,.27,clayHi],[34.57,34.64,.21,clayHi]])verge(A,q,y,h,d,c);
  roof(A,q,body,clayHi,clayHi)
  A.walls(q,(w,i)=>{
    if(w<.87)return;
    const a=q[i],b=q[(i+1)%q.length],p=mix(a,b,.5),n=norm(a,b)
    const rounded=marks[i];
    const faceMain=n[1]>.3||n[0]<-.66,cap=rounded?40.98:body-.31;
    const nBay=rounded?Math.max(1,Math.round(w/2.46)):Math.max(1,Math.round(w/(faceMain?3.28:3.74))),pitch=w/nBay;
    for(const [j,x] of group(w,nBay).entries()){
      if(rounded) A.box(x,-.34,pitch,.872,body-.071,cap,clay,TILE);
      frontalShop(A,x,pitch-.071,ground,0x967c55,{h:4.38,darkGlass:0x4e4942,display:faceMain?0xb08a63:0});
      const mull=faceMain?pitch*.184:pitch*.126;
      A.box(x-pitch*.46,.065,mull,.434,4.89,cap-.14,tone([clayHi,clay,0xbba585],i+j),WARM,1.2,1.0)
      // Continuous glazing slots with near ceramic fins and deep shadow reveals.
      for(const [k,y] of [6.08,10.03,13.95,17.91,21.88,25.83,29.91,33.0,...(rounded?[36.29,39.12]:[])].entries()){
        if(y+1.63>cap-.15)continue;
        fenestra(A,x,.061,pitch*.618,y,k<7?2.06:1.52,{frame:shadow,window:tone([0x51606a,0x536269,0x4a565b],i+k),cross:false,jamb:.101,sillDepth:.16});
        A.detail(()=>{
          for(const s of [-.152,.152])A.panel(x+s*pitch,.098,.041,y+.026,y+(k<7?2.036:1.489),0x766f5f,METAL);
          const z=.074,y1=y+(k<7?1.330:1.02);
          A.panel(x,z+.025,pitch*.616,y1,y1+.055,0x847360,METAL);
        })
      }
      if(faceMain){
        panelRail(A,x,.063,pitch-.12,cap-.23,cap+.66,clayHi)
        nightRail(A,x-pitch*.46,.297,.113,5.02,0xcba46e);
        A.panel(x-pitch*.46,.282,.058,5.03,cap-.35,0x9c7349,LIGHT)
        A.detail(()=>{
          if(pitch>1.1){
            carved(A,x,.184,pitch*.73,cap-.66,.39,clayHi);
            A.panel(x,.302,pitch*.44,cap-1.26,cap-1.17,shadow)
          }
        })
      }
    }
    if(rounded){
      A.box(0,-.50,w+.011,1.10,cap,cap+.13,clayHi)
      if(w>2.7) A.box(0,-.11,w*.81,.37,cap,.991+cap,clayHi,MUSEUM)
      if(w>2.39)A.box(0,-.94,w,1.97,body+.11,cap-.086,clay)
    }
  })
  // Fill the rounded crown with a shallow solid built from the actual arc.
  if(crest.length>3){
    const inward=crest.map(a=>mix(a,[0,0],.24));
    A.prism(clean([...crest,...inward.toReversed()]),34.951,40.96,clay,TILE)
    const main=crest.slice(1,-1);
    if(main.length>=3)A.prism(clean([...main,...main.map(a=>mix(a,[0,0],.255)).reverse()]),40.96,41.715,clayHi,TILE)
  }
  const p=mix(pivot,[0,0],.085);
  A.frame(...p,-.65,()=>{
    A.box(0,0,6.07,1.08,41.44,42.30,clayHi)
    // Current green commercial lettering stands off the documented masonry
    // cornice; the billboard's installation height is not a survey datum.
    A.box(0,.65,6.3,.16,42.57,43.41,0x386e50,METAL)
    A.sign('第一百货',0,.743,6.19,42.565,43.41,0x8cd769)
    A.panel(0,.749,6.25,42.552,42.590,0x83ab48,LAMP)
    const rim=radial(0,0,.426,20);
    for(let j=0;j<rim.length;j++){
      const [x,y]=rim[j], [X,Y]=rim[(j+1)%rim.length];
      stroke2d(A,x,44.0+y,X,44.0+Y,.706,.072,0x9acf65);
    }
    for(const side of [-1,1]){
      A.bar([side*2.84,41.93,-.36],[side*2.84,43.46,.61],.063,bronze,METAL);
      A.bar([side*.272,43.39,.65],[side*.272,43.753,.697],.048,0x63936b,METAL);
    }
  })
  const side=landmarkEdge(q,[0,1]);
  A.edge(side.a,side.b,w=>{
    A.box(w*.255,.473,1.77,.71,8.41,26.77,leaf);
    for(const [j,letter] of [...'第一百货商业中心'].entries())
      A.sign(letter,w*.255,.842,.98,24.49-j*1.59,25.44-j*1.59,0xedebc9);
    A.sign('第一百货商业中心',-w*.19,.498,Math.min(w*.32,12.9),4.36,4.96,0xb6d490);
  })
  A.detail(()=>cuts(A,q,body+.08,0xa39981));
}

export function heaven(A,r,records){
  const q=local(r),limestone=0xa19784,accent=0xbcad95,face=0xa6a093;
  const rg=local(r),no=landmarkEdge(rg,[-.18,-1]);
  // Construct the street-aligned fitted rectangular tower independently of the
  // wedge-shaped retail podium. 22 storeys include the small stepped summit.
  const theta=Math.atan2(no.n[0],no.n[1]),C=cos(theta),S=sin(theta);
  const grid=q.map(([x,z])=>[x*C-z*S,x*S+z*C]);
  const min=(i)=>Math.min(...grid.map(p=>p[i])),max=(i)=>Math.max(...grid.map(p=>p[i]));
  const cx=(min(0)+max(0))*.5,cz=(min(1)+max(1))*.5,wide=Math.min(30,(max(0)-min(0))*.61),depth=Math.min(31,(max(1)-min(1))*.73);
  A.prism(inset(q,.12),.15,23.21,limestone,TILE,3.8,0,2.08,0x8f8b7e)
  for(const [y,h,d,c] of [[.15,.42,.143,0x5c5144],[4.68,4.93,.283,accent],[22.64,22.82,.43,accent]])verge(A,q,y,h,d,c)
  A.walls(q,(w,i)=>{
    if(w<2.0)return
    const n=Math.max(1,Math.round(w/3.3)),b=w/n
    for(const [j,x] of group(w,n).entries()){
      frontalShop(A,x,b-.10,accent,0x6c5e45,{h:4.59,darkGlass:0x4b4e49,display:0x8f6b45})
      for(const y of [6.04,10.34,14.62,18.90])fenestra(A,x,.063,b*.70,y,2.63,{frame:face,window:0x60707a});
      A.box(x-b*.467,.12,b*.111,.42,4.94,22.67,accent,TILE)
    }
  })
  A.frame(cx*C+cz*S,-cx*S+cz*C,theta,()=>{
    for(const [j,[y,h,s]] of [[23.19,64.6,1.0],[64.6,76.5,.79],[76.5,82.7,.57],[82.7,85,.36]].entries()){
      const w=wide*s,d=depth*s,k=rect(0,.2*j,w,d);
      A.prism(inset(k,.12),y,h,limestone,TILE,2.04,0,1.17,0x888578)
      A.walls(k,(length,i)=>{
        const n=Math.max(2,Math.round(length/2.85)),b=length/n,t=j===0?3.78:j===3?2.49:3.19;
        for(const [c,x] of group(length,n).entries()){
          for(let v=y+.79;v+t*.62<h-.15;v+=t)
            fenestra(A,x,.054,b*.575,v,t*.57,{window:tone([0x596364,0x505e67,0x59686a],c+i),frame:face,cross:false,jamb:.073,sillDepth:.15});
          if(c%2===0)A.box(x-b*.496,.07,.155,.344,y+.10,h-.09,accent,WARM)
        }
      })
      verge(A,k,h-.20,h,.24,accent)
      if(j>0)verge(A,k,y+.03,y+.18,.45,shade(limestone,.94));
      if(j===3)A.walls(k,(length)=>{
        A.panel(0,.045,length*.81,y+.24,y+.58,0x746555,MUSEUM);
      })
    }
  })
  // Enclosed historic bridge crosses Zhejiang Middle Rd, not the gold band.
  // Only connect if both independent OSM footpads exist. Keep underpass clear.
  if(records.has('w51317420')){
    const old=records.get('w51317420');
    const W=local(old).map(([x,z])=>[x+old.xy[0]-r.xy[0],z+r.xy[1]-old.xy[1]]);
    const e=landmarkEdge(W,[1,.37]), g=landmarkEdge(q,[-1,-.37]);
    const a=mix(e.a,e.b,.44),b=mix(g.a,g.b,.47),L=hypot(b[0]-a[0],b[1]-a[1]);
    if(L>3&&L<24){
      A.frame((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[0]-a[0],b[1]-a[1]),()=>{
        for(const y of [12.17,16.25]){
          A.box(0,0,3.16,L+.81,y,y+.26,accent)
          A.box(0,0,3.21,L+.77,y+2.47,y+2.68,accent)
          for(const s of [-1,1])A.frame(0,0,s*PI/2,()=>{
            A.panel(0,1.55,L+.48,y+.30,y+2.40,0x5b6b6e,WALL,1.76,1.25)
            for(const x of group(L+.45,Math.ceil(L/1.43)))A.box(x,1.579,.103,.176,y+.245,y+2.46,accent);
          })
        }
      })
    }
  }
}

export const shops=Object.freeze([
  {id:'w51317420',name:'永安百货',aliases:['永安公司','永安大楼','绮云阁','天韵楼','Wing On','南京东路635号'],height:42.9,
   facadeNormal:[0,1],year:1918,build:wingOn,address:'南京东路635号',
   refs:['https://english.shanghai.gov.cn/en-CultureHeritage/20250725/9aa4dfe245a3423e9480aeae199fa675.html','https://shhongse.fudan.edu.cn/info/1019/1468.htm','https://sghexport.shobserver.com/html/baijiahao/2022/07/24/806613.html','https://n.sinaimg.cn/spider20240114/515/w1269h846/20240114/aaac-1776b8ca5ff28ac9d09a3fc768e566bf.jpg']},
  {id:'w490267531',name:'先施公司（上海时装商店）',aliases:['先施公司','时装公司','上海时装商店','东亚饭店','摩星楼','Sincere Company','南京东路690号'],height:47.64,
   facadeNormal:[0,-1],year:1917,build:sincere,address:'南京东路690号',
   refs:['https://www.meet-in-shanghai.net/cn/shanghai-cultural-relics-protection-unit/sincere-corporation-695182/','https://lzhbwg.mofcom.gov.cn/edi_ecms_web_front/thb/detail/f80e0a289f884369b85bca9a4513de3f','https://res.klook.com/image/upload/activities/bn23tptjpft9allitvpl.jpg','https://ameblo.jp/haichaolu-2025/entry-12901713465.html']},
  {id:'w490266387',name:'上海第一食品商店（新新公司）',aliases:['第一食品商店','新新百货','新新公司','第一食品','Shanghai First Foodhall','Sun Sun Company','南京东路720号'],height:34.85,
   facadeNormal:[0,-1],year:1926,build:sunSun,address:'南京东路720号',
   refs:['https://whlyj.sh.gov.cn/wbzx/20230309/f6f5f0a798f34811ac98100b19cb0ff0.html','https://www.thepaper.cn/newsDetail_forward_18701201','https://commons.wikimedia.org/wiki/File:2024-Apr_Shanghai_East_Nanjing_Road_morning_03.jpg','https://commons.wikimedia.org/wiki/File:Sun_Sun_Department_Store_1928_Nanjing_Road.jpg']},
  {id:'w490270437',name:'上海市第一百货商店（大新公司）',aliases:['第一百货','市百一店','第一百货商业中心','大新公司','大新百货','Dah Sun Company','Shanghai No. 1 Department Store','南京东路830号'],height:42.3,
   facadeNormal:[-.76,-.65],year:1936,build:dahSun,address:'南京东路830号',measured:true,
   refs:['https://www.meet-in-shanghai.net/cn/shanghai-cultural-relics-protection-unit/dah-sing-company-068708/','https://www.design.upenn.edu/sites/default/files/uploads/news/Exhibition-The%20Rise%20of%20Modernity%2CThe%20First%20of%20Chinese%20Architects%20from%20the%20University%20of%20Pennsylvania.pdf#page=79','https://www.shgbc.org/zanzhuqiye74/202110211614043883.html','https://imagepphcloud.thepaper.cn/pph/image/247/415/655.jpg']},
  {id:'w160895636',name:'七重天大厦（新永安公司）',aliases:['七重天大厦','七重天宾馆','新永安公司','新永安大楼','Seventh Heaven','南京东路627号'],height:85,
   facadeNormal:[0,1],year:1933,build:heaven,address:'南京东路627号',measured:true,
   refs:['https://shanghaistorymap.com/places/wing-on-company-building/','https://bcm.dlou.edu.cn/2013/0413/c799a4828/page.htm','https://www.daowen.com/lilun/1862375.html','https://n.sinaimg.cn/spider20240114/515/w1269h846/20240114/aaac-1776b8ca5ff28ac9d09a3fc768e566bf.jpg']},
])
