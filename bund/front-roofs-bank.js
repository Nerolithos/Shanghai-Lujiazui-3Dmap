// Coordinates in metres from the river elevation. See references/roof-bank.md.
// A rail's centreline, unlike a box's base, is specified by its y coordinate.
const lead=0x656965, pane=0x465757, felt=0xa29c8f
function coping(k,ring,y,p,high=.48){
 const points=ring.map(k.local)
 for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length]
   if(Math.hypot(a[0]-b[0],a[1]-b[1])<.05)continue
   for(const [dy,w,c] of [[high/2,high,p.stone],[high+.09,.22,p.trim]])
     k.rail([...a,y+dy],[...b,y+dy],w,c,'stone')
 }
}
function hsbc({make,building,height:h,palette:p}){
 const k=make(),{box,rail}=k
 // Keep the octagonal drum and the entire inside court clear.
 for(const r of building.rings)coping(k,r,h,p)
 for(const s of [-1,1]){
   const x=s<0?-32:34
   box(x,26,h,14,46,.05,felt,'gravel')
   box((s<0?18:19)*s,7,h,s<0?14:16,11,.045,felt,'gravel')
   for(let j=0;j<5;j++)box(12*s+j*3*s,7,h+.046,.075,10.9,.039,lead,'metal')
   // Low inner gallery looking into the court, divided sash and end stairs.
   const u=s<0?-26.9:30.2
   box(u,27,h,5.6,23,2.13,p.stone)
   box(u,27,h+2.13,6.08,23.5,.23,p.trim)
   box(u,27,h+2.36,5.65,23,.12,lead,'zinc')
   for(let j=0;j<10;j++){
     const b=17.1+j*2.2
     for(const v of [-1,1]){
       box(u+v*2.804,b,h+.47,.07,1.5,1.34,pane,'glass')
       box(u+v*2.85,b,h+.44,.08,.09,1.44,p.trim)
     }
     rail([u+3.47*s,b,h+.1],[u+7.8*s,b,h+.1],.10,lead)
   }
   for(const b of [13,42]){
     box(u,b,h,6.16,5.88,3,p.stone)
     box(u,b,h+3,6.6,6.2,.21,p.trim)
     box(u,b,h+3.21,6.2,5.9,.16,lead,'zinc')
     for(const v of [-1,0,1])box(u+3.09*s,b+1.4*v,h+.76,.08,.92,1.66,pane,'glass')
   }
   for(const b of [10,27,45]){
     box(x+4*s,b,h,1.13,1.41,1.5,p.stone)
     box(x+4*s,b,h+1.5,1.45,1.72,.23,p.trim)
     box(x+4*s,b,h+1.73,.81,1.04,.055,lead,'metal')
   }
 }
 // Rear range: low paired ridged roof lights; not a canopy over the well.
 box(1,49,h,48,17,.06,felt,'gravel')
 for(const x of [-11,13]){
   box(x,49,h+.06,18.2,5.9,.55,p.stone)
   k.hip(x,49,h+.61,18.2,5.9,1.14,pane,.74,'glass')
   for(let i=-6;i<=6;i++)for(const s of [-1,1])
     rail([x+i,49,h+1.78],[x+i,49+2.95*s,h+.64],.09,p.trim,'stone')
   rail([x-6.75,49,h+1.79],[x+6.75,49,h+1.79],.15,lead)
 }
 k.finish()
}
function customs({make,height:h,byId,palette:p,ring,edge}){
 const k=make(),{box,rail}=k
 coping(k,ring,h,p,.39)
 // Real annexes project beyond the front, but sit below the main cornice.
 // 326 is completely buried under the tower block, so has no visible roof.
 for(const suffix of [323,328,330,333]){
   const wing=byId.get('w178407'+suffix)
   if(!wing)continue
   const loop=wing.rings[0]
   k.slab(loop.map(k.local),wing.height+.047,felt,'gravel')
   coping(k,loop,wing.height,p,.34)
 }
 for(const s of [-1,1]){
   // The existing attic stone is higher than the projecting horizontal ledge.
   const x=s*.405*edge.l,y=h*1.0665
   box(x,3.43,y-.02,.189*edge.l+.31,7.71,.19,p.trim)
   box(x,3.43,y+.17,.189*edge.l-.22,7.28,.11,lead,'zinc')
   for(let j=-2;j<=2;j++)box(x+j,3.43,y+.28,.08,7.26,.07,p.trim)
   // Stair exits at the two western shoulders, separate from clock chamber.
   box(x,19,h,5.4,6.1,2.02,p.stone)
   box(x,19,h+2.02,5.76,6.51,.25,p.trim)
   box(x,19,h+2.27,5.38,6.1,.12,lead,'zinc')
   for(let j=-1;j<=1;j++)box(x+1.37*j,15.93,h+.48,1,.1,1.23,pane,'glass')
   for(let j=0;j<=4;j++)rail([s*8.25,8+j*1.4,h+.045],[s*17.5,8+j*1.4,h+.045],.10,p.base,'stone')
 }
 // Narrow raised clerestory behind the bell tower, with transverse glazing bars.
 box(0,18.8,h,18,4.4,.79,p.stone)
 box(0,18.8,h+.79,18,4.4,.15,pane,'glass')
 for(let i=-8;i<=8;i++)box(i,18.8,h+.94,.105,4.54,.095,p.trim)
 for(const z of [16.6,18.8,21])box(0,z,h+.94,18.25,.12,.13,p.trim)
 k.finish()
}
function communications({make,ring,height:h,palette:p,edge}){
 const k=make(),{box,rail}=k
 k.slab(ring.map(k.local),h+.046,felt,'gravel')
 coping(k,ring,h,p,.43)
 // Twin finned corner parapets, scaled to the actual outer pilaster axes.
 for(const s of [-1,1]){
   const x=.442*s*edge.l
   box(x,1.65,h,2.03,3.32,1.53,p.stone)
   box(x,1.54,h+1.53,.36,3.54,.83,p.trim)
   for(const a of [-1,1])box(x+a*.53,1.6,h+1.53,.19,3.29,.35,p.trim)
   // The central stepped head has a narrow return with vertical sash windows.
   for(const b of [1.27,2.84,4.41]){
     box(s*.11*edge.l,b,h*1.163,.08,1.01,1.97,pane,'glass')
     box(s*(.11*edge.l+.05),b,h*1.163,.09,.085,1.97,p.trim)
   }
   for(let i=0;i<3;i++)box(s*(4.15+.42*i),4.22,h,.22,6.71,2.7-i*.85,p.stone)
 }
 box(0,3,h*1.2545,edge.l*.227,6.3,.09,lead,'zinc')
 box(0,2.4,h*1.314,edge.l*.131,5.04,.1,p.trim)
 // The long rear office wing angles away from the river grid.
 const at=(x,b,y)=>[x-.111*(b-28),b,h+y]
 for(const x of [-14.25,-2.2])rail(at(x,26,.12),at(x,56,.12),.16,lead)
 for(let b=27;b<57;b+=3)rail(at(-14.25,b,.10),at(-2.2,b,.10),.12,p.base,'stone')
 for(const [x,b,w,d,dy] of [[-6,21,9,5,2.8],[-11,50,7.7,8,2.22]]){
   box(x,b,h,w,d,dy,p.stone)
   box(x,b,h+dy,w+.34,d+.34,.18,p.trim)
   box(x,b,h+dy+.18,w-.2,d-.2,.12,lead,'zinc')
   for(let i=-2;i<=2;i++)box(x+i*1.24,b-d/2,h+.52,.77,.09,1.37,pane,'glass')
 }
 for(let j=0;j<3;j++){
   const b=31+j*4.5,x=-8-.111*(b-28)
   box(x,b,h,7,2.62,.39,p.stone)
   box(x,b,h+.39,6.6,2.37,.16,pane,'glass')
   for(let i=-3;i<=3;i++)box(x+i,b,h+.55,.09,2.42,.12,p.trim)
 }
 k.finish()
}
export const bankRoofs={'12':hsbc,'13':customs,'14':communications}
