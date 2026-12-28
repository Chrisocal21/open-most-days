/** Keeps those who fish for you going, and joins them to what draws them. */
import { Group, type PerspectiveCamera } from 'three/webgpu';
import { poseOf, started } from './blueprint';
import { MATES } from './cast';
import { Fisher, RANGE, walkable } from './fisher';
import { createFisherView, type FisherView } from './fisherView';
import { FISHER_IDS, FISHES_WELL, type FisherId } from './fishers';
import type { Gardening } from './gardening';
import type { Greetings } from './greet';
import type { Person } from './hunterView';
import type { Foods3D } from './kitchenView';
import type { Meats } from './meatView';
import { createRoutes } from './route';

type Ground = Parameters<typeof walkable>[0] & { heightAt(x: number, z: number): number; levelAt(x: number, z: number): number };
export type Fishery = { object: Group; all: Map<FisherId, Fisher>; /** Their day goes on, even when nobody is looking. */ work(dt: number): void; update(dt: number, camera: PerspectiveCamera, greetings: Greetings): void };

export function createFishery(gardening: Gardening, ground: Ground, another: () => Person, fish: Foods3D['fish'], meats: Meats): Fishery {
  const { garden } = gardening, object = new Group(), all = new Map<FisherId, Fisher>(), views = new Map<FisherId, FisherView>(), routes = createRoutes(walkable(ground, garden), RANGE);
  const where = () => { const p = started(garden, 'fishing') && poseOf(garden, 'fishing'); return p ? `${p.x} ${p.z} ${p.yaw}` : ''; };
  let stood = where(), lost = false;
  object.name = 'fishery';
  const arrive = () => {
    for (const id of FISHER_IDS) if (garden.fishers[id].hired && !all.has(id)) {
      all.set(id, new Fisher(garden, routes, () => gardening.changed(), { who: (g) => g.fishers[id], ...FISHES_WELL[id] }));
      void createFisherView(ground, another(), MATES[id].tint, fish, meats).then((v) => { views.set(id, v); object.add(v.object); }, (e) => console.warn(`${id} could not be drawn`, e));
    }
  };
  return {
    object, all,
    work(dt) {
      arrive();
      if (where() !== stood) { stood = where(); routes.forget(); lost = true; }
      if (dt <= 0 || !all.size || !routes.prepare(lost ? 1200 : 120)) return;
      for (const f of all.values()) { if (lost) f.moved(); f.update(dt); }
      lost = false;
    },
    update(dt, camera, greetings) { for (const [id, f] of all) views.get(id)?.update(dt, f, camera, greetings.of(id)); },
  };
}
