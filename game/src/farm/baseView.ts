/** Draws the home base: a sign and corner stakes where a building can go, and the building once you have put it up. All cut from the same kit and worn textures as the rest of the farm. */
import { Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material, type Mesh, type Object3D } from 'three/webgpu';
import { Kit, type Look } from '../world/kit';
import type { Buildings } from '../world/buildings';
import { createSigns, type Sign } from '../world/signs';
import { AWNING, BENCH, BUILDS, BUILD_IDS, COVER, HATCH, LIFT, PALLETS, SILOS, VEG_BIN, has, type BuildId } from './base';
import type { Loose } from './cornView';
import type { CropId, Garden } from './garden';
import { BERRY, CARROT, HEAD as LETTUCE, ONION, SPUD, tomatoSkin } from './held';
import { HOPPER, PITS, SHED, atShed, yard } from './machines';
import { KEPT, held } from './storage';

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
const DRAW: Record<BuildId, (k: Kit, heightAt: Height) => Sign[]> = { cover, silos, storage };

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
  return [{ ...face, text: name.toUpperCase(), y: y + 1.38, w: 1.8, h: 0.32, style: 'board' }, { ...face, text: `BUILD IT  $${price.toLocaleString('en-US')}`, y: y + 1.04, w: 1.8, h: 0.32, style: 'paint' }];
}

export type BaseView = { object: Object3D; update(g: Garden): void; ready(on: boolean): void };
export function createBaseView(heightAt: Height, { mesh, model }: Pick<Buildings, 'mesh' | 'model'>, produce: Produce): BaseView {
  const object = new Group(), make = (id: BuildId, draw: (k: Kit) => Sign[], name: string) => { const g = new Group(), kit = new Kit(), signs = draw(kit); g.name = `${name} ${id}`; g.add(mesh(kit, g.name)); if (signs.length) g.add(createSigns(signs)); object.add(g); return g; };
  const all = BUILD_IDS.map((id) => ({ id, up: make(id, (k) => DRAW[id](k, heightAt), 'built'), plot: make(id, (k) => plot(id, k, heightAt), 'plot') }));
  for (const [i, s] of (BUILDS.silos.round ?? []).entries()) all.find((b) => b.id === 'silos')!.up.add(model('silo', s.x, s.z, BUILDS.silos.yaw + i * 1.3));
  const store = all.find((b) => b.id === 'storage')!.up, shed = model('machine-shed', SHED.x, SHED.z, SHED.yaw), one = new Kit(), goods = createGoods(heightAt, (crate(one, 0, 0, 0), mesh(one, 'crate')), produce);
  shed.position.y = Math.min(...BUILDS.storage.corners.map((c) => heightAt(c.x, c.z))); store.add(shed, goods.group);
  let warming = false;
  object.name = 'home base';
  return {
    object,
    update(g) { if (!warming) for (const b of all) { b.up.visible = has(g, b.id); b.plot.visible = !b.up.visible; } if (!warming) goods.update(g); },
    ready(on) { warming = on; goods.warm(on); object.traverse((o) => { if (on) o.visible = true; o.frustumCulled = !on; }); },
  };
}
