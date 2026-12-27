/** Draws the home base: a sign and corner stakes where a building can go, and the building once you have put it up. All cut from the same kit and worn textures as the rest of the farm. */
import { Group, type Object3D } from 'three/webgpu';
import { Kit, type Look } from '../world/kit';
import type { Buildings } from '../world/buildings';
import { createSigns, type Sign } from '../world/signs';
import { BUILDS, BUILD_IDS, COVER, HATCH, LIFT, SILOS, has, type BuildId } from './base';
import type { Garden } from './garden';
import { PITS, yard } from './machines';

const gray: Look = { layer: 'wood', tint: [0.86, 0.84, 0.8] }, frame: Look = { layer: 'wood', tint: [0.68, 0.62, 0.54] }, tin: Look = { layer: 'tin' }, red: Look = { layer: 'red' }, plank: Look = { layer: 'planks' }, ribbon: Look = { layer: 'plain', tint: [0.85, 0.24, 0.06], rough: 0.8 }, concrete: Look = { layer: 'concrete' }, gravel: Look = { layer: 'concrete', tint: [1, 0.66, 0.38], rough: 1 };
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
/** How tall the silos are, and how high the lift stands over them (m). */
const TALL = 16.18, HEAD = 18.6;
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
  for (const p of PITS) {
    const w = 2.4, d = 2.8;
    k.at(p.x, heightAt(p.x, p.z), p.z, yaw).box(0, 0.03, 0, w, 0.02, d, dark);
    for (const e of [-1, 1]) k.box((e * w) / 2, 0.02, 0, 0.12, 0.06, d + 0.12, bar).box(0, 0.02, (e * d) / 2, w, 0.06, 0.12, bar);
    for (let i = 1; i < 16; i++) k.box(-w / 2 + (i * w) / 16, 0.045, 0, 0.04, 0.03, d, bar);
  }
  const face = yard(LIFT.west, LIFT.south - 0.5);
  return [{ text: 'CORN', x: face.x, z: face.z, y: y + 1.62 + 0.3, yaw: yaw + Math.PI, w: 1.2, h: 0.4, style: 'board' }];
}
const DRAW: Record<BuildId, (k: Kit, heightAt: Height) => Sign[]> = { cover, silos };

/** The sign on its two posts, and a stake with a ribbon at each corner. */
function plot(id: BuildId, k: Kit, heightAt: Height): Sign[] {
  const { name, price, sign: s, corners } = BUILDS[id], y = heightAt(s.x, s.z), c = Math.cos(s.yaw), q = Math.sin(s.yaw), out = (d: number) => ({ x: s.x + q * d, z: s.z + c * d });
  k.at(s.x, y, s.z, s.yaw);
  for (const e of [-1, 1]) k.post(e * 0.78, -0.4, -0.05, 0.1, 2.05, gray);
  k.box(0, 0.86, 0, 1.9, 0.7, 0.04, plank);
  for (const p of corners) k.at(p.x, heightAt(p.x, p.z), p.z, 0.4).post(0, -0.3, 0, 0.055, 1.25, gray).box(0, 0.78, 0, 0.075, 0.1, 0.075, ribbon).box(0.12, 0.8, 0, 0.2, 0.05, 0.01, ribbon);
  const face = { ...out(0.02), yaw: s.yaw };
  return [{ ...face, text: name.toUpperCase(), y: y + 1.38, w: 1.8, h: 0.32, style: 'board' }, { ...face, text: `BUILD IT  $${price.toLocaleString('en-US')}`, y: y + 1.04, w: 1.8, h: 0.32, style: 'paint' }];
}

export type BaseView = { object: Object3D; update(g: Garden): void; ready(on: boolean): void };
export function createBaseView(heightAt: Height, { mesh, model }: Pick<Buildings, 'mesh' | 'model'>): BaseView {
  const object = new Group(), make = (id: BuildId, draw: (k: Kit) => Sign[], name: string) => { const g = new Group(), kit = new Kit(), signs = draw(kit); g.name = `${name} ${id}`; g.add(mesh(kit, g.name)); if (signs.length) g.add(createSigns(signs)); object.add(g); return g; };
  const all = BUILD_IDS.map((id) => ({ id, up: make(id, (k) => DRAW[id](k, heightAt), 'built'), plot: make(id, (k) => plot(id, k, heightAt), 'plot') }));
  for (const [i, s] of (BUILDS.silos.round ?? []).entries()) all.find((b) => b.id === 'silos')!.up.add(model('silo', s.x, s.z, BUILDS.silos.yaw + i * 1.3));
  let warming = false;
  object.name = 'home base';
  return {
    object,
    update(g) { if (!warming) for (const b of all) { b.up.visible = has(g, b.id); b.plot.visible = !b.up.visible; } },
    ready(on) { warming = on; object.traverse((o) => { if (on) o.visible = true; o.frustumCulled = !on; }); },
  };
}
