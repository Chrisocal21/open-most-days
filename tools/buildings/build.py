"""Build farm buildings with threejs-worldgen's own Blender scripts (AskAlice, Apache 2.0), one .glb each, textures alongside.

Its finished models sit in storage that is over its limit, so we make them from its source. Needs a copy of its
`scripts/blender` folder with the CC0 photos fetched (`node scripts/fetch-assets.mjs --pbr`).

    blender -b --factory-startup --python build.py -- <its scripts/blender> <out folder> <names, like Barn,Diner,Hay Bale>
"""
import os
import sys

import bpy

SRC, OUT, WHAT = sys.argv[sys.argv.index("--") + 1:][:3]
sys.dont_write_bytecode = True
sys.path.insert(0, SRC)
import building_types as B  # noqa: E402
import export_assets as X  # noqa: E402
import gd_building as G  # noqa: E402
import rural  # noqa: E402
import rural_types as R  # noqa: E402
import suburban_types as S  # noqa: E402
import toon_kit as K  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)
K._mats.clear()
K.set_daylight(True)
P = K.palette()
lib, work, stage = X.make_collection("Library", hidden=True), X.make_collection("Work"), X.make_collection("Stage")
none = X.make_collection("No Clutter", lib, hidden=True)
want = WHAT.split(",")
G.build_group()
kinds = [(i, k) for group in (R.TYPES, B.TYPES, S.ALL) for i, k in enumerate(group) if k["name"] in want]
mods = B.build_modules(P, X.make_collection("Modules", lib, hidden=True), types=[k for _, k in kinds]) if kinds else {}
X.REPRESENTATIVE_SIZES["Supermarket"] = (6, 4, 1)  # a small-town store, not a supermarket
jobs = [(k["name"], lambda k=k, i=i: [G.make_building(k["name"], k, mods[k["name"]], none, X.DEFAULT_SEED + i * 17, X.REPRESENTATIVE_SIZES[k["name"]], work)]) for i, k in kinds]
if "Silo" in want:
    jobs.append(("Silo", lambda: [X.clone_object_to(rural.silo(P, X.make_collection("Misc", lib, hidden=True), "Silo Harvestore", True), work)]))
if "Hay Bale" in want:
    jobs.append(("Hay Bale", lambda: [X.clone_object_to(rural.hay_bale(X.make_collection("Bales", lib, hidden=True)), work)]))
textures, seen = os.path.join(OUT, "textures"), {}
os.makedirs(textures, exist_ok=True)
for name, make in jobs:
    ob, size, tris = X.realize_to_single_mesh(make(), stage, name=name)
    X.export_catalog_glb(ob, os.path.join(OUT, "meshes", X.slugify(name) + ".glb"), textures, seen)
    X.clear_collection(work)
    X.clear_collection(stage)
    print("BUILT", name, size, tris, flush=True)
