import bpy as b
from pathlib import Path
import sys
r=Path.cwd()/'assets/raw'
b.ops.wm.read_factory_settings(use_empty=True)
name=sys.argv[-1]
b.ops.import_scene.gltf(filepath=str(r/(name+'-low.glb')))
o=max((x for x in b.context.scene.objects if x.type=='MESH'),key=lambda x:len(x.data.vertices))
b.context.view_layer.objects.active=o
b.ops.object.select_all(action='DESELECT');o.select_set(True)
o.scale=(1.82,)*3
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_all(action='SELECT');b.ops.mesh.remove_doubles(threshold=.00008);b.ops.object.mode_set(mode='OBJECT')
mod=o.modifiers.new('Rig budget','DECIMATE');mod.ratio=min(1,42000/len(o.data.polygons));b.ops.object.modifier_apply(modifier=mod.name)
print(len(o.data.vertices),len(o.data.polygons),o.dimensions)
b.ops.export_scene.gltf(filepath=str(r/(name+'-ready.glb')),export_format='GLB',use_selection=True)
b.ops.wm.obj_export(filepath=str(r/(name+'-rig.obj')),export_selected_objects=True,export_materials=False,export_triangulated_mesh=True)
