/** The shapes of the butcher shop's goods and the meals made from them: cuts, ribs, a burger, folded hides, wrapped parcels. Made here, but for the raw and cooked meat, the jerky, the hide and the stew, which are Chris's own models (Meshy). No rules in here. */
import { BoxGeometry, BufferAttribute, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Mesh, MeshStandardNodeMaterial, Shape, SphereGeometry, Vector2, type BufferGeometry, type MeshStandardMaterial, type Texture } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Kind } from '../animals/kinds';

const some = (i: number) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5) % 1;
/** Paint a shape one color, with specks of another through it. */
function dyed(g: BufferGeometry, base: number, speck = base, much = 0): BufferGeometry {
  const s = g.index ? g.toNonIndexed() : g, n = s.getAttribute('position').count, c = new Float32Array(n * 3), a = new Color(base), b = new Color(speck), t = new Color();
  for (let i = 0; i < n; i += 3) { t.copy(a).lerp(b, some(i) < much ? 0.75 : 0).multiplyScalar(0.88 + some(i + 9) * 0.2); for (let k = 0; k < 3; k++) t.toArray(c, (i + k) * 3); }
  s.setAttribute('color', new BufferAttribute(c, 3)); s.deleteAttribute('uv');
  return s;
}
const lumpy = (g: BufferGeometry, by: number) => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const k = 1 + (some(Math.round(p.getX(i) * 900) + Math.round(p.getY(i) * 700) * 3 + Math.round(p.getZ(i) * 800) * 7) - 0.5) * by; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
const RED = 0x8c2a26, DEEP = 0x6b1c1c, PINK = 0xc77a68, FAT = 0xe6cdb4, BONE = 0xe9dcc0, FOAM = 0xe8e6df;
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new BoxGeometry(w, h, d).translate(x, y, z);
const together = (all: BufferGeometry[]) => mergeGeometries(all)!;

/** Hanging or lying loose, 1 m high, 0.8 wide: the outline of a hide, legs and all, a little wavy. */
function pelt(): BufferGeometry {
  const s = new Shape(([[0.08, 0.5], [0.13, 0.37], [0.38, 0.47], [0.42, 0.38], [0.27, 0.2], [0.24, 0], [0.29, -0.2], [0.41, -0.42], [0.33, -0.48], [0.14, -0.34], [0.03, -0.5]] as [number, number][]).flatMap((p) => [p]).map(([x, y]) => new Vector2(x, y)).concat(([[0.03, -0.5], [0.14, -0.34], [0.33, -0.48], [0.41, -0.42], [0.29, -0.2], [0.24, 0], [0.27, 0.2], [0.42, 0.38], [0.38, 0.47], [0.13, 0.37], [0.08, 0.5]] as [number, number][]).map(([x, y]) => new Vector2(-x, y))));
  const g = new ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), p = g.getAttribute('position'), uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) { uv.setXY(i, 0.22 + p.getX(i) * 0.3, 0.3 + p.getY(i) * 0.3); p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 7 + p.getY(i) * 3) * 0.035); }
  g.computeVertexNormals();
  return g;
}
/** A hide folded twice, 1 m wide, lying on 0. */
function folded(): BufferGeometry {
  const layers = [0, 1, 2].map((i) => { const g = new CylinderGeometry(0.5, 0.52, 0.055, 14, 1).scale(1 - i * 0.06, 1, 0.68 - i * 0.05).rotateY(i * 0.35 - 0.3).translate(i * 0.02, 0.03 + i * 0.05, 0), uv = g.getAttribute('uv'), p = g.getAttribute('position'); for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.24 + p.getX(k) * 0.2, 0.3 + p.getZ(k) * 0.2 + p.getY(k)); return g; });
  return together(layers);
}
/** A cotton game bag, 1 m from its knot to its bottom, hanging from 0. */
const bag = () => { const g = new LatheGeometry(([[0.002, 0], [0.02, -0.02], [0.035, -0.06], [0.018, -0.09], [0.06, -0.14], [0.115, -0.28], [0.14, -0.45], [0.165, -0.65], [0.165, -0.8], [0.12, -0.94], [0.05, -0.995], [0, -1]] as [number, number][]).map(([a, b]) => new Vector2(a, b)).reverse(), 28), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(a * 5 + y * 6) + 0.04 * Math.sin(a * 3 - y * 13); p.setXYZ(i, x * k, y, z * k); } g.computeVertexNormals(); return g; };

/** What is left on the table once the hide is off, 1 m long, lying on its side: thick at the haunch, ribs along the middle, with fat over the back and in fine streaks. */
function carcass(): BufferGeometry {
  const g = new SphereGeometry(1, 72, 36).rotateZ(Math.PI / 2), p = g.getAttribute('position'), c = new Float32Array(p.count * 3), red = new Color(0x7d2823), fat = new Color(FAT), t = new Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ribs = Math.max(0, 1 - ((x - 0.12) / 0.45) ** 2), thick = 0.8 + 0.3 * Math.exp(-(((x + 0.5) / 0.28) ** 2)) - 0.25 * Math.max(0, x - 0.5), wave = Math.sin(x * 46) * ribs;
    p.setXYZ(i, x * 0.5, Math.max(-0.045, y * 0.115 * thick + (y > 0 ? wave * 0.004 : 0)), z * 0.18 * thick + 0.02 * Math.sin(x * 3));
    const streak = Math.max(0, Math.sin(x * 9 + z * 21 + Math.sin(x * 17 + y * 5) * 1.4) - 0.72) * 1.6, back = Math.min(1, Math.max(0, -z - 0.45 + 0.12 * Math.sin(x * 11)) * 2.4);
    t.copy(red).lerp(fat, Math.min(0.85, streak + back + ribs * Math.max(0, wave) * 0.35)).toArray(c, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
  return g;
}

/** One hide's color over the leather picture, raw and dried. */
export const FUR: Record<Kind, [number, number, number]> = { deer: [1.5, 1.3, 1.05], rabbit: [2.1, 2.15, 2.2], boar: [0.62, 0.62, 0.62], bear: [0.5, 0.39, 0.3] };
export type Look = { geometry: BufferGeometry; material: MeshStandardNodeMaterial };
export type Meats = Record<'backstrap' | 'meat' | 'ground' | 'ribs' | 'belly' | 'rabbit' | 'ribplate' | 'burger' | 'stew' | 'jerky' | 'parcel' | 'bag' | 'bones' | 'side' | 'bluegillfillet' | 'pikefillet', Look> & { pelt: BufferGeometry; folded: BufferGeometry; fur(k: Kind, dry: boolean): MeshStandardNodeMaterial };

export async function loadMeats(): Promise<Meats> {
  const load = async (f: string) => { const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/${f}.glb`); scene.updateMatrixWorld(true); const m = scene.getObjectByProperty('isMesh', true) as Mesh; return { geometry: m.geometry.clone().applyMatrix4(m.matrixWorld).center(), map: (m.material as MeshStandardMaterial).map }; };
  const [hide, stew, bones, jerky] = await Promise.all(['hunting/hide', 'market/stew', 'market/bones', 'market/jerky'].map(load));
  jerky.geometry.computeBoundingBox(); { const { min, max } = jerky.geometry.boundingBox!, k = 1 / (max.x - min.x); jerky.geometry.scale(k, k, k); } // 1 m long, along x
  const wet = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.42 }), dull = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 }), pic = (map: Texture | null, roughness: number) => new MeshStandardNodeMaterial({ map, roughness });
  const look = (all: BufferGeometry[], material = wet): Look => ({ geometry: together(all), material });
  const tray = (w: number, d: number) => dyed(box(w, 0.014, d, 0, 0.007, 0), FOAM);
  /** Two fillets side by side on a tray, thick at the head end and thin at the tail, with the dark line down the middle. */
  const fillets = (w: number, d: number, half: number, across: number) => [tray(w, d), ...[-1, 1].flatMap((e) => {
    const g = new SphereGeometry(1, 18, 10), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 0.72 - 0.28 * x; p.setXYZ(i, x * half, 0.02 + p.getY(i) * 0.015 * k, p.getZ(i) * across * k * 1.25 + e * d * 0.235); }
    g.computeVertexNormals();
    return [dyed(g, 0xdb9d86, 0xecc9b6, 0.4), dyed(box(half * 1.1, 0.002, 0.003, -half * 0.1, 0.0305, e * d * 0.235), 0xc48a76)];
  })];
  const rack = (meat: number, y: number) => [dyed(lumpy(new BoxGeometry(0.26, 0.026, 0.15, 6, 1, 3).translate(0, y, 0), 0.05), meat, FAT, 0.16), ...Array.from({ length: 7 }, (_, i) => dyed(new CylinderGeometry(0.0085, 0.0085, 0.185, 6).rotateX(Math.PI / 2).translate(-0.108 + i * 0.036, y + 0.012, 0.004), BONE))];
  const parcel = () => [dyed(lumpy(new BoxGeometry(0.2, 0.075, 0.13, 3, 2, 3).translate(0, 0.04, 0), 0.06), 0xe4d8c0), dyed(box(0.206, 0.082, 0.004, 0, 0.041, 0), 0x9a6b3c), dyed(box(0.004, 0.082, 0.136, 0, 0.041, 0), 0x9a6b3c)];
  return {
    backstrap: look([tray(0.3, 0.11), dyed(lumpy(new SphereGeometry(1, 12, 8).scale(0.135, 0.03, 0.04).translate(0, 0.036, 0), 0.05), DEEP, RED, 0.3)]),
    meat: look([tray(0.17, 0.14), ...Array.from({ length: 9 }, (_, i) => dyed(lumpy(new IcosahedronGeometry(0.027, 0), 0.5).rotateY(i * 1.9).translate(-0.05 + (i % 3) * 0.05, 0.034 + (i % 2) * 0.01, -0.038 + Math.floor(i / 3) * 0.038), RED, PINK, 0.25))]),
    ground: look([tray(0.18, 0.14), dyed(lumpy(new SphereGeometry(1, 14, 8).scale(0.075, 0.042, 0.055).translate(0, 0.03, 0), 0.16), 0xa5443a, 0xe0b3a0, 0.3)]),
    ribs: look([...rack(0x9c3a33, 0.016)]),
    belly: look([0, 1, 2, 3, 4].map((i) => dyed(new BoxGeometry(0.22 - i * 0.003, 0.012, 0.13 - i * 0.002, 3, 1, 2).translate(0, 0.007 + i * 0.0115, 0), i % 2 ? PINK : FAT, i % 2 ? FAT : PINK, 0.12))),
    rabbit: look([...parcel(), dyed(box(0.06, 0.002, 0.04, 0.06, 0.081, 0.03), 0xf6f2e6)], dull),
    parcel: look(parcel(), dull),
    ribplate: look([dyed(new CylinderGeometry(0.115, 0.08, 0.014, 18).translate(0, 0.007, 0), 0xcfc8b8), ...rack(0x5a2614, 0.03).map((g) => g.scale(0.68, 1, 0.75))]),
    burger: look([dyed(new CylinderGeometry(0.056, 0.05, 0.022, 14).translate(0, 0.011, 0), 0xb97a3d), dyed(lumpy(new CylinderGeometry(0.066, 0.066, 0.006, 11).translate(0, 0.025, 0), 0.2), 0x6f9a3a), dyed(lumpy(new CylinderGeometry(0.06, 0.06, 0.02, 14).translate(0, 0.038, 0), 0.06), 0x4a2617), dyed(new SphereGeometry(0.058, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.68, 1).translate(0, 0.048, 0), 0xb06c30, 0xf0dcae, 0.07)], dull),
    side: look([carcass()]),
    bluegillfillet: look(fillets(0.21, 0.145, 0.088, 0.036)), pikefillet: look(fillets(0.31, 0.155, 0.135, 0.038)),
    bag: { geometry: bag(), material: new MeshStandardNodeMaterial({ color: 0xd8ceb8, roughness: 0.95, side: DoubleSide }) },
    stew: { geometry: stew.geometry, material: pic(stew.map, 0.45) }, bones: { geometry: bones.geometry, material: pic(bones.map, 0.85) },
    jerky: { geometry: jerky.geometry, material: pic(jerky.map, 0.6) },
    pelt: pelt(), folded: folded(),
    fur: (k, dry) => { const c = new Color(...FUR[k]); return new MeshStandardNodeMaterial({ map: hide.map, color: dry ? c.lerp(new Color(1.75, 1.45, 1.05), 0.55) : c, roughness: dry ? 0.8 : 0.95, side: DoubleSide }); },
  };
}
