// Slims the bear: node bear.mjs <realistic_animated_bear_3d_model.glb from WildMesh 3D on Sketchfab, CC BY 4.0> <folder to write to>
// Its three skins become one picture in the usual color format, the bloody mouth is made a plain one, and only the movements the game plays are kept.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, joinPrimitives, prune, resample } from '@gltf-transform/functions'; import sharp from 'sharp';
const KEEP = { Walk: 'walk', Run: 'run', Stand_Eating_01: 'eat', Stand_Breathing_01: 'stand', Trans_Stand_to_StandHind: 'rise', StandHind_Breathing_01: 'tall', Attack_Run_01_AttackF: 'swat', Death_Stand_R01: 'die' };
/** These go nowhere by themselves: the game moves the bear. */
const STILL = ['walk', 'run', 'swat'];
/** Where each skin goes in the one picture: left, top, width, height (pixels). */
const W = 2048, H = 1024, AT = [[0, 0, 1024, 1024], [1024, 0, 1024, 768], [1024, 768, 256, 256]];

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(process.argv[2]), r = d.getRoot();
for (const a of r.listAnimations()) {
  const name = KEEP[a.getName()];
  if (!name) { a.listChannels().forEach((c) => c.dispose()); a.listSamplers().forEach((s) => s.dispose()); a.dispose(); continue; }
  a.setName(name);
  if (STILL.includes(name)) for (const c of a.listChannels()) if (c.getTargetPath() === 'translation' && c.getTargetNode().getName().startsWith('RigRoot')) c.dispose();
}

const meshes = r.listMeshes(), parts = meshes.map((m) => m.listPrimitives()[0]), skins = parts.map((p) => p.getMaterial().getExtension('KHR_materials_pbrSpecularGlossiness').getDiffuseTexture().getImage());
/** One skin at its size, with the empty black round each patch filled in from its edge, so no dark lines show at the seams. */
const skin = async (i) => {
  const [, , w, h] = AT[i]; let img = sharp(skins[i]).removeAlpha().resize(w, h, { fit: 'fill' });
  if (i === 2) img = img.modulate({ saturation: 0.3, brightness: 1.15 });
  const { data } = await img.raw().toBuffer({ resolveWithObject: true });
  if (i === 2) return { input: data, raw: { width: w, height: h, channels: 3 } };
  let empty = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) empty[k] = data[k * 3] + data[k * 3 + 1] + data[k * 3 + 2] < 18 ? 1 : 0;
  for (let pass = 0; pass < 24; pass++) {
    const next = empty.slice();
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x; if (!empty[k]) continue;
      let n = 0, c = [0, 0, 0];
      for (const q of [k - 1, k + 1, k - w, k + w]) if (!empty[q]) { n++; for (let e = 0; e < 3; e++) c[e] += data[q * 3 + e]; }
      if (n) { for (let e = 0; e < 3; e++) data[k * 3 + e] = c[e] / n; next[k] = 0; }
    }
    empty = next;
  }
  return { input: data, raw: { width: w, height: h, channels: 3 } };
};
const layers = []; for (let i = 0; i < 3; i++) layers.push({ ...(await skin(i)), left: AT[i][0], top: AT[i][1] });
const picture = await sharp({ create: { width: W, height: H, channels: 3, background: '#4a3b2c' } }).composite(layers).webp({ quality: 84 }).toBuffer();
d.createExtension(EXTTextureWebP).setRequired(true);
const material = d.createMaterial('bear').setBaseColorTexture(d.createTexture('bear').setImage(picture).setMimeType('image/webp')).setMetallicFactor(0).setRoughnessFactor(0.95);
parts.forEach((p, i) => {
  for (const s of p.listSemantics()) if (!['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'].includes(s)) p.setAttribute(s, null);
  const uv = p.getAttribute('TEXCOORD_0'), [x, y, w, h] = AT[i], e = [0, 0];
  for (let k = 0; k < uv.getCount(); k++) { uv.getElement(k, e); uv.setElement(k, [(x + e[0] * w) / W, (y + e[1] * h) / H]); }
  p.setMaterial(material);
});
const whole = joinPrimitives(parts), [first, ...rest] = r.listNodes().filter((n) => n.getMesh());
first.setMesh(d.createMesh('bear').addPrimitive(whole)).setName('bear'); for (const n of rest) n.dispose(); for (const m of meshes) m.dispose();
for (const x of r.listExtensionsUsed()) if (x.extensionName === 'KHR_materials_pbrSpecularGlossiness') x.dispose();
await d.transform(resample(), dedup(), prune({ keepAttributes: true }));
await io.write(process.argv[3] + '/bear.glb', d);
console.log(r.listAnimations().map((a) => a.getName()).join(), whole.getIndices().getCount() / 3, 'triangles');
