/** Draws what is out for sale at the market, on the trays in market.ts, and the light and glass of its fridges. No rules in here. The building is in world/works.ts. */
import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Vector3, type BufferGeometry, type Camera, type Material } from 'three/webgpu';
import { eggCarton } from './coopView';
import type { Loose } from './cornView';
import type { Garden } from './garden';
import { BERRY, CARROT, COB, HEAD, HEADED, ONION, SPUD, tomatoSkin } from './held';
import type { HideId } from './kitchen';
import { bowlShape, type Foods3D } from './kitchenView';
import type { Meats } from './meatView';
import { FRIDGE, SECTIONS, inStock, trays, type ProductId, type Tray } from './market';
import { FLOOR, STAND } from './stand';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Beyond this the food is not drawn (m). */
const SEEN = 70;
/** How something is laid out on its tray: its shape and size, the room each takes across and back (m), how high its middle is, how many layers, how many of the goods one stands for, and which way it lies. */
type Laid = { shape: BufferGeometry; skin: Material; size: number; across: number; back: number; lift: number; layers?: number; each?: number; turn(i: number): number; roll?(i: number): number; /** Browned by the grill, 0 to 1. */ brown?: number };
export type MarketView = { object: Group; update(g: Garden, camera: Camera): void; ready(on: boolean): void };

export function createMarketView(heightAt: (x: number, z: number) => number, fruit: BufferGeometry, loose: Loose, food: Foods3D, meats: Meats): MarketView {
  const object = new Group(), goods = new Group(), red = tomatoSkin(), clay = new MeshStandardNodeMaterial({ color: 0xb9ab93, roughness: 0.55, side: 2 });
  const some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1, spin = (i: number) => i * 2.1, end = -Math.PI / 2, copy = (m: Material) => (m as MeshStandardNodeMaterial).clone();
  object.name = 'market'; object.position.set(STAND.x, heightAt(STAND.x, STAND.z) + FLOOR, STAND.z); object.add(goods);
  const salad = { size: 0.72, across: 0.215, back: 0.21, turn: spin };
  const cut = (l: { geometry: BufferGeometry; material: Material }, across: number, back: number, rest: Partial<Laid> = {}): Laid[] => [{ shape: l.geometry, skin: l.material, size: 1, across, back, lift: 0, turn: (i) => (some(i) - 0.5) * 0.25, ...rest }];
  const smoked = (l: { geometry: BufferGeometry; material: Material }, across: number, back: number, brown: number, rest: Partial<Laid> = {}): Laid[] => [{ shape: l.geometry, skin: copy(l.material), size: 1, across, back, lift: 0, turn: (i) => (some(i) - 0.5) * 0.25, brown, ...rest }];
  const strips = (color: Color): Laid[] => [{ shape: meats.jerky.geometry, skin: Object.assign(copy(meats.jerky.material), { color }), size: 0.17, across: 0.058, back: 0.19, lift: 0.008, layers: 3, turn: (i) => end + (some(i) - 0.5) * 0.5 }];
  const hides = (skin: Material, size: number): Laid[] => [{ shape: meats.folded, skin, size, across: 0.8, back: 0.5, lift: 0.005 + size * 0.045, layers: 3, turn: (i) => (some(i) - 0.5) * 0.3 }];
  const furs: Record<HideId, Laid[]> = { deerhide: hides(meats.fur('deer', false), 0.52), rabbitfur: hides(meats.fur('rabbit', false), 0.36), boarhide: hides(meats.fur('boar', false), 0.46), drydeer: hides(meats.fur('deer', true), 0.52), dryrabbit: hides(meats.fur('rabbit', true), 0.36), dryboar: hides(meats.fur('boar', true), 0.46), bearhide: hides(meats.fur('bear', false), 0.56), drybear: hides(meats.fur('bear', true), 0.56) };
  const carton = eggCarton(), LAID: Record<ProductId, Laid[]> = {
    egg: [{ shape: carton.geometry, skin: carton.material, size: 1, across: 0.172, back: 0.12, lift: 0.002, each: 6, turn: (i) => (some(i) - 0.5) * 0.08 }],
    ...furs, bluegillfillet: cut(meats.bluegillfillet, 0.23, 0.155), pikefillet: cut(meats.pikefillet, 0.33, 0.165),
    backstrap: cut(meats.backstrap, 0.32, 0.14), belly: cut(meats.belly, 0.24, 0.16, { layers: 1 }), ribs: cut(meats.ribs, 0.29, 0.21), rabbit: cut(meats.rabbit, 0.23, 0.17), ground: cut(meats.ground, 0.21, 0.16), meat: cut(meats.meat, 0.2, 0.16),
    ribplate: cut(meats.ribplate, 0.24, 0.23), burger: cut(meats.burger, 0.14, 0.15),
    stew: [{ ...salad, shape: bowlShape(), skin: clay, lift: 0.002 }, { ...salad, shape: meats.stew.geometry, skin: meats.stew.material, lift: 0.045 }],
    jerky: strips(new Color(1, 1, 1)), rabbitjerky: strips(new Color(1.9, 1.7, 1.45)),
    bacon: smoked(meats.belly, 0.24, 0.17, 0.72, { size: 1.05, layers: 2, lift: 0.004 }), smokedribs: smoked(meats.ribs, 0.29, 0.21, 0.5), smokedroast: smoked(food.meat, 0.245, 0.23, 0.62, { size: 0.24, lift: 0.03, turn: (i) => 0.3 + some(i) * 0.7 }), smokedchop: smoked(food.meat, 0.16, 0.14, 0.5, { size: 0.15, lift: 0.02, turn: (i) => 0.2 + some(i) * 0.9 }),
    smokedbluegill: smoked(food.fish.bluegill, 0.15, 0.27, 0.5, { size: 0.25, lift: 0.025, turn: (i) => 1.4 + (some(i) - 0.5) * 0.15 }), smokedpike: smoked(food.fish.pike, 0.5, 0.14, 0.5, { size: 0.46, lift: 0.025, turn: (i) => (some(i) - 0.5) * 0.12 }),
    roast: [{ shape: food.meat.geometry, skin: food.meat.material, size: 0.25, across: 0.245, back: 0.23, lift: 0.03, turn: (i) => 0.3 + some(i) * 0.7 }],
    chop: [{ shape: food.meat.geometry, skin: Object.assign(copy(food.meat.material), { color: new Color(1.25, 1.12, 1.05) }), size: 0.15, across: 0.16, back: 0.14, lift: 0.02, turn: (i) => 0.2 + some(i) * 0.9 }],
    tomato: [{ shape: fruit, skin: red, size: 0.09, across: 0.1, back: 0.125, lift: 0.045, turn: spin }],
    potato: [{ shape: loose.potato.geometry, skin: loose.potato.material, size: SPUD * 0.9, across: 0.105, back: 0.125, lift: 0.045, turn: spin }],
    onion: [{ shape: loose.onion.geometry, skin: loose.onion.material, size: ONION * 0.95, across: 0.1, back: 0.125, lift: 0.045, turn: spin }],
    strawberry: [{ shape: loose.strawberry.geometry, skin: loose.strawberry.material, size: BERRY * 1.3, across: 0.095, back: 0.1, lift: 0.03, turn: spin }],
    lettuce: [{ shape: loose.lettuce.geometry, skin: loose.lettuce.material, size: HEAD, across: 0.255, back: 0.25, lift: 0.07, each: HEADED, turn: spin }],
    corn: [{ shape: loose.corn.geometry, skin: loose.corn.material, size: COB, across: 0.072, back: 0.26, lift: 0.03, layers: 2, turn: (i) => end + (some(i) - 0.5) * 0.2, roll: (i) => some(i) * 6 }],
    carrot: [{ shape: loose.carrot.geometry, skin: loose.carrot.material, size: CARROT, across: 0.066, back: 0.25, lift: 0.022, layers: 2, turn: (i) => end + (some(i) - 0.5) * 0.2, roll: (i) => some(i) * 6 }],
    bluegill: [{ shape: food.fish.bluegill.geometry, skin: food.fish.bluegill.material, size: 0.3, across: 0.17, back: 0.45, lift: 0.03, turn: (i) => 1.35 + (some(i) - 0.5) * 0.15 }],
    pike: [{ shape: food.fish.pike.geometry, skin: food.fish.pike.material, size: 0.56, across: 0.58, back: 0.15, lift: 0.03, turn: (i) => (some(i) - 0.5) * 0.1 }],
    roastcorn: [{ shape: loose.corn.geometry, skin: copy(loose.corn.material), size: COB, across: 0.08, back: 0.27, lift: 0.028, layers: 2, turn: () => end, roll: (i) => i * 1.3, brown: 0.6 }],
    roastpotato: [{ shape: loose.potato.geometry, skin: copy(loose.potato.material), size: SPUD, across: 0.115, back: 0.125, lift: 0.045, turn: spin, brown: 0.6 }],
    salad: [{ ...salad, shape: bowlShape(), skin: clay, lift: 0.002 }, { ...salad, shape: loose.lettuce.geometry, skin: loose.lettuce.material, size: HEAD * 0.66, lift: 0.055 }, ...[0, 2.1, 4.2].map((a) => ({ ...salad, shape: fruit, skin: red, size: 0.04, lift: 0.095, turn: (i: number) => a + i }))],
    grilledbluegill: [{ shape: food.fish.bluegill.geometry, skin: copy(food.fish.bluegill.material), size: 0.25, across: 0.14, back: 0.3, lift: 0.025, turn: (i) => 1.4 + (some(i) - 0.5) * 0.15, brown: 0.35 }],
    grilledpike: [{ shape: food.fish.pike.geometry, skin: copy(food.fish.pike.material), size: 0.4, across: 0.45, back: 0.13, lift: 0.025, turn: (i) => (some(i) - 0.5) * 0.12, brown: 0.35 }],
    steak: [{ shape: food.steak.geometry, skin: food.steak.material, size: 0.18, across: 0.2, back: 0.2, lift: 0.025, layers: 2, turn: (i) => some(i) * 3 }],
  };

  const m4 = new Matrix4(), lean = new Quaternion(), turn = new Quaternion(), roll = new Quaternion(), X = v(1, 0, 0), Y = v(0, 1, 0), at = v(0, 0, 0), white = new Color(1, 1, 1), brown = new Color(0.42, 0.24, 0.12), tint = new Color();
  /** Where every one goes on a tray, the front row first. */
  const spots = (l: Laid, t: Tray): Matrix4[] => {
    const nx = Math.max(1, Math.floor((t.wide - 0.05) / l.across)), nz = Math.max(1, Math.floor(t.deep / l.back)), out: Matrix4[] = [], cherry = l.shape === fruit && l.size < 0.05;
    lean.setFromAxisAngle(X, t.lean);
    for (let k = 0; k < (l.layers ?? 1); k++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const n = out.length, a = l.turn(n);
      at.set((i - (nx - 1) / 2) * (t.wide - 0.05) / nx * (k ? 0.94 : 1), l.lift + k * l.lift * 1.7, -(j + 0.5) * (t.deep / nz));
      if (cherry) at.add(v(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04)); // three round the bowl
      at.applyQuaternion(lean).add(v(t.x, t.y, t.z));
      out.push(m4.compose(at, lean.clone().multiply(turn.setFromAxisAngle(Y, a)).multiply(roll.setFromAxisAngle(X, l.roll?.(n) ?? 0)), v(l.size, l.size, l.size)).clone());
    }
    return out;
  };
  const shown: { id: ProductId; mesh: InstancedMesh; each: number }[] = [];
  for (const s of SECTIONS) {
    const all = trays(s);
    for (const id of s.products) for (const l of LAID[id]) {
      const places = all.filter((t) => t.id === id).flatMap((t) => spots(l, t.at)), mesh = new InstancedMesh(l.shape, l.skin, places.length);
      places.forEach((p, i) => { mesh.setMatrixAt(i, p); if (l.brown !== undefined) mesh.setColorAt(i, tint.copy(white).lerp(brown, l.brown + some(i) * 0.2)); });
      mesh.computeBoundingSphere(); mesh.castShadow = mesh.receiveShadow = true;
      goods.add(mesh); shown.push({ id, mesh, each: l.each ?? 1 });
    }
  }

  // the fridges: a lit back and a lamp down each side, behind glass
  const lamp = new MeshStandardNodeMaterial({ color: 0xffffff, emissive: 0xeaf4ff, emissiveIntensity: 0.9 }), lining = new MeshStandardNodeMaterial({ color: 0xb9b6ae, roughness: 0.7, emissive: 0xfff0dc, emissiveIntensity: 0.1 }), glass = new MeshStandardNodeMaterial({ color: 0xcfe6ee, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false }), handle = new MeshStandardNodeMaterial({ color: 0x8d9296, roughness: 0.35, metalness: 0.6 });
  const part = (g: BufferGeometry, m: Material, x: number, y: number, z: number) => { const o = new Mesh(g, m); o.position.set(x, y, z); object.add(o); };
  for (const s of SECTIONS) if (s.kind === 'fridge') {
    const w = s.wide - 0.12, mid = (0.32 + FRIDGE.tall - 0.1) / 2, tall = FRIDGE.tall - 0.42;
    part(new BoxGeometry(w, tall, 0.01), lining, s.x, mid, FRIDGE.front - FRIDGE.deep + 0.07);
    for (const e of [-1, 1]) part(new BoxGeometry(0.02, tall - 0.06, 0.03), lamp, s.x + e * (w / 2 - 0.02), mid, FRIDGE.front - 0.09);
    part(new BoxGeometry(w, tall, 0.012), glass, s.x, mid, FRIDGE.front - 0.01);
    for (const e of [-1, 1]) part(new CylinderGeometry(0.011, 0.011, 0.55, 8), handle, s.x + e * 0.075, 1.12, FRIDGE.front + 0.045);
  }

  return {
    object,
    ready(on) { object.visible = on; for (const { mesh } of shown) { mesh.visible = true; mesh.count = on ? 1 : mesh.instanceMatrix.count; } object.traverse((o) => { o.frustumCulled = !on; }); },
    update(g, camera) {
      object.visible = Math.hypot(camera.position.x - STAND.x, camera.position.z - STAND.z) < SEEN;
      if (object.visible) for (const { id, mesh, each } of shown) { mesh.count = Math.min(mesh.instanceMatrix.count, Math.ceil(inStock(g, id) / each)); mesh.visible = mesh.count > 0; }
    },
  };
}
