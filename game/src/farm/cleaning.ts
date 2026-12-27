/** The fishing shed by hand: cleaning fish at the table, and the ice chest. */
import { Vector3, type Camera, type Object3D } from 'three/webgpu';
import { CLEAN, FISH_SHED, ICE, RODS, has } from './base';
import { ICE_HOLDS, TRAYS, bagged, clean, layOnIce, nextFish, onIce, roomOnIce, takeFish, takeTrays, trays } from './fishShed';
import { createFishShedView } from './fishShedView';
import { pace } from './garage';
import type { Gardening, Special } from './gardening';
import { FILLETS, FOOD, STRINGER, carriedFish } from './kitchen';
import type { Foods3D } from './kitchenView';
import type { Meats } from './meatView';
import { boxAhead } from './reach';

const REACH = 3.4, some = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`, fish = (n: number) => some(n, 'fish', 'fish'), full = (n: number) => some(n, 'tray', 'trays');
export type Cleaning = { object: Object3D; special(eye: Vector3, ahead: Vector3, dt: number): Special | null; update(dt: number, camera: Camera): void; ready(on: boolean): void };

export function createCleaning({ garden, sounds, changed }: Pick<Gardening, 'garden' | 'sounds' | 'changed'>, heightAt: (x: number, z: number) => number, food: Foods3D, meats: Meats): Cleaning {
  const view = createFishShedView(heightAt, food, meats), s = garden.fishShed, up = new Vector3(0, 1, 0), local = new Vector3(), look = new Vector3(), floor = heightAt(FISH_SHED.x, FISH_SHED.z) + FISH_SHED.floor;
  let knock = 0;
  const does = (act: () => number, pitch: number) => () => { if (act()) { sounds.play('pick', 0.9, pitch); changed(); } };

  const table = (dt: number): Special => {
    const f = nextFish(garden);
    if (!f) return { hint: carriedFish(garden.kitchen) ? 'The ice chest is full. Take some trays to the market first' : 'Nothing to clean. Catch some fish, then clean them here', ok: false };
    return { hint: s.on ? `Cleaning a ${FOOD[f].name[0]}, ${Math.round(s.part * 100)}%` : `Hold to clean a ${FOOD[f].name[0]}. Its fillets sell for $${FOOD[FILLETS[f]].price}, whole it is $${FOOD[f].price}`, ok: true, hold: true, act: () => {
      if ((knock -= dt) <= 0) { knock = 0.32; view.chop(); sounds.play('hoe', 0.7, 2.2); }
      if (clean(garden, dt * pace(garden, 'knife'))) { sounds.play('plant', 0.8, 1.4); changed(); }
    } };
  };
  const chest = (): Special => {
    const mine = carriedFish(garden.kitchen), ready = trays(s), room = TRAYS - bagged(s), whole = onIce(s), inside = `${onIce(s) + trays(s)} of ${ICE_HOLDS}`;
    if (mine && roomOnIce(s)) return { hint: `Click to put ${fish(Math.min(mine, roomOnIce(s)))} on ice. It holds ${inside}`, ok: true, act: does(() => layOnIce(garden), 0.8) };
    if (ready && room > 0) return { hint: `Click to take ${full(Math.min(ready, room))} of fillets. Sell them at the market`, ok: true, act: does(() => takeTrays(s), 1) };
    if (ready) return { hint: `${full(TRAYS)} is all you can carry. Take them to the market`, ok: false };
    if (whole && mine < STRINGER) return { hint: `${fish(whole)} on ice. Clean them at the table, or click to take ${fish(Math.min(whole, STRINGER - mine))}`, ok: true, act: does(() => takeFish(garden), 1.1) };
    return { hint: whole ? `The ice chest is full: ${inside}` : `The ice chest is empty. It keeps ${ICE_HOLDS} fish as long as you like`, ok: false };
  };

  return {
    object: view.object,
    special(eye, ahead, dt) {
      if (!has(garden, 'fishing') || Math.abs(eye.x - FISH_SHED.x) > 8 || Math.abs(eye.z - FISH_SHED.z) > 7) return null;
      local.set(eye.x - FISH_SHED.x, eye.y - floor, eye.z - FISH_SHED.z).applyAxisAngle(up, -FISH_SHED.yaw); look.copy(ahead).applyAxisAngle(up, -FISH_SHED.yaw);
      const hits = (b: { x: number; z: number; wide: number; deep: number }, tall: number) => boxAhead(local, look, REACH, b.x, tall / 2, b.z, b.wide, tall, b.deep);
      const spots: [number | null, () => Special][] = [[hits(CLEAN, CLEAN.tall + 0.15), () => table(dt)], [hits(ICE, ICE.tall + 0.1), chest], [hits(RODS, 2), () => ({ hint: 'Your spare rods. The one you use comes out by itself, close to water', ok: false })]];
      return spots.filter((q) => q[0] !== null).sort((a, b) => a[0]! - b[0]!)[0]?.[1]() ?? null;
    },
    update(dt, camera) { view.update(dt, garden, camera); },
    ready(on) { view.ready(on); },
  };
}
