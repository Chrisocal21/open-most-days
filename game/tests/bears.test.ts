import { beforeAll, describe, expect, it } from 'vitest';
import { BEAR, angry } from '../src/animals/bears';
import { bearVoice } from '../src/animals/bearVoice';
import { HERDS, Herds, type Animal, type Place } from '../src/animals/herds';
import { NATURE } from '../src/animals/kinds';
import type { You } from '../src/animals/senses';
import { cutUp, drop } from '../src/farm/butcher';
import { newGarden } from '../src/farm/garden';
import { dropHalf, noFurs, wear } from '../src/farm/hunt';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { generateValley } from '../src/land/valley/generate';
import { createValley } from '../src/land/valley/valley';
import { Knocked } from '../src/player/knocked';
import { RUN } from '../src/player/walker';
import { pushOutOf } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';
import { createWorks } from '../src/world/works';

let place: Place;
beforeAll(() => {
  const land = createValley(generateValley(SQUARE_0_0)), walls = [...SITES, ...createWorks(land).solids];
  place = { ...land, wallPush(x, z, r) { for (const b of walls) if (Math.abs(b.x - x) < 45 && Math.abs(b.z - z) < 45) { const o = pushOutOf(b, x, z, r); if (o) return o; } return null; } };
});
const DT = 1 / 30, bearOf = (h: Herds) => h.animals.find((a) => a.kind === 'bear')!;
const you = (b: Animal, far: number, o: Partial<You> = {}): You => ({ x: b.x + Math.sin(b.yaw) * far, z: b.z + Math.cos(b.yaw) * far, crouching: false, running: false, moving: true, ...o });
/** Let it go on for `s` seconds, and list what the bears did. */
const go = (h: Herds, s: number, y: () => You | null, each?: () => void) => { const did: string[] = []; for (let t = 0; t < s; t += DT) { const u = y(); h.update(DT, 12, u ?? bearOf(h), u); did.push(...h.told.map((d) => d.what)); each?.(); } return did; };

describe('the bears', () => {
  it('live deep in the Big Woods, far from Home and the camps, and never leave them', () => {
    for (const s of HERDS.filter((q) => q.kind === 'bear')) for (const p of [s.feed, s.cover]) {
      expect(p.x).toBeGreaterThan(40); expect(p.z).toBeLessThan(-550);
      expect(Math.hypot(p.x - 0, p.z + 400)).toBeGreaterThan(200); // Home's nearest corner
      expect(Math.hypot(p.x - 330, p.z + 560)).toBeGreaterThan(200); // where the map drops you
    }
  });
  it('are heard while they go about their day, and leave you be at a distance', () => {
    const h = new Herds(place, 12, 3), b = bearOf(h), at = { x: b.x + 75, z: b.z, crouching: false, running: false, moving: false };
    const did = go(h, 40, () => at); expect(did).toContain('huff'); expect(did).not.toContain('growl');
  });
  it('stand up and growl first, and settle if you back away', () => {
    const h = new Herds(place, 12, 3), b = bearOf(h); let far = 20;
    const did = go(h, 9, () => you(b, (far = Math.min(45, far + (b.state === 'warn' ? 4.4 * DT : 0)))));
    expect(did).toContain('growl'); expect(did).not.toContain('roar'); expect(angry(b.state)).toBe(false);
  });
  it('charge just the same when they are due somewhere else, as at noon when they go to sleep', () => {
    const h = new Herds(place, 18, 3); // eating; `go` makes it noon
    for (const b of h.animals.filter((a) => a.kind === 'bear')) { const y = you(b, 16, { moving: false }); expect(go(h, 24, () => y)).toContain('hit'); expect(Math.hypot(b.x - y.x, b.z - y.z)).toBeGreaterThan(0.5); } // and stops in front of you
  });
  it('charge and knock you down if you stay', () => {
    const h = new Herds(place, 12, 3), b = bearOf(h), y = you(b, 16, { moving: false }), did = go(h, 14, () => y);
    expect(did.indexOf('growl')).toBeLessThan(did.indexOf('roar')); expect(did.filter((w) => w === 'hit')).toHaveLength(1);
    expect(did.indexOf('roar')).toBeLessThan(did.indexOf('hit')); expect(angry(b.state)).toBe(false); // and then leaves you alone
  });
  it('are only a little faster than you, so a head start gets you away', () => {
    expect(NATURE.bear.run).toBeGreaterThan(RUN); const h = new Herds(place, 12, 3), b = bearOf(h);
    h.strike(b, 1); let far = 20; expect(b.state).toBe('charge');
    const did = go(h, BEAR.gives + 2, () => { far += RUN * DT; return { ...you(b, 0), x: b.x, z: b.z + Math.max(3, far) }; });
    expect(did).not.toContain('hit');
  });
  it('wait while you look at your phone', () => {
    const h = new Herds(place, 12, 3), b = bearOf(h), y = you(b, 12); go(h, 1, () => y); expect(angry(b.state)).toBe(true);
    const at = [b.x, b.z], did = go(h, 20, () => ({ ...y, busy: true })); expect(did).not.toContain('hit'); expect([b.x, b.z]).toEqual(at);
  });
  it('let somebody in a bear suit walk right up, but not shoot them', () => {
    const h = new Herds(place, 12, 3), b = bearOf(h), did = go(h, 10, () => you(b, 5, { bear: true })); expect(did.filter((w) => w !== 'huff')).toEqual([]);
    h.strike(b, 1); expect(b.state).toBe('charge');
  });
  it('take three full draws, more if you rush them, and one hit coming at you slows it down', () => {
    const h = new Herds(place, 12, 3), b = bearOf(h);
    expect([h.strike(b, 1), h.strike(b, 1), h.strike(b, 1)]).toEqual([false, false, true]); expect(b.state).toBe('dead');
    const h2 = new Herds(place, 12, 3), c = bearOf(h2); let n = 1; while (!h2.strike(c, 0.55)) n++; expect(n).toBeGreaterThan(4);
    const deer = h.animals[0]; expect(h.strike(deer, 0.5)).toBe(true);
  });
  it('stay on ground they can walk, and near their own spot, all through a chase', () => {
    const h = new Herds(place, 12, 8), b = bearOf(h), home = { x: b.x, z: b.z }; h.strike(b, 1); let t = 0;
    go(h, 30, () => { t += DT; if (!angry(b.state) && t < 25) h.strike(b, 0.01); return { ...you(b, 0), x: home.x - t * RUN, z: home.z + t * RUN }; }, () => { if (!h.open(b.x, b.z)) throw new Error(`${b.x}, ${b.z}`); });
    expect(Math.hypot(b.x - home.x, b.z - home.z)).toBeLessThan(BEAR.leash + 70); expect(Math.hypot(b.x + 200, b.z + 200)).toBeGreaterThan(330);
  });
  it('can be hit while they stand up tall', () => {
    const h = new Herds(place, 12, 3), b = bearOf(h); expect(h.hit(b.x, b.y + 1.9, b.z)).toBeNull(); b.state = 'warn'; expect(h.hit(b.x, b.y + 1.9, b.z)).toBe(b);
  });
  it('have a voice that never clips and ends in silence', () => { for (const w of ['huff', 'growl', 'roar'] as const) { const v = bearVoice(w, 8000, () => 0.3); expect(Math.max(...v.map(Math.abs))).toBeLessThan(1); expect(Math.max(...v.map(Math.abs))).toBeGreaterThan(0.3); expect(Math.abs(v[v.length - 1])).toBeLessThan(0.01); expect(v.every(Number.isFinite)).toBe(true); } });
});

describe('what a bear takes and gives', () => {
  it('half of the animals and cuts you carry, and never money, furs or clothes', () => {
    const g = newGarden(); g.stand.cash = 90; g.hunt.furs.bear = 1; g.hunt.game = { deer: 2, rabbit: 1, boar: 0, bear: 0 }; Object.assign(g.hunt.cuts, { roast: 4, ribs: 1 });
    const before = structuredClone(g.hunt); expect(dropHalf(g.hunt)).toEqual({ animals: 1, cuts: 2 });
    expect(g.hunt.game).toEqual({ deer: 1, rabbit: 1, boar: 0, bear: 0 }); expect(g.hunt.cuts).toMatchObject({ roast: 2, ribs: 1 });
    expect({ ...g.hunt, game: 0, cuts: 0 }).toEqual({ ...before, game: 0, cuts: 0 }); expect(g.stand.cash).toBe(90);
    expect(dropHalf(newGarden().hunt)).toEqual({ animals: 0, cuts: 0 });
  });
  it('a big hide, meat and fat at the butcher shop', () => {
    const g = newGarden(); g.hunt.game.bear = 1; drop(g, g.hunt.game); cutUp(g, 100);
    expect(g.hunt.furs.bear).toBe(1); expect(g.butcher.out).toMatchObject({ roast: 6, ribs: 4, ground: 6, fat: 5, bones: 2, hide: 0 });
  });
  it('is saved, and a save from before bears loads with none and nothing lost', () => {
    const g = newGarden(); g.hunt.furs.bear = 3; g.hunt.furs.deer = 2; g.hunt.made = ['hat', 'suit']; wear(g.hunt, 'suit', true); g.kitchen.out.drybear = 1;
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile; expect(unpack(file).hunt).toEqual(g.hunt); expect(unpack(file).kitchen.out.drybear).toBe(1);
    const old = JSON.parse(JSON.stringify({ ...file, version: 13 })); for (const f of [old.hunt.game, old.hunt.furs, old.hunt.dry, old.hunt.hunter.game, old.butcher.in, old.butcher.used]) delete f.bear; delete old.kitchen.out.drybear; old.hunt.made = ['hat']; old.hunt.wear = ['hat'];
    const back = unpack(old); expect(back.hunt.furs).toEqual({ ...noFurs(), deer: 2 }); expect(back.hunt.made).toEqual(['hat']); expect(back.butcher.in.bear).toBe(0);
  });
  it('a knock is dark by the time you wake, wakes you once, and ends', () => {
    const k = new Knocked(); expect(k.on).toBe(false); k.start(); let woke = 0, dark = 0;
    for (let i = 0; i < 400 && k.on; i++) if (k.update(1 / 60)) { woke++; dark = k.dark; }
    expect(woke).toBe(1); expect(dark).toBe(1); expect(k.on).toBe(false); expect(k.dark).toBe(0);
  });
});
