/** Draws what is alive in the hydroponic house: the plants in their channels, the water, the lamps, the glass, and what is packed in the crates. No rules in here. The frame and the channels themselves are drawn in baseView.ts. */
import { BoxGeometry, BufferAttribute, BufferGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Sphere, Vector3, type Camera, type Material } from 'three/webgpu';
import { CHANNEL, CHANNELS, GLASS, PACK, atGlass, has } from './base';
import type { Bed, CropId, Garden } from './garden';
import type { GardenView, Hanging, Painter } from './gardenView';
import { BERRY, HEAD, tomatoSkin } from './held';
import { LONG, ROWS } from './hydro';

/** Plants are drawn this near, and the glass and lamps this near (m). */
const PLANTS = 55, SEEN = 160;
/** What lies in a full crate: how big one is (m), how many show, how many real ones each stands for, and how they lie. */
const TOPS: Record<(typeof ROWS)[number], { size: number; n: number; each: number; cols: number }> = { lettuce: { size: HEAD * 0.85, n: 6, each: 4, cols: 3 }, strawberry: { size: BERRY * 1.3, n: 45, each: 2, cols: 9 }, tomato: { size: 0.085, n: 24, each: 4, cols: 6 } };
export type HydroView = { object: Group; /** What is near enough to pick, and which row and place it is in. */ readonly hanging: Hanging[]; glow(h: Hanging | null): void; /** Something was picked: draw it again. */ touch(): void; update(dt: number, g: Garden, camera: Camera): void; ready(on: boolean): void };

export async function createHydroView(heightAt: (x: number, z: number) => number, garden: GardenView): Promise<HydroView> {
  const { x, z, yaw, half: W, back: B, front: F, floor: L, eaves, rise, sill, door } = GLASS, y = heightAt(x, z), object = new Group(), house = new Group(), eye = new Vector3(Infinity, 0, 0);
  object.name = 'hydroponic house'; house.position.set(x, y, z); house.rotation.y = yaw; object.add(house);
  const painter: Painter = await garden.painter(LONG, new Sphere(new Vector3(x, y + 1.2, z), 7)), plants = new Group();
  plants.add(...painter.meshes); object.add(plants);

  // the glass, one sheet: sides, roof, back, and a front with a doorway in it
  const pos: number[] = [], sheet = (...p: [number, number, number][]) => { for (let i = 2; i < p.length; i++) pos.push(...p[0], ...p[i - 1], ...p[i]); }, D = door.wide / 2, up = (q: number) => eaves + rise * (1 - Math.abs(q) / W), low = L + sill;
  for (const e of [-1, 1]) { sheet([e * W, low, B], [e * W, low, F], [e * W, eaves, F], [e * W, eaves, B]); sheet([e * W, eaves + 0.02, B], [e * W, eaves + 0.02, F], [0, eaves + rise + 0.02, F], [0, eaves + rise + 0.02, B]); sheet([e * D, low, F], [e * W, low, F], [e * W, eaves, F], [e * D, up(D), F]); }
  sheet([-W, low, B], [W, low, B], [W, eaves, B], [0, eaves + rise, B], [-W, eaves, B]); sheet([-D, L + door.tall, F], [D, L + door.tall, F], [D, up(D), F], [0, eaves + rise, F], [-D, up(D), F]);
  sheet([D + 0.15, L + 0.1, F + 0.13], [D + 1.75, L + 0.1, F + 0.13], [D + 1.75, L + door.tall, F + 0.13], [D + 0.15, L + door.tall, F + 0.13]);
  const panes = new BufferGeometry(); panes.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); panes.computeVertexNormals();
  const glass = new Mesh(panes, new MeshStandardNodeMaterial({ color: 0xcfe6ee, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.13, depthWrite: false, side: DoubleSide })); house.add(glass);

  // the water, with a white raft on the lettuce's, and a lamp over each channel
  const mid = (CHANNEL.back + CHANNEL.front) / 2, run = CHANNEL.front - CHANNEL.back - 0.06, water = new MeshStandardNodeMaterial({ color: 0x1d3a40, roughness: 0.06 }), foam = new MeshStandardNodeMaterial({ color: 0xc9cdc8, roughness: 0.85 }), lit = new MeshStandardNodeMaterial({ color: 0xffffff, emissive: 0xfff2e2, emissiveIntensity: 1 }), hood = new MeshStandardNodeMaterial({ color: 0xaeb2b0, roughness: 0.5 });
  const part = (w: number, h: number, d: number, m: Material, px: number, py: number, pz: number) => { const o = new Mesh(new BoxGeometry(w, h, d), m); o.position.set(px, py, pz); o.receiveShadow = true; house.add(o); return o; };
  CHANNELS.forEach((c, i) => {
    const top = L + c.tall;
    part(c.wide - 0.06, 0.02, run, water, c.x, top - 0.09, mid);
    if (!i) part(c.wide - 0.1, 0.05, LONG - 0.1, foam, c.x, top - 0.055, GLASS.first - (LONG - 1) / 2);
    else for (let k = 0; k < LONG; k++) part(c.wide - 0.05, 0.02, 0.94, foam, c.x, top - 0.02, GLASS.first - k); // lids with holes for the plants
    part(0.16, 0.05, run, hood, c.x * 0.97, eaves - 0.1, mid); part(0.07, 0.02, run - 0.1, lit, c.x * 0.97, eaves - 0.125, mid);
  });

  // what is packed, a crate for each
  const some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1, m4 = new Matrix4(), q = new Quaternion(), v = new Vector3(), s = new Vector3(), axis = new Vector3(0, 1, 0), red = tomatoSkin();
  const heaps = ROWS.map((c, r) => {
    const t = TOPS[c], shape = c === 'tomato' ? { geometry: garden.fruit, material: red } : garden.loose[c], o = new InstancedMesh(shape.geometry, shape.material, t.n), rows = c === 'lettuce' ? 2 : c === 'tomato' ? 4 : 5, wide = 0.5, deep = 0.35;
    for (let i = 0; i < t.n; i++) { const spot = (i * (c === 'lettuce' ? 5 : 7)) % t.n, a = spot % t.cols, b = Math.floor(spot / t.cols); o.setMatrixAt(i, m4.compose(v.set(PACK.x + 0.04 + ((a + 0.5) / t.cols - 0.5) * wide + (some(i + r) - 0.5) * (t.size * 0.5), L + PACK.tall + (c === 'lettuce' ? 0.2 : 0.17), PACK.z + (r - 1) * 0.56 + ((b + 0.5) / rows - 0.5) * deep + (some(i + r + 80) - 0.5) * t.size * 0.5), q.setFromAxisAngle(axis, some(i + 40) * 6.3), s.setScalar(t.size))); }
    o.computeBoundingSphere(); o.castShadow = o.receiveShadow = true; house.add(o);
    return { c, t, o };
  });

  // a stand-in bed for each metre of channel, so the plants there each look a little different
  const beds = ROWS.map((_, r) => Array.from({ length: LONG }, (_, i): Bed => ({ x: r * 31 + 7, z: i * 5 + 3, wet: 1, plant: null, box: true }))), spots = ROWS.map((_, r) => Array.from({ length: LONG }, (_, i) => atGlass(CHANNELS[r].x, GLASS.first - i)));
  let wait = 0, warm = false, aimed: Hanging | null = null;
  const draw = (g: Garden) => {
    painter.begin();
    g.hydro.rows.forEach((row, r) => row.forEach((p, i) => { const b = beds[r][i], at = spots[r][i]; b.plant = p; painter.add(b, p, at.x, y + L + CHANNELS[r].tall - (ROWS[r] === 'tomato' ? 0.02 : ROWS[r] === 'strawberry' ? -0.02 : 0.005), at.z, eye, aimed); }));
    painter.end();
  };
  return {
    object,
    get hanging() { return plants.visible ? painter.hanging : []; },
    glow(h) { if (h?.bed !== aimed?.bed || h?.spot !== aimed?.spot) { aimed = h; wait = 0; } },
    touch() { wait = 0; },
    ready(on) { warm = on; object.traverse((o) => { if (on) o.visible = true; o.frustumCulled = !on; }); for (const { o } of heaps) o.count = on ? 1 : 0; for (const m of painter.meshes) (m.geometry as BufferGeometry & { instanceCount: number }).instanceCount = on ? 1 : 0; if (!on) wait = 0; },
    update(dt, g, camera) {
      if (warm) return;
      const away = Math.hypot(camera.position.x - x, camera.position.z - z);
      object.visible = has(g, 'hydro') && away < SEEN;
      if (!object.visible) return;
      plants.visible = away < PLANTS;
      painter.glow(aimed);
      for (const { c, t, o } of heaps) { o.count = Math.min(t.n, Math.ceil(g.hydro.crate[c as CropId] / t.each)); o.visible = o.count > 0; o.position.y = -0.1 * (1 - o.count / t.n); }
      if (plants.visible && ((wait -= dt) <= 0 || eye.distanceTo(camera.position) > 0.6)) { wait = 0.5; eye.copy(camera.position); draw(g); }
    },
  };
}
