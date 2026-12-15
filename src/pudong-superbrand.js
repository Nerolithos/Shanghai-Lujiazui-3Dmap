import { Group, BufferGeometry, Float32BufferAttribute, Color, Mesh, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, DoubleSide, ShapeUtils, Vector2 } from 'three'

// Shanghai, not the similarly named mall in Hefei. East/north metres in the
// project's local OSM grid. The small eastern drum rises above the main roof.
export function buildSuperbrandDetail(record) {
  const root = new Group()
  root.name = '正大广场 · Super Brand Mall'
  const batches = Array.from({length:4},()=>({p:[],c:[],uv:[]}))
  const palette = new Map()
  function tri(a,b,c,color,layer=0,uv){
    const g=batches[layer]
    if(!palette.has(color))palette.set(color,new Color(color).toArray())
    const rgb=palette.get(color)
    g.p.push(...a,...b,...c)
    g.c.push(...rgb,...rgb,...rgb)
    if(uv)g.uv.push(...uv)
  }
  function quad(a,b,c,d,color,layer=0,tex){
    const [l,r,u,v]=tex||[]
    tri(a,b,c,color,layer,tex&&[l,u,r,u,r,v])
    tri(a,c,d,color,layer,tex&&[l,u,r,v,l,v])
  }
  const brick=0xb77865, rose=0xd2957d, stone=0xe9bfa1, trim=0xf6dbb2, brass=0xc8a26b
  const shade=0x443a3a, metal=0x637476, blue=0x246382, dark=0x214151, roof=0x97948a
  const grid=(x,n,h)=>[x,h,-n]
  const level=(p,h)=>grid(...p,h)
  function face(a,b){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])
    const dx=(b[0]-a[0])/len,dn=(b[1]-a[1])/len
    const xy=(s,t)=>[a[0]+s*dx+t*dn,a[1]+s*dn-t*dx]
    const p=(s,h,t)=>level(xy(s,t),h)
    const panel=(x,X,y,Y,d,col,k=0,uv)=>quad(p(x,y,d),p(X,y,d),p(X,Y,d),p(x,Y,d),col,k,uv)
    function block(x,X,y,Y,d,D,col,k=0){
      panel(x,X,y,Y,D,col,k)
      for(const z of [x,X])quad(p(z,y,d),p(z,y,D),p(z,Y,D),p(z,Y,d),col,k)
      for(const z of [y,Y])quad(p(x,z,d),p(X,z,d),p(X,z,D),p(x,z,D),col,k)
    }
    return {len,xy,p,panel,block}
  }
  const loop=(ring,fn)=>ring.forEach((a,i)=>fn(face(a,ring[(i+1)%ring.length]),i))
  function cap(ring,h,col){
    for(const ids of ShapeUtils.triangulateShape(ring.map(a=>new Vector2(...a)),[]))
      tri(...ids.map(i=>level(ring[i],h)),col)
  }
  function fill(ring,y,Y,col,lid=roof){
    loop(ring,({len,panel})=>panel(0,len,y,Y,0,col))
    cap(ring,Y,lid)
  }
  const circle=([x,n],r,count=16)=>Array.from({length:count},(_,i)=>{
    const t=i*Math.PI*2/count
    return [x+r*Math.cos(t),n+r*Math.sin(t)]
  })
  function column(p,h,r){
    const ring=circle(p,r,12)
    fill(ring,0,h,0xc89c82)
    fill(circle(p,r+.14,12),0,.55,metal)
    fill(circle(p,r+.12,12),h-.35,h,brass)
  }
  function panes(f,x,X,y,Y,d,pitch=1.65){
    const count=Math.max(1,Math.round((X-x)/pitch))
    for(let i=0;i<count;i++){
      const l=x+(X-x)*i/count,r=x+(X-x)*(i+1)/count
      f.panel(l,r,y,Y,d,[0x38627a,0x325a72,0x426f82,0x426879,0x315569][i%5],1)
      f.panel(l,l+.087,y,Y,d+.055,metal)
    }
    f.panel(x,X,Y-.22,Y-.13,d+.065,0xffdda1,2)
    f.panel(x,X,y,y+.28,d+.06,dark)
  }
  // Original enamel lettering and two seasonal banner designs, no photographic textures.
  let map
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=1024
    const c=canvas.getContext('2d')
    c.textAlign='center';c.textBaseline='middle'
    for(const [text,y,size,col] of [['正 大 广 场',130,200,'#bf3925'],['SUPER BRAND MALL',328,84,'#fff3c2'],['SUPER BRAND MALL',455,84,'#ed623f']]){
      c.font='bold '+size+'px sans-serif';c.fillStyle='#472f27';c.fillText(text,515,y+4,985)
      c.fillStyle=col;c.fillText(text,512,y,985)
    }
    for(let i=0;i<2;i++){
      c.save();c.translate(i*220,512)
      c.beginPath();c.rect(0,0,220,512);c.clip()
      const g=c.createLinearGradient(0,0,100,512)
      g.addColorStop(0,'#f6eee6');g.addColorStop(.34,'#bbcfd8');g.addColorStop(1,'#eed1b3')
      c.fillStyle=g;c.fillRect(0,0,220,512)
      for(let j=0;j<20;j++){
        c.fillStyle=['#d08762','#964b37','#fae5d2','#6b4340','#e9b491'][j%5]
        c.beginPath();c.ellipse(i?210:10,350-j*3,310-j*12,92-j*4,(i?1:-1)*(.2+j*.026),0,Math.PI*2);c.fill()
      }
      c.fillStyle='#493f44';c.font='28px serif';c.fillText('SHANGHAI',110,59)
      c.font='14px serif';c.fillText('R I V E R   /   光 影',110,92);c.fillText('SUPER BRAND MALL',110,480)
      c.restore()
    }
    map=new CanvasTexture(canvas);map.colorSpace=SRGBColorSpace;map.anisotropy=4
  }
  const banner=(f,x,X,y,Y,d,uv)=>map&&f.panel(x,X,y,Y,d,0xffffff,3,uv)
  const a=record.outline
  // Chamfered east portal opposite the circular skywalk, striped stone returns.
  const east=[a[23],a[0],a[1],a[2],a[4],a[5],[-507,172.5],[-528.3,137.3],[-560.8,124.3],[-585.3,122.8],[-594.2,120.8],[-629,74],a[22]]
  const north=[a[5],a[6],a[7],a[8],[-594.2,120.8],[-585.3,122.8],[-560.8,124.3],[-528.3,137.3],[-507,172.5]]
  fill(east,0,35.5,shade)
  fill(north,0,35.8,dark)
  const seam=face(a[6],a[7])
  shop(seam,0,seam.len);curtain(seam,0,seam.len,10.35,35.8)
  function shop(f,x,X){
    const {panel,block}=f
    panes(f,x,X,.1,4.8,.06)
    panes(f,x,X,5,9.9,.06)
    block(x,X,4.65,5.1,0,.65,brass)
    block(x,X,9.8,10.28,0,1.06,stone)
    for(let s=x+.5;s<X-.5;s+=5.8)block(s-.34,s+.34,0,10,.1,.79,rose)
  }
  function banded(f,x,X,base,D,top=32){
    f.block(x,X,base,top,0,D,brick)
    for(let y=base+.15;y<top;y+=1.23)f.panel(x,X,y,Math.min(y+.51,top),D+.045,stone)
    for(let i=x+2;i<X;i+=2.4)f.panel(i-.024,i+.024,base,top,D+.07,0x925f54)
  }
  function gold(f,y,Y,d){
    const {len:L,block,panel}=f
    block(0,L,y,Y,0,d,brass)
    for(let h=y+.05;h<Y;h+=1.13)block(0,L,h,h+.098,d,d+.12,trim,2)
    for(let i=1.6;i<L;i+=1.6)panel(i-.02,i+.02,y,Y,d+.05,0x906c48)
  }
  loop(east,(f,i)=>{
    const {len:L,block,panel}=f
    if(i>=5&&i<12)return
    if(i===12){shop(f,0,L);curtain(f,0,L,10.28,35.5);return}
    if(i!==3)shop(f,0,L)
    gold(f,31.65,35.65,1.18)
    if(i===3){
      const m=L/2
      for(const s of [-1,1]){
        const x=s<0?0:m+5, X=s<0?m-5:L
        banded(f,x,X,19,1.45)
        banded(f,s<0?0:m+8,s<0?m-8:L,0,1,19)
        const k=m+s*13
        block(k-4.12,k+4.12,15.38,30.65,1.4,1.72,shade)
        banner(f,k-3.97,k+3.97,15.55,30.53,1.8,s<0?[0,.214,.002,.499]:[.216,.428,.002,.499])
        column(f.xy(m+s*6.7,.75),19,.76)
      }
      for(let j=0;j<8;j++){
        const h=j*4.1
        panes(f,m-4.98,m+4.98,h,h+3.15,.25)
        block(m-5,m+5,h+3.12,h+4.19,0,1.46,brass)
        panel(m-5,m+5,h+3.13,h+3.24,1.51,trim,2)
      }
      for(let n=-4;n<=4;n+=2)block(m+n-.08,m+n+.08,0,3.35,.25,.48,brass)
      block(m-7.6,m+7.6,9.25,9.54,0,4,metal)
      banner(f,m-5,m+5,9.57,10.9,1.7,[0,1,.625,.748])
    }else{
      const n=Math.round(L/16)
      for(let j=0;j<n;j++){
        const x=j*L/n,X=(j+1)*L/n
        if(j%3===1){
          for(let k=0;k<5;k++){
            const y=10.28+4.25*k
            panes(f,x,X,y,y+3.7,.28)
            block(x,X,y+3.48,y+4.26,0,.66,k%2?brick:rose)
          }
          block(x,X,30.9,31.66,0,.83,stone)
        }else banded(f,x,X,10.25,1)
        block(x,x+.74,10,31.65,0,1.14,rose)
        if(j%3===1)block(x+1,X-1,22.8,28,0,1.04,brick)
      }
    }
  })
  // Long north-facing curtain wall, layered horizontal spandrels and piloti.
  function curtain(f,start,end,y0,Y){
    const {panel,block}=f
    const step=(Y-y0)/5
    for(let i=0;i<5;i++){
      const y=y0+i*step
      panes(f,start,end,y,y+step,.36,2.45)
      panel(start,end,y,y+step*.38,.45,blue,1)
      block(start,end,y+.04,y+.16,.4,.75,0x7ca4ab)
      panel(start,end,y+step*.36,y+step*.36+.08,.56,0x83b7bd)
    }
    for(let x=start+.5;x<end;x+=8.5)block(x,x+.15,y0,Y,.4,.7,metal)
    block(start,end,Y-.1,Y+.2,0,.8,metal)
  }
  const river=face(a[5],a[6])
  shop(river,0,river.len)
  curtain(river,0,river.len,10.35,35.8)
  for(let s=4;s<river.len;s+=11)column(river.xy(s,1.35),17,.72)
  // Southern glazed lantern, on top of the low terrace.
  const clerestory=[[-600.2,86.4],[-565.2,95.7],[-532.8,108.1],[-508.3,120.1],[-496,131.9],[-510.7,140.4],[-527.2,131.8],[-546.3,124.2],[-564.7,120.6],[-593.5,118.7]]
  fill(clerestory,35.5,41.7,dark)
  loop(clerestory,f=>{
    panes(f,0,f.len,35.56,41.65,.06)
    f.panel(0,f.len,39.3,39.49,.18,metal)
  })
  // Western portico, upper rotunda and attached smaller balcony wing.
  function arc(center,r,deg1,deg2,count,draw){
    const at=t=>[center[0]+r*Math.cos(t*Math.PI/180),center[1]+r*Math.sin(t*Math.PI/180)]
    const line=Array.from({length:count+1},(_,i)=>at(deg1+(deg2-deg1)*i/count))
    for(let i=0;i<count;i++)draw(face(line[i],line[i+1]),i)
  }
  const west=[-627,109]
  fill(circle(west,28.3,64),0,13.2,dark)
  fill(circle(west,34.8,64),13.2,35.92,blue)
  cap(circle(west,34.8,64),13.2,shade)
  arc(west,28.3,33.75,247.5,38,(f,i)=>{
    panes(f,0,f.len,0,6.2,.075)
    panes(f,0,f.len,6.3,13.16,.075)
    if(i%2===0)column(f.xy(0,4.26),13.22,1.04)
  })
  arc(west,34.8,33.75,247.5,38,(f,i)=>{
    const {len:L,panel,block}=f
    for(let j=0;j<5;j++){
      const h=13.2+j*3.95
      block(-.05,L+.05,h,h+1.75,0,.49,i<17?brass:brick)
      panel(0,L,h+1.65,h+1.74,.53,trim)
      panel(0,L,h+1.8,h+3.88,.08,j%2?blue:0x286b88,1)
      for(let s=0;s<L;s+=L/3)panel(s,s+.078,h+1.74,h+3.95,.16,metal)
    }
    gold(f,32.91,35.85,.53)
    if(i>=7&&i<14)banner(f,0,L,33.05,35.81,.76,[(i-7)/7,(i-6)/7,.751,.999])
    if(i>=7&&i<14)banner(f,0,L,29.23,30.92,.78,[(i-7)/7,(i-6)/7,.5,.624])
    if(i>=17&&i<31)banner(f,0,L,33.13,35.72,.79,[(i-17)/14,(i-16)/14,.625,.747])
  })
  const annex=[-651,122]
  fill(circle(annex,15.8,36),12.9,30.55,dark)
  cap(circle(annex,15.8,36),12.9,shade)
  arc(annex,15.8,60,250,19,(f,i)=>{
    if(i%3===1)column(f.xy(0,-2),12.9,.8)
    for(let j=0;j<5;j++){
      const h=12.9+j*3.53
      f.block(-.08,f.len+.08,h,h+1.84,0,.45,rose)
      f.panel(0,f.len,h+1.84,h+3.49,.08,dark,1)
      f.panel(0,f.len,h+1.79,h+1.9,.47,trim,2)
    }
    f.panel(0,f.len,30.55,31.52,.09,metal)
    for(const x of [.1,2.1])f.panel(x,x+.095,30.55,31.55,.13,trim)
  })
  // Roof service lanes and skylight ribs. Separate vents from the penthouse lids.
  const lane=face([-609,58],[-607,59])
  for(let i=0;i<14;i++){
    const x=i*10.5
    lane.block(x,x+10.32,.04+35.5,35.86,1.8,2.96,metal)
    if(i%3===0)lane.block(x,x+.78,35.5,35.9,-6,2.5,roof)
  }
  for(let i=0;i<2;i++){
    const ridge=face([-600+38*i,131+19*i],[-598+38*i,132+19*i])
    ridge.block(0,28,35.8,36.3,0,7,metal)
    for(let j=0;j<16;j++){
      const x=j*1.75
      for(const d of [0,7])quad(ridge.p(x,36.32,d),ridge.p(x+1.6,36.32,d),ridge.p(x+1.6,37.9,3.5),ridge.p(x,37.9,3.5),0x698391,1)
    }
  }
  // Rooftop service cores, louvres and radiating seams.
  const drum=[-494.3,151.6]
  fill(circle(drum,20,48),35.45,47.57,metal)
  arc(drum,20,0,360,48,(f,i)=>{
    panes(f,0,f.len,35.54,44.1,.085)
    f.panel(0,f.len,39.7,40,.16,metal)
    f.panel(0,f.len,44.1,47.52,.17,brass)
    if(i%2===0)f.panel(0,.13,44,47.6,.25,trim)
    f.panel(0,f.len,47.4,47.57,.24,trim,2)
  })
  function plant(p,w,d,base,h){
    const f=face(p,[p[0]+2,p[1]+1])
    f.block(0,w,base,h,0,d,roof)
    f.panel(0,w,base,h,0,metal)
    for(let s=1;s<w-1;s+=1.4)quad(f.p(s,h+.025,.8),f.p(s+.85,h+.025,.8),f.p(s+.85,h+.025,d-.8),f.p(s,h+.025,d-.8),metal)
    f.block(-.14,w+.14,h-.18,h,-.14,d+.14,trim)
    for(let i=1;i<w-1;i+=1.2)f.panel(i,i+.55,base+.18,h-.27,d+.1,metal)
  }
  plant([-506,153],18,8,47.57,record.height_m)
  plant([-501,161],13,5,47.57,record.height_m)
  plant([-568,163],24,18,35.8,38.2)
  plant([-486,196],22,14,35.5,37.5)
  plant([-646,108],22,10,35.92,38.05)
  for(let i=0;i<7;i++)plant([-594+12*i,81+6*i],8,5,35.5,36.88)
  const mats=[]
  batches.forEach(({p,c,uv},i)=>{
    if(!p.length)return
    const geo=new BufferGeometry()
    geo.setAttribute('position',new Float32BufferAttribute(p,3))
    geo.setAttribute('color',new Float32BufferAttribute(c,3))
    if(uv.length)geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
    geo.computeVertexNormals()
    const mat=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:i===1?.24:.74,metalness:i===1?.15:.03})
    if(i===3){mat.map=map;mat.emissiveMap=map;mat.alphaTest=.39}
    mats[i]=mat
    const mesh=new Mesh(geo,mat)
    mesh.name=['Stone and bronze','Curtain glazing','Arcade lighting','Signage'][i]
    mesh.receiveShadow=true;mesh.castShadow=i===0
    root.add(mesh)
  })
  root.userData.setNight=(night,neon=1)=>{
    mats[0].emissive.setRGB(.043*night,.018*night,.008*night)
    mats[1].emissive.setRGB(.076*night,.109*night,.13*night)
    mats[2].emissive.setRGB(1,.63,.24).multiplyScalar(night*(.26+.83*neon))
    if(mats[3])mats[3].emissive.setScalar(.2+night*(.4+.5*neon))
  }
  root.userData.setNight(0)
  return root
}
