import json
from pathlib import Path
from shapely import make_valid
from shapely.geometry import Polygon, LineString
p=Path('../data/bund-osm.json');d=json.loads(p.read_text());boundary=Polygon(d['boundary'])
assert boundary.is_valid
def leaves(g,typ):
 if g.is_empty:return
 if g.geom_type==typ: yield g
 elif hasattr(g,"geoms"):
  for a in g.geoms:yield from leaves(a,typ)
def coords(c):return [[round(x,3),round(y,3)] for x,y in c]
# Split at the actual extent: no outlying roofs, partial overlap with the east
# source or gaps where the source GLB was clipped at longitude 121.489.
buildings=[]
east=json.loads(Path('../../assets/provenance.json').read_text())
east_heights={b['id']:b['height_m'] for b in east['buildings']}
for b in d['buildings']:
 shape=make_valid(Polygon(b['rings'][0],b['rings'][1:]))
 clipped=shape.intersection(boundary)
 for i,g in enumerate(sorted(leaves(clipped,'Polygon'),key=lambda g:-g.area)):
  if g.area<1:continue
  o=dict(b,rings=[coords(g.exterior.coords)]+[coords(h.coords) for h in g.interiors]) if not boundary.covers(shape) else dict(b)
  if not boundary.covers(shape):o['clipped']=True
  if b['id'] in east_heights:
   o.update(seamOf=b['id'],height=east_heights[b['id']],heightSource='continued:east')
   o['id']+=':west'
  if i:o['id']+=':part'+str(i)
  buildings.append(o)
d['buildings']=buildings
waters=[]
for w in d['water']:
 p1=make_valid(Polygon(w['rings'][0],w['rings'][1:]))
 for i,a in enumerate(leaves(p1.intersection(boundary),'Polygon')):
  if a.area<4:continue
  waters.append(dict(w,id=w['id']+':'+str(i),rings=[coords(a.exterior.coords)]+[coords(h.coords) for h in a.interiors],area=round(a.area,1)))
d['water']=waters
greenery=[]
for item in d.get('greenery',[]):
 shape=make_valid(Polygon(item['rings'][0],item['rings'][1:]))
 for i,g in enumerate(leaves(shape.intersection(boundary),'Polygon')):
  if g.area<12:continue
  greenery.append(dict(id=item['id']+(f':{i}' if i else ''),name=item['name'],rings=[coords(g.exterior.coords)]+[coords(r.coords) for r in g.interiors]))
d['greenery']=greenery
east_roads={r['id'] for r in east['roads']}
for key in ['roads','riverLines']:
 out=[]
 for w in d[key]:
  for i,g in enumerate(leaves(LineString(w['line']).intersection(boundary),'LineString')):
   if g.length<2:continue
   key_id=w['id']+(':'+str(i) if i else '')
   if key_id in east_roads:key_id+=':west'
   out.append(dict(w,id=key_id,line=coords(g.coords)))
 d[key]=out
p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
print('clipped water',[(w['id'],w['area']) for w in d['water']], 'road lines',len(d['roads']))
