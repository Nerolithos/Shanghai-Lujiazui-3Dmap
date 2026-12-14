"""Blender background script. Run export-waterfront.mjs, export-skywalk.mjs and export-pearl.mjs first."""
import bpy
from pathlib import Path

root=Path(__file__).resolve().parents[1]
out=root/'local-export'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene

def load(path,label):
    collection=bpy.data.collections.new(label)
    scene.collection.children.link(collection)
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    created=set(bpy.data.objects)-before
    for obj in created:
        for old in list(obj.users_collection): old.objects.unlink(obj)
        collection.objects.link(obj)
    assert created
    return collection

east=load(root/'assets/Lujiazui.glb','Pudong · Lujiazui')
west=load(out/'Bund-in-Lujiazui-frame.glb','Puxi · The Bund')
original_walkways=[o for o in east.objects if o.name.startswith(('Connecting walkways','w48876367'))]
assert len(original_walkways)==2, [o.name for o in original_walkways]
for o in original_walkways: bpy.data.objects.remove(o,do_unlink=True)
skywalk=load(out/'Pudong-skywalk.glb','Pudong · walkable skywalk')
pearl=load(out/'Pearl-detail.glb','Oriental Pearl · triangular curtain walls')
for o in [*east.objects,*west.objects,*skywalk.objects,*pearl.objects]:
    o.select_set(False)
# Start the editable file in an oblique material view of the river, not inside a tower.
from mathutils import Vector
view=Vector((-1200,-1900,1600)).to_track_quat('Z','Y')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active; sp.region_3d.view_location=(-450,-35,60)
            sp.region_3d.view_distance=3700; sp.region_3d.view_rotation=view
            sp.clip_end=18000;sp.shading.type='SOLID';sp.shading.color_type='MATERIAL'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Shanghai-Waterfront.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'Shanghai-Waterfront.glb'),export_format='GLB',
    export_extras=True,export_yup=True,export_cameras=False,export_lights=False)
print('EAST',len(east.objects),'WEST',len(west.objects),'SKYWALK',len(skywalk.objects),'PEARL',len(pearl.objects),'MESHES',sum(o.type=='MESH' for o in bpy.data.objects))
