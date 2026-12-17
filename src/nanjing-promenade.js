// Navigation and all exterior hit volumes retain the canonical OSM IDs.
// Background massing must omit promenadeIds before installing these meshes.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { neonSchedule } from './river-night.js'
import { finishMaterial, geometry, inscriptionAtlas, kit } from './city25/fabric.js'
import { shops } from './nanjing-shops.js'
import { createPromenadeSurface } from './nanjing-surface.js'

export const promenadeEntries=shops
export const promenadeIds=new Set(shops.map(x=>x.id))
const registry=new Map(shops.map(x=>[x.id,x]))
export function applyPromenade(records){
  return records.map(real=>{
    const x=registry.get(real.id);if(!x)return real;
    return {...real,name:x.name,
      aliases:[...new Set([real.name,...real.aliases||[],...x.aliases].filter(Boolean))],
      height_m:x.height,height_source:x.measured?'documented':'heritage_visual',
      year:x.year,yearKind:'开业',address:x.address,landmark:'heritage',
      facadeNormal:x.facadeNormal,sources:x.refs
    };
  });
}
// The illuminated stone is baked into the same batch. Narrow bands are
// modeled separately from their skyglo. No individual point lights at all.
function promenadeMaterial(shared,fade){
  const m=finishMaterial(shared,fade),before=m.onBeforeCompile;
  m.customProgramCacheKey=()=>'nanjing-heritage-night-v2'
  m.onBeforeCompile=shader=>{
    before(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      if (cKind==15. || cKind==16.) {
        float lightfall=.40+.47*pow(1.-fract(cTile.y),1.34);
        vec3 warmth=vec3(1.,.64,.28);
        cGlow+=diffuseColor.rgb*warmth*(cKind==16.?1.44:.91)*cNight*(.42+.58*cShow)*lightfall;
      } else if (cKind==4. && cWorld.y>1.2 && cWorld.y<42.8){
        float base=.050+.035*(1.-smoothstep(4.,27.,cWorld.y));
        cGlow+=diffuseColor.rgb*vec3(1.,.56,.28)*base*cNight*(.7+cShow*.3);
      }
      #include <emissivemap_fragment>
    `)
  }
  return m;
}
export function createPromenade(map){
  const root=new T.Group();root.name='南京路步行街 · 四大百货与七重天';
  const records=new Map(map.buildings.map(b=>[b.id,b]));
  const lettering=inscriptionAtlas();
  const time=new T.Vector2(),lit={value:0};
  const u={time:{value:time},ink:{value:lettering.texture}};
  const always={value:1};const m=promenadeMaterial(u,always);
  const bins=[[],[]],relief=[];const selections=new Map(),replaced=new Set();
  const stats={baseTriangles:0,detailTriangles:0,activeDetails:0,activeTriangles:0,items:[]};
  for(const [i,x] of shops.entries()){
    const r=records.get(x.id);if(!r)continue;
    const A=kit(r,lettering.index);
    x.build(A,r,records);
    const [base,fine]=A.bins;
    if(!base.ix.length||!fine.ix.length)throw new Error('Incomplete Nanjing Road exterior · '+x.id)
    const group=new T.Group();group.name=x.name;
    group.userData={osm_id:x.id,buildingId:x.id};
    const forms=geometry(base),ornaments=geometry(fine);
    group.add(new T.Mesh(forms,m),new T.Mesh(ornaments,m));
    group.updateMatrixWorld(true);
    bins[i===3?0:1].push(forms);
    const node=new T.Mesh(ornaments,m);
    node.name=x.name+' · 彩釉与石材窗饰';node.receiveShadow=true;
    root.add(node)
    const box=new T.Box3().setFromBufferAttribute(forms.getAttribute('position'));
    relief.push({triangles:fine.ix.length/3});
    selections.set(x.id,group);replaced.add(x.id);
    stats.baseTriangles+=base.ix.length/3;
    stats.detailTriangles+=fine.ix.length/3;
    stats.items.push({id:x.id,base:base.ix.length/3,detail:fine.ix.length/3,max:box.max.y})
  }
  for(const objects of bins){
    if(!objects.length)continue;
    const g=objects.length===1?objects[0]:mergeGeometries(objects);
    g.computeBoundingSphere();
    const batch=new T.Mesh(g,m);batch.castShadow=batch.receiveShadow=true;
    root.add(batch);
  }
  const surface=createPromenadeSurface(map,m,lit);
  root.add(surface.group);root.updateMatrixWorld(true);
  return {root,selections,replaced,stats:Object.assign(stats,surface.summary),plan:surface.plan,update(camera,night,hour){
    time.set(night,neonSchedule(hour));
    surface.update(night,hour);
    stats.activeDetails=relief.length;stats.activeTriangles=stats.detailTriangles
  }};
}
