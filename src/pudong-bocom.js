// Bank of Communications, 188 Yincheng Middle Road. The two offset trapezoids
// follow actual OSM building:parts, not the much larger common podium.
// See docs/pudong-bocom.md for the roof/antenna height distinction.
import * as T from 'three'

const north = [[-87.7216,420.8649],[-107.8991,450.3129],[-120.7411,431.154],[-93.1042,412.8266]]
const south = [[-87.874,366.803],[-74.5843,386.6383],[-126.438,422.6389],[-132.5351,413.5584]]
const mix = (a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const lift = ([x,y],h)=>[x,h,-y]
const metal = 0xbac3c5, edge = 0xe0e3df, steel = 0x768690, shade = 0x384859

export function buildBocomDetail(record) {
  const root = new T.Group()
  root.name='交银金融大厦 · BOCOM'
  const night={value:0}
  const bins=Array.from({length:3},()=>({p:[],c:[],u:[],index:[]}))
  function quad(a,b,c,d,col,kind=0,uv) {
    const o=bins[kind], i=o.p.length/3, color=new T.Color(col)
    for (const v of [a,b,c,d]) { o.p.push(...v);o.c.push(color.r,color.g,color.b) }
    o.u.push(...(uv||[0,0,1,0,1,1,0,1]))
    o.index.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Square-section metal rails, including raking rafters and aerial trusses.
  function bar(a,b,w,col=metal,kind=0,d=w) {
    const dir=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize()
    const u=new T.Vector3(Math.abs(dir.y)>.98?1:0,Math.abs(dir.y)>.98?0:1,0).cross(dir).normalize()
    const v=new T.Vector3().crossVectors(dir,u).multiplyScalar(d/2)
    u.multiplyScalar(w/2)
    const ends=[a,b].map(p=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>p.map((n,i)=>n+x*u.getComponent(i)+y*v.getComponent(i))))
    const [l,r]=ends
    for(let i=0;i<4;i++){ const j=(i+1)%4;quad(l[i],l[j],r[j],r[i],col,kind) }
    quad(...l.slice().reverse(),col,kind);quad(...r,col,kind)
  }
  const nudge=(p,n,s)=>[p[0]+n[0]*s,p[1]+n[1]*s]
  function face(a,b) {
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]), n=[(b[1]-a[1])/length,(a[0]-b[0])/length]
    const p=(t,h,s=0)=>lift(nudge(mix(a,b,t),n,s),h)
    const plate=(l,r,lo,hi,col,s=0,kind=0)=>quad(p(l,lo,s),p(r,lo,s),p(r,hi,s),p(l,hi,s),col,kind)
    const fin=(t,lo,hi,w,s,col,kind=0)=>quad(p(t-w/2/length,lo,s),p(t+w/2/length,lo,s),p(t+w/2/length,hi,s),p(t-w/2/length,hi,s),col,kind)
    return {length,p,plate,fin}
  }
  function roof(ring,hh,col) {
    const vs=ring.map(p=>new T.Vector2(...p))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(vs,[])){
      const at=i=>lift(ring[i],hh[i])
      quad(at(a),at(b),at(c),at(c),col)
    }
  }
  function tower(ring,heights,levels,high) {
    const low=Math.min(...heights), base=22.55, pitch=(low-base)/levels
    const top=ring.map((p,i)=>lift(p,heights[i]))
    // A ruled surface fits the rafters despite the non-parallel ends.
    const panel=(x,y)=>mix(mix(top[0],top[1],x),mix(top[3],top[2],x),y)
    for(let x=0;x<12;x++)for(let y=0;y<20;y++){
      quad(panel(x/12,y/20),panel((x+1)/12,y/20),panel((x+1)/12,(y+1)/20),panel(x/12,(y+1)/20),y%3===1?0x65828f:0x546f7d)
    }
    for(let i=0;i<4;i++){
      const j=(i+1)%4,a=ring[i],b=ring[j],{p,length,plate,fin}=face(a,b)
      const h=heights[i],k=heights[j], bays=Math.round(length/1.69)
      const deep=high?0x527282:0x748390
      quad(p(0,base),p(1,base),p(1,k),p(0,h),deep,1,[0,0,bays,0,bays,(k-base)/pitch,0,(h-base)/pitch])
      // Horizontal projecting blades generate true shadow lines, including on
      // the narrow ends. A shadow gap separates the fascia from the glass.
      for(let m=0;m<=levels;m++){
        const y=base+m*pitch, mech=m===levels-1 || m===Math.round(levels*.48)
        if(mech){
          plate(0,1,y,y+pitch-.4,shade,.033)
          for(let g=1;g<9;g++)plate(0,1,y+g*.4,y+g*.4+.105,steel,.07)
        }
        const protrude=mech?.72:.42
        quad(p(0,y),p(0,y,protrude),p(1,y,protrude),p(1,y),metal)
        plate(0,1,y-.46,y,mech?edge:metal,protrude)
        plate(0,1,y-.65,y-.46,shade,protrude-.04)
        quad(p(0,y-.65),p(1,y-.65),p(1,y-.65,protrude),p(0,y-.65,protrude),steel)
      }
      for(let m=0;m<=bays;m++){
        const t=m/bays, y=h+(k-h)*t
        fin(t,base,y,m%3===0?.22:.115,.12,m%3===0?metal:steel)
        if(m%3===0)bar(p(t,base,.14),p(t,y,.14),.16,metal)
      }
      if(h!==k){
        // Triangular clerestory below the sloping glass roof.
        for (let y=low+2;y<Math.max(h,k)-1;y+=2){
          const t=(y-h)/(k-h)
          bar(p(h>k?0:t,y,.12),p(h>k?t:1,y,.12),.14,steel)
        }
      }
      bar(p(0,base),top[i],.75,edge)
      bar(top[i],top[j],.96,edge)
      bar(p(0,h-.8,.35),p(1,k-.8,.35),.23,0x9dbbcd,2)
      // Pale service blades against the central cleft. Keep the exposed
      // outside elevations glazed and the west end's uninterrupted fins.
      if((high&&i===2)||(!high&&i===1)){
        const t=high?.025:.91, span=high?.17:.09
        const a=t,b=t+span,y1=h+(k-h)*a,y2=h+(k-h)*b
        quad(p(a,base,.9),p(b,base,.9),p(b,y2,.9),p(a,y1,.9),metal)
        for(const q of [a,b])bar(p(q,base,.9),p(q,h+(k-h)*q,.9),.36,edge,2)
        for(let m=1;m<6;m++){
          const q=a+(b-a)*m/6
          fin(q,base,h+(k-h)*q,.065,.92,steel)
        }
      }
    }
    // Exposed shear wall on the bank-facing short end.
    if(!high){
      const {p,plate}=face(ring[2],ring[3])
      plate(0,1,base,197.4,0xb0bcc6,1.14)
      for(let t of [0,1]){
        quad(p(t,base),p(t,197.4),p(t,197.4,1.14),p(t,base,1.14),steel)
        bar(p(t,base,1.17),p(t,197.4,1.17),.31,edge)
      }
      for(let j=0;j<41;j++)plate(0,1,base+j*pitch,base+j*pitch+.07,steel,1.17)
      for(let t of [.25,.50,.75])bar(p(t,base,1.15),p(t,197.4,1.15),.07,steel)
      const emblem=(a,r)=>p(.5+r*Math.cos(a)/10.94,181+r*Math.sin(a),1.25)
      for(let j=0;j<40;j++){
        let a=j*Math.PI/20,b=(j+1)*Math.PI/20
        quad(emblem(a,2.7),emblem(a,3.6),emblem(b,3.6),emblem(b,2.7),0x205183)
      }
      for(let j of [-1,1]){
        bar(p(.5,183.8,1.25),p(.5+j*.25,181.1,1.25),.72,0x205183)
        bar(p(.5+j*.11,182.3,1.25),p(.5+j*.11,178.2,1.25),.61,0x205183)
      }
    }
    const line=(a,b,w,color)=>bar(a.map((v,i)=>v+(i===1?.12:0)),b.map((v,i)=>v+(i===1?.12:0)),w,color)
    for(let i=1;i<12;i++)line(mix(top[0],top[1],i/12),mix(top[3],top[2],i/12),.2,metal)
    for(let i=1;i<20;i++)line(mix(top[0],top[3],i/20),mix(top[1],top[2],i/20),.13,steel)
  }
  tower(north,[230.4,230.4,200.5,200.5],42,true)
  tower(south,[166.6,166.6,197.4,197.4],35,false)

  // A recessed, vertically ribbed lens closes the 40-storey atrium.
  const court=[south[2],mix(south[2],south[1],.53),north[3],north[2]]
  for(let i of [1,3]){
    const {p,length,plate}=face(court[i],court[(i+1)%4])
    quad(p(0,22),p(1,22),p(1,163),p(0,163),0x284856,1,[0,0,7,0,7,34,0,34])
    for(let m=0;m<=7;m++)bar(p(m/7,22,.27),p(m/7,163,.27),.2,steel)
    for(let j=0;j<=34;j++)plate(0,1,22+j*4.14,22.2+j*4.14,steel,.2)
    for(let j=0;j<4;j++)bar(p(0,161+j*.6),p(1,161+j*.6),.36,metal)
  }
  roof(court,court.map(()=>163),0x668a96)
  for(let i=1;i<14;i++)bar(lift(mix(court[0],court[1],i/14),163.2),lift(mix(court[3],court[2],i/14),163.2),.19,edge)
  // Twin silver masts and tapering lattice near the high corner.
  for(let m=0;m<2;m++){
    const anchor=mix(north[0],north[1],.26+m*.46)
    const at=(x,y,h)=>lift([anchor[0]+x,anchor[1]+y],h)
    for(let k=0;k<3;k++){
      const pos=(j,h)=>at((265-h)*.052*Math.cos(j*2.094),(265-h)*.052*Math.sin(j*2.094),h)
      bar(pos(k,229),pos(k,260),.25,metal)
      for(let h=230;h<258;h+=4){
        bar(pos(k,h),pos(k+1,h+4),.105,steel)
        bar(pos(k,h),pos(k+1,h),.11,metal)
      }
    }
    bar(at(0,0,229),at(0,0,265),.22,edge)
  }
  // Stone podium follows the actual street polygon. West corner is cut back
  // behind the flared circular banking hall rather than filling its windows.
  const base=record.outline.slice(7,14)
  const ring=[[-130.5,418],...base,[-132.2,444]]
  roof(ring,ring.map(()=>22.55),0x849699)
  for(let i=0;i<ring.length;i++){
    const {p,length,plate}=face(ring[i],ring[(i+1)%ring.length])
    const bays=Math.max(2,Math.round(length/3.6))
    quad(p(0,0),p(1,0),p(1,22.55),p(0,22.55),0x526973,1,[0,0,bays*2,0,bays*2,5,0,5])
    for(let m=0;m<=bays;m++)bar(p(m/bays,0,.25),p(m/bays,22.8,.25),m%4===0?.86:.43,metal)
    for(let h of [0,5.4,19.8,22.2])bar(p(0,h+.3,.24),p(1,h+.3,.24),.75,edge)
    plate(0,1,20,22.55,metal,.14)
    if(length>20){
      for(let m=0;m<4;m++)bar(p(.37+m*.075,0,4.3),p(.37+m*.075,5.5,4.3),.38,edge)
      quad(p(.33,5.6),p(.33,5.6,5),p(.63,5.6,5),p(.63,5.6),0x81a5ae)
      bar(p(.33,5.6,5),p(.63,5.6,5),.38,metal)
    }
  }
  const circ=(i,y,r=13.3+y*.155)=>lift([-138.2+r*Math.cos(i*Math.PI/32),430.1+r*Math.sin(i*Math.PI/32)],y)
  for(let i=0;i<64;i++){
    const at=(h,s=0)=>circ(i,h,13.3+h*.155+s)
    const next=(h,s=0)=>circ(i+1,h,13.3+h*.155+s)
    quad(at(0),next(0),next(28),at(28),0x67858d,1,[i,0,i+1,0,i+1,6,i,6])
    bar(at(0,.1),at(28,.1),.19,edge)
    for(const h of [1,5,9.6,14.2,18.8,23.4,27.5]){
      quad(at(h-.83,.34),next(h-.83,.34),next(h,.34),at(h,.34),metal)
      quad(at(h),at(h,.34),next(h,.34),next(h),edge)
    }
    quad(circ(i,28,13),circ(i,28,18),circ(i+1,28,18),circ(i+1,28,13),edge)
    quad(circ(i,28,13),circ(i+1,28,13),circ(i+1,26,13),circ(i,26,13),steel)
    quad(circ(i,26,13),circ(i+1,26,13),circ(i,26,0),circ(i,26,0),shade)
  }
  for(let j=-12;j<=12;j+=1.5){
    const r=Math.sqrt(169-j*j)
    bar(lift([-138.2+j,430.1-r],26.8),lift([-138.2+j,430.1+r],26.8),.62,metal)
  }
  const names=['Limestone & brise-soleil','Insulated curtain wall','Cobalt tracery']
  bins.forEach(({p,c,u,index},kind)=>{
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(u,2))
    geometry.setIndex(index);geometry.computeVertexNormals()
    const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:kind===1?.27:.69,metalness:kind===1?.24:.08})
    if(kind===1)material.onBeforeCompile=shader=>{
      shader.uniforms.bocomNight=night
      shader.vertexShader='varying vec2 bUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbUv=uv;')
      shader.fragmentShader='uniform float bocomNight; varying vec2 bUv;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec2 cell=fract(bUv);
        vec2 fw=max(fwidth(bUv),vec2(.001));
        float vis=1.-smoothstep(.24,.76,max(fw.x,fw.y));
        float pane=smoothstep(.015,.045+fw.x,min(cell.x,1.-cell.x))*
            smoothstep(.10,.15+fw.y,cell.y)*(1.-smoothstep(.77,.89+fw.y,cell.y));
        float suite=fract(sin(dot(floor(bUv*vec2(.21,1.)),vec2(47.28,17.12)))*321.7);
        float sky=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        diffuseColor.rgb*=mix(.89,.46+pane*(.42+.25*suite),vis);
        totalEmissiveRadiance+=vec3(.032,.067,.105)*(.45+sky)*(1.-bocomNight);
        totalEmissiveRadiance+=bocomNight*step(.66,suite)*vec3(.54,.41,.24)*
            mix(.19,pane*(.17+.66*smoothstep(.61,.76,cell.y)),vis);
      `)
    }
    const mesh=new T.Mesh(geometry,material)
    mesh.name='BOCOM / '+names[kind];mesh.castShadow=true;mesh.receiveShadow=true
    root.add(mesh)
  })
  root.userData.setNight=(n,e)=>{
    night.value=n
    root.children[2].material.emissive.setRGB(.05*e,.35*e,1.4*e+.07*n)
  }
  return root
}
