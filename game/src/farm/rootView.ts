/**
 * Draws the carrots and potatoes: the leaves above the ground, and what pushes up out of it as it ripens, each its own piece so it can be pulled up.
 * Chris's own models from Least Concern, made with Meshy, put together by tools/garden/roots.mjs. The garden's leaf material does the wind and the light.
 */
import type { Material, Vector3 } from 'three/webgpu';
import { KEEP, SPARSE, finish, openPieces, put, type Part } from './cornView';
import { CARROTS, GONE, MOST_BEDS, POTATO_PLANTS, TUBERS, ripeness, sizeOf, type Bed, type Plant } from './garden';
import { MOUND, hash, type Hanging } from './gardenView';

/** Plants nearer than this get their full shape; what is in the ground is drawn only this near, and past the last they get a few big leaves (m). */
const FULL = 5, SEEN = 14, FEW = 10;
/** Full-grown size, of the models as they come. */
const CARROT = 0.78, POTATO = 1.05;

/** How much lower the bed is this far from its middle: it slopes off at the sides. */
export const dip = (x: number, z: number) => { const t = Math.min(1, Math.max(0, (0.5 - Math.max(Math.abs(x), Math.abs(z))) / 0.3)); return MOUND * (1 - t * t * (3 - 2 * t)); };

export async function createRootView(url: string, leaf: Material) {
  const { part, loose } = await openPieces(url, leaf), pair = (n: string, most: number) => [part(n, true, most), part(`${n}Far`, false, most), part(`${n}Far`, false, most, KEEP.root)];
  const tops = { carrot: pair('carrot', MOST_BEDS * CARROTS), potato: pair('potato', MOST_BEDS * POTATO_PLANTS) }, root = part('carrotRoot', false, MOST_BEDS * CARROTS), tuber = part('tuber', false, MOST_BEDS * POTATO_PLANTS * TUBERS);
  const all: Part[] = [...tops.carrot, ...tops.potato, root, tuber];
  return {
    carrot: loose('carrotLoose'), potato: loose('potatoLoose'), meshes: all.map((p) => p.m),
    begin() { for (const p of all) p.g.instanceCount = 0; },
    /** One bed's plants, the bed's top at height `top`. Those near enough to pull up are added to `hanging`; `lit` is the one under the crosshair. */
    add(b: Bed, p: Plant, mx: number, top: number, mz: number, eye: Vector3, hit: number, lit: Hanging | null, hanging: Hanging[]) {
      const size = 0.12 + 0.88 * sizeOf(p), away = Math.hypot(mx - eye.x, mz - eye.z), far = away > FEW ? 2 : Number(away > FULL), carrots = p.crop === 'carrot';
      /** Something you can pull up, at a place in the bed. */
      const show = (what: Part, spot: number, dx: number, y: number, dz: number, turn: number, s: number, ripe: number, r: number, up: number) => {
        put(what, mx + dx, y, mz + dz, turn, s, -99, Number(lit?.bed === b && lit.spot === spot), 1);
        const at = { x: mx + dx, y: y + up, z: mz + dz };
        if (Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z) < 4) hanging.push({ bed: b, spot, ...at, r, ripe });
      };
      for (let i = 0; i < (carrots ? CARROTS : POTATO_PLANTS); i++) {
        const r = (k: number) => hash(b.x, b.z, i * 9 + k), big = 0.88 + 0.24 * r(1), turn = r(2) * 6.283;
        if (carrots) {
          if (p.set[i] >= GONE || (away > SPARSE && i % 2)) continue;
          const dx = ((i % 3) - 1) * 0.29 + (r(3) - 0.5) * 0.06, dz = (Math.floor(i / 3) - 0.5) * 0.44 + (r(4) - 0.5) * 0.07, ripe = ripeness(p, i), rise = 0.06 * ripe, y = top - dip(dx, dz);
          put(tops.carrot[far], mx + dx, y + rise, mz + dz, turn, CARROT * big * size * (away > SPARSE ? 1.25 : 1), hit, Number(lit?.bed === b && lit.spot === i), 1);
          if (ripe > 0 && away < SEEN) show(root, i, dx, y + rise, dz, turn, 0.8 + 0.6 * ripe, ripe, 0.07, 0.01);
          continue;
        }
        const mine = Array.from({ length: TUBERS }, (_, j) => i * TUBERS + j).filter((s) => p.set[s] < GONE);
        if (!mine.length) continue;
        const px = (i - (POTATO_PLANTS - 1) / 2) * 0.46, done = mine.reduce((n, s) => n + ripeness(p, s), 0) / mine.length;
        put(tops.potato[far], mx + px, top - dip(px, 0), mz + (r(3) - 0.5) * 0.08, turn, POTATO * big * size * (1 - 0.3 * done), hit, 0, 1); // it dies back a little as the potatoes ripen
        if (away < SEEN) for (const s of mine) {
          const ripe = ripeness(p, s);
          if (ripe <= 0) continue;
          const a = ((s % TUBERS) / TUBERS) * 6.283 + i * 0.7 + (hash(b.x, b.z, s + 40) - 0.5) * 0.5, dx = px + Math.cos(a) * 0.17, dz = Math.sin(a) * 0.27, g = 0.35 + 0.75 * ripe;
          show(tuber, s, dx, top - dip(dx, dz) + 0.035 * ripe - 0.02, dz, a * 3, g, ripe, 0.045, 0);
        }
      }
    },
    end() { finish(all); },
  };
}
