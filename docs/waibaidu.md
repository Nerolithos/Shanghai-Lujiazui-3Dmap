# 外白渡桥 / Garden Bridge

The deck follows [OpenStreetMap way 27498117](https://www.openstreetmap.org/way/27498117) and the two adjacent approach centerlines in the local map extract, © OpenStreetMap contributors (ODbL). No imported photo textures or external meshes.

- [Shanghai Municipal Archives](https://www.shda.gov.cn/archives/gdxw/202601/t20260120_76430.html): two independent spans of varying-depth riveted steel, timber walks on the outside.
- [Hongkou District, 2019](https://www.shhk.gov.cn/xwzx/002006/20190916/d01352cc-cf6f-4e80-a001-50367ee64319.html): 106.7 m overall, 11.2 m roadway, 3.6 m sidewalks. Some earlier summaries use different endpoints/width conventions. This model uses the 2019 clear widths, with separate steelwork and curbs. The outer ends of the modeled pavement meet the OSM way ends; they are not a surveyed 106.7 m apart.
- [Secondary structural dimensions](https://zh.wikipedia.org/wiki/外白渡桥): each 52.18 m span has 11 panels, the two longitudinal truss axes are 12.192 m apart and the middle height is 9.144 m. The gap at the shared bearing, intermediate heights, profiles, connection plates, pier outline, lamp layout and colors are visual estimates. The images used to compare silhouette and details were [lateral view](https://bbs.zol.com.cn/dcbbs/d33995_25198.html), [portal](https://bbs.zol.com.cn/dcbbs/d33992_12945.html) and [historic view](https://www.virtualshanghai.net/Photos/Images?ID=25001).
- [Suzhou Creek lighting plan](https://lhsr.sh.gov.cn/cmsres/63/636d378a0a1c4fef8055404d6de146b5/175809662d8b869d9659d520bb429e7b.pdf#page=106): highlight the arched transverse portals, triangular truss work and diagonal members. The localized warm wash is an illustration, not a real lighting schedule.

The 2.80 m roadway and 2.95 m timber walks are **scene** elevations, not elevations relative to a national datum. The river is at −4.25 m here. Ramps reach the associated street nodes without a step; the camera surface is handled separately by src/waibaidu-walk.js. Rivets indicate key joints and are not a fastener inventory.

Run `node --test tests/waibaidu*.test.mjs`, then `MAP_URL=http://127.0.0.1:5183 node tests/waibaidu-browser.mjs` against the local Vite server. The second command checks four views, day and night, and writes PNGs under .test-output/waibaidu. Screenshots with the interface hidden should carry the map attribution when shared.

### Deck regression / 浦西桥端检查

The original central road was visual only: approaching it on foot left the
camera on the flat bank beneath the inclined mesh. The road and both timber
walks now have separate height profiles. Steel trusses and railings block
ground fallback. Explicit map placement can start on the deck, unlike an
ordinary step from outside the bridge.

Run `MAP_URL=http://127.0.0.1:5173 node tests/waibaidu-routes.mjs` against
Vite. Chrome holds W with deterministic navigation updates from beyond each
approach, exercises all three paths both ways, and checks midpoint placement.
The road camera reaches 4.45 m and the timber walks 4.60 m; the standard
street camera is 1.83 m (5.7 cm above the road-approach convention).

The remaining 25 west-bank OSM bridge ways use visual station profiles shared
with traffic. Heights and run lengths are interpretive, not survey data. The
50 ends comprise 36 dry grade connections, 11 elevated joins, one entrance
to 湖心亭 and two clipped elevated highway ends at the western map edge.
`node --test tests/west-bridge-grades.test.mjs` checks this classification
and matches the rendered geometry to the profile. This is **not** a claim
of first-person accessibility for the other 25 ways or motorway ramps.
