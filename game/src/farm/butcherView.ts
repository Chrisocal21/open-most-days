/** Draws what is in the butcher shop, and in the hunting shed, which is laid out the same way: animals on the rail in cotton bags, the one being cut, parcels in the cooler, hides on the racks, bones and fat, and the butcher. No rules in here. The building is in world/works.ts. */
import { BoxGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Vector3, type BufferGeometry, type Camera, type Material, type MeshStandardMaterial } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KINDS, type Kind } from '../animals/kinds';
import { BUTCHERY, DRYING, HOOKS, cutsReady, type ButcherShop } from './butcher';
import type { Meats } from './meatView';
import { toWorld } from '../world/farmyard';
import { COOLER, RAIL, TABLE, type CutPlace } from './cutPlace';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z), SEEN = 70;
/** How long each hangs in its bag (m), and how big its hide is on the rack. */
const LONG: Record<Kind, number> = { deer: 1.35, boar: 1.1, rabbit: 0.55, bear: 1.65 }, PELT: Record<Kind, number> = { deer: 0.98, boar: 0.86, rabbit: 0.5, bear: 1.18 };
const WIDE: Record<Kind, number> = { deer: 1.1, boar: 1.1, rabbit: 0.7, bear: 1.55 };
const SHOWN = 5;
/** Where each hook is, from the middle of the shop's front: three to a rack. */
export const hook = ({ racks }: CutPlace, i: number) => { const r = racks[Math.floor(i / 3)]; return v(r.x + ((i % 3) - 1) * 0.58, 1.36, r.z); };
export type ButcherView = { object: Group; /** The knife comes down. */ chop(): void; update(dt: number, s: ButcherShop, camera: Camera): void; ready(on: boolean): void };

export async function createButcherView(heightAt: (x: number, z: number) => number, meats: Meats, place: CutPlace): Promise<ButcherView> {
  const object = new Group(), base = heightAt(place.x, place.z), steel = new MeshStandardNodeMaterial({ color: 0x9a9c9c, roughness: 0.35, metalness: 0.5 }), black = new MeshStandardNodeMaterial({ color: 0x26221f, roughness: 0.7 }), suet = new MeshStandardNodeMaterial({ color: 0xeadfc6, roughness: 0.6 });
  object.name = 'butcher shop'; object.position.set(place.x, base + place.floor, place.z); object.rotation.y = place.yaw;
  const mesh = (g: BufferGeometry, m: Material, at: Vector3, into: Group = object) => { const o = new Mesh(g, m); o.position.copy(at); o.castShadow = o.receiveShadow = true; into.add(o); return o; };
  const m4 = new Matrix4(), q = new Quaternion(), up = v(0, 1, 0), all: InstancedMesh[] = [], gone = new Matrix4().makeScale(0, 0, 0);
  const many = (g: BufferGeometry, m: Material, n: number, place: (i: number) => [Vector3, number, number]) => { const o = new InstancedMesh(g, m, n); for (let i = 0; i < n; i++) { const [p, turn, s] = place(i); o.setMatrixAt(i, m4.compose(p, q.setFromAxisAngle(up, turn), v(s, s, s))); } o.computeBoundingSphere(); o.castShadow = o.receiveShadow = true; object.add(o); all.push(o); return o; };

  // the rail: up to five bags, each as long as what is in it
  const bags = many(meats.bag.geometry, meats.bag.material, SHOWN, (i) => [v(RAIL.x + (i - 2) * 0.36, RAIL.tall - 0.1, RAIL.z), i * 1.3, 1.3]);
  // the table: a bag until the hide is off, then what is left of it
  const top = TABLE.tall + 0.01, wrapped = mesh(meats.bag.geometry, meats.bag.material, v(TABLE.x + 0.62, top + 0.17, TABLE.z)), side = mesh(meats.side.geometry, meats.side.material, v(TABLE.x + 0.05, top + 0.1, TABLE.z));
  wrapped.rotation.z = -Math.PI / 2;
  const knife = new Group(); knife.position.set(TABLE.x + 0.62, top + 0.02, TABLE.z + 0.3); object.add(knife);
  mesh(new BoxGeometry(0.2, 0.06, 0.003), steel, v(-0.1, 0.02, 0), knife); mesh(new BoxGeometry(0.12, 0.026, 0.02), black, v(0.06, 0.035, 0), knife);
  const cut = many(meats.parcel.geometry, meats.parcel.material, 24, (i) => [v(COOLER.x + ((i % 4) - 1.5) * 0.25, COOLER.tall - 0.19 + Math.floor(i / 12) * 0.08, COOLER.z + (Math.floor((i % 12) / 4) - 1) * 0.19), (i % 3) * 0.12 - 0.1, 1]);
  // bones in a crate, and fat in a tub, by the way in
  const heap = many(meats.bones.geometry, meats.bones.material, 5, (i) => [v(-2.45 + (i % 2) * 0.12, 0.36 + i * 0.045, -0.75 + (i % 3) * 0.08), i * 1.1, 1 / 1.6]);
  const fat = mesh(new CylinderGeometry(0.2, 0.17, 0.3, 18).translate(0, 0.15, 0), suet, v(-2.45, 0.06, -0.05));

  // two racks outside, a hide on each hook
  const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}assets/hunting/rack.glb`), from = scene.getObjectByProperty('isMesh', true) as Mesh, wood = new MeshStandardNodeMaterial({ map: (from.material as MeshStandardMaterial).map, roughness: 0.9 });
  scene.updateMatrixWorld(true);
  const rack = from.geometry.clone().applyMatrix4(from.matrixWorld); rack.computeBoundingBox(); rack.translate(0, -rack.boundingBox!.min.y, 0);
  for (const r of place.racks) { const p = toWorld(place, r.x, r.z); mesh(rack, wood, v(r.x, heightAt(p.x, p.z) - base - place.floor, r.z)); }
  const pelts = Object.fromEntries(KINDS.map((k) => [k, [false, true].map((dry) => many(meats.pelt, meats.fur(k, dry), HOOKS, () => [v(0, 0, 0), 0, 1]))])) as Record<Kind, InstancedMesh[]>;
  for (const k of KINDS) for (const o of pelts[k]) o.frustumCulled = false; // they are moved about, and there are few

  let hit = 1, said = '';
  return {
    object,
    chop() { hit = 0; },
    ready(on) { object.visible = on; for (const o of all) { o.visible = true; if (on) o.count = 1; } wrapped.visible = side.visible = fat.visible = true; object.traverse((o) => { if (!on || !KINDS.some((k) => pelts[k].includes(o as InstancedMesh))) o.frustumCulled = !on; }); for (const k of KINDS) for (const o of pelts[k]) { o.frustumCulled = false; o.count = on ? 1 : HOOKS; } said = ''; },
    update(dt, s, camera) {
      object.visible = Math.hypot(camera.position.x - place.x, camera.position.z - place.z) < SEEN;
      if (!object.visible) return;
      hit = Math.min(1, hit + dt * 5);
      knife.rotation.z = -Math.sin(hit * Math.PI) * 0.6; knife.position.y = top + 0.02 + Math.sin(hit * Math.PI) * 0.09;
      const now = `${KINDS.map((k) => s.in[k])}|${s.on}|${s.step}|${cutsReady(s)}|${s.out.bones}|${s.out.fat}|${s.rack.map((h) => h && `${h.kind}${h.done >= DRYING / 2}`)}`;
      if (now === said) return;
      said = now;
      const hanging = KINDS.flatMap((k) => Array.from({ length: Math.min(SHOWN, s.in[k]) }, () => k)).slice(0, SHOWN);
      bags.count = hanging.length; bags.visible = bags.count > 0;
      hanging.forEach((k, i) => bags.setMatrixAt(i, m4.compose(v(RAIL.x + (i - 2) * 0.36, RAIL.tall - 0.1, RAIL.z), q.setFromAxisAngle(up, i * 1.3), v(WIDE[k], LONG[k], WIDE[k]))));
      bags.instanceMatrix.needsUpdate = true;
      const size = s.on === 'rabbit' ? 0.42 : s.on === 'bear' ? 1.25 : 1, left = s.on ? 1 - (s.step - 1) / BUTCHERY.steps[s.on].length : 0;
      wrapped.visible = !!s.on && s.step === 0; wrapped.scale.set(size, size * 1.25, size); wrapped.position.x = TABLE.x + 0.62 * size;
      side.visible = !!s.on && s.step > 0; side.scale.set(size * (0.35 + 0.65 * left), size * (0.6 + 0.4 * left), size); side.position.y = top + 0.045 * side.scale.y;
      const ready = cutsReady(s);
      cut.count = Math.min(24, ready); cut.visible = ready > 0;
      heap.count = Math.min(5, Math.ceil(s.out.bones / 3)); heap.visible = heap.count > 0;
      fat.visible = s.out.fat > 0; fat.scale.y = 0.3 + 0.7 * Math.min(1, s.out.fat / 20);
      for (const k of KINDS) pelts[k].forEach((o, dry) => {
        let any = false;
        for (let i = 0; i < HOOKS; i++) { const h = s.rack[i], on = h?.kind === k && Number(h.done >= DRYING / 2) === dry, z = PELT[k]; any ||= on; o.setMatrixAt(i, on ? m4.compose(hook(place, i).add(v(0, -z * 0.47, 0.03)), q.setFromAxisAngle(up, (i % 2) * 0.16 - 0.08), v(z * 0.66, z, z)) : gone); }
        o.visible = any; o.instanceMatrix.needsUpdate = true;
      });
    },
  };
}
