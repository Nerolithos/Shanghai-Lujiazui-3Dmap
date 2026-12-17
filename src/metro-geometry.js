import * as T from 'three'

// Centred in metres. Coordinates are right, up, forward (-Z). The static
// architecture is written straight into indexed colour batches; there is no
// Object3D per slat, glazing bar, tread, or floor tile.
const colours=new Map()
const rgb=c=>{
  if(Array.isArray(c))return c
  if(!colours.has(c))colours.set(c,new T.Color(c).toArray())
  return colours.get(c)
}
const raw=()=>({v:[],rgb:[],idx:[],uv:[]})
const V=a=>new T.Vector3(...a)
export function batch(name,{exterior=false}={}){
  const solid=raw(),glass=raw(),lit=raw(),signs=raw()
  const group=new T.Group();group.name=name
  let paper,texture,pen,px=2,py=2,row=0
  const tiles=new Map()
  function surface(data,A,B,C,D,c,tint=1,uv=null){
    const v=data.v.length/3
    const corners=[A,B,C,D]
    for(let i=0;i<4;i++){
      const a=corners[i]
      data.v.push(a[0],a[1],-a[2])
      if(!uv){
        const t=Array.isArray(tint)?tint[i]:tint,f=rgb(c)
        data.rgb.push(f[0]*t,f[1]*t,f[2]*t)
      }
    }
    if(uv)data.uv.push(...uv)
    data.idx.push(v,v+1,v+2,v,v+2,v+3)
  }
  const target=k=>k==='glass'?glass:k==='lit'?lit:solid
  function quad(a,b,c,d,color,k=1,kind){
    surface(target(kind),a,b,c,d,color,k)
  }
  function box(x,y,s,w,h,l,col,kind){
    const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,e=s-l/2,f=s+l/2,m=target(kind)
    const dress=kind!=='lit'&&!exterior
    const shade=k=>dress?k:1
    surface(m,[a,c,e],[b,c,e],[b,d,e],[a,d,e],col,shade([.85,.85,1,1]))
    surface(m,[b,c,f],[a,c,f],[a,d,f],[b,d,f],col,shade([.81,.81,.96,.96]))
    surface(m,[a,c,f],[a,c,e],[a,d,e],[a,d,f],col,shade(.79))
    surface(m,[b,c,e],[b,c,f],[b,d,f],[b,d,e],col,shade(.88))
    surface(m,[a,d,e],[b,d,e],[b,d,f],[a,d,f],col,shade(1.04))
    surface(m,[a,c,f],[b,c,f],[b,c,e],[a,c,e],col,shade(.69))
  }
  function tube(a,b,r,c,n=8,kind){
    const axis=V(b).sub(V(a)).normalize()
    const u=axis.clone().cross(Math.abs(axis.y)<.95?new T.Vector3(0,1,0):new T.Vector3(0,0,1)).normalize()
    const v=axis.clone().cross(u)
    const point=(base,t)=>V(base).addScaledVector(u,r*Math.cos(t)).addScaledVector(v,r*Math.sin(t)).toArray()
    const grad=t=>.49+.49*Math.cos(t)**2+.56*Math.abs(Math.cos(t+.85))**12
    for(let i=0;i<n;i++){
      const t=i*2*Math.PI/n,k=(i+1)*2*Math.PI/n
      quad(point(a,t),point(a,k),point(b,k),point(b,t),c,[grad(t),grad(k),grad(k),grad(t)],kind)
    }
  }
  function rail(points,r,c,n=8,kind){
    for(let i=1;i<points.length;i++)tube(points[i-1],points[i],r,c,n,kind)
  }
  function plate(key,w,h,draw){
    if(tiles.has(key))return tiles.get(key)
    if(!paper){
      paper=document.createElement('canvas');paper.width=1024;paper.height=exterior?256:1024
      pen=paper.getContext('2d');texture=new T.CanvasTexture(paper);texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=4;texture.name=name+' · signage'
    }
    if(px+w+2>paper.width){px=2;py+=row+4;row=0}
    if(py+h+2>paper.height)throw Error('Metro signage atlas exceeds budget: '+name+' '+key)
    pen.save();pen.translate(px,py);pen.beginPath();pen.rect(0,0,w,h);pen.clip()
    pen.textAlign='center';pen.textBaseline='middle';pen.fillStyle='#162126';pen.fillRect(0,0,w,h)
    const text=(str,x,y,size,fill='#fff',weight=550,max=w*.96)=>{
      pen.fillStyle=fill
      pen.font=weight+' '+size+'px -apple-system, "PingFang SC", "Noto Sans SC", sans-serif'
      pen.fillText(str,x,y,max)
    }
    draw(pen,text,w,h);pen.restore()
    const x=(px+.5)/paper.width,y=1-(py+h-.5)/paper.height,X=(px+w-.5)/paper.width,Y=1-(py+.5)/paper.height
    const result=[x,y,X,y,X,Y,x,Y]
    tiles.set(key,result);px+=w+4;row=Math.max(row,h)
    return result
  }
  function label(uv,x,y,s,w,h,angle=0){
    const a=Math.cos(angle)*w/2,b=Math.sin(angle)*w/2
    surface(signs,[x-a,y-h/2,s-b],[x+a,y-h/2,s+b],[x+a,y+h/2,s+b],[x-a,y+h/2,s-b],null,1,uv)
  }
  function finish(){
    for(const [a,type] of [[solid,'solid'],[lit,'light'],[glass,'glass'],[signs,'signs']]){
      if(!a.v.length)continue
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(a.v,3))
      geo.setIndex(a.idx)
      if(a.uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2))
      if(a.rgb.length)geo.setAttribute('color',new T.Float32BufferAttribute(a.rgb,3))
      const config={vertexColors:!!a.rgb.length,side:T.DoubleSide}
      let material
      if(exterior&&type==='solid'){
        geo.computeVertexNormals()
        material=new T.MeshStandardMaterial({...config,roughness:.63,metalness:.1})
      }else{
        if(type==='glass')Object.assign(config,{transparent:true,opacity:.23,depthWrite:false,forceSinglePass:true})
        if(type==='signs')Object.assign(config,{map:texture,alphaTest:.42})
        material=new T.MeshBasicMaterial({...config,toneMapped:false})
      }
      const object=new T.Mesh(geo,material);object.name=name+' · '+type
      if(exterior&&type==='solid')object.receiveShadow=true
      group.add(object)
    }
    return group
  }
  return {box,quad,tube,rail,label,plate,group,finish}
}
export function disposeTree(root){
  const seen=new Set()
  root.traverse(o=>{
    if(!o.isMesh)return
    for(const obj of [o.geometry,o.material.map,o.material]){
      if(obj&&!seen.has(obj)){seen.add(obj);obj.dispose()}
    }
  })
}
