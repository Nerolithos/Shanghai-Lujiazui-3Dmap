import xml.etree.ElementTree as E, json, math,re,pathlib,collections
r=E.parse("source.osm").getroot()
O=(31.2375,121.4905)
nodes={n.get("id"):[round((float(n.get("lon"))-O[1])*95266.74548,2),round((O[0]-float(n.get("lat")))*110873.55522,2)] for n in r.findall("node")}
tags=lambda e:{t.get("k"):t.get("v") for t in e.findall("tag")}
ways={w.get("id"):(tags(w),[nodes[n.get("ref")] for n in w.findall("nd") if n.get("ref") in nodes]) for w in r.findall("way")}
bounds=[[-720,318],[-520,305],[-330,283],[-155,310],[95,270],[110,15],[100,-250],[60,-750],[-250,-832],[-590,-879],[-895,-812],[-945,-470],[-935,-235],[-924,10],[-870,156],[-850,282]]
def inside(p):
 x,z=p
 return sum((b[1]>z)!=(a[1]>z) and x<(a[0]-b[0])*(z-b[1])/(a[1]-b[1])+b[0] for a,b in zip(bounds,bounds[1:]+bounds[:1]))%2==1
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
def build(id,t,rings):
 h,hs=height(t)
 return dict(id=id,name=t.get('name:zh') or t.get('name') or t.get('name:en'),tags=t,height=h,heightSource=hs,rings=rings)
buildings=[]; roads=[];water=[];riverLines=[]; relate=set()
for rel in r.findall('relation'):
 t=tags(rel); b='building' in t and t['building']!='no'; wat=t.get('natural')=='water' or t.get('waterway')=='riverbank'
 if not (b or wat):continue
 members=[m for m in rel.findall('member') if m.get('type')=='way']; outer=stitch([m.get('ref') for m in members if m.get('role') in ('outer','')]);inner=stitch([m.get('ref') for m in members if m.get('role')=='inner'])
 for i,rg in enumerate(outer):
  if not any(map(inside,rg)) and not (wat and inring([300,0],rg)):continue
  obj=build('r'+rel.get('id')+(':'+str(i) if i else ''),t,[rg]+[k for k in inner if inring(k[0],rg)])
  (buildings if b else water).append(obj);relate.update(m.get('ref') for m in members)
for id,(t,line) in ways.items():
 if not line or not any(map(inside,line)):continue
 if len(line)>=4 and line[0]==line[-1] and id not in relate:
  if 'building'in t and t['building']!='no':buildings.append(build('w'+id,t,[line]))
  elif t.get('natural')=='water' or t.get('waterway')=='riverbank':water.append(build('w'+id,t,[line]))
 if len(line)>1 and 'highway'in t:roads.append(dict(id='w'+id,name=t.get('name:zh') or t.get('name'),kind=t['highway'],line=line,tags=t))
 if len(line)>1 and t.get('waterway') in ('river','canal'):riverLines.append(dict(id='w'+id,name=t.get('name'),kind=t['waterway'],line=line))
D=dict(origin={'lat':O[0],'lon':O[1]},boundary=bounds+[bounds[0]],buildings=buildings,roads=roads,water=water,riverLines=riverLines,source="https://api.openstreetmap.org/api/0.6/map?bbox=121.4796,31.2300,121.4977,31.2462",attribution="© OpenStreetMap contributors · ODbL")
pathlib.Path('../data/bund-osm.json').write_text(json.dumps(D,ensure_ascii=False,separators=(',',':')))
print(len(buildings),len(roads),len(water),len(riverLines),collections.Counter(b['heightSource'] for b in buildings))
print('Frontline candidates:')
for b in sorted(buildings,key=lambda f:-sum(p[1] for p in f['rings'][0])/len(f['rings'][0])):
 ring=b['rings'][0][:-1]; x=sum(p[0] for p in ring)/len(ring);z=sum(p[1] for p in ring)/len(ring)
 if -530<z<680 and -250<x<200 and x>(-175-.29*z):
  print(b['id'],round(x),round(z),b['height'],b['name'],b['tags'].get('addr:housenumber'),b['tags'].get('addr:street'))
