/**
 * Makes game/public/assets/garden/roots.glb from Chris's Least Concern carrot and potato: node roots.mjs <folder with the four lc-*.glb> <folder to write to>
 * The leaf pictures have a grey edge, so each leaf takes its colour from its greenest part, one colour per corner. The loose carrot and potato keep their pictures.
 */
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress, prune, dedup, weld, simplify, unpartition } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp';
const [, , A, O] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS), out = new Document(), buf = out.createBuffer(), scene = out.createScene(), plain = out.createMaterial('plant');
const acc = (a, t, n = false) => out.createAccessor().setArray(a).setType(t).setNormalized(n).setBuffer(buf);
await MeshoptSimplifier.ready;
async function read(f, ratio) {
  const d = await io.read(`${A}/${f}.glb`); await d.transform(weld());
  if (ratio < 1) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.1 }));
  const p = d.getRoot().listMeshes()[0].listPrimitives()[0], get = (n) => p.getAttribute(n).getArray(), tex = p.getMaterial().getBaseColorTexture();
  const { data, info: { width: W, height: H } } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { P: get('POSITION').slice(), N: get('NORMAL').slice(), U: get('TEXCOORD_0'), I: p.getIndices().getArray(), tex, at: (u, v) => { const k = (Math.min(H - 1, Math.max(0, v * H | 0)) * W + Math.min(W - 1, Math.max(0, u * W | 0))) * 3; return [data[k], data[k + 1], data[k + 2]]; } };
}
/** Turn and move every corner: `f` gives the new place, or the new direction when `w` is 0. */
const move = (m, f) => { for (const [a, w] of [[m.P, 1], [m.N, 0]]) for (let i = 0; i < a.length; i += 3) a.set(f(a[i], a[i + 1], a[i + 2], w), i); return m; };
const SPOTS = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) SPOTS.push([i / 6, j / 6, 1 - (i + j) / 6]);
/** A piece with a colour per corner. `leafy`: skip the grey edges. */
function plant(name, m, leafy, calm = [1, 1, 1]) {
  const C = new Float32Array((m.P.length / 3) * 4), mean = [0, 0, 0, 0], late = [];
  for (let i = 0; i < m.I.length; i += 3) {
    const t = [m.I[i], m.I[i + 1], m.I[i + 2]]; let sum = [0, 0, 0], n = 0;
    for (const w of SPOTS) { const c = m.at(...[0, 1].map((k) => t.reduce((s, v, j) => s + m.U[v * 2 + k] * w[j], 0))); if (leafy && Math.max(...c) - Math.min(...c) < 45) continue; sum = sum.map((s, j) => s + c[j]); n++; }
    if (!n) { late.push(t); continue; }
    for (const v of t) { for (let j = 0; j < 3; j++) C[v * 4 + j] += sum[j] / n; C[v * 4 + 3]++; }
    sum.forEach((s, j) => { mean[j] += s / n; }); mean[3]++;
  }
  for (const t of late) for (const v of t) if (!C[v * 4 + 3]) C.set([mean[0] / mean[3], mean[1] / mean[3], mean[2] / mean[3], 1], v * 4);
  const c = new Uint8Array(C.length);
  for (let v = 0; v < C.length; v += 4) for (let j = 0; j < 3; j++) c[v + j] = Math.min(255, (C[v + j] / Math.max(1, C[v + 3])) * calm[j]);
  const p = out.createPrimitive().setMaterial(plain).setIndices(acc(new Uint16Array(m.I), 'SCALAR')).setAttribute('POSITION', acc(m.P, 'VEC3')).setAttribute('NORMAL', acc(m.N, 'VEC3')).setAttribute('COLOR_0', acc(c, 'VEC4', true));
  scene.addChild(out.createNode(name).setMesh(out.createMesh(name).addPrimitive(p)));
  console.log(name, m.I.length / 3, 'triangles,', late.length, 'with no leaf colour');
}
function loose(name, m) {
  const mat = out.createMaterial(name).setRoughnessFactor(0.7).setMetallicFactor(0).setBaseColorTexture(out.createTexture(name).setImage(m.tex.getImage()).setMimeType(m.tex.getMimeType()));
  const p = out.createPrimitive().setMaterial(mat).setIndices(acc(new Uint16Array(m.I), 'SCALAR')).setAttribute('POSITION', acc(m.P, 'VEC3')).setAttribute('NORMAL', acc(m.N, 'VEC3')).setAttribute('TEXCOORD_0', acc(new Float32Array(m.U), 'VEC2'));
  scene.addChild(out.createNode(name).setMesh(out.createMesh(name).addPrimitive(p)));
  console.log(name, m.I.length / 3, 'triangles');
}
/** The library's leaves are bright; a little duller, to sit with the rest of the garden. */
const CALM = [1.05, 0.84, 1];
for (const [f, name, r, far] of [['lc-carrot-plant', 'carrot', 1, 0.3], ['lc-potato-plant', 'potato', 1, 0.45]]) { plant(name, await read(f, r), true, CALM); plant(`${name}Far`, await read(f, far), true, CALM); }
/** Both lie along z in the library. In the ground the carrot stands up, its shoulder at 0. In the hand and on the stand they lie along x. */
plant('carrotRoot', move(await read('lc-carrot', 0.35), (x, y, z, w) => [x, z - 0.055 * w, -(y - 0.02 * w)]), false);
plant('tuber', move(await read('lc-potato', 0.3), (x, y, z, w) => [z, y - 0.035 * w, -x]), false);
for (const n of ['carrot', 'potato']) loose(`${n}Loose`, move(await read(`lc-${n}`, 1), (x, y, z) => [z, y, -x]));
await out.transform(dedup(), prune({ keepAttributes: true }), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 86 }), unpartition());
await io.write(`${O}/roots.glb`, out);
