/** Draws what is in the fishing shed: the fish on the table and the knife, and the ice chest with whole fish on one side and trays of fillets on the other. No rules in here. The shed itself is drawn in baseView.ts. */
import { BoxGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Quaternion, Vector3, type BufferGeometry, type Camera, type Material } from 'three/webgpu';
import { CLEAN, FISH_SHED, ICE, has } from './base';
import { poseOf } from './blueprint';
import type { Garden } from './garden';
import { FILLETS, FISH, type FishId } from './kitchen';
import type { Foods3D } from './kitchenView';
import type { Meats } from './meatView';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z), SEEN = 70;
/** How long each fish is (m), and how many of it show on the ice; how many trays show; and the lumps of ice. */
const LONG: Record<FishId, number> = { bluegill: 0.26, pike: 0.62 }, SHOW: Record<FishId, number> = { bluegill: 14, pike: 7 }, TRAYS = 18, LUMPS = 150;
/** Once it is this far along there are fillets on the board instead of a fish. */
const APART = 0.6;
export type FishShedView = { object: Group; /** The knife comes down. */ chop(): void; update(dt: number, g: Garden, camera: Camera): void; ready(on: boolean): void };

export function createFishShedView(heightAt: (x: number, z: number) => number, { fish }: Foods3D, meats: Meats): FishShedView {
  const object = new Group(), some = (i: number) => Math.abs(Math.sin(i * 91.7 + 1.3) * 43758.5) % 1, m4 = new Matrix4(), q = new Quaternion(), up = v(0, 1, 0);
  object.name = 'fishing shed';
  const stand = (g: Garden) => { const { x, z, yaw } = poseOf(g, 'fishing'); if (object.position.x !== x || object.position.z !== z || object.rotation.y !== yaw) { object.position.set(x, heightAt(x, z) + FISH_SHED.floor, z); object.rotation.y = yaw; } };
  const mesh = (g: BufferGeometry, m: Material, x: number, y: number, z: number, into: Group = object) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; into.add(o); return o; };
  const many = (g: BufferGeometry, m: Material, n: number, at: (i: number) => [Vector3, number, number]) => { const o = new InstancedMesh(g, m, n); for (let i = 0; i < n; i++) { const [p, turn, s] = at(i); o.setMatrixAt(i, m4.compose(p, q.setFromAxisAngle(up, turn), v(s, s, s))); } o.computeBoundingSphere(); o.castShadow = o.receiveShadow = true; object.add(o); return o; };

  // the table: a fish on the board, then its fillets
  const top = CLEAN.tall + 0.035, bx = CLEAN.x - 0.3, bz = CLEAN.z + 0.1, whole = FISH.map((f) => { const o = mesh(fish[f].geometry, fish[f].material, bx, top + 0.03, bz); o.scale.setScalar(LONG[f]); return o; }), done = FISH.map((f) => mesh(meats[FILLETS[f]].geometry, meats[FILLETS[f]].material, bx, top, bz));
  const steel = new MeshStandardNodeMaterial({ color: 0x9a9c9c, roughness: 0.35, metalness: 0.5 }), black = new MeshStandardNodeMaterial({ color: 0x26221f, roughness: 0.7 }), knife = new Group();
  knife.position.set(bx + 0.42, top + 0.01, bz + 0.12); object.add(knife);
  mesh(new BoxGeometry(0.2, 0.024, 0.003), steel, -0.1, 0.012, 0, knife); mesh(new BoxGeometry(0.11, 0.024, 0.02), black, 0.055, 0.014, 0, knife);

  // the chest: ice, whole fish on the left, trays on the right
  const y = ICE.tall - 0.13, wide = ICE.wide - 0.16, deep = ICE.deep - 0.16, cold = new MeshStandardNodeMaterial({ color: 0xd3e2ea, roughness: 0.18, flatShading: true });
  many(new IcosahedronGeometry(1, 0), cold, LUMPS, (i) => [v(ICE.x + ((i % 15) / 14 - 0.5) * wide + (some(i) - 0.5) * 0.05, y - 0.03 + some(i + 200) * 0.025, ICE.z + (Math.floor(i / 15) / 9 - 0.5) * deep + (some(i + 400) - 0.5) * 0.05), some(i + 600) * 6, 0.045 + some(i + 800) * 0.025]);
  const left = ICE.x - ICE.wide * 0.25, right = ICE.x + ICE.wide * 0.24;
  const place: Record<FishId, (i: number) => [Vector3, number, number]> = {
    pike: (i) => [v(left + (some(i) - 0.5) * 0.1, y + 0.055 + Math.floor(i / 4) * 0.05, ICE.z + ((i % 4) / 3 - 0.5) * 0.26 + 0.17), (some(i + 5) - 0.5) * 0.14 + (i % 2) * Math.PI, LONG.pike],
    bluegill: (i) => [v(left + ((i % 7) - 3) * 0.115, y + 0.05 + Math.floor(i / 7) * 0.035, ICE.z - 0.21 + Math.floor(i / 7) * 0.03), 1.35 + (some(i + 9) - 0.5) * 0.3, LONG.bluegill],
  };
  const iced = FISH.map((f) => many(fish[f].geometry, fish[f].material, SHOW[f], place[f]));
  const spot = (i: number) => v(right + ((i % 3) - 1) * 0.275, y + 0.035 + Math.floor(i / 9) * 0.045, ICE.z + (1 - Math.floor((i % 9) / 3)) * 0.2), trays = FISH.map((f) => many(meats[FILLETS[f]].geometry, meats[FILLETS[f]].material, TRAYS, (i) => [spot(i), 0, f === 'pike' ? 0.88 : 1]));

  let hit = 1, warm = false;
  return {
    object,
    chop() { hit = 0; },
    ready(on) { warm = on; object.traverse((o) => { if (on) o.visible = true; o.frustumCulled = !on; }); for (const o of [...iced, ...trays]) o.count = on ? 1 : 0; for (const o of trays) o.frustumCulled = false; },
    update(dt, g, camera) {
      if (warm) return;
      stand(g);
      object.visible = has(g, 'fishing') && Math.hypot(camera.position.x - object.position.x, camera.position.z - object.position.z) < SEEN;
      if (!object.visible) return;
      const s = g.fishShed;
      hit = Math.min(1, hit + dt * 5);
      knife.rotation.z = -Math.sin(hit * Math.PI) * 0.5; knife.position.y = top + 0.01 + Math.sin(hit * Math.PI) * 0.07; knife.position.x = bx + 0.42 - (s.on ? s.part * 0.25 : 0);
      FISH.forEach((f, i) => { whole[i].visible = s.on === f && s.part < APART; done[i].visible = s.on === f && s.part >= APART; iced[i].count = Math.min(SHOW[f], s.ice[f]); iced[i].visible = iced[i].count > 0; });
      // pike trays first, and the bluegill ones after them in the next places
      let from = 0;
      for (const f of ['pike', 'bluegill'] as const) {
        const o = trays[FISH.indexOf(f)], n = Math.min(TRAYS - from, s.out[FILLETS[f]]);
        if (o.count !== n || o.userData.from !== from) { for (let i = 0; i < n; i++) { const k = f === 'pike' ? 0.88 : 1; o.setMatrixAt(i, m4.compose(spot(from + i), q.identity(), v(k, k, k))); } o.instanceMatrix.needsUpdate = true; o.count = n; o.userData.from = from; }
        o.visible = n > 0; from += n;
      }
    },
  };
}
