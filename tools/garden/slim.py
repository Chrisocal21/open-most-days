"""Slim a Poly Haven prop for the game: fewer triangles, smaller pictures, one file.

    blender -b --factory-startup --python slim.py -- <in.gltf> <out.glb> <triangles to aim for> <picture size> [preview.png]
"""
import math
import sys

import bpy

SRC, OUT, AIM, SIZE, *SHOT = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
obs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in obs:
    o.select_set(True)
ob = bpy.context.view_layer.objects.active = obs[0]
if len(obs) > 1:
    bpy.ops.object.join()
if ob.data.has_custom_normals:
    bpy.ops.mesh.customdata_custom_splitnormals_clear()


def modify(kind, **kw):
    m = ob.modifiers.new(kind, kind)
    for k, v in kw.items():
        setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=m.name)


tris = lambda: sum(len(p.vertices) - 2 for p in ob.data.polygons)
modify("WELD", merge_threshold=0.00005)
before = tris()
modify("TRIANGULATE")
modify("DECIMATE", decimate_type="COLLAPSE", ratio=min(1, int(AIM) / before))
ob.data.shade_smooth()
ob.data.set_sharp_from_angle(angle=math.radians(40))
for im in bpy.data.images:
    if im.size[0] > int(SIZE):
        im.scale(int(SIZE), int(SIZE))
        im.pack()
print("SLIM", before, "->", tris())
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_image_format="JPEG", export_jpeg_quality=82, export_yup=True)
if SHOT:
    s = bpy.context.scene
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    s.collection.objects.link(cam)
    cam.location = (0.55, -0.6, 0.5)
    from mathutils import Vector
    cam.rotation_euler = (Vector((0, 0, 0.08)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN"))
    sun.data.energy = 4
    sun.rotation_euler = (0.7, 0.3, 0)
    s.collection.objects.link(sun)
    s.world = bpy.data.worlds.new("w")
    s.world.use_nodes = True
    s.camera = cam
    s.render.engine = "BLENDER_EEVEE"
    s.render.resolution_x = s.render.resolution_y = 600
    s.render.filepath = SHOT[0]
    bpy.ops.render.render(write_still=True)
