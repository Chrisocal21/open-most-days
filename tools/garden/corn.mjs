/**
 * Makes game/public/assets/garden/corn.glb from Chris's Meshy corn: node corn.mjs <folder of downloads> <folder to write to>
 * The plants are flat colours, so their 2048 pictures become one colour per corner. The ears come off the ripe plant as their own pieces.
 */
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress, prune, dedup, weld, unpartition } from '@gltf-transform/functions'; import sharp from 'sharp';
const [, , A, O] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS), out = new Document(), buf = out.createBuffer(), scene = out.createScene(), plain = out.createMaterial('plant');
/** The leaf greens (not the husks), a little duller, to sit with the woods around the field. */
const CALM = [1.08, 0.87, 1.05];
const acc = (a, t, n = false) => out.createAccessor().setArray(a).setType(t).setNormalized(n).setBuffer(buf);
async function read(f) {
  const d = await io.read(`${A}/${f}.glb`); await d.transform(weld());
  const pr = d.getRoot().listMeshes()[0].listPrimitives()[0], get = (n) => pr.getAttribute(n).getArray(), P = get('POSITION'), N = get('NORMAL'), U = get('TEXCOORD_0'), I = pr.getIndices().getArray(), tex = pr.getMaterial().getBaseColorTexture();
  const { data, info: { width: W, height: H } } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const seen = new Map(), same = []; // corners in the same place are one corner, so the loose pieces can be told apart
  for (let i = 0; i < P.length / 3; i++) { const k = [0, 1, 2].map((j) => P[i * 3 + j].toFixed(4)).join(); if (!seen.has(k)) seen.set(k, i); same.push(seen.get(k)); }
  const par = same.map((_, i) => i), find = (x) => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (let i = 0; i < I.length; i += 3) for (const j of [1, 2]) par[find(same[I[i]])] = find(same[I[i + j]]);
  const pieces = new Map(), C = new Float32Array(P.length + P.length / 3);
  for (let i = 0; i < I.length; i += 3) {
    const t = [I[i], I[i + 1], I[i + 2]], k = find(same[t[0]]), u = (t.reduce((s, v) => s + U[v * 2], 0) / 3) * W | 0, v = (t.reduce((s, q) => s + U[q * 2 + 1], 0) / 3) * H | 0, px = (Math.min(H - 1, v) * W + Math.min(W - 1, u)) * 3;
    if (!pieces.has(k)) pieces.set(k, { tris: [], lo: [9, 9, 9], hi: [-9, -9, -9] });
    const b = pieces.get(k); b.tris.push(...t);
    for (const q of t) { for (let j = 0; j < 3; j++) { C[q * 4 + j] += data[px + j]; b.lo[j] = Math.min(b.lo[j], P[q * 3 + j]); b.hi[j] = Math.max(b.hi[j], P[q * 3 + j]); } C[q * 4 + 3]++; }
  }
  return { P, N, U, C, I, tex, pieces: [...pieces.values()] };
}
function write(name, m, tris, mat) {
  const map = new Map(), p = [], n = [], c = [], u = [], ix = [];
  for (const v of tris) { if (!map.has(v)) { map.set(v, map.size); for (let j = 0; j < 3; j++) { p.push(m.P[v * 3 + j]); n.push(m.N[v * 3 + j]); c.push(Math.round((m.C[v * 4 + j] / m.C[v * 4 + 3]) * (m.C[v * 4 + 1] > m.C[v * 4] * 1.25 ? CALM[j] : 1))); } c.push(0); u.push(m.U[v * 2], m.U[v * 2 + 1]); } ix.push(map.get(v)); }
  const pr = out.createPrimitive().setMaterial(mat ?? plain).setIndices(acc(new Uint16Array(ix), 'SCALAR')).setAttribute('POSITION', acc(new Float32Array(p), 'VEC3')).setAttribute('NORMAL', acc(new Float32Array(n), 'VEC3'));
  if (mat) pr.setAttribute('TEXCOORD_0', acc(new Float32Array(u), 'VEC2')); else pr.setAttribute('COLOR_0', acc(new Uint8Array(c), 'VEC4', true));
  scene.addChild(out.createNode(name).setMesh(out.createMesh(name).addPrimitive(pr)));
  console.log(name, tris.length / 3, 'triangles');
}
for (const [f, name] of [['corn6', 'young'], ['corn8', 'half']]) { const m = await read(f); write(name, m, [...m.I]); }
{
  const m = await read('corn2'), husks = m.pieces.filter((b) => b.tris.length / 3 > 100).sort((a, b) => a.lo[1] - b.lo[1]), ears = husks.map((h) => [h]), rest = [];
  if (husks.length !== 2) throw new Error(`found ${husks.length} ears, not 2`);
  for (const b of m.pieces) { // the silk goes with the ear whose tip it touches
    if (husks.includes(b)) continue;
    const i = husks.findIndex((h) => b.tris.length / 3 < 40 && Math.abs(b.lo[1] - h.hi[1]) < 0.09 && b.lo[0] >= h.lo[0] - 0.02 && b.hi[0] <= h.hi[0] + 0.02 && b.lo[2] >= h.lo[2] - 0.02 && b.hi[2] <= h.hi[2] + 0.02);
    if (i < 0) rest.push(...b.tris); else ears[i].push(b);
  }
  write('ripe', m, rest);
  ears.forEach((e, i) => { write(`ear${i}`, m, e.flatMap((b) => b.tris)); write(`earFar${i}`, m, e[0].tris); });
}
{
  const m = await read('corn7'), mat = out.createMaterial('cob').setRoughnessFactor(0.7).setMetallicFactor(0).setBaseColorTexture(out.createTexture('cob').setImage(m.tex.getImage()).setMimeType(m.tex.getMimeType()));
  write('cob', m, [...m.I], mat);
}
await out.transform(dedup(), prune({ keepAttributes: true }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 86 }), unpartition());
await io.write(`${O}/corn.glb`, out);
