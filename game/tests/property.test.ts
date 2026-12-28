import { beforeAll, describe, expect, it } from 'vitest';
import { has } from '../src/farm/base';
import { passSites, putDown } from '../src/farm/blueprint';
import { Fisher, LANDING, RANGE, REST, COUNTER, gateOf, tableOf, walkable } from '../src/farm/fisher';
import { FISHES_WELL } from '../src/farm/fishers';
import { newGarden } from '../src/farm/garden';
import { blocked, lineUp } from '../src/farm/placing';
import { HOME_LINE, PLOTS, PLOT_IDS, buyLand, markers, owns, plotAt } from '../src/farm/property';
import { createRoutes } from '../src/farm/route';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { STAND } from '../src/farm/spots';
import { generateValley } from '../src/land/valley/generate';
import { sdPolygon } from '../src/land/valley/geom';
import { createValley, type Valley } from '../src/land/valley/valley';
import { landLines, landPins } from '../src/map/places';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';
import { ROADS } from '../src/world/plan';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks } from '../src/world/works';

const again = (g: ReturnType<typeof newGarden>) => JSON.parse(JSON.stringify(pack(g, new Date('2026-12-28T12:00:00Z')))) as SaveFile;
let land: Valley & { wallPush(x: number, z: number, r: number): unknown };
beforeAll(() => { const v = createValley(generateValley(SQUARE_0_0)), walls = [...SITES, ...createWorks(v).solids]; land = { ...v, wallPush(x, z, r) { for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const o = pushOutOf(b, x, z, r); if (o) return o; } return null; } }; });

describe('buying land', () => {
  it('takes the price once, and never without the money', () => {
    for (const id of PLOT_IDS) {
      const g = newGarden(), { price } = PLOTS[id]; g.stand.cash = price - 1; expect(buyLand(g, id)).toBe(false); expect([g.stand.cash, owns(g, id)]).toEqual([price - 1, false]);
      g.stand.cash = 2 * price + 5; expect(buyLand(g, id)).toBe(true); expect(buyLand(g, id)).toBe(false); expect([g.stand.cash, g.land]).toEqual([price + 5, [id]]);
    }
  });
  it('is kept in a save. An older save owns Home only, and a bad one gets nothing odd', () => {
    const g = newGarden(); g.stand.cash = 1e5; buyLand(g, 'camp'); buyLand(g, 'river'); expect([...unpack(again(g)).land].sort()).toEqual(['camp', 'river']);
    const { land: _, ...old } = again(g), was = unpack({ ...old, version: 30 } as unknown as SaveFile); expect([was.land, was.stand.cash]).toEqual([[], g.stand.cash]);
    expect(unpack({ ...again(g), land: ['moon', 'lake', 'lake'] } as unknown as SaveFile).land).toEqual(['lake']);
  });
  it('shows on the map, in the color of whoever it belongs to', () => {
    const g = newGarden(), pin = () => landPins(g).find((p) => p.name === 'River Landing')!; expect([pin().sale, pin().yours]).toEqual([2500, false]); const before = landLines(g).filter((l) => l.color === '#4fe07a').length;
    g.stand.cash = 2500; buyLand(g, 'river'); expect([pin().sale, pin().yours]).toEqual([null, true]); expect(landLines(g).filter((l) => l.color === '#4fe07a').length).toBe(before + 1);
  });
});

describe('the property lines', () => {
  it('put Home and everything on it inside its own line, and no two pieces over each other', () => {
    for (const p of [...FARMYARD, STAND]) expect(sdPolygon(p, HOME_LINE)).toBeLessThan(-5);
    for (const id of PLOT_IDS) for (const p of markers(PLOTS[id].line, 5)) { expect(sdPolygon(p, HOME_LINE)).toBeGreaterThanOrEqual(-0.01); for (const o of PLOT_IDS) if (o !== id) expect(sdPolygon(p, PLOTS[o].line)).toBeGreaterThan(0); }
    expect(plotAt({ x: -392, z: -470 })).toBe('lake'); expect(plotAt({ x: 334, z: -492 })).toBe('camp');
  });
  it('have dry corners, and a sign you can walk up to from the road', () => {
    for (const id of PLOT_IDS) {
      const { line, sign } = PLOTS[id], [pin] = landPins(newGarden()).filter((p) => p.name === PLOTS[id].name), { pos } = pin.view;
      for (const c of line) expect(land.waterDepthAt(c.x, c.z), `${id} ${c.x} ${c.z}`).toBeLessThanOrEqual(0);
      for (const p of [sign, pos]) { expect(land.trunksNear(p.x, p.z, 1).length, `${id} ${p.x} ${p.z}`).toBe(0); expect(land.wallPush(p.x, p.z, 0.4)).toBeNull(); expect(land.waterDepthAt(p.x, p.z)).toBeLessThanOrEqual(0); }
      expect(plotAt(sign)).toBe(id);
      for (const r of ROADS) for (let i = 1; i < r.points.length; i++) for (let k = 0; k <= 60; k++) { const a = r.points[i - 1], b = r.points[i]; expect(Math.hypot(a.x + ((b.x - a.x) * k) / 60 - sign.x, a.z + ((b.z - a.z) * k) / 60 - sign.z)).toBeGreaterThan(r.half); }
    }
  });
});

describe('River Landing', () => {
  const free = (g: ReturnType<typeof newGarden>) => { const out = []; for (let x = -436; x <= -346; x += 3) for (let z = -292; z <= -162; z += 3) for (const q of [0, 1, 2, 3]) { const at = lineUp(x, z, q); if (plotAt(at) === 'river' && !blocked(g, 'fishing', at, land)) out.push(at); } return out; };
  it('takes the fishing shed once it is yours, and not before', () => {
    const g = newGarden(); g.stand.cash = 5000; expect(free(g).length).toBe(0); expect(blocked(g, 'fishing', { x: -400, z: -230, yaw: 0 }, land)).toMatch(/not yours/);
    buyLand(g, 'river'); expect(free(g).length).toBeGreaterThan(15); expect(blocked(g, 'fishing', { x: 400, z: -520, yaw: 0 }, land)).toMatch(/River Landing/);
  });
  it('has places to fish from, and Earl works there, sells it all and gets home', () => {
    const g = newGarden(); g.stand.cash = 5000; buyLand(g, 'river'); const spots = free(g), w = g.fishers.earl; w.hired = true; w.jobs = { fish: true, clean: true };
    for (const at of [spots[0], spots[spots.length >> 1], spots[spots.length - 1]]) {
      putDown(g, 'fishing', at); passSites(g, 9); expect(has(g, 'fishing')).toBe(true);
      const open = walkable(land as never, g), routes = createRoutes(open, RANGE); routes.prepare(1e6);
      for (const { at: a, bob } of LANDING) { expect(open(a.x, a.z), `${a.x} ${a.z}`).toBe(true); expect(land.waterDepthAt(bob.x, bob.z), `bob ${bob.x} ${bob.z}`).toBeGreaterThan(0.4); }
      for (const a of [REST, COUNTER, ...LANDING.map((b) => b.at)]) expect(routes.route(a, gateOf(g)), `${at.x} ${at.z} from ${a.x} ${a.z}`).not.toBeNull();
      const sold = () => g.kitchen.out.bluegillfillet + g.kitchen.out.pikefillet, before = sold(); let cleaned = false, fished = false; w.jobs.fish = true;
      const man = new Fisher(g, routes, () => {}, { who: (q) => q.fishers.earl, ...FISHES_WELL.earl }, () => 0.5), t = tableOf(g);
      const go = (minutes: number) => { for (let i = 0; i < minutes * 600; i++) { man.update(0.1); cleaned ||= Math.hypot(man.x - t.x, man.z - t.z) < 0.1; fished ||= man.move === 'fish' && LANDING.some((b) => b.at.x === man.x && b.at.z === man.z); expect(land.waterDepthAt(man.x, man.z)).toBeLessThan(0.1); } };
      go(14); expect([cleaned, fished]).toEqual([true, true]); w.jobs.fish = false; go(10); expect(sold()).toBeGreaterThan(before); expect(Math.hypot(man.x - REST.x, man.z - REST.z)).toBeLessThan(0.1);
    }
  });
});
