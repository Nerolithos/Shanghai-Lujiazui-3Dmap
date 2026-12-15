// Local frame: x runs along the Bund; b is distance inland from the entrance.
// All roof heights are relative to the facade datum, not the tallest finial.
const lead=0x555d5c, limestone=0xc8bca9, light=0xddd1bb, pane=0x79949b

function press({make,height:h,ring}){
  const {box,rail,slab,local,finish}=make()
  // Party lines sweep to the south as the former printing works run inland.
  const outline=ring.map(local)
  if(outline.length===4){
    slab(outline,h+.037,0xafa89a,'gravel')
    for(let i=0;i<4;i++){
      const a=outline[i],b=outline[(i+1)%4]
      for(const [z,r,c,m] of [[.21,.38,limestone,'stone'],[.44,.13,lead,'metal']])
        rail([...a,h+z],[...b,h+z],r,c,m)
    }
  }
  // The corner lanterns are already in facades.js. Continue their bases
  // through the roof loggia, leaving a central recessed terrace.
  for(const s of [-1,1]){
    const x=6.52*s
    box(x,3,h,2.74,4.92,.54,limestone)
    box(x,3,h+.54,2.91,5.08,.12,light)
    box(x,4.04,h+.66,2.59,2.41,.07,lead,'metal')
    rail([x,1.51,h+4.12],[x,1.51,h+6.31],.057,lead)
  }
  // Narrow clerestories and stepped returns, staggered with the party wall.
  for(const [x,b,w,d,r] of [[-.86,8.3,13.1,5.2,1.76],[-1.81,16.3,11.32,9.87,1.28],[-3.84,42.5,11.03,10,1.05]]){
    box(x,b,h,w,d,r,limestone)
    for(const s of [-1,1]){
      box(x+s*w/2,b,h+.23,.09,d-.46,r-.54,lead,'metal')
      for(let j=0;j<Math.floor(d/1.44);j++)
        box(x+s*(w/2+.052),b-d/2+.87+j*1.44,h+.28,.083,1.12,r-.67,pane,'glass')
    }
    box(x,b,h+r,w+.34,d+.34,.19,light)
    box(x,b,h+r+.19,w-.36,d-.36,.08,lead,'zinc')
  }
  // Paired daylight monitors; their spacing and pane counts are inferred.
  for(const x of [-6.34,.45]){
    box(x,29.2,h,4.23,13.08,.39,limestone)
    box(x,29.2,h+.39,4.35,13.24,.12,lead,'metal')
    for(const s of [-1,1]){
      for(let j=0;j<=20;j++){
        const b=22.68+j*.65
        rail([x+2*s,b,h+.54],[x,b,h+1.39],.099,lead)
        if(j<20)rail([x+1.85*s,b+.325,h+.24],[x,b+.325,h+1.03],.642,pane,'glass')
      }
    }
    box(x,29.18,h+1.4,.22,13.24,.1,lead,'metal')
  }
  return finish()
}

function bank({make,height:h,edge}){
  const {rail,box,finish}=make()
  // Match the original truncated hip exactly (not a pointed pagoda).
  const W=edge.l*.704*1.19/2,D=19.9*1.19/2
  const cx=10.4, green=0x45645c, jade=0x739184
  const pt=(sx,sb,t)=>[sx*W*(1-.255*t),cx+sb*D*(1-.932*t),h+5.53+2.34*t]
  for(const s of [-1,1]){
    for(let j=0;j<29;j++){
      const t=j/29
      rail(pt(-1,s,t),pt(1,s,t),.077,green)
      rail(pt(s,-1,t),pt(s,1,t),.077,green)
    }
    for(let j=-30;j<=30;j++){
      const u=j/31
      rail(pt(s,u,0),pt(s,u,1),.056,j%3?green:jade)
      if(s===1)rail(pt(u,s,0),pt(u,s,1),.062,j%3?green:jade)
    }
    for(const q of [-1,1]){
      // Raised arris caps with a slight kick at each of the four corners.
      const corner=t=>{const p=pt(s,q,t);p[2]+=.146+.37*Math.max(0,1-6*t)**2;return p}
      for(let i=0;i<24;i++)rail(corner(i/24),corner((i+1)/24),.249,jade)
      for(let j=0;j<5;j++){
        const [x,b,y]=corner(.037+j*.037)
        box(x,b,y+.08,.17,.24,.17+.026*j,green,'metal')
      }
    }
    // Side screens, stepped cap and under-eave bracket stacks.
    for(let j=-8;j<=8;j++){
      const b=cx+j*1.17
      box(s*9.93,b,h+4.26,.66,.26,.37,limestone)
      box(s*10.33,b,h+4.79,1.34,.29,.49,light)
      if(j%2===0)box(s*9.88,b,h+1.13,.12,1.1,1.95,lead,'metal')
    }
    box(s*11.9,cx,h+.01,3.87,19.6,.11,0xb7b09f,'gravel')
    box(s*13.79,cx,h+.1,.27,19.63,.54,limestone)
    box(s*13.79,cx,h+.64,.39,19.73,.09,light)
    for(const b of [.74,19.99])box(s*11.86,b,h+.11,4.01,.31,.52,limestone)
    for(let i=0;i<7;i++){
      const x=s*(8.15+.187*i)
      box(x,cx,h+8.035+i*i*.007,.203,1.48,.163,green,'metal')
    }
  }
  for(let j=-32;j<=32;j++)box(j*.248,cx,h+8.08,.235,1.54,.064,j%4?green:jade,'metal')
  return finish()
}

function garden({make,height:h}){
  const {box,rail,hip,finish}=make()
  // Keep the rendered front arcade and old pitched surfaces underneath;
  // the overlapping hips terminate inside one another as lead-lined valleys.
  const slate=0x67696c
  const cover=(x,b,w,d,r,f)=>{
    const y=h+.074
    hip(x,b,y,w,d,r,slate,f,'slate')
    const along=w>=d
    const end=s=>[x+(along?s*w*f/2:0),b+(along?0:s*d*f/2),y+r+.048]
    rail(end(-1),end(1),.187,lead)
    for(const i of [-1,1])for(const j of [-1,1]){
      const corner=[x+i*w/2,b+j*d/2,y]
      rail(corner,end(along?i:j),.126,lead)
      if(i===1)rail(corner,[x-i*w/2,b+j*d/2,y],.164,lead)
      if(j===1)rail(corner,[x+i*w/2,b-j*d/2,y],.164,lead)
    }
  }
  cover(-.43,14.23,42.69,20.14,3.32,.59)
  cover(0,5.2,21.17,11.23,2.44,.58)
  for(const s of [-1,1])cover(13.3*s,25.65,13.23,33.15,2.72,.66)
  // Large, bright rooflight within a low, walled service terrace.
  box(-.25,29.2,h,15.25,10.52,1.49,limestone)
  box(-.25,29.2,h+1.49,15.38,10.66,.24,light)
  box(-.25,29.2,h+1.73,14.63,9.98,.18,lead,'metal')
  for(let i=0;i<13;i++){
    const x=-6.25+i
    for(const s of [-1,1]){
      rail([x,29.2+s*4,h+1.56],[x,29.2,h+2.58],.982,0xbacfd1,'glass')
      rail([x-.49,29.2+s*4,h+2.08],[x-.49,29.2,h+3.1],.074,light)
    }
  }
  box(-.25,29.2,h+3.076,13.16,.21,.088,light)
  box(-.98,42.64,h,41.01,12.6,.19,0xb0aaa1,'gravel')
  for(const x of [-21.28,19.32])box(x,42.7,h+.19,.39,12.57,.83,limestone)
  box(-.98,48.79,h+.19,40.93,.38,.81,limestone)
  cover(-.7,42.6,17.62,8.01,1.26,.67)
  for(const x of [-14,-6,6,14]){
    box(x,13.55,h+3.31,1.23,.97,.88,limestone)
    box(x,13.55,h+4.12,1.36,1.1,.104,lead,'metal')
    for(const s of [-1,1])box(x+s*.294,13.55,h+4.45,.417,.62,.033,lead,'metal')
    box(x,36.85,h,1.17,.99,4.05,limestone)
    box(x,36.85,h+4.05,1.44,1.26,.24,light)
    box(x,36.85,h+4.29,.89,.58,.042,lead,'metal')
  }
  return finish()
}

export const northRoofs={'17':press,'23':bank,'33':garden}
