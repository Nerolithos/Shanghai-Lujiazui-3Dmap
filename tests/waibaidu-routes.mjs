import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
try {
  const page=await browser.newPage({viewport:{width:950,height:620},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.routeWebSocket('**/*',()=>{})
  await page.goto(new URL('/?qa',process.env.MAP_URL||'http://127.0.0.1:5248').href)
  await page.waitForFunction(()=>window.__ljz,null,{timeout:60000})
  // Freeze wall-clock movement, advance the actual navigator at 30 fps with the W key held.
  await page.evaluate(()=>{const {nav}=window.__ljz;window.tickBridge=nav.update;nav.update=()=>{}})
  const rows=[]
  for(const reverse of [false,true])for(const side of [0,-1,1]){
    const xy=await page.evaluate(({reverse,side})=>{
      const {nav,map}=window.__ljz
      const line=id=>map.roads.find(r=>r.id===id).points
      const [a,b]=line('w27498117')
      const nodes=[line('w144960887')[0],a,b,line('w144968539').at(-1)]
      const theta=Math.atan2(b[0]-a[0],b[1]-a[1])
      const normal=[-Math.cos(theta),Math.sin(theta)]
      const xy=nodes.map((p,i)=>p.map((v,k)=>v+side*normal[k]*[6.85,8.16,8.16,6.85][i]))
      if(reverse)xy.reverse()
      const extension=i=>xy[i].map((v,k)=>v+(v-xy[i?2:1][k])*.10)
      xy.push(extension(3));xy.unshift(extension(0))
      nav.go('walk',{xy:xy[0]})
      return xy
    },{reverse,side})
    await page.keyboard.down('w')
    rows.push(await page.evaluate(({xy,reverse,side})=>{
      const {nav,renderer}=window.__ljz
      let err=0,peak=0,last=1.83,jump=0,missing=0
      for(let j=1;j<xy.length;j++){
        const [x,y]=xy[j-1],dx=xy[j][0]-x,dy=xy[j][1]-y
        nav.look(Math.atan2(dx,dy)*180/Math.PI,0)
        const d=Math.hypot(dx,dy),n=Math.ceil(d*30/4.5)
        for(let step=1;step<=n;step++){
          window.tickBridge(d/(n*4.5))
          const {walk,position,skywalk}=nav.state()
          err=Math.max(err,Math.hypot(walk[0]-x-dx*step/n,walk[1]-y-dy*step/n))
          if(j>=2&&j<=4&&step<n&&!skywalk)missing++
          jump=Math.max(jump,Math.abs(position[1]-last));last=position[1];peak=Math.max(peak,last)
        }
      }
      const drop=xy[2].map((v,k)=>(v+xy[3][k])/2)
      nav.toGround(...drop)
      return {reverse,side,peak,last,jump,missing,err,spawn:nav.state().position[1],gl:renderer.getContext().getError()}
    },{xy,reverse,side}))
    await page.keyboard.up('w')
  }
  const count=await page.evaluate(()=>window.__ljz.map.roads.filter(r=>r.profile_m&&r.points.length===r.profile_m.length).length)
  assert.equal(count,25)
  assert.deepEqual(errors,[])
  console.table(rows)
  for(const r of rows){
    assert.ok(r.err<1e-5&&r.missing===0&&r.jump<.08&&r.last===1.83)
    assert.ok(Math.abs(r.peak-(r.side?4.6:4.45))<1e-5&&r.spawn===r.peak)
    assert.equal(r.gl,0)
  }
}finally{await browser.close()}
