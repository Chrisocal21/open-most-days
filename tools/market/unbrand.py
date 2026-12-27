"""Paints out the lettering on the butcher's overalls: python unbrand.py <PERSON_M_Overalls.glb from Project Baja> <picture to write>
The skin of the model is in hundreds of scraps, so each spot is found by where it is on his body, not where it is in the picture."""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

b = open(sys.argv[1], 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
j, start = json.loads(b[20:20 + n]), 28 + n
KIND, WIDE = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}, {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}
def read(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype(KIND[a['componentType']]); w = WIDE[a['type']]
    at, step = start + v.get('byteOffset', 0) + a.get('byteOffset', 0), v.get('byteStride') or t.itemsize * w
    return np.array([np.frombuffer(b, t, w, at + k * step) for k in range(a['count'])])
p = j['meshes'][0]['primitives'][0]
pos, uv, idx = read(p['attributes']['POSITION']), read(p['attributes']['TEXCOORD_0']).astype(float), read(p['indices']).reshape(-1, 3)
m = j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']; t = j['textures'][m]
v = j['bufferViews'][j['images'][t.get('source', t.get('extensions', {}).get('EXT_texture_webp', {}).get('source'))]['bufferView']]
im = Image.open(io.BytesIO(b[start + v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB'); W, H = im.size
rgb = np.asarray(im).astype(float); hi, lo = rgb.max(2), rgb.min(2); pale = (hi > 62) & ((hi - lo) / np.maximum(hi, 1) < 0.24)
print('size', pos.min(0), pos.max(0), W, H)
bad = np.zeros((H, W), bool)
for tri in idx:
    P, T = pos[tri], uv[tri] * [W, H]
    c = P.mean(0)
    leg, tag = 0.12 < c[1] < 0.93, 0.93 <= c[1] < 1.16 and abs(c[0]) < 0.17 and c[2] > 0
    if not (leg or tag): continue
    x0, y0 = np.floor(T.min(0)).astype(int) - 1; x1, y1 = np.ceil(T.max(0)).astype(int) + 1
    X, Y = np.meshgrid(np.arange(max(0, x0), min(W, x1 + 1)), np.arange(max(0, y0), min(H, y1 + 1)))
    a, q, r = T; d = (q[1] - r[1]) * (a[0] - r[0]) + (r[0] - q[0]) * (a[1] - r[1])
    if abs(d) < 1e-9: continue
    u = ((q[1] - r[1]) * (X + .5 - r[0]) + (r[0] - q[0]) * (Y + .5 - r[1])) / d; w = ((r[1] - a[1]) * (X + .5 - r[0]) + (a[0] - r[0]) * (Y + .5 - r[1])) / d
    inside = (u > -.15) & (w > -.15) & (u + w < 1.15)
    bad[Y[inside], X[inside]] |= (pale[Y[inside], X[inside]] if leg else hi[Y[inside], X[inside]] > 58)
wide = np.asarray(Image.fromarray((bad * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
cloth = np.array([33., 33., 36.]); noise = np.random.default_rng(1).normal(0, 3, (H, W, 1))
skin = (hi - lo) / np.maximum(hi, 1) > 0.34
wide &= ~(skin & (hi > 90)) | bad
rgb[wide] = (cloth + noise)[wide]
Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).save(sys.argv[2])
print('painted', int(wide.sum()), 'spots of', W * H)
