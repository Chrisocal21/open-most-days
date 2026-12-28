/** The chicken coop by hand: corn in the feeder, eggs out of the nests, and which hen is which. */
import { Vector3, type Camera, type Object3D } from 'three/webgpu';
import { COOP, FEEDER, NESTS, WATERER, has } from './base';
import { EGG_BASKET, FEEDER_HOLDS, HENS, NESTS_HOLD, feed, feedLeft, feederRoom, gather } from './coop';
import { createCoopView } from './coopView';
import type { Gardening, Special } from './gardening';
import { FOOD } from './kitchen';
import { boxAhead } from './reach';

const REACH = 3.2, eggs = (n: number) => `${n} ${n === 1 ? 'egg' : 'eggs'}`;
export type Henkeeping = { object: Object3D; special(eye: Vector3, ahead: Vector3): Special | null; update(dt: number, camera: Camera, hour: number): void; ready(on: boolean): void };

export function createHenkeeping({ garden, sounds, changed }: Pick<Gardening, 'garden' | 'sounds' | 'changed'>, heightAt: (x: number, z: number) => number): Henkeeping {
  const view = createCoopView(heightAt), up = new Vector3(0, 1, 0), local = new Vector3(), look = new Vector3(), y0 = heightAt(COOP.x, COOP.z), c = garden.coop;
  const does = (act: () => number, pitch: number) => () => { if (act()) { sounds.play('pick', 0.9, pitch); changed(); } };
  const feeder = (): Special => {
    const left = feedLeft(c), mine = garden.basket.corn, put = Math.min(mine, feederRoom(c)), inside = left ? `${left} of ${FEEDER_HOLDS} corn in it` : 'It is empty';
    if (put > 0) return { hint: `Click to pour in ${put} corn. ${inside}`, ok: true, act: does(() => feed(garden), 0.7) };
    return { hint: mine ? 'The feeder is full' : `The hens' feeder. ${inside}. Bring corn in your basket to fill it`, ok: false };
  };
  const nests = (): Special => {
    const take = Math.min(c.nests, EGG_BASKET - c.bag);
    if (take) return { hint: `Click to gather ${eggs(take)}. They sell for $${FOOD.egg.price} each at the market`, ok: true, act: does(() => gather(garden), 1.2) };
    if (c.nests) return { hint: `${eggs(EGG_BASKET)} is all you can carry. Take them to the market`, ok: false };
    return { hint: `No eggs yet. ${c.meals ? `The hens lay one every so often, and the nests hold ${NESTS_HOLD}` : 'The hens need corn in their feeder to lay'}${c.bag ? `. You are carrying ${eggs(c.bag)}` : ''}`, ok: false };
  };
  return {
    object: view.object,
    special(eye, ahead) {
      if (!has(garden, 'coop') || Math.abs(eye.x - COOP.x) > 13 || Math.abs(eye.z - COOP.z) > 13) return null;
      local.set(eye.x - COOP.x, eye.y - y0, eye.z - COOP.z).applyAxisAngle(up, -COOP.yaw); look.copy(ahead).applyAxisAngle(up, -COOP.yaw);
      const hits = (x: number, y: number, z: number, wide: number, tall: number, deep: number, reach = REACH) => boxAhead(local, look, reach, x, y, z, wide, tall, deep);
      const spots: [number | null, () => Special][] = [[hits(FEEDER.x, 0.45, FEEDER.z, 0.62, 0.9, 0.62), feeder], [hits(NESTS.x, NESTS.tall / 2, NESTS.out, NESTS.wide, NESTS.tall + 0.1, NESTS.deep), nests], [hits(WATERER.x, 0.35, WATERER.z, 0.56, 0.7, 0.56), () => ({ hint: 'The water fills by itself from the well', ok: false })],
        ...view.hens.map((h, i): [number | null, () => Special] => [h.inside ? null : hits(h.x, h.y + 0.2, h.z, 0.34, 0.44, 0.34, 4), () => ({ hint: `${HENS[i]}${h.doing === 'peck' ? '. She is busy' : ''}`, ok: false })])];
      return spots.filter((s) => s[0] !== null).sort((a, b) => a[0]! - b[0]!)[0]?.[1]() ?? null;
    },
    update(dt, camera, hour) { view.update(dt, garden, camera, hour); },
    ready(on) { view.ready(on); },
  };
}
