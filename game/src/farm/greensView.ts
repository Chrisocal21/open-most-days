/**
 * Draws the onions, lettuce and strawberries, with every onion, head and berry its own piece so it can be picked.
 * Grown with WeedsJS (maxliebscher, MIT, licenses/weedsjs-LICENSE.txt) and baked by tools/garden/greens.mjs. The garden's leaf material does the wind and the light.
 */
import type { Material, Vector3 } from 'three/webgpu';
import { KEEP, SPARSE, THIN, finish, openPieces, put, type Part } from './cornView';
import { BERRIES, CROPS, GONE, HEADS, MOST_BEDS, ONIONS, STRAWS, ripeness, sizeOf, type Bed, type Plant } from './garden';
import { hash, type Hanging } from './gardenView';
import { dip } from './rootView';

/** Plants nearer than this get their full shape; bulbs and berries are drawn only this near (m). */
const FULL = 5, SEEN = 24;
/** Full-grown size, of the plants as they were baked. */
const ONION = 0.92, LETTUCE = 0.95, STRAWBERRY = 1.12;
/** A berry turns red this far along. */
const RED = 0.75;

/** `most` is how many beds of each there can be. */
export async function createGreensView(url: string, leaf: Material, most = MOST_BEDS) {
  const { scene, part, loose } = await openPieces(url, leaf), pair = (n: string, most: number) => [part(n, true, most), part(`${n}Far`, false, most), part(`${n}Far`, false, most, KEEP.green)], spots = scene.userData.spots as number[][];
  const onion = pair('onion', most * ONIONS), lettuce = pair('lettuce', most * HEADS), straw = pair('strawberry', most * STRAWS), bulb = ['onionLoose', 'bulb'].map((n) => part(n, false, most * ONIONS)), berry = ['berryGreen', 'berry'].map((n) => part(n, false, most * STRAWS * BERRIES));
  const all: Part[] = [...onion, ...lettuce, ...straw, ...bulb, ...berry];
  return {
    loose: { onion: loose('onionLoose'), lettuce: loose('lettuceLoose'), strawberry: loose('berryLoose') }, meshes: all.map((p) => p.m),
    begin() { for (const p of all) p.g.instanceCount = 0; },
    /** One bed's plants, the bed's top at height `top`. What is near enough to pick is added to `hanging`; `lit` is the one under the crosshair. With `alone`, each lettuce is as old as its own hole says, as in the hydroponic house. */
    add(b: Bed, p: Plant, mx: number, top: number, mz: number, eye: Vector3, hit: number, lit: Hanging | null, hanging: Hanging[], alone = false) {
      const size = 0.12 + 0.88 * sizeOf(p), away = Math.hypot(mx - eye.x, mz - eye.z), far = away > THIN ? 2 : Number(away > FULL);
      const glow = (spot: number) => Number(lit?.bed === b && lit.spot === spot);
      const aim = (spot: number, x: number, y: number, z: number, r: number, ripe: number) => { if (Math.hypot(x - eye.x, y - eye.y, z - eye.z) < 4) hanging.push({ bed: b, spot, x, y, z, r, ripe }); };
      for (let i = 0; i < (p.crop === 'onion' ? ONIONS : p.crop === 'lettuce' ? HEADS : STRAWS); i++) {
        const r = (k: number) => hash(b.x, b.z, i * 9 + k), s = (0.9 + 0.2 * r(1)) * size, turn = r(2) * 6.283;
        if (p.crop === 'strawberry') {
          const dx = (i - (STRAWS - 1) / 2) * 0.33, dz = (r(3) - 0.5) * 0.16, x = mx + dx, y = top - dip(dx, dz) * 0.6, z = mz + dz, w = s * STRAWBERRY, c = Math.cos(turn), k = Math.sin(turn);
          put(straw[far], x, y, z, turn, w, hit, 0, 1);
          if (away < SEEN) for (let j = 0; j < BERRIES; j++) {
            const spot = i * BERRIES + j, ripe = ripeness(p, spot), [sx, sy, sz, wide] = spots[j];
            if (ripe <= 0) continue;
            const g = wide * w * (0.3 + 0.7 * Math.min(1, ripe / RED)), bx = x + (sx * c + sz * k) * w, by = y + sy * w, bz = z + (sz * c - sx * k) * w;
            put(berry[Number(ripe >= RED)], bx, by, bz, turn + j * 1.3, g, hit, glow(spot), 1);
            aim(spot, bx, by, bz, g / 2, ripe);
          }
          continue;
        }
        if (p.set[i] >= GONE || (p.crop === 'onion' && away > SPARSE && i % 2)) continue;
        const ripe = ripeness(p, i), onions = p.crop === 'onion';
        const dx = (onions ? ((i % 3) - 1) * 0.29 : ((i % 2) - 0.5) * 0.44) + (r(3) - 0.5) * 0.05, dz = (Math.floor(i / (onions ? 3 : 2)) - 0.5) * 0.44 + (r(4) - 0.5) * 0.05, x = mx + dx, z = mz + dz, y = top - dip(dx, dz);
        if (onions) { // the bulb swells and pushes up out of the soil
          const w = s * ONION * (away > SPARSE ? 1.25 : 1), up = y - w * (0.066 - 0.056 * ripe);
          put(onion[far], x, up, z, turn, w, hit, glow(i), 1);
          if (ripe > 0 && away < SEEN) { put(bulb[Math.min(1, far)], x, up + w * 0.07 * (1 - (0.5 + 0.6 * ripe)), z, turn, w * (0.5 + 0.6 * ripe), hit, glow(i), 1); aim(i, x, up + 0.04, z, 0.07, ripe); }
        } else {
          put(lettuce[far], x, y - 0.01, z, turn, (alone ? (0.9 + 0.2 * r(1)) * (0.12 + 0.88 * Math.max(0, Math.min(1, (p.grown - p.set[i] + CROPS.lettuce.first) / CROPS.lettuce.full))) : s) * LETTUCE, hit, glow(i), 1);
          if (ripe > 0) aim(i, x, y + 0.08, z, 0.11, ripe);
        }
      }
    },
    end() { finish(all); },
  };
}
