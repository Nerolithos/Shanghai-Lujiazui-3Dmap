import {CatmullRomCurve3,Vector3} from 'three'

// Public Domain, OurAirports runways.csv (2026-12-14), endpoint coordinates
// [lon,lat] and published true bearing. Approach connectors are illustrative,
// NOT published procedures, reception-derived tracks or measured altitudes.
export const thresholds=[
  ['SHA 18L',121.33499908447266,31.213199615478516,176],
  ['SHA 18R',121.332,31.21,176],
  ['PVG 17L',121.78600311279297,31.161300659179688,162],
  ['PVG 16R',121.81199645996094,31.159000396728516,162],
]
export function airportPaths(map){
  const [lon,lat]=map.origin,[mx,my]=map.meters_per_degree
  const v=(x,y,z)=>new Vector3(x,y,z)
  const paths=thresholds.map(([name,longitude,latitude,deg],i)=>{
    const course=deg*Math.PI/180
    const base=v((longitude-lon)*mx,4,(lat-latitude)*my)
    const axis=v(Math.sin(course),0,-Math.cos(course))
    const aligned=(distance,h)=>base.clone().addScaledVector(axis,distance).setY(h)
    // One arrival and one departure per field, maintaining consistent flow.
    const fixes=[
      [v(30600,5150,-1700),v(8600,4020,-4700),v(-7400,2390,-12400),v(-13900,1470,-15400),
        aligned(-14000,845),aligned(-9500,530),aligned(-3600,205),base],
      [base,aligned(3500,215),aligned(8800,630),v(-14600,1200,19500),v(-7300,1970,17600),
        v(2300,3340,8000),v(15600,4040,-5200),v(34500,5630,-10900)],
      [v(-34100,5750,-6600),v(-12400,4260,-4700),v(2100,3450,-3250),v(11700,2190,-8800),
        v(17900,1320,-11900),aligned(-15200,890),aligned(-10600,588),aligned(-4200,240),base],
      [base,aligned(3500,195),aligned(8700,540),v(28000,1350,22900),v(14900,2120,17400),
        v(5800,3190,10200),v(-8200,4080,4100),v(-33000,5760,4000)]
    ][i]
    const curve=new CatmullRomCurve3(fixes)
    curve.arcLengthDivisions=1024 // ~70 m intervals prevent speed jitter near turns
    const length=curve.getLength(),speed=[141,132,155,143][i]
    return {curve,length,speed,name,large:i>1,offset:[.37,.50,.412,.70][i]}
  })
  return elapsed=>paths.map(({curve,length,speed,name,large,offset})=>{
    const phase=offset+elapsed*speed/length
    const t=phase-Math.floor(phase)
    const point=curve.getPointAt(t),tangent=curve.getTangentAt(t)
    const course=Math.atan2(tangent.x,-tangent.z)
    // Approximate turn attitude using tangents a second either side.
    // The eased cap prevents tight spline ends from producing violent rolls.
    const delta=speed/length
    const before=curve.getTangentAt(Math.max(0,t-delta))
    const after=curve.getTangentAt(Math.min(1,t+delta))
    const yawRate=Math.atan2(before.x*after.z-before.z*after.x,before.x*after.x+before.z*after.z)/2
    const bank=-.38*Math.tanh(speed*yawRate/(9.81*.38))
    const visible=Math.min(1,t*28,(1-t)*28)
    return {...point,speed,climb:tangent.y*speed,course,track:(course*180/Math.PI+360)%360,
      large,airport:name,visible,bank}
  })
}
