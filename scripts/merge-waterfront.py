"""Rebuild the two-bank seam from the versioned east/west maps (Shapely 2)."""
import json
from pathlib import Path
from shapely import make_valid, set_precision
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union

root = Path(__file__).resolve().parents[1]
east = json.loads((root/'assets/provenance.json').read_text())
west = json.loads((root/'bund/data/bund-osm.json').read_text())
dx = (west['origin']['lon'] - east['origin'][0]) * east['meters_per_degree'][0]
dy = (west['origin']['lat'] - east['origin'][1]) * east['meters_per_degree'][1]
def xy(p): return [p[0]+dx, dy-p[1]]
def from_west(rings): return make_valid(Polygon(*[list(map(xy, rings[0])), [list(map(xy, r)) for r in rings[1:]]]))
def polygon(r): return make_valid(Polygon(r['outline'],r.get('holes', [])))
def polys(g):
    if g.is_empty: return
    if g.geom_type == 'Polygon':
        if g.area > .05: yield g
    elif hasattr(g,'geoms'):
        for v in g.geoms: yield from polys(v)
def ring(seq): return [[round(x,4),round(y,4)] for x,y in seq]
def packs(g): return [{'outline':ring(p.exterior.coords),'holes':[ring(r.coords) for r in p.interiors]} for p in polys(g)]
east_area = box(*east['bounds'])
west_area = from_west([west['boundary']])
region = east_area.union(west_area).simplify(1e-5)
assert abs(region.envelope.area - region.area)<.01, "two-bank extent is not rectangular"
region=region.envelope
east_river = unary_union([polygon(w) for w in east['water'] if w['class']=='river'])
wet = []
for w in west['water']:
    p = from_west(w['rings'])
    if w['id'].startswith('w71118583:'):
        # Clip to where the western export adds territory; pin the clipping
        # edge to the existing east export rather than putting two planes atop
        # one another. A few cm of noding tolerance handles rounded OSM data.
        p = p.difference(east_area)
    wet.append((w,p))
west_water = unary_union([p for _,p in wet]).difference(east_area)
river_west = unary_union([p for w,p in wet if w['id'].startswith(('w71118583:','w8002009:'))])
river_joined = unary_union([set_precision(p,.001) for p in [east_river,river_west]])
# Geometry extension, not a second independent basin. Don’t extend flat
# information-less terrain beyond the two project boundaries.
west_dry = west_area.difference(east_area).difference(west_water)
east_ids = {b['id'] for b in east['buildings']}
records = {}
for w in west['buildings']:
    p = from_west(w['rings'])
    if w['id'] in east_ids: continue
    outlines = sorted(packs(p),key=lambda a:Polygon(a['outline']).area,reverse=True)
    if not outlines: continue
    center = p.centroid
    records[w['id']] = {**outlines[0],'other_outlines':outlines[1:],'xy':[round(center.x,4),round(center.y,4)],
                        'footprint_m2':round(p.area,1)}
bridges = []
roads=[]
for r in west['roads']:
    t = r.get('tags',{})
    if t.get('tunnel')=='yes' or t.get('location')=='underground': continue
    pts=list(map(xy,r['line']))
    line=LineString(pts)
    if t.get('bridge')=='yes' and line.intersects(west_water):
        bridges.append({'line':ring(line.coords),'id':r['id']})
    roads.append(r['id'])
out={'dx':dx,'dy':dy,'bounds':region.bounds,'domain':packs(region),'westGround':packs(west_dry),'westWater':packs(west_water),
     'rivers':packs(river_joined),'bridges':bridges,'buildings':records,'roadIds':roads,
     'stats':{'area_km2':round(region.area/1e6,2),'seam_m':round(east_river.boundary.intersection(west_water.boundary.buffer(.025)).length,2),
              'wet_overlap_m2':round(west_water.intersection(east_area).area,4)}}
(root/'bund/data/two-banks.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(out['stats'], len(records), len(roads), len(bridges))
