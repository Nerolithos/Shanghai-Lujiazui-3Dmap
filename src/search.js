import { createIndex, heightText } from './search-index.js'
import './search.css'

const icons = {
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  clear: '<path d="M5 5l14 14M19 5 5 19"/>',
  place: '<path d="M4 4h16v16H4zM7 14l3-4 3 3 4-5"/>',
  building: '<path d="M3 21h18M5 21V8l10-5v18m0-11h4v11M9 10v1m2 3v1"/>',
  road: '<path d="M4 21 8 3m12 18L16 3M12 3v3m0 5v2m0 5v3"/>',
}
function icon(key) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[key] + '</svg>'
}

function highlightLayer(T,scene,nodes) {
  const group=new T.Group()
  group.name='Search • selection'
  scene.add(group)
  const material=new T.MeshBasicMaterial({
    color:0x34df84, transparent:true, opacity:.56, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-3,
    toneMapped:false, fog:false,
  })
  let generated
  const selectedParts=[]
  function reset() {
    group.clear()
    // Source meshes share their geometries with the GLB. Only release our strips.
    generated?.dispose()
    generated=null
    selectedParts.forEach(g=>g.dispose());selectedParts.length=0
  }
  function add(geometry,matrix) {
    const mesh=new T.Mesh(geometry,material)
    if (matrix) {
      mesh.matrixAutoUpdate=false
      mesh.matrix.copy(matrix)
    }
    mesh.renderOrder=200
    mesh.raycast=()=>{}
    group.add(mesh)
  }
  function draw(item) {
    reset()
    const structure=nodes.get(item.id)
    if (item.kind==='building' && structure) {
      material.opacity=.51
      material.side=T.FrontSide
      structure.traverse(node=>{
        if (!node.isMesh) return
        // An extruded shell can have two draw groups for roof and wall.
        // The single selection material must cover both.
        if (Array.isArray(node.material)) {
          const geom=node.geometry.clone();geom.clearGroups();selectedParts.push(geom);add(geom,node.matrixWorld)
        } else add(node.geometry,node.matrixWorld)
      })
      if (group.children.length) return
    }
    material.side=T.DoubleSide
    material.opacity=.85
    if (item.kind==='building') {
      // Defensive fallback for datasets without individual GLB nodes.
      const shape=new T.Shape(item.outline.map(([x,y])=>new T.Vector2(x,y)))
      generated=new T.ExtrudeGeometry(shape,{depth:item.height_m,bevelEnabled:false})
      generated.rotateX(-Math.PI/2)
    } else if(item.kind==='place') {
      const path=r=>r.map(([x,y])=>new T.Vector2(x,y))
      const shape=new T.Shape(path(item.outline))
      shape.holes=(item.holes??[]).map(r=>new T.Path(path(r)))
      generated=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,.26,0)
      material.opacity=.3
    } else {
      const triangles=[]
      for (const road of item.roads) {
        const h=(road.deck_m??0.24)+.17
        const width=Math.max(2.8,(road.width||4)*.46)
        for (let i=1;i<road.points.length;i++) {
          const [x,y]=road.points[i-1], [u,v]=road.points[i]
          const dx=u-x, dy=v-y, len=Math.hypot(dx,dy)
          if (len<.001) continue
          const nx=-dy*width/len, ny=dx*width/len
          const a=[x+nx,h,-y-ny], b=[x-nx,h,-y+ny]
          const c=[u+nx,h,-v-ny], d=[u-nx,h,-v+ny]
          triangles.push(...a,...b,...c,...c,...b,...d)
        }
      }
      generated=new T.BufferGeometry()
      generated.setAttribute('position',new T.Float32BufferAttribute(triangles,3))
    }
    add(generated)
  }
  return {draw,reset,dispose(){reset();material.dispose();group.removeFromParent()}}
}

// Screen-space labels use the same map coordinates as search, not a second
// projection. Choose the most prominent visible roofs first, and hide overlaps.
function roofLayer(T,camera,buildings,ground) {
  const overlay=document.createElement('div')
  overlay.className='lz-annotations'
  overlay.setAttribute('aria-hidden','true')
  const host=document.getElementById('app') || document.body
  host.append(overlay)
  const labels=[]
  const v=new T.Vector3()
  const order=[...buildings].sort((a,b)=>Number(!!b.landmark)-Number(!!a.landmark)||b.height_m-a.height_m)
  const measure=document.createElement('canvas').getContext('2d')
  measure.font='550 12px system-ui, "PingFang SC", sans-serif'
  const widths=new Map()
  let mode='none', last, elapsed=1
  function obscured(entry) {
    if (!ground || !entry.height_m) return false
    const eye=camera.position
    const dx=entry.xy[0]-eye.x, dy=entry.xy[1]+eye.z, dz=entry.height_m-eye.y
    const distance=Math.hypot(dx,dy)
    // At observation height the host tower's facade is hidden by navigation.
    // Ignore the initial part of the ray through that tower's own footprint.
    const near=eye.y>220 ? 65 : 3
    const step=Math.max(6,distance/130)
    for (let d=near;d<distance;d+=step) {
      const t=d/distance, h=eye.y+t*dz+2
      if (h<633 && ground.blocked(eye.x+t*dx,-eye.z+t*dy,h,entry.id)) return true
    }
    return false
  }
  function update(dt,selected) {
    elapsed+=dt||1/60
    if (!selected && mode==='none' && !last) return
    if (elapsed<1/30 && selected===last) return
    last=selected
    elapsed=0
    camera.updateMatrixWorld()
    const w=window.innerWidth,h=window.innerHeight,small=w<700
    const max=small?6:Math.min(19,Math.max(8,Math.round(w*h/70000)))
    const used=[]
    function place(entry,hit) {
      if (!hit && (entry===selected || (mode==='year'&&!entry.year))) return
      const [x,y]=entry.xy
      v.set(x,(entry.height_m??entry.deck_m??0)+1,-y).project(camera)
      if (Math.abs(v.z)>1 || Math.abs(v.x)>1 || Math.abs(v.y)>1) return
      const title=[entry.name]
      if (mode==='height'||hit) title.push(heightText(entry))
      if ((mode==='year'||hit) && entry.year) title.push(entry.year+' '+entry.yearKind)
      if (entry.kind==='road') title.push('道路')
      if (entry.kind==='place') title.push('公共空间')
      const text=title.filter(Boolean).join(' · ')
      if (!widths.has(text)) widths.set(text,Math.ceil(measure.measureText(text).width)+22)
      const radius=widths.get(text)/2
      const center=Math.round((1+v.x)*w/2), base=Math.round((1-v.y)*h/2)
      const margins=small||hit?10:120
      // Keep the pointer exactly at the roof even if adjacent skyscrapers
      // need staggered captions. Skip clutter instead of overlapping text.
      const top=hit && !small && center-radius>270 && center+radius<w-150 ? 110 : 134
      if (base>h-94 || base<top || center<margins || center>w-margins) return
      if (2*(radius+margins)>w) return
      const important=entry.landmark || mode==='year' || hit
      const offsets=important ? [0,-7,-25,-47,-70,-94] : [0]
      const shifts=important ? [0, radius-9, 9-radius] : [0]
      let u,t
      place: for (const dy of offsets) {
        const py=base+dy
        if (py<top) break
        for (const dx of shifts) {
          const px=Math.min(w-radius-margins,Math.max(center+dx,radius+margins))
          if (Math.abs(px-center)>radius-9) continue
          if (used.some(r=>Math.abs(r.u-px)<radius+r.radius+7 && Math.abs(r.t-py)<40)) continue
          u=px
          t=py
          break place
        }
      }
      if (u===undefined || (!hit && obscured(entry))) return
      let pin=labels[used.length]
      if (!pin) {
        pin=document.createElement('div')
        labels.push(pin)
        overlay.append(pin)
      }
      const cls=hit?'lz-pin is-hit':'lz-pin'
      if (pin.className!==cls) pin.className=cls
      if (pin.textContent!==text) pin.textContent=text
      pin.style.transform='translate3d('+u+'px,'+t+'px,0) translate(-50%,calc(-100% - 13px))'
      pin.style.zIndex=String(max-used.length)
      pin.style.setProperty('--stem',13+base-t+'px')
      pin.style.setProperty('--dx',center-u+'px')
      if (pin.hidden) pin.hidden=false
      used.push({u,t,radius})
    }
    if (selected) place(selected,true)
    if (mode!=='none') for (const entry of order) {
      if (used.length>=max) break
      place(entry,false)
    }
    for (let i=used.length;i<labels.length;i++) if (!labels[i].hidden) labels[i].hidden=true
  }
  function setLabels(value) {
    mode=value
    elapsed=1
    if (mode==='none') for (const pin of labels) pin.hidden=true
  }
  return {update,setLabels,dispose:()=>overlay.remove()}
}

export function createSearch({THREE,scene,camera,map,buildingNodes,focusBuilding,focusRoad,clearFocus,container,ground}) {
  const index=createIndex(map)
  const overlay=highlightLayer(THREE,scene,buildingNodes)
  const roof=roofLayer(THREE,camera,index.buildings,ground)
  const form=document.createElement('div')
  form.className='lz-finder'
  form.innerHTML=icon('search')+
    '<input id="map-search" placeholder="搜索楼宇、街道或地标" aria-label="搜索楼宇、街道或地标" role="combobox" aria-autocomplete="list" aria-controls="lz-results" aria-expanded="false" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="72">'+
    '<kbd aria-hidden="true">/</kbd><button type="button" class="lz-clear" aria-label="清除搜索" hidden>'+icon('clear')+'</button>'+
    '<div class="lz-list" id="lz-results" role="listbox" aria-label="搜索结果" hidden></div>'
  container.append(form)
  const input=form.querySelector('input'), clear=form.querySelector('button')
  const list=form.querySelector('.lz-list'), shortcut=form.querySelector('kbd')
  const featured=['w165792123','w40778038','w376075961','w10691100'].map(id=>index.byId.get(id)).filter(Boolean)
  let rows=[], active=-1, chosen=null, displayed=null
  // Preview only the active result while typing. Move the camera on selection.
  function preview(entry) {
    if (entry===displayed) return
    displayed=entry
    if (entry) overlay.draw(entry)
    else overlay.reset()
  }
  function sync() {
    clear.hidden=!input.value && !chosen
    shortcut.hidden=!clear.hidden
  }
  function close() {
    preview(chosen)
    list.hidden=true
    input.setAttribute('aria-expanded','false')
    input.removeAttribute('aria-activedescendant')
  }
  function clearSelection() {
    close()
    chosen=null
    input.value=''
    sync()
    preview(null)
    roof.update(1,null)
  }
  function choose(entry) {
    if (!entry) return false
    chosen=entry
    input.value=entry.name
    sync()
    close()
    input.blur()
    if (entry.kind==='building') focusBuilding(entry.building)
    else focusRoad(entry)
    return true
  }
  function activate(i) {
    if (!rows.length) return
    active=(i+rows.length)%rows.length
    Array.from(list.children).forEach((row,n)=>row.setAttribute('aria-selected',String(active===n)))
    if (input.value.trim() && !chosen) preview(rows[active])
    const row=list.children[active]
    input.setAttribute('aria-activedescendant',row.id)
    row.scrollIntoView({block:'nearest'})
  }
  function refresh() {
    sync()
    rows=input.value.trim()?index.search(input.value,24):featured
    if (!input.value.trim() || !rows.length) preview(chosen)
    list.replaceChildren()
    active=-1
    input.removeAttribute('aria-activedescendant')
    list.hidden=false
    input.setAttribute('aria-expanded','true')
    rows.forEach((entry,i)=>{
      const row=document.createElement('button')
      row.type='button'
      row.className='lz-hit'
      row.setAttribute('role','option')
      row.id='lz-hit-'+i
      row.tabIndex=-1
      row.innerHTML=icon(entry.kind)+'<span></span><small></small>'
      row.querySelector('span').textContent=entry.name
      row.querySelector('small').textContent=entry.kind==='road'?'道路':entry.kind==='place'?'公共空间':
        [heightText(entry),entry.year && entry.year+entry.yearKind].filter(Boolean).join(' · ')
      row.addEventListener('mousedown',e=>e.preventDefault())
      row.addEventListener('click',()=>choose(entry))
      list.append(row)
    })
    if (rows.length) activate(0)
    else {
      const empty=document.createElement('div')
      empty.className='lz-empty'
      empty.textContent='当前范围内未找到匹配的楼宇、街道或地标'
      list.append(empty)
    }
  }
  function reset() {
    clearSelection()
    clearFocus?.()
  }
  input.addEventListener('focus',()=>{input.select();refresh()})
  input.addEventListener('click',()=>{if(list.hidden)refresh()})
  input.addEventListener('input',()=>{
    chosen=null
    refresh()
  })
  clear.addEventListener('click',()=>{reset();input.focus()})
  input.addEventListener('keydown',e=>{
    e.stopPropagation()
    if (e.isComposing || e.keyCode===229) return
    if (e.key==='Escape') { e.preventDefault();close();input.blur() }
    if (e.key==='Enter') { e.preventDefault();if(!list.hidden)choose(rows[active]) }
    if (e.key==='ArrowDown'||e.key==='ArrowUp') {
      e.preventDefault()
      if (list.hidden) refresh()
      else activate(active+(e.key==='ArrowDown'?1:-1))
    }
    if (e.key==='Tab') close()
  })
  const events=new AbortController()
  document.addEventListener('pointerdown',e=>{if (!form.contains(e.target)) close()},{signal:events.signal})
  document.addEventListener('keydown',e=>{
    if (e.key==='/' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.('input,textarea,select,[contenteditable]')) {
      e.preventDefault()
      input.focus()
    }
  },{signal:events.signal})
  return {
    update:dt=>roof.update(dt,displayed),setLabels:roof.setLabels,clearSelection,
    selectById:id=>choose(index.byId.get(id)),getSelection:()=>chosen,search:index.search,
    dispose(){events.abort();form.remove();overlay.dispose();roof.dispose()},
  }
}
