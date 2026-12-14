// Shanghai Information Tower, 211 m architecture / 288 m tip
// https://www.skyscrapercenter.com/building/id/1427
// The OSM service mast part is NOT a 288 m occupied slab. The widths,
// screen courses and tower trussing below are visual estimates from photos.
import * as T from 'three'

export function buildInformationDetail(record) {
  const group = new T.Group()
  group.name = '上海信息大楼 · Pudong International Information Port'
  const [east, north] = record.xy
  group.position.set(east, 0, -north)
  group.rotation.y = -Math.atan2(24.4808, 64.0859)
  const box = new T.BoxGeometry(), round = new T.CylinderGeometry(.5,.5,1,16)
  const steel = 0xa1b1ba, pale = 0xe3e4df, stone = 0xcdd2d2, ink = 0x253f51
  const bins = new Map(), point = new T.Vector3(), up = new T.Vector3(0,1,0)
  const matrix = new T.Matrix4(), tint = new T.Color(), identity = new T.Quaternion()
  function part(color,x,y,z,w,h,d,kind='panel',shape=box,q=identity) {
    if(!bins.has(kind)) bins.set(kind,{positions:[],colors:[],indices:[]})
    const {positions,colors,indices} = bins.get(kind), offset = positions.length/3
    matrix.compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d))
    tint.set(color)
    const attr = shape.attributes.position
    for(let i=0;i<attr.count;i++) {
      point.fromBufferAttribute(attr,i).applyMatrix4(matrix)
      positions.push(point.x,point.y,point.z)
      colors.push(tint.r,tint.g,tint.b)
    }
    for(const i of shape.index.array) indices.push(i+offset)
  }
  function rod(a,b,w,color) {
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a))
    const mid = new T.Vector3(...a).addScaledVector(dir,.5), h=dir.length()
    part(color,mid.x,mid.y,mid.z,w,h,w,'panel',box,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
  }

  // Offset spine, east service shaft and west-to-east stepped shoulders.
  part(ink,-3.45,91,0,68.2,182,23.6)
  const caps = [[-37.55,-30,184],[-30,-23,188],[-23,-16,192],[-16,-9,196],[-9,-2,200],[-2,22,202.5],[22,30.75,207]]
  for(const [a,b,h] of caps) {
    const x=(a+b)/2
    part(a< -2?stone:ink,x,(h+180)/2,0,b-a,h-180,23.5)
    part(steel,x,h-.25,0,b-a,.5,23.8)
    part(0x8c9899,x,h+.12,0,b-a-.6,.2,22.2)
  }
  for(let i=0;i<6;i++) {
    part(stone,2+3.2*i,203.6,-3,2.6,2.1,5)
    part(ink,2+3.2*i,204.7,-3,2.15,.14,2.15,'panel',round)
  }
  part(steel,26,208.9,.5,7.5,4.2,8.7)

  for(const side of [-1,1]) {
    const face=(c,x,y,z,w,h,d,k)=>part(c,x,y,z*side,w,h,d,k)
    // Blue curtain wall: individual glass panels with deep floor rails and
    // continuous vertical fins on top of the two exposed high-rise planes.
    for(let i=0;i<30;i++) {
      const x=-34.5+i*1.86, top=x< -9?166:x< -2?199:202
      const start=side>0?127:32
      face(steel,x-.91,(start+top)/2,12.2,.11,top-start,.48)
      for(let y=start;y+3.4<=top;y+=3.75){
        const lit=Math.sin(Math.floor(i/5)*2+y*.85)>.51
        const glass=[0x365a72,0x365770,0x487189,0x38596f,0x42617b][(i+Math.floor(y/3.75))%5]
        face(glass,x,y+1.73,11.95,1.82,3.39,.23,lit?'office':'glass')
      }
    }
    // Four glazed levels rise in steps into the white parapet. Keep the
    // panel returns attached to the concrete immediately behind the glass.
    for(let k=0;k<4;k++){
      const top=caps[k][2], x=caps[k][0], width=caps[k][1]-x
      face(pale,x+width/2,top-8.85,12,width,17.7,.92)
      for(let h=167;h<top-18;h+=3.75) {
        face(0x38596f,x+width/2,h+.7,12,width-.08,3.51,.36,'glass')
      }
      for(let j=0;j<4;j++)face(steel,x+.16+j*width/4,(top-18+165)/2,12.26,.12,top-18-165,.34)
      for(let j=0;j<5;j++)face(0xbac0c0,x+width/2,top-2.6-j*3.41,12.48,width,.068,.05)
    }
    for(const [x,h] of [[-36.5,185],[20.95,204],[30,207]]) {
      part(pale,x,h/2,side*12.15,1.9,h,1.9,'panel',round)
    }
    face(steel,25.5,102,11.9,6.6,204,.28)
    for(let j=0;j<44;j++) {
      face(0x4c7586,25.5,2.5+j*4.59,12.18,5.6,3.2,.32,'glass')
      face(pale,25.5,4.16+j*4.59,12.37,6.1,.24,.56)
    }
    // Recessed public lobby, cylindrical canopy pins, segmented revolving doors.
    face(0x417785,-7.5,16,12.7,49,32,1.6,'office')
    for(let i=0;i<=24;i++)face(steel,-31.5+2*i,15.4,13.65,.16,30.8,.6)
    for(let i=1;i<=7;i++)face(steel,-7.5,i*4,13.62,48,.13,.3)
    for(let i=0;i<3;i++) {
      face(steel,-7.5,15.13+i*4,13.98,47,.19,.55)
      face(ink,-7.5,14.96+i*4,13.84,47,.15,.36)
    }
    face(stone,-7.5,6.45,15,34,.55,4)
    face(ink,-7.5,6.12,16.8,34,.14,.2)
    for(const x of [-22,-16,1,7])part(steel,x,3,side*16,.46,6,.46,'panel',round)
    for(const x of [-12,-7,-2]) {
      part(0x354b56,x,2.25,side*14,4.1,4.5,4.1,'glass',round)
      part(steel,x,4.53,side*14,4.3,.31,4.3,'panel',round)
    }
  }

  // The principal (southwest) elevation is a large perforated pale screen,
  // not repeated residential windows. Deep reveal forms a dark shadow line.
  part(stone,-34.9,63.5,13.35,5.6,127,3.15)
  part(stone,17.7,63.5,13.35,6.2,127,3.15)
  part(pale,-8.6,35.4,13.4,47.1,9.5,3)
  part(ink,-8.6,80.2,13.45,47,80.8,1.28)
  for(let i=0;i<16;i++) {
    const y=40.15+i*4.64
    part(i%3?stone:0xc5cdcf,-8.6,y+1.65,14.53,47.15,3.34,1)
    part(pale,-8.6,y+3.26,15,47.2,.18,.3)
    part(0x7c929a,-8.6,y+.08,14.84,47.15,.15,.52)
  }
  part(0x477078,-8.6,118.4,14.12,47,8.2,.32,'glass')
  for(let i=0;i<20;i++)part(steel,-31+i*2.36,118.4,14.38,.17,8.2,.38)
  part(pale,-8.6,124.66,13.97,47.1,4.8,2.16)
  for(let i=0;i<24;i++)part(0x728895,-35.6,4+i*5,14.99,.56,1.9,.16)
  for(let i=0;i<7;i++)part(steel,-31+i*7.46,35.4,14.96,.05,9.35,.04)
  // End faces. The east side carries the communications operator's sign.
  for(const sign of [-1,1]){
    const x=sign>0?30.7:-37.62, top=sign>0?207:184
    part(stone,x,top/2,0,.56,top,23.6)
    for(let y=3;y<top-3;y+=4.56){
      part(ink,x+sign*.31,y,-5,.24,1.44,11.7,'glass')
      part(pale,x+sign*.51,y+.87,-5,.5,.28,11.95)
    }
    for(const z of [1.6,10.8])part(steel,x+sign*.38,top/2,z,.57,top,.54)
  }
  part(stone,34,10.95,1,6.5,21.9,27)
  for(let j=0;j<4;j++)part(ink,37.33,3+j*4.35,-3,.29,1.3,18)
  part(steel,34,22,1,6.6,.38,27.1)
  if(typeof document!=='undefined') {
    const canvas=document.createElement('canvas')
    canvas.width=144;canvas.height=768
    const c=canvas.getContext('2d')
    c.fillStyle='#203b81';c.textAlign='center';c.font='bold 92px sans-serif'
    ;[...'中国电信'].forEach((s,i)=>c.fillText(s,72,234+i*125,125))
    c.strokeStyle='#224d9f'; c.lineWidth=14
    for(const s of [-1,1]){
      c.beginPath();c.ellipse(72,78,55,21,s*.68,0,Math.PI*2);c.stroke()
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
    const logo=new T.Mesh(new T.PlaneGeometry(6,32),new T.MeshBasicMaterial({map,alphaTest:.35}))
    logo.rotation.y=Math.PI/2;logo.position.set(31.12,188,6.2);group.add(logo)
  }
  // Communications lattice: four inclined legs and braced lift stages.
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  function joint(i,y,r){const [u,v]=corners[i%4];return [26.25+u*r,y,.5+v*r]}
  const lifts=[[211,3],[223,2.86],[234,2.74],[239,2.72],[245,1.95],[255,1.45],[265,1.02],[276,.71]]
  for(let i=1;i<lifts.length;i++){
    const [low,r]=lifts[i-1],[high,s]=lifts[i]
    for(let k=0;k<4;k++){
      const a=joint(k,low,r),b=joint(k,high,s)
      rod(a,b,.38,steel)
      rod(b,joint(k+1,high,s),.24,0x556876)
      rod(a,joint(k+1,high,s),.21,0x738692)
      rod(b,joint(k+1,low,r),.19,0x637786)
    }
    if(i<=3) {
      part(ink,26.25,high-.5,.5,s*2+.84,.88,s*2+.84)
      part(0x455669,26.25,(high+low)/2,.5,s*1.5,high-low,s*1.5)
    }
  }
  part(steel,26.25,282,.5,.34,12,.34,'panel',round)
  part(0xe16045,26.25,275.9,.5,1.76,.6,1.76,'beacon')
  for(const [kind,{positions,indices,colors}] of bins) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(indices);geo.computeVertexNormals()
    const mat = new T.MeshStandardMaterial({vertexColors:true,roughness:kind==='panel'?.65:.24,metalness:kind==='panel'?.1:.34})
    const mesh = new T.Mesh(geo,mat)
    mesh.name='Information · '+kind
    mesh.castShadow=kind==='panel';mesh.receiveShadow=true
    group.add(mesh);bins.set(kind,mat)
  }
  box.dispose();round.dispose()
  group.userData.setNight=(n,neon=0)=>{
    bins.get('office').emissive.setHex(0xffda9a).multiplyScalar(.24*n)
    bins.get('glass').emissive.setHex(0x66a9db).multiplyScalar(.05*n+.08*neon)
    bins.get('panel').emissive.setHex(0xb9d5ff).multiplyScalar(.028*n+.077*neon)
    bins.get('beacon').emissive.setHex(0xff1909).multiplyScalar(2*n)
  }
  return group
}
