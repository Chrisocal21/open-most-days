/**
 * Draws the corn: three stalks to a bed, in three sizes as they grow, with every ear its own piece so it can be picked.
 * Chris's own models, made with Meshy, put together by tools/garden/corn.mjs. The garden's leaf material does the wind and the light.
 */
import { BufferAttribute, BufferGeometry, InstancedBufferGeometry, Mesh, MeshStandardNodeMaterial, Vector3, type InstancedBufferAttribute, type Material, type MeshStandardMaterial, type Node } from 'three/webgpu';
import { attribute, vec4 } from 'three/tsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EARS, MOST_BEDS, STALKS, ripeness, sizeOf, type Bed, type CropId, type Plant } from './garden';
import { flush, hash, stream, type Hanging } from './gardenView';

/** Heights: just up, and full grown. Beyond the first distance ears lose their silk; beyond the second, corn casts no shadow (m). */
const SPROUT = 0.07, TALL = 2.15, SILK = 5, SHADOW = 6;
/** Beyond this every plant in the ground is drawn with a few big leaves instead of many small ones, and corn ears are left out past the other (m). */
export const THIN = 9.5;
const EARLESS = 16;
/** Beyond this there are fewer plants to a bed, each a little bigger: the field is too big to draw every one (m). */
export const SPARSE = 26;
/** How many triangles each of those keeps. */
export const KEEP = { corn: 84, root: 48, green: 36 };
const MOST = MOST_BEDS * STALKS;

/** One ear, carrot, potato, onion, lettuce or strawberry in the hand, 1 m along x. */
export type Cob = { geometry: BufferGeometry; material: Material };
/** What lies loose in baskets and on the stand. Tomatoes have their own shape. */
export type Loose = Record<Exclude<CropId, 'tomato'>, Cob>;
export type Part = { g: InstancedBufferGeometry; m: Mesh; a: InstancedBufferAttribute; b: InstancedBufferAttribute };

/** The biggest `keep` triangles of a shape, each spread to cover for the ones left out. */
function thinned(from: BufferGeometry, keep: number): BufferGeometry {
  const g = from.index ? from.toNonIndexed() : from.clone(), p = g.getAttribute('position'), n = p.count / 3, a = new Vector3(), b = new Vector3(), c = new Vector3(), m = new Vector3();
  const size = Array.from({ length: n }, (_, i) => { a.fromBufferAttribute(p, i * 3); b.fromBufferAttribute(p, i * 3 + 1).sub(a); c.fromBufferAttribute(p, i * 3 + 2).sub(a); return b.cross(c).length(); });
  const best = size.map((_, i) => i).sort((i, j) => size[j] - size[i]).slice(0, keep), sum = (l: number[]) => l.reduce((s, i) => s + size[i], 0), wide = Math.min(1.7, Math.sqrt(sum([...size.keys()]) / sum(best)));
  const out = new BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const old = g.getAttribute(k), list = new (old.array.constructor as Float32ArrayConstructor)(best.length * 3 * old.itemSize);
    best.forEach((t, i) => { for (let v = 0; v < 3; v++) for (let d = 0; d < old.itemSize; d++) list[(i * 3 + v) * old.itemSize + d] = old.array[(t * 3 + v) * old.itemSize + d]; });
    out.setAttribute(k, new BufferAttribute(list, old.itemSize, old.normalized));
  }
  const q = out.getAttribute('position');
  for (let i = 0; i < best.length; i++) {
    m.set(0, 0, 0); for (let v = 0; v < 3; v++) m.add(a.fromBufferAttribute(q, i * 3 + v)); m.divideScalar(3);
    for (let v = 0; v < 3; v++) { a.fromBufferAttribute(q, i * 3 + v).sub(m).multiplyScalar(wide).add(m); q.setXYZ(i * 3 + v, a.x, Math.max(0, a.y), a.z); }
  }
  return out;
}

/** The named pieces of a plant file: many at once in the leaf material, or one loose thing for the hand. */
export async function openPieces(url: string, leaf: Material) {
  const { scene } = await new GLTFLoader().loadAsync(url), find = (n: string) => { const o = scene.getObjectByName(n) as Mesh | undefined; if (!o?.isMesh) throw new Error(`${url} has no ${n}`); return o; };
  const part = (name: string, near: boolean, most: number, keep = 0): Part => {
    const from = keep ? thinned(find(name).geometry, keep) : find(name).geometry, g = new InstancedBufferGeometry(), n = from.getAttribute('normal'), wide = new Float32Array(n.count * 4);
    for (let i = 0; i < n.count; i++) wide.set([n.getX(i), n.getY(i), n.getZ(i), 0], i * 4);
    g.setAttribute('position', from.getAttribute('position')); g.setAttribute('normal', new BufferAttribute(wide, 4)); g.setAttribute('color', from.getAttribute('color'));
    if (from.index) g.setIndex(from.index);
    g.instanceCount = 0;
    const m = new Mesh(g, leaf);
    m.castShadow = near;
    return { g, m, a: stream(g, 'at', most), b: stream(g, 'how', most) };
  };
  const loose = (name: string): Cob => {
    const seen = find(name), geometry = seen.geometry.clone(), old = seen.material as MeshStandardMaterial;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!, long = max.x - min.x;
    geometry.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, -(min.z + max.z) / 2).scale(1 / long, 1 / long, 1 / long);
    if (!old.map) { // coloured by its corners, as the leaves are
      const paint = attribute('color', 'vec4') as Node<'vec4'>, material = new MeshStandardNodeMaterial({ roughness: 0.55, metalness: 0, side: 2 });
      material.colorNode = vec4(paint.xyz.mul(paint.xyz), 1);
      return { geometry, material };
    }
    old.map.anisotropy = 4;
    return { geometry, material: new MeshStandardNodeMaterial({ map: old.map, roughness: 0.62, metalness: 0 }) };
  };
  return { scene, find, part, loose };
}
/** Add one to a part: where, which way it faces, how big, when it was last shaken, whether it is lit up, and how ripe it is. */
export const put = (p: Part, x: number, y: number, z: number, turn: number, size: number, hit: number, glow: number, ripe: number) => { const i = p.g.instanceCount++; p.a.setXYZW(i, x, y, z, turn); p.b.setXYZW(i, size, hit, glow, ripe); };
export const finish = (all: Part[]) => { for (const p of all) { flush(p.a, p.g.instanceCount); flush(p.b, p.g.instanceCount); p.m.visible = p.g.instanceCount > 0; } };

export async function createCornView(url: string, leaf: Material) {
  const { find, part: piece, loose } = await openPieces(url, leaf), part = (name: string, near: boolean, keep = 0) => piece(name, near, MOST, keep);
  const tops = ['young', 'half', 'ripe'].map((n) => { const p = find(n).geometry; p.computeBoundingBox(); return { high: p.boundingBox!.max.y, parts: [part(n, true), part(n, false), part(n, false, KEEP.corn)] }; });
  const ears = Array.from({ length: EARS }, (_, i) => {
    const g = find(`earFar${i}`).geometry; g.computeBoundingBox();
    const box = g.boundingBox!, mid = box.getCenter(new Vector3());
    return { mid, foot: new Vector3(mid.x * 0.2, box.min.y, mid.z * 0.2), parts: [part(`ear${i}`, true), part(`earFar${i}`, false)] };
  });
  const all = [...tops, ...ears].flatMap((t) => t.parts);
  return {
    cob: loose('cob'), meshes: all.map((p) => p.m),
    begin() { for (const p of all) p.g.instanceCount = 0; },
    /** One bed's corn, rooted at height `root`. Ears near enough to pick are added to `hanging`; `lit` is the one under the crosshair. */
    add(b: Bed, p: Plant, mx: number, root: number, mz: number, eye: Vector3, hit: number, lit: Hanging | null, hanging: Hanging[]) {
      const size = sizeOf(p);
      const sparse = Math.hypot(mx - eye.x, mz - eye.z) > SPARSE;
      for (let i = 0; i < STALKS; i++) {
        if (sparse && i === 1) continue;
        const r = (k: number) => hash(b.x, b.z, i * 7 + k), x = mx + (i - (STALKS - 1) / 2) / STALKS + (r(1) - 0.5) * 0.1, z = mz + (r(2) - 0.5) * 0.12, turn = r(3) * 6.283;
        const high = (SPROUT + (TALL - SPROUT) * size) * (0.9 + 0.18 * r(4)), top = tops[high < 0.6 ? 0 : high < 1.65 ? 1 : 2], s = high / top.high, away = Math.hypot(x - eye.x, z - eye.z), far = away > THIN ? 2 : Number(away > SHADOW);
        put(top.parts[far], x, root, z, turn, s, hit, 0, 1);
        if (top !== tops[2] || away > EARLESS) continue;
        const c = Math.cos(turn), k = Math.sin(turn);
        ears.forEach((e, j) => {
          const spot = i * EARS + j, ripe = ripeness(p, spot);
          if (ripe <= 0) return;
          // it swells out from where it joins the stalk
          const g = 0.3 + 0.7 * Math.min(1, ripe / 0.7), from = e.foot, fx = from.x * s * (1 - g), fz = from.z * s * (1 - g), at = (q: Vector3, w: number): [number, number, number] => [x + (q.x * c + q.z * k) * w, root + q.y * w, z + (q.z * c - q.x * k) * w];
          const aim = at(e.mid, s), glow = Number(lit?.bed === b && lit.spot === spot);
          put(e.parts[Number(away > SILK)], x + fx * c + fz * k, root + from.y * s * (1 - g), z + fz * c - fx * k, turn, s * g, hit, glow, ripe);
          if (Math.hypot(aim[0] - eye.x, aim[1] - eye.y, aim[2] - eye.z) < 4) hanging.push({ bed: b, spot, x: aim[0], y: aim[1], z: aim[2], r: 0.1 * s, ripe });
        });
      }
    },
    end() { finish(all); },
  };
}
