/** Draws what stands in the beds of your El Cajon and the two pickups: baskets with what is in them, and animals in cotton bags; and the two pickups themselves. No rules in here. The pickups are ours, from vehicles/improved. */
import { Euler, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Camera, type Material, type Object3D } from 'three/webgpu';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Kind } from '../animals/kinds';
import { CAR_BED, FARM_BED, HUNT_BED, type Bed, type Stowed } from './cargo';
import type { Loose } from './cornView';
import { CROP_IDS, none, type CropId, type Garden } from './garden';
import { BERRY, CARROT, COB, HEAD, HEADED, heap, tomatoSkin } from './held';
import { loadVehicle } from './machineView';
import type { Meats } from './meatView';
import type { Road } from './trucks';

/** Where the places in a bed are (m): how far apart across and along, the first row, the floor, how big the baskets are and whether they stand lengthways. And the rack in front, if it has one. */
type Spots = { bed: Bed; across: number; along: number; first: number; floor: number; basket: number; turned: boolean; rack?: { y: number; z: number } };
const CAR: Spots = { bed: CAR_BED, across: 0.365, along: 0.62, first: -1.02, floor: 0.61, basket: 1.15, turned: true };
const FARM: Spots = { bed: FARM_BED, across: 0.57, along: 0.72, first: -1.36, floor: 0.92, basket: 1.45, turned: false };
const HUNT: Spots = { bed: HUNT_BED, across: 0.5, along: 0.46, first: -1.34, floor: 0.92, basket: 1.3, turned: false, rack: { y: 0.8, z: 2.97 } };
/** How long and how wide each lies in its bag (m, and next to the bag as it is made). */
const LONG: Record<Kind, number> = { deer: 1.32, boar: 1.1, rabbit: 0.44, bear: 1.6 }, WIDE: Record<Kind, number> = { deer: 1.05, boar: 1.05, rabbit: 0.6, bear: 2 };
/** How many are drawn of what is in one basket: the top of the heap. */
const TOP = 22, SIZE: Record<CropId, number> = { corn: COB, carrot: CARROT, potato: 0.092, onion: 0.086, tomato: 0.078, lettuce: HEAD * 0.8, strawberry: BERRY };

export type BedView = { object: Group; show(all: Stowed[]): void; ready(on: boolean): void };
export type CargoView = {
  /** What is in your car, to put on it. */ car: BedView;
  /** The two pickups. */ object: Group;
  update(dt: number, road: Road, garden: Garden, camera: Camera): void; ready(on: boolean): void;
};
type Looks = { basket: { geometry: BufferGeometry; material: Material; own: Matrix4 }; crop: Record<CropId, { geometry: BufferGeometry; material: Material }>; bag: { geometry: BufferGeometry; material: Material } };

function createBed(s: Spots, looks: Looks): BedView {
  const n = s.bed.cols * s.bed.rows, object = new Group(), many = (g: BufferGeometry, m: Material, most: number) => { const o = new InstancedMesh(g, m, most); o.count = 0; o.visible = false; o.castShadow = o.receiveShadow = true; object.add(o); return o; };
  const baskets = many(looks.basket.geometry, looks.basket.material, n), bags = many(looks.bag.geometry, looks.bag.material, n + 1), piles = Object.fromEntries(CROP_IDS.map((c) => [c, many(looks.crop[c].geometry, looks.crop[c].material, n * TOP)])) as Record<CropId, InstancedMesh>, all = [baskets, bags, ...Object.values(piles)];
  const at = new Matrix4(), one = new Matrix4(), q = new Quaternion(), p = new Vector3(), k = new Vector3(), turn = new Euler(), lies = heap();
  let shown = '';
  return {
    object,
    show(load) {
      const now = JSON.stringify(load);
      if (now === shown) return;
      shown = now;
      for (const m of all) m.count = 0;
      for (const item of load) {
        const row = item.at % s.bed.rows, col = Math.floor(item.at / s.bed.rows), x = (col - (s.bed.cols - 1) / 2) * s.across, z = s.first - row * s.along;
        if (item.basket) {
          at.compose(p.set(x, s.floor, z), q.setFromEuler(turn.set(0, s.turned ? Math.PI / 2 : 0, 0)), k.setScalar(s.basket));
          baskets.setMatrixAt(baskets.count++, one.multiplyMatrices(at, looks.basket.own));
          const list = CROP_IDS.flatMap((c) => Array.from({ length: c === 'lettuce' ? Math.ceil(item.basket[c] / HEADED) : item.basket[c] }, () => c)), first = Math.max(0, list.length - TOP);
          for (let i = first; i < list.length; i++) {
            const c = list[i], lie = lies[Math.min(i, lies.length - 1)], long = c === 'corn' || c === 'carrot', pile = piles[c];
            // what is long lies across the basket, and nothing pokes out of its sides
            one.compose(p.set(lie.x * (long ? 0.35 : 0.85), lie.y + (c === 'lettuce' ? 0.03 : 0), lie.z * 0.85), q.setFromEuler(long ? turn.set(i * 1.9, (i % 2) * Math.PI + Math.sin(i * 2.3) * 0.2, 0) : turn.set(Math.sin(i * 1.3) * 0.9, i * 2.1, Math.sin(i * 2.7) * 0.9)), k.setScalar(SIZE[c]));
            pile.setMatrixAt(pile.count++, one.premultiply(at));
          }
        } else {
          const kind = item.animal, rack = s.rack && item.at === s.bed.cols * s.bed.rows, long = LONG[kind], wide = WIDE[kind];
          if (rack) at.compose(p.set(-long / 2, s.rack!.y + 0.15 * wide, s.rack!.z), q.setFromEuler(turn.set(0, 0, Math.PI / 2)), k.set(wide, long, wide)); // across the rack
          else at.compose(p.set(kind === 'bear' ? 0 : x, s.floor + 0.155 * wide, kind === 'rabbit' ? z + long / 2 : s.first + 0.2), q.setFromEuler(turn.set(Math.PI / 2, 0, 0)), k.set(wide, long, wide));
          bags.setMatrixAt(bags.count++, at);
        }
      }
      for (const m of all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.count) m.computeBoundingSphere(); }
    },
    ready(on) { if (on) { shown = ''; for (const m of all) { m.count = Math.max(1, m.count); m.visible = true; } } else shown = ''; },
  };
}

export async function createCargoView(heightAt: (x: number, z: number) => number, fruit: BufferGeometry, loose: Loose, meats: Meats): Promise<CargoView> {
  const loader = new GLTFLoader(), [farm, hunt, file] = await Promise.all([loadVehicle(loader, 'farmhand-pickup'), loadVehicle(loader, 'hunter-pickup'), loader.loadAsync(`${import.meta.env.BASE_URL}assets/garden/basket.glb`)]);
  let found: Mesh | null = null; file.scene.updateMatrixWorld(true); file.scene.traverse((o) => { if ((o as Mesh).isMesh) found = o as Mesh; });
  if (!found) throw new Error('basket.glb has no mesh');
  const mesh = found as Mesh, looks: Looks = { basket: { geometry: mesh.geometry, material: mesh.material as Material, own: mesh.matrixWorld.clone() }, bag: meats.bag, crop: { ...loose, tomato: { geometry: fruit, material: tomatoSkin() } } };
  const object = new Group(), car = createBed(CAR, looks), empty = none();
  object.name = 'pickups';
  const trucks = [{ v: farm, bed: createBed(FARM, looks), gate: farm.part('tailgate') as Object3D, down: 0 }, { v: hunt, bed: createBed(HUNT, looks), gate: hunt.part('tailgate') as Object3D, down: 0 }];
  for (const t of trucks) { t.v.object.add(t.bed.object); object.add(t.v.object); }
  return {
    car, object,
    update(dt, road, garden, camera) {
      for (const [i, t] of trucks.entries()) {
        const at = i ? road.hunters : road.pickup;
        t.v.place(at, heightAt, 1.72, -1.5, empty, 1, 0, camera);
        if (!t.v.object.visible) continue;
        t.bed.show(i ? garden.cargo.hunters : garden.cargo.pickup);
        t.down += Math.max(-dt * 1.6, Math.min(dt * 1.6, Number(at.open) - t.down));
        t.gate.rotation.x = (-Math.PI / 2) * t.down * t.down * (3 - 2 * t.down);
      }
    },
    ready(on) { car.ready(on); for (const t of trucks) { t.bed.ready(on); t.v.object.visible = true; t.v.object.userData.casts = undefined; t.v.object.traverse((o) => { if ((o as Mesh).isMesh && !(o as InstancedMesh).isInstancedMesh) o.frustumCulled = !on; }); } },
  };
}
