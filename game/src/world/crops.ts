/**
 * Standing crops. Rows are strips of painted leaves in a V, thinned out with distance; within a few steps of you each corn and
 * sunflower is a real plant. Every field in the square is two draws.
 */
import { BufferAttribute, DataArrayTexture, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertNodeMaterial, RGBAFormat, RepeatWrapping, SRGBColorSpace, type Node, type PerspectiveCamera } from 'three/webgpu';
import { attribute, cameraPosition, cameraViewMatrix, clamp, cos, dFdx, dFdy, dot, float, int, log2, max, mix, positionGeometry, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { mulberry32 } from '../land/util/rng';
import type { Valley } from '../land/valley/valley';
import { throughLeaf, type PlantLight } from '../land/plants/material';
import { FIELDS, type Crop } from './plan';

const STANDING = ['corn', 'beans', 'wheat', 'sunflowers'] as const;
type Standing = (typeof STANDING)[number];
const TALL: Record<Standing, number> = { corn: 2.35, beans: 0.72, wheat: 0.92, sunflowers: 1.9 };
/** A row sits on each ploughed ridge the ground draws. */
const ROW0 = 0.25;
/** How rows thin out: nearer than `to` metres, one every `rows` metres, in pieces `long` metres long. */
const BANDS = [{ to: 85, rows: 1, long: 4 }, { to: 240, rows: 2, long: 8 }, { to: 3000, rows: 4, long: 16 }];
/** How strongly the sun shows through a leaf. A little under the grass (0.3), because a hill's shade does not stop it. */
const SUN_THROUGH = 0.18;
/** Three gives every node material this, but its types only list it on the standard one. */
type Glowing = MeshLambertNodeMaterial & { emissiveNode: Node | null };
const CHUNK = 32, CLOSE = 15, PX = 512;

const isStanding = (c: Crop): c is Standing => (STANDING as readonly string[]).includes(c);

/** Two metres of row, seen from the side. */
function paint(kind: Standing, g: OffscreenCanvasRenderingContext2D, seed: number) {
  const r = mulberry32(seed), W = PX, H = PX;
  const leaf = (x: number, y: number, dx: number, dy: number, w: number, c: string) => {
    for (const o of [-W, 0, W]) { // wraps from one end to the other
      g.fillStyle = c; g.beginPath(); g.moveTo(x + o, y);
      g.quadraticCurveTo(x + o + dx * 0.45 - dy * 0.1, y + Math.min(0, dy) - Math.abs(dx) * 0.35 - w, x + o + dx, y + dy);
      g.quadraticCurveTo(x + o + dx * 0.45, y + Math.min(0, dy) - Math.abs(dx) * 0.28 + w, x + o, y + w * 0.6); g.fill();
    }
  };
  const green = (l: number, y = 0) => `rgb(${(48 + 46 * l + y) | 0},${(82 + 62 * l + y * 0.6) | 0},${(24 + 22 * l) | 0})`;
  if (kind === 'corn') {
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 8; i++) {
      const x = ((i + 0.5 + pass * 0.5 + (r() - 0.5) * 0.4) / 8) * W, top = H * (0.12 + r() * 0.07), dim = pass ? 1 : 0.45;
      g.strokeStyle = green(0.45 * dim, 20); g.lineWidth = 7; g.beginPath(); g.moveTo(x, H); g.lineTo(x + (r() - 0.5) * 8, top); g.stroke();
      for (let k = 0; k < 11; k++) { const y = H * (0.95 - k * 0.072), s = k % 2 ? 1 : -1; leaf(x, y, s * W * (0.1 + r() * 0.07) * (1 - k * 0.025), (r() - 0.35) * 60, 8, green((0.3 + 0.7 * (k / 11) + (r() - 0.5) * 0.3) * dim, k < 2 ? 40 : 0)); }
      if (pass) { g.strokeStyle = 'rgb(176,150,84)'; g.lineWidth = 3; for (let t = -2; t <= 2; t++) { g.beginPath(); g.moveTo(x, top + 8); g.quadraticCurveTo(x + t * 6, top - 22, x + t * 11, top - 44 + Math.abs(t) * 10); g.stroke(); } }
      if (pass) { g.fillStyle = 'rgb(140,158,80)'; g.beginPath(); g.ellipse(x + 9, H * 0.55, 8, 27, 0.25, 0, 7); g.fill(); }
    }
  } else if (kind === 'beans') {
    for (let i = 0; i < 620; i++) {
      const x = r() * W, y = H * (1 - Math.pow(r(), 0.8) * 0.94), l = 1 - y / H, sz = 13 + r() * 15;
      for (const o of [-W, 0, W]) { g.fillStyle = green(0.15 + 0.85 * l * (0.6 + 0.6 * r()), r() < 0.1 ? 36 : 8); g.beginPath(); g.ellipse(x + o, y + 12, sz, sz * 0.62, r() * 3, 0, 7); g.fill(); }
    }
  } else if (kind === 'wheat') {
    for (let i = 0; i < 300; i++) {
      const x = r() * W, top = H * (0.05 + r() * 0.2), lean = (r() - 0.5) * 34, l = 0.55 + 0.5 * r() * (0.4 + i / 480), c = `rgb(${(212 * l) | 0},${(174 * l) | 0},${(96 * l) | 0})`;
      for (const o of [-W, 0, W]) {
        g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(x + o, H); g.quadraticCurveTo(x + o, H * 0.5, x + o + lean, top + 30); g.stroke();
        g.fillStyle = c; g.beginPath(); g.ellipse(x + o + lean, top + 12, 6.5, 29, lean * 0.012, 0, 7); g.fill();
      }
    }
  } else {
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 6; i++) {
      const x = ((i + 0.5 + pass * 0.5 + (r() - 0.5) * 0.35) / 6) * W, top = H * (0.16 + r() * 0.1), dim = pass ? 1 : 0.5;
      g.strokeStyle = green(0.5 * dim, 20); g.lineWidth = 8; g.beginPath(); g.moveTo(x, H); g.lineTo(x, top); g.stroke();
      for (let k = 0; k < 8; k++) { const y = H * (0.94 - k * 0.09), s = k % 2 ? 1 : -1; leaf(x, y, s * W * (0.11 + r() * 0.05), 12 + r() * 26, 21, green((0.25 + 0.09 * k + r() * 0.2) * dim)); }
      for (const o of [-W, 0, W]) {
        g.fillStyle = pass ? 'rgb(222,164,26)' : 'rgb(150,112,24)';
        for (let p = 0; p < 16; p++) { const a = (p / 16) * Math.PI * 2; g.beginPath(); g.ellipse(x + o + Math.cos(a) * 25, top + Math.sin(a) * 25, 17, 7, a, 0, 7); g.fill(); }
        g.fillStyle = 'rgb(62,38,20)'; g.beginPath(); g.arc(x + o, top, 19, 0, 7); g.fill();
      }
    }
  }
}

function cards(): DataArrayTexture {
  const px = PX * PX * 4, data = new Uint8Array(px * STANDING.length), g = new OffscreenCanvas(PX, PX).getContext('2d', { willReadFrequently: true })!;
  STANDING.forEach((kind, i) => {
    g.clearRect(0, 0, PX, PX);
    paint(kind, g, 71 + i);
    const d = g.getImageData(0, 0, PX, PX).data, m = [0, 0, 0, 0];
    for (let p = 0; p < px; p += 4) if (d[p + 3] > 127) { m[0] += d[p]; m[1] += d[p + 1]; m[2] += d[p + 2]; m[3]++; }
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) { // upright, and the gaps hold the leaves' colour so no dark fringe shows far away
      const s = (y * PX + x) * 4, o = i * px + ((PX - 1 - y) * PX + x) * 4, a = d[s + 3];
      for (let c = 0; c < 3; c++) data[o + c] = a > 40 ? d[s + c] : m[c] / m[3];
      data[o + 3] = a;
    }
  });
  const t = new DataArrayTexture(data, PX, PX, STANDING.length);
  t.format = RGBAFormat; t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** One corn plant and one sunflower, a metre tall, as strips. `color.a` is which plant it belongs to. */
function plant(kind: 'corn' | 'sunflowers'): { pos: number[]; nor: number[]; col: number[] } {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], r = mulberry32(kind === 'corn' ? 5 : 9);
  type V = number[];
  const tri = (a: V, b: V, c: V, n: V, k: V) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { nor.push(...n); col.push(...k); } };
  const strip = (at: (t: number) => V, wide: (t: number) => number, dir: V, n: number, k0: V, k1: V) => {
    for (let i = 0; i < n; i++) {
      const p = [i / n, (i + 1) / n].map((t) => { const c = at(t), w = wide(t); return [[c[0] - dir[0] * w, c[1], c[2] - dir[1] * w], [c[0] + dir[0] * w, c[1], c[2] + dir[1] * w]]; });
      const up = [-dir[1] * 0.4, 0.85, dir[0] * 0.4], k = k0.map((v, q) => v + (k1[q] - v) * (i / n));
      tri(p[0][0], p[0][1], p[1][1], up, k);
      if (wide((i + 1) / n) > 1e-4) tri(p[0][0], p[1][1], p[1][0], up, k);
    }
  };
  const corn = kind === 'corn', stem = corn ? 0.0075 : 0.009, G = corn ? [0.075, 0.135, 0.024] : [0.06, 0.115, 0.022];
  for (const a of [0, Math.PI / 2]) strip((t) => [0, t * 0.9, 0], () => stem, [Math.cos(a), Math.sin(a)], 1, [0.08, 0.12, 0.03], [0.1, 0.15, 0.035]);
  const leaves = corn ? 11 : 8;
  for (let i = 0; i < leaves; i++) {
    const a = (corn ? i * Math.PI : i * 2.4) + (r() - 0.5) * 0.7, y0 = 0.08 + (i / leaves) * 0.74, L = corn ? 0.34 - Math.abs(i - 5) * 0.022 : 0.17, d = [Math.cos(a), Math.sin(a)];
    const shade = 0.55 + 0.6 * (i / leaves);
    strip((t) => [d[0] * L * t, y0 + (corn ? 0.34 * t - 0.42 * t * t : 0.05 * t - 0.09 * t * t), d[1] * L * t], corn ? (t) => 0.018 * Math.sin(Math.min(1, t * 1.4 + 0.25) * Math.PI * 0.5) * (1 - t ** 3) : (t) => 0.062 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.13)) * (1 - t ** 4),
      [-d[1], d[0]], corn ? 4 : 3, G.map((v) => v * shade), G.map((v) => v * shade * 1.35));
  }
  if (corn) {
    for (let i = 0; i < 5; i++) { const a = i * 1.26; strip((t) => [Math.cos(a) * 0.05 * t, 0.88 + 0.12 * t, Math.sin(a) * 0.05 * t], () => 0.004, [-Math.sin(a), Math.cos(a)], 1, [0.36, 0.27, 0.1], [0.42, 0.32, 0.13]); }
    strip((t) => [0.02 + 0.015 * t, 0.42 + 0.13 * t, 0.012], (t) => 0.014 * Math.sin(Math.PI * (0.2 + t * 0.7)), [0, 1], 3, [0.2, 0.25, 0.07], [0.3, 0.25, 0.1]);
  } else {
    const c = [0, 0.93, 0.02], n = [0, 0.35, 0.94], p = (rad: number, a: number): V => [c[0] + Math.cos(a) * rad, c[1] + Math.sin(a) * rad * 0.94, c[2] - Math.sin(a) * rad * 0.35];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; tri(p(0.045, a - 0.2), p(0.045, a + 0.2), p(0.105, a), n, [0.62, 0.34, 0.012]); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; tri([c[0], c[1] + 0.006, c[2] + 0.012], p(0.056, a), p(0.056, a + Math.PI / 5), n, [0.05, 0.026, 0.01]); }
  }
  return { pos, nor, col };
}

type Row = { x: number; z: number; long: number; row: number; kind: number };
type Chunk = { x: number; z: number; bands: Row[][] };

export type Crops = {
  object: Group; update(dt: number, camera: PerspectiveCamera): void;
  /** Show one of everything while loading, so the first corn you walk up to does not freeze the picture (0.25 s, found by the F9 film). */
  ready(on: boolean): void;
};

export function createCrops(valley: Valley, light: PlantLight): Crops {
  const chunks: Chunk[] = [], bare = (x: number, z: number) => valley.coverAt(x, z) < -0.5 && !valley.isWater(x, z);
  for (const f of FIELDS) if (isStanding(f.crop)) {
    const kind = STANDING.indexOf(f.crop);
    for (let cz = f.z0; cz < f.z1 - 1; cz += CHUNK) for (let cx = f.x0; cx < f.x1 - 1; cx += CHUNK) {
      const x1 = Math.min(f.x1 - 1.5, cx + CHUNK), z1 = Math.min(f.z1 - 1, cz + CHUNK), x0 = cx === f.x0 ? cx + 1.5 : cx, z0 = cz === f.z0 ? cz + 1 : cz;
      const bands = BANDS.map(({ rows, long }) => {
        const out: Row[] = [];
        for (let k = Math.ceil((z0 - ROW0) / rows); k * rows + ROW0 < z1; k++) for (let x = x0; x < x1 - 0.5; x += long) {
          const L = Math.min(long, x1 - x), z = k * rows + ROW0;
          if (bare(x + 0.5, z) && bare(x + L / 2, z) && bare(x + L - 0.5, z)) out.push({ x, z, long: L, row: rows, kind });
        }
        return out;
      });
      chunks.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, bands });
    }
  }
  const most = 60000, a = new Float32Array(most * 4), b = new Float32Array(most * 4), object = new Group(), time = uniform(0);
  object.name = 'crops';
  const stream = (n: number, d: Float32Array) => new InstancedBufferAttribute(d, n);

  // ---------- rows ----------
  const strips = new InstancedBufferGeometry();
  strips.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -1, 1, 0, -1, 1, 1, -1, 0, 1, -1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1]), 3));
  strips.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]), 2));
  strips.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  strips.setAttribute('ra', stream(4, a)); strips.setAttribute('rb', stream(4, b));
  const ra = attribute('ra', 'vec4') as Node<'vec4'>, rb = attribute('rb', 'vec4') as Node<'vec4'>, p = positionGeometry; // x, z, y at each end; length, row width, height, kind
  const sway = (x: Node<'float'>, z: Node<'float'>) => sin(time.mul(1.6).add(x.mul(0.21)).add(z.mul(0.13))).mul(0.05).add(sin(time.mul(3.7).add(x.mul(0.9))).mul(0.015));
  const cardMat = new MeshLambertNodeMaterial({ side: DoubleSide });
  const px = ra.x.add(p.x.mul(rb.x)), foot = mix(ra.z, ra.w, p.x), lean = p.z.mul(rb.y.mul(0.17).add(p.y.mul(rb.y).mul(0.3)));
  // where the real plants stand, the painted ones step aside
  const real = float(rb.w.lessThan(0.5).or(rb.w.greaterThan(2.5)));
  const gone = real.mul(smoothstep(CLOSE - 1, CLOSE - 5, vec2(px, ra.y).sub(cameraPosition.xz).length()));
  cardMat.positionNode = vec3(px.add(sway(px, ra.y).mul(p.y).mul(rb.z)), foot.add(p.y.mul(rb.z).mul(float(1).sub(gone))), ra.y.add(lean));
  const u = varying(vec2(px.mul(0.5).add(p.z.mul(0.21)).add(ra.y.mul(0.37)), p.y)), kind = varying(rb.w), leaf = texture(cards(), u).depth(int(kind.add(0.5)));
  const dx = dFdx(u).mul(PX), dy = dFdy(u).mul(PX), mip = max(log2(max(dot(dx, dx), dot(dy, dy))).mul(0.5), 0);
  cardMat.maskNode = leaf.a.mul(float(1).add(mip.mul(0.28))).greaterThan(0.5);
  const paintwork = leaf.rgb.mul(mix(0.6, 1.6, smoothstep(0, 0.8, u.y)));
  cardMat.colorNode = vec4(paintwork, 1);
  // the sun coming through the leaves, more of it towards the top, as in the grass
  (cardMat as Glowing).emissiveNode = paintwork.mul(varying(light.key.mul(throughLeaf(light, vec3(px, foot.add(p.y.mul(rb.z)), ra.y)).mul(p.y).mul(SUN_THROUGH))));
  cardMat.normalNode = cameraViewMatrix.mul(vec4(vec3(0, 0.86, varying(p.z).mul(0.5)), 0)).xyz.normalize();
  const rows = new Mesh(strips, cardMat);

  // ---------- plants within reach ----------
  const parts = [plant('corn'), plant('sunflowers')], single = parts.map((part, i) => {
    const g = new InstancedBufferGeometry(), d = new Float32Array(2600 * 4);
    g.setAttribute('position', new BufferAttribute(new Float32Array(part.pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(part.nor), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(part.col), 3));
    g.setAttribute('at', stream(4, d));
    const at = attribute('at', 'vec4') as Node<'vec4'>, m = new MeshLambertNodeMaterial({ side: DoubleSide }), spin = i ? sin(at.w.mul(9)).mul(0.5).add(0.3) : at.w.mul(6.283), c = cos(spin), s = sin(spin);
    const size = at.w.mul(7.7).fract().mul(0.24).add(0.88).mul(TALL[i ? 'sunflowers' : 'corn']), near = smoothstep(CLOSE, CLOSE - 3, at.xz.sub(cameraPosition.xz).length());
    const q = positionGeometry.mul(size), n = attribute('normal', 'vec3') as Node<'vec3'>;
    m.positionNode = vec3(q.x.mul(c).add(q.z.mul(s)).add(sway(at.x, at.z).mul(positionGeometry.y).mul(size)), q.y.mul(near), q.z.mul(c).sub(q.x.mul(s))).add(at.xyz);
    m.normalNode = cameraViewMatrix.mul(vec4(varying(vec3(n.x.mul(c).add(n.z.mul(s)), n.y, n.z.mul(c).sub(n.x.mul(s)))), 0)).xyz.normalize();
    (m as Glowing).emissiveNode = varying((attribute('color', 'vec3') as Node<'vec3'>).mul(clamp(positionGeometry.y.mul(1.1).add(0.55), 0, 1.5)).mul(light.key).mul(throughLeaf(light, at.xyz.add(vec3(0, q.y, 0))).mul(positionGeometry.y).mul(SUN_THROUGH)));
    m.colorNode = vec4(varying(attribute('color', 'vec3') as Node<'vec3'>).mul(clamp(varying(positionGeometry.y).mul(1.1).add(0.55), 0, 1.5)), 1);
    const mesh = new Mesh(g, m);
    mesh.name = i ? 'sunflowers' : 'corn';
    return { mesh, g, d };
  });
  for (const m of [rows, ...single.map((s) => s.mesh)]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; object.add(m); }
  rows.name = 'crop rows';

  const seen = { x: Infinity, z: Infinity }, close = { x: Infinity, z: Infinity };
  const place = (x: number, z: number) => {
    let n = 0;
    for (const c of chunks) {
      const d = Math.hypot(Math.max(0, Math.abs(c.x - x) - CHUNK / 2), Math.max(0, Math.abs(c.z - z) - CHUNK / 2)), band = BANDS.findIndex((q) => d < q.to);
      for (const r of c.bands[Math.max(0, band)]) {
        if (n === most) return n;
        const o = n++ * 4;
        a[o] = r.x; a[o + 1] = r.z; a[o + 2] = valley.heightAt(r.x, r.z) - 0.04; a[o + 3] = valley.heightAt(r.x + r.long, r.z) - 0.04;
        b[o] = r.long; b[o + 1] = r.row; b[o + 2] = TALL[STANDING[r.kind]] * (0.93 + 0.14 * Math.abs(Math.sin(r.x * 1.7 + r.z * 3.1))); b[o + 3] = r.kind;
      }
    }
    return n;
  };
  const upClose = (x: number, z: number) => {
    const n = [0, 0], GAP = [0.24, 0.42];
    for (const f of FIELDS) {
      const i = f.crop === 'corn' ? 0 : f.crop === 'sunflowers' ? 1 : -1;
      if (i < 0 || x < f.x0 - CLOSE || x > f.x1 + CLOSE || z < f.z0 - CLOSE || z > f.z1 + CLOSE) continue;
      const { d } = single[i], gap = GAP[i];
      for (let row = Math.ceil(Math.max(f.z0 + 1, z - CLOSE - 3) - ROW0); row + ROW0 < Math.min(f.z1 - 1, z + CLOSE + 3); row++) for (let k = Math.ceil(Math.max(f.x0 + 1.5, x - CLOSE - 3) / gap); k * gap < Math.min(f.x1 - 1.5, x + CLOSE + 3); k++) {
        const h = Math.abs(Math.sin(k * 12.9898 + row * 78.233) * 43758.5453) % 1, px = k * gap + (h - 0.5) * 0.12, pz = row + ROW0 + ((h * 7) % 1 - 0.5) * 0.14;
        if (n[i] >= 2600 || Math.hypot(px - x, pz - z) > CLOSE + 3 || !bare(px, pz)) continue;
        const o = n[i]++ * 4;
        d[o] = px; d[o + 1] = valley.heightAt(px, pz) - 0.03; d[o + 2] = pz; d[o + 3] = h;
      }
    }
    return n;
  };
  let warming = false;
  return {
    object,
    ready(on) {
      warming = on;
      close.x = Infinity; // count again
      if (on) for (const s of single) { s.g.instanceCount = Math.max(1, s.g.instanceCount as number); s.mesh.visible = true; }
    },
    update(dt, camera) {
      time.value += dt;
      const { x, y, z } = camera.position;
      if (Math.hypot(x - seen.x, z - seen.z) > 8) {
        seen.x = x; seen.z = z;
        strips.instanceCount = place(x, z);
        for (const k of ['ra', 'rb']) { const t = strips.getAttribute(k) as InstancedBufferAttribute; t.clearUpdateRanges(); t.addUpdateRange(0, strips.instanceCount * 4); t.needsUpdate = true; }
        rows.visible = strips.instanceCount > 0;
      }
      const low = y - valley.heightAt(x, z) < CLOSE;
      if (!warming && Math.hypot(x - close.x, z - close.z) > 2) {
        close.x = x; close.z = z;
        upClose(x, z).forEach((n, i) => { single[i].g.instanceCount = n; (single[i].g.getAttribute('at') as InstancedBufferAttribute).needsUpdate = true; });
      }
      if (warming) return;
      for (const s of single) s.mesh.visible = low && (s.g.instanceCount as number) > 0;
    },
  };
}
