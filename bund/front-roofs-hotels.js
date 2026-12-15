// Terrace furniture and lantern dimensions are visual fits; see references/roof-hotels.md.
// Heights are bases, not centres. Keep the existing cupolas and copper pinnacle.
const iron=0x433f39, glass=0x537076, cream=0xeadbc2, wood=0x966d52
function lantern(R,x,b,y,w,d,h,c) {
  R.box(x,b,y,w,d,.38,c)
  R.box(x,b,y+.38,w-.12,d-.12,h-.38,glass,'glass')
  for(const s of [-1,1]){
    for(let k=0;k<=Math.ceil(w/1.35);k++)
      R.box(x-w/2+w*k/Math.ceil(w/1.35),b+s*(d/2-.05),y+.38,.12,.14,h-.38,c)
    for(let k=1;k<Math.ceil(d/1.35);k++)
      R.box(x+s*(w/2-.05),b-d/2+d*k/Math.ceil(d/1.35),y+.38,.14,.12,h-.38,c)
  }
  R.box(x,b,y+h,w+.38,d+.38,.18,c)
}
function fence(R,a,b,y){
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2)
  for(const h of [.4,1.04]) R.rail([...a,y+h],[...b,y+h],.06,iron)
  for(let i=0;i<=n;i++){
    const pos=a.map((v,j)=>v+(b[j]-v)*i/n)
    R.rail([...pos,y],[...pos,y+1.04],.066,iron)
  }
}
function palace({make,height:y}){
  const R=make()
  // Oblique Nanjing Road axis: deck seams follow its actual fall-away from the river.
  const p=(u,b)=>[1.6-.186*b+u,b]
  R.slab([p(-6,2),p(6,2),p(6,75),p(-6,75)],y+.046,wood)
  for(let i=-13;i<=13;i++)R.rail([...p(i*.43,2),y+.05],[...p(i*.43,75),y+.05],.018,iron)
  for(const s of [-1,1])fence(R,p(s*6.56,8),p(s*6.56,72),y)
  for(const b of [15,28,41,54,67]){
    const x=p(0,b)[0]
    if(b===15||b===41||b===67){
      lantern(R,x,b,y+.05,6.1,7.3,2.23,cream)
      R.hip(x,b,y+2.46,6.5,7.7,.47,iron,.35,'slate')
    }else{
      // Low rooflights between the glazed enclosures, not a full upper storey.
      R.box(x,b,y+.05,3.46,5.3,.29,cream)
      R.hip(x,b,y+.34,3.5,5.34,.57,glass,.53,'glass')
    }
    for(const s of [-1,1]){
      R.box(x+s*4.32,b,y+.05,.91,4.8,.39,cream)
      R.box(x+s*4.67,b,y+.44,.19,4.8,.39,cream)
      for(const j of [-1,1])R.box(x+s*3.66,b+j*1.19,y+.05,.68,.88,.34,iron,'metal')
    }
  }
  lantern(R,-20,65,y,6,7,2.24,cream)
  R.hip(-20,65,y+2.42,6.42,7.42,.45,iron)
  return R.finish()
}
function sassoon({make,height:y,building,palette:P}){
  const R=make(),base=35.8
  // Across the stepped shoulder, leave the tower and the first light well clear.
  for(let k=0;k<3;k++){
    const w=26-2*k,d=9-1.8*k
    R.box(0,28,y+1.08*k,w,d,1.08,P.stone)
    R.box(0,28,y+1.08*k+.94,w+.28,d+.28,.14,P.trim)
  }
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const b=37+i*20, x=s*(11.8+.086*(b-37))-(s<0?1.25:0)
      const level=i===0?y:base
      if(!R.inside(x,b,2.6))continue
      lantern(R,x,b,level,4.45,7,2.42,P.stone)
      R.box(x,b,level+2.6,3.78,6.4,.49,P.trim)
      for(let j=-2;j<=2;j++)R.box(x,b+j,level+3.09,3,.37,.17,iron,'metal')
    }
  }
  const outline=building.rings[0].map(R.local)
  for(let i=0;i<outline.length;i++){
    const a=outline[i],b=outline[(i+1)%outline.length]
    if(Math.max(a[1],b[1])<=43)continue
    const clip=(p,q)=>p[1]>=43?p:[p[0]+(q[0]-p[0])*(43-p[1])/(q[1]-p[1]),43]
    const l=clip(a,b),r=clip(b,a)
    R.rail([...l,base+.34],[...r,base+.34],.68,P.stone,'stone')
    R.rail([...l,base+.7],[...r,base+.7],.19,P.trim,'stone')
  }
  // Courtyard curbs follow every OSM inner ring. Split at the setback.
  for(const r of building.rings.slice(1)){
    const pts=r.map(R.local)
    pts.forEach((a,i)=>{
      const b=pts[(i+1)%pts.length]
      const cuts=[a]
      if((a[1]-43)*(b[1]-43)<0)cuts.push([a[0]+(43-a[1])*(b[0]-a[0])/(b[1]-a[1]),43])
      cuts.push(b)
      for(let k=1;k<cuts.length;k++){
        const l=cuts[k-1],r=cuts[k],h=l[1]+r[1]<86?y:base
        R.rail([...l,h+.24],[...r,h+.24],.49,P.stone,'stone')
        R.rail([...l,h+.51],[...r,h+.51],.14,P.trim,'stone')
      }
    })
  }
  for(const [x,b,w,d,h] of [[1,61.5,20,5,1.4],[0,89,19,3.7,1.8],[-3,121,45,11,3.5]]){
    lantern(R,x,b,base,w,d,h,P.stone)
    R.hip(x,b,base+h+.18,w,d,1.15,glass,.74,'glass')
    for(let j=-3;j<=3;j++)for(const s of [-1,1])
      R.rail([x+w*j*.115,b+s*d/2,base+h+.18],[x+w*j*.115,b,base+h+1.33],.09,iron)
  }
  return R.finish()
}
function peninsula({make,height:y,palette:P}){
  const R=make()
  // Sir Elly's raised timber terrace. Keep the courtyard notch clear.
  R.box(0,8,y+2.3,15,12.6,.08,wood,'roof')
  for(let i=-14;i<=14;i++)R.box(i*.5,8,y+2.38,.018,12.5,.013,iron,'metal')
  for(const s of [-1,1]){
    fence(R,[s*7.43,1.79],[s*7.43,14],y+2.38)
    for(const b of [3.4,6.8,10.2]){
      const x=s*4.45
      for(const j of [-1,1]){
        R.box(x,b+j*.95,y+2.38,3,.75,.39,cream)
        R.box(x,b+j*1.28,y+2.77,3,.11,.39,cream)
      }
      R.box(x,b,y+2.38,1.87,.7,.46,iron,'metal')
      R.box(x,b,y+2.84,1.91,.74,.07,0x943c32)
    }
  }
  fence(R,[-7.43,1.79],[7.43,1.79],y+2.38)
  lantern(R,0,18.92,y,17,8,3.55,P.trim)
  R.box(0,19,y+3.73,15,6,.41,iron,'zinc')
  for(let j=-5;j<=5;j++)R.box(j*1.26,19,y+4.14,.07,5.94,.06,P.trim)
  lantern(R,-18.2,16.6,y,14.8,14.5,2.62,P.trim)
  R.hip(-18.2,16.6,y+2.8,14.8,14.5,1.45,glass,.28,'glass')
  lantern(R,-38,10.6,y,15.8,24,3.07,P.stone)
  for(const s of [-1,1]){
    R.box(-38+4*s,10.6,y+3.25,6.3,21,.53,P.trim)
    for(let j=0;j<6;j++){
      const x=-38+4*s,b=2.1+j*3.4
      R.box(x,b,y+3.78,5.45,2.65,.24,iron,'metal')
      for(let k=-3;k<=3;k++)R.box(x+k*.73,b,y+4.02,.14,2.6,.1,P.trim)
    }
  }
  return R.finish()
}
export const hotelRoofs={'19':palace,'20':sassoon,'32':peninsula}
