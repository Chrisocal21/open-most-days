import { beforeAll, describe, expect, it } from 'vitest';
import { BARS, BRIDGE, begun, bridgeFloor, bridgeHours, bridgePush, mendBridge, mended, passBridge } from '../src/farm/bridge';
import { bridgePieces } from '../src/farm/bridgeView';
import { Car, SIZE, onCar } from '../src/farm/car';
import { newGarden, pass, type Garden } from '../src/farm/garden';
import { PLOTS } from '../src/farm/property';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { generateValley } from '../src/land/valley/generate';
import { createValley, type Valley } from '../src/land/valley/valley';
import { bridgePin } from '../src/map/places';
import { Walker, type Ground } from '../src/player/walker';
import { pushOutOf } from '../src/world/farmyard';
import { ROADS } from '../src/world/plan';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks, deckAt } from '../src/world/works';

const again = (g: Garden) => JSON.parse(JSON.stringify(pack(g, new Date('2026-12-28T12:00:00Z')))) as SaveFile;
const rich = () => { const g = newGarden(); g.stand.cash = BRIDGE.price + 50; return g; };
const open = () => { const g = rich(); mendBridge(g); passBridge(g, BRIDGE.hours); return g; };
let v: Valley, on: (g: Garden) => Ground;
beforeAll(() => {
  v = createValley(generateValley(SQUARE_0_0)); const works = createWorks(v), walls = [...SITES, ...works.solids];
  on = (g) => { const deck = (x: number, z: number) => Math.max(deckAt(works.decks, x, z), bridgeFloor(g, x, z)); return { ...v,
    heightAt: (x, z) => Math.max(v.heightAt(x, z), deck(x, z)), waterDepthAt: (x, z) => (deck(x, z) > v.heightAt(x, z) ? 0 : v.waterDepthAt(x, z)),
    wallPush(x, z, r) { for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const o = pushOutOf(b, x, z, r); if (o) return o; } return bridgePush(g, x, z, r); } }; };
});

describe('mending the bridge', () => {
  it('is paid for once, and never without the money', () => {
    const poor = newGarden(); poor.stand.cash = BRIDGE.price - 1; expect(mendBridge(poor)).toBe(false); expect([poor.stand.cash, begun(poor)]).toEqual([BRIDGE.price - 1, false]);
    const g = rich(); g.stand.cash += BRIDGE.price; expect(mendBridge(g)).toBe(true); expect(mendBridge(g)).toBe(false); passBridge(g, 99); expect(mendBridge(g)).toBe(false); expect(g.stand.cash).toBe(BRIDGE.price + 50);
  });
  it('goes on by itself, the same in one step as in many, and only once it is paid for', () => {
    const none = newGarden(); pass(none, 50); expect(none.bridge).toBeNull();
    const a = rich(), b = rich(); for (const g of [a, b]) mendBridge(g); passBridge(a, 3); for (let i = 0; i < 3000; i++) passBridge(b, 0.001); expect(b.bridge).toBeCloseTo(a.bridge!, 6); expect(bridgeHours(a)).toBeCloseTo(BRIDGE.hours - 3); expect(mended(a)).toBe(false);
    pass(a, BRIDGE.hours); expect([a.bridge, mended(a)]).toEqual([1, true]);
  });
  it('is kept in a save, and an older save has it still to do', () => {
    const g = rich(); mendBridge(g); passBridge(g, 2); expect(unpack(again(g)).bridge).toBeCloseTo(0.25); expect(mended(unpack(again(open())))).toBe(true); expect(unpack(again(newGarden())).bridge).toBeNull();
    const { bridge: _, ...old } = again(g), was = unpack({ ...old, version: 31 } as unknown as SaveFile); expect([was.bridge, was.stand.cash]).toEqual([null, 50]);
    for (const bad of ['x', {}, undefined]) expect(unpack({ ...again(g), bridge: bad } as unknown as SaveFile).bridge).toBeNull(); expect(unpack({ ...again(g), bridge: 7 } as unknown as SaveFile).bridge).toBe(1);
  });
  it('has a pin that puts you in front of the barricade', () => {
    const g = rich(), pin = bridgePin(g); expect([pin.sale, pin.yours]).toEqual([BRIDGE.price, false]); mendBridge(g); expect([pin.sale, pin.yours]).toEqual([null, false]); passBridge(g, 99); expect(pin.yours).toBe(true);
    const { x, z } = pin.view.pos; expect(on(newGarden()).wallPush!(x, z, 0.4)).toBeNull(); expect(v.trunksNear(x, z, 0.5)).toEqual([]); expect(Math.abs(z - BARS[0].z)).toBeLessThan(4.5);
  });
});

describe('the bridge', () => {
  it('meets both banks level, with its beams clear of the water', () => {
    for (const x of [-2, 0, 2]) for (const z of [BRIDGE.south - 0.05, BRIDGE.north + 0.05]) { const step = bridgeFloor(open(), BRIDGE.x + x, z) - v.heightAt(BRIDGE.x + x, z); expect(step, `${x} ${z}`).toBeGreaterThan(0); expect(step, `${x} ${z}`).toBeLessThan(0.2); }
    for (let z = BRIDGE.north; z <= BRIDGE.south; z += 0.5) for (const x of [-2.6, 0, 2.6]) { expect(v.heightAt(BRIDGE.x + x, z)).toBeLessThan(bridgeFloor(open(), BRIDGE.x, z + (z === BRIDGE.north ? 0.01 : 0) - (z === BRIDGE.south ? 0.01 : 0)) + 0.01); }
    const water = v.waterLevelAt(BRIDGE.x, -411), low = Math.min(...bridgePieces().filter((p) => p.size[0] > 4).map((p) => p.at[1] - p.size[1] / 2)); expect(low - water).toBeGreaterThan(0.4);
    for (const z of [-399, -404, -410, -416, -419]) for (const t of v.trunksNear(BRIDGE.x, z, 6)) expect(Math.abs(t.x - BRIDGE.x) - t.r, `trunk ${t.x} ${t.z}`).toBeGreaterThan(BRIDGE.half + 0.1);
  });
  const walk = (g: Garden, from: number, yaw: number, x = BRIDGE.x) => { const w = new Walker(on(g)); w.place(x, from, yaw); for (let i = 0; i < 60 * 20; i++) w.update(1 / 60, { forward: 1, strafe: 0, run: false, crouch: false, jump: false }); return w; };
  it('lets nobody over until it is done, then both ways, on its floor and between its rails', () => {
    const g = rich(); mendBridge(g); passBridge(g, 7.9); for (const q of [newGarden(), g]) { expect(walk(q, -380, 0).z).toBeGreaterThan(-392); expect(walk(q, -384, 0, 10).z).toBeGreaterThan(-413); }
    expect(walk(open(), -380, 0).z).toBeLessThan(-445); expect(walk(open(), -448, Math.PI).z).toBeGreaterThan(-390);
    const w = new Walker(on(open())); w.place(BRIDGE.x, -410, Math.PI / 2 - 0.4); for (let i = 0; i < 600; i++) { w.update(1 / 60, { forward: 1, strafe: 0, run: true, crouch: false, jump: i % 50 === 0 }); if (w.z < BRIDGE.south && w.z > BRIDGE.north) expect(Math.abs(w.x - BRIDGE.x)).toBeLessThan(BRIDGE.half); }
  });
  it('lets you drive from Home\'s side to Lake Cabin and to Hunting Camp, and back over', () => {
    const lake = ROADS.find((r) => r.name === 'Lake Road')!.points, mid = lake.findIndex((p) => p.x === 15), ground = on(open());
    const drive = (way: readonly { x: number; z: number }[]) => {
      const car = new Car({ ...way[0], yaw: Math.atan2(way[1].x - way[0].x, way[1].z - way[0].z) }, ground); let k = 1;
      for (let i = 0; i < 60 * 240 && k < way.length; i++) {
        const nose = onCar(car.at, 0, SIZE.rearAxle), to = way[k], a = way[k - 1], L = Math.hypot(to.x - a.x, to.z - a.z), u = ((nose.x - a.x) * (to.x - a.x) + (nose.z - a.z) * (to.z - a.z)) / L;
        if (u > L - 6) { k++; continue; }
        const q = Math.min(1, (u + 7) / L), aim = { x: a.x + (to.x - a.x) * q, z: a.z + (to.z - a.z) * q }; let off = Math.atan2(aim.x - nose.x, aim.z - nose.z) - car.at.yaw; off = Math.atan2(Math.sin(off), Math.cos(off));
        car.update(1 / 60, { go: car.speed < 6 ? 1 : 0, turn: Math.max(-1, Math.min(1, off * 3)), brake: false });
      }
      expect(k, `stuck at ${car.at.x.toFixed(1)}, ${car.at.z.toFixed(1)}`).toBe(way.length); return car.at;
    };
    const up = [{ x: 15, z: -340 }, { x: 15, z: -450 }], west = lake.slice(mid + 1), east = lake.slice(0, mid).reverse().filter((p) => p.x <= 330);
    for (const [way, id] of [[[...up, ...west], 'lake'], [[...up, ...east], 'camp']] as const) { const at = drive(way), s = PLOTS[id].sign; expect(Math.hypot(at.x - s.x, at.z - s.z), id).toBeLessThan(25); }
    expect(drive([...up].reverse()).z).toBeGreaterThan(-350);
  });
});
