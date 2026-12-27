/**
 * Draws the harvester, the grain truck, the grain trailer, your old pickup and the grate they pour into. No rules in here.
 * The models are ours, from vehicles/improved: built in code, then improved by Codex. Credits are in CREDITS.md.
 */
import { BoxGeometry, BufferAttribute, Color, CylinderGeometry, Group, Mesh, MeshStandardNodeMaterial, Object3D, Quaternion, Vector3, type BufferGeometry, type Camera, type MeshStandardMaterial, type Texture } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Farmhand } from './farmhand';
import { CROP_IDS, total, type CropId, type Garden, type Goods } from './garden';
import { GRATE, HOLDS, PIPE } from './machines';

/** What a load of each looks like from a few metres off. */
const COLOR: Record<CropId, number> = { corn: 0xc4942f, carrot: 0xd9702a, potato: 0xa98352, onion: 0xc99a5b, tomato: 0xb8321f, lettuce: 0x7fa548, strawberry: 0xb3202a };
/** Beyond this they are not drawn; beyond the other, they cast no shadow (m). */
const SEEN = 450, SHADOW = 110;
const X = new Vector3(1, 0, 0);

/** A vehicle from the kit. Everything in one part is joined into one mesh, or two if some of it has no picture, so it is cheap to draw. */
async function loadVehicle(loader: GLTFLoader, file: string, paint?: Color) {
  const { scene } = await loader.loadAsync(`${import.meta.env.BASE_URL}assets/machines/${file}.glb`), meshes: Mesh[] = [], parts = new Map<string, Object3D>();
  let map: Texture | null = null;
  scene.traverse((o) => { if ((o as Mesh).isMesh) { meshes.push(o as Mesh); map ??= ((o as Mesh).material as MeshStandardMaterial).map; } else if (o.name) parts.set(o.name, o); });
  if (map) (map as Texture).anisotropy = 4;
  const skin = new MeshStandardNodeMaterial({ map, vertexColors: true, roughness: 0.68, metalness: 0.05 }), plain = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, metalness: 0 });
  const joined = new Map<Object3D, { skin: BufferGeometry[]; plain: BufferGeometry[] }>();
  for (const m of meshes) {
    const old = m.material as MeshStandardMaterial, from = m.geometry, color = from.getAttribute('color'), n = from.getAttribute('position').count, rgb = new Float32Array(n * 3), tint = paint && old.name === 'paint' ? paint : old.color, home = m.parent === scene.children[0] ? m : m.parent!; // a part of one material is a mesh itself
    for (let i = 0; i < n; i++) { rgb[i * 3] = (color ? color.getX(i) : 1) * tint.r; rgb[i * 3 + 1] = (color ? color.getY(i) : 1) * tint.g; rgb[i * 3 + 2] = (color ? color.getZ(i) : 1) * tint.b; }
    from.setAttribute('color', new BufferAttribute(rgb, 3));
    if (!joined.has(home)) joined.set(home, { skin: [], plain: [] });
    joined.get(home)![old.map ? 'skin' : 'plain'].push(from);
  }
  for (const [home, all] of joined) {
    const into = new Object3D(); // a part that is itself a mesh becomes a holder for its joined ones
    if ((home as Mesh).isMesh) { into.name = home.name; into.position.copy(home.position); into.quaternion.copy(home.quaternion); into.scale.copy(home.scale); home.parent!.add(into); home.removeFromParent(); parts.set(into.name, into); } else for (const c of [...home.children]) if ((c as Mesh).isMesh) c.removeFromParent();
    for (const [list, material] of [[all.skin, skin], [all.plain, plain]] as const) if (list.length) { const m = new Mesh(mergeGeometries(list), material); m.castShadow = m.receiveShadow = true; ((home as Mesh).isMesh ? into : home).add(m); }
  }
  const part = (n: string) => { const o = parts.get(n); if (!o) throw new Error(`${file}.glb has no ${n}`); return o; };
  const heap = parts.get('load_grain') ?? new Object3D(), pile = new MeshStandardNodeMaterial({ roughness: 0.9, metalness: 0 });
  let top = heap.position.y;
  heap.traverse((o) => { if ((o as Mesh).isMesh) (o as Mesh).material = pile; });
  const wheels = [...parts].filter(([n]) => n.startsWith('wheel_')).map(([n, o]) => ({ o, rest: o.quaternion.clone(), way: n.endsWith('right') ? -1 : 1, r: o.position.y }));
  const object = new Group(); object.add(scene);
  const spin = new Quaternion(); let rolled = 0, shown = '', lastX = 0, lastZ = 0;
  return {
    object, part, pile,
    /** Its load moves with this part from now on. */
    carry(on: Object3D) { on.attach(heap); top = heap.position.y; },
    /** Stand it on the ground, turn its wheels by how far it went, and show its load, which sinks `deep` as it empties. */
    place(at: { x: number; z: number; yaw: number }, heightAt: (x: number, z: number) => number, front: number, rear: number, load: Goods, holds: number, deep: number, camera: Camera) {
      const dx = at.x - camera.position.x, dz = at.z - camera.position.z, off = Math.hypot(dx, dz);
      object.visible = off < SEEN;
      if (!object.visible) return;
      const s = Math.sin(at.yaw), c = Math.cos(at.yaw), a = heightAt(at.x + s * front, at.z + c * front), b = heightAt(at.x + s * rear, at.z + c * rear), long = front - rear;
      object.position.set(at.x, b + ((a - b) * -rear) / long, at.z); object.rotation.set(Math.atan2(b - a, long), at.yaw, 0, 'YXZ');
      const went = (at.x - lastX) * s + (at.z - lastZ) * c; lastX = at.x; lastZ = at.z;
      if (Math.abs(went) > 1e-5 && Math.abs(went) < 2) { rolled += went; for (const w of wheels) w.o.quaternion.copy(w.rest).multiply(spin.setFromAxisAngle(X, (w.way * rolled) / w.r)); }
      const n = total(load), full = Math.min(1, n / holds), most = CROP_IDS.reduce((m, id) => (load[id] > load[m] ? id : m), 'corn' as CropId);
      heap.visible = n > 0; heap.position.y = top - (1 - Math.sqrt(full)) * deep;
      if (n && shown !== most) { shown = most; pile.color.set(COLOR[most]); }
      const casts = off < SHADOW;
      if (casts !== object.userData.casts) { object.userData.casts = casts; object.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = casts; }); }
    },
  };
}

/** Your own old pickup: the hunter's shape with its front rack, in sun-faded yellow, without the hunter's cooler and box. */
export async function loadPickup(): Promise<Object3D> {
  const v = await loadVehicle(new GLTFLoader(), 'pickup', new Color(0.46, 0.27, 0.06));
  for (const n of ['cooler', 'supply_box']) v.part(n).removeFromParent();
  return v.object;
}

/** Steel bars over a dark pit, flat enough to drive over. */
function createGrate(heightAt: (x: number, z: number) => number) {
  const steel = new Color(0x6d6a64), dark = new Color(0x0d0c0b), box = (w: number, h: number, d: number, x: number, y: number, z: number, c: Color) => { const g = new BoxGeometry(w, h, d).translate(x, y, z), n = g.getAttribute('position').count; g.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3)); return g; };
  const { wide: w, deep: d } = GRATE, bars = Math.round(w / 0.14), all = [box(w, 0.02, d, 0, 0.012, 0, dark), ...[-1, 1].flatMap((s) => [box(w + 0.16, 0.05, 0.08, 0, 0.025, s * (d / 2 + 0.04), steel), box(0.08, 0.05, d, s * (w / 2 + 0.04), 0.025, 0, steel)]), box(w, 0.035, 0.05, 0, 0.022, 0, steel)];
  for (let i = 1; i < bars; i++) all.push(box(0.035, 0.03, d, -w / 2 + (i * w) / bars, 0.026, 0, steel));
  const m = new Mesh(mergeGeometries(all), new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 }));
  m.position.set(GRATE.x, heightAt(GRATE.x, GRATE.z), GRATE.z); m.receiveShadow = true;
  return m;
}

export async function createMachineView(heightAt: (x: number, z: number) => number) {
  const loader = new GLTFLoader(), [harvester, truck, trailer] = await Promise.all([loadVehicle(loader, 'harvester'), loadVehicle(loader, 'grain-truck'), loadVehicle(loader, 'grain-trailer')]);
  const object = new Group(), grate = createGrate(heightAt), stream = new Mesh(new CylinderGeometry(0.13, 0.2, 1, 8, 1, true).translate(0, -0.5, 0), harvester.pile);
  object.name = 'machines'; stream.visible = false;
  // the trailer's chute is turned to the market's side
  trailer.part('body').parent!.scale.x = -1;
  object.add(harvester.object, truck.object, trailer.object, grate, stream);
  const lift = ['header', 'header_auger', 'reel'].map((n) => { const o = harvester.part(n); return { o, y: o.position.y }; }), auger = lift[1].o, reel = lift[2].o, pipe = harvester.part('unload_pipe'), bed = truck.part('grain_bed');
  truck.carry(bed); // it tips with the bed
  let up = 1, out = 0, tip = 0;
  const from = new Vector3(), toward = (now: number, to: number, step: number) => now + Math.max(-step, Math.min(step, to - now));
  return {
    object,
    update(dt: number, hand: Farmhand, garden: Garden, camera: Camera) {
      const { grain } = garden.hand, { flow } = hand;
      harvester.place(hand.harvester, heightAt, 0.95, -2.35, grain.tank, HOLDS.truck, 0.9, camera);
      truck.place(hand.truck, heightAt, 2.62, -1.95, grain.truck, HOLDS.truck, 1, camera);
      trailer.place(hand.trailer, heightAt, 1.35, -1.35, grain.trailer, HOLDS.trailer, 0.5, camera);
      up = toward(up, Number(!hand.harvester.cutting), dt); out = toward(out, Number(flow?.how === 'pipe'), dt / 1.8); tip = toward(tip, Number(flow?.how === 'tip'), dt / 1.9);
      const ease = (k: number) => k * k * (3 - 2 * k);
      for (const l of lift) l.o.position.y = l.y + ease(up) * 0.4;
      if (hand.harvester.speed > 0.1 && up < 1) { reel.rotation.x += dt * 3.4; auger.rotation.x += dt * 9; }
      pipe.rotation.y = (ease(out) * Math.PI) / 2; bed.rotation.x = -ease(tip) * 0.72;
      stream.visible = !!flow?.on;
      if (!flow?.on) return;
      const m = flow.how === 'pipe' ? harvester : flow.how === 'tip' ? truck : trailer, off = (t: { x: number; z: number }) => Math.hypot(t.x - hand.harvester.x, t.z - hand.harvester.z), near = off(hand.truck) < off(hand.trailer) ? hand.truck : hand.trailer;
      m.object.updateMatrixWorld(true);
      if (flow.how === 'pipe') pipe.localToWorld(from.set(0, 0, -PIPE.long)); else if (flow.how === 'tip') bed.localToWorld(from.set(0, 0.3, -0.12)); else trailer.part('body').localToWorld(from.set(1.24, 0.62, 0));
      const ground = heightAt(near.x, near.z), floor = flow.how === 'pipe' ? ground + 1.7 : heightAt(from.x, from.z) + 0.03;
      stream.material = m.pile; stream.position.copy(from); stream.scale.y = Math.max(0.05, from.y - floor);
    },
    ready(on: boolean) {
      object.traverse((o) => { if ((o as Mesh).isMesh) { o.frustumCulled = !on; if (on && o !== grate && o !== stream) o.castShadow = true; } });
      for (const o of [harvester.object, truck.object, trailer.object, ...[harvester, truck, trailer].map((v) => v.part('load_grain')), stream]) { o.visible = on; o.userData.casts = undefined; }
    },
  };
}
