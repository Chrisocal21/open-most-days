/**
 * Draws the grill, the cutting board and everything cooked or caught that is out on the stand. No rules in here.
 * The fish are Chris's own models, made with Meshy for Least Concern. The grill, the board and the bowls are made here.
 */
import { BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Vector2, Vector3, type BufferGeometry, type Camera, type Material, type MeshStandardMaterial } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Loose } from './cornView';
import { CARROT, COB, HEAD, SPUD, tomatoSkin } from './held';
import { COLUMNS, COOK, CUTS, DEEP, FISH, shown, type FishId, type FoodId, type Kitchen } from './kitchen';
import { BOARD, FISH_PART, GRILL, KITCHEN, MEAL_PART, STAND } from './stand';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** How long the fish are on ice and on the grill (m). Out of the water they are their real size. */
const ICED: Record<FishId, number> = { bluegill: 0.24, pike: 0.62 }, GRILLED: Record<FishId, number> = { bluegill: 0.25, pike: 0.38 };
/** Beyond this the food is not drawn (m). */
const SEEN = 70;

/** A fish 1 m long along x, lying on its side, around its own middle. */
export async function loadFish(): Promise<Record<FishId, { geometry: BufferGeometry; material: MeshStandardNodeMaterial }>> {
  const [bluegill, pike] = await Promise.all(FISH.map(async (f) => {
    const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/fishing/${f}.glb`);
    let from: Mesh | null = null;
    scene.traverse((o) => { if ((o as Mesh).isMesh) from = o as Mesh; });
    const { geometry: old, material } = from! as Mesh, geometry = old.clone().center().rotateX(-Math.PI / 2);
    geometry.computeBoundingBox();
    const long = geometry.boundingBox!.max.x - geometry.boundingBox!.min.x;
    geometry.scale(1 / long, 1 / long, 1 / long);
    return { geometry, material: new MeshStandardNodeMaterial({ map: (material as MeshStandardMaterial).map, roughness: 0.42, metalness: 0 }) };
  }));
  return { bluegill, pike };
}

/** Grey ash with embers glowing through it. */
function embers(): CanvasTexture {
  const c = document.createElement('canvas'), W = (c.width = 256), H = (c.height = 128), x = c.getContext('2d')!, r = (i: number) => Math.abs(Math.sin(i * 91.7) * 43758.5) % 1;
  x.fillStyle = '#120300'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) {
    const hot = r(i + 900) ** 2.2, size = 5 + r(i + 300) * 9;
    x.fillStyle = `rgb(${40 + hot * 215},${6 + hot * 95},${2 + hot * 18})`;
    x.beginPath(); x.ellipse(r(i) * W, r(i + 500) * H, size, size * 0.7, r(i + 50) * 3, 0, 7); x.fill();
  }
  return new CanvasTexture(c);
}

export type KitchenView = { object: Group; /** The knife comes down. */ chop(): void; update(dt: number, k: Kitchen, cuts: number, camera: Camera): void; /** Everything on, so its shaders are made before you get there. */ ready(on: boolean): void };

export async function createKitchenView(heightAt: (x: number, z: number) => number, fruit: BufferGeometry, loose: Loose): Promise<KitchenView> {
  const object = new Group(), food = new Group(), fish = await loadFish(), red = tomatoSkin(), m4 = new Matrix4(), q = new Quaternion(), q2 = new Quaternion(), up = v(0, 1, 0), along = v(1, 0, 0);
  const black = new MeshStandardNodeMaterial({ color: 0x2b2826, roughness: 0.78, metalness: 0.2, side: 2 }), steel = new MeshStandardNodeMaterial({ color: 0x77726a, roughness: 0.5, metalness: 0.4 }), wood = new MeshStandardNodeMaterial({ color: 0x8a5f38, roughness: 0.8 }), clay = new MeshStandardNodeMaterial({ color: 0xb9ab93, roughness: 0.55, side: 2 }), ice = new MeshStandardNodeMaterial({ color: 0xd3e2e8, roughness: 0.25 }), coals = new MeshStandardNodeMaterial({ color: 0x1c1917, roughness: 1, emissive: 0xffffff, emissiveMap: embers(), emissiveIntensity: 0 });
  const mesh = (g: BufferGeometry, m: Material, x: number, y: number, z: number, into = object) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; into.add(o); return o; };
  const many = (g: BufferGeometry, m: Material, n: number, place: (i: number) => [Vector3, Quaternion, number]) => {
    const all = new InstancedMesh(g, m, n);
    for (let i = 0; i < n; i++) { const [p, turn, s] = place(i); all.setMatrixAt(i, m4.compose(p, turn, v(s, s, s))); }
    all.computeBoundingSphere(); all.castShadow = all.receiveShadow = true; food.add(all);
    return all;
  };
  const turned = (a: number, b = 0) => q.setFromAxisAngle(up, a).clone().multiply(q2.setFromAxisAngle(along, b));

  // ---------- the grill: an oil drum cut in half ----------
  const gx = KITCHEN.x + GRILL, gy = heightAt(KITCHEN.x, KITCHEN.z), gz = KITCHEN.z, top = gy + 0.9, half = (open: number) => new CylinderGeometry(0.31, 0.31, 1.3, 20, 1, false, open, Math.PI).rotateZ(Math.PI / 2);
  const pan = mesh(half(0), black, gx, top, gz), lid = mesh(half(0), black, gx, top + 0.293, gz - 0.208);
  pan.rotation.x = 0; lid.rotation.x = 0;
  // turn each half so its open side faces up, and forward for the lid leaning back
  const down = (o: Mesh, want: Vector3) => { const p = o.geometry.getAttribute('position'), mid = v(0, 0, 0), a = v(0, 0, 0); let n = 0; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); if (Math.hypot(a.y, a.z) > 0.2) { mid.add(a.setX(0)); n++; } } o.quaternion.setFromUnitVectors(mid.divideScalar(n).normalize(), want.normalize()); };
  down(pan, v(0, -1, 0)); down(lid, v(0, 0.35, -1));
  for (const i of [-0.5, 0.5]) for (const j of [-0.22, 0.22]) mesh(new BoxGeometry(0.045, 1, 0.045), black, gx + i, gy + 0.28, gz + j);
  mesh(new BoxGeometry(1.2, 0.02, 0.5), coals, gx, top - 0.1, gz).receiveShadow = false;
  for (let i = 0; i < 27; i++) mesh(new CylinderGeometry(0.005, 0.005, 0.58, 5).rotateX(Math.PI / 2), steel, gx - 0.6 + i * 0.046, top, gz).castShadow = false;
  for (const j of [-0.26, 0, 0.26]) mesh(new CylinderGeometry(0.006, 0.006, 1.26, 5).rotateZ(Math.PI / 2), steel, gx, top - 0.01, gz + j).castShadow = false;
  mesh(new CylinderGeometry(0.014, 0.014, 0.6, 8).rotateZ(Math.PI / 2), wood, gx, top + 0.6, gz - 0.085);

  // ---------- the board, the knife and a bowl ----------
  const bx = KITCHEN.x + BOARD, by = gy + 0.905, bowl = new LatheGeometry([[0, 0], [0.06, 0], [0.065, 0.008], [0.11, 0.045], [0.135, 0.09], [0.128, 0.09], [0.102, 0.05], [0.055, 0.016], [0, 0.014]].map(([a, b]) => new Vector2(a, b)), 28);
  mesh(new BoxGeometry(0.5, 0.03, 0.32), wood, bx - 0.12, by + 0.015, gz + 0.06);
  const knife = new Group(); knife.position.set(bx + 0.02, by + 0.035, gz + 0.12); object.add(knife);
  mesh(new BoxGeometry(0.2, 0.034, 0.003), steel, -0.1, 0.018, 0, knife); mesh(new BoxGeometry(0.11, 0.024, 0.016), black, 0.055, 0.026, 0, knife);
  mesh(bowl, clay, bx + 0.45, by, gz + 0.02);
  const mixing = mesh(loose.lettuce.geometry, loose.lettuce.material, bx + 0.45, by + 0.06, gz + 0.02), waiting = [mesh(loose.lettuce.geometry, loose.lettuce.material, bx - 0.24, by + 0.09, gz + 0.04), mesh(loose.carrot.geometry, loose.carrot.material, bx - 0.02, by + 0.05, gz - 0.03)];
  waiting[0].scale.setScalar(HEAD * 0.7); waiting[1].scale.setScalar(CARROT);

  // ---------- on the grill ----------
  const spot = (c: number, i: number) => v(gx + (c - 1) * 0.42, top + 0.02, gz + (i - 1) * 0.17), white = new Color(1, 1, 1), brown = new Color(0.42, 0.24, 0.12), tint = new Color();
  const cobs = many(loose.corn.geometry, (loose.corn.material as MeshStandardNodeMaterial).clone(), DEEP, (i) => [spot(0, i).add(v(0, 0.02, 0)), turned(0.1 * i, i), COB]);
  const spuds = many(loose.potato.geometry, (loose.potato.material as MeshStandardNodeMaterial).clone(), DEEP, (i) => [spot(1, i).add(v(0, 0.03, 0)), turned(i * 2, i), SPUD * 1.1]);
  const grilling = Object.fromEntries(FISH.map((f) => [f, many(fish[f].geometry, fish[f].material.clone(), DEEP, (i) => [spot(2, i).add(v(0, 0.02, 0)), turned(0.08 * (i - 1)), GRILLED[f]])])) as Record<FishId, InstancedMesh>;
  const cooked = (g: InstancedMesh, i: number, done: number) => g.setColorAt(i, tint.copy(white).lerp(brown, done * 0.75));
  for (const g of [cobs, spuds, ...Object.values(grilling)]) for (let i = 0; i < DEEP; i++) cooked(g, i, 0); // before its shader is made, or it never browns
  /** Everything one part of the grill can show. Spots with nothing on them shrink away. */
  const hide = new Matrix4().makeScale(0, 0, 0), home = new Map<InstancedMesh, Matrix4[]>([cobs, spuds, ...Object.values(grilling)].map((g) => [g, Array.from({ length: DEEP }, (_, i) => { const m = new Matrix4(); g.getMatrixAt(i, m); return m; })]));

  // ---------- on the stand ----------
  const sy = heightAt(STAND.x, STAND.z), fx = STAND.x + FISH_PART, mx = STAND.x + MEAL_PART, lean = 0.36, tray = mesh(new BoxGeometry(0.94, 0.1, 0.7, 1), ice, fx, sy + 0.9, STAND.z);
  tray.rotation.x = lean;
  const lying = (x: number, z: number, turn: number): [Vector3, Quaternion] => [v(fx + x, sy + 0.968 - Math.sin(lean) * z, STAND.z + z * Math.cos(lean)), q2.setFromAxisAngle(along, lean).clone().multiply(q.setFromAxisAngle(up, turn))];
  const iced: Record<FishId, InstancedMesh> = {
    bluegill: many(fish.bluegill.geometry, fish.bluegill.material, 8, (i) => [...lying(-0.38 + (i % 2) * 0.22, 0.26 - Math.floor(i / 2) * 0.17, 1.2 + (i % 3) * 0.1), ICED.bluegill]),
    pike: many(fish.pike.geometry, fish.pike.material, 4, (i) => [...lying(0.08 + i * 0.11, 0, 1.5 + (i % 2) * 0.08), ICED.pike]),
  };
  /** Two shelves: the front one, then the one behind. */
  const shelf = (x: number, i: number, front: number, gap: number, lift: number) => { const b = Number(i >= front); return v(mx + x + ((i % front) - (front - 1) / 2) * gap, sy + (b ? 0.99 : 0.86) + lift, STAND.z + (b ? -0.14 : 0.2)); };
  const done = (m: Material) => { const d = (m as MeshStandardNodeMaterial).clone(); return d; }, dark = (g: InstancedMesh, most = 0.85) => { for (let i = 0; i < g.instanceMatrix.count; i++) cooked(g, i, most + (i % 3) * 0.1); return g; };
  const at = [-0.72, -0.2, 0.29, 0.76], salads = (g: BufferGeometry, m: Material, lift: number, size: number) => many(g, m, 4, (i) => [shelf(at[2], i, 2, 0.2, lift), turned(i * 2.2), size]);
  const saladParts = [salads(bowl, clay, 0, 0.72), salads(loose.lettuce.geometry, loose.lettuce.material, 0.055, HEAD * 0.66)];
  const cherry = many(fruit, red, 12, (i) => { const p = shelf(at[2], Math.floor(i / 3), 2, 0.2, 0.09), a = (i % 3) * 2.1 + i; return [p.add(v(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04)), turned(i * 1.7), 0.04]; });
  const meals: [FoodId, InstancedMesh][] = [
    ['roastcorn', dark(many(loose.corn.geometry, done(loose.corn.material), 10, (i) => [shelf(at[0], i, 5, 0.085, 0.025), turned(Math.PI / 2, i * 1.3), COB]))],
    ['roastpotato', dark(many(loose.potato.geometry, done(loose.potato.material), 10, (i) => [shelf(at[1], i, 5, 0.09, 0.035).add(v(0, 0, (i % 2) * 0.09 - 0.05)), turned(i * 2.1), SPUD]))],
    ['grilledbluegill', dark(many(fish.bluegill.geometry, done(fish.bluegill.material), 3, (i) => [v(mx + at[3], sy + 0.875, STAND.z + 0.1 + i * 0.1), turned(0.1 * i), GRILLED.bluegill]), 0.45)],
    ['grilledpike', dark(many(fish.pike.geometry, done(fish.pike.material), 3, (i) => [v(mx + at[3], sy + 1.005, STAND.z - 0.26 + i * 0.11), turned(0.06 * i), GRILLED.pike]), 0.45)],
  ];
  // a pale platter under the grilled fish
  for (const [y, z] of [[0.863, 0.2], [0.993, -0.15]]) mesh(new CylinderGeometry(0.2, 0.18, 0.012, 32).scale(1, 1, 0.72), clay, mx + at[3], sy + y, STAND.z + z);
  object.add(food);
  let hit = 1, heat = 0;
  const show = (g: InstancedMesh, n: number) => { g.count = Math.min(g.instanceMatrix.count, n); g.visible = g.count > 0; };

  return {
    object,
    ready(on) { object.visible = on; for (const g of food.children as InstancedMesh[]) { g.visible = true; if (on) g.count = 1; else g.count = g.instanceMatrix.count; } object.traverse((o) => { o.frustumCulled = !on; }); },
    chop() { hit = 0; },
    update(dt, k, cuts, camera) {
      object.visible = Math.hypot(camera.position.x - STAND.x, camera.position.z - STAND.z) < SEEN;
      if (!object.visible) return;
      hit = Math.min(1, hit + dt * 5);
      knife.rotation.z = -Math.sin(hit * Math.PI) * 0.5; knife.position.x = bx + 0.02 - cuts * 0.03;
      mixing.visible = cuts > 0; mixing.scale.setScalar(HEAD * 0.75 * (cuts / CUTS));
      for (const w of waiting) w.visible = cuts > 0;
      heat += (Number(k.grill.some(Boolean)) - heat) * Math.min(1, dt * 1.5); coals.emissiveIntensity = heat * 0.9;
      const draw = (g: InstancedMesh, i: number, on: { done: number } | null) => { g.setMatrixAt(i, on ? home.get(g)![i] : hide); cooked(g, i, on ? on.done / COOK : 0); };
      COLUMNS.forEach((c, j) => { for (let i = 0; i < DEEP; i++) { const s = k.grill[j * DEEP + i]; if (c === 'fish') for (const f of FISH) draw(grilling[f], i, s?.what === `grilled${f}` ? s : null); else draw(c === 'corn' ? cobs : spuds, i, s); } });
      for (const g of [cobs, spuds, ...Object.values(grilling)]) { g.instanceMatrix.needsUpdate = true; g.instanceColor!.needsUpdate = true; }
      for (const f of FISH) show(iced[f], k.out[f]);
      for (const [f, g] of meals) show(g, shown(k, f));
      for (const g of saladParts) show(g, k.out.salad);
      show(cherry, Math.min(4, k.out.salad) * 3);
    },
  };
}
