// Slims the store worker: node clerk.mjs <PERSON_M_Shopkeeper.glb from Project Baja> <folder to write to>
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, resample } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(process.argv[2]), r = d.getRoot();
for (const a of r.listAnimations()) if (a.getName() === 'walk') a.dispose(); // his hands are in his pockets and he stays at his post
for (const m of r.listMaterials()) { m.setNormalTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(0.9).setEmissiveFactor([0, 0, 0]); m.setName('clerk'); }
for (const n of [...r.listNodes(), ...r.listMeshes()]) if (/^PERSON/.test(n.getName())) n.setName('clerk');
await d.transform(resample(), dedup(), prune());
await io.write(process.argv[3] + '/clerk.glb', d);
console.log(r.listAnimations().map((a) => a.getName()).join());
