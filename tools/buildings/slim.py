"""Slim one building for the game: drop what is hidden inside, and thin the rounded edges nobody can see.

    blender -b --factory-startup --python slim.py -- <in.glb> <out.glb> <triangles to aim for>
"""
import math
import sys

import bpy

SRC, OUT, AIM = sys.argv[sys.argv.index("--") + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
ob = next(o for o in bpy.context.scene.objects if o.type == "MESH")
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.separate(type="MATERIAL")
bpy.ops.object.mode_set(mode="OBJECT")
tris = lambda o: sum(len(p.vertices) - 2 for p in o.data.polygons)
parts = []
for o in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
    if o.data.materials[0].name.startswith("Interior"):
        bpy.data.objects.remove(o, do_unlink=True)
    else:
        parts.append(o)


def modify(o, kind, **kw):
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new(kind, kind)
    for k, v in kw.items():
        setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=m.name)


for o in parts:
    if o.data.has_custom_normals:
        bpy.context.view_layer.objects.active = o
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    modify(o, "WELD", merge_threshold=0.0004)
    modify(o, "DECIMATE", decimate_type="DISSOLVE", angle_limit=math.radians(3), delimit={"UV"})
    modify(o, "TRIANGULATE")
# the big parts share what is left of the budget, in proportion to how fine they are
small = [o for o in parts if tris(o) <= 3200]
big = [o for o in parts if tris(o) > 3200]
left = max(1, int(AIM) - sum(map(tris, small)))
root = sum(tris(o) ** 0.75 for o in big) or 1
for o in big:
    n, want = tris(o), left * tris(o) ** 0.75 / root
    if want < n:
        modify(o, "DECIMATE", decimate_type="COLLAPSE", ratio=want / n)
for o in parts:
    o.data.shade_smooth()
    o.data.set_sharp_from_angle(angle=math.radians(35))
    print("SLIM", tris(o), o.data.materials[0].name)
print("TOTAL", sum(map(tris, parts)))
bpy.ops.object.select_all(action="DESELECT")
for o in parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_image_format="NONE", export_yup=True)
