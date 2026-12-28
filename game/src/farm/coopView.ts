/** Draws what is alive in the chicken yard: the five hens, the eggs in the nest boxes, and the corn in the feeder. No rules in here. The fence, the boxes and the feeder itself are drawn in baseView.ts. The hens are our own shapes, made here. */
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Sphere, SphereGeometry, Vector3, type Camera, type Node } from 'three/webgpu';
import { attribute, floor, fract, length, mix, mod, smoothstep, uv, vec2, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COOP, FEEDER, NESTS, atCoop, has } from './base';
import { NESTS_HOLD } from './coop';
import type { Garden } from './garden';
import { Flock, type Hen } from './hens';

/** Hens and eggs are drawn this near (m). */
const SEEN = 75;
/** Each hen's feathers, in the order of their names: gold, buff, black and white, rust, and near black. And how big she is. */
const COATS = [[0.62, 0.3, 0.09], [0.78, 0.52, 0.24], [0.62, 0.6, 0.56], [0.36, 0.13, 0.05], [0.1, 0.085, 0.08]], SIZE = [1, 1.05, 0.97, 1.02, 1.12];
/** Where a hen's neck and legs turn (m). */
const NECK = new Vector3(0, 0.245, 0.085), HIP = new Vector3(0.042, 0.15, -0.005);
type Part = BufferGeometry;
type Paint = number | ((x: number, y: number, z: number) => [number, number, number]);

/** Paint a shape. With `feathers`, the hen's own color is laid over it. */
function dyed(g: Part, paint: Paint, feathers = 0): Part {
  const s = g.index ? g.toNonIndexed() : g, p = s.getAttribute('position'), n = p.count, color = new Float32Array(n * 3), down = new Float32Array(n), c = new Color();
  if (typeof paint === 'number') c.setHex(paint);
  for (let i = 0; i < n; i++) { const [r, q, b] = typeof paint === 'number' ? [c.r, c.g, c.b] : paint(p.getX(i), p.getY(i), p.getZ(i)); color.set([r, q, b], i * 3); down[i] = feathers; }
  s.setAttribute('color', new BufferAttribute(color, 3)); s.setAttribute('down', new BufferAttribute(down, 1));
  return s;
}
/** A smooth skin over rings: the middle of each (up, along), how wide and how tall it is, and how far it leans back from upright. */
function skin(rings: [y: number, z: number, wide: number, tall: number, lean?: number][], around = 16, between = 3): Part {
  const pos: number[] = [], map: number[] = [], idx: number[] = [], all: number[][] = [], n = rings.length;
  const at = (i: number, k: number) => rings[Math.max(0, Math.min(n - 1, i))][k] ?? 0;
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < between + Number(i === n - 2); s++) { // rounded from ring to ring
    const t = s / between;
    all.push([0, 1, 2, 3, 4].map((k) => { const a = at(i - 1, k), b = at(i, k), c = at(i + 1, k), d = at(i + 2, k); return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }));
  }
  let far = 0;
  all.forEach(([y, z, w, h, lean], r) => {
    if (r) far += Math.hypot(y - all[r - 1][0], z - all[r - 1][1]);
    for (let k = 0; k <= around; k++) { const a = (k / around) * Math.PI * 2, u = -Math.cos(a) * Math.max(0.001, h); pos.push(Math.sin(a) * Math.max(0.001, w), y + u * Math.cos(lean), z - u * Math.sin(lean)); map.push(k / around, far); }
    if (r) for (let k = 0; k < around; k++) { const a = (r - 1) * (around + 1) + k, b = a + around + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(map), 2)); g.setIndex(idx); g.computeVertexNormals();
  // the seam underneath
  const m = g.getAttribute('normal'); for (let r = 0; r < all.length; r++) { const a = r * (around + 1), b = a + around, x = m.getX(a) + m.getX(b), y = m.getY(a) + m.getY(b), z = m.getZ(a) + m.getZ(b), l = Math.hypot(x, y, z) || 1; for (const q of [a, b]) m.setXYZ(q, x / l, y / l, z / l); }
  return g;
}
const ball = (rx: number, ry: number, rz: number, x: number, y: number, z: number, w = 12, h = 8) => new SphereGeometry(1, w, h).scale(rx, ry, rz).translate(x, y, z);
const RED = 0xb01c14, LEG = 0xc8902c, HORN = 0xc9a45a;
/** A hen's body, looking along +z: breast, back, wings, and a tail that stands up. */
function body(): Part {
  const shade = (x: number, y: number, z: number): [number, number, number] => { const t = Math.max(0, Math.min(1, (-z - 0.09) / 0.12)), low = Math.max(0, Math.min(1, (0.2 - y) / 0.08)), k = (1 - 0.55 * t) * (1 + 0.18 * low); return [k, k * (1 - 0.1 * t), k]; };
  const trunk = skin([[0.335, -0.215, 0.006, 0.02, 0.5], [0.318, -0.18, 0.03, 0.055, 0.45], [0.275, -0.13, 0.06, 0.08, 0.3], [0.235, -0.07, 0.084, 0.09, 0.1], [0.215, 0, 0.094, 0.092], [0.215, 0.055, 0.088, 0.09], [0.232, 0.1, 0.068, 0.076, -0.2], [0.252, 0.13, 0.04, 0.05, -0.4], [0.262, 0.142, 0.004, 0.008, -0.5]]);
  const plumes = [-2, -1, 0, 1, 2].map((i) => ball(0.007, 0.092 - Math.abs(i) * 0.012, 0.03, 0, 0.07, 0, 8, 7).rotateX(-0.62 - Math.abs(i) * 0.05).rotateZ(-i * 0.13).translate(i * 0.012, 0.315, -0.165));
  const wing = (e: number) => skin([[0.262, 0.075, 0.004, 0.012], [0.25, 0.045, 0.014, 0.042], [0.243, -0.02, 0.019, 0.052, 0.1], [0.248, -0.09, 0.013, 0.036, 0.25], [0.262, -0.155, 0.003, 0.008, 0.3]], 12).rotateZ(e * 0.12).translate(e * 0.108, 0, 0);
  const dark = (x: number, y: number, z: number): [number, number, number] => { const [r, g, b] = shade(x, y, z), k = 0.62 - Math.max(0, -z - 0.05) * 2; return [r * k, g * k, b * k]; };
  const thigh = (e: number) => new ConeGeometry(0.036, 0.085, 10).rotateX(Math.PI).translate(e * HIP.x, 0.125, 0);
  return mergeGeometries([dyed(trunk, shade, 1), ...plumes.map((p) => dyed(p, () => [0.34, 0.32, 0.32], 1)), ...[-1, 1].flatMap((e) => [dyed(wing(e), dark, 1), dyed(thigh(e), () => [0.95, 0.95, 0.95], 1)])])!;
}
/** Neck and head, from where the neck turns: comb, wattles, beak and eyes. */
function head(): Part {
  const lit = (_x: number, y: number): [number, number, number] => { const k = 0.95 + Math.min(1, Math.max(0, y / 0.15)) * 0.4; return [k, k * 0.97, k * 0.9]; };
  const neck = skin([[-0.05, -0.03, 0.05, 0.06, -0.9], [-0.01, -0.004, 0.056, 0.058, -1], [0.045, 0.018, 0.042, 0.042, -1.15], [0.095, 0.03, 0.03, 0.03, -1.3], [0.128, 0.042, 0.027, 0.03, -1], [0.152, 0.052, 0.022, 0.026, -0.8], [0.172, 0.052, 0.004, 0.006, -1]], 14);
  const comb = [0, 1, 2, 3].map((i) => ball(0.0045, 0.0145 - Math.abs(i - 1.2) * 0.003, 0.0095, 0, 0.176 + [0, 0.006, 0.004, -0.006][i], 0.078 - i * 0.015, 8, 6));
  return mergeGeometries([dyed(neck, lit, 1), ...comb.map((c) => dyed(c, RED)), dyed(ball(0.005, 0.009, 0.03, 0, 0.168, 0.056, 8, 6), RED), ...[-1, 1].flatMap((e) => [dyed(ball(0.0045, 0.016, 0.009, e * 0.008, 0.112, 0.082, 8, 6), RED), dyed(ball(0.0035, 0.012, 0.012, e * 0.0245, 0.145, 0.066, 8, 6), RED), dyed(ball(0.004, 0.005, 0.005, e * 0.0268, 0.15, 0.068, 8, 6), 0x0a0705)]),
    dyed(new ConeGeometry(0.0105, 0.034, 8).rotateX(Math.PI / 2 + 0.25).translate(0, 0.14, 0.095), HORN)])!;
}
/** One leg, from the hip: shank, three toes in front and one behind. */
function leg(): Part {
  const bone = (r: number, long: number, turn: (g: Part) => Part) => dyed(turn(new CylinderGeometry(r * 0.75, r, long, 6)), LEG), D = -HIP.y;
  return mergeGeometries([bone(0.0065, 0.125, (g) => g.translate(0, D + 0.062, 0)), ...[-0.5, 0, 0.5].map((a) => bone(0.0052, a ? 0.045 : 0.055, (g) => g.rotateX(Math.PI / 2).translate(0, D + 0.006, a ? 0.024 : 0.029).rotateY(a))), bone(0.0045, 0.026, (g) => g.rotateX(-Math.PI / 2).translate(0, D + 0.007, -0.014))])!;
}
/** An egg this long (m), standing round its middle and lying on its side, fat end back. */
export function eggShape(long = 0.058): Part { const g = new SphereGeometry(1, 10, 8), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 0.78 - 0.13 * y; p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); } g.scale(long / 2, long / 2, long / 2).rotateX(Math.PI / 2 - 0.12); g.computeVertexNormals(); return g; }
/** Half a dozen brown eggs in an open paper carton, for the market. */
export function eggCarton(): { geometry: Part; material: MeshStandardNodeMaterial } {
  const paper = 0x8f8a80, wall = (w: number, h: number, d: number, x: number, y: number, z: number) => dyed(ballBox(w, h, d).translate(x, y, z), paper);
  const cups = Array.from({ length: 6 }, (_, i) => [((i % 3) - 1) * 0.05, i < 3 ? -0.025 : 0.025]);
  return { geometry: mergeGeometries([wall(0.158, 0.012, 0.106, 0, 0.006, 0), ...[-1, 1].flatMap((e) => [wall(0.158, 0.03, 0.004, 0, 0.015, e * 0.052), wall(0.004, 0.03, 0.106, e * 0.078, 0.015, 0)]), ...cups.map(([x, z], i) => dyed(eggShape(0.054).deleteAttribute('uv').rotateX(-Math.PI / 2 + 0.12).translate(x, 0.034, z), [0xb57b4e, 0xc99569, 0xd9b590][(i * 2) % 3]))])!, material: new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.75 }) };
}
const ballBox = (w: number, h: number, d: number) => { const g = new CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h, d).deleteAttribute('uv'); g.computeVertexNormals(); return g; };

export type CoopView = { object: Group; readonly hens: readonly Hen[]; update(dt: number, g: Garden, camera: Camera, hour: number): void; ready(on: boolean): void };
export function createCoopView(heightAt: (x: number, z: number) => number): CoopView {
  const object = new Group(), flock = new Flock(), n = flock.hens.length, y0 = heightAt(COOP.x, COOP.z), some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1;
  object.name = 'hens'; object.position.set(COOP.x, y0, COOP.z); object.rotation.y = COOP.yaw;
  const ground = (x: number, z: number) => { const p = atCoop(x, z); return heightAt(p.x, p.z) - y0; };

  // feathers in rows, like tiles: each a little darker along its edge, more of it on the speckled one
  const feathers = new MeshStandardNodeMaterial({ roughness: 0.82 }), paint = attribute('color', 'vec3') as Node<'vec3'>, down = attribute('down', 'float') as Node<'float'>, coat = attribute('coat', 'vec4') as Node<'vec4'>;
  const row = uv().y.mul(46), cell = vec2(fract(uv().x.mul(18).add(mod(floor(row), 2).mul(0.5))).sub(0.5), fract(row).mul(0.55)), edge = smoothstep(0.34, 0.6, length(cell)).mul(smoothstep(0.125, 0.07, (attribute('position', 'vec3') as Node<'vec3'>).z)); // softer on the breast, where the rows close in
  feathers.colorNode = mix(paint, paint.mul(coat.rgb).mul(mix(vec3(1.06), vec3(0.5), edge.mul(coat.a))), down);
  const coats = (each: number) => new InstancedBufferAttribute(new Float32Array(Array.from({ length: n * each }, (_, i) => { const h = Math.floor(i / each); return [...COATS[h], h === 2 ? 1.7 : 0.6]; }).flat()), 4), around = new Sphere(new Vector3(0, 0.5, 5), 6);
  const part = (g: Part, each: number) => { g.setAttribute('coat', coats(each)); const m = new InstancedMesh(g, feathers, n * each); m.castShadow = m.receiveShadow = true; m.boundingSphere = around; object.add(m); return m; };
  const bodies = part(body(), 1), heads = part(head(), 1), legs = part(leg(), 2);

  // the eggs, two for every one you see, and the corn in the pan
  const SHOWN = NESTS_HOLD / 2, eggs = new InstancedMesh(eggShape(), new MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.55 }), SHOWN), m4 = new Matrix4(), q = new Quaternion(), e = new Euler(), v = new Vector3(), s = new Vector3(), tone = new Color(), floorAt = ground(NESTS.x, NESTS.out);
  for (let i = 0; i < SHOWN; i++) { const box = i % 3, k = Math.floor(i / 3); eggs.setMatrixAt(i, m4.compose(v.set(NESTS.x + (box - 1) * (NESTS.wide / 3) + ((k % 3) - 1) * 0.062 + (some(i) - 0.5) * 0.02, floorAt + 0.225 + (some(i + 9) - 0.5) * 0.008, NESTS.out + 0.05 + (k < 3 ? 0.035 : -0.035) + (some(i + 5) - 0.5) * 0.015), q.setFromEuler(e.set(0, some(i + 3) * 6.3, 0)), s.setScalar(0.94 + some(i + 7) * 0.12))); eggs.setColorAt(i, tone.set([0xb57b4e, 0xd9b590, 0xc58e61][i % 3])); }
  eggs.castShadow = eggs.receiveShadow = true; eggs.computeBoundingSphere(); object.add(eggs);
  const corn = new Mesh(new SphereGeometry(FEEDER.r - 0.025, 20, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.12, 1), new MeshStandardNodeMaterial({ color: 0xb07a26, roughness: 0.95 })); corn.position.set(FEEDER.x, ground(FEEDER.x, FEEDER.z) + 0.2, FEEDER.z); corn.receiveShadow = true; object.add(corn);

  const base = new Matrix4(), turn = new Matrix4(), you = new Vector3(), up = new Vector3(0, 1, 0), dip = Array.from({ length: n }, () => 0), one = new Vector3(1, 1, 1);
  const pose = (h: Hen, i: number, dt: number) => {
    const k = h.inside ? 0 : SIZE[i], step = (h.far / 0.075) * Math.PI, going = Math.min(1, h.speed / 0.3), t = h.since;
    // pecking: down, a few quick taps, and up for a look round
    const beat = t % 2.6, want = h.doing === 'peck' ? (beat < 1.7 ? 1 - 0.16 * Math.max(0, Math.sin(beat * 13)) : 0) : 0; dip[i] += (want - dip[i]) * Math.min(1, dt * 11);
    const d = dip[i], bob = going * Math.sin(step) * 0.012, look = h.doing === 'stand' ? Math.round(Math.sin(t * 0.9 + i * 2) * 1.6) * 0.42 : 0;
    base.compose(v.set(h.x, ground(h.x, h.z) + h.y, h.z), q.setFromEuler(e.set(0, h.yaw, going * Math.sin(step) * 0.05)), s.setScalar(k));
    // she tips forward at the hips to reach the ground
    turn.compose(v.set(0, HIP.y - 0.012 * d + Math.abs(bob) * 0.4, 0), q.setFromEuler(e.set(d * 0.52, 0, 0)), one).multiply(m4.makeTranslation(0, -HIP.y, 0)); turn.premultiply(base);
    bodies.setMatrixAt(i, turn);
    m4.compose(v.set(NECK.x, NECK.y - 0.03 * d, NECK.z + bob), q.setFromEuler(e.set(d * 1.55, look * (1 - d), 0)), s.set(1, 1 + 0.12 * d, 1)); heads.setMatrixAt(i, m4.premultiply(turn));
    for (const side of [0, 1]) { const a = Math.sin(step + side * Math.PI) * 0.55 * going; legs.setMatrixAt(i * 2 + side, m4.compose(v.set((side ? 1 : -1) * HIP.x, HIP.y + Math.max(0, Math.cos(step + side * Math.PI)) * 0.012 * going, HIP.z), q.setFromEuler(e.set(a, 0, 0)), one).premultiply(base)); }
  };
  let warm = false, was = -1;
  return {
    object, hens: flock.hens,
    ready(on) { warm = on; object.traverse((o) => { if (on) o.visible = true; o.frustumCulled = !on; }); eggs.count = on ? 1 : 0; },
    update(dt, g, camera, hour) {
      if (warm) return;
      object.visible = has(g, 'coop') && Math.hypot(camera.position.x - COOP.x, camera.position.z - COOP.z) < SEEN;
      if (!object.visible) { was = -1; return; }
      if (was < 0 || Math.abs(hour - was) > 0.5) flock.settle(hour); // you have just come, or the clock was moved
      was = hour;
      you.copy(camera.position).sub(object.position).applyAxisAngle(up, -COOP.yaw);
      flock.update(Math.min(dt, 0.1), hour, g.coop.meals > 0, you.y < 3 ? you : null);
      flock.hens.forEach((h, i) => pose(h, i, dt));
      for (const m of [bodies, heads, legs]) m.instanceMatrix.needsUpdate = true;
      eggs.count = Math.min(SHOWN, Math.ceil(g.coop.nests / 2)); eggs.visible = eggs.count > 0; corn.visible = g.coop.meals > 0;
    },
  };
}
