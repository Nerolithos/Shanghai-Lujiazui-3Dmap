// The same read-only endpoint for npm run dev and npm run preview.
export function localFlights() {
  let next=0, pending, snapshot
  function configure(server) {
    server.middlewares.use(async (req,res,pass)=>{
      if(req.method!=='GET'||req.url.split('?')[0]!=='/api/flights')return pass()
      try {
        const {pullFlights,requestCadence}=await import('../functions/api/flights.js')
        const key=process.env.ADSB_LOL_API_KEY
        if(Date.now()>=next&&!pending){
          pending=pullFlights(key).then(r=> {
            snapshot=r
            const seconds=r.ok?requestCadence(key):r.status===429?Math.max(180,+r.headers.get('Retry-After')||180):50
            next=Date.now()+seconds*1000
          }).finally(()=>{pending=null})
        }
        await pending
        res.writeHead(snapshot.status,{'Content-Type':'application/json',
          'Cache-Control':'no-store', ...(snapshot.headers.has('Retry-After')?{'Retry-After':snapshot.headers.get('Retry-After')}:{})})
        res.end(await snapshot.clone().text())
      } catch {
        res.writeHead(502,{'Content-Type':'application/json'});res.end('{"error":"unavailable"}')
      }
    })
  }
  return {name:'local-shanghai-flights',configureServer:configure,configurePreviewServer:configure,
    generateBundle(){
      this.emitFile({type:'asset',fileName:'_routes.json',source:JSON.stringify({version:1,include:['/api/flights'],exclude:[]})})
    }}
}
