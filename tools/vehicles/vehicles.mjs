// Builds the placeholder vehicles as .glb files. They are looks only: nothing in the game loads them yet.
//   node tools/vehicles/vehicles.mjs <threejs-worldgen folder> <folder to write to>
// Shapes are ours. The mesh builder is from threejs-worldgen (AskAlice, Apache 2.0, commit 625146f).
// Metres, y up, front towards +z, ground at y = 0. Wheels, reels, tailgates and loads are separate named nodes.
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [KIT, OUT] = process.argv.slice(2);
if (!KIT || !OUT) throw new Error('usage: node vehicles.mjs <threejs-worldgen folder> <out folder>');
const { MeshBuilder, paint: mk } = await import(pathToFileURL(resolve(KIT, 'packages/vehicles/src/mesh.ts')).href);
mkdirSync(OUT, { recursive: true });

// ---- paints. `paint` of 1 or 2 means the main or second body colour, which is one value on the material.
const PLAIN = 0, GLASS = 1, METAL = 2, RUBBER = 4, LIGHT = 5;
const BODY = mk('#ffffff', 1), BODY2 = mk('#ffffff', 2), DIRTY = mk('#b9a48c', 1), DIRTY2 = mk('#b9a48c', 2);
const TYRE = mk('#1d1c1b', 0, 0, RUBBER), BLACK = mk('#1a1b1c', 0, 0, RUBBER), LINER = mk('#2a2b2c', 0, 0, RUBBER);
const FRAME = mk('#2c2a28'), STEEL = mk('#8d8f8e', 0, 0, METAL), ALU = mk('#a9adad', 0, 0, METAL), RUST = mk('#6d4a35');
const RIM = mk('#c9c4b6'), PANE = mk('#18222a', 0, 0, GLASS), HEAD = mk('#e6e2d2', 0, 0, LIGHT), TAIL = mk('#8e1a18', 0, 0, LIGHT), AMBER = mk('#c87a1c', 0, 0, LIGHT);
const WOOD = mk('#7b6044'), WOOD2 = mk('#6b5239'), GRAIN = mk('#d9a93f'), SEAT = mk('#4a4038'), WHITE = mk('#e6e3da');

// ---- a vehicle: a fixed body, moving or removable parts, and empty nodes that mark where cargo goes
class Vehicle {
  constructor(name, colour, second) { Object.assign(this, { name, colour, second, parts: [], spots: [] }); this.body = this.part('body'); }
  part(name, at = [0, 0, 0], turn = 0) { const m = new MeshBuilder(); this.parts.push({ name, m, at, turn }); return m; }
  again(name, m, at, turn = 0) { this.parts.push({ name, m, at, turn }); }
  spot(name, at) { this.spots.push({ name, at }); }
  wheels(names, m, x, r, z) { [1, -1].forEach((s, i) => this.again(names[i], m, [s * x, r, z], s < 0 ? Math.PI : 0)); }
}

// ---- shapes
/** A dished disc facing along x (`d` 1 or -1): [radius, offset] points from the rim to the middle. */
const dish = (m, pts, paint, d, seg) => { for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < seg; k++) { const p = ([r, x], q) => [x, Math.cos((q / seg) * Math.PI * 2) * r, Math.sin((q / seg) * Math.PI * 2) * r]; m.face([p(pts[i], k), p(pts[i], k + 1), p(pts[i + 1], k + 1), p(pts[i + 1], k)], paint, [-9 * d, 0, 0]); } };
/** A road tyre and steel rim; the outer face looks towards +x. */
function wheel(r, w, { rim = RIM, ratio = 0.6, lugs = 0, twin = false, seg = 22 } = {}) {
  const m = new MeshBuilder();
  const one = (x) => m.group([x, 0, 0], [0, 0, 0], () => {
    const h = w / 2, a = r * ratio;
    m.lathe('x', [0, 0, 0], [[a, -h * 0.8], [r * 0.9, -h], [r, -h * 0.7], [r, h * 0.7], [r * 0.9, h], [a, h * 0.8]], TYRE, seg);
    dish(m, [[a, -h * 0.8], [0, -h * 0.5]], FRAME, -1, seg);
    dish(m, [[a, h * 0.8], [a * 0.9, h * 0.72], [a * 0.8, h * 0.35], [a * 0.42, h * 0.45], [a * 0.36, h * 0.75], [0, h * 0.78]], rim, 1, seg);
    for (let k = 0; k < 6; k++) { const t = (k / 6) * Math.PI * 2; m.cylinder('x', [h * 0.42, Math.cos(t) * a * 0.62, Math.sin(t) * a * 0.62], a * 0.09, 0.03, FRAME, 6); }
    for (let k = 0; k < lugs; k++) for (const s of [-1, 1]) {
      const t = ((k + (s > 0 ? 0.5 : 0)) / lugs) * Math.PI * 2, u = t + 0.2, R = r + 0.012;
      m.beam([s * 0.02, Math.cos(t) * R, Math.sin(t) * R], [s * h * 0.95, Math.cos(u) * (R - 0.02), Math.sin(u) * (R - 0.02)], 0.06, TYRE);
    }
  });
  if (twin) { one(w / 2 + 0.02); one(-w / 2 - 0.02); } else one(0);
  return m;
}

/** A body section along z with wheel arches cut out of the bottom and a bevelled top edge. */
function slab(m, { z0, z1, bot, top, half, arches = [], paint = BODY, dirt = DIRTY, dirtTo = 0, split = 0, lower = paint, bevel = 0.05, extra = [], ends = true }) {
  const f = (v, z) => (typeof v === 'function' ? v(z) : v);
  const zs = new Set([z0, z1, ...extra]);
  for (const a of arches) for (let k = 0; k <= 10; k++) { const z = a.z + Math.cos((k / 10) * Math.PI) * a.r; if (z > z0 && z < z1) zs.add(z); }
  const list = [...zs].sort((a, b) => a - b);
  const low = (z) => { let y = f(bot, z); for (const a of arches) { const d = Math.abs(z - a.z); if (d < a.r) y = Math.max(y, a.y + Math.sqrt(a.r * a.r - d * d)); } return y; };
  const ring = (z) => { const b = low(z), t = f(top, z), h = f(half, z), c = (y) => Math.min(Math.max(y, b), t - bevel); return [[h * 0.985, b], [h, c(dirtTo)], [h, c(split)], [h, Math.max(b, t - bevel)], [h - bevel, t]]; };
  const tint = [dirt, lower, paint, paint];
  for (let i = 0; i < list.length - 1; i++) {
    const za = list[i], zb = list[i + 1], A = ring(za), B = ring(zb), mid = [0, (A[0][1] + A[4][1] + B[0][1] + B[4][1]) / 4, (za + zb) / 2];
    for (const s of [1, -1]) for (let j = 0; j < 4; j++) m.face([[s * A[j][0], A[j][1], za], [s * B[j][0], B[j][1], zb], [s * B[j + 1][0], B[j + 1][1], zb], [s * A[j + 1][0], A[j + 1][1], za]], tint[j], mid);
    m.face([[A[4][0], A[4][1], za], [B[4][0], B[4][1], zb], [-B[4][0], B[4][1], zb], [-A[4][0], A[4][1], za]], paint, mid);
    m.face([[A[0][0], A[0][1], za], [B[0][0], B[0][1], zb], [-B[0][0], B[0][1], zb], [-A[0][0], A[0][1], za]], BLACK, mid);
  }
  for (const a of arches) { const b = f(bot, a.z), t = a.y + a.r * 0.8; m.box([0, (b + t) / 2, a.z], [f(half, a.z) * 1.3, t - b, a.r * 1.15], BLACK); } // so no daylight shows over the wheels
  if (ends) for (const [z, d] of [[z0, 1], [z1, -1]]) { const R = ring(z); for (let j = 0; j < 4; j++) m.face([[R[j][0], R[j][1], z], [R[j + 1][0], R[j + 1][1], z], [-R[j + 1][0], R[j + 1][1], z], [-R[j][0], R[j][1], z]], tint[j], [0, (R[0][1] + R[4][1]) / 2, z + d]); }
}

/** A tapered box (cab, hopper): bottom and top rectangles. Returns its faces so panes can be laid on them. */
function taper(m, { y0, y1, b, t, paint = BODY, open = false, inner = null }) {
  const c = (r, y) => [[-r[0], y, r[1]], [r[0], y, r[1]], [r[0], y, r[2]], [-r[0], y, r[2]]]; // half width, back z, front z
  const B = c(b, y0), T = c(t, y1), mid = [0, (y0 + y1) / 2, (b[1] + b[2] + t[1] + t[2]) / 4];
  const faces = { back: [B[1], B[0], T[0], T[1]], right: [B[2], B[1], T[1], T[2]], front: [B[3], B[2], T[2], T[3]], left: [B[0], B[3], T[3], T[0]] };
  for (const f of Object.values(faces)) { m.face(f, paint, mid); if (inner) { const k = 0.05, n = f.map((p) => [p[0] - Math.sign(p[0]) * k, p[1], p[2] + (p[2] > mid[2] ? -k : k)]); m.face(n, inner, [mid[0] + (f === faces.right ? 9 : f === faces.left ? -9 : 0), mid[1], mid[2] + (f === faces.front ? 9 : f === faces.back ? -9 : 0)]); } }
  m.face(B, inner ?? paint, inner ? [0, y0 - 1, mid[2]] : mid);
  if (inner) m.face(B, paint, [0, y0 + 1, mid[2]]);
  if (!open) m.face(T, paint, mid);
  return { faces, mid };
}
/** A flat panel laid on a face, from u0..u1 across and v0..v1 up. */
function pane(m, shape, side, u0, u1, v0, v1, paint = PANE, off = 0.012) {
  const [a, b, c, d] = shape.faces[side], L = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k), at = (u, v) => L(L(a, b, u), L(d, c, u), v);
  const q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], e = b.map((v, i) => v - a[i]), g = d.map((v, i) => v - a[i]);
  let n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; const l = Math.hypot(...n), c0 = q[0].map((v, i) => v - shape.mid[i]);
  const s = Math.sign(n[0] * c0[0] + n[1] * c0[1] + n[2] * c0[2]) / l; n = n.map((v) => v * s * off);
  m.face(q.map((p) => p.map((v, i) => v + n[i])), paint, shape.mid);
}
const both = (fn) => { fn(1); fn(-1); };
const heap = (m, hw, z0, z1, y, h, paint = GRAIN) => { // a pile that slopes to its edges
  const N = 6, M = 8, at = (i, j) => { const u = i / N * 2 - 1, v = j / M * 2 - 1; return [u * hw, y + h * (1 - Math.abs(u) ** 1.7) * (1 - Math.abs(v) ** 2.2), z0 + (z1 - z0) * j / M]; };
  const rows = []; for (let j = 0; j <= M; j++) rows.push(Array.from({ length: N + 1 }, (_, i) => at(i, j)));
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) m.face([rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]], paint, [0, y - 5, (z0 + z1) / 2]);
};
const crate = (m, c, s, paint = WOOD) => { m.box(c, s, paint); for (const k of [-0.3, 0, 0.3]) m.box([c[0], c[1] + k * s[1], c[2]], [s[0] + 0.02, s[1] * 0.2, s[2] + 0.02], k ? WOOD2 : paint); };
const cooler = (m, c, s) => { m.box(c, s, mk('#3f6f86')); m.box([c[0], c[1] + s[1] / 2 + 0.03, c[2]], [s[0] + 0.03, 0.07, s[2] + 0.03], WHITE); };
/** Drawbar from the front of a towed thing to its eye. */
const drawbar = (m, y, z, eye, w = 0.5) => { both((s) => m.beam([s * w, y, z], [0, 0.48, eye], 0.09, FRAME)); m.tube('y', [0, 0.48, eye + 0.06], 0.08, 0.045, 0.05, STEEL, 10); m.beam([0.12, y, z + 0.35], [0.12, 0.14, z + 0.35], 0.06, FRAME); m.box([0.12, 0.12, z + 0.35], [0.2, 0.03, 0.2], FRAME); };
const seam = (m, x, z, y0, y1) => both((s) => m.box([s * x, (y0 + y1) / 2, z], [0.008, y1 - y0, 0.014], BLACK));

// ---- one pickup, five owners
function pickup(name, colour, { second, twoTone = false, fender = null, rim = RIM, extras }) {
  const v = new Vehicle(name, colour, second), m = v.body, W = 0.97, r = 0.39, fz = 1.72, rz = -1.5, arch = (z) => ({ z, y: r, r: 0.47 });
  const lower = twoTone ? BODY2 : BODY, dirt = twoTone ? DIRTY2 : DIRTY, skin = { split: twoTone ? 0.92 : 0, lower, dirt, dirtTo: 0.6 };
  slab(m, { z0: -0.42, z1: 2.55, bot: 0.45, top: (z) => (z > 1.12 ? 1.16 - (z - 1.12) * 0.05 : 1.16), half: (z) => (z > 2.35 ? W - (z - 2.35) * 0.2 : W), arches: [arch(fz)], extra: [1.12, 2.35], ...skin });
  if (fender) both((s) => { if (s > 0) for (let k = 0; k < 8; k++) { const t0 = (k / 8) * Math.PI, t1 = ((k + 1) / 8) * Math.PI, p = (t, y) => [W + 0.006, y ?? r + Math.sin(t) * 0.475, fz + Math.cos(t) * 0.475]; m.face([p(t0), p(t1), p(t1, 1.1), p(t0, 1.1)], fender, [0, 0.8, fz]); } });
  m.box([0, 1.155, 1.85], [1.2, 0.05, 1.2], BODY, [0.92, 0.96]); // raised hood centre
  const cab = taper(m, { y0: 1.15, y1: 1.76, b: [0.93, -0.38, 1.12], t: [0.78, -0.26, 0.52] });
  m.box([0, 1.775, 0.13], [1.5, 0.035, 0.72], BODY, [0.93, 0.9]);
  pane(m, cab, 'front', 0.06, 0.94, 0.1, 0.92); pane(m, cab, 'back', 0.12, 0.88, 0.18, 0.86);
  pane(m, cab, 'left', 0.12, 0.66, 0.08, 0.9); pane(m, cab, 'right', 0.34, 0.88, 0.08, 0.9);
  // bed: floor over the axle, thin sides, a headboard; the tailgate is its own part
  slab(m, { z0: -2.6, z1: -0.46, bot: 0.45, top: 0.88, half: W, arches: [arch(rz)], bevel: 0.01, paint: lower, ...skin, split: 0 });
  both((s) => m.box([s * (W - 0.04), 1.02, -1.53], [0.08, 0.28, 2.14], BODY));
  both((s) => m.box([s * (W - 0.05), 1.17, -1.53], [0.11, 0.035, 2.14], BLACK));
  m.box([0, 1.02, -0.5], [W * 2 - 0.1, 0.3, 0.07], BODY); m.box([0, 0.89, -1.55], [W * 2 - 0.17, 0.02, 2.05], LINER);
  both((s) => m.box([s * 0.77, 0.98, rz], [0.24, 0.18, 0.8], LINER, [1, 0.75]));
  const gate = v.part('tailgate', [0, 0.88, -2.58]); gate.box([0, 0.15, 0], [W * 2 - 0.17, 0.31, 0.06], BODY); gate.box([0, 0.2, -0.035], [0.22, 0.05, 0.015], BLACK);
  // nose, tail and trim
  m.box([0, 0.9, 2.545], [1.72, 0.32, 0.04], BLACK); for (let i = 0; i < 4; i++) m.box([0, 0.79 + i * 0.075, 2.57], [1.05, 0.022, 0.02], STEEL);
  both((s) => { m.box([s * 0.7, 0.93, 2.57], [0.28, 0.19, 0.03], HEAD); m.box([s * 0.7, 0.785, 2.57], [0.28, 0.06, 0.03], AMBER); m.box([s * 0.93, 0.92, -2.61], [0.1, 0.32, 0.035], TAIL); m.box([s * 0.93, 0.75, -2.61], [0.1, 0.07, 0.036], HEAD); });
  m.box([0, 0.56, 2.68], [1.94, 0.2, 0.16], STEEL, [0.98, 0.8]); m.box([0, 0.55, -2.72], [1.9, 0.18, 0.18], STEEL); m.box([0, 0.65, -2.72], [0.5, 0.02, 0.18], BLACK);
  both((s) => { m.beam([s * 0.93, 1.2, 0.86], [s * 1.1, 1.28, 0.86], 0.03, BLACK); m.box([s * 1.12, 1.3, 0.86], [0.05, 0.24, 0.17], BLACK); m.box([s * 0.975, 1.02, -0.13], [0.02, 0.035, 0.15], STEEL); m.box([s * 0.52, 0.45, 0], [0.09, 0.16, 5], FRAME); m.box([s * 0.985, 0.78, 0.35], [0.012, 0.035, 1.4], BLACK); });
  seam(m, 0.972, -0.24, 0.55, 1.14); seam(m, 0.972, 1.06, 0.6, 1.14); m.box([0, 0.55, 2.77], [0.34, 0.12, 0.01], WHITE); m.box([0, 0.55, -2.82], [0.34, 0.12, 0.01], WHITE);
  m.cylinder('z', [0.62, 0.36, -2.4], 0.035, 0.7, STEEL, 8); m.beam([0, 0.45, -2.6], [0, 0.45, -2.95], 0.07, FRAME); m.ellipsoid([0, 0.53, -2.92], [0.035, 0.035, 0.035], STEEL, 8, 5);
  const w = wheel(r, 0.24, { rim }); v.wheels(['wheel_front_left', 'wheel_front_right'], w, 0.81, r, fz); v.wheels(['wheel_rear_left', 'wheel_rear_right'], w, 0.81, r, rz);
  v.spot('cargo_bed', [0, 0.9, -1.5]); v.spot('hitch', [0, 0.53, -2.92]); v.spot('driver', [0.42, 0.85, 0.3]); extras?.(v, m); return v;
}
const all = [];
all.push(pickup('farmhand-pickup', '#6d8496', { fender: mk('#8a6a50'), extras(v, m) {
  m.box([0, 1.2, -0.72], [1.84, 0.28, 0.4], ALU); m.box([0, 1.35, -0.72], [1.87, 0.03, 0.43], STEEL); both((s) => m.box([s * 0.5, 1.27, -0.93], [0.1, 0.06, 0.02], BLACK));
} }));
all.push(pickup('hunter-pickup', '#5a5f41', { rim: mk('#3a3a36'), extras(v, m) {
  const G = mk('#33372a'); // front cargo rack, open bed with rails, cooler and a lidded box
  const R = v.part('rack_front', [0, 0, 0]);
  for (const x of [-0.8, -0.27, 0.27, 0.8]) R.beam([x, 0.72, 2.72], [x, 0.72, 3.42], 0.045, G); for (const z of [2.72, 2.95, 3.18, 3.42]) R.beam([-0.82, 0.72, z], [0.82, 0.72, z], 0.045, G);
  both((s) => { R.beam([s * 0.82, 0.72, 3.42], [s * 0.82, 0.98, 3.42], 0.045, G); R.beam([s * 0.82, 0.98, 2.76], [s * 0.82, 0.98, 3.42], 0.04, G); R.beam([s * 0.82, 0.72, 2.76], [s * 0.82, 0.98, 2.76], 0.045, G); R.beam([s * 0.5, 0.45, 2.5], [s * 0.5, 0.7, 3.2], 0.05, G); }); R.beam([-0.82, 0.98, 3.42], [0.82, 0.98, 3.42], 0.04, G);
  both((s) => { for (const z of [-0.6, -1.25, -1.9, -2.5]) m.beam([s * 0.92, 1.18, z], [s * 0.92, 1.48, z], 0.04, G); for (const y of [1.34, 1.48]) m.beam([s * 0.92, y, -0.58], [s * 0.92, y, -2.52], 0.04, G); });
  const c = v.part('cooler', [-0.5, 1.08, -0.85]); cooler(c, [0, 0, 0], [0.7, 0.34, 0.42]); const b = v.part('supply_box', [0.45, 1.07, -0.85]); crate(b, [0, 0, 0], [0.65, 0.34, 0.42], G);
  m.box([0.0, 1.83, 0.1], [0.26, 0.08, 0.14], AMBER); v.spot('cargo_front', [0, 0.76, 3.05]);
} }));
all.push(pickup('smoker-pickup', '#8a3026', { second: '#d9cfb4', twoTone: true, extras(v, m) {
  both((s) => { for (const z of [-0.62, -1.3, -1.95, -2.48]) m.box([s * 0.92, 1.5, z], [0.05, 0.68, 0.07], WOOD2); for (const y of [1.36, 1.56, 1.76]) m.box([s * 0.89, y, -1.55], [0.03, 0.13, 1.98], WOOD); });
  const L = v.part('load_wood', [0, 0.9, -1.5]); let k = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 7 - (j % 2); i++) { const q = 0.105 + ((k * 7) % 5) * 0.004; L.cylinder('z', [-0.72 + (j % 2) * 0.12 + i * 0.24, 0.11 + j * 0.19, ((k++ * 13) % 7) * 0.02 - 0.06], q, 1.5, mk('#5b4531'), 8, q, mk('#c39a63')); }
} }));
all.push(pickup('fisher-pickup', '#4f7f7a', { extras(v, m) {
  for (const z of [-0.55, -1.5]) { both((s) => m.beam([s * 0.88, 1.17, z], [s * 0.8, 1.86, z], 0.045, FRAME)); m.beam([-0.8, 1.86, z], [0.8, 1.86, z], 0.045, FRAME); }
  const R = v.part('rods', [0, 1.9, -0.9]); for (const x of [-0.5, -0.25, 0.25, 0.5]) { R.cylinder('z', [x, 0, 0], 0.012, 2.3, mk('#3a2c22'), 6, 0.005); R.cylinder('z', [x, 0, -1.0], 0.02, 0.36, WOOD, 6); R.cylinder('x', [x, -0.05, -0.78], 0.045, 0.05, STEEL, 10); }
  const c = v.part('cooler', [0, 1.1, -0.95]); cooler(c, [0, 0, 0], [1.05, 0.38, 0.5]); const b = v.part('tackle_box', [0.55, 1.0, -1.6]); b.box([0, 0, 0], [0.45, 0.2, 0.25], mk('#7a2f28')); b.box([0, 0.13, 0], [0.18, 0.03, 0.04], BLACK);
} }));

// ---- butcher's van
{
  const v = new Vehicle('butcher-van', '#dcd6c6'), m = v.body, r = 0.36, W = 0.98, A = (z) => ({ z, y: r, r: 0.44 });
  slab(m, { z0: -2.5, z1: 2.4, bot: 0.38, top: (z) => (z > 1.62 ? 1.2 - (z - 1.62) * 0.2 : 1.2), half: (z) => (z > 2.15 ? W - (z - 2.15) * 0.25 : W), arches: [A(1.62), A(-1.5)], extra: [1.62, 2.15], dirtTo: 0.55 });
  const t = taper(m, { y0: 1.19, y1: 2.2, b: [0.955, -2.48, 1.72], t: [0.84, -2.4, 0.82] }); m.box([0, 2.22, -0.8], [1.6, 0.05, 3.1], BODY, [0.9, 0.96]);
  pane(m, t, 'front', 0.06, 0.94, 0.1, 0.88); pane(m, t, 'left', 0.76, 0.93, 0.08, 0.7); pane(m, t, 'right', 0.07, 0.24, 0.08, 0.7); pane(m, t, 'back', 0.08, 0.46, 0.3, 0.8); pane(m, t, 'back', 0.54, 0.92, 0.3, 0.8);
  m.box([0, 1.2, -2.5], [0.014, 1.5, 0.02], BLACK); for (const z of [0.62, 1.52, -0.75]) seam(m, 0.982, z, 0.5, 1.2); both((s) => { m.box([s * 0.985, 1.17, -0.9], [0.02, 0.03, 2.6], BLACK); m.box([s * 0.985, 1.02, 0.75], [0.02, 0.035, 0.14], BLACK); m.box([s * 0.985, 0.72, 0], [0.015, 0.06, 2.2], BLACK); });
  m.box([0, 0.86, 2.4], [1.75, 0.26, 0.05], BLACK); for (let i = 0; i < 3; i++) m.box([0, 0.78 + i * 0.08, 2.43], [1.0, 0.025, 0.02], STEEL);
  both((s) => { m.box([s * 0.68, 0.87, 2.43], [0.26, 0.2, 0.03], HEAD); m.box([s * 0.87, 0.87, 2.41], [0.09, 0.2, 0.05], AMBER); m.box([s * 0.9, 0.98, -2.51], [0.12, 0.36, 0.03], TAIL); m.beam([s * 0.94, 1.3, 1.3], [s * 1.1, 1.36, 1.3], 0.03, BLACK); m.box([s * 1.12, 1.38, 1.3], [0.05, 0.27, 0.17], BLACK); });
  m.box([0, 0.5, 2.48], [1.9, 0.18, 0.16], BLACK); m.box([0, 0.5, -2.56], [1.9, 0.18, 0.16], BLACK); m.box([0, 2.33, -0.9], [0.95, 0.2, 0.8], WHITE, [0.85, 0.85]); m.box([0, 0.5, 2.57], [0.34, 0.12, 0.01], WHITE);
  const w = wheel(r, 0.22); v.wheels(['wheel_front_left', 'wheel_front_right'], w, 0.83, r, 1.62); v.wheels(['wheel_rear_left', 'wheel_rear_right'], w, 0.83, r, -1.5);
  v.spot('cargo_back', [0, 0.75, -1.5]); v.spot('driver', [0.42, 0.95, 0.9]); all.push(v);
}
// ---- clerk's sedan
{
  const v = new Vehicle('clerk-sedan', '#bfae8c'), m = v.body, r = 0.31, W = 0.85, A = (z) => ({ z, y: r, r: 0.38 });
  slab(m, { z0: -2.2, z1: 2.2, bot: 0.3, top: (z) => (z > 0.98 ? 0.93 - (z - 0.98) * 0.09 : z < -1.3 ? 0.95 - (-1.3 - z) * 0.03 : 0.94), half: (z) => (z > 1.95 ? W - (z - 1.95) * 0.25 : z < -1.95 ? W + (z + 1.95) * 0.2 : W), arches: [A(1.36), A(-1.32)], extra: [0.98, -1.3, 1.95, -1.95], dirtTo: 0.42 });
  const t = taper(m, { y0: 0.93, y1: 1.38, b: [0.8, -1.42, 0.98], t: [0.63, -0.92, 0.28] }); m.box([0, 1.39, -0.32], [1.22, 0.03, 1.12], BODY, [0.92, 0.92]);
  pane(m, t, 'front', 0.05, 0.95, 0.08, 0.93); pane(m, t, 'back', 0.06, 0.94, 0.1, 0.92); pane(m, t, 'left', 0.13, 0.47, 0.08, 0.9); pane(m, t, 'left', 0.5, 0.86, 0.08, 0.9); pane(m, t, 'right', 0.14, 0.5, 0.08, 0.9); pane(m, t, 'right', 0.53, 0.87, 0.08, 0.9);
  for (const z of [0.78, -0.24, -1.05]) seam(m, 0.852, z, z < -1 ? 0.72 : 0.4, 0.92); both((s) => { m.box([s * 0.855, 0.62, 0], [0.02, 0.05, 1.8], BLACK); for (const z of [-0.1, -0.95]) m.box([s * 0.855, 0.82, z], [0.02, 0.03, 0.13], BLACK); m.box([s * 0.66, 0.68, 2.2], [0.3, 0.15, 0.05], HEAD); m.box([s * 0.79, 0.68, 2.12], [0.09, 0.14, 0.16], AMBER); m.box([s * 0.62, 0.74, -2.2], [0.38, 0.16, 0.04], TAIL); m.box([s * 0.9, 0.99, 0.66], [0.14, 0.12, 0.08], BLACK); });
  m.box([0, 0.68, 2.2], [0.98, 0.14, 0.05], BLACK); for (let i = 0; i < 3; i++) m.box([0, 0.64 + i * 0.04, 2.23], [0.94, 0.012, 0.012], STEEL); m.box([0, 0.44, 2.25], [1.66, 0.17, 0.16], BLACK); m.box([0, 0.46, -2.25], [1.66, 0.17, 0.16], BLACK); m.box([0, 0.74, -2.21], [0.36, 0.13, 0.02], WHITE); m.cylinder('z', [0.5, 0.27, -2.1], 0.025, 0.4, STEEL, 8);
  const w = wheel(r, 0.19, { rim: STEEL }); v.wheels(['wheel_front_left', 'wheel_front_right'], w, 0.73, r, 1.36); v.wheels(['wheel_rear_left', 'wheel_rear_right'], w, 0.73, r, -1.32); v.spot('driver', [0.36, 0.55, 0]); all.push(v);
}
// ---- medium farm truck with a grain bed or a delivery box
function farmTruck(name, colour, second, back) {
  const v = new Vehicle(name, colour, second), m = v.body, r = 0.48, fz = 2.62, rz = -1.95;
  both((s) => m.box([s * 0.42, 0.82, -0.3], [0.1, 0.24, 6.9], FRAME)); for (let z = -3.5; z < 2; z += 1.1) m.box([0, 0.82, z], [0.8, 0.14, 0.08], FRAME); m.cylinder('x', [0, r, rz], 0.09, 1.7, FRAME, 10); m.cylinder('x', [0, r, fz], 0.06, 1.7, FRAME, 10);
  slab(m, { z0: 1.86, z1: 3.42, bot: 0.62, top: (z) => 1.16 - Math.max(0, z - 2.9) * 0.14, half: 1.1, arches: [{ z: fz, y: r, r: 0.6 }], extra: [2.9], dirtTo: 0.75 }); // wings
  slab(m, { z0: 1.86, z1: 3.48, bot: 1.0, top: (z) => 1.62 - (z - 1.86) * 0.07, half: (z) => 0.86 - (z - 1.86) * 0.08, bevel: 0.09 }); // hood
  slab(m, { z0: 0.45, z1: 1.9, bot: 0.66, top: 1.64, half: 1.08, dirtTo: 0.82 }); const t = taper(m, { y0: 1.63, y1: 2.36, b: [1.04, 0.48, 1.88], t: [0.93, 0.56, 1.5] }); m.box([0, 2.38, 1.02], [1.78, 0.05, 0.96], BODY, [0.9, 0.9]);
  pane(m, t, 'front', 0.06, 0.94, 0.12, 0.9); pane(m, t, 'back', 0.2, 0.8, 0.2, 0.8); pane(m, t, 'left', 0.18, 0.88, 0.08, 0.88); pane(m, t, 'right', 0.12, 0.82, 0.08, 0.88);
  m.box([0, 1.2, 3.47], [1.2, 0.5, 0.06], BLACK); for (let i = 0; i < 5; i++) m.box([0, 1.02 + i * 0.09, 3.51], [1.12, 0.03, 0.02], STEEL);
  both((s) => { m.box([s * 0.86, 0.95, 3.42], [0.28, 0.2, 0.06], HEAD); m.box([s * 1.0, 1.1, 3.3], [0.12, 0.08, 0.12], AMBER); seam(m, 1.084, 0.6, 0.8, 1.62); seam(m, 1.084, 1.76, 0.8, 1.62); m.box([s * 1.09, 1.42, 0.78], [0.02, 0.04, 0.16], STEEL); m.beam([s * 1.02, 1.75, 1.72], [s * 1.3, 1.85, 1.78], 0.03, BLACK); m.box([s * 1.32, 1.95, 1.78], [0.05, 0.42, 0.2], BLACK); m.box([s * 1.0, 0.58, 1.15], [0.24, 0.05, 0.8], FRAME); m.box([s * 0.9, 0.5, -2.6], [0.42, 0.5, 0.02], BLACK); m.box([s * 0.6, 0.82, -3.72], [0.62, 0.05, 0.05], FRAME); m.box([s * 0.8, 0.82, -3.76], [0.26, 0.12, 0.05], TAIL); for (const i of [0.3, 0.6]) m.box([s * i, 2.43, 1.3], [0.12, 0.05, 0.07], AMBER); });
  m.box([0, 2.43, 1.3], [0.12, 0.05, 0.07], AMBER); m.box([0, 0.68, 3.58], [2.24, 0.26, 0.14], STEEL); m.cylinder('z', [-0.86, 0.72, -0.4], 0.24, 1.0, ALU, 14); m.box([0.86, 0.72, -0.3], [0.4, 0.4, 0.6], BLACK);
  const f = wheel(r, 0.26), d = wheel(r, 0.25, { twin: true }); v.wheels(['wheel_front_left', 'wheel_front_right'], f, 0.92, r, fz); v.wheels(['wheel_rear_left', 'wheel_rear_right'], d, 0.84, r, rz); v.spot('driver', [0.45, 1.25, 1.1]); back(v, m); return v;
}
all.push(farmTruck('grain-truck', '#a33a28', '#c9bfa4', (v) => {
  const b = v.part('grain_bed', [0, 0.98, -3.72]), z = 4.02; // hinged at the back so it can tip
  const t = taper(b, { y0: 0.14, y1: 1.32, b: [1.12, 0, z], t: [1.2, 0, z], paint: BODY2, open: true, inner: mk('#8a8474') });
  both((s) => { b.box([s * 0.42, 0.05, z / 2], [0.1, 0.12, z], FRAME); for (let i = 0; i <= 6; i++) b.beam([s * 1.15, 0.1, 0.06 + i * (z - 0.12) / 6], [s * 1.225, 1.34, 0.06 + i * (z - 0.12) / 6], 0.07, BODY2); b.box([s * 1.21, 1.35, z / 2], [0.1, 0.07, z + 0.08], WOOD); });
  for (const q of [0, z]) b.box([0, 1.35, q], [2.42, 0.07, 0.08], WOOD); b.box([0, 0.46, -0.05], [0.6, 0.44, 0.05], STEEL); b.box([0, 0.3, -0.14], [0.66, 0.03, 0.2], STEEL); b.cylinder('z', [1.28, 1.44, z / 2], 0.07, z, mk('#3f5a49'), 10);
  const g = v.part('load_grain', [0, 0.98, -3.72]); heap(g, 1.14, 0.06, z - 0.06, 1.2, 0.42); v.spot('cargo_bed', [0, 1.15, -1.7]);
}));
all.push(farmTruck('delivery-truck', '#e0dccf', '#e6e2d6', (v, m) => {
  const z0 = -3.75, z1 = 0.32, c = (z0 + z1) / 2, L = z1 - z0; m.box([0, 2.2, c], [2.36, 2.3, L], BODY2); both((s) => { for (const y of [1.06, 3.34]) m.box([s * 1.17, y, c], [0.06, 0.09, L + 0.02], ALU); for (let i = 0; i <= 5; i++) m.box([s * 1.185, 2.2, z0 + 0.04 + i * (L - 0.08) / 5], [0.02, 2.2, 0.05], ALU); m.box([s * 1.13, 2.2, z0], [0.1, 2.3, 0.06], ALU); });
  const d = v.part('door_back', [0, 1.1, z0 - 0.03]); for (let i = 0; i < 6; i++) d.box([0, 0.18 + i * 0.36, 0], [2.1, 0.34, 0.03], WHITE); d.box([0, 0.12, -0.03], [0.3, 0.06, 0.03], BLACK); m.box([0, 0.98, z0 - 0.1], [2.2, 0.06, 0.24], STEEL); v.spot('cargo_back', [0, 1.1, -1.7]);
}));
// ---- harvester
{
  const v = new Vehicle('harvester', '#b0452a', '#d8cdb0'), m = v.body;
  slab(m, { z0: -3.1, z1: 1.05, bot: (z) => (z < -1.6 ? 1.05 + (-1.6 - z) * 0.35 : 1.0), top: (z) => (z < -1.9 ? 2.45 - (-1.9 - z) * 0.3 : 2.45), half: 1.02, extra: [-1.6, -1.9], split: 1.45, lower: BODY2, dirt: DIRTY2, dirtTo: 1.15, bevel: 0.08 });
  both((s) => { m.box([s * 1.03, 1.95, -0.6], [0.03, 0.7, 2.2], BODY); m.box([s * 1.05, 1.62, -0.7], [0.03, 0.07, 3.0], BODY2); for (let i = 0; i < 6; i++) m.box([s * 1.035, 1.75 + i * 0.08, -2.35], [0.02, 0.035, 0.7], BLACK); seam(m, 1.05, 0.15, 1.6, 2.35); seam(m, 1.05, -1.2, 1.6, 2.35); m.box([s * 0.85, 1.35, -3.07], [0.2, 0.14, 0.05], TAIL); });
  const T = taper(m, { y0: 2.44, y1: 3.15, b: [0.92, -1.75, 0.45], t: [1.22, -2.0, 0.62], paint: BODY, open: true, inner: STEEL }); void T; both((s) => m.box([s * 1.22, 3.16, -0.69], [0.05, 0.05, 2.66], BLACK)); m.box([0, 2.62, -2.35], [1.3, 0.36, 0.7], BLACK, [0.9, 0.9]); m.cylinder('y', [0.6, 3.0, -2.35], 0.06, 0.7, STEEL, 10);
  // cab with big panes, floor and ladder
  m.box([0, 1.72, 1.25], [1.9, 0.1, 1.35], FRAME); const c = taper(m, { y0: 1.77, y1: 3.2, b: [0.78, 0.68, 1.75], t: [0.82, 0.68, 2.0] }); m.box([0, 3.25, 1.34], [1.84, 0.13, 1.62], BODY, [0.94, 0.94]);
  pane(m, c, 'front', 0.05, 0.95, 0.05, 0.95); pane(m, c, 'left', 0.08, 0.94, 0.12, 0.94); pane(m, c, 'right', 0.06, 0.92, 0.12, 0.94); both((s) => { m.box([s * 0.62, 3.22, 2.16], [0.28, 0.1, 0.05], HEAD); m.box([s * 0.7, 3.36, 0.75], [0.1, 0.12, 0.1], AMBER); });
  for (const x of [1.05, 1.5]) m.beam([x, 1.72, 1.85], [x + 0.12, 0.55, 2.02], 0.04, FRAME); for (let i = 0; i < 4; i++) m.box([1.32 + i * 0.02, 1.5 - i * 0.28, 1.88 + i * 0.04], [0.42, 0.03, 0.16], FRAME); m.box([1.28, 1.72, 1.5], [0.68, 0.06, 0.8], FRAME); m.beam([1.58, 1.74, 1.15], [1.58, 2.5, 1.15], 0.035, STEEL); m.beam([1.58, 2.5, 1.15], [1.58, 2.4, 1.8], 0.035, STEEL);
  m.cylinder('x', [0, 0.9, 0.95], 0.2, 2.2, FRAME, 12); m.cylinder('x', [0, 0.55, -2.35], 0.1, 1.9, FRAME, 10); m.box([0, 0.8, -2.35], [0.4, 0.55, 0.3], FRAME); m.box([0, 1.1, -3.2], [1.5, 0.5, 0.3], BLACK, [1, 0.5]); both((s) => m.cylinder('y', [s * 0.4, 0.82, -3.2], 0.34, 0.07, STEEL, 12));
  // front head: throat, table, auger, reel (the reel and auger turn, the whole head lifts)
  const h = v.part('header', [0, 1.35, 1.2]); h.group([0, -0.4, 0.75], [0.5, 0, 0], () => h.box([0, 0, 0], [1.15, 0.55, 1.75], BODY2));
  const Y = -1.35, Z = -1.2, w = 2.35; h.box([0, Y + 0.72, Z + 2.72], [w * 2, 0.85, 0.07], BODY); h.box([0, Y + 0.27, Z + 3.1], [w * 2, 0.05, 0.85], STEEL); h.box([0, Y + 1.16, Z + 2.74], [w * 2, 0.08, 0.12], FRAME); for (let i = 0; i < 40; i++) h.box([-w + 0.06 + i * (w * 2 - 0.12) / 39, Y + 0.27, Z + 3.58], [0.05, 0.03, 0.16], STEEL, [0.3, 1]);
  both((s) => { h.fin([[2.65, 0.2], [3.55, 0.18], [4.15, 0.24], [3.5, 0.72], [2.65, 1.16]], [s * w, Y, Z], [0, 0, 1], [0, 1, 0], 0.07, BODY); h.beam([s * (w - 0.06), Y + 1.16, Z + 2.75], [s * (w - 0.06), Y + 1.12, Z + 3.6], 0.07, FRAME); });
  const a = v.part('header_auger', [0, 0.55, 3.0 - 0.05 + 0.03]); a.cylinder('x', [0, 0, 0], 0.13, w * 2 - 0.12, STEEL, 12); for (let i = 0; i < 88; i++) { const x = (i / 88) * (w - 0.35) + 0.32, t = (i / 88) * Math.PI * 14, t2 = t + Math.PI * 14 / 88, x2 = x + (w - 0.35) / 88; both((s) => { const p = (q, R, X) => [s * X, Math.cos(q) * R, Math.sin(q) * R]; for (const d of [-9, 9]) a.face([p(t, 0.12, x), p(t, 0.25, x), p(t2, 0.25, x2), p(t2, 0.12, x2)], BODY2, [d, 0, 0]); }); }
  const R = v.part('reel', [0, 1.12, 3.62 - 1.2 + 1.2]); R.cylinder('x', [0, 0, 0], 0.05, w * 2 - 0.2, STEEL, 8); for (let k = 0; k < 6; k++) { const t = (k / 6) * Math.PI * 2, y = Math.cos(t) * 0.5, z = Math.sin(t) * 0.5, u = ((k + 1) / 6) * Math.PI * 2; R.beam([-w + 0.12, y, z], [w - 0.12, y, z], 0.05, BODY2); for (const x of [-w + 0.16, -0.75, 0.75, w - 0.16]) { R.beam([x, 0, 0], [x, y, z], 0.035, BODY2); R.beam([x, y, z], [x, Math.cos(u) * 0.5, Math.sin(u) * 0.5], 0.03, BODY2); } for (let i = 0; i < 16; i++) R.beam([-w + 0.25 + i * (w * 2 - 0.5) / 15, y, z], [-w + 0.25 + i * (w * 2 - 0.5) / 15, y * 1.28, z * 1.28], 0.014, FRAME); }
  // unloading pipe, folded back along the side; turn it about y to swing out
  const p = v.part('unload_pipe', [-1.2, 2.72, 0.35]); p.cylinder('y', [0, -0.1, 0], 0.17, 0.6, BODY, 12); p.cylinder('z', [0, 0.18, -1.75], 0.14, 3.6, BODY, 12); p.group([0, 0.1, -3.6], [0.5, 0, 0], () => p.cylinder('z', [0, 0, 0], 0.17, 0.35, BLACK, 12));
  const g = v.part('load_grain', [0, 0, 0]); heap(g, 1.14, -1.93, 0.56, 3.0, 0.42);
  v.wheels(['wheel_front_left', 'wheel_front_right'], wheel(0.9, 0.62, { lugs: 18, ratio: 0.52, rim: BODY2, seg: 28 }), 1.45, 0.94, 0.95); v.wheels(['wheel_rear_left', 'wheel_rear_right'], wheel(0.54, 0.36, { lugs: 14, ratio: 0.52, rim: BODY2 }), 1.08, 0.58, -2.35);
  v.spot('driver', [0, 2.1, 1.15]); v.spot('unload', [-1.2, 2.7, -3.4]); all.push(v);
}
// ---- things to tow
{
  const v = new Vehicle('grain-trailer', '#4c6b45'), m = v.body, r = 0.42; both((s) => m.box([s * 0.55, 0.68, 0], [0.1, 0.16, 3.6], FRAME)); for (const z of [-1.35, 1.35]) { m.cylinder('x', [0, r, z], 0.06, 1.9, FRAME, 8); m.box([0, 0.62, z], [1.2, 0.16, 0.12], FRAME); }
  taper(m, { y0: 0.98, y1: 1.7, b: [0.45, -0.75, 0.75], t: [1.15, -1.75, 1.75], open: true, inner: STEEL }); const T = taper(m, { y0: 1.69, y1: 2.35, b: [1.15, -1.75, 1.75], t: [1.18, -1.78, 1.78], open: true }); void T;
  both((s) => { for (const z of [-1.7, -0.85, 0, 0.85, 1.7]) m.beam([s * 1.17, 1.68, z], [s * 1.2, 2.38, z], 0.07, BODY); m.box([s * 1.19, 2.37, 0], [0.08, 0.07, 3.66], BODY); m.box([s * 1.18, 1.7, 0], [0.07, 0.07, 3.56], BODY); for (const z of [-1.4, 1.4]) m.beam([s * 0.55, 0.74, z], [s * 1.08, 1.68, z], 0.08, FRAME); m.box([s * 0.98, 1.84, -1.8], [0.16, 0.12, 0.05], TAIL); }); for (const z of [-1.78, 1.78]) { m.box([0, 2.37, z], [2.42, 0.07, 0.08], BODY); m.box([0, 1.7, z * 0.99], [2.36, 0.07, 0.07], BODY); }
  m.group([0.62, 1.0, 0], [0, 0, -0.75], () => { m.box([0.25, 0, 0], [0.7, 0.05, 0.6], STEEL); for (const z of [-0.3, 0.3]) m.box([0.25, 0.1, z], [0.7, 0.2, 0.03], STEEL); }); m.tube('x', [1.22, 1.25, 0.75], 0.2, 0.17, 0.03, STEEL, 14); m.beam([0.6, 1.25, 0.75], [1.22, 1.25, 0.75], 0.04, STEEL);
  drawbar(m, 0.68, 1.75, 3.3); const w = wheel(r, 0.3, { rim: mk('#d6cfb8') }); v.wheels(['wheel_front_left', 'wheel_front_right'], w, 1.0, r, 1.35); v.wheels(['wheel_rear_left', 'wheel_rear_right'], w, 1.0, r, -1.35); const g = v.part('load_grain'); heap(g, 1.12, -1.72, 1.72, 2.24, 0.45); v.spot('hitch_eye', [0, 0.48, 3.36]); v.spot('unload', [1.2, 0.7, 0]); all.push(v);
}
{
  const v = new Vehicle('seeder', '#3f6a78'), m = v.body; m.box([0, 0.62, 0.25], [3.1, 0.12, 0.12], FRAME); m.box([0, 0.62, -0.45], [3.1, 0.12, 0.12], FRAME); both((s) => { m.box([s * 0.7, 0.62, -0.1], [0.1, 0.1, 0.8], FRAME); m.box([s * 1.45, 0.62, -0.1], [0.1, 0.1, 0.8], FRAME); m.box([s * 1.4, 0.7, -0.1], [0.3, 0.05, 1.0], STEEL); });
  taper(m, { y0: 0.78, y1: 1.4, b: [1.3, -0.3, 0.12], t: [1.42, -0.55, 0.35] }); m.box([0, 1.42, -0.1], [2.9, 0.05, 0.96], STEEL); m.box([0, 1.45, 0.36], [2.5, 0.04, 0.05], BLACK); both((s) => m.box([s * 0.7, 1.47, -0.1], [0.24, 0.04, 0.08], BLACK));
  const d = new MeshBuilder(); d.cylinder('x', [0, 0, 0], 0.2, 0.02, STEEL, 16); d.cylinder('x', [0, 0, 0], 0.05, 0.06, FRAME, 8); for (let i = 0; i < 10; i++) { const x = -1.22 + i * 2.44 / 9; m.beam([x, 0.78, -0.12], [x, 0.26, -0.55], 0.045, BLACK); m.beam([x, 0.6, -0.45], [x, 0.2, -0.72], 0.045, FRAME); v.again(`disc_${i + 1}`, d, [x, 0.17, -0.72]); }
  drawbar(m, 0.62, 0.3, 1.9, 0.9); v.wheels(['wheel_left', 'wheel_right'], wheel(0.4, 0.2, { lugs: 14 }), 1.68, 0.44, -0.1); both((s) => m.beam([s * 1.5, 0.62, -0.1], [s * 1.62, 0.41, -0.1], 0.07, FRAME)); m.box([0, 0.5, -1.0], [2.9, 0.05, 0.16], STEEL); both((s) => m.beam([s * 1.2, 0.6, -0.45], [s * 1.2, 0.5, -1.0], 0.05, FRAME)); v.spot('hitch_eye', [0, 0.48, 1.96]); all.push(v);
}
{
  const v = new Vehicle('flat-trailer', '#7a5a3c'), m = v.body, r = 0.36; both((s) => m.box([s * 0.5, 0.7, 0], [0.1, 0.14, 4], FRAME)); for (let i = 0; i < 14; i++) m.box([0, 0.82, -1.93 + i * 0.297], [2.1, 0.06, 0.285], i % 3 ? WOOD : WOOD2); both((s) => m.box([s * 1.07, 0.8, 0], [0.05, 0.12, 4.18], FRAME));
  for (const z of [-2.05, 2.05]) { for (const x of [-0.95, 0, 0.95]) m.box([x, 1.35, z], [0.07, 1.05, 0.06], WOOD2); for (const y of [1.1, 1.45, 1.8]) m.box([0, y, z], [2.04, 0.12, 0.04], WOOD); } both((s) => m.box([s * 0.9, 0.66, -2.08], [0.16, 0.1, 0.04], TAIL));
  m.cylinder('x', [0, r, -0.35], 0.06, 2, FRAME, 8); drawbar(m, 0.7, 2.0, 3.3); v.wheels(['wheel_left', 'wheel_right'], wheel(r, 0.24), 0.9, r, -0.35); const L = v.part('load_hay', [0, 0.85, 0]); const H = [mk('#c5a352'), mk('#b89446'), mk('#cfb062')]; let k = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) both((s) => { if (j === 2 && (i === 0 || i === 3)) return; const c = [s * 0.5, 0.22 + j * 0.44, -1.44 + i * 0.96]; L.box(c, [0.96, 0.42, 0.92], H[k++ % 3]); for (const q of [-0.22, 0.22]) L.box([c[0], c[1], c[2] + q], [0.975, 0.435, 0.02], mk('#6b5a33')); }); v.spot('cargo_bed', [0, 0.85, 0]); v.spot('hitch_eye', [0, 0.48, 3.36]); all.push(v);
}
// ---- small farm cart
{
  const v = new Vehicle('farm-cart', '#5c6f3f'), m = v.body, r = 0.31; both((s) => m.beam([s * 0.35, 0.42, -1.3], [s * 0.35, 0.42, 1.25], 0.08, FRAME)); for (const z of [-0.95, 0.98]) m.cylinder('x', [0, r, z], 0.035, 1.2, FRAME, 8);
  slab(m, { z0: 0.55, z1: 1.4, bot: 0.5, top: (z) => 1.0 - (z - 0.55) * 0.22, half: (z) => 0.56 - (z - 0.55) * 0.12, bevel: 0.07 }); m.box([0, 0.46, 0.05], [1.35, 0.06, 1.25], BLACK); both((s) => { m.box([s * 0.62, 0.72, 0.98], [0.28, 0.05, 0.72], BLACK, [0.9, 0.85]); m.box([s * 0.33, 0.72, 1.385], [0.2, 0.12, 0.05], HEAD); }); m.box([0, 0.5, 1.45], [0.9, 0.12, 0.08], BLACK); m.box([0, 0.72, 1.4], [0.4, 0.1, 0.03], BLACK);
  m.box([0, 0.62, -0.32], [1.24, 0.28, 0.5], FRAME); both((s) => { m.box([s * 0.31, 0.8, -0.28], [0.56, 0.12, 0.5], SEAT); m.group([s * 0.31, 1.06, -0.52], [-0.15, 0, 0], () => m.box([0, 0, 0], [0.56, 0.48, 0.1], SEAT)); });
  both((s) => { const x = s * 0.64; m.beam([x, 0.48, 0.62], [x, 0.98, 0.68], 0.05, FRAME); m.beam([x, 0.98, 0.68], [x * 0.94, 1.82, 0.22], 0.05, FRAME); m.beam([x * 0.94, 1.82, 0.22], [x * 0.94, 1.82, -0.62], 0.05, FRAME); m.beam([x * 0.94, 1.82, -0.62], [x, 0.48, -0.62], 0.05, FRAME); }); for (const z of [0.22, -0.62]) m.beam([-0.6, 1.82, z], [0.6, 1.82, z], 0.05, FRAME); m.box([0, 1.86, -0.2], [1.32, 0.04, 1.0], BODY, [0.95, 0.95]);
  m.group([0.31, 1.02, 0.36], [-0.95, 0, 0], () => { m.tube('y', [0, 0, 0], 0.17, 0.145, 0.03, BLACK, 16); m.box([0, 0, 0], [0.3, 0.02, 0.04], BLACK); m.cylinder('y', [0, -0.16, 0], 0.02, 0.3, FRAME, 6); });
  const b = v.part('dump_bed', [0, 0.66, -1.5]); b.box([0, 0, 0.42], [1.3, 0.05, 0.85], LINER); both((s) => b.box([s * 0.64, 0.15, 0.42], [0.05, 0.3, 0.85], BODY)); for (const z of [0.02, 0.83]) b.box([0, 0.15, z], [1.3, 0.3, 0.05], BODY); both((s) => b.box([s * 0.52, 0.1, -0.01], [0.12, 0.08, 0.03], TAIL));
  const c = v.part('load_crates', [0, 0.69, -1.08]); both((s) => { crate(c, [s * 0.31, 0.16, 0], [0.54, 0.3, 0.6]); for (let i = 0; i < 12; i++) c.ellipsoid([s * 0.31 - 0.18 + (i % 4) * 0.12, 0.33, -0.18 + Math.floor(i / 4) * 0.18], [0.065, 0.06, 0.065], s > 0 ? mk('#b5392a') : mk('#c98a2c'), 6, 4); });
  const w = wheel(r, 0.26, { lugs: 12, ratio: 0.48, rim: mk('#2f302f'), seg: 18 }); v.wheels(['wheel_front_left', 'wheel_front_right'], w, 0.62, r + 0.04, 0.98); v.wheels(['wheel_rear_left', 'wheel_rear_right'], w, 0.62, r + 0.04, -0.95); v.spot('driver', [0.31, 0.86, -0.25]); v.spot('cargo_bed', [0, 0.69, -1.08]); all.push(v);
}
// ---- fishing boat and its trailer (the boat fits the trailer's "boat" spot)
{
  const v = new Vehicle('fishing-boat', '#66705a'), m = v.body; const S = [[-2.1, 0.74, 0.56, 0, 0.5], [-0.6, 0.78, 0.6, 0, 0.5], [0.8, 0.74, 0.56, 0, 0.52], [1.6, 0.6, 0.45, 0.1, 0.56], [2.15, 0.42, 0.32, 0.32, 0.6]], k = 0.03;
  const q = (a, i) => [[-a[1] + i, a[4], a[0]], [-a[2] + i, a[3] + i, a[0]], [a[2] - i, a[3] + i, a[0]], [a[1] - i, a[4], a[0]]];
  for (let i = 0; i < S.length - 1; i++) { const A = q(S[i], 0), B = q(S[i + 1], 0), a = q(S[i], k), b = q(S[i + 1], k), z = (S[i][0] + S[i + 1][0]) / 2, mid = [0, 0.4, z]; for (let j = 0; j < 3; j++) { m.face([A[j], B[j], B[j + 1], A[j + 1]], j === 1 ? DIRTY : BODY, mid); m.face([a[j], b[j], b[j + 1], a[j + 1]], ALU, [j === 0 ? -9 : j === 2 ? 9 : 0, j === 1 ? -9 : 0.3, z]); } for (const j of [0, 3]) m.beam(A[j], B[j], 0.05, ALU); }
  for (const [i, d] of [[0, 1], [S.length - 1, -1]]) { const A = q(S[i], 0); m.face(A, BODY, [0, 0.3, S[i][0] + d]); m.face(A.map((p) => [p[0], p[1], p[2] + d * k]), ALU, [0, 0.3, S[i][0] - d]); m.beam(A[0], A[3], 0.05, ALU); }
  for (const z of [-1.45, -0.2, 0.95]) { m.box([0, 0.36, z], [z > 0.5 ? 1.18 : 1.3, 0.05, 0.32], WOOD); m.box([0, 0.18, z], [0.5, 0.32, 0.22], ALU); } m.box([0, 0.52, 1.86], [0.72, 0.03, 0.5], ALU); both((s) => { for (const z of [-0.9, 0.3]) m.beam([s * 0.75, 0.52, z], [s * 0.75, 0.62, z], 0.04, STEEL); });
  const o = v.part('motor', [0, 0.55, -2.18]); o.box([0, 0.24, -0.06], [0.24, 0.32, 0.38], mk('#2d3a40'), [0.8, 0.85]); o.box([0, -0.2, -0.06], [0.1, 0.65, 0.16], STEEL); o.box([0, -0.42, -0.06], [0.22, 0.02, 0.3], STEEL); o.cylinder('z', [0, -0.52, -0.06], 0.05, 0.3, STEEL, 8); o.box([0, 0.02, 0.1], [0.18, 0.22, 0.1], BLACK); o.beam([0, 0.2, 0.1], [0.05, 0.26, 0.55], 0.035, BLACK);
  const p = v.part('propeller', [0, 0.03, -2.42]); p.cylinder('z', [0, 0, 0], 0.03, 0.08, STEEL, 8); for (let i = 0; i < 3; i++) p.group([0, 0, 0], [0, 0, (i / 3) * Math.PI * 2], () => p.box([0, 0.08, 0], [0.07, 0.12, 0.015], STEEL)); const c = v.part('cooler', [0, 0.2, 0.38]); cooler(c, [0, 0, 0], [0.6, 0.3, 0.36]); v.spot('driver', [0, 0.4, -1.45]); all.push(v);
}
{
  const v = new Vehicle('boat-trailer', '#8c8f8c'), m = v.body, r = 0.3; both((s) => { m.beam([s * 0.62, 0.42, -2.1], [s * 0.62, 0.42, 1.0], 0.08, STEEL); m.beam([s * 0.62, 0.42, 1.0], [0, 0.46, 2.3], 0.08, STEEL); m.box([s * 0.36, 0.53, -0.55], [0.12, 0.08, 2.9], mk('#5a5148')); for (let i = 0; i < 6; i++) { const t0 = 0.25 + i * 0.44, t1 = t0 + 0.44, Q = 0.38; m.beam([s * 0.88, r + Math.sin(t0) * Q, -0.7 + Math.cos(t0) * Q], [s * 0.88, r + Math.sin(t1) * Q, -0.7 + Math.cos(t1) * Q], 0.05, STEEL); m.face([[s * 0.76, r + Math.sin(t0) * Q, -0.7 + Math.cos(t0) * Q], [s * 1.0, r + Math.sin(t0) * Q, -0.7 + Math.cos(t0) * Q], [s * 1.0, r + Math.sin(t1) * Q, -0.7 + Math.cos(t1) * Q], [s * 0.76, r + Math.sin(t1) * Q, -0.7 + Math.cos(t1) * Q]], STEEL, [s * 0.88, r, -0.7]); } m.box([s * 0.62, 0.5, -2.14], [0.2, 0.1, 0.05], TAIL); });
  for (const z of [-2.05, -1.1, 0.2, 0.95]) m.box([0, 0.44, z], [1.2, 0.07, 0.07], STEEL); m.cylinder('x', [0, r, -0.7], 0.04, 1.6, FRAME, 8); m.beam([0, 0.46, 2.2], [0, 0.48, 3.0], 0.09, STEEL); m.box([0, 0.52, 3.02], [0.12, 0.09, 0.22], STEEL); m.beam([0, 0.46, 2.1], [0, 1.1, 2.0], 0.07, STEEL); m.cylinder('x', [0, 1.0, 1.92], 0.07, 0.16, BLACK, 10); m.beam([0.18, 0.46, 2.55], [0.18, 0.1, 2.55], 0.05, STEEL);
  v.wheels(['wheel_left', 'wheel_right'], wheel(r, 0.17), 0.88, r, -0.7); v.spot('boat', [0, 0.58, -0.35]); v.spot('hitch_eye', [0, 0.5, 3.05]); all.push(v);
}

// ---- write .glb: one material per finish, colour kept on the vertices
const lin = (hex) => [...mk(hex).color, 1];
const LOOK = { paint: { c: null, r: 0.62, m: 0.05 }, paint2: { c: null, r: 0.62, m: 0.05 }, trim: { r: 0.85, m: 0 }, glass: { r: 0.12, m: 0 }, metal: { r: 0.45, m: 0.75 }, rubber: { r: 0.95, m: 0 }, lights: { r: 0.25, m: 0 } };
const lookOf = (paint, finish) => (paint === 1 ? 'paint' : paint === 2 ? 'paint2' : { 0: 'trim', 1: 'glass', 2: 'metal', 4: 'rubber', 5: 'lights' }[finish]);
function glb(v) {
  const g = { asset: { version: '2.0', generator: 'open-most-days tools/vehicles' }, scene: 0, scenes: [{ name: v.name, nodes: [0] }], nodes: [{ name: v.name, children: [] }], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] };
  const chunks = [], mats = new Map(), meshes = new Map(); let size = 0, tris = 0; const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
  const put = (arr, type, comp, target, extra = {}) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), pad = (4 - (b.length % 4)) % 4; g.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: b.length, target }); chunks.push(b, Buffer.alloc(pad)); size += b.length + pad; g.accessors.push({ bufferView: g.bufferViews.length - 1, componentType: comp, count: arr.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], type, ...extra }); return g.accessors.length - 1; };
  const mat = (n) => { if (!mats.has(n)) { const l = LOOK[n], c = n === 'paint' ? lin(v.colour) : n === 'paint2' ? lin(v.second ?? v.colour) : [1, 1, 1, 1]; mats.set(n, g.materials.length); g.materials.push({ name: n, pbrMetallicRoughness: { baseColorFactor: c, roughnessFactor: l.r, metallicFactor: l.m } }); } return mats.get(n); };
  const mesh = (m, name) => { if (meshes.has(m)) return meshes.get(m); const d = m.build(), by = new Map(); for (let i = 0; i < d.index.length; i += 3) { const a = d.index[i], n = lookOf(d.style[a * 3], d.style[a * 3 + 2]); if (!by.has(n)) by.set(n, []); by.get(n).push(d.index[i], d.index[i + 1], d.index[i + 2]); }
    const prims = []; for (const [n, idx] of by) { const map = new Map(), p = [], no = [], co = [], ix = []; for (const i of idx) { if (!map.has(i)) { map.set(i, map.size); for (let j = 0; j < 3; j++) { p.push(d.position[i * 3 + j]); no.push(d.normal[i * 3 + j]); } co.push(...[0, 1, 2].map((j) => Math.round(d.color[i * 3 + j] * 255)), 255); } ix.push(map.get(i)); }
      if (p.some((x) => !Number.isFinite(x))) throw new Error(`${v.name}/${name}: a point is not a number`);
      const mn = [0, 1, 2].map((j) => Math.min(...p.filter((_, i) => i % 3 === j))), mx = [0, 1, 2].map((j) => Math.max(...p.filter((_, i) => i % 3 === j)));
      prims.push({ attributes: { POSITION: put(new Float32Array(p), 'VEC3', 5126, 34962, { min: mn.map(Math.fround), max: mx.map(Math.fround) }), NORMAL: put(new Float32Array(no), 'VEC3', 5126, 34962), COLOR_0: put(new Uint8Array(co), 'VEC4', 5121, 34962, { normalized: true }) }, indices: put(new Uint16Array(ix), 'SCALAR', 5123, 34963), material: mat(n) }); }
    g.meshes.push({ name, primitives: prims }); const out = { id: g.meshes.length - 1, b: d.bounds, tris: d.index.length / 3 }; meshes.set(m, out); return out; };
  const add = (n) => { g.nodes[0].children.push(g.nodes.length); g.nodes.push(n); };
  for (const p of v.parts) { const q = mesh(p.m, p.name.replace(/_(front|rear)?_?(left|right)$|_\d+$/, '')); tris += q.tris; const t = !!p.turn; for (let j = 0; j < 3; j++) { const f = t && j !== 1 ? -1 : 1, a = q.b[j] * f + p.at[j], b = q.b[j + 3] * f + p.at[j]; lo[j] = Math.min(lo[j], a, b); hi[j] = Math.max(hi[j], a, b); } add({ name: p.name, mesh: q.id, translation: p.at, ...(t ? { rotation: [0, 1, 0, 0] } : {}) }); }
  for (const s of v.spots) add({ name: `spot_${s.name}`, translation: s.at });
  g.buffers[0].byteLength = size; let j = Buffer.from(JSON.stringify(g)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]); const bin = Buffer.concat(chunks), head = Buffer.alloc(20), bh = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + bin.length, 8); head.writeUInt32LE(j.length, 12); head.writeUInt32LE(0x4e4f534a, 16); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
  writeFileSync(resolve(OUT, `${v.name}.glb`), Buffer.concat([head, j, bh, bin]));
  return { name: v.name, size: hi.map((h, i) => +(h - lo[i]).toFixed(2)), ground: +lo[1].toFixed(3), tris, kb: Math.round((28 + j.length + bin.length) / 1024), moving: v.parts.slice(1).map((p) => p.name) };
}
for (const v of all) { const i = glb(v); console.log(i.name.padEnd(17), `${i.size.join(' x ')} m`.padEnd(24), `${i.tris} triangles`.padEnd(17), `${i.kb} KB`.padEnd(8), `lowest ${i.ground}`); }
