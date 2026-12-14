// The eastern walking mall. Bearings and bends follow OSM; inlay spacing,
// paving courses and frontage ornaments are interpretations of 2020 street photos.
import * as T from 'three'
import { heritageMaterial, metricUV } from './materials.js'

export function installPedestrianMall(data,group){
 const line=data.roads.find(r=>r.id==='w177993351'&&r.kind==='pedestrian')?.line
 if(!line || line.length<4)return
 const geo=[],colors=[],stone=new T.Color(),walk=new T.Group()
 walk.name='Nanjing East Road · pedestrian paving'
 const quad=(a,b,c,d,color)=>{
   geo.push(...a,...b,...c,...a,...c,...d)
   stone.set(color);for(let i=0;i<6;i++)colors.push(...stone.toArray())
 }
 const height=.151, half=10.1
 // Miter at the survey nodes, next to the south and north hotel walls.
 const edges=line.slice(1).map(([x,z],i)=>{
   const dx=x-line[i][0],dz=z-line[i][1],length=Math.hypot(dx,dz)
   return {nx:-dz/length,nz:dx/length,length}
 })
 function at(i,u){
   const a=edges[Math.max(0,i-1)],b=edges[Math.min(i,edges.length-1)]
   const k=u/(1+a.nx*b.nx+a.nz*b.nz)
   return new T.Vector3(line[i][0]+k*(a.nx+b.nx),height,line[i][1]+k*(a.nz+b.nz))
 }
 let dist=0
 for(let i=0;i<edges.length;i++){
   const {length}=edges[i]
   const v=(u,d)=>at(i,u).lerp(at(i+1,u),d/length).toArray()
   function strip(a,b,d0,d1,c){quad(v(a,d0),v(b,d0),v(b,d1),v(a,d1),c)}
   const borders=[-half,-8.87,-8.6,-7.85,-7.75,-6.3,-6.16,6.16,6.3,7.75,7.85,8.6,8.87,half]
   const palette=[0xc1b6a6,0x756e60,0xac9e8a,0xe0c38b,0xb7aa98,0x857c6c,0xc8bfae]
   for(let j=0;j<borders.length-1;j++){
     const k=Math.min(j,borders.length-2-j)
     let d=0
     while(d<length){
       const phase=(dist+d)%8.4, band=phase<.18
       const next=Math.min(length,d+(band?.18:8.4)-phase+.00001)
       strip(borders[j],borders[j+1],d,next,band&&k>1?0x988e81:palette[k])
       d=next
     }
   }
   dist+=length
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(geo,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 const mat=heritageMaterial(0xffffff,'granite').clone()
 mat.vertexColors=true;metricUV(geometry,mat)
 const mesh=new T.Mesh(geometry,mat);mesh.receiveShadow=true
 walk.add(mesh);group.add(walk)
}

// Nanjing Road has two very different hotel elevations. Neither is a scaled
// repetition of the river front. Dimensions below are photo-proportional.
const range=n=>Array.from({length:n},(_,i)=>i)
const jade=0x154939,oldGold=0xd4ae62

function canopy(A,x,y,width,reach){
 const shade=new T.BoxGeometry(width,.088,Math.hypot(reach,.52))
 shade.rotateX(Math.atan2(.52,reach))
 A.add(shade,x,y+.26,.25+reach*.5,jade,'metal')
 shade.dispose()
 A.b(x,y-.115,reach+.23,width,.30,.11,jade,'metal')
 A.b(x,y-.22,reach+.29,width,.029,.024,oldGold,'metal')
 for(const sign of [-1,1]){
   const xx=x+sign*(width*.5-.04)
   A.line([xx,y-.04,.22],[xx,y-.04,reach+.23],.036,jade,'metal')
   A.line([xx,y-.04,reach+.23],[xx,y+1.3,.22],.022,0x463f38,'metal')
 }
}

// Local stroke paths (no font fetch, signage decal or imported photo).
function fascia(A,x,y,z){
 const glyphs={P:'00063645443303',E:'46060040 0333',A:'002640 1333',C:'46060040',H:'0006 4046 0343',O:'010516364541301001',T:'0646 2620',L:'060040'}
 const text='PEACE HOTEL'
 for(const [i,ch] of [...text].entries()){
  if(!glyphs[ch])continue
  for(const path of glyphs[ch].split(' ')){
   const points=path.match(/../g).map(([a,b])=>[x+.56*(i-5)+.091*(Number(a)-2),y+.088*(Number(b)-3),z])
   for(let j=1;j<points.length;j++)A.line(points[j-1],points[j],.031,oldGold,'metal')
  }
 }
}

function clock(A,x,y,z){
 const bronze=0x775635
 function dial(radius,offset,color,kind){
   const g=new T.CylinderGeometry(radius,radius,.12,32)
   g.rotateX(Math.PI/2);A.add(g,x,y,z+offset,color,kind);g.dispose()
 }
 dial(.84,0,bronze,'metal');dial(.718,.068,0xf5e8c4,'limestone')
 for(const i of range(12)){
   const a=i*Math.PI/6,pt=r=>[x+r*Math.sin(a),y+r*Math.cos(a),z+.143]
   A.line(pt(.55),pt(.665),.025,bronze,'metal')
   if(i===10||i===2)A.line(pt(0),pt(i===2?.506:.38),.029,0x383228,'metal')
 }
}

export function sassoonStreet(S){
 const {w,h,A,base,stone,trim,glass,masonry,bands,win}=S
 const n=23, pitch=w/n, entry=8
 masonry(0,.22,12,base,false)
 masonry(.22,1,36,stone,false)
 bands([.018,.215,.232,.941,.992])
 const center=i=>(i+.5)/n-.5
 for(const i of range(n)){
   const u=center(i),x=w*u,axis=Math.abs(i-entry)
   if(axis>0){
    const arched=axis===1||i%6===1
    win(u,.014,.73/n,.16,arched?'round':'flat',{frame:base,dbl:true,key:arched})
    if(!arched)canopy(A,x,4.63,pitch*.84,1.4)
    for(const sign of [-1,1]){
      const xx=x+sign*pitch*.414
      A.b(xx,3.15,.295,.13,5.76,.21,trim)
      A.b(xx,.56,.371,.30,.73,.36,base)
      A.b(xx,6.11,.326,.35,.25,.37,trim)
    }
   }
   const bayWidth=i%5===0?.52:.40
   for(let j=0;j<6;j++)win(u,.255+j*.115,bayWidth/n,.078,'flat',{frame:stone,dbl:true})
   for(const d of [-.33,.33]){
    const p=x+d*pitch
    A.b(p,20.72,.248,.36,24.6,.32,stone)
    A.b(p,20.72,.417,.082,24.56,.034,trim)
    A.b(p,33.15,.28,.49,.39,.53,trim)
   }
   if(axis===0)continue
   A.b(x,6.86,.31,pitch*.78,.23,.41,trim)
   if(i%3===1)A.b(x,7.16,.28,.62,.56,.32,stone)
 }
 const u=center(entry),x=w*u
 win(u,.005,.84/n,.193,'round',{door:true,glass,dbl:true,key:true})
 for(const sign of [-1,1]){
   const xx=x+sign*pitch*.52
   A.b(xx,3.55,.51,.75,7,.94,trim)
   A.b(xx,6.99,.53,.98,.43,1.17,stone)
   A.b(xx,.68,.53,1.02,1.24,1.06,base)
   for(const d of [-.19,0,.19])A.b(xx+d,4.,.993,.046,5.2,.07,base)
 }
 canopy(A,x,3.95,7.82,3.04)
 A.b(x,4.41,3.28,7.8,.95,.20,0x103d31,'metal')
 for(const f of [3.95,4.89])A.b(x,f,3.39,7.85,.054,.055,oldGold,'metal')
 fascia(A,x,4.40,3.405)
 clock(A,x,7.43,.65)
 // The hotel entrance opens to grade, not through the plinth molding.
 for(let i=0;i<3;i++)A.b(x,.166+.085*i,1.15-.36*i,5.28-.11*i,.148+.17*i,.59,base,'granite')
 for(const sign of [-1,1]){
   A.b(x+3.22*sign,2.27,2.97,.109,4.21,.109,jade,'metal')
   A.b(x+3.22*sign,.43,2.97,.23,.65,.23,oldGold,'metal')
   for(const j of range(3)){
     const sx=x+sign*(2.44+j*.24)
     A.line([sx,3.17,.61],[sx,3.88,1.88-j*.24],.044,oldGold,'metal')
   }
 }

}

export function palaceStreet(S){
 const {w,h,A,base,stone,trim,metal,masonry,bands,win,pediment}=S
 const n=17,pitch=w/n
 masonry(0,.214,11,trim,false);masonry(.214,1,48,stone,false)
 bands([.018,.21,.231,.37,.519,.683,.839,.97,1])
 for(const i of range(n)){
   const u=(i+.5)/n-.5,x=u*w,accent=i===3||i===13||i===8
   win(u,.012,.68/n,.173,'round',{door:accent,dbl:true,key:true})
   for(const [j,y] of [.249,.398,.554,.712,.86].entries()){
     win(u,y,.49/n,j===4?.089:.103,j===4?'round':j===1||j===3?'segment':'flat',{key:true,frame:trim})
   }
   A.b(x,5.49,.31,pitch*.83,.18,.32,base)
   if(accent){
     for(const j of range(2))A.b(x,.14+.096*j,.85-.36*j,3.25,.25+.2*j,.55,base,'granite')
   }
   if(accent){
     pediment(u,.987,2.7/n,.073,'curve',.44)
     for(const sign of [-1,1]){
       A.b(x+sign*pitch*1.5,16.68,.24,.48,20.8,.37,trim)
       A.b(x+sign*pitch*1.5,27.42,.31,.85,.59,.55,trim)
     }
   }
   for(const y of [10.62,19.28,23.57]){
     if(y===19.28&&!accent)continue
     const width=y===19.28?pitch*.87:pitch
     A.b(x,y,.59,width,.21,1.01,trim)
     for(const dy of [.19,.83,.99])A.b(x,y+dy,1.025,width,.049,.062,metal,'metal')
     for(let j=0;j<14;j++)A.b(x+width*((j+.5)/14-.5),y+.57,1.02,.038,.81,.04,metal,'metal')
     for(const sign of [-1,1])A.line([x+sign*width*.37,y-.68,.2],[x+sign*width*.37,y-.1,1.03],.068,base)
   }
 }
}

// Blank returns at the curved corners otherwise read as full-height brick
// cylinders. Each facet follows its own short OSM edge, not a single radius.
export function palaceCorners(A,ring,d){
 const {base,stone,glass,trim,metal}=d.palette
 for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[bx,bz]=ring[(i+1)%ring.length],dx=bx-x,dz=bz-z
   const width=Math.hypot(dx,dz)
   if(width>2.2||width<.6||z> -345)continue
   const normal=[-dz/width,dx/width]
   const tx=(x+bx)*.5,tz=(z+bz)*.5
   const box=(y,w,h,depth,offset,c,kind='stone')=>{
     const g=new T.BoxGeometry(w,h,depth)
     A.add(g,tx+normal[0]*offset,y,tz+normal[1]*offset,c,kind,1,1,1,Math.atan2(...normal));g.dispose()
   }
   for(const y of [0.5,5.9,6.47,10.36,14.53,19.12,23.49,27.18,27.91]){
     box(y,width*1.26,.28,.48,.20,trim)
     box(y-.18,width*1.18,.10,.34,.14,base)
   }
   for(const [j,y] of [3.1,8.4,12.57,16.9,21.34,25.38].entries()){
     const h=!j?4.42:2.57
     box(y,width*.82,h+.25,.16,.08,trim)
     box(y,width*.70,h,.10,.145,glass,'glass')
     box(y,width*.71,.067,.07,.208,metal,'metal')
     box(y,.065,h,.07,.203,metal,'metal')
   }
 }
 // Low parapet continues behind the corner pavilions, including the stepped rear.
 for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[bx,bz]=ring[(i+1)%ring.length],dx=bx-x,dz=bz-z
   const width=Math.hypot(dx,dz)
   if(width<5)continue
   const yaw=Math.atan2(-dz,dx)
   for(const [y,h,d,c] of [[28.19,.38,.42,stone],[28.46,.16,.54,trim]]){
     const g=new T.BoxGeometry(width,h,d)
     A.add(g,(x+bx)*.5,y,(z+bz)*.5,c,'stone',1,1,1,yaw);g.dispose()
   }
 }
 for(const [x,z,r] of [[-499.04,-361.58,3.91],[-574.13,-346.31,3.38]]){
   A.cylinder(x,28.10,z,r*1.12,r*1.04,.55,trim,'stone',24)
   A.cylinder(x,29.12,z,r*.83,r*.83,1.56,stone,'brick',16)
   A.cylinder(x,29.96,z,r*.96,r*.91,.26,trim,'stone',24)
   A.cylinder(x,30.37,z,r*.59,r*.95,.63,0x795342,'stone',16)
   for(const i of range(16)){
     const a=(i+.5)*Math.PI/8
     const g=new T.BoxGeometry(r*.21,1.04,.16)
     A.add(g,x+Math.sin(a)*r*.815,29.16,z+Math.cos(a)*r*.815,glass,'glass',1,1,1,a)
     g.dispose()
   }
 }
}
