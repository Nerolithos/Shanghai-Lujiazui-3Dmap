# Shanghai World Financial Center · 上海环球金融中心

The individual model in `src/pudong-swfc.js` uses the existing OSM tower
`w10691100` and wraps its north, east and south edges with the adjacent
`w165591946` footprint. The tower uses the existing 49.96° local axis, the
~60 m square at ground level and 492 m architectural elevation. The former
100F deck retains its 474 m sightline. The deck hides the tower only.

- [KPF, design and photographs](https://www.kpf.com/project/shanghai-world-financial-center):
  square prism intersected by opposing curved cuts. The two supplied
  reference views inform the shallow bow of the cuts, trapezoidal opening,
  brushed perimeter, dark mechanical bands and skywalk soffit.
- [Mori, development data](https://www.mori.co.jp/en/projects/swfc/) and
  [official retail program](https://www.swfc-shanghai.com/building_retail.php?l=en):
  shopping and dining on B2–3F, not apartments. Only the exterior is modeled.
- [Reuters entrance photo](https://cloudfront-us-east-2.images.arcpublishing.com/reuters/CRGZN66FR5PPZGVCSWLQ4TRP5I.jpg):
  SWFC letters on an overhanging metal visor, Chinese header over a bronze door
  surround, light stone piers, slightly inclined glass and an elevated approach.
  The image is reference only; no photograph is distributed as a texture.

The 20.5 m podium proxy is retained as an envelope, not a measured elevation.
The thin northwest and south spurs are interpreted as raised links instead of
five-storey walls. The collision map still uses its original GIS polygons.
Opening dimensions, curtain-wall pitch, canopy widths, shop displays, roof
plant, lighting and the less visible rear elevations are visual estimates.
The cool edge-light schedule follows the map's night theme, not live lighting.
