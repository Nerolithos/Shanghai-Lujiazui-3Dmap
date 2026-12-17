// A common scale for both map axes. The tiny vertical inset accounts for
// rounding the backing canvas height to whole pixels.
export function minimapProjection([left,south,right,north],width=408){
  const scale=width/(right-left), extent=(north-south)*scale
  const height=Math.ceil(extent), top=(height-extent)/2
  const X=x=>(x-left)*scale, Y=y=>top+(north-y)*scale
  const at=(px,py)=>[left+px/scale,Math.min(north,Math.max(south,north-(py-top)/scale))]
  return {width,height,X,Y,at}
}
