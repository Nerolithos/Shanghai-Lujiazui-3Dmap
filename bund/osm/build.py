import xml.etree.ElementTree as E, argparse,json,re,pathlib,collections
from shapely.geometry import box, LineString, Polygon
from shapely.ops import unary_union
parser=argparse.ArgumentParser(description="Build the western sheet from OpenStreetMap map snapshots (first copy of each ID wins)")
parser.add_argument("source",nargs="*",type=pathlib.Path,default=[pathlib.Path("source.osm")])
parser.add_argument("--west",type=float,default=121.4678,help="western longitude of the combined rectangle")
parser.add_argument("--source-url",action="append",default=[],help="record a snapshot URL (repeat for tiled downloads)")
args=parser.parse_args()
r=E.Element("osm")
seen=set()
coverage=[]
for source in args.source:
 root=E.parse(source).getroot()
 for b in root.findall("bounds"):
  coverage.append(box(*[float(b.get(k)) for k in ("minlon","minlat","maxlon","maxlat")]))
 for entity in root:
  if entity.tag not in ("node","way","relation"):continue
  key=(entity.tag,entity.get("id"))
  if key in seen:continue
  seen.add(key);r.append(entity)
O=(31.2375,121.4905)
nodes={n.get("id"):[round((float(n.get("lon"))-O[1])*95266.74548,2),round((O[0]-float(n.get("lat")))*110873.55522,2)] for n in r.findall("node")}
tags=lambda e:{t.get("k"):t.get("v") for t in e.findall("tag")}
ways={w.get("id"):(tags(w),[nodes[n.get("ref")] for n in w.findall("nd") if n.get("ref") in nodes]) for w in r.findall("way")}
# Match the east GLB in both north/south limits and at the original seam.
east=json.loads(pathlib.Path('../../assets/provenance.json').read_text())
dx=(O[1]-east['origin'][0])*east['meters_per_degree'][0]
assert args.west < 121.48059, "west edge must encompass the original Bund sheet"
target=box(args.west, O[0]+east['bounds'][1]/east['meters_per_degree'][1], east['origin'][0]+east['bounds'][0]/east['meters_per_degree'][0], O[0]+east['bounds'][3]/east['meters_per_degree'][1])
if not coverage or target.difference(unary_union(coverage).buffer(1e-7)).area>1e-11:
 parser.error("OSM input bounds do not cover the western sheet; pass all documented tiles, or --west 121.48058048 for the previous extent")
boundary=box(round((args.west-O[1])*east['meters_per_degree'][0],6),-east['bounds'][3],east['bounds'][0]-dx,-east['bounds'][1])
bounds=list(boundary.exterior.coords)[:-1]
def number(s):
 s=(s or '').strip(); m=re.fullmatch(r'([0-9]+(?:\.[0-9]+)?)\s*(m|ft|feet)?',s,re.I)
 return float(m[1])*(0.3048 if m[2] and m[2].lower() in ('ft','feet') else 1) if m else None
def height(t):
 h=number(t.get("height"))
 if h and h>1:return h,"osm:height"
 n=number(t.get("building:levels"))
 if n and n>0:return round(n*3.25,1),"osm:levels×3.25m"
 return (4 if t.get('building') in ('shed','garage','roof','service','kiosk') else 13),"illustrative:untagged"
def stitch(refs):
 chains=[ways[ref][1][:] for ref in refs if ref in ways and len(ways[ref][1])>=2];out=[]
 while chains:
  a=chains.pop()
  while a[0]!=a[-1]:
   for i,c in enumerate(chains):
    if a[-1]==c[0] or a[-1]==c[-1]:
     a+= (c if a[-1]==c[0] else c[::-1])[1:];chains.pop(i);break
   else:break
  if len(a)>=4 and a[0]==a[-1]:out.append(a)
 return out
def inring(p,ring):
 x,z=p
 return sum((b[1]>z)!=(a[1]>z) and x<(a[0]-b[0])*(z-b[1])/(a[1]-b[1])+b[0] for a,b in zip(ring,ring[1:]))%2==1
def green(t):
 return (t.get("leisure") in ("park","garden","golf_course") or t.get("landuse") in ("grass","forest","village_green") or t.get("natural") in ("wood","grassland")) and t.get("location")!="roof" and t.get("layer","0") in ("0","")
def build(id,t,rings):
 h,hs=height(t)
 return dict(id=id,name=t.get('name:zh') or t.get('name') or t.get('name:en'),tags=t,height=h,heightSource=hs,rings=rings)
buildings=[]; roads=[];water=[];riverLines=[];greenery=[]; relate=set()
for rel in r.findall('relation'):
 t=tags(rel); b='building' in t and t['building']!='no'; wat=t.get('natural')=='water' or t.get('waterway')=='riverbank'
 gr=green(t)
 if not (b or wat or gr):continue
 members=[m for m in rel.findall('member') if m.get('type')=='way']; outer=stitch([m.get('ref') for m in members if m.get('role') in ('outer','')]);inner=stitch([m.get('ref') for m in members if m.get('role')=='inner'])
 for i,rg in enumerate(outer):
  if not boundary.intersects(Polygon(rg)):continue
  obj=build('r'+rel.get('id')+(':'+str(i) if i else ''),t,[rg]+[k for k in inner if inring(k[0],rg)])
  (buildings if b else water if wat else greenery).append(obj);relate.update(m.get('ref') for m in members)
for id,(t,line) in ways.items():
 if len(line)<2:continue
 if not boundary.intersects(Polygon(line) if len(line)>=4 and line[0]==line[-1] else LineString(line)):continue
 if len(line)>=4 and line[0]==line[-1] and id not in relate:
  if 'building'in t and t['building']!='no':buildings.append(build('w'+id,t,[line]))
  elif t.get('natural')=='water' or t.get('waterway')=='riverbank':water.append(build('w'+id,t,[line]))
  elif green(t):greenery.append(build('w'+id,t,[line]))
 if len(line)>1 and 'highway'in t:roads.append(dict(id='w'+id,name=t.get('name:zh') or t.get('name'),kind=t['highway'],line=line,tags=t))
 if len(line)>1 and t.get('waterway') in ('river','canal'):riverLines.append(dict(id='w'+id,name=t.get('name'),kind=t['waterway'],line=line))
D=dict(origin={'lat':O[0],'lon':O[1]},boundary=bounds+[bounds[0]],buildings=buildings,roads=roads,water=water,riverLines=riverLines,greenery=greenery,snapshot_urls=args.source_url or ["https://api.openstreetmap.org/api/0.6/map?bbox=121.4789,31.2275,121.4925,31.2475"],source="https://api.openstreetmap.org/api/0.6/map?bbox=121.4789,31.2275,121.4925,31.2475",attribution="© OpenStreetMap contributors · ODbL")
pathlib.Path('../data/bund-osm.json').write_text(json.dumps(D,ensure_ascii=False,separators=(',',':')))
print(len(buildings),len(roads),len(water),len(riverLines),collections.Counter(b['heightSource'] for b in buildings))
