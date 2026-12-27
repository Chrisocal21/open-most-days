// Slims the butcher: node butcher.mjs <PERSON_M_Overalls.glb from Project Baja> <picture from unbrand.py, as webp> <folder to write to>
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, resample } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(process.argv[2]), r = d.getRoot();
for (const a of r.listAnimations()) if (a.getName() === 'walk' || a.getName() === 'work') a.dispose(); // both bend his legs the wrong way, and he stays at his table
for (const m of r.listMaterials()) { m.getBaseColorTexture().setImage(readFileSync(process.argv[3])).setMimeType('image/webp'); m.setNormalTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(0.9).setEmissiveFactor([0, 0, 0]); m.setName('butcher'); }
for (const n of [...r.listNodes(), ...r.listMeshes()]) if (/^PERSON/.test(n.getName())) n.setName('butcher');
await d.transform(resample(), dedup(), prune());
await io.write(process.argv[4] + '/butcher.glb', d);
console.log(r.listAnimations().map((a) => a.getName()).join());
