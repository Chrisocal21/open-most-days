/** Draws the home base: a sign and corner stakes where a building can go, and the building once you have put it up. All cut from the same kit and worn textures as the rest of the farm. */
import { Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material, type Mesh, type Object3D } from 'three/webgpu';
import { Kit, type Look } from '../world/kit';
import type { Buildings } from '../world/buildings';
import { createSigns, type Sign } from '../world/signs';
import { AWNING, BENCH, BUNK, BUILDS, ROOMS, bunkLevel, BUILD_IDS, CLEAN, COVER, FISH_SHED, GARAGE, HATCH, HUNT_SHED, ICE, CHANNEL, CHANNELS, GLASS, LIFT, PACK, PALLETS, RODS, SILOS, TANK, COOP, FEEDER, NESTS, RAMP, WATERER, YARD, TIRES, VEG_BIN, WORKBENCH, atBunk, atCoop, atGarage, atGlass, atHuntShed, has, type BuildId } from './base';
import { placeable, poseOf } from './blueprint';
import type { Pose } from './car';
import { BEDS } from './cast';
import type { Loose } from './cornView';
import type { CropId, Garden } from './garden';
import { BERRY, CARROT, HEAD as LETTUCE, ONION, SPUD, tomatoSkin } from './held';
import { HOPPER, PITS, SHED, atShed, yard } from './machines';
import { COOLER, RAIL, TABLE } from './cutPlace';
import { apron } from './placing';
import { holesOf, wallWithHoles } from './roomView';
import { KEPT, held } from './storage';
import { toWorld } from '../world/farmyard';

const gray: Look = { layer: 'wood', tint: [0.86, 0.84, 0.8] }, frame: Look = { layer: 'wood', tint: [0.68, 0.62, 0.54] }, tin: Look = { layer: 'tin' }, red: Look = { layer: 'red' }, plank: Look = { layer: 'planks' }, ribbon: Look = { layer: 'plain', tint: [0.85, 0.24, 0.06], rough: 0.8 }, concrete: Look = { layer: 'concrete' }, gravel: Look = { layer: 'concrete', tint: [0.96, 0.93, 0.88], rough: 1 };
type Height = (x: number, z: number) => number;

/** A pole barn with no walls: posts on footings, a beam along each side, a truss at each pair of posts, a tin roof and red gable ends. */
function cover(k: Kit, heightAt: Height): Sign[] {
  const { west0, west1, south0, south1, eaves, rise } = COVER, { thick: T, yaw, posts } = BUILDS.cover, w = west1 - west0, d = south1 - south0;
  // drawn round its middle: x runs east along the lane, z south, away from it
  const mid = (west0 + west1) / 2, deep = (south0 + south1) / 2, { x, z } = yard(mid, deep), bays = COVER.bays.map((b) => mid - b).reverse(), ground = (px: number, pz: number) => { const p = yard(mid - px, deep + pz); return heightAt(p.x, p.z); };
  const y = Math.max(...posts.map((p) => heightAt(p.x, p.z)));
  k.at(x, y, z, yaw);
  // a gravel floor, laid over the ground in long strips so it follows it
  const lie = (px: number, pz: number): [number, number, number] => [px, ground(px, pz) - y + 0.035, pz], W = w / 2 + 0.4, D = d / 2 + 0.4, n = 4;
  for (let i = 0; i < n; i++) { const a = -W + (2 * W * i) / n, b = a + (2 * W) / n; k.face([lie(a, D), lie(b, D), lie(b, -D), lie(a, -D)], gravel); }
  for (const b of bays) for (const s of [-d / 2, d / 2]) { const g = ground(b, s) - y; k.box(b, g - 0.4, s, 0.5, 0.5, 0.5, concrete).post(b, g, s, T, eaves - g, gray); }
  for (const e of [-1, 1]) {
    const side = (e * d) / 2;
    k.box(0, eaves - 0.34, side, w + 0.3, 0.34, 0.16, frame);
    for (const b of bays) for (const s of [-1, 1]) if (Math.abs(b + s) < w / 2) k.beam([b, eaves - 0.95, side], [b + s * 0.8, eaves - 0.3, side], 0.1, 0.12, frame); // knee braces, above the machines
  }
  // a truss every 3 metres or so, and at each pair of posts
  const at = bays.flatMap((b, i) => { const next = bays[i + 1]; if (next === undefined) return [b]; const n = Math.round((next - b) / 3); return Array.from({ length: n }, (_, j) => b + ((next - b) * j) / n); });
  for (const q of at) {
    const peak = eaves + rise - 0.1, half = d / 2;
    k.box(q, eaves, 0, 0.09, 0.2, d, frame);
    for (const s of [-1, 1]) {
      k.beam([q, eaves + 0.05, s * half], [q, peak, 0], 0.09, 0.18, frame);
      k.beam([q, eaves + 0.12, s * half * 0.33], [q, eaves + rise * 0.5, s * half * 0.5], 0.07, 0.1, frame).beam([q, eaves + 0.12, s * half * 0.33], [q, peak - 0.08, 0], 0.07, 0.1, frame);
    }
  }
  // purlins under the tin
  for (const s of [-1, 1]) for (const t of [0.25, 0.5, 0.75]) k.box(0, eaves + rise * t + 0.02, s * (d / 2) * (1 - t), w, 0.08, 0.12, frame);
  k.gable(0, eaves + 0.14, 0, w, d, rise, 0.7, tin, red);
  for (const e of [-1, 1]) k.box((e * w) / 2, eaves - 0.12, 0, 0.12, 0.3, d + 0.2, frame);
  return [{ text: 'MACHINERY', ...yard(west0 - 0.1, deep), y: y + eaves + 0.72, yaw: yaw + Math.PI / 2, w: 4.6, h: 0.86, style: 'board' }];
}
const steel: Look = { layer: 'silo', tint: [0.82, 0.84, 0.86], rough: 0.6 }, dark: Look = { layer: 'plain', tint: [0.05, 0.045, 0.04], rough: 1 }, bar: Look = { layer: 'plain', tint: [0.42, 0.41, 0.39], rough: 0.7 };
const iron: Look = { layer: 'plain', tint: [0.2, 0.19, 0.18], rough: 0.85 }, pine: Look = { layer: 'wood', tint: [1, 0.78, 0.52] };
/** How tall the silos are, and how high the lift stands over them (m). */
const TALL = 16.18, HEAD = 18.6;
/** Bars over a pit in the ground, for a load to be poured into. */
function grate(k: Kit, p: { x: number; z: number }, yaw: number, heightAt: Height, up = 0) {
  const w = 2.4, d = 2.8;
  k.at(p.x, heightAt(p.x, p.z) + up, p.z, yaw).box(0, 0.03, 0, w, 0.02, d, dark);
  for (const e of [-1, 1]) k.box((e * w) / 2, 0.02, 0, 0.12, 0.06, d + 0.12, iron).box(0, 0.02, (e * d) / 2, w, 0.06, 0.12, iron);
  for (let i = 1; i < 16; i++) k.box(-w / 2 + (i * w) / 16, 0.045, 0, 0.04, 0.03, d, iron);
}
/** The lift between the silos, its two spouts and ladder, and the grates over the pits. The silos themselves are the farm's own model. */
function silos(k: Kit, heightAt: Height): Sign[] {
  const { yaw } = BUILDS.silos, lift = yard(LIFT.west, LIFT.south), y = heightAt(lift.x, lift.z);
  k.at(lift.x, y, lift.z, yaw);
  k.box(0, -0.3, 0, 1.7, 0.42, 1.5, concrete).box(0, 0.12, 0, 1.1, 1.5, 0.9, steel);
  for (const e of [-1, 1]) k.box(e * 0.3, 1.6, 0, 0.3, HEAD - 1.6, 0.26, steel); // up one side and down the other
  for (let h = 3; h < HEAD - 1; h += 3) k.box(0, h, 0, 1, 0.09, 0.36, frame);
  k.box(0, HEAD - 0.1, 0, 1.2, 0.9, 0.7, steel);
  for (const s of SILOS) { const x = LIFT.west - s.west, z = s.south - LIFT.south; k.drum([Math.sign(x) * 0.4, HEAD + 0.1, 0.2], [x, TALL - 0.35, z], 0.15, 10, steel); }
  for (const e of [-1, 1]) k.box(e * 0.2, 1.7, -0.24, 0.05, HEAD - 2, 0.05, bar);
  for (let h = 2; h < HEAD - 0.5; h += 0.4) k.box(0, h, -0.24, 0.4, 0.035, 0.035, bar);
  k.box(0, HATCH.high - 0.36, -0.48, 0.7, 0.62, 0.06, plank).box(0, HATCH.high + 0.02, -0.53, 0.2, 0.05, 0.05, dark); // the hatch
  for (const p of PITS) grate(k, p, yaw, heightAt);
  const face = yard(LIFT.west, LIFT.south - 0.5);
  return [{ text: 'CORN', x: face.x, z: face.z, y: y + 1.62 + 0.3, yaw: yaw + Math.PI, w: 1.2, h: 0.4, style: 'board' }];
}
/** A crate, from outside (m), and how the ones that wait are stacked on a pallet. */
const CRATE = { wide: 0.62, deep: 0.46, tall: 0.3 }, STACK = { across: 2, back: 2, layers: 4 };
/** In front of the farm storage: a concrete yard, the grate, the packing bench under a tin roof, the bin and the pallets. The shed itself is the farm's own model. */
function storage(k: Kit, heightAt: Height): Sign[] {
  const { x, z, yaw } = SHED, y = heightAt(x, z), ground = (px: number, pz: number) => { const p = atShed(px, pz); return heightAt(p.x, p.z) - y; };
  k.at(x, y, z, yaw);
  const n = 5, lie = (px: number, pz: number): [number, number, number] => [px, ground(px, pz) + 0.035, pz], out0 = 7.6, out1 = 15.4, half = 7.6;
  for (let i = 0; i < n; i++) { const a = -half + (2 * half * i) / n, b = a + (2 * half) / n; k.face([lie(a, out1), lie(b, out1), lie(b, out0), lie(a, out0)], gravel); }
  const t = BENCH.tall, g = ground(BENCH.x, BENCH.out) + 0.03;
  // the bench: a plank top on four legs, a shelf under it, a rail behind it with a hammer, and an empty crate being filled
  k.box(BENCH.x, g + t - 0.07, BENCH.out, BENCH.wide, 0.07, BENCH.deep, pine).box(BENCH.x, g + 0.24, BENCH.out, BENCH.wide - 0.2, 0.04, BENCH.deep - 0.15, pine).box(BENCH.x, g + t, BENCH.out - BENCH.deep / 2 + 0.03, BENCH.wide, 0.16, 0.04, frame);
  for (const e of [-1, 1]) for (const s of [-1, 1]) k.post(BENCH.x + e * (BENCH.wide / 2 - 0.09), g, BENCH.out + s * (BENCH.deep / 2 - 0.09), 0.1, t - 0.07, gray);
  k.beam([BENCH.x + 0.72, g + t + 0.025, BENCH.out + 0.16], [BENCH.x + 1.02, g + t + 0.025, BENCH.out + 0.06], 0.035, 0.035, pine).box(BENCH.x + 1.03, g + t, BENCH.out + 0.05, 0.05, 0.05, 0.14, bar);
  crate(k, BENCH.x - 0.35, g + t, BENCH.out + 0.02);
  for (const [cx, cy] of [[-0.6, 0], [0.15, 0], [0.75, 0], [-0.55, 0.3]]) crate(k, BENCH.x + cx, g + 0.28 + cy, BENCH.out);
  // its roof
  const { x0, x1, out, tall, back } = AWNING, w = x1 - x0, mid = (x0 + x1) / 2;
  for (const px of [x0, x1]) { const f = ground(px, out); k.box(px, f - 0.3, out, 0.3, 0.36, 0.3, concrete).post(px, f, out, 0.14, tall - f, gray).beam([px, tall + 0.02, out + 0.25], [px, back, 8.02], 0.09, 0.14, frame); }
  k.box(mid, tall - 0.16, out, w + 0.3, 0.16, 0.1, frame);
  const L = w / 2 + 0.3, lo = tall + 0.02, a: [number, number, number][] = [[mid - L, lo, out + 0.4], [mid + L, lo, out + 0.4], [mid + L, back + 0.1, 8.02], [mid - L, back + 0.1, 8.02]];
  k.face(a.map(([p, q, r]) => [p, q + 0.05, r]), tin).face([...a].reverse(), { ...tin, tint: [0.5, 0.48, 0.45] }).box(mid, lo - 0.02, out + 0.4, L * 2, 0.08, 0.03, frame);
  // the bin
  const b = VEG_BIN, f = ground(b.x, b.out) + 0.03;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) k.box(b.x, f + 0.12 + i * 0.22, b.out + s * (b.deep / 2 - 0.02), b.wide, 0.2, 0.04, pine).box(b.x + s * (b.wide / 2 - 0.02), f + 0.12 + i * 0.22, b.out, 0.04, 0.2, b.deep - 0.08, pine);
    for (const e of [-1, 1]) k.post(b.x + e * (b.wide / 2 - 0.08), f, b.out + s * (b.deep / 2 - 0.08), 0.09, b.tall, gray);
  }
  k.box(b.x, f + 0.1, b.out, b.wide - 0.1, 0.04, b.deep - 0.1, pine).box(b.x, f + 0.5, b.out, b.wide - 0.1, 0.02, b.deep - 0.1, dark);
  // two pallets
  for (const px of PALLETS.x) {
    const h = ground(px, PALLETS.out) + 0.035;
    for (const s of [-1, 0, 1]) k.box(px, h, PALLETS.out + s * (PALLETS.deep / 2 - 0.06), PALLETS.wide, 0.1, 0.1, gray);
    for (let i = 0; i < 7; i++) k.box(px - PALLETS.wide / 2 + 0.07 + (i * (PALLETS.wide - 0.14)) / 6, h + 0.1, PALLETS.out, 0.13, 0.03, PALLETS.deep, pine);
  }
  grate(k, HOPPER, yaw, heightAt, 0.03);
  const board = (text: string, px: number, py: number, pz: number, wide: number, high: number): Sign => { const p = atShed(px, pz); return { text, ...p, y: y + py, yaw, w: wide, h: high, style: 'board' }; };
  return [board('FARM STORAGE', 0, 5.05, 8.12, 4.4, 0.8), board('PACKING', mid, tall - 0.02, out + 0.44, 1.7, 0.34), board('VEGETABLES', b.x, 0.62, b.out + b.deep / 2 + 0.01, 1.3, 0.26)];
}
/** A slatted crate standing here. */
function crate(k: Kit, x: number, y: number, z: number) {
  const { wide: w, deep: d, tall: h } = CRATE;
  k.box(x, y + 0.01, z, w - 0.03, 0.02, d - 0.03, pine);
  for (const s of [-1, 1]) {
    for (const u of [0.02, 0.165]) k.box(x, y + u, z + s * (d / 2 - 0.01), w, 0.115, 0.018, pine).box(x + s * (w / 2 - 0.01), y + u, z, 0.018, 0.115, d - 0.03, pine);
    for (const e of [-1, 1]) k.post(x + e * (w / 2 - 0.035), y, z + s * (d / 2 - 0.035), 0.035, h, gray);
  }
}
const lap: Look = { layer: 'siding', tint: [0.86, 0.84, 0.78] }, trim: Look = { layer: 'trim' }, inside: Look = { layer: 'wood', tint: [0.95, 0.8, 0.62] }, rubber: Look = { layer: 'plain', tint: [0.045, 0.045, 0.045], rough: 1 }, chrome: Look = { layer: 'plain', tint: [0.55, 0.55, 0.53], rough: 0.45 }, toolRed: Look = { layer: 'plain', tint: [0.42, 0.05, 0.035], rough: 0.5 };
/** The garage: two bays with their doors rolled up, a workbench with tools on the wall behind it, a stack of tires, and gravel out to the drive. Your El Cajon is not part of it (driving.ts). */
function garage(k: Kit, heightAt: Height): Sign[] {
  const { x, z, yaw, half: W, deep: D, wall: T, eaves, rise, doors, door } = GARAGE, y = Math.max(...BUILDS.garage.corners.map((c) => heightAt(c.x, c.z))), ground = (px: number, pz: number) => { const p = atGarage(px, pz); return heightAt(p.x, p.z) - y; };
  k.at(x, y, z, yaw);
  // the floor and the gravel lie on the ground, so your feet and the tires stand on them
  const lie = (px: number, pz: number): [number, number, number] => [px, ground(px, pz) + 0.04, pz], strips = (out0: number, out1: number, look: Look) => { for (let i = 0; i < 4; i++) { const a = -W + (2 * W * i) / 4, b = a + W / 2; k.face([lie(a, out1), lie(b, out1), lie(b, out0), lie(a, out0)], look); } };
  const slab: Look = { layer: 'concrete', tint: [1, 0.9, 0.78] }, stones: Look = { layer: 'concrete', tint: [1, 0.96, 0.9], rough: 1 };
  strips(-D, 0, slab); strips(0, D, slab); strips(D, 7.6, stones); strips(7.6, 11.6, stones);
  // walls: boards outside, studs and bare wood inside
  const low = -0.5, tall = eaves + 0.08 - low, wall = (cx: number, cz: number, w: number, d: number) => k.box(cx, low, cz, w, tall, d, lap);
  wall(0, -D + T / 2, 2 * W, T); for (const s of [-1, 1]) wall(s * (W - T / 2), 0, T, 2 * D - T);
  k.box(0, low, -D + T + 0.01, 2 * W - 2 * T, tall, 0.02, inside);
  for (const s of [-1, 1]) { k.box(s * (W - T - 0.01), low, 0, 0.02, tall, 2 * D - 2 * T, inside); for (let q = -D + 0.8; q < D - 0.4; q += 1.2) k.post(s * (W - T - 0.06), 0, q, 0.09, eaves, frame); }
  // the front: a post at each side and in the middle, and a board over the doors
  const jamb = doors[1] + door.wide / 2, mid = doors[1] - door.wide / 2;
  for (const s of [-1, 1]) wall((s * (jamb + W)) / 2, D - T / 2, W - jamb, T);
  wall(0, D - T / 2, 2 * mid, T); k.box(0, door.tall, D - T / 2, 2 * jamb, eaves + 0.08 - door.tall, T, lap);
  for (const d of doors) {
    for (const s of [-1, 1]) k.box(d + s * (door.wide / 2 - 0.02), 0, D + 0.02, 0.12, door.tall + 0.06, 0.05, trim).box(d + s * (door.wide / 2 - 0.03), door.tall + 0.1, D - 1.5, 0.05, 0.05, 2.6, bar);
    k.box(d, door.tall, D + 0.02, door.wide + 0.1, 0.13, 0.05, trim);
    for (let i = 0; i < 4; i++) k.box(d, door.tall + 0.14, D - 0.55 - i * 0.6, door.wide - 0.16, 0.05, 0.57, trim); // the door, rolled up under the roof
  }
  for (const s of [-1, 1]) for (const e of [-1, 1]) k.box(s * (W + 0.01), 0, e * (D + 0.01), 0.14, eaves, 0.14, trim);
  for (let q = -D + 0.9; q < D; q += 1.2) k.box(0, eaves - 0.02, q, 2 * W - 0.1, 0.16, 0.06, frame);
  k.gable(0, eaves + 0.08, 0, 2 * W, 2 * D, rise, 0.45, tin, lap, true);
  for (const s of [-1, 1]) { const q = s * (D - 0.02), e = eaves + 0.08, tri: [number, number, number][] = [[-W, e, q], [W, e, q], [0, e + rise, q]]; k.face(s > 0 ? tri.reverse() : tri, inside); } // the roof's ends, seen from inside
  // the workbench, a red toolbox and a vise on it
  const b = WORKBENCH, g = ground(b.x, b.out) + 0.04, top = g + b.tall, back = b.out - b.deep / 2;
  k.box(b.x, top - 0.08, b.out, b.wide, 0.08, b.deep, pine).box(b.x, g + 0.22, b.out, b.wide - 0.2, 0.04, b.deep - 0.12, pine);
  for (const e of [-1, 0, 1]) for (const s of [-1, 1]) k.post(b.x + e * (b.wide / 2 - 0.08), g, b.out + s * (b.deep / 2 - 0.08), 0.1, b.tall - 0.08, gray);
  k.box(b.x + 1.05, top, b.out - 0.08, 0.52, 0.24, 0.26, toolRed).box(b.x + 1.05, top + 0.24, b.out - 0.08, 0.3, 0.035, 0.03, chrome).box(b.x + 1.05, top + 0.12, b.out + 0.055, 0.5, 0.015, 0.01, dark);
  k.box(b.x - 1.12, top, b.out + 0.2, 0.18, 0.1, 0.22, iron).box(b.x - 1.12, top + 0.1, b.out + 0.12, 0.2, 0.12, 0.07, iron).box(b.x - 1.12, top + 0.1, b.out + 0.27, 0.2, 0.12, 0.07, iron).drum([b.x - 1.12, top + 0.1, b.out + 0.27], [b.x - 1.12, top + 0.1, b.out + 0.46], 0.02, 8, chrome).box(b.x - 1.12, top + 0.09, b.out + 0.46, 0.22, 0.02, 0.02, chrome);
  k.box(b.x - 0.25, top, b.out + 0.05, 0.24, 0.05, 0.1, { layer: 'plain', tint: [0.3, 0.3, 0.31], rough: 1 }); // the whetstone
  for (const [px, r, h, look] of [[-0.62, 0.05, 0.13, chrome], [-0.75, 0.045, 0.11, iron]] as const) k.drum([b.x + px, top, b.out - 0.2], [b.x + px, top + h, b.out - 0.2], r, 10, look);
  for (const [px, r, look] of [[-0.9, 0.13, iron], [-0.5, 0.11, chrome], [0.35, 0.13, toolRed], [0.75, 0.1, iron]] as const) k.drum([b.x + px, g + 0.26, b.out], [b.x + px, g + 0.26 + r * 2, b.out], r, 12, look); // cans on the shelf under it
  // tools on a board on the wall: wrenches by size, a hammer, a saw
  const wallAt = back + 0.03, hang = (px: number, py: number, w: number, h: number, look: Look) => k.box(b.x + px, top + py, wallAt + 0.03, w, h, 0.02, look);
  k.box(b.x, top + 0.22, wallAt, b.wide, 0.95, 0.02, { layer: 'wood', tint: [0.62, 0.44, 0.27] });
  for (let i = 0; i < 6; i++) { const h = 0.18 + i * 0.045, px = -1.3 + i * 0.13; hang(px, 0.95 - h, 0.026, h, chrome); hang(px, 0.95, 0.062, 0.05, chrome); hang(px, 0.92 - h, 0.055, 0.04, chrome); }
  hang(-0.3, 0.5, 0.035, 0.38, gray); hang(-0.3, 0.88, 0.17, 0.06, iron); // hammer
  hang(-0.02, 0.55, 0.05, 0.36, gray); hang(-0.02, 0.91, 0.045, 0.16, iron); // axe handle and file
  hang(0.45, 0.78, 0.5, 0.11, chrome); hang(0.76, 0.75, 0.13, 0.17, gray); // saw
  for (let i = 0; i < 3; i++) { const px = 1 + i * 0.12; hang(px, 0.62, 0.02, 0.2, chrome); hang(px, 0.82, 0.04, 0.12, i % 2 ? toolRed : dark); } // screwdrivers
  // spare tires, and a lamp over the bench
  const t = TIRES, f = ground(t.x, t.out) + 0.04;
  for (let i = 0; i < 3; i++) k.drum([t.x, f + i * 0.23, t.out], [t.x, f + i * 0.23 + 0.215, t.out], t.r, 18, rubber).drum([t.x, f + i * 0.23 + 0.2, t.out], [t.x, f + i * 0.23 + 0.22, t.out], 0.19, 14, dark);
  k.box(b.x, eaves - 0.62, b.out + 0.35, 0.02, 0.6, 0.02, dark).drum([b.x, eaves - 0.78, b.out + 0.35], [b.x, eaves - 0.6, b.out + 0.35], 0.2, 14, { layer: 'green' }, 0.05).drum([b.x, eaves - 0.82, b.out + 0.35], [b.x, eaves - 0.75, b.out + 0.35], 0.05, 10, { layer: 'plain', tint: [1, 0.93, 0.72], rough: 0.3 });
  return [{ text: 'GARAGE', ...atGarage(0, D + 0.03), y: y + eaves + 0.42, yaw, w: 2.4, h: 0.5, style: 'board' }];
}
const log: Look = { layer: 'wood', tint: [0.5, 0.36, 0.25] }, boards: Look = { layer: 'planks', tint: [0.74, 0.6, 0.47] }, bone: Look = { layer: 'plain', tint: [0.68, 0.58, 0.42], rough: 0.8 }, block: Look = { layer: 'planks', tint: [1.05, 0.95, 0.78] };
/** The hunting shed: rough timber, open at the front, with a rail to hang animals from, the cutting table and the cooler. What hangs and lies in it, and the hide racks, are drawn by butcherView.ts. */
function hunting(k: Kit, heightAt: Height): Sign[] {
  const { x, z, yaw, half: W, back: B, front: F, floor: L, lane } = HUNT_SHED, y = heightAt(x, z), mid = (B + F) / 2, ground = (px: number, pz: number) => { const p = atHuntShed(px, pz); return heightAt(p.x, p.z) - y; };
  k.at(x, y, z, yaw);
  // gravel out to the lane, a little wider than the shed, and a slab to work on
  const G = W + 0.6, lie = (px: number, pz: number): [number, number, number] => [px, ground(px, pz) + 0.03, pz], stones: Look = { layer: 'concrete', tint: [1, 0.96, 0.9], rough: 1 };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = -G + (2 * G * i) / 4, b = a + G / 2, o = F + ((lane - F) * j) / 2, q = o + (lane - F) / 2; k.face([lie(a, q), lie(b, q), lie(b, o), lie(a, o)], stones); }
  k.box(0, L - 0.5, mid + 0.1, W * 2 + 0.3, 0.5, F - B + 0.4, concrete);
  // round posts, boarded walls with battens, and a roof that climbs to the front
  const roof = (q: number) => 2.95 + (q - F) * 0.105, tall = roof(B) - 0.06;
  for (const e of [-1, 1]) {
    for (const q of [F, B]) k.drum([e * W, L - 0.3, q], [e * W, roof(q) - 0.1, q], 0.11, 10, log);
    k.box(e * W, 0, (B - 0.6) / 2, 0.06, tall, -0.6 - B, boards).drum([e * W, roof(B) - 0.02, B - 0.25], [e * W, roof(F) - 0.02, F + 0.35], 0.085, 8, log);
    for (let q = B + 0.4; q < -0.6; q += 0.42) k.box(e * (W + 0.04), 0, q, 0.03, tall, 0.06, frame);
    k.box(e * W, 0, -0.6, 0.12, tall + 0.18, 0.12, frame);
    k.beam([e * (W - 0.75), roof(F) - 0.24, F], [e * W, roof(F) - 0.95, F], 0.1, 0.1, log);
  }
  k.box(0, 0, B, W * 2, tall, 0.06, boards); for (let q = -W + 0.4; q < W; q += 0.42) k.box(q, 0, B - 0.04, 0.06, tall, 0.03, frame);
  k.drum([-W - 0.3, roof(F) - 0.2, F], [W + 0.3, roof(F) - 0.2, F], 0.1, 10, log).drum([-W - 0.2, roof(B) - 0.1, B], [W + 0.2, roof(B) - 0.1, B], 0.08, 8, log);
  for (let i = 1; i < 5; i++) { const px = -W + (2 * W * i) / 5; k.beam([px, roof(B) - 0.04, B], [px, roof(F) - 0.04, F], 0.08, 0.12, frame); }
  k.beam([-W - 0.35, roof(mid) + 0.07, mid], [W + 0.35, roof(mid) + 0.07, mid], F - B + 0.9, 0.05, tin, [0, 1, -0.105]);
  // the rail, a pole on two posts with a hook for each animal
  const r = RAIL;
  for (const e of [-1, 1]) k.drum([r.x + e * (r.wide / 2 + 0.05), L, r.z], [r.x + e * (r.wide / 2 + 0.05), L + r.tall + 0.1, r.z], 0.05, 8, log);
  k.drum([r.x - r.wide / 2 - 0.18, L + r.tall + 0.03, r.z], [r.x + r.wide / 2 + 0.18, L + r.tall + 0.03, r.z], 0.045, 8, log);
  for (let i = -2; i <= 2; i++) k.box(r.x + i * 0.36, L + r.tall - 0.11, r.z, 0.014, 0.12, 0.014, iron);
  // the skinning table: a thick block on log legs
  const t = TABLE;
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.drum([t.x + i * (t.wide / 2 - 0.12), L, t.z + j * (t.deep / 2 - 0.12)], [t.x + i * (t.wide / 2 - 0.12), L + t.tall - 0.1, t.z + j * (t.deep / 2 - 0.12)], 0.06, 8, log);
  k.box(t.x, L + t.tall - 0.1, t.z, t.wide, 0.1, t.deep, block).box(t.x, L + 0.28, t.z, t.wide - 0.2, 0.04, t.deep - 0.2, gray);
  // the cooler, open at the top
  const c = COOLER, chest: Look = { layer: 'green' }, lining: Look = { layer: 'plain', tint: [0.74, 0.75, 0.73], rough: 0.5 }, h = c.tall - 0.24;
  k.box(c.x, L, c.z, c.wide, h, c.deep, chest).box(c.x, L + h, c.z, c.wide - 0.1, 0.01, c.deep - 0.1, lining);
  for (const e of [-1, 1]) k.box(c.x + e * (c.wide / 2 - 0.03), L + h, c.z, 0.06, 0.24, c.deep, lining).box(c.x, L + h, c.z + e * (c.deep / 2 - 0.03), c.wide, 0.24, 0.06, lining);
  k.box(c.x, L + c.tall - 0.32, c.z + c.deep / 2 + 0.01, 0.16, 0.05, 0.03, chrome);
  // a crate for bones and a tub for fat
  k.box(-2.45, L, -0.7, 0.62, 0.05, 0.5, pine); for (const e of [-1, 1]) k.box(-2.45 + e * 0.3, L, -0.7, 0.03, 0.36, 0.5, pine).box(-2.45, L, -0.7 + e * 0.24, 0.62, 0.36, 0.03, pine);
  k.drum([-2.45, L, -0.05], [-2.45, L + 0.05, -0.05], 0.21, 16, iron);
  // knives and a saw on the back wall, and a lamp over the table
  k.box(t.x, L + 1.5, B + 0.05, 1.3, 0.07, 0.03, pine);
  for (let i = 0; i < 4; i++) { const px = t.x - 0.5 + i * 0.17; k.box(px, L + 1.57, B + 0.08, 0.028, 0.12, 0.02, dark).box(px, L + 1.33 - i * 0.02, B + 0.08, 0.034, 0.24 + i * 0.02, 0.006, chrome); }
  k.box(t.x + 0.42, L + 1.34, B + 0.08, 0.44, 0.07, 0.008, chrome).box(t.x + 0.16, L + 1.32, B + 0.08, 0.09, 0.14, 0.02, gray);
  const lamp = roof(t.z) - 0.55; k.box(t.x, lamp + 0.18, t.z, 0.015, 0.36, 0.015, dark).drum([t.x, lamp, t.z], [t.x, lamp + 0.18, t.z], 0.2, 14, { layer: 'green' }, 0.05).drum([t.x, lamp - 0.04, t.z], [t.x, lamp + 0.03, t.z], 0.05, 10, { layer: 'plain', tint: [1, 0.93, 0.72], rough: 0.3 });
  // shed antlers over the sign
  const top = roof(F) + 0.62;
  for (const e of [-1, 1]) {
    const main: [number, number, number][] = [[e * 0.05, top, F + 0.5], [e * 0.3, top + 0.12, F + 0.56], [e * 0.48, top + 0.38, F + 0.62], [e * 0.42, top + 0.66, F + 0.7]];
    for (let i = 0; i < 3; i++) k.drum(main[i], main[i + 1], 0.03 - i * 0.006, 7, bone, 0.024 - i * 0.007);
    for (const [i, up] of [[1, 0.26], [2, 0.24]] as const) { const [px, py, pz] = main[i]; k.drum([px, py, pz], [px - e * 0.04, py + up, pz + 0.05], 0.018, 6, bone, 0.004); }
  }
  k.box(0, top - 0.06, F + 0.47, 0.2, 0.12, 0.05, log);
  const board = (text: string, px: number, py: number, pz: number, w: number, hi: number, style: Sign['style']): Sign => ({ text, ...atHuntShed(px, pz), y: y + py, yaw, w, h: hi, style });
  return [board('HUNTING SHED', 0, roof(F) + 0.24, F + 0.5, 3, 0.5, 'board'), board('HANG HERE', r.x, L + r.tall + 0.13, r.z + 0.07, 0.95, 0.19, 'paint'), board('CUTS', c.x, L + 1.6, B + 0.04, 0.95, 0.24, 'paint')];
}
const slate: Look = { layer: 'siding', tint: [0.42, 0.55, 0.64] }, roofing: Look = { layer: 'shingle', tint: [0.7, 0.68, 0.66] }, white: Look = { layer: 'plain', tint: [0.72, 0.72, 0.69], rough: 0.5 }, cork: Look = { layer: 'plain', tint: [0.62, 0.42, 0.24], rough: 0.9 }, rope: Look = { layer: 'plain', tint: [0.42, 0.34, 0.22], rough: 1 };
/** The fishing shed: blue boards and white trim, open at the front, with a cleaning table and its sink, a white ice chest, rods along the back wall, and floats and a net outside. What lies on the table and in the ice is drawn by fishShedView.ts. */
function fishing(k: Kit, heightAt: Height, { x, z, yaw }: Pose = FISH_SHED): Sign[] {
  const { half: W, back: B, front: F, floor: L, eaves, rise } = FISH_SHED, lane = apron({ x, z, yaw }), y = heightAt(x, z), mid = (B + F) / 2, deep = F - B, ground = (px: number, pz: number) => { const p = toWorld({ x, z, yaw }, px, pz); return heightAt(p.x, p.z) - y; };
  k.at(x, y, z, yaw);
  // gravel out to the drive, and a floor of boards
  const G = W + 0.5, lie = (px: number, pz: number): [number, number, number] => [px, ground(px, pz) + 0.03, pz], stones: Look = { layer: 'concrete', tint: [1, 0.96, 0.9], rough: 1 };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = -G + (2 * G * i) / 4, b = a + G / 2, o = F + ((lane - F) * j) / 2, q = o + (lane - F) / 2; k.face([lie(a, q), lie(b, q), lie(b, o), lie(a, o)], stones); }
  k.box(0, L - 0.5, mid + 0.05, W * 2 + 0.2, 0.46, deep + 0.3, concrete).box(0, L - 0.04, mid + 0.05, W * 2 + 0.24, 0.04, deep + 0.34, gray);
  // walls, posts and the roof
  k.box(0, L - 0.2, B, W * 2, eaves + 0.24, 0.1, slate).box(0, L, B + 0.06, W * 2 - 0.1, eaves, 0.02, inside);
  for (const e of [-1, 1]) {
    k.box(e * W, L - 0.2, (B - 0.7) / 2, 0.1, eaves + 0.24, -0.7 - B, slate).box(e * (W - 0.06), L, (B - 0.7) / 2, 0.02, eaves, -0.74 - B, inside);
    k.box(e * W, 0, -0.7, 0.14, eaves + 0.08, 0.14, trim).box(e * W, 0, F, 0.16, eaves + 0.08, 0.16, trim).box(e * (W + 0.01), 0, B - 0.01, 0.14, eaves + 0.08, 0.14, trim);
    k.box(e * W, eaves - 0.08, mid, 0.14, 0.16, deep, trim).beam([e * W, eaves - 0.62, F], [e * (W - 0.62), eaves - 0.05, F], 0.09, 0.09, trim);
  }
  k.box(0, eaves - 0.1, F, W * 2, 0.2, 0.14, trim).gable(0, eaves + 0.08, mid, 2 * W, deep, rise, 0.35, roofing, slate, true);
  for (const s of [-1, 1]) { const q = mid + s * (deep / 2 - 0.02), e = eaves + 0.08, tri: [number, number, number][] = [[-W, e, q], [W, e, q], [0, e + rise, q]]; k.face(s > 0 ? tri.reverse() : tri, inside); }
  for (const q of [-2.2, -1.1]) k.box(0, eaves - 0.04, q, 2 * W - 0.1, 0.12, 0.08, frame);
  // the cleaning table: a steel top with a board on it, a sink at the right end, and a tap
  const t = CLEAN, top = L + t.tall, metal: Look = { layer: 'plain', tint: [0.5, 0.52, 0.53], rough: 0.42 };
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.post(t.x + i * (t.wide / 2 - 0.08), L, t.z + j * (t.deep / 2 - 0.08), 0.08, t.tall - (i > 0 ? 0.24 : 0.05), gray); // the sink sits on the right ones
  k.box(t.x, L + 0.25, t.z, t.wide - 0.16, 0.04, t.deep - 0.16, gray).box(t.x - 0.25, top - 0.05, t.z, t.wide - 0.5, 0.05, t.deep, metal).box(t.x - 0.3, top, t.z + 0.1, 0.85, 0.035, 0.42, block);
  const sx = t.x + t.wide / 2 - 0.25; k.box(sx, top - 0.24, t.z, 0.5, 0.02, t.deep, metal); for (const e of [-1, 1]) k.box(sx + e * 0.24, top - 0.24, t.z, 0.02, 0.24, t.deep, metal).box(sx, top - 0.24, t.z + e * (t.deep / 2 - 0.01), 0.5, 0.24, 0.02, metal);
  k.drum([sx, top - 0.02, t.z - 0.36], [sx, top + 0.34, t.z - 0.36], 0.018, 8, chrome).drum([sx, top + 0.34, t.z - 0.37], [sx, top + 0.34, t.z - 0.14], 0.016, 8, chrome).drum([sx, top + 0.35, t.z - 0.15], [sx, top + 0.27, t.z - 0.15], 0.016, 8, chrome).box(sx, top + 0.12, t.z - 0.3, 0.09, 0.02, 0.02, toolRed);
  k.drum([t.x - 0.5, L + 0.29, t.z], [t.x - 0.5, L + 0.55, t.z], 0.13, 14, iron, 0.16, dark).drum([t.x, L + 0.29, t.z - 0.05], [t.x, L + 0.5, t.z - 0.05], 0.12, 14, white, 0.15, dark); // buckets on the shelf
  // the ice chest: white, open at the top, its lid leaning on the wall behind
  const c = ICE, h = c.tall - 0.2; k.box(c.x, L + 0.06, c.z, c.wide, h - 0.06, c.deep, white).box(c.x, L, c.z, c.wide - 0.12, 0.06, c.deep - 0.12, dark);
  for (const e of [-1, 1]) k.box(c.x + e * (c.wide / 2 - 0.035), L + h, c.z, 0.07, 0.2, c.deep, white).box(c.x, L + h, c.z + e * (c.deep / 2 - 0.035), c.wide, 0.2, 0.07, white);
  k.box(c.x, L + h, c.z, 0.04, 0.2, c.deep - 0.1, white).box(c.x, L + c.tall - 0.14, c.z + c.deep / 2 + 0.015, c.wide - 0.1, 0.035, 0.02, { layer: 'plain', tint: [0.08, 0.2, 0.36], rough: 0.6 });
  k.beam([c.x, L + c.tall + 0.02, B + 0.2], [c.x, L + c.tall + 0.72, B + 0.11], c.wide, 0.05, white, [0, 0, 1]);
  // the rods, standing in a rack on the back wall
  const r = RODS; k.box(r.x, L, r.z, r.wide, 0.12, r.deep, pine); for (const py of [0.75, 1.6]) k.box(r.x, L + py, B + 0.13, r.wide, 0.07, 0.1, pine);
  for (let i = 0; i < 5; i++) {
    const px = r.x + (i - 2) * 0.38, tip = 2.2 - (i % 3) * 0.12, pole: Look = { layer: 'plain', tint: ([[0.16, 0.08, 0.04], [0.05, 0.12, 0.08], [0.3, 0.2, 0.09]] as [number, number, number][])[i % 3], rough: 0.35 }, zAt = (q: number) => r.z + 0.06 - (q / 2.2) * 0.2;
    k.drum([px, L + 0.12, zAt(0.1)], [px, L + 0.48, zAt(0.46)], 0.017, 8, cork).drum([px, L + 0.46, zAt(0.46)], [px, L + tip, zAt(tip)], 0.009, 6, pole, 0.003);
    k.drum([px - 0.035, L + 0.44, zAt(0.4) + 0.05], [px + 0.035, L + 0.44, zAt(0.4) + 0.05], 0.042, 12, i % 2 ? dark : chrome).box(px + 0.055, L + 0.4, zAt(0.4) + 0.05, 0.012, 0.09, 0.02, chrome);
    for (const q of [0.85, 1.2, 1.55, 1.9]) if (q < tip) k.box(px, L + q, zAt(q) + 0.016, 0.014, 0.014, 0.02, chrome);
  }
  // outside, on the wall toward the road: a net on two pegs and three floats on their ropes
  const out = W + 0.09, nz0 = -3, nz1 = -1.75, nTop = 1.95, sag = (q: number) => 0.16 * Math.sin((Math.PI * (q - nz0)) / (nz1 - nz0));
  for (const e of [-1, 1]) {
    for (let i = 0; i <= 8; i++) { const q = nz0 + ((nz1 - nz0) * i) / 8, w = nz0 + ((nz1 - nz0) * Math.min(8, i + 3)) / 8, v = nz0 + ((nz1 - nz0) * Math.max(0, i - 3)) / 8; k.beam([e * out, nTop - sag(q), q], [e * out, nTop - 0.75 - sag(w), w], 0.008, 0.008, rope).beam([e * out, nTop - sag(q), q], [e * out, nTop - 0.75 - sag(v), v], 0.008, 0.008, rope); if (i < 8) { const n = nz0 + ((nz1 - nz0) * (i + 1)) / 8; for (const d of [0, 0.75]) k.beam([e * out, nTop - d - sag(q), q], [e * out, nTop - d - sag(n), n], 0.022, 0.022, rope); } }
    for (const q of [nz0, nz1]) k.drum([e * W, nTop + 0.02, q], [e * (W + 0.16), nTop + 0.05, q], 0.018, 7, gray);
    for (const [i, q] of [-1.42, -1.2, -0.98].entries()) { const hi = 1.55 - (i % 2) * 0.22; k.drum([e * out, hi, q], [e * out, 1.95, q], 0.006, 5, rope).drum([e * (out + 0.02), hi - 0.3, q], [e * (out + 0.02), hi - 0.13, q], 0.075, 12, i === 1 ? white : toolRed).drum([e * (out + 0.02), hi - 0.13, q], [e * (out + 0.02), hi, q], 0.075, 12, i === 1 ? toolRed : white, 0.03); }
  }
  // a lamp over the table, and a wooden fish over the sign
  k.box(t.x, eaves - 0.42, t.z, 0.015, 0.42, 0.015, dark).drum([t.x, eaves - 0.58, t.z], [t.x, eaves - 0.4, t.z], 0.2, 14, { layer: 'green' }, 0.05).drum([t.x, eaves - 0.62, t.z], [t.x, eaves - 0.55, t.z], 0.05, 10, { layer: 'plain', tint: [1, 0.93, 0.72], rough: 0.3 });
  const fy = eaves + 0.92, fz = F + 0.03, body = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return [Math.cos(a) * 0.5 - 0.08, fy + Math.sin(a) * (0.17 - 0.05 * Math.cos(a)), 0] as [number, number, number]; }), tail: [number, number, number][] = [[0.34, fy, 0], [0.66, fy - 0.17, 0], [0.58, fy, 0], [0.66, fy + 0.17, 0]], fin: [number, number, number][] = [[-0.2, fy + 0.15, 0], [0.16, fy + 0.13, 0], [0.12, fy + 0.25, 0], [-0.08, fy + 0.27, 0]];
  for (const part of [body, [tail[0], tail[1], tail[2]], [tail[0], tail[2], tail[3]], fin]) k.face(part.map(([px, py]) => [px, py, fz + 0.03]), trim);
  k.box(-0.4, fy + 0.02, fz + 0.035, 0.035, 0.035, 0.01, dark).beam([-0.26, fy - 0.1, fz + 0.035], [-0.26, fy + 0.11, fz + 0.035], 0.008, 0.012, dark, [0, 0, 1]);
  const board = (text: string, px: number, py: number, pz: number, w: number, hi: number, style: Sign['style']): Sign => ({ text, ...toWorld({ x, z, yaw }, px, pz), y: y + py, yaw, w, h: hi, style });
  return [board('FISHING SHED', 0, eaves + 0.36, F + 0.05, 2.9, 0.46, 'board'), board('ON ICE', c.x, L + 1.95, B + 0.1, 1, 0.24, 'paint')];
}
/** The hydroponic house: a white frame on a low wall, three channels on stands, a tank and its pipes, and a table where the crates are packed. The glass, the water, the lamps and what grows are drawn by hydroView.ts. */
function hydro(k: Kit, heightAt: Height): Sign[] {
  const { x, z, yaw, half: W, back: B, front: F, floor: L, eaves, rise, sill, door, lane } = GLASS, y = heightAt(x, z), long = F - B, mid = (B + F) / 2, D = door.wide / 2, ground = (px: number, pz: number) => { const p = atGlass(px, pz); return heightAt(p.x, p.z) - y; };
  const paint: Look = { layer: 'plain', tint: [0.7, 0.71, 0.68], rough: 0.6 }, pipe: Look = { layer: 'plain', tint: [0.62, 0.63, 0.62], rough: 0.45 }, trough: Look = { layer: 'plain', tint: [0.66, 0.68, 0.67], rough: 0.4 }, moss: Look = { layer: 'plain', tint: [0.05, 0.13, 0.09], rough: 0.5 };
  k.at(x, y, z, yaw);
  const lie = (px: number, pz: number): [number, number, number] => [px, ground(px, pz) + 0.03, pz], stones: Look = { layer: 'concrete', tint: [1, 0.96, 0.9], rough: 1 };
  for (const [a, b] of [[-1.7, 0], [0, 1.7]]) k.face([lie(a, lane), lie(b, lane), lie(b, F), lie(a, F)], stones);
  k.box(0, L - 0.5, mid, W * 2 + 0.3, 0.5, long + 0.3, concrete);
  // the low wall, and the frame that stands on it
  for (const e of [-1, 1]) {
    k.box(e * W, L, mid, 0.14, sill, long + 0.14, white).box(e * W, L + sill, mid, 0.2, 0.05, long + 0.2, paint).box(e * W, eaves - 0.08, mid, 0.1, 0.12, long + 0.1, paint);
    k.box((e * (W + D)) / 2, L, F, W - D, sill, 0.14, white).box((e * (W + D)) / 2, L + sill, F, W - D, 0.05, 0.2, paint);
    k.post(e * D, L, F, 0.09, door.tall + 0.06, paint);
    // the door is slid open along the front, on its rail
    if (e > 0) { const dx = D + 0.95; for (const q of [-0.8, 0.8]) k.box(dx + q, L + 0.05, F + 0.13, 0.07, door.tall - 0.05, 0.04, paint); for (const q of [0.05, 0.8, door.tall - 0.07]) k.box(dx, L + q, F + 0.13, 1.66, 0.07, 0.04, paint); k.box(dx - 0.7, L + 0.98, F + 0.17, 0.03, 0.2, 0.03, dark); }
  }
  k.box(0, L, B, W * 2, sill, 0.14, white).box(0, L + sill, B, W * 2, 0.05, 0.2, paint).box(0, L + door.tall, F, W * 2, 0.09, 0.1, paint).box(0.5, L + door.tall + 0.1, F + 0.13, 3.6, 0.04, 0.05, bar);
  const up = (px: number) => eaves + rise * (1 - Math.abs(px) / W), n = 10;
  for (let i = 0; i <= n; i++) {
    const q = B + (long * i) / n, thick = i % n ? 0.05 : 0.09;
    for (const e of [-1, 1]) k.box(e * W, L + sill, q, thick, eaves - sill - 0.1, thick, paint).beam([e * W, eaves, q], [0, eaves + rise, q], thick, thick, paint);
    if (i % 2 === 0) k.box(0, eaves - 0.05, q, W * 2, 0.05, 0.05, paint);
  }
  k.box(0, eaves + rise - 0.03, mid, 0.1, 0.1, long + 0.12, paint); for (const e of [-1, 1]) k.box(e * W * 0.5, eaves + rise * 0.5 - 0.02, mid, 0.05, 0.05, long, paint);
  for (const q of [B, F]) for (const px of [-2.1, -D, D, 2.1]) k.box(px, q === F && Math.abs(px) === D ? L + door.tall : L + sill, q, 0.05, up(px) - (q === F && Math.abs(px) === D ? L + door.tall : L + sill), 0.05, paint);
  // the channels: a wide raft of lettuce, a narrow gutter of strawberries, and a low one of tomatoes
  const at = (CHANNEL.back + CHANNEL.front) / 2, run = CHANNEL.front - CHANNEL.back;
  for (const c of CHANNELS) {
    const deep = c.wide > 0.6 ? 0.24 : 0.17, top = L + c.tall;
    k.box(c.x, top - deep, at, c.wide, 0.03, run, trough);
    for (const e of [-1, 1]) k.box(c.x + e * (c.wide / 2 - 0.015), top - deep, at, 0.03, deep, run, trough).box(c.x, top - deep, at + e * (run / 2 - 0.015), c.wide, deep, 0.03, trough);
    const legs = 5; for (let i = 0; i < legs; i++) { const q = CHANNEL.back + 0.25 + ((run - 0.5) * i) / (legs - 1); for (const e of [-1, 1]) k.box(c.x + e * (c.wide / 2 - 0.05), L, q, 0.045, c.tall - deep, 0.045, bar); k.box(c.x, L + (c.tall - deep) * 0.45, q, c.wide - 0.1, 0.035, 0.035, bar); }
    // a pipe in at the front end, up from the one along the floor
    k.drum([c.x, L + 0.05, CHANNEL.front + 0.14], [c.x, top + 0.05, CHANNEL.front + 0.14], 0.025, 8, pipe).drum([c.x, top + 0.04, CHANNEL.front + 0.16], [c.x, top + 0.04, CHANNEL.front - 0.12], 0.025, 8, pipe);
  }
  k.drum([CHANNELS[0].x, L + 0.05, CHANNEL.front + 0.14], [TANK.x, L + 0.05, CHANNEL.front + 0.14], 0.03, 8, pipe).drum([TANK.x, L + 0.05, CHANNEL.front + 0.14], [TANK.x, L + 0.05, TANK.z], 0.03, 8, pipe);
  // strings for the tomatoes hang from a wire
  const t = CHANNELS[2]; k.box(t.x, L + 2.12, at, 0.015, 0.015, run, bar);
  // the tank with its lid and bands, the pump beside it, and two jugs of plant food
  k.drum([TANK.x, L, TANK.z], [TANK.x, L + TANK.tall, TANK.z], TANK.r, 24, moss).drum([TANK.x, L + TANK.tall, TANK.z], [TANK.x, L + TANK.tall + 0.09, TANK.z], TANK.r * 0.96, 24, moss, TANK.r * 0.4).drum([TANK.x, L + TANK.tall + 0.09, TANK.z], [TANK.x, L + TANK.tall + 0.14, TANK.z], 0.16, 16, dark);
  for (const q of [0.3, 0.7, 1.1]) k.drum([TANK.x, L + q, TANK.z], [TANK.x, L + q + 0.04, TANK.z], TANK.r + 0.012, 24, moss);
  k.box(TANK.x - 0.05, L, TANK.z - 0.78, 0.36, 0.22, 0.24, { layer: 'plain', tint: [0.1, 0.2, 0.36], rough: 0.5 }).drum([TANK.x - 0.05, L + 0.22, TANK.z - 0.78], [TANK.x - 0.05, L + 0.34, TANK.z - 0.78], 0.07, 12, iron);
  // the packing table, three crates and a scale
  const p = PACK; for (const i of [-1, 1]) for (const j of [-1, 1]) k.post(p.x + i * (p.wide / 2 - 0.07), L, p.z + j * (p.deep / 2 - 0.07), 0.08, p.tall - 0.05, gray);
  k.box(p.x, L + p.tall - 0.05, p.z, p.wide, 0.05, p.deep, pine).box(p.x, L + 0.24, p.z, p.wide - 0.1, 0.04, p.deep - 0.15, pine);
  for (const i of [-1, 0, 1]) crate(k, p.x + 0.04, L + p.tall, p.z + i * 0.56);
  for (const q of [0, 0.31]) crate(k, p.x, L + 0.28 + q, p.z - 0.45); crate(k, p.x, L + 0.28, p.z + 0.4);
  const board = (text: string, px: number, py: number, pz: number, w: number, hi: number, style: Sign['style']): Sign => ({ text, ...atGlass(px, pz), y: y + py, yaw, w, h: hi, style });
  return [board('HYDROPONICS', 0, eaves + 0.42, F + 0.09, 2.5, 0.42, 'board')];
}
const galv: Look = { layer: 'plain', tint: [0.25, 0.26, 0.26], rough: 0.42 }, straw: Look = { layer: 'plain', tint: [0.62, 0.46, 0.19], rough: 1 };
/** The hens' yard: posts and wire with a gate standing open, three nest boxes against the coop, a feeder hung from a frame, and the water. The coop is one of the farm's own buildings. Hens, eggs and corn are drawn by coopView.ts. */
function coop(k: Kit, heightAt: Height): Sign[] {
  const { half: W, back: B, front: F, tall: T, gate } = YARD, { x, z, yaw } = COOP, y = heightAt(x, z), G = gate / 2, ground = (px: number, pz: number) => { const p = atCoop(px, pz); return heightAt(p.x, p.z) - y; }, some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1;
  k.at(x, y, z, yaw);
  // the fence, a run at a time: round posts, a rail along the top, a board at the foot and wire between
  const wire: Look = { layer: 'plain', tint: [0.33, 0.34, 0.33], rough: 0.6 }, D = 0.005;
  const run = (ax: number, az: number, bx: number, bz: number) => {
    const long = Math.hypot(bx - ax, bz - az), bays = Math.max(1, Math.round(long / 1.65)), at = (t: number, h: number): [number, number, number] => { const px = ax + (bx - ax) * t, pz = az + (bz - az) * t; return [px, ground(px, pz) + h, pz]; };
    for (let i = 0; i <= bays; i++) { const lean = (some(i + ax * 3 + az) - 0.5) * 0.05, a = at(i / bays, -0.3), b = at(i / bays, T + 0.1 + some(i * 3 + bz) * 0.06); k.drum(a, [b[0] + lean, b[1], b[2] + lean], 0.055, 8, log, 0.048); }
    for (let i = 0; i < bays; i++) { const a = i / bays, b = (i + 1) / bays; k.beam(at(a, T), at(b, T), 0.05, 0.08, gray).beam(at(a, 0.07), at(b, 0.07), 0.03, 0.15, gray); }
    for (const h of [0.3, 0.48, 0.66, 0.84, 1.02]) k.beam(at(0, h), at(1, h), D, D, wire);
    const n = Math.round(long / 0.16); for (let i = 1; i < n; i++) k.beam(at(i / n, 0.12), at(i / n, T), D, D, wire);
  };
  for (const e of [-1, 1]) { run(e * W, F, e * W, B); run(e * G, F, e * W, F); run(e * W, B, e * 3.06, B); }
  // the gate, open: a frame with a brace, on two hinges
  const gy = ground(-G, F) + 0.1, leaf = (a: [number, number], b: [number, number], w = 0.07) => k.beam([-G, gy + a[1], F + a[0]], [-G, gy + b[1], F + b[0]], 0.04, w, gray), L = gate - 0.06;
  leaf([0.06, 0.04], [L, 0.04]); leaf([0.06, 1.02], [L, 1.02]); leaf([0.09, 0], [0.09, 1.06]); leaf([L - 0.03, 0], [L - 0.03, 1.06]); leaf([0.09, 0.08], [L - 0.03, 0.98]);
  for (let i = 1; i < 8; i++) k.box(-G, gy + 0.04, F + 0.09 + (i * (L - 0.12)) / 8, D, 0.98, D, wire); for (const h of [0.24, 0.44, 0.64, 0.84]) k.box(-G, gy + h, F + L / 2, D, D, L - 0.1, wire); for (const h of [0.2, 0.86]) k.box(-G, gy + h, F + 0.05, 0.05, 0.05, 0.16, iron);
  // three nest boxes on legs, open at the front, with straw in them and a lid that slopes off the coop
  const N = NESTS, ny = ground(N.x, N.out), nb = N.out - N.deep / 2, nf = N.out + N.deep / 2, third = N.wide / 3;
  for (const e of [-1, 1]) for (const q of [nb + 0.05, nf - 0.05]) k.box(N.x + e * (N.wide / 2 - 0.04), ny, q, 0.06, 0.16, 0.06, gray);
  k.box(N.x, ny + 0.14, N.out, N.wide, 0.03, N.deep, pine).box(N.x, ny + 0.14, nb + 0.015, N.wide, 0.44, 0.03, pine).box(N.x, ny + 0.14, nf - 0.012, N.wide, 0.1, 0.024, pine);
  for (let i = 0; i < 4; i++) k.box(N.x - N.wide / 2 + 0.012 + (i * (N.wide - 0.024)) / 3, ny + 0.14, N.out, 0.024, 0.42, N.deep, pine);
  k.beam([N.x, ny + N.tall + 0.04, nb - 0.02], [N.x, ny + N.tall - 0.05, nf + 0.07], N.wide + 0.1, 0.025, { layer: 'planks', tint: [0.8, 0.72, 0.62] }, [0, 1, 0]);
  for (let b = 0; b < 3; b++) { const mid = N.x + (b - 1) * third; k.box(mid, ny + 0.17, N.out + 0.01, third - 0.03, 0.022, N.deep - 0.06, straw); for (let i = 0; i < 26; i++) { const a = some(i + b * 40) * 6.3, px = mid + (some(i * 3 + b) - 0.5) * (third - 0.16), pz = N.out + 0.02 + (some(i * 7 + b) - 0.5) * (N.deep - 0.2), r = 0.05 + some(i) * 0.03, h = ny + 0.192 + some(i + 11) * 0.02 + 0.5 * Math.max(0, Math.hypot(px - mid, (pz - N.out) * 1.1) - 0.09); k.beam([px - Math.cos(a) * r, h, pz - Math.sin(a) * r], [px + Math.cos(a) * r, h + 0.012, pz + Math.sin(a) * r], 0.007, 0.005, straw); } }
  // the feeder: a galvanized drum over a pan, on a chain from a frame of poles
  const f = FEEDER, fy = ground(f.x, f.z), top = fy + 1.32;
  for (const e of [-1, 1]) for (const s of [-1, 1]) k.drum([f.x + e * 0.62, fy - 0.1, f.z + s * 0.36], [f.x + e * 0.5, top + 0.1, f.z - s * 0.05], 0.03, 7, log);
  k.drum([f.x - 0.66, top, f.z], [f.x + 0.66, top, f.z], 0.035, 8, log).box(f.x, fy + 0.86, f.z, 0.012, top - fy - 0.86, 0.012, iron);
  k.drum([f.x, fy + 0.12, f.z], [f.x, fy + 0.15, f.z], f.r - 0.02, 20, galv).drum([f.x, fy + 0.25, f.z], [f.x, fy + 0.62, f.z], 0.165, 20, galv).drum([f.x, fy + 0.62, f.z], [f.x, fy + 0.72, f.z], 0.19, 20, galv, 0.04);
  const lip = (cx: number, cy: number, cz: number, r: number, h: number, n = 20) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, p = (t: number, q: number, u: number): [number, number, number] => [cx + Math.sin(t) * q, cy + u, cz + Math.cos(t) * q]; k.face([p(a, r - 0.02, 0), p(b, r - 0.02, 0), p(b, r, h), p(a, r, h)], galv).face([p(b, r - 0.035, 0.01), p(a, r - 0.035, 0.01), p(a, r - 0.012, h), p(b, r - 0.012, h)], galv).face([p(a, r, h), p(b, r, h), p(b, r - 0.012, h), p(a, r - 0.012, h)], galv); } };
  lip(f.x, fy + 0.12, f.z, f.r, 0.1);
  for (const [px, pz] of [[0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13]]) k.box(f.x + px, fy + 0.14, f.z + pz, 0.012, 0.14, 0.012, iron); // the drum stands off the pan, so corn runs out
  k.box(f.x, fy + 0.72, f.z, 0.1, 0.012, 0.014, iron).box(f.x, fy + 0.72, f.z, 0.03, 0.15, 0.03, iron);
  // the water: a drum with a trough round its foot, up on a flat stone
  const w = WATERER, wy = ground(w.x, w.z); k.drum([w.x, wy - 0.1, w.z], [w.x, wy + 0.1, w.z], 0.31, 12, { layer: 'stone' }).drum([w.x, wy + 0.1, w.z], [w.x, wy + 0.125, w.z], w.r - 0.02, 20, galv); lip(w.x, wy + 0.1, w.z, w.r, 0.075);
  k.drum([w.x, wy + 0.12, w.z], [w.x, wy + 0.155, w.z], w.r - 0.03, 20, { layer: 'plain', tint: [0.06, 0.1, 0.11], rough: 0.12 }).drum([w.x, wy + 0.13, w.z], [w.x, wy + 0.5, w.z], 0.185, 20, galv).drum([w.x, wy + 0.5, w.z], [w.x, wy + 0.57, w.z], 0.185, 20, galv, 0.05).box(w.x, wy + 0.57, w.z, 0.12, 0.02, 0.02, iron);
  // straw scattered by the ramp and the nests
  for (let i = 0; i < 70; i++) { const a = some(i) * 6.3, px = (i % 2 ? N.x : RAMP.x) + (some(i + 50) - 0.5) * 2.2, pz = (i % 2 ? nf : RAMP.foot) + 0.1 + some(i + 90) ** 2 * 1.4, r = 0.05 + some(i + 20) * 0.05, h = ground(px, pz) + 0.012; if (Math.abs(px) < W - 0.2) k.beam([px - Math.cos(a) * r, h, pz - Math.sin(a) * r], [px + Math.cos(a) * r, h + 0.006, pz + Math.sin(a) * r], 0.008, 0.005, straw); }
  const face = atCoop((W + G) / 2, F + 0.07); return [{ text: 'HENS', ...face, y: y + ground((W + G) / 2, F) + 0.72, yaw, w: 0.85, h: 0.26, style: 'board' }];
}
/** The bunkhouse: two floors of cream boards under a dull red roof, a porch along each, a door and a window to every apartment, and a stair up the end. Those downstairs have a room behind them, which roomView.ts draws; the doors upstairs stay shut for now. */
function bunkhouse(k: Kit, heightAt: Height): Sign[] {
  const { half: W, back: B, front: F, porch: P, floor: L, storey: S, rise, doors, stair: s, posts } = BUNK, y = bunkLevel(heightAt), top = L + 2 * S, end = s.x + s.wide / 2, signs: Sign[] = [];
  const cream: Look = { layer: 'siding', tint: [1, 0.84, 0.6] }, trim: Look = { layer: 'trim' }, roof: Look = { layer: 'tin', tint: [0.62, 0.24, 0.19] }, glass: Look = { layer: 'plain', tint: [0.08, 0.11, 0.13], rough: 0.2 }, curtain: Look = { layer: 'plain', tint: [0.55, 0.5, 0.42], rough: 0.9 }, green: Look = { layer: 'plain', tint: [0.12, 0.2, 0.15], rough: 0.7 }, boot: Look = { layer: 'plain', tint: [0.12, 0.07, 0.04], rough: 0.8 };
  k.at(BUNK.x, y, BUNK.z, BUNK.yaw);
  // footing, body and roof
  k.box(0, -0.8, (B + F) / 2, 2 * W + 0.1, 0.8 + L, F - B + 0.1, concrete);
  const up1 = (h: { x: number; low: number; wide: number; tall: number }) => ({ ...h, low: h.low + L });
  wallWithHoles(k, F, 1, [-W, W], [L, top], ROOMS.flatMap((m) => holesOf(m, 'front')).map(up1), cream); wallWithHoles(k, B, -1, [-W, W], [L, top], ROOMS.flatMap((m) => holesOf(m, 'back')).map(up1), cream);
  k.face([[W, L, F], [W, L, B], [W, top, B], [W, top, F]], cream).face([[-W, L, B], [-W, L, F], [-W, top, F], [-W, top, B]], cream);
  for (const e of [-1, 1]) for (const z of [B, F]) k.box(e * W, L, z, 0.16, 2 * S, 0.16, trim);
  k.gable(0, top, (B + P) / 2, 2 * W, P - B, rise, 0.4, roof, cream).box(0, top - 0.2, P - 0.1, 2 * W, 0.2, 0.14, trim);
  for (const e of [-1, 1]) k.box(e * (W - 0.06), top - 0.2, (F + P) / 2, 0.12, 0.2, P - F, trim);
  k.box(4.2, top + 0.9, -1.8, 0.5, 1.7, 0.5, { layer: 'brick' });
  // the two porches
  k.box(0, -0.6, (F + P) / 2, 2 * W, 0.6 + L, P - F, plank).box((end - W) / 2, L + S - 0.16, (F + P) / 2, W + end, 0.16, P - F, plank);
  for (const x of posts) k.post(x, 0, P - 0.1, 0.14, top - 0.05, trim);
  k.post(end - 0.07, -0.4, P - 0.1, 0.14, L + S + 1.4, trim).post(end - 0.07, -0.4, F + 0.07, 0.14, L + S + 1.4, trim);
  for (const h of [0.5, 0.98]) k.beam([-W, L + S + h, P - 0.1], [end, L + S + h, P - 0.1], 0.06, 0.09, trim).beam([end - 0.07, L + S + h, F], [end - 0.07, L + S + h, P - 0.1], 0.06, 0.09, trim).beam([-W + 0.05, L + S + h, F], [-W + 0.05, L + S + h, P - 0.1], 0.06, 0.09, trim);
  for (let x = -W + 0.4; x < end - 0.2; x += 0.4) k.post(x, L + S, P - 0.1, 0.035, 0.98, trim);
  // the stair
  const steps = 14, up = L + S, run = s.top - s.foot;
  for (let i = 0; i < steps; i++) k.box(s.x, (up * (i + 1)) / steps - 0.06, s.foot + (run * (i + 0.5)) / steps, s.wide - 0.1, 0.06, run / steps + 0.04, gray);
  for (const e of [-1, 1]) { const x = s.x + e * (s.wide / 2 - 0.05); k.beam([x, -0.1, s.foot], [x, up - 0.1, s.top], 0.07, 0.28, gray); if (e > 0) k.beam([x, 0.95, s.foot], [x, up + 0.95, s.top], 0.06, 0.09, trim).post(x, -0.3, s.foot, 0.1, 1.3, trim); }
  // an apartment: a door with its number, a window, a lamp
  doors.forEach((d, i) => [0, 1].forEach((n) => {
    const f = L + n * S, bed = i + n * 4, name = BEDS[bed], x = d - 0.85, w = d + 0.75;
    const real = n === 0;
    if (!real) k.box(x, f, F + 0.02, 1.12, 2.16, 0.06, trim).box(x, f + 0.03, F + 0.05, 0.92, 2.02, 0.06, green).box(x + 0.34, f + 0.98, F + 0.1, 0.05, 0.05, 0.07, { layer: 'plain', tint: [0.6, 0.5, 0.25], rough: 0.4 });
    if (!real) k.box(w, f + 0.88, F + 0.02, 1.3, 1.16, 0.06, trim).box(w, f + 0.97, F + 0.05, 1.12, 0.98, 0.03, glass).box(w - 0.42, f + 0.97, F + 0.055, 0.26, 0.98, 0.03, curtain).box(w, f + 0.97, F + 0.07, 0.05, 0.98, 0.03, trim).box(w, f + 1.44, F + 0.07, 1.12, 0.05, 0.03, trim);
    k.box(x + 0.75, f + 1.85, F + 0.08, 0.12, 0.2, 0.14, { layer: 'plain', tint: [0.1, 0.1, 0.1], rough: 0.5 });
    if (!real) k.box(d + 0.7, f + 0.97, B - 0.02, 1.1, 0.9, 0.06, trim).box(d + 0.7, f + 1.05, B - 0.05, 0.94, 0.74, 0.04, glass);
    if (!real) signs.push({ ...atBunk(x, F + 0.1), yaw: BUNK.yaw, y: y + f + 1.68, text: name ? `${bed + 1} ${name.toUpperCase()}` : `${bed + 1}`, w: 0.86, h: 0.2, style: 'board' });
    if (name) for (const e of [0, 0.14]) k.box(x - 0.72 + e, f, F + 0.25, 0.1, 0.26, 0.12, boot).box(x - 0.72 + e, f, F + 0.35, 0.1, 0.09, 0.16, boot);
  }));
  // two chairs and a bench on the porch
  for (const x of [-3.9, 4.1]) { k.box(x, L + 0.42, F + 0.5, 0.5, 0.05, 0.46, plank).box(x, L + 0.47, F + 0.28, 0.5, 0.5, 0.04, plank); for (const i of [-0.21, 0.21]) for (const j of [0.3, 0.7]) k.post(x + i, L, F + j, 0.045, 0.42, gray); }
  k.at(BUNK.x, y, BUNK.z, BUNK.yaw);
  signs.push({ ...atBunk(2, P), yaw: BUNK.yaw, y: y + L + S - 0.34, text: 'BUNKHOUSE', w: 2.6, h: 0.42, style: 'depot' });
  k.box(2, L + S - 0.57, P - 0.06, 2.75, 0.46, 0.05, trim);
  return signs;
}
const DRAW: Record<BuildId, (k: Kit, heightAt: Height) => Sign[]> = { cover, silos, storage, garage, hunting, fishing, hydro, coop, bunkhouse };

/** What lies on top of a crate of each: how wide one is (m), and how many show. */
const TOPS: Record<Exclude<CropId, 'corn'>, { size: number; n: number }> = { potato: { size: SPUD, n: 12 }, carrot: { size: CARROT, n: 12 }, onion: { size: ONION, n: 12 }, tomato: { size: 0.09, n: 12 }, lettuce: { size: LETTUCE, n: 4 }, strawberry: { size: BERRY * 1.4, n: 24 } };
export type Produce = { fruit: BufferGeometry; loose: Loose };
/** The crates that wait on the pallets, with what is in them on top, and what shows in the bin. */
function createGoods(heightAt: Height, one: Mesh, { fruit, loose }: Produce) {
  const places: Vector3[] = [], group = new Group(), turned = new Quaternion().setFromEuler(new Euler(0, SHED.yaw, 0)), some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1, m4 = new Matrix4(), q = new Quaternion(), e = new Euler();
  const at = (x: number, y: number, out: number) => { const p = atShed(x, out); return new Vector3(p.x, heightAt(p.x, p.z) + y, p.z); };
  for (let l = 0; l < STACK.layers; l++) for (const px of [...PALLETS.x].reverse()) for (let j = 0; j < STACK.back; j++) for (let i = 0; i < STACK.across; i++) places.push(at(px + (i - 0.5) * (CRATE.wide + 0.03), 0.165 + l * CRATE.tall, PALLETS.out + (j - 0.5) * (CRATE.deep + 0.03)));
  const boxes = new InstancedMesh(one.geometry, one.material as Material, places.length), red = tomatoSkin(), BIN = 60;
  const tops = KEPT.map((c) => { const t = TOPS[c as keyof typeof TOPS], shape = c === 'tomato' ? { geometry: fruit, material: red } : loose[c as keyof Loose]; return { c, t, mesh: new InstancedMesh(shape.geometry, shape.material, places.length * t.n + BIN) }; });
  boxes.castShadow = boxes.receiveShadow = true; group.name = 'crates'; group.add(boxes, ...tops.map((t) => t.mesh));
  for (const m of [boxes, ...tops.map((t) => t.mesh)]) m.frustumCulled = false;
  const off = new Vector3(), scale = new Vector3();
  /** The `i`th thing in a tray this big round `mid`, in rows. */
  const lay = (t: (typeof tops)[number], mid: Vector3, i: number, n: number, wide: number, deep: number, seed: number) => {
    const cols = Math.max(1, Math.round(Math.sqrt((n * wide) / deep))), rows = Math.ceil(n / cols), r = Math.floor(i / cols), long = t.c === 'carrot', k = seed * 31 + i;
    off.set(((i % cols) + 0.5) / cols - 0.5 + (some(k) - 0.5) * 0.1, 0, (r + 0.5) / rows - 0.5 + (some(k + 7) - 0.5) * 0.1).multiply(scale.set(wide, 1, deep)).applyQuaternion(turned);
    q.setFromEuler(e.set(long ? some(k) * 6 : 0, long ? SHED.yaw + (some(k + 3) - 0.5) * 0.5 : some(k + 3) * 6.3, 0));
    t.mesh.setMatrixAt(t.mesh.count++, m4.compose(off.add(mid), q, scale.setScalar(t.t.size * (0.92 + some(k + 5) * 0.16))));
  };
  let shown = '';
  return {
    group,
    update(g: Garden) {
      const s = g.storage, all = held(g), key = `${has(g, 'storage')}|${KEPT.map((c) => `${s.crates[c]},${Math.ceil((s.loose[c] / Math.max(1, all)) * 20)}`).join()}|${Math.min(3, Math.ceil(all / 40))}`;
      if (key === shown) return;
      shown = key; boxes.count = 0;
      for (const t of tops) t.mesh.count = 0;
      for (const t of tops) for (let k = 0; k < s.crates[t.c] && boxes.count < places.length; k++) {
        const p = places[boxes.count]; boxes.setMatrixAt(boxes.count++, m4.compose(p, turned, scale.setScalar(1)));
        const mid = p.clone(); mid.y += CRATE.tall - 0.045;
        for (let i = 0; i < t.t.n; i++) lay(t, mid, i, t.t.n, CRATE.wide - 0.1, CRATE.deep - 0.1, boxes.count);
      }
      // the bin shows some of each, by how much of it there is
      const full = Math.min(1, all / 120), mid = at(VEG_BIN.x, 0.55 + full * 0.33, VEG_BIN.out), n = Math.round(BIN * Math.max(0.35, full));
      if (all) { const mix = KEPT.flatMap((c, i) => Array.from({ length: Math.ceil((s.loose[c] / all) * n) }, () => tops[i])).slice(0, BIN); mix.map((t, i) => ({ t, at: some(i * 3.1) })).sort((a, b) => a.at - b.at).forEach(({ t }, i) => lay(t, mid, i, mix.length, VEG_BIN.wide - 0.24, VEG_BIN.deep - 0.24, 99)); }
      for (const m of [boxes, ...tops.map((t) => t.mesh)]) { m.instanceMatrix.needsUpdate = true; m.visible = m.count > 0; }
    },
    warm(on: boolean) { shown = ''; if (on) for (const m of [boxes, ...tops.map((t) => t.mesh)]) m.count = Math.max(1, m.count); },
  };
}

/** The sign on its two posts, and a stake with a ribbon at each corner. */
function plot(id: BuildId, k: Kit, heightAt: Height): Sign[] {
  const { name, price, sign: s, corners } = BUILDS[id], y = heightAt(s.x, s.z), c = Math.cos(s.yaw), q = Math.sin(s.yaw), out = (d: number) => ({ x: s.x + q * d, z: s.z + c * d });
  k.at(s.x, y, s.z, s.yaw);
  for (const e of [-1, 1]) k.post(e * 0.78, -0.4, -0.05, 0.1, 2.05, gray);
  k.box(0, 0.86, 0, 1.9, 0.7, 0.04, plank);
  for (const p of corners) k.at(p.x, heightAt(p.x, p.z), p.z, 0.4).post(0, -0.3, 0, 0.055, 1.25, gray).box(0, 0.78, 0, 0.075, 0.1, 0.075, ribbon).box(0.12, 0.8, 0, 0.2, 0.05, 0.01, ribbon);
  const face = { ...out(0.02), yaw: s.yaw };
  return [{ ...face, text: name.toUpperCase(), y: y + 1.38, w: 1.8, h: 0.32, style: 'board' }, { ...face, text: `BUY BY PHONE  $${price.toLocaleString('en-US')}`, y: y + 1.04, w: 1.8, h: 0.32, style: 'paint' }];
}

export type BaseView = { object: Object3D; update(g: Garden): void; ready(on: boolean): void };
export function createBaseView(heightAt: Height, { mesh, model }: Pick<Buildings, 'mesh' | 'model'>, produce: Produce): BaseView {
  const object = new Group(), make = (id: BuildId, draw: (k: Kit) => Sign[], name: string) => { const g = new Group(), kit = new Kit(), signs = draw(kit); g.name = `${name} ${id}`; g.add(mesh(kit, g.name)); if (signs.length) g.add(createSigns(signs)); object.add(g); return g; };
  const all = BUILD_IDS.map((id) => ({ id, up: make(id, (k) => DRAW[id](k, heightAt), 'built'), plot: make(id, (k) => plot(id, k, heightAt), 'plot') }));
  for (const [i, s] of (BUILDS.silos.round ?? []).entries()) all.find((b) => b.id === 'silos')!.up.add(model('silo', s.x, s.z, BUILDS.silos.yaw + i * 1.3));
  const store = all.find((b) => b.id === 'storage')!.up, shed = model('machine-shed', SHED.x, SHED.z, SHED.yaw), one = new Kit(), goods = createGoods(heightAt, (crate(one, 0, 0, 0), mesh(one, 'crate')), produce);
  shed.position.y = Math.min(...BUILDS.storage.corners.map((c) => heightAt(c.x, c.z))); store.add(shed, goods.group);
  // the one you place yourself is made again wherever it stands
  const shack = all.find((b) => b.id === 'fishing')!; let where = '';
  const settle = (g: Garden) => {
    const p = poseOf(g, 'fishing'), key = `${p.x} ${p.z} ${p.yaw}`;
    if (key === where) return;
    where = key; object.remove(shack.up);
    shack.up.traverse((o) => { (o as Mesh).geometry?.dispose(); });
    shack.up = make('fishing', (k) => fishing(k, heightAt, p), 'built');
  };
  let warming = false;
  object.name = 'home base';
  return {
    object,
    update(g) { if (!warming && has(g, 'fishing')) settle(g); if (!warming) for (const b of all) { b.up.visible = has(g, b.id); b.plot.visible = !b.up.visible && !placeable(b.id); } if (!warming) goods.update(g); },
    ready(on) { warming = on; goods.warm(on); object.traverse((o) => { if (on) o.visible = true; o.frustumCulled = !on; }); },
  };
}
