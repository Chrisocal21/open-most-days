/** Where everybody who works for you waits, which way they look, and what they sit on. `seatsView` draws it: a crate in the yard, a stump at the camp. */
import { Kit, type Look } from '../world/kit';
import type { Buildings } from '../world/buildings';
import type { Pt } from '../land/valley/types';
import type { Object3D } from 'three/webgpu';
import { FACES, HOME } from './farmhand';
import { REST, RESTS } from './fisher';
import type { Garden } from './garden';
import { CAMP, CAMPS, FIRE } from './hunter';
import { pickable } from './roomView';

/** How far behind them the middle of the seat is, how high it is, and how wide a berth you give it (m). */
export const BEHIND = 0.5, HIGH = 0.5, ROUND = 0.34;
/** `x`, `z`: where they stand before they sit down. */
type Place = Pt & { yaw: number; stump: boolean; here(g: Garden): boolean };
const byFire = (p: Pt): Pt & { yaw: number; stump: boolean } => ({ ...p, yaw: Math.atan2(FIRE.x - p.x, FIRE.z - p.z), stump: true }), yes = () => true;
export const MATE_HOMES = { owen: { x: HOME.x + 2.3, z: HOME.z - 0.6 }, tess: { x: HOME.x - 2.2, z: HOME.z - 0.4 } };
export const PLACES: Place[] = [
  { ...HOME, yaw: FACES, stump: false, here: yes },
  { ...MATE_HOMES.owen, yaw: FACES, stump: false, here: (g) => g.mates.owen.hired },
  { ...MATE_HOMES.tess, yaw: FACES, stump: false, here: (g) => g.mates.tess.hired },
  { ...byFire(CAMP), here: yes },
  { ...byFire(CAMPS[0]), here: (g) => g.hunt.more.reed.hired },
  { ...byFire(CAMPS[1]), here: (g) => g.hunt.more.mae.hired },
  { ...REST, yaw: RESTS, stump: false, here: (g) => g.fishers.earl.hired },
];
export const seatOf = (p: Place): Pt => ({ x: p.x - Math.sin(p.yaw) * BEHIND, z: p.z - Math.cos(p.yaw) * BEHIND });

export type Seats = { object: Object3D; update(): void; push(x: number, z: number, r: number): Pt | null };
export function createSeats(g: Garden, heightAt: (x: number, z: number) => number, mesh: Buildings['mesh']): Seats {
  const k = new Kit(), ends: number[] = [], plank: Look = { layer: 'planks' }, slat: Look = { layer: 'wood', tint: [0.74, 0.62, 0.48] }, bark: Look = { layer: 'log', tint: [0.42, 0.31, 0.22] }, cut: Look = { layer: 'wood', tint: [0.86, 0.72, 0.52] };
  for (const [i, p] of PLACES.entries()) {
    const s = seatOf(p); k.at(s.x, heightAt(s.x, s.z), s.z, p.yaw + ((i % 3) - 1) * 0.12);
    if (p.stump) k.drum([0, -0.15, 0], [0, HIGH, 0], 0.25, 12, bark, 0.22, cut);
    else { // an apple crate, stood on its end
      k.box(0, -0.05, 0, 0.36, HIGH + 0.03, 0.3, { ...plank, tint: [0.5, 0.42, 0.34] }).box(0, HIGH - 0.03, 0, 0.44, 0.03, 0.38, slat).box(0, 0, 0, 0.44, 0.03, 0.38, slat);
      for (const e of [-1, 1]) for (const x of [-0.145, 0, 0.145]) k.box(x, 0.03, e * 0.165, 0.12, HIGH - 0.06, 0.02, slat);
    }
    ends.push(k.triangles);
  }
  const object = mesh(k, 'seats'), pick = pickable(object.geometry, ends); let was = '';
  return {
    object,
    update() { const key = PLACES.map((p) => Number(p.here(g))).join(''); if (key !== was) { was = key; pick((i) => PLACES[i].here(g)); } },
    push(x, z, r) {
      for (const p of PLACES) {
        if (Math.abs(p.x - x) > 2 || Math.abs(p.z - z) > 2 || !p.here(g)) continue;
        const s = seatOf(p), dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), far = ROUND + r;
        if (d < far) return { x: s.x + (d > 1e-6 ? dx / d : 1) * far, z: s.z + (d > 1e-6 ? dz / d : 0) * far };
      }
      return null;
    },
  };
}
