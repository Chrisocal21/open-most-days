/**
 * Draws the garden: the dug beds, the plants, every tomato, the flying dirt and the water. No rules in here.
 * The tomato plant was grown with WeedsJS (maxliebscher, MIT, licenses/weedsjs-LICENSE.txt) and baked by tools/garden/tomato.mjs.
 */
import {
  BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial,
  MeshStandardNodeMaterial, PlaneGeometry, Quaternion, RepeatWrapping, Sphere, SRGBColorSpace, TextureLoader, Vector3, type Camera, type Node,
} from 'three/webgpu';
import { attribute, cameraViewMatrix, clamp, cos, exp, float, max, mix, mx_noise_float, positionGeometry, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { throughLeaf, type PlantLight } from '../land/plants/material';
import { createCornView, type Loose } from './cornView';
import { createGreensView } from './greensView';
import { createRootView } from './rootView';
import { SOIL, createPlanterView } from './planterView';
import { FIELDS } from '../world/plan';
import { createSprinklerView } from './sprinklerView';
import { MOST_BEDS, SPOTS, bedKey, middleOf, ripeness, sizeOf, type Bed, type Garden, type Plant } from './garden';

const BASE = `${import.meta.env.BASE_URL}assets/`;
/** How high a bed stands over the ploughed soil (m). */
export const MOUND = 0.1;
/** Plants nearer than this get their full shape; tomatoes are drawn at all only this near (m). */
const FULL = 5, CRUMBLY = 8, FRUIT_FAR = 34, COVERED = 30, FRUIT_NEAR = 3.5, FRUITS = 1600, CLOSE_FRUITS = 160, BITS = 220;

/** How strongly the sun shows through a leaf. The grass has 0.3, but these leaves are wide and solid, and the whole field went yellow. */
const SUN_THROUGH = 0.22;

type Shape = { verts: number; tris: number; pos: number; nor: number; col: number; index: number };
type Stage = { growth: number; bloom: boolean; variant: number; top: number; spots: number[][]; lods: Shape[] };
type Baked = { step: number; stages: Stage[]; fruit: Shape[] };
type V4 = Node<'vec4'>;
type F = Node<'float'>;

async function loadTomato() {
  const r = await fetch(`${BASE}garden/tomato.bin`);
  if (!r.ok) throw new Error(`tomato.bin: ${r.status}`);
  const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), at = 4 + n, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Baked;
  const shape = (s: Shape) => {
    const g = new InstancedBufferGeometry(), pos = new Int16Array(buf, at + s.pos, s.verts * 4), p = new Float32Array(s.verts * 3);
    for (let i = 0; i < s.verts; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = pos[i * 4 + k] / head.step;
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('normal', new BufferAttribute(new Int8Array(buf, at + s.nor, s.verts * 4), 4, true));
    g.setAttribute('color', new BufferAttribute(new Uint8Array(buf, at + s.col, s.verts * 4), 4, true));
    g.setIndex(new BufferAttribute(new Uint16Array(buf, at + s.index, s.tris * 3), 1));
    g.instanceCount = 0;
    return g;
  };
  return { stages: head.stages.map((s) => ({ ...s, shapes: s.lods.map(shape) })), fruit: head.fruit.map(shape) };
}

export const stream = (g: InstancedBufferGeometry, name: string, count: number) => { const a = new InstancedBufferAttribute(new Float32Array(count * 4), 4); g.setAttribute(name, a); return a; };
export const flush = (a: InstancedBufferAttribute, n: number) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; };
export const hash = (x: number, z: number, k = 0) => Math.abs(Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453) % 1;

/** One tomato, ear, carrot or potato in the world, for aiming at. */
export type Hanging = { bed: Bed; spot: number; x: number; y: number; z: number; r: number; ripe: number };
/** Draws plants that stand somewhere other than the garden, with the same leaves and fruit. Between `begin` and `end`, add each one; what is near enough to pick goes in `hanging`. */
export type Painter = { meshes: Mesh[]; hanging: Hanging[]; begin(): void; add(b: Bed, p: Plant, x: number, root: number, z: number, eye: Vector3, lit: Hanging | null): void; end(): void; glow(h: Hanging | null): void };
export type GardenView = {
  /** For up to `most` beds' worth of tomatoes, lettuce, onions and strawberries, all inside `within`. */
  painter(most: number, within: Sphere): Promise<Painter>;
  object: Group;
  /** The shape of one tomato, 1 m across. */
  fruit: BufferGeometry;
  /** One of every other crop, each 1 m across. */
  loose: Loose;
  /** Tomatoes near the camera, as last drawn. */
  hanging: Hanging[];
  /** Something changed: redraw the beds and plants on the next frame. */
  touch(): void;
  /** Rustle the plant in this bed. */
  shake(bed: Bed): void;
  /** Outline a square, or nothing. */
  mark(at: { x: number; z: number } | null, ok: boolean): void;
  /** Light up the tomato under the crosshair, or nothing. */
  glow(h: Hanging | null): void;
  dirt(x: number, z: number, away: Vector3): void;
  drop(from: Vector3, to: Vector3): void;
  update(dt: number, camera: Camera): void;
  /** Draw one of everything, so the shaders are ready before the first bed is dug. */
  ready(on: boolean): void;
};

export async function createGardenView(garden: Garden, heightAt: (x: number, z: number) => number, light: PlantLight): Promise<GardenView> {
  const loader = new TextureLoader(), tile = async (n: string, srgb: boolean) => { const t = await loader.loadAsync(`${BASE}textures/ground/${n}.jpg`); t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = SRGBColorSpace; return t; };
  const [baked, soil, bumps] = await Promise.all([loadTomato(), tile('mud_diff_1k', true), tile('mud_nor_gl_1k', false)]);
  const object = new Group(), time = uniform(0), lit = uniform(new Vector3(0, -999, 0)), heights = new Map<Bed, number>();
  object.name = 'garden';

  // ---------- beds ----------
  const mounds = [18, 6].map((n) => { // near ones crumbly, far ones plain
    const grid = new PlaneGeometry(1, 1, n, n).rotateX(-Math.PI / 2), g = new InstancedBufferGeometry();
    g.setAttribute('position', grid.getAttribute('position')); g.setIndex(grid.getIndex()); g.instanceCount = 0;
    return { g, at: stream(g, 'at', MOST_BEDS), n: 0 };
  }), at = attribute('at', 'vec4') as V4; // middle of the bed; how wet
  const soilMat = new MeshStandardNodeMaterial({ metalness: 0 });
  const heap = (q: Node<'vec2'>) => { // a raked mound: crumbly on top, spilling a little at the sides
    const w = q.add(at.xz), rough = mx_noise_float(vec3(w.mul(5.5), 0)).mul(0.6).add(mx_noise_float(vec3(w.mul(17), 3)).mul(0.4)), edge = max(q.x.abs(), q.y.abs().mul(1.04)).add(rough.mul(0.035));
    return smoothstep(0.5, 0.2, edge).mul(float(MOUND).add(rough.mul(0.055))).sub(smoothstep(0.42, 0.5, edge).mul(0.06));
  };
  const q0 = positionGeometry.xz, h0 = heap(q0), E = 0.03;
  soilMat.positionNode = vec3(at.x.add(q0.x), at.y.add(h0), at.z.add(q0.y));
  const slope = varying(vec3(h0.sub(heap(q0.add(vec2(E, 0)))), E, h0.sub(heap(q0.add(vec2(0, E))))));
  const spot = varying(vec2(at.x.add(q0.x), at.z.add(q0.y))), wet = varying(at.w), lift = varying(h0);
  const damp = smoothstep(0, 0.75, wet.add(mx_noise_float(vec3(spot.mul(3), 7)).mul(0.22).mul(wet.mul(4).min(1)))).toVar();
  const crumbs = texture(soil, spot.mul(0.62)).rgb, tilt = texture(bumps, spot.mul(0.62)).xy.mul(2).sub(1);
  soilMat.colorNode = vec4(crumbs.mul(vec3(1.04, 0.86, 0.72)).mul(mix(1.4, 0.36, damp)).mul(smoothstep(-0.05, 0.09, lift).mul(0.55).add(0.5)), 1);
  soilMat.roughnessNode = mix(0.98, 0.78, damp);
  soilMat.normalNode = cameraViewMatrix.mul(vec4(slope.normalize().add(vec3(tilt.x, 0, tilt.y.negate()).mul(0.55)).normalize(), 0)).xyz.normalize();
  const bedMeshes = mounds.map((m) => new Mesh(m.g, soilMat));

  // ---------- plants ----------
  /** How far a point `y` up a plant rooted at (x, z) leans: the breeze, and a rustle that starts at `hit`. */
  const lean = (x: F, z: F, y: F, hit: F) => {
    const since = max(time.sub(hit), 0), rustle = exp(since.mul(-3.6)).mul(sin(since.mul(24))).mul(0.055);
    return vec2(sin(time.mul(1.6).add(x.mul(1.3)).add(z)).mul(0.02).add(sin(time.mul(4.1).add(x.mul(5))).mul(0.006)).add(rustle), sin(time.mul(1.25).add(z.mul(1.7))).mul(0.014).add(rustle.mul(0.6))).mul(y);
  };
  const leafMat = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.86, side: DoubleSide }), pa = attribute('at', 'vec4') as V4, pb = attribute('how', 'vec4') as V4; // foot and turn; size, rustle, lit up, ripe
  {
    const c = cos(pa.w), s = sin(pa.w), q = positionGeometry.mul(pb.x), n = attribute('normal', 'vec4').xyz as unknown as Node<'vec3'>, bend = lean(pa.x, pa.z, q.y, pb.y), k = attribute('color', 'vec4') as V4;
    const at = vec3(q.x.mul(c).add(q.z.mul(s)).add(bend.x), q.y, q.z.mul(c).sub(q.x.mul(s)).add(bend.y)).add(pa.xyz), tall = clamp(positionGeometry.y.mul(0.7).add(0.62), 0, 1.2), ripe = smoothstep(0.5, 1, pb.w), GREEN = vec3(0.42, 0.78, 0.35), WHITE = vec3(1, 1, 1);
    leafMat.positionNode = at;
    // leaves are lit from above on both sides, so the undersides do not go black
    const up = varying(vec3(n.x.mul(c).add(n.z.mul(s)), n.y.abs().add(0.35), n.z.mul(c).sub(n.x.mul(s))));
    leafMat.normalNode = cameraViewMatrix.mul(vec4(up, 0)).xyz.normalize();
    leafMat.colorNode = vec4(varying(k.xyz.mul(k.xyz)).mul(varying(tall)).mul(vec3(1.05, 1.1, 0.9)).mul(mix(GREEN, WHITE, varying(ripe))), 1);
    // lit up when you aim at it, and the sun coming through the leaves; both worked out at the corners, so they cost next to nothing
    const sun = k.xyz.mul(k.xyz).mul(tall.sub(0.5)).mul(mix(GREEN, WHITE, ripe)).mul(light.key).mul(throughLeaf(light, at).mul(SUN_THROUGH));
    leafMat.emissiveNode = varying(vec3(0.3, 0.26, 0.08).mul(pb.z).add(sun));
  }
  const [corn, roots, greens] = await Promise.all([createCornView(`${BASE}garden/corn.glb`, leafMat), createRootView(`${BASE}garden/roots.glb`, leafMat), createGreensView(`${BASE}garden/greens.glb`, leafMat)]);

  // ---------- tomatoes ----------
  const fruitMat = new MeshStandardNodeMaterial({ metalness: 0 }), fa = attribute('at', 'vec4') as V4, fb = attribute('how', 'vec4') as V4; // middle and radius; the plant's x and z, rustle, ripeness
  {
    const ripe = varying(fb.w), k = attribute('color', 'vec4') as V4, turn = fa.x.mul(91).add(fa.z.mul(57)), c = cos(turn), s = sin(turn), p = positionGeometry.mul(fa.w.mul(2)), n = attribute('normal', 'vec4').xyz as unknown as Node<'vec3'>;
    const place = vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s))), bend = lean(fb.x, fb.y, fa.y.sub((attribute('foot', 'vec4') as V4).x), fb.z);
    fruitMat.positionNode = fa.xyz.add(place).add(vec3(bend.x, 0, bend.y));
    fruitMat.normalNode = cameraViewMatrix.mul(vec4(varying(vec3(n.x.mul(c).add(n.z.mul(s)), n.y, n.z.mul(c).sub(n.x.mul(s)))), 0)).xyz.normalize();
    const skin = mix(mix(vec3(0.17, 0.27, 0.05), vec3(0.62, 0.24, 0.03), smoothstep(0.55, 0.85, ripe)), vec3(0.62, 0.03, 0.012), smoothstep(0.8, 1, ripe)), own = varying(k), isSkin = own.w.greaterThan(0.5);
    const aimed = varying(smoothstep(0.02, 0.01, fa.xyz.sub(lit).length()));
    fruitMat.colorNode = vec4(isSkin.select(skin, own.xyz.mul(own.xyz)), 1);
    fruitMat.emissiveNode = vec3(0.55, 0.16, 0.06).mul(aimed).mul(isSkin.select(float(1), float(0)));
    fruitMat.roughnessNode = isSkin.select(float(0.32), float(0.8));
  }
  const stakeMat = new MeshStandardNodeMaterial({ metalness: 0, roughness: 0.9 });
  stakeMat.positionNode = positionGeometry.add(vec3(pa.w.mul(positionGeometry.y), 0, 0)).add(pa.xyz);
  stakeMat.colorNode = vec4(mix(vec3(0.24, 0.16, 0.09), vec3(0.42, 0.31, 0.19), mx_noise_float(positionGeometry.mul(vec3(90, 7, 90)).add(pa.xyz)).mul(0.5).add(0.5)), 1);
  /** The tomato plants, their stakes and their fruit, for up to so many of each. */
  const tomatoes = (most: number, close: number, distant: number) => {
    /** The same shape again, with its own places to stand. */
    const own = (from: InstancedBufferGeometry) => { const g = new InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, from.getAttribute(k)); g.setIndex(from.getIndex()); g.instanceCount = 0; return g; };
    const plants = baked.stages.flatMap((stage) => stage.shapes.map((shape, far) => {
      const g = own(shape), m = new Mesh(g, leafMat);
      m.castShadow = !far;
      return { stage, far, g, m, a: stream(g, 'at', most), b: stream(g, 'how', most) };
    }));
    const steps = [...new Set(baked.stages.map((q) => q.growth))];
    const stake = new InstancedBufferGeometry(), post = new BoxGeometry(0.024, 1.3, 0.024).translate(0, 0.65, 0);
    for (const k of ['position', 'normal'] as const) stake.setAttribute(k, post.getAttribute(k));
    stake.setIndex(post.getIndex()); stake.instanceCount = 0;
    const stakeAt = stream(stake, 'at', most);
    const stakes = new Mesh(stake, stakeMat);
    stakes.castShadow = true;

    const fruits = baked.fruit.map((shape, i) => {
      const g = own(shape), many = i ? distant : close, m = new Mesh(g, fruitMat);
      m.castShadow = !i;
      return { g, m, many, n: 0, a: stream(g, 'at', many), b: stream(g, 'how', many), c: stream(g, 'foot', many) };
    });
    let posts = 0;
    return {
      meshes: [stakes, ...plants.map((p) => p.m), ...fruits.map((f) => f.m)],
      begin() { posts = 0; for (const p of plants) p.g.instanceCount = 0; for (const f of fruits) f.n = 0; },
      add(b: Bed, p: Plant, x0: number, root: number, z0: number, eye: Vector3, hit: number, hanging: Hanging[]) {
        const away = Math.hypot(x0 - eye.x, z0 - eye.z), size = sizeOf(p), turn = hash(b.x, b.z) * 6.283, big = 0.88 + 0.2 * hash(b.x, b.z, 1);
        stakeAt.setXYZW(posts++, x0 + 0.05, root - 0.12, z0 - 0.05, (hash(b.x, b.z, 2) - 0.5) * 0.06);
        // the shape for this size, stretched so it grows without jumps
        const want = Math.max(0.03, size), step = steps.reduce((best, g) => (Math.abs(Math.log(g / want)) < Math.abs(Math.log(best / want)) ? g : best)), s = (big * want) / step;
        const choice = plants.filter((q) => q.stage.growth === step && q.far === Number(away > FULL)), draw = choice[Math.floor(hash(b.x, b.z, 3) * choice.length)], { stage } = draw;
        const i = draw.g.instanceCount++;
        draw.a.setXYZW(i, x0, root, z0, turn); draw.b.setXYZW(i, s, hit, 0, 1);
        if (!stage.spots.length || away > FRUIT_FAR) return;
        const c = Math.cos(turn), k = Math.sin(turn);
        for (let j = 0; j < SPOTS && j < stage.spots.length; j++) {
          const ripe = ripeness(p, j);
          if (ripe <= 0) continue;
          const [sx, sy, sz, sr] = stage.spots[j], r = sr * s * (0.22 + 0.78 * Math.min(1, ripe / 0.62)), x = x0 + (sx * c + sz * k) * s, yy = root + sy * s + (sr * s - r) * 0.9, z = z0 + (sz * c - sx * k) * s;
          const near = Math.hypot(x - eye.x, yy - eye.y, z - eye.z);
          const f = fruits[near < FRUIT_NEAR && fruits[0].n < close ? 0 : 1];
          if (f.n >= f.many) continue;
          f.a.setXYZW(f.n, x, yy, z, r); f.b.setXYZW(f.n, x0, z0, hit, ripe); f.c.setXYZW(f.n, root, 0, 0, 0); f.n++;
          if (near < 4) hanging.push({ bed: b, spot: j, x, y: yy, z, r, ripe });
        }
      },
      end() {
        stake.instanceCount = posts; flush(stakeAt, posts); stakes.visible = posts > 0;
        for (const p of plants) { flush(p.a, p.g.instanceCount); flush(p.b, p.g.instanceCount); p.m.visible = p.g.instanceCount > 0; }
        for (const f of fruits) { f.g.instanceCount = f.n; flush(f.a, f.n); flush(f.b, f.n); flush(f.c, f.n); f.m.visible = f.n > 0; }
      },
    };
  };
  const toms = tomatoes(MOST_BEDS, CLOSE_FRUITS, FRUITS);

  const one = new BufferGeometry(); // the same tomato without the many places, for your hands
  for (const k of ['position', 'normal', 'color']) one.setAttribute(k, baked.fruit[0].getAttribute(k));
  one.setIndex(baked.fruit[0].getIndex());

  const planters = await createPlanterView(`${BASE}garden/planter.glb`, one);

  // ---------- the outline on the ground ----------
  const ring = new BoxGeometry(1, 0.012, 1), ringMat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), good = uniform(1), rp = positionGeometry;
  const side = varying(rp.xz);
  ringMat.colorNode = vec4(1, 0.93, 0.76, 1);
  ringMat.opacityNode = smoothstep(0.472, 0.482, max(side.x.abs(), side.y.abs())).mul(mix(0.18, 0.7, good));
  const outline = new Mesh(ring, ringMat);
  outline.visible = false;

  // ---------- flying dirt and water ----------
  const crumb = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshStandardNodeMaterial({ color: 0x3a281b, roughness: 1 }), BITS), bead = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshStandardNodeMaterial({ color: 0xc4dcea, roughness: 0.08, transparent: true, opacity: 0.8 }), BITS);
  type Bit = { p: Vector3; v: Vector3; life: number; size: number };
  const bits = [crumb, bead].map((mesh) => ({ mesh, list: Array.from({ length: BITS }, (): Bit => ({ p: new Vector3(), v: new Vector3(), life: 0, size: 0 })), next: 0 }));
  const launch = (kind: 0 | 1, p: Vector3, v: Vector3, life: number, size: number) => { const s = bits[kind], b = s.list[s.next++ % BITS]; b.p.copy(p); b.v.copy(v); b.life = life; b.size = size; };
  const m4 = new Matrix4(), spinQ = new Quaternion(), scale = new Vector3(), up = new Vector3(0, 1, 0), dir = new Vector3();

  const sprinklers = createSprinklerView(heightAt);
  const all = [...bedMeshes, ...sprinklers.meshes, ...toms.meshes, ...corn.meshes, ...roots.meshes, ...greens.meshes, ...planters.meshes, outline, crumb, bead];
  // every plant's place is worked out in the shader, so say where they can be: anywhere on the garden's soil. Out of view, none of it is drawn
  const soils = FIELDS.filter((f) => f.crop === 'garden'), x0 = Math.min(...soils.map((f) => f.x0)), x1 = Math.max(...soils.map((f) => f.x1)), z0 = Math.min(...soils.map((f) => f.z0)), z1 = Math.max(...soils.map((f) => f.z1));
  const whole = new Sphere(new Vector3((x0 + x1) / 2, heightAt((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + 8), planted = new Set<Mesh>(all.filter((m) => m !== outline && m.geometry instanceof InstancedBufferGeometry && !(m instanceof InstancedMesh)));
  for (const m of planted) m.geometry.boundingSphere = whole;
  for (const m of all) { m.frustumCulled = planted.has(m); m.receiveShadow = m !== outline; object.add(m); }
  const shaken = new Map<Bed, number>(), hanging: Hanging[] = [], eye = new Vector3(Infinity, 0, 0);
  let clock = 0, wait = 0, dirty = true, warming = false, aimed: Hanging | null = null;

  const foot = (b: Bed) => { let h = heights.get(b); if (h === undefined) { const m = middleOf(b); h = heightAt(m.x, m.z); heights.set(b, h); } return h; };
  const redraw = () => {
    for (const m of mounds) m.n = 0;
    toms.begin(); corn.begin(); roots.begin(); greens.begin();
    hanging.length = 0;
    for (const b of garden.beds.values()) {
      const m = middleOf(b), y = foot(b) + (b.box ? SOIL : 0), away = Math.hypot(m.x - eye.x, m.z - eye.z), p = b.plant;
      const mound = mounds[Number(away > CRUMBLY)];
      if (away < COVERED || !p || b.box || sizeOf(p) < 0.6) mound.at.setXYZW(mound.n++, m.x, y, m.z, b.wet); // under a grown plant far off the raked soil cannot be told from the field's own
      if (!p) continue;
      const root = y + MOUND - 0.015, hit = shaken.get(b) ?? -99;
      if (p.crop === 'corn') { corn.add(b, p, m.x, root, m.z, eye, hit, aimed, hanging); continue; }
      if (p.crop !== 'tomato') { (p.crop === 'carrot' || p.crop === 'potato' ? roots : greens).add(b, p, m.x, root, m.z, eye, hit, aimed, hanging); continue; }
      toms.add(b, p, m.x, root, m.z, eye, hit, hanging);
    }
    toms.end(); corn.end(); roots.end(); greens.end();
    planters.draw(garden, (s) => { const m = middleOf(s); return heightAt(m.x, m.z); });
    mounds.forEach((m, i) => { m.g.instanceCount = m.n; flush(m.at, m.n); bedMeshes[i].visible = m.n > 0; });
    sprinklers.place(garden);
  };

  return {
    async painter(most, within) {
      const t = tomatoes(most, 40, most * SPOTS), l = await createGreensView(`${BASE}garden/greens.glb`, leafMat, most), meshes = [...t.meshes, ...l.meshes], hanging: Hanging[] = [];
      for (const m of meshes) { m.geometry.boundingSphere = within; m.receiveShadow = true; m.visible = false; }
      return {
        meshes, hanging,
        begin() { hanging.length = 0; t.begin(); l.begin(); },
        add(b, p, x, root, z, eye, lit) { if (p.crop === 'tomato') t.add(b, p, x, root, z, eye, -99, hanging); else l.add(b, p, x, root, z, eye, -99, lit, hanging, true); },
        end() { t.end(); l.end(); },
        glow(h) { if (h) lit.value.set(h.x, h.y, h.z); },
      };
    },
    object, hanging, fruit: one, loose: { corn: corn.cob, carrot: roots.carrot, potato: roots.potato, ...greens.loose },
    touch() { dirty = true; },
    shake(bed) { shaken.set(bed, clock); dirty = true; },
    mark(a, ok) {
      outline.visible = !!a;
      if (!a) return;
      const m = middleOf(a);
      outline.position.set(m.x, heightAt(m.x, m.z) + (garden.beds.get(bedKey(a.x, a.z))?.box ? 0.39 : 0.035), m.z);
      good.value = ok ? 1 : 0;
    },
    glow(h) {
      if (h?.bed !== aimed?.bed || h?.spot !== aimed?.spot) { aimed = h; dirty = true; }
      if (h) lit.value.set(h.x, h.y, h.z); else lit.value.set(0, -999, 0);
    },
    dirt(x, z, away) {
      const y = heightAt(x, z) + 0.05, r = Math.random;
      for (let i = 0; i < 26; i++) launch(0, scale.set(x + (r() - 0.5) * 0.45, y, z + (r() - 0.5) * 0.45), dir.set((r() - 0.5) * 1.5 - away.x * r() * 1.3, 1 + r() * 1.9, (r() - 0.5) * 1.5 - away.z * r() * 1.3), 0.5 + r() * 0.35, 0.008 + r() * r() * 0.026);
    },
    drop(from, to) { // thrown so it lands on the spot: x and z in a straight line, y under gravity
      const t = 0.32 + Math.random() * 0.06, r = Math.random;
      dir.set((to.x + (r() - 0.5) * 0.55 - from.x) / t, (to.y - from.y) / t + 4.9 * t, (to.z + (r() - 0.5) * 0.55 - from.z) / t);
      launch(1, scale.copy(from).add(up.set((r() - 0.5) * 0.05, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05)), dir, t, 0.0022 + r() * 0.0025);
      up.set(0, 1, 0);
    },
    update(dt, camera) {
      clock += dt; time.value = clock; wait -= dt;
      sprinklers.update(dt, garden, camera);
      const off = Math.max(0, whole.center.distanceTo(camera.position) - whole.radius), step = 0.6 + off * 0.08; // from far away nothing changes much
      if ((dirty && (off < 40 || wait < 0.4)) || wait <= 0 || eye.distanceToSquared(camera.position) > step * step) {
        eye.copy(camera.position); dirty = false; wait = off < 40 ? 0.5 : 2;
        redraw();
      }
      for (const [i, s] of bits.entries()) {
        let live = 0;
        for (const b of s.list) {
          if (b.life <= 0) continue;
          b.life -= dt; b.v.y -= 9.8 * dt; b.p.addScaledVector(b.v, dt);
          const long = i ? 1 + Math.min(5, b.v.length() * 1.5) : 1;
          spinQ.setFromUnitVectors(up, dir.copy(b.v).normalize());
          s.mesh.setMatrixAt(live++, m4.compose(b.p, spinQ, scale.set(b.size, b.size * long, b.size)));
        }
        s.mesh.count = live; s.mesh.visible = live > 0 || warming;
        if (live) s.mesh.instanceMatrix.needsUpdate = true;
      }
    },
    ready(on) {
      warming = on;
      for (const m of all) { m.frustumCulled = !on && planted.has(m); m.visible = on; if (on) { if (m instanceof InstancedMesh) m.count = Math.max(1, m.count); else if (m.geometry instanceof InstancedBufferGeometry) m.geometry.instanceCount = Math.max(1, m.geometry.instanceCount as number); } } // nothing to draw would mean nothing gets ready
      if (!on) dirty = true;
    },
  };
}
