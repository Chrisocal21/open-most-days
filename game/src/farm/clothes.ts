/**
 * Clothes cut from the wearer's own shape: the part of the body they cover, let out a little, painted as hide or fur. Fur is a few
 * thin layers over each other with the gaps between the hairs cut away. Worn on a body they move with its bones; off it they hang.
 */
import { BufferGeometry, SphereGeometry, Float32BufferAttribute, MeshStandardNodeMaterial, Uint16BufferAttribute, type Node, type SkinnedMesh } from 'three/webgpu';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { attribute, color, mix, mx_noise_float, positionGeometry, vec3 } from 'three/tsl';

const LAYERS = 7;
type Cut = { /** Which part of the body, by its strongest bone and its place in the model. */ covers(bone: string, x: number, y: number, z: number): boolean; /** Where it has fur. */ furry(bone: string, x: number, y: number, z: number): boolean; /** How far it stands off, and how long the fur is (the model's units: about half a metre to one). */ loose: number; pile: number; /** How many layers of fur, if not the usual: big things need fewer. */ layers?: number };
export const COAT: Cut = {
  covers: (b, x, y) => (/Spine|Shoulder|Arm$|Hips|UpLeg/.test(b) && y > 0.465) || (/Neck/.test(b) && y < 0.815) || (/Hand$/.test(b) && Math.abs(x) < 0.345),
  furry: (b, x, y) => /Neck/.test(b) || (/Spine2|Shoulder/.test(b) && y > 0.765 && Math.abs(x) < 0.09) || (/ForeArm|Hand/.test(b) && Math.abs(x) > 0.315) || (/Spine$|Hips|UpLeg/.test(b) && y < 0.5), loose: 0.012, pile: 0.02,
};
export const HAT: Cut = { covers: (b, _x, y, z) => /Head/.test(b) && y > (z < 0.01 ? 0.866 : 0.888), furry: () => true, loose: 0.008, pile: 0.018 };
/** A whole bear: everything but the face, the hands and the feet. */
export const SUIT: Cut = { covers: (b, x, y, z) => (/Head/.test(b) ? z < 0.035 || y > 0.945 : /Hand$/.test(b) ? Math.abs(x) < 0.37 : !/Hand|Foot|Toe/.test(b)), furry: () => true, loose: 0.024, pile: 0.034, layers: 5 };
/** Two round ears for its hood. */
export const ears = () => mergeGeometries([-1, 1].map((e) => new SphereGeometry(0.026, 12, 8).scale(1, 1, 0.5).translate(e * 0.052, 1.015, 0)))!;

export function cut(body: SkinnedMesh, c: Cut): BufferGeometry {
  const g = body.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), index = g.getIndex(), names = body.skeleton.bones.map((b) => b.name);
  const strongest = (v: number) => { let best = 0; for (let k = 1; k < 4; k++) if (sw.getComponent(v, k) > sw.getComponent(v, best)) best = k; return names[si.getComponent(v, best)]; };
  const pos: number[] = [], nor: number[] = [], bones: number[] = [], weights: number[] = [], hair: number[] = [], count = index ? index.count : p.count;
  for (let i = 0; i < count; i += 3) {
    const v = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k)), at = v.map((k) => [strongest(k), p.getX(k), p.getY(k), p.getZ(k)] as const);
    if (!at.every((a) => c.covers(...a))) continue;
    const layers = at.some((a) => c.furry(...a)) ? c.layers ?? LAYERS : 1, top = Math.max(1, layers - 1);
    for (let l = 0; l < layers; l++) for (const k of v) {
      const out = c.loose + (l / top) * c.pile, droop = (l / top) ** 2 * c.pile * 0.5;
      pos.push(p.getX(k) + n.getX(k) * out, p.getY(k) + n.getY(k) * out - droop, p.getZ(k) + n.getZ(k) * out);
      nor.push(n.getX(k), n.getY(k), n.getZ(k));
      for (let j = 0; j < 4; j++) { bones.push(si.getComponent(k, j)); weights.push(sw.getComponent(k, j)); }
      hair.push(layers === 1 ? -1 : l / layers);
    }
  }
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(pos, 3)).setAttribute('normal', new Float32BufferAttribute(nor, 3)).setAttribute('skinIndex', new Uint16BufferAttribute(bones, 4)).setAttribute('skinWeight', new Float32BufferAttribute(weights, 4)).setAttribute('hair', new Float32BufferAttribute(hair, 1));
}

/** Hide where there is no fur, hair where there is. */
export function clothSkin(hide: number, fur: number, tips: number): MeshStandardNodeMaterial {
  const m = new MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0, side: 2, alphaTest: 0.5 }), hair = attribute('hair', 'float') as Node<'float'>, p = positionGeometry;
  const patch = mx_noise_float(p.mul(22)).mul(0.5).add(0.5), grain = mx_noise_float(p.mul(170)).mul(0.5).add(0.5), strand = mx_noise_float(p.mul(vec3(330, 120, 330))).mul(0.5).add(0.5);
  const leather = color(hide).mul(patch.mul(0.4).add(0.72)).mul(grain.mul(0.25).add(0.86)), pelt = mix(color(fur).mul(0.5), mix(color(fur), color(tips), patch), hair).mul(strand.mul(0.5).add(0.72));
  m.colorNode = hair.lessThan(0).select(leather, pelt);
  m.opacityNode = hair.lessThan(0.01).or(strand.greaterThan(hair.mul(0.55).add(0.27))).select(1, 0);
  return m;
}
