// Coordinates in metres: from the front cornice, looking inland.
// See references/roof-south.md for visible features vs estimated rear plans.
const ash=0xb7ad9c, cap=0xddd3bc, zinc=0x647078, frame=0x414748, glass=0x536976
function roof({make,ring,height}) {
  const k=make(), {local,slab,rail}=k, outline=ring.map(local)
  slab(outline,height+.046,0x938d82,'gravel')
  for (let i=0;i<outline.length;i++) {
    const p=outline[i],q=outline[(i+1)%outline.length]
    if(Math.hypot(p[0]-q[0],p[1]-q[1])<.1) continue
    for(const [y,w,c] of [[.18,.37,ash],[.425,.14,cap]])
      rail([...p,height+y],[...q,height+y],w,c,'stone')
  }
  return k
}
function asia(ctx) {
  const k=roof(ctx),{box,hip,rail}=k,h=ctx.height,w=ctx.edge.l
  // The paired wing caps already have 0.96 m of masonry in the façade.
  for(const s of [-1,1]){
    const x=s*.36*w
    box(x,2.98,h+.96,w*.264,5.67,.15,cap)
    box(x,3.01,h+1.11,w*.24,5.05,.09,zinc,'zinc')
    for(let i=-4;i<=4;i++)box(x+i,3,h+1.2,.047,5,.045,frame,'metal')
    for(const side of [-1,1]){
      const a=x+side*4.83
      box(a,2.97,h+1.1,.27,5.47,.38,ash)
      box(a,2.97,h+1.48,.36,5.54,.13,cap)
    }
    // Swept shoulders and central keystone behind the scalloped crest.
    for(let j=-12;j<=12;j++){
      const y=.76+.57*Math.cos(j*Math.PI/24)**4
      box(x+j*.39,.34,h,.393,.32,y,ash)
      box(x+j*.39,.33,h+y,.394,.43,.155,cap)
    }
    box(x,.33,h+1.39,.99,.56,.42,cap)
    box(x,21.7,h,9.68,30.6,1.03,ash)
    hip(x,21.7,h+1.03,10,31,1.11,zinc,.73,'zinc')
    for(let j=-11;j<=11;j++)for(const side of [-1,1])
      rail([x,21.7+j,h+2.15],[x+5*side,21.7+j,h+1.04],.049,frame)
    box(x,21.7,h+2.12,.18,22.8,.13,frame,'metal')
  }
  box(0,9,h,18.86,7.2,1.21,ash)
  box(0,9,h+1.21,19,7.48,.21,cap)
  box(0,9,h+1.42,18.52,7.05,.12,zinc,'zinc')
  for(let i=-6;i<=6;i++)box(1.34*i,5.36,h+.29,1.04,.11,.79,glass,'glass')
  // Perimeter paving and shallow glazed monitor in the central light court.
  box(0,22.8,h+.05,15,16,.33,ash)
  box(0,22.8,h+.38,13.86,14.95,.22,frame,'metal')
  for(let j=-1;j<=1;j++){
    const x=j*4.5
    hip(x,22.8,h+.6,4.43,14.55,.83,glass,.8,'glass')
    for(let i=-5;i<=5;i++)for(const s of [-1,1])
      rail([x,i+22.8,h+1.44],[x+2.22*s,i+22.8,h+.61],.07,cap,'stone')
    box(x,22.8,h+1.41,.14,11.8,.12,frame,'metal')
  }
  box(0,35,h,17.3,6.2,1.54,ash)
  hip(0,35,h+1.54,17.8,6.7,.87,zinc,.7,'zinc')
  return k.finish()
}
function club(ctx){
  const k=roof(ctx),{box,hip,rail}=k,h=ctx.height
  const slate=0x394350
  // Broad dark broken-pitch roof, three groups of dormers and a flagstaff.
  box(0,8.75,h,24.4,12.3,.51,ash)
  hip(0,8.75,h+.51,24.36,12.27,7.36,slate,.59,'slate')
  box(0,8.75,h+5.64,17.88,3.86,.25,slate,'slate')
  hip(0,8.75,h+5.89,18.1,4,2.28,slate,.78,'slate')
  for(let j=-6;j<=6;j++)for(const s of [-1,1])
    rail([j*1.16,8.75+s*6.13,h+.53],[j*1.16,8.75+s*1.87,h+5.65],.044,frame)
  for (const s of [-1,0,1]){
    const x=5.76*s,d=s===0?2:3
    box(x,3.66,h+.43,d+.43,2.54,1.65,ash)
    for(let j=0;j<d;j++){
      const u=x+j-(d-1)/2
      box(u,2.36,h+.65,.81,.1,1.23,glass,'glass')
      box(u,2.28,h+.65,.056,.062,1.23,cap)
      box(u,2.28,h+1.38,.82,.062,.052,cap)
    }
    box(x,3.54,h+2.08,d+.76,2.83,.13,cap)
    hip(x,3.54,h+2.21,d+.96,2.95,s===0?.84:.36,slate,.72,'slate')
  }
  rail([0,2.11,h],[0,2.11,h+9.16],.099,cap,'stone')
  for (const s of [-1,1]){
    rail([0,2.11,h+3.74],[s*3.6,2.11,h+.19],.042,frame)
    const x=s*12.52+1.75
    box(x,33.89,h,7.38,37.9,.87,ash)
    hip(x,33.89,h+.87,7.54,38,1.45,slate,.8,'slate')
    box(x,33.89,h+2.3,.21,30.6,.14,zinc,'metal')
    for(let i=-9;i<=9;i++)for(const side of [-1,1])
      rail([x,33.89+i*1.62,h+2.33],[x+side*3.77,33.89+i*1.62,h+.88],.06,zinc)
  }
  for(const b of [21,35,47]){
    const d=b===47?8:12
    box(1.75,b,h,16.97,d,.74,ash)
    hip(1.75,b,h+.74,17,d,1.39,glass,.58,'glass')
    for(let i=-4;i<=4;i++)for(const s of [-1,1])
      rail([1.75+i,b,h+2.14],[1.75+i,b+s*d/2,h+.75],.085,zinc)
  }
  return k.finish()
}
function union(ctx){
  const k=roof(ctx),{box,rail,slab}=k,h=ctx.height
  // Rooftop restaurant. Follow both slanting walls, leaving the original
  // corner lantern free and a generous dining terrace on the river side.
  const left=b=>-12.8+b*.212,right=b=>Math.min(12.98+b*.66,16.77+b*.128)
  const strip=(a,b,m)=>[[left(a)+m,a],[right(a)-m,a],[right(b)-m,b],[left(b)+m,b]]
  slab(strip(1,6,.16),h+.105,0x99765a,'tile')
  for(let i=0;i<16;i++)box(-1.1,1.17+i*.307,h+.11,22.8,.034,.026,frame,'metal')
  for(const [a,b,y] of [[6,30,3.35],[30,52,2.94],[52,67,2.28]]){
    const poly=strip(a,b,1.55)
    for(let j=0;j<4;j++){
      const p=poly[j],q=poly[(j+1)%4]
      k.quad([...p,h],[...q,h],[...q,h+y],[...p,h+y],glass,'glass')
      rail([...p,h+.19],[...q,h+.19],.31,frame)
      rail([...p,h+y],[...q,h+y],.26,frame)
      const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/1.61)
      for(let i=0;i<n;i++){
        const x=p[0]+(q[0]-p[0])*i/n, z=p[1]+(q[1]-p[1])*i/n
        box(x,z,h,.122,.122,y+.08,frame,'metal')
      }
    }
    slab(strip(a-.2,b+.2,.18),h+y+.14,zinc,'zinc')
    for(let i=1;i<=15;i++){
      const X=t=>left(t)+.25+(right(t)-left(t)-.5)*i/16
      rail([X(a),a,h+y+.16],[X(b),b,h+y+.16],.047,frame)
    }
  }
  for(let i=-3;i<=3;i++){
    const x=i*2.93
    if(i%2===0){
      const u=x+1.45
      rail([u,3,h+.11],[u,3,h+2.71],.062,frame)
      k.hip(u,3,h+1.07,.54,.54,1.41,cap,0,'stone')
      k.hip(u,3,h+2.44,.31,.31,.26,cap,0,'stone')
    }
    box(x,2.53,h+.12,.17,.17,.7,frame,'metal')
    box(x,2.53,h+.82,1.13,.83,.078,ash)
    for(const s of [-1,1]){
      box(x+s*.92,2.53,h+.13,.48,.52,.42,frame,'metal')
      box(x+s*1.13,2.53,h+.55,.08,.52,.49,frame,'metal')
    }
    box(x+1.44,1.08,h+.12,.071,.071,1.13,frame,'metal')
  }
  for(const y of [.62,1.24])box(0,1.08,h+y,22.81,.065,.064,frame,'metal')
  return k.finish()
}
export const southRoofs={'1':asia,'2':club,'3':union}
