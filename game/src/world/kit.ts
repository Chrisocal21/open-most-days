/** A small carpenter: boxes, beams, roofs and drums in the worn building textures, merged into as few meshes as possible. */
import { BufferAttribute, BufferGeometry } from 'three/webgpu';

/** The order `tools/buildings/weather.py` numbers them in. */
export const LAYERS = ['tin', 'red', 'door', 'trim', 'house_trim', 'siding', 'house_roof', 'stone', 'brick', 'planks', 'shingle', 'wood', 'green', 'silo', 'asphalt', 'concrete', 'log', 'bale', 'plain'] as const;
export type Layer = (typeof LAYERS)[number];
/** Metres across one repeat of a layer. */
const SPAN: Partial<Record<Layer, number>> = { tin: 5.4, red: 4.7, wood: 2.4, door: 2.4, planks: 3, log: 1.6, bale: 1.5, concrete: 5 };
export type Look = { layer: Layer; tint?: [number, number, number]; rough?: number };
type V = [number, number, number];

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V) => Math.hypot(...a);
const unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Kit {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = []; private lay: number[] = []; private idx: number[] = [];
  private ox = 0; private oy = 0; private oz = 0; private c = 1; private s = 0;

  /** Work in a frame at (x, y, z) turned by `yaw` about y (yaw 0: front faces +z) until the next call. */
  at(x: number, y: number, z: number, yaw = 0): this { this.ox = x; this.oy = y; this.oz = z; this.c = Math.cos(yaw); this.s = Math.sin(yaw); return this; }
  get triangles() { return this.idx.length / 3; }
  /** Corners so far. */
  get points() { return this.lay.length; }

  /** A flat face; corners anticlockwise from outside. `u` runs from the first corner to the second. The texture starts at `from`, so pieces of one wall that share it line up. */
  face(points: V[], look: Look, from: V = points[0]): this {
    const k = SPAN[look.layer] ?? 4, [a, b] = points, ux = unit(sub(b, a)), n = unit(cross(sub(b, a), sub(points[points.length - 1], a))), vx = cross(n, ux);
    const t = look.tint ?? [1, 1, 1], base = this.pos.length / 3, shift = (from[0] * 0.37 + from[2] * 0.61 + from[1] * 0.13) % 1;
    for (const p of points) {
      const d = sub(p, from);
      this.pos.push(this.ox + p[0] * this.c + p[2] * this.s, this.oy + p[1], this.oz - p[0] * this.s + p[2] * this.c);
      this.nor.push(n[0] * this.c + n[2] * this.s, n[1], -n[0] * this.s + n[2] * this.c);
      this.uv.push((d[0] * ux[0] + d[1] * ux[1] + d[2] * ux[2]) / k + shift, (d[0] * vx[0] + d[1] * vx[1] + d[2] * vx[2]) / k + shift);
      this.col.push(...t.map((v) => Math.round(Math.min(1, v) * 255)), Math.round((look.rough ?? 0.92) * 255));
      this.lay.push(LAYERS.indexOf(look.layer));
    }
    for (let i = 2; i < points.length; i++) this.idx.push(base, base + i - 1, base + i);
    return this;
  }

  /** A squared timber or slab from `a` to `b`: `w` across, `h` tall (measured square to it), its middle on the line. */
  beam(a: V, b: V, w: number, h: number, look: Look, up: V = [0, 1, 0]): this {
    const d = unit(sub(b, a)), r = unit(cross(d, Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.99 ? [1, 0, 0] : up)), u = cross(r, d);
    const q = (e: V, i: number, j: number): V => [0, 1, 2].map((k) => e[k] + r[k] * i * (w / 2) + u[k] * j * (h / 2)) as V;
    this.face([q(a, 1, -1), q(b, 1, -1), q(b, 1, 1), q(a, 1, 1)], look).face([q(b, -1, -1), q(a, -1, -1), q(a, -1, 1), q(b, -1, 1)], look);
    this.face([q(a, 1, 1), q(b, 1, 1), q(b, -1, 1), q(a, -1, 1)], look).face([q(b, 1, -1), q(a, 1, -1), q(a, -1, -1), q(b, -1, -1)], look);
    return this.face([q(a, -1, -1), q(a, 1, -1), q(a, 1, 1), q(a, -1, 1)], look).face([q(b, 1, -1), q(b, -1, -1), q(b, -1, 1), q(b, 1, 1)], look);
  }

  /** A box standing on `y`, centred on (x, z). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, look: Look): this {
    return w >= d ? this.beam([x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z], d, h, look) : this.beam([x, y + h / 2, z - d / 2], [x, y + h / 2, z + d / 2], w, h, look);
  }

  /** A post, square, from the ground up. */
  post(x: number, y: number, z: number, t: number, h: number, look: Look): this { return this.beam([x, y, z], [x, y + h, z], t, t, look, [0, 0, 1]); }

  /** A pitched roof over w by d (ridge along x unless `alongZ`), eaves at `y`, with `over` of overhang and boarded gable ends. */
  gable(x: number, y: number, z: number, w: number, d: number, rise: number, over: number, roof: Look, ends: Look, alongZ = false): this {
    const [long, half] = alongZ ? [d, w / 2] : [w, d / 2], p = (l: number, h: number, a: number): V => (alongZ ? [x + a, y + h, z + l] : [x + l, y + h, z + a]);
    const drop = (rise / half) * over, L = long / 2 + over, A = half + over, t = 0.09;
    for (const s of [-1, 1]) {
      const eave0 = p(-L, -drop, s * A), eave1 = p(L, -drop, s * A), top0 = p(-L, rise, 0), top1 = p(L, rise, 0), up = (q: V): V => [q[0], q[1] + t, q[2]];
      const flip = (s > 0) !== alongZ, outer = flip ? [eave0, eave1, top1, top0] : [eave1, eave0, top0, top1];
      this.face(outer.map(up), roof).face([...outer].reverse(), { ...ends, tint: [0.5, 0.48, 0.45] });
      this.face(flip ? [eave0, eave1, up(eave1), up(eave0)] : [eave1, eave0, up(eave0), up(eave1)], ends);
      const tri = [p(s * (long / 2), 0, -half), p(s * (long / 2), 0, half), p(s * (long / 2), rise, 0)];
      this.face((s > 0) === alongZ ? tri : tri.reverse(), ends);
    }
    return this;
  }

  /** A drum or pipe from `a` to `b`. With `tip`, it narrows to that radius. */
  drum(a: V, b: V, r: number, sides: number, look: Look, tip = r, end: Look = look): this {
    const d = unit(sub(b, a)), i = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), j = cross(d, i), n = this.pos.length / 3;
    const ring = (c: V, rad: number, k: number): V => { const t = (k / sides) * Math.PI * 2; return [0, 1, 2].map((q) => c[q] + (i[q] * Math.cos(t) + j[q] * Math.sin(t)) * rad) as V; };
    for (let k = 0; k < sides; k++) this.face([ring(a, r, k), ring(a, r, k + 1), ring(b, tip, k + 1), ring(b, tip, k)].slice(0, tip < 1e-3 ? 3 : 4), look);
    // round it off: each corner takes the direction it sits in
    for (let v = n; v < this.pos.length / 3; v++) {
      const wx = this.pos[v * 3] - this.ox, wz = this.pos[v * 3 + 2] - this.oz, p: V = [wx * this.c - wz * this.s, this.pos[v * 3 + 1] - this.oy, wx * this.s + wz * this.c], o = sub(p, a);
      const l = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], q = unit([o[0] - d[0] * l, o[1] - d[1] * l, o[2] - d[2] * l]);
      if (len(sub(o, [d[0] * l, d[1] * l, d[2] * l])) < 1e-3) continue;
      const lean = (r - tip) / (len(sub(b, a)) || 1), m = unit([q[0] + d[0] * lean, q[1] + d[1] * lean, q[2] + d[2] * lean]);
      this.nor[v * 3] = m[0] * this.c + m[2] * this.s; this.nor[v * 3 + 1] = m[1]; this.nor[v * 3 + 2] = -m[0] * this.s + m[2] * this.c;
    }
    const all = Array.from({ length: sides }, (_, k) => k);
    this.face(all.map((k) => ring(a, r, -k)), end);
    return tip > 1e-3 ? this.face(all.map((k) => ring(b, tip, k)), end) : this;
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new BufferAttribute(new Uint8Array(this.col), 4, true));
    g.setAttribute('_layer', new BufferAttribute(new Float32Array(this.lay), 1));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}
