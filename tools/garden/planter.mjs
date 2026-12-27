/** Makes game/public/assets/garden/planter.glb from Chris's Meshy planter box: node planter.mjs <farming plot2.glb> <folder to write to>. One metre square, sitting on y = 0. */
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { textureCompress, prune, dedup, weld } from '@gltf-transform/functions'; import sharp from 'sharp';
const [, , from, O] = process.argv, io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(from);
const p = d.getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('POSITION'), a = p.getArray().slice(), lo = p.getMin([]), hi = p.getMax([]);
for (let i = 0; i < a.length; i++) { const k = i % 3; a[i] = k === 1 ? (a[i] - lo[1]) / (hi[0] - lo[0]) : (a[i] - (lo[k] + hi[k]) / 2) / (hi[k] - lo[k]); }
p.setArray(a);
for (const n of d.getRoot().listNodes()) n.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
await d.transform(weld(), dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 84 }));
await io.write(`${O}/planter.glb`, d);
