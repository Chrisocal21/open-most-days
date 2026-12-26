/** The farmyard at Home: where the farmhouse, barn, silo and coop stand. Metres, x east, z south. Every front faces +z, turned by `yaw`. */
import type { Pt } from '../land/valley/types';

export type Building = { model: 'barn' | 'farmhouse' | 'chicken-coop' | 'silo'; x: number; z: number; yaw: number;
  /** What you bump into: a box in the building's own frame (left, back, right, front), or a round wall. */
  solid: { box: [number, number, number, number] } | { round: number } };

export const FARMYARD: Building[] = [
  // the farmhouse looks across the yard to the highway
  { model: 'farmhouse', x: -160, z: -92, yaw: 0, solid: { box: [-5.15, -6.5, 5.15, 6] } },
  // the barn and silo stand behind it, by the first garden
  { model: 'barn', x: -190, z: -142, yaw: 0.06, solid: { box: [-6.35, -9.25, 6.35, 7.6] } },
  { model: 'silo', x: -202.5, z: -146, yaw: 0.4, solid: { round: 3.1 } },
  { model: 'chicken-coop', x: -203, z: -106, yaw: -0.5, solid: { box: [-3.05, -2.3, 3.05, 1.8] } },
];

/** Kept clear of trees, shrubs and rocks. */
export const YARD: Pt[] = [{ x: -214, z: -162 }, { x: -140, z: -162 }, { x: -140, z: -40 }, { x: -240, z: -40 }, { x: -240, z: -92 }, { x: -214, z: -92 }];

/** A building's own (x, z) in the world. Matches a three.js turn of `yaw` about y. */
export const toWorld = (b: { x: number; z: number; yaw: number }, x: number, z: number): Pt => ({
  x: b.x + x * Math.cos(b.yaw) + z * Math.sin(b.yaw), z: b.z - x * Math.sin(b.yaw) + z * Math.cos(b.yaw),
});

/** If a body of radius `r` at (x, z) is in a building, the nearest place outside it, else null. */
export function pushOutOf(b: Building, x: number, z: number, r: number): Pt | null {
  const dx = x - b.x, dz = z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
  if ('round' in b.solid) {
    const need = b.solid.round + r, d = Math.hypot(dx, dz);
    return d >= need ? null : d > 1e-6 ? { x: b.x + (dx / d) * need, z: b.z + (dz / d) * need } : { x: b.x + need, z: b.z };
  }
  const [left, back, right, front] = b.solid.box, lx = dx * c - dz * s, lz = dx * s + dz * c;
  const gaps = [lx - (left - r), right + r - lx, lz - (back - r), front + r - lz], least = Math.min(...gaps);
  if (least <= 0) return null;
  const k = gaps.indexOf(least);
  return toWorld(b, k === 0 ? left - r : k === 1 ? right + r : lx, k === 2 ? back - r : k === 3 ? front + r : lz);
}
