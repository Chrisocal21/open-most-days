"""Weather the clean building textures (the aging recipe in MASTER.md, Part 4) and pack the slim buildings into one file.

    python weather.py <build folder> <out folder>

Every surface becomes one layer of a texture stack, so a whole building draws in one go. A layer repeats every 3 to 5 m,
twice as far as the clean texture did, so the same chip or rust patch does not line up in a row. The clean textures stay in
the build folder: clean and worn are two skins of one model.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

BUILD, OUT = Path(sys.argv[1]), Path(sys.argv[2])
SIZE = 1024
HOUSES = [("Barn", "barn"), ("Farmhouse", "farmhouse"), ("Chicken-Coop", "chicken-coop"), ("Silo", "silo"), ("g1", "machine-shed"), ("g1", "diner"), ("g1", "rv-park-office"),
          ("g1", "hay-bale"), ("g2", "fire-station"), ("g2", "colonial"), ("g2", "craftsman"), ("g3", "ranch-house"), ("g3", "cape-cod"), ("g4", "supermarket")]


def noise(fx, fy, octaves, seed):
    """Noise from 0 to 1 (evenly spread) that repeats with the texture: fx by fy bumps across it."""
    rng, out, amp = np.random.default_rng(seed), np.zeros((SIZE, SIZE), np.float32), 1.0
    for _ in range(octaves):
        g = np.pad(rng.random((min(fy, SIZE), min(fx, SIZE)), np.float32), 3, mode="wrap")
        box = (3, 3, g.shape[1] - 3, g.shape[0] - 3)
        out += amp * np.asarray(Image.fromarray(g).resize((SIZE, SIZE), Image.BICUBIC, box=box))
        fx, fy, amp = fx * 2, fy * 2, amp * 0.55
    ranks = np.empty(SIZE * SIZE, np.float32)
    ranks[np.argsort(out, axis=None)] = np.linspace(0, 1, SIZE * SIZE)
    return ranks.reshape(SIZE, SIZE)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return (t * t * (3 - 2 * t))[..., None]


def lum(c):
    return (c @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]


def along(fine, long, octaves, seed, grain):
    """Streaks that run with the boards: 'v' up and down, 'u' side to side."""
    return noise(fine, long, octaves, seed) if grain == "v" else noise(long, fine, octaves, seed)


def paint(t, worn, seed, grain):
    """Faded a third toward gray, every board its own shade, chipped down to gray wood."""
    shade = t / max(1e-3, float(lum(t).mean()))
    c = t + (lum(t) * 1.06 - t) * 0.33 * worn
    c = c * (1 + (along(22, 2, 2, seed, grain)[..., None] - 0.5) * 0.36 * worn)
    c = c * (1 - 0.13 * worn * smooth(0.3, 1, noise(9, 9, 6, seed + 1)))
    wood = np.array([0.50, 0.47, 0.43], np.float32) * (0.72 + 0.5 * along(150, 6, 3, seed + 2, grain)[..., None]) * np.clip(lum(shade), 0.5, 1.15)
    chip = 0.62 * along(60, 5, 4, seed + 3, grain) + 0.38 * noise(7, 7, 4, seed + 4)
    edge = 1 - 0.17 * worn
    return c + (wood - c) * smooth(edge - 0.10, edge - 0.02, chip)


def metal(t, worn, seed, rust=1.0):
    """Dull, each sheet a little different, dark brown rust running down the slope."""
    c = t + (lum(t) * np.array([0.98, 1.0, 0.99], np.float32) - t) * 0.6 * worn
    c = c * (0.94 - 0.1 * worn) * (1 + (along(6, 1, 1, seed, "v")[..., None] - 0.5) * 0.22 * worn)
    c = c * (1 - 0.14 * worn * smooth(0.3, 1, noise(9, 9, 6, seed + 1)))
    brown = np.array([0.36, 0.22, 0.14], np.float32) * (0.7 + 0.6 * noise(40, 24, 4, seed + 2)[..., None])
    run = 0.6 * along(48, 3, 4, seed + 3, "v") + 0.4 * noise(4, 5, 4, seed + 4)
    edge = 1 - 0.22 * worn * rust
    return c + (brown - c) * smooth(edge - 0.16, edge + 0.06, run) * 0.85


def stone(t, worn, seed):
    """A bit darker, with dirt and moss in patches."""
    c = t * (0.88 - 0.12 * worn) * (1 - 0.22 * smooth(0.3, 1, noise(10, 10, 6, seed)))
    moss = np.array([0.30, 0.32, 0.19], np.float32) * (0.6 + 0.8 * lum(t))
    return c + (moss - c) * smooth(1 - 0.22 * worn, 1, noise(7, 7, 7, seed + 1)) * 0.6


def bare(t, worn, seed, grain):
    """Unpainted wood, silvered by the weather."""
    c = t + (lum(t) * np.array([1.12, 1.08, 1.0], np.float32) - t) * 0.7 * worn
    c = c * (1 + (along(22, 2, 2, seed, grain)[..., None] - 0.5) * 0.34)
    return c * (1 - 0.2 * smooth(0.3, 1, noise(10, 6, 6, seed + 1)))


# layer: (clean texture, how many of its tiles across, what weather does to it)
LAYERS = {
    "tin": ("Barn Roof Tin", 2, lambda t: metal(t, 1.0, 10)),
    "red": ("Barn Red", 3, lambda t: paint(t, 1.0, 20, "v")),
    "door": ("Barn Red Batten", 2, lambda t: paint(t, 1.0, 30, "u")),
    "trim": ("Trim White", 2, lambda t: paint(t * [0.97, 0.95, 0.90], 0.9, 40, "u")),
    "house_trim": ("Trim White", 2, lambda t: paint(t * [0.99, 0.97, 0.93], 0.45, 50, "u")),
    "siding": ("Farmhouse White", 2, lambda t: paint(t * [0.99, 0.97, 0.93], 0.5, 60, "u")),
    "house_roof": ("Farmhouse Roof", 2, lambda t: metal(t, 0.6, 70, 0.6)),
    "stone": ("Barn Stone Plinth", 2, lambda t: stone(t, 0.8, 80)),
    "brick": ("Chimney Brick", 2, lambda t: stone(t, 0.35, 90)),
    "planks": ("Coop Planks", 2, lambda t: bare(t, 0.8, 100, "v")),
    "shingle": ("Coop Roof", 2, lambda t: stone(bare(t, 0.8, 110, "v"), 0.4, 111)),
    "wood": ("Barn Timber", 2, lambda t: bare(t, 0.8, 120, "u")),
    "green": ("Shutter Hunter Green", 2, lambda t: paint(t, 0.6, 130, "u")),
    "silo": ("Silo Harvestore Panels", 2, lambda t: metal(t * 0.86 + 0.07, 0.75, 140, 0.45)),
    "asphalt": ("Shingle Slate", 2, lambda t: stone(t, 0.3, 160)),
    "concrete": ("Shed Concrete Base", 2, lambda t: stone(t, 0.45, 170)),
    "log": ("Lodge Log Weathered", 1, lambda t: bare(t, 0.35, 180, "u")),
    "bale": ("Hay Bale Side", 1, lambda t: t),
    "plain": ("Trim White", 2, lambda t: np.ones_like(t) * (0.99 - 0.15 * noise(12, 12, 6, 150)[..., None])),
}
WHITE = (1, 1, 1)
# material: (layer, tint in screen colour, roughness)
LOOKS = {
    "Barn Roof Tin": ("tin", WHITE, 0.62), "Barn Red": ("red", WHITE, 0.9), "Barn Red Batten": ("door", WHITE, 0.9),
    "Barn Stone Plinth": ("stone", WHITE, 0.95), "Barn Timber": ("wood", WHITE, 0.92), "Chrome": ("plain", (0.36, 0.33, 0.31), 0.6),
    "Farmhouse Roof": ("house_roof", WHITE, 0.6), "Farmhouse White": ("siding", WHITE, 0.85), "Clapboard Shadow": ("siding", (0.9, 0.9, 0.88), 0.88),
    "Farmhouse Stone Base": ("stone", WHITE, 0.95), "Porch Boards": ("wood", (1.0, 0.98, 0.95), 0.9), "Shutter Hunter Green": ("green", WHITE, 0.85),
    "Trim White": ("trim", WHITE, 0.88), "Farmhouse Door Red": ("door", WHITE, 0.8), "Gold": ("plain", (0.55, 0.45, 0.25), 0.5), "Bulb Glow": ("plain", (0.85, 0.8, 0.68), 0.5),
    "Chimney Brick": ("brick", WHITE, 0.95), "Chimney Flue": ("plain", (0.56, 0.36, 0.27), 0.95), "Stone Cream": ("plain", (0.68, 0.64, 0.55), 0.95),
    "Charcoal": ("plain", (0.24, 0.24, 0.25), 0.8), "Window Glass": ("plain", (0.24, 0.28, 0.31), 0.1),
    "Coop Roof": ("shingle", WHITE, 0.95), "Coop Planks": ("planks", WHITE, 0.92), "Coop Trim Wood": ("trim", WHITE, 0.9),
    "Coop Timber Skid": ("wood", (0.9, 0.88, 0.85), 0.95), "Coop Nest Wood": ("wood", (1.0, 0.84, 0.74), 0.92), "Coop Interior Dark": ("plain", (0.13, 0.12, 0.11), 0.95),
    "Chicken Wire Steel": ("plain", (0.58, 0.59, 0.58), 0.6), "Silo Foundation": ("plain", (0.6, 0.59, 0.56), 0.95), "Silo Harvestore Panels": ("silo", WHITE, 0.5),
    "Silo Dome White": ("plain", (0.82, 0.81, 0.77), 0.6), "Silo Band": ("plain", (0.6, 0.6, 0.6), 0.6), "Silo Galvanized": ("plain", (0.63, 0.65, 0.65), 0.6),
    "Silo Chute Sheet": ("tin", WHITE, 0.62),
}
ORDER = list(LAYERS)
# town materials: (words in the name, layer, roughness). The colour is taken from the clean texture. First match wins.
LIKE = [
    (("Sign Letter", "Sign Acrylic", "Neon", "Sign Raceway", "Sign Fascia"), "plain", 0.7), (("Shingle Shadow", "Crevice", "Joint", "Chinking", "Tire Wear"), "plain", 0.95),
    (("Cedar Shake", "Weathered Cedar"), "shingle", 0.95), (("Shingle",), "asphalt", 0.97), (("Lodge Roof", "Shed Roof", "Standing Seam"), "house_roof", 0.6),
    (("Log End", "Bale End", "Bale Side", "Twine"), "bale", 0.95), (("Lodge Log", "Gable Logs"), "log", 0.92), (("Brick",), "brick", 0.95),
    (("Siding", "Sage"), "siding", 0.88), (("Stone", "Fieldstone", "Limestone", "Plinth"), "stone", 0.95), (("Concrete", "Gravel", "Foundation", "Cap"), "concrete", 0.95),
    (("Porch Deck", "Oak", "Cedar", "Stoop"), "wood", 0.9), (("Shutter", "Lodge Green"), "green", 0.88), (("Trim", "Dormer"), "trim", 0.88), (("Roll Door",), "tin", 0.65), (("Door", "Engine Red"), "door", 0.85),
]


def like(name):
    return next(((k, rough) for words, k, rough in LIKE if any(w in name for w in words)), ("plain", 0.65))


def glb(path):
    b = path.read_bytes()
    n = struct.unpack("<I", b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]


def read(g, body, i):
    a = g["accessors"][i]
    v, kind = g["bufferViews"][a["bufferView"]], {5126: "<f4", 5125: "<u4", 5123: "<u2"}[a["componentType"]]
    w = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[a["type"]]
    return np.frombuffer(body, kind, a["count"] * w, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, w)


# the clean textures, and how each material lays its texture out
clean, layout = {}, {}
colour = {}
for folder, name in HOUSES:
    g, _ = glb(BUILD / folder / "meshes" / f"{name}.glb")
    for m in g["materials"]:
        pbr = m["pbrMetallicRoughness"]
        colour.setdefault(m["name"], np.array(pbr.get("baseColorFactor", (1, 1, 1, 1))[:3]))
        t = pbr.get("baseColorTexture")
        if not t:
            layout[(name, m["name"])] = (np.array((1, 1)), np.array((0, 0)))
            continue
        tex = g["textures"][t["index"]]
        src = tex.get("source", tex.get("extensions", {}).get("EXT_texture_webp", {}).get("source"))
        clean.setdefault(m["name"], BUILD / folder / "meshes" / g["images"][src]["uri"])
        k = t.get("extensions", {}).get("KHR_texture_transform", {})
        layout[(name, m["name"])] = (np.array(k.get("scale", (1, 1))), np.array(k.get("offset", (0, 0))))

(OUT / "textures").mkdir(parents=True, exist_ok=True)
mean = {}
lin = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
for k, (src, n, wear) in LAYERS.items():
    one = Image.open(clean[src]).convert("RGB").resize((SIZE // n + (SIZE % n > 0), ) * 2, Image.LANCZOS)
    t = np.tile(np.asarray(one, np.float32) / 255, (n, n, 1))[:SIZE, :SIZE]
    done = np.clip(wear(t), 0, 1)
    mean[k] = lin(done).reshape(-1, 3).mean(0)
    Image.fromarray((done * 255).round().astype(np.uint8)).save(OUT / "textures" / f"{k}.jpg", quality=84)

# one mesh per building: position, normal, uv, colour (alpha is roughness) and the layer each corner uses
out, body = {"asset": {"version": "2.0", "generator": "Open Most Days tools/buildings"}, "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"],
             "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "meshes": [], "accessors": [], "bufferViews": []}, bytearray()


def put(a, kind, comp, target, **kw):
    while len(body) % 4:
        body.append(0)
    view = {"buffer": 0, "byteOffset": len(body), "byteLength": a.nbytes, "target": target}
    if target == 34962:
        view["byteStride"] = a.itemsize * a.shape[1]
    out["bufferViews"].append(view)
    body.extend(a.tobytes())
    out["accessors"].append({"bufferView": len(out["bufferViews"]) - 1, "componentType": comp, "count": len(a), "type": kind, **kw})
    return len(out["accessors"]) - 1


def tint_of(mat, layer):
    """The clean material's own colour, faded a little, over the layer's."""
    c = colour[mat] * (lin(np.asarray(Image.open(clean[mat]).convert("RGB").resize((64, 64)), np.float32) / 255).reshape(-1, 3).mean(0) if mat in clean else 1)
    c = c + (float(lum(c.astype(np.float32))[0]) - c) * 0.22
    return np.clip(c / mean[layer], 0, 1)


for _, name in HOUSES:
    if name == "hay-bale":  # only its photos are used: 40 bales of 5,000 triangles are too many
        continue
    g, b = glb(BUILD / f"{name}-slim.glb")
    P, N, U, C, L, I, at = [], [], [], [], [], [], 0
    for p in g["meshes"][0]["primitives"]:
        mat = g["materials"][p["material"]]["name"]
        if mat in LOOKS:
            layer, tint, rough = LOOKS[mat]
            tone = [((v + 0.055) / 1.055) ** 2.4 for v in tint]
        else:
            layer, rough = like(mat)
            tone = tint_of(mat, layer)
        if name == "farmhouse" and mat == "Trim White":
            layer = "house_trim"
        s, o = layout[(name, mat)]
        pos, idx = read(g, b, p["attributes"]["POSITION"]), read(g, b, p["indices"])
        if "TEXCOORD_0" not in p["attributes"]:
            raise SystemExit(f"{name}: {mat} has no texture layout")
        src = LAYERS[layer][0]
        if mat not in LOOKS and mat != src:  # laid out at the size of the texture it borrows
            s, o = next(v for (_, m), v in layout.items() if m == src)
        P.append(pos), N.append(read(g, b, p["attributes"]["NORMAL"]))
        U.append((read(g, b, p["attributes"]["TEXCOORD_0"]) * s + o) / LAYERS[layer][1])
        C.append(np.tile(np.round(np.array([*tone, rough]) * 255).astype(np.uint8), (len(pos), 1)))
        L.append(np.full((len(pos), 1), ORDER.index(layer), "<f4"))
        I.append(idx.astype("<u4") + at)
        at += len(pos)
    P, N, I = np.vstack(P).astype("<f4"), np.vstack(N), np.vstack(I)
    n8 = np.zeros((len(N), 4), np.int8)
    n8[:, :3] = np.round(N * 127)
    prim = {"attributes": {
        "POSITION": put(P, "VEC3", 5126, 34962, min=P.min(0).tolist(), max=P.max(0).tolist()), "NORMAL": put(n8, "VEC3", 5120, 34962, normalized=True),
        "TEXCOORD_0": put(np.vstack(U).astype("<f4"), "VEC2", 5126, 34962), "COLOR_0": put(np.vstack(C), "VEC4", 5121, 34962, normalized=True),
        "_LAYER": put(np.vstack(L), "SCALAR", 5126, 34962)}, "indices": put(I, "SCALAR", 5125, 34963)}
    out["scenes"][0]["nodes"].append(len(out["nodes"]))
    out["nodes"].append({"name": name, "mesh": len(out["meshes"])})
    out["meshes"].append({"name": name, "primitives": [prim]})
    print(name, len(I) // 3, "triangles", at, "corners", P.min(0).round(2), P.max(0).round(2))
while len(body) % 4:
    body.append(0)
out["buffers"] = [{"byteLength": len(body)}]
head = json.dumps(out, separators=(",", ":")).encode()
head += b" " * (-len(head) % 4)
(OUT / "farm.glb").write_bytes(struct.pack("<III", 0x46546C67, 2, 28 + len(head) + len(body)) + struct.pack("<II", len(head), 0x4E4F534A) + head + struct.pack("<II", len(body), 0x004E4942) + bytes(body))
print("LAYERS", ORDER)
