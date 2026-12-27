/**
 * Bakes the tomato plant to one small file, so the game does not need the plant library.
 * The plant is grown by WeedsJS (maxliebscher, MIT, commit 0fb4aa2, licenses/weedsjs-LICENSE.txt).
 *
 *     node tools/garden/tomato.mjs <WeedsJS/src/geometry.js, somewhere that can find three> <out.bin>
 *
 * File: length of the JSON (u32), the JSON, then the numbers. Positions are 1/16384 m steps. The tomatoes are left off the plants:
 * the JSON says where each one hangs, and one tomato is kept as its own shape so the game can hang, colour and pick them one by one.
 */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const [, , src, out] = process.argv;
const { createPlantGeometry } = await import(pathToFileURL(src));
const LEAF = 1, FLOWER = 3, FRUIT = 4, STEP = 16384;
/** How grown the plant is, how ripe (only flowers and leaf colour care), and which shapes to keep. */
const STAGES = [
  { growth: 0.07, maturity: 0, variants: [0] },
  { growth: 0.16, maturity: 0, variants: [0] },
  { growth: 0.32, maturity: 0, variants: [0, 2] },
  { growth: 0.55, maturity: 0, variants: [0, 2] },
  { growth: 1, maturity: 0.34, variants: [0, 2] },
];
const blobs = [];
let size = 0;
const put = (a) => { const at = size, b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (b.length % 4)) % 4; blobs.push(b, Buffer.alloc(pad)); size += b.length + pad; return at; };

/** The triangles `keep` picks, as [x, y, z, nx, ny, nz, r, g, b] corners. */
function triangles(g, keep) {
  const { position: p, normal: n, color: c, organ } = g.attributes, tris = [], count = g.index ? g.index.count : p.count, at = (i) => (g.index ? g.index.getX(i) : i);
  for (let i = 0; i < count; i += 3) {
    const t = [at(i), at(i + 1), at(i + 2)], o = Math.round(organ.getX(t[0]));
    if (keep(o)) tris.push(Object.assign(t.map((v) => [p.getX(v), p.getY(v), p.getZ(v), n.getX(v), n.getY(v), n.getZ(v), c.getX(v), c.getY(v), c.getZ(v)]), { organ: o }));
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

function save(tris) {
  const seen = new Map(), pos = [], nor = [], col = [], index = [];
  for (const t of tris) for (const v of t) {
    const row = [...v.slice(0, 3).map((q) => Math.round(q * STEP)), 0, ...v.slice(3, 6).map((q) => Math.round(Math.max(-1, Math.min(1, q)) * 127)), 0, ...v.slice(6, 9).map((q) => Math.round(Math.sqrt(Math.max(0, Math.min(1, q))) * 255)), v[9] ?? 0], k = row.join();
    if (!seen.has(k)) { seen.set(k, pos.length / 4); pos.push(...row.slice(0, 4)); nor.push(...row.slice(4, 8)); col.push(...row.slice(8)); }
    index.push(seen.get(k));
  }
  return { verts: pos.length / 4, tris: index.length / 3, pos: put(new Int16Array(pos)), nor: put(new Int8Array(nor)), col: put(new Uint8Array(col)), index: put(new Uint16Array(index)) };
}
/** Far away: a third of the leaves, each big enough to stand in for three. */
function thin(tris) {
  let n = 0;
  return tris.filter((t) => t.organ !== LEAF || n++ % 3 === 0).map((t) => {
    if (t.organ !== LEAF) return t;
    const m = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3);
    return Object.assign(t.map((v) => [...v.slice(0, 3).map((q, k) => m[k] + (q - m[k]) * 1.75), ...v.slice(3)]), { organ: LEAF });
  });
}

const head = { step: STEP, stages: [], fruit: [] };
for (const s of STAGES) for (const variant of s.variants) {
  const grow = (lod, more = {}) => createPlantGeometry('tomato', { lod, variant, growth: s.growth, maturity: s.maturity, ...more });
  const plant = (o) => o !== FRUIT, near = triangles(grow('near'), plant), mid = triangles(grow('mid'), plant), far = thin(triangles(grow('far'), plant));
  const spots = s.growth < 1 ? [] : pieces(triangles(grow('mid', { maturity: 1, fruit: 1 }), (o) => o === FRUIT)).map((t) => { const b = box(t); return [...b.mid, (b.half[0] + b.half[2]) / 2].map((q) => +q.toFixed(4)); });
  const b = box(mid);
  const row = { growth: s.growth, bloom: near.some((t) => t.organ === FLOWER), variant, top: +(b.mid[1] + b.half[1]).toFixed(3), spots, lods: [save(mid), save(far)] };
  head.stages.push(row);
  console.log(s.growth, s.maturity, 'variant', variant, 'top', row.top, 'triangles', row.lods.map((l) => l.tris).join(' / '), 'tomatoes', spots.length, 'flowers', row.bloom);
}
for (const lod of ['near', 'mid']) { // one tomato, 1 m across, hanging from its stalk: the skin is marked so the game can ripen it
  const all = pieces(triangles(createPlantGeometry('tomato', { lod, variant: 0, growth: 1, maturity: 1, fruit: 1 }), (o) => o === FRUIT)), t = all[4], b = box(t), r = (b.half[0] + b.half[2]) / 2;
  const s = save(t.map((c) => c.map((v) => [...v.slice(0, 3).map((q, k) => (q - b.mid[k]) / r / 2), ...v.slice(3), v[6] > v[7] * 1.2 ? 255 : 0])));
  head.fruit.push(s);
  console.log('tomato', lod, s.tris, 'red corners', t.flat().filter((v) => v[6] > v[7] * 1.2).length, 'of', t.length * 3, t[0][0].slice(6), t.at(-1)[0].slice(6));
}
let json = Buffer.from(JSON.stringify(head));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
const n = Buffer.alloc(4);
n.writeUInt32LE(json.length);
writeFileSync(out, Buffer.concat([n, json, ...blobs]));
console.log(out, ((size + json.length) / 1024).toFixed(0), 'KB');
