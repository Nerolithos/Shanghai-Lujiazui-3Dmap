import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Two opaque payloads. All data is local; the Vite plugin only compresses the
// original assets, never changes coordinates or flattens their metadata.
async function readAsset(name, progress) {
  const response = await fetch(import.meta.env.BASE_URL + 'map/' + name + '.bin')
  if (!response.ok) throw new Error('模型读取失败 · HTTP ' + response.status)
  const length = Number(response.headers.get('content-length'))
  const reader = response.body.getReader()
  const pieces = []
  let received = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    pieces.push(value)
    received += value.byteLength
    if (length && progress) progress(Math.min(1, received / length))
  }
  const blob = new Blob(pieces)
  if (pieces[0]?.[0] !== 31 || pieces[0]?.[1] !== 139) return blob.arrayBuffer()
  if (!globalThis.DecompressionStream) throw new Error('请用新版 Safari、Chrome 或 Edge 打开。')
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

export async function loadCity(phase) {
  const [glb, data] = await Promise.all([
    readAsset('blocks', n => phase(.05 + n * .48, '正在读取三维模型')),
    readAsset('atlas')
  ])
  phase(.58, '正在整理建筑与道路')
  document.getElementById('download-data').href = URL.createObjectURL(new Blob([data], {type: 'application/json'}))
  const map = JSON.parse(new TextDecoder().decode(data))
  const gltf = await new GLTFLoader().parseAsync(glb, '')
  gltf.scene.updateMatrixWorld(true)
  return { map, model: gltf.scene }
}

// Batch each material into one draw regardless of the number of source objects.
// The GLB contains >8k original nodes. Preserve each source node and its true
// world transform for precise search highlights, not one giant bounding cube.
function combine(parts, textured) {
  let size = 0, indices = 0
  for (const mesh of parts) {
    size += mesh.geometry.attributes.position.count
    indices += mesh.geometry.index?.count || mesh.geometry.attributes.position.count
  }
  const out = new T.BufferGeometry()
  const position = new Float32Array(size * 3), normal = new Float32Array(size * 3)
  const colors = new Float32Array(size * 3)
  const uv = textured ? new Float32Array(size * 2) : null
  const ids = size > 65534 ? new Uint32Array(indices) : new Uint16Array(indices)
  const v = new T.Vector3(), inv = new T.Matrix3()
  let base = 0, offset = 0
  for (const part of parts) {
    const { geometry: g, material, matrixWorld: matrix } = part
    const attr = g.attributes
    const count = attr.position.count
    inv.getNormalMatrix(matrix)
    for (let i = 0; i < count; i++) {
      const k = base + i
      v.fromBufferAttribute(attr.position, i).applyMatrix4(matrix).toArray(position, 3 * k)
      v.fromBufferAttribute(attr.normal, i).applyNormalMatrix(inv).toArray(normal, 3 * k)
      material.color.toArray(colors, 3 * k)
      if (uv && attr.uv) {
        uv[k*2] = attr.uv.getX(i)
        uv[k*2+1] = attr.uv.getY(i)
      }
    }
    if (g.index) {
      const a = g.index
      for (let i = 0; i < a.count; i++) ids[offset++] = base + a.getX(i)
    } else {
      for (let i = 0; i < count; i++) ids[offset++] = base + i
    }
    base += count
  }
  out.setAttribute('position', new T.BufferAttribute(position, 3))
  out.setAttribute('normal', new T.BufferAttribute(normal, 3))
  out.setAttribute('color', new T.BufferAttribute(colors, 3))
  if (uv) out.setAttribute('uv', new T.BufferAttribute(uv, 2))
  out.setIndex(new T.BufferAttribute(ids, 1))
  out.computeBoundingSphere()
  return out
}

export function batchCity(scene, model, light) {
  const buildingNodes = new Map(), anchors = new Map()
  const batches = new Map(), canopies = new Map(), templates = new Map()
  const heroKeys = new Set(['w40778038','w165792123','w10691100','w376075961'])
  for (const node of model.children) {
    if (node.userData.trafficSource || !node.visible) continue
    const osmId = node.userData.osm_id
    if (osmId) buildingNodes.set(osmId, node)
    const hero = heroKeys.has(osmId) ? osmId : '-'
    const canopy = (node.userData.name || node.name).match(/^LP[\s_/]*Canopy[\s_]*(\d)/i)
    if (canopy) {
      const id = canopy[1]
      const key = [id,Math.floor(node.position.x / 750),Math.floor(node.position.z / 750)].join(':')
      if (!canopies.has(key)) canopies.set(key, [])
      canopies.get(key).push(node.matrixWorld)
      if (!templates.has(id)) {
        const parts = [], invert = node.matrixWorld.clone().invert()
        node.traverse(o => {
          if (o.isMesh) parts.push({ geometry:o.geometry, material:o.material,
            matrixWorld:new T.Matrix4().multiplyMatrices(invert, o.matrixWorld) })
        })
        templates.set(id, combine(parts, false))
      }
      continue
    }
    node.traverse(o => {
      if (!o.isMesh || o.userData.trafficSource) return
      const mat = o.material
      const label = mat.name.split(/(?:• |\/ )/).at(-1)
      const sel = mat.map ? label :
        /^(local|lobby|glass|iccWindow|vent)$/.test(label) ? 'lobby' :
        /^(rose|plum|petal|mast|signal)$/.test(label) ? 'pearlMetal' :
        /^(warm|aluminum|white|tlight|fcut)$/.test(label) ? 'heroTrim' :
        /^(Ink • (526C74|647276))$/.test(mat.name) ? 'lobby' :
        (osmId ? 'building' : 'infrastructure')
      const key = hero + ':' + sel + (mat.map ? ':tex' : ':flat')
      if (!batches.has(key)) batches.set(key,{label:sel, hero, original:mat, parts:[]})
      batches.get(key).parts.push(o)
    })
  }
  if (!buildingNodes.size) throw new Error('缺少建筑坐标')
  const group = new T.Group()
  group.name = 'Lujiazui · efficient view'
  scene.add(group)
  for (const {label, hero, original, parts} of batches.values()) {
    const geo = combine(parts, Boolean(original.map))
    const material = light.surface(label, original)
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = !['water','asphalt','paver','meadow','pier'].includes(label)
    mesh.receiveShadow = label !== 'water'
    mesh.name = hero + ' / ' + label
    if (hero !== '-') {
      if (!anchors.has(hero)) {
        const tower = new T.Group()
        tower.name = hero
        group.add(tower)
        anchors.set(hero, tower)
      }
      anchors.get(hero).add(mesh)
    } else group.add(mesh)
  }
  // Full canopies are nearly 4.7 million triangles. Use their actual eight
  // silhouettes near the pavement and a paired icosahedron at long range.
  const leaf = new T.MeshLambertMaterial({ vertexColors:true, side:T.DoubleSide })
  const low = new Map(), near = new Map()
  for (const [id, g] of templates) {
    const species = Number(id)
    const radius = [.29,.355,.243,.308,.194,.33,.276,.265][species]
    const height = [.59,.525,.668,.625,.747,.604,.53,.655][species]
    const leaves = ['506b4e','546949','637646','466451','425e47','64754e','547649','637b50']
    const parts=[]
    function component(geometry, x,y,z, sx,sy,sz, color) {
      const material={color:new T.Color('#'+color)}
      const matrixWorld=new T.Matrix4().makeScale(sx,sy,sz).setPosition(x,y,z)
      parts.push({geometry,material,matrixWorld})
    }
    component(new T.CylinderGeometry(.018,.026,.55,4,1,true),0,.275,0,1,1,1,'675d52')
    component(new T.IcosahedronGeometry(1,0),0,1-height*.51,0,radius,height*.52,radius,leaves[species])
    component(new T.IcosahedronGeometry(1,0),radius*.12,1-height*.26,0,radius*.69,height*.3,radius*.72,leaves[(species+1)%8])
    low.set(id, combine(parts,false))
    const tree=new T.InstancedMesh(g,leaf,1024)
    tree.count=0; tree.name='Trees · near '+id
    tree.castShadow=tree.receiveShadow=true;tree.frustumCulled=false
    near.set(id,tree);group.add(tree)
  }
  const tiles=[]
  for (const [key, matrices] of canopies) {
    const mesh=new T.InstancedMesh(low.get(key[0]),leaf,matrices.length)
    mesh.name='Trees · far '+key
    mesh.castShadow=mesh.receiveShadow=true
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.computeBoundingSphere()
    group.add(mesh)
    tiles.push({mesh, matrices, species:key[0]})
  }
  const previous = new T.Vector3(Infinity,Infinity,Infinity)
  function updateTrees(camera) {
    const eye=camera.position
    if (eye.distanceToSquared(previous)<15*15) return
    previous.copy(eye)
    for (const mesh of near.values()) mesh.count=0
    for (const tile of tiles) {
      const hi=near.get(tile.species),lo=tile.mesh
      let count=0
      for (const matrix of tile.matrices) {
        const x=matrix.elements[12]-eye.x, z=matrix.elements[14]-eye.z
        if (x*x+z*z+eye.y**2<147*147 && hi.count<1024) hi.setMatrixAt(hi.count++,matrix)
        else lo.setMatrixAt(count++,matrix)
      }
      lo.count=count;lo.instanceMatrix.needsUpdate=true
    }
    for (const mesh of near.values()) mesh.instanceMatrix.needsUpdate=true
  }
  return {buildingNodes,anchors,group,updateTrees,report:{batches:batches.size,canopyPrototypes:templates.size,treeTiles:canopies.size}}
}
