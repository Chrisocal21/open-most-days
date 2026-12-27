/**
 * Makes game/public/assets/garden/greens.glb: onions, lettuce and strawberries, grown by WeedsJS (maxliebscher, MIT, commit 0fb4aa2, licenses/weedsjs-LICENSE.txt).
 *
 *     node greens.mjs <WeedsJS/src/geometry.js, somewhere that can find three> <folder to write to>
 *
 * Colours are kept one per corner, as square roots, the way the garden's leaf material wants them. Onion bulbs and strawberries are their own pieces, so they can be
 * picked one at a time. The scene's extras say where each strawberry hangs on its plant: x, y, z and how big.
 */
import { pathToFileURL } from 'node:url';
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptSimplifier } from 'meshoptimizer';
const [, , src, O] = process.argv, { createPlantGeometry } = await import(pathToFileURL(src));
const STEM = 0, LEAF = 1, BULB = 2, FRUIT = 4;
const out = new Document(), buf = out.createBuffer(), scene = out.createScene(), plain = out.createMaterial('plant');
const acc = (a, t, n = false) => out.createAccessor().setArray(a).setType(t).setNormalized(n).setBuffer(buf);
await MeshoptSimplifier.ready;

/** The triangles of these organs, as [x, y, z, nx, ny, nz, r, g, b] corners. */
function triangles(kind, lod, organs, more = {}) {
  const g = createPlantGeometry(kind, { lod, variant: 0, growth: 1, maturity: 0, ...more }), { position: p, normal: n, color: c, organ } = g.attributes, tris = [], at = (i) => (g.index ? g.index.getX(i) : i);
  for (let i = 0; i < (g.index ? g.index.count : p.count); i += 3) {
    const t = [at(i), at(i + 1), at(i + 2)], o = Math.round(organ.getX(t[0]));
    if (organs.includes(o)) tris.push(Object.assign(t.map((v) => [p.getX(v), p.getY(v), p.getZ(v), n.getX(v), n.getY(v), n.getZ(v), c.getX(v), c.getY(v), c.getZ(v)]), { organ: o }));
  }
  return tris;
}
/** Joined-up pieces. */
function pieces(tris) {
  const up = new Map(), key = (v) => v.slice(0, 3).map((q) => q.toFixed(4)).join(), root = (k) => { while (up.get(k) !== k) k = up.get(k); return k; };
  for (const t of tris) for (const v of t) { const k = key(v), a = key(t[0]); if (!up.has(k)) up.set(k, k); if (!up.has(a)) up.set(a, a); up.set(root(k), root(a)); }
  const found = new Map();
  for (const t of tris) { const r = root(key(t[0])); if (!found.has(r)) found.set(r, []); found.get(r).push(t); }
  return [...found.values()];
}
const box = (tris) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const t of tris) for (const v of t) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); } return { mid: lo.map((l, k) => (l + hi[k]) / 2), half: lo.map((l, k) => (hi[k] - l) / 2) }; };
/** Far away: one leaf triangle in `n`, each big enough to stand in for the rest. */
const thin = (tris, n, wide) => tris.filter((_, i) => i % n === 0).map((t) => { const m = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3); return t.map((v) => [...v.slice(0, 3).map((q, k) => m[k] + (q - m[k]) * wide), ...v.slice(3)]); });

function save(name, tris, ratio = 1) {
  const seen = new Map(), P = [], N = [], C = []; let I = [];
  for (const t of tris) for (const v of t) {
    const c = v.slice(6).map((q) => Math.round(Math.sqrt(Math.max(0, Math.min(1, q))) * 255)), k = [...v.slice(0, 3).map((q) => q.toFixed(4)), ...v.slice(3, 6).map((q) => q.toFixed(1)), ...c].join();
    if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(...v.slice(0, 3)); N.push(...v.slice(3, 6)); C.push(...c, 255); }
    I.push(seen.get(k));
  }
  if (ratio < 1) I = [...MeshoptSimplifier.simplify(new Uint32Array(I), new Float32Array(P), 3, Math.floor((I.length * ratio) / 3) * 3, 0.2)[0]];
  const used = [...new Set(I)], to = new Map(used.map((u, i) => [u, i])), take = (a, n) => used.flatMap((u) => a.slice(u * n, u * n + n));
  const p = out.createPrimitive().setMaterial(plain).setIndices(acc(new Uint16Array(I.map((i) => to.get(i))), 'SCALAR')).setAttribute('POSITION', acc(new Float32Array(take(P, 3)), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(take(N, 3)), 'VEC3')).setAttribute('COLOR_0', acc(new Uint8Array(take(C, 4)), 'VEC4', true));
  scene.addChild(out.createNode(name).setMesh(out.createMesh(name).addPrimitive(p)));
  const b = box(tris); console.log(name, I.length / 3, 'triangles, middle', b.mid.map((q) => q.toFixed(3)).join(), 'half', b.half.map((q) => q.toFixed(3)).join());
}

save('onion', triangles('onion', 'mid', [STEM, LEAF])); save('onionFar', thin(triangles('onion', 'far', [STEM, LEAF]), 2, 1.5));
save('bulb', triangles('onion', 'mid', [BULB], { underground: true }));
save('onionLoose', triangles('onion', 'near', [BULB], { underground: true }));
const head = (lod) => triangles('lettuce', lod, [STEM, LEAF, 9]);
save('lettuce', head('mid')); save('lettuceFar', head('far'), 0.4); save('lettuceLoose', head('mid'));
const leaves = (lod) => triangles('strawberry', lod, [STEM, LEAF]);
save('strawberry', leaves('mid')); save('strawberryFar', thin(leaves('mid').filter((t) => t.organ === LEAF), 3, 1.75));
/** Each berry with its green cap. The middle and size are the red part's. */
const berries = (lod) => {
  const all = pieces(triangles('strawberry', lod, [FRUIT], { maturity: 1, fruit: 1 })), caps = all.filter((t) => t.length <= 60), off = (a, b) => Math.hypot(...box(a).mid.map((q, k) => q - box(b).mid[k]));
  return all.filter((t) => t.length > 60).map((t) => ({ at: box(t), tris: [...t, ...caps.reduce((m, c) => (off(c, t) < off(m, t) ? c : m))] }));
};
/** One berry around its own middle, 1 m long. */
const lone = ({ at, tris }, tint = (c) => c) => tris.map((t) => t.map((v) => [...v.slice(0, 3).map((q, k) => (q - at.mid[k]) / Math.max(...at.half) / 2), ...v.slice(3, 6), ...tint(v.slice(6))]));
const spots = berries('mid').map(({ at }) => [...at.mid, Math.max(...at.half) * 2].map((q) => +q.toFixed(4)));
save('berry', lone(berries('mid')[0])); save('berryGreen', lone(berries('mid')[0], ([r, g, b]) => (r > g ? [0.42, 0.5, 0.2] : [r, g, b]))); save('berryLoose', lone(berries('near')[0]));
scene.setExtras({ spots });
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(`${O}/greens.glb`, out);
