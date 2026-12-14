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
waters=[]
for w in d['water']:
 p1=make_valid(Polygon(w['rings'][0],w['rings'][1:]))
 for i,a in enumerate(leaves(p1.intersection(boundary),'Polygon')):
  if a.area<4:continue
  waters.append(dict(w,id=w['id']+':'+str(i),rings=[coords(a.exterior.coords)]+[coords(h.coords) for h in a.interiors],area=round(a.area,1)))
d['water']=waters
for key in ['roads','riverLines']:
 out=[]
 for w in d[key]:
  for i,g in enumerate(leaves(LineString(w['line']).intersection(boundary),'LineString')):
   if g.length<2:continue
   out.append(dict(w,id=w['id']+(':'+str(i) if i else ''),line=coords(g.coords)))
 d[key]=out
p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
print('clipped water',[(w['id'],w['area']) for w in d['water']], 'road lines',len(d['roads']))
