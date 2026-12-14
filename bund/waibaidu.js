// Local frame: X follows OSM w27498117 north, Z points to its right.
// Source dimensions, secondary estimates and bridge grade: docs/waibaidu.md.
import * as T from 'three'

export const waibaiduWays = new Set(['w27498117','w431722284','w431722285','w144960887','w144968539'])
const span=52.18, pitch=span/11, truss=6.096, curb=5.6, inner=6.36, outer=9.96
const crown=[0,6.12,7.32,8.23,8.84,9.144,9.144,8.84,8.23,7.32,6.12,0]
const steel=0x858e8d, flange=0xa5aeab, dark=0x586461, rail=0x485754, concrete=0x99988f
const sides=[-1,1]

// Batched, flat-shaded members. The first profile axis stays in the
// truss plane; independent flange widths give legible riveted I sections.
function batch(){
  const pos=[],colors=[],indices=[],color=new T.Color()
  function quad(a,b,c,d,tone){
    const i=pos.length/3
    pos.push(...a,...b,...c,...d)
    color.setHex(tone)
    for(let k=0;k<4;k++)colors.push(color.r,color.g,color.b)
    indices.push(i,i+1,i+2)
    if(c!==d)indices.push(i,i+2,i+3)
  }
  const u=new T.Vector3(),v=new T.Vector3(),t=new T.Vector3()
  function member(a,b,w,depth,tone,offset=0){
    t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    if(Math.abs(t.z)>.999)u.set(0,1,0)
    else u.set(-t.y,t.x,0).normalize()
    v.crossVectors(t,u).normalize()
    function p(pt,s,r){
      const h=offset+s*w*.5, d=r*depth*.5
      return [pt[0]+u.x*h+v.x*d,pt[1]+u.y*h+v.y*d,pt[2]+u.z*h+v.z*d]
    }
    const a0=p(a,-1,-1),a1=p(a,1,-1),a2=p(a,1,1),a3=p(a,-1,1)
    const b0=p(b,-1,-1),b1=p(b,1,-1),b2=p(b,1,1),b3=p(b,-1,1)
    quad(a3,a2,a1,a0,tone);quad(b0,b1,b2,b3,tone)
    quad(a0,a1,b1,b0,tone);quad(a1,a2,b2,b1,tone)
    quad(a2,a3,b3,b2,tone);quad(a3,a0,b0,b3,tone)
  }
  function box(x,y,z,w,h,d,tone){
    member([x-w/2,y,z],[x+w/2,y,z],h,d,tone)
  }
  function finish(parent,name,night,glow=0,cast=false){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.69,side:T.DoubleSide})
    const mesh=new T.Mesh(geometry,mat)
    mesh.name=name;mesh.castShadow=cast;mesh.receiveShadow=true
    if(night&&glow){
      mat.emissive.setHex(glow>1?0xffdc99:0xff9d46)
      mesh.onBeforeRender=()=>{mat.emissiveIntensity=night.value*glow}
    }
    if(night&&(cast||glow===.16))finishes(mat,night,glow?'BRIDGE_STEEL':'BRIDGE_DECK')
    parent.add(mesh)
  }
  return {member,box,quad,finish}
}

// Local coordinates survive changes to the city origin. Apply footprint
// filtering so the grain and stud heads disappear before becoming speckle.
function finishes(mat,night,mode){
  mat.customProgramCacheKey=()=> 'waibaidu:2:'+mode
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uGardenNight=night
    shader.vertexShader='varying vec3 vGarden;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvGarden=position;')
    shader.fragmentShader='#define '+mode+'\nvarying vec3 vGarden;uniform float uGardenNight;\n'+
      shader.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
      #include <color_fragment>
      vec3 pGarden=vGarden;
      float plankPixel=length(fwidth(pGarden));
      float across=abs(pGarden.z);
      float along=abs(pGarden.x)-26.36;
      float lumDist=min(abs(abs(along)-21.346),abs(abs(along)-7.115));
      float lamps=exp(-.072*lumDist*lumDist-.105*(across-9.82)*(across-9.82));
      #ifdef BRIDGE_DECK
        if(across>6.35 && abs(pGarden.y-.15)<.002) {
          float grain=31.*pGarden.x+sin(2.7*pGarden.z+13.*pGarden.x);
          float value=sin(grain*4.+.63*sin(grain*2.+pGarden.z));
          float t=fract(pGarden.x*4.8815+.5);
          float studs=length(vec2(min(abs(t-.23),abs(t-.77))*.205,
                           min(abs(across-6.51),abs(across-9.69))));
          float knot=1.-smoothstep(.012,.018,studs);
          diffuseColor.rgb*=.91+(.127*value-.56*knot)*(1.-smoothstep(.01,.055,plankPixel));
        }
      #endif
    `).replace('#include <opaque_fragment>', /* glsl */ `
      #ifdef BRIDGE_DECK
        float strip=exp(-8.*abs(pGarden.y+.14))*smoothstep(9.5,9.9,across);
        outgoingLight+=uGardenNight*vec3(1.,.52,.20)*(.34*lamps*diffuseColor.r+.14*strip);
      #else
        float foot=exp(-.38*abs(pGarden.y-.3));
        float pool=pow(.5+.5*cos((along-2.373)*1.3245),3.);
        totalEmissiveRadiance*=.27+.55*diffuseColor.r+foot*(.46+2.25*pool)+.83*lamps;
        outgoingLight+=totalEmissiveRadiance-emissive;
      #endif
      #include <opaque_fragment>
    `)
  }
}

export function createWaibaidu(roads,night){
  const way=id=>roads.find(r=>r.id===id)?.line
  const line=way('w27498117')
  if(!line||line.length<2)return null
  const [ax,az]=line[0],[bx,bz]=line.at(-1)
  const len=Math.hypot(bx-ax,bz-az),half=len/2,dx=(bx-ax)/len,dz=(bz-az)/len
  const root=new T.Group()
  root.name='外白渡桥｜Waibaidu Bridge'
  root.position.set((ax+bx)/2,2.8,(az+bz)/2)
  root.rotation.y=Math.atan2(-dz,dx)
  root.userData={osmId:'w27498117',spans:2,span,pitch,panels:11,trussSpacing:truss*2,crown:crown[5]}
  const deck=batch(),frame=batch(),lace=batch(),lamps=batch(),joints=batch()
  const lower=-.32
  function girder(a,b,w,d){
    frame.member(a,b,w,d*.48,steel)
    for(const sign of sides)frame.member(a,b,.038,d,flange,sign*w/2)
  }

  // Lower road bed, distinct expansion joints, paired outside timber walks.
  deck.box(0,-.28,0,len,.56,12.65,0x646968)
  for(const sign of sides){
    deck.box(0,-.82,sign*truss,len,.61,.50,dark)
    deck.box(0,.045,sign*5.73,len,.18,.25,concrete)
    deck.box(0,.003,sign*5.29,len,.012,.13,0xeae7d3)
    if(sign<0)deck.box(0,.009,-1.86,len,.012,.145,0xd9ad46)
    else for(let x=-half+3;x<half;x+=6)deck.box(x,.009,1.86,3,.012,.145,0xf2efe0)
    deck.box(0,-.04,sign*8.10,len,.33,3.81,0x67584d)
    deck.box(0,-.118,sign*9.93,len,.29,.125,steel)
    deck.box(0,.16,sign*9.88,len,.09,.13,rail)
    const planks=Math.ceil(len/.205)
    for(let i=0;i<planks;i++){
      const x=-half+i*len/planks, z0=sign*inner,z1=sign*outer
      const wood=[0x9c8065,0x93775b,0x90745b,0xa68b71,0x987d5f][(i*17+(i%7)**2)%5]
      const a=x+.01,b=x+len/planks
      deck.quad([a,.15,z0],[a,.15,z1],[b,.15,z1],[b,.15,z0],wood)
    }
    for(const y of [.33,1.06,1.245])deck.box(0,y,sign*9.86,len,.063,.092,rail)
    const n=66, d=len/n
    for(let i=0;i<=n;i++){
      const x=-half+i*d,z=sign*9.86
      deck.box(x,.694,z,.079,1.135,.11,rail)
      if(i===n)continue
      for(let j=0;j<7;j++)lace.box(x+(j+.5)*d/7,.69,z,.025,.73,.032,dark)
    }
    // Tapering approach slabs share the exact truss-end coordinate system.
    const next=sign<0?way('w144960887')?.[0]:way('w144968539')?.at(-1)
    if(next){
      const x=(next[0]-ax)*dx+(next[1]-az)*dz-half
      const z=-(next[0]-ax)*dz+(next[1]-az)*dx
      const x0=sign*half
      function slope(s,t,y1,y2,farS,farT,color){
        const a=[x0,y1,s],b=[x0,y1,t],c=[x,y2,z+farT],d=[x,y2,z+farS]
        deck.quad(a,b,c,d,color)
        for(const [u,v] of (y1?[[a,d],[b,c]]:[]))deck.quad(u,v,[v[0],-2.82,v[2]],[u[0],-2.82,u[2]],concrete)
      }
      slope(-curb,curb,0,-2.677,-curb,curb,0x686d6c)
      for(const j of sides){
        slope(j*curb,j*outer,.15,-2.62,j*curb,j*8.1,0xb3ac9e)
        deck.member([x0,1.22,j*9.86],[x,-1.58,z+j*8.0],.08,.08,rail)
        for(let i=1;i<=15;i++){
          const k=i/15
          deck.box(x0+(x-x0)*k,.68-2.77*k,j*9.86+(z-j*1.86)*k,.065,1.09,.065,dark)
        }
      }
    }
    deck.box(sign*(half-.74),-3.55,0,1.5,6.45,18.85,concrete)
    deck.box(sign*(half-.74),-.58,0,1.54,.37,19.15,0xbdb9a8)
  }
  // Cutwater and cap, projected below the project's illustrative river level.
  for(const [y,w,h,d,col] of [[-4.29,1.64,5.9,15.6,0x898981],[-6.81,2.24,1.36,16.0,0x655f54],[-1.29,2.06,.29,16.1,0xb8b5aa]]){
    deck.box(0,y,0,w,h,d,col)
    for(const k of sides)for(let i=0;i<8;i++){
      const at=(j,f)=>[Math.cos(j*Math.PI/8)*w/2,y+f*h/2,k*(d/2+Math.sin(j*Math.PI/8)*w/2)]
      deck.quad(at(i,-1),at(i+1,-1),at(i+1,1),at(i,1),col)
      const mid=[0,y+h/2,k*d/2]; deck.quad(at(i,1),at(i+1,1),mid,mid,col)
    }
  }
  function rivets(x,y,z){
    // Raised diamond caps, two/row, visible at walking distance.
    for(const k of sides)for(const p of [-.19,0,.19]){
      const u=x+p,v=y+k*.145,d=.035
      joints.quad([u-d,v,z],[u,v+d,z],[u+d,v,z],[u,v-d,z],0x444d4b)
    }
  }
  function lantern(x,z){
    const post=0x3f514e
    frame.box(x,.51,z,.23,.72,.23,post)
    frame.box(x,2.11,z,.094,2.65,.094,post)
    for(const [y,r] of [[.9,.18],[3.18,.15],[3.33,.33],[3.91,.5],[3.97,.32],[4.04,.15]])
      frame.box(x,y,z,r,.078,r,post)
    lamps.box(x,3.62,z,.32,.49,.32,0xfff2cd)
    for(const s of sides)for(const t of sides)frame.box(x+s*.16,3.62,z+t*.16,.03,.53,.03,post)
  }
  for(const start of [-span-.27,.27]){
    const X=i=>start+i*pitch, top=i=>crown[i]+lower
    for(let i=0;i<=11;i++){
      const x=X(i),h=top(i)
      deck.box(x,-.736,0,.22,.36,13.57,steel)
      for(const s of sides){
        const z=s*truss
        frame.member([x,-.87,z],[x,-.25,s*9.73],.155,.14,steel)
        if(!i||i===11)deck.box(x,-1.04,z,.48,.22,.73,0x4c4a46)
        if([1,4,7,10].includes(i))lantern(x,s*9.82)
        if(i<11){
          girder([x,h,z],[X(i+1),top(i+1),z],.395,.47)
          if(i>0&&i<10){
            const a=i<=5?i:i+1,b=i<=5?i+1:i
            girder([X(a),top(a),z],[X(b),lower,z],.174,.236)
            if(i>=4&&i<=6)frame.member([X(b),top(b),z],[X(a),lower,z],.103,.11,dark)
          }
        }
        if(!crown[i])continue
        // Paired vertical channels with alternately inclined lacing.
        for(const k of sides)frame.box(x+k*.16,(lower+h)/2,z,.083,crown[i],.326,steel)
        const steps=Math.ceil(crown[i]/.39)
        for(let j=0;j<steps;j++){
          const q=j%2?1:-1
          lace.member([x+.16*q,lower+crown[i]*j/steps,z+s*.123],
            [x-.16*q,lower+crown[i]*(j+1)/steps,z+s*.123],.053,.041,flange)
        }
        for(const y of [h-.07,.46]){
          frame.box(x,y,z,.59,.51,.504,steel)
          rivets(x,y,z+s*.258)
          rivets(x,y,z-s*.258)
        }
      }
      if(!crown[i])continue
      // A shallow, polygonal arch in each transverse portal, with open
      // zig-zag webbing and crossed lateral bracing between the portals.
      frame.box(x,h,0,.23,.18,2*truss,flange)
      const bend=j=>[x,h-.46-1.31*Math.pow((j-8)/8,4),truss*(j-8)/8]
      for(let j=0;j<16;j++){
        const a=bend(j),b=bend(j+1)
        frame.member(a,b,.155,.127,steel)
        const apex=[x,h,(a[2]+b[2])/2]
        lace.member(a,apex,.061,.058,flange);lace.member(b,apex,.061,.058,flange)
      }
      if(i<10)for(const side of sides)
        frame.member([x,h-.032,truss*side],[X(i+1),top(i+1)-.032,-truss*side],.099,.092,steel)
    }
  }
  deck.finish(root,'石墩、钢承梁、木栈道与引坡',night,0,true)
  frame.finish(root,'双跨钢桁架与拱形横撑',night,.32,true)
  lace.finish(root,'竖杆缀条、栏杆与横撑腹杆',night,.16)
  joints.finish(root,'节点板铆钉',night)
  lamps.finish(root,'人行道灯',night,2.2)
  return root
}
