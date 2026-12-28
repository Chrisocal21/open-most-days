import { describe, expect, it } from 'vitest';
import { CLERK_NAME, POST, ROUND, carrying, handOver, hello, lookingAtClerk, thanks } from '../src/farm/clerk';
import { newGarden, pass } from '../src/farm/garden';
import { BIN, FRIDGE, PRODUCT_IDS, SECTIONS, inStock, onYou } from '../src/farm/market';
import { VERSION, pack, unpack, type SaveFile } from '../src/farm/save';
import { AISLE, HALF, HELP } from '../src/farm/stand';

const loaded = () => { const g = newGarden(); g.basket.corn = 12; g.basket.tomato = 3; g.kitchen.fish.pike = 2; g.hunt.cuts.roast = 5; g.stand.box = 40; g.stand.cash = 7; return g; };
describe('the store worker', () => {
  it('stands clear of the bins, the fridges, the walls and the way in', () => {
    expect(POST.z + ROUND).toBeLessThan(BIN.back); expect(POST.z - ROUND).toBeGreaterThan(FRIDGE.front + 0.8);
    expect(POST.x + ROUND).toBeLessThan(HALF); expect(POST.x - ROUND).toBeGreaterThan(AISLE + 1.02);
  });
  it('puts out all you carry and gives you all the cash, losing and making nothing', () => {
    const g = loaded(), all = PRODUCT_IDS.map((p) => inStock(g, p) + onYou(g, p));
    expect(carrying(g)).toBe(22); expect(handOver(g)).toEqual({ goods: 22, cash: 40 });
    expect(carrying(g)).toBe(0); expect(PRODUCT_IDS.map((p) => inStock(g, p))).toEqual(all);
    expect([g.stand.box, g.stand.cash]).toEqual([0, 47]); expect(handOver(g)).toEqual({ goods: 0, cash: 0 }); expect(g.stand.cash).toBe(47);
  });
  it('sells everything faster while he is there, and the market still sells without him', () => {
    const run = (works: boolean) => { const g = newGarden(); g.clerk.works = works; g.stand.shelf.corn = 500; g.kitchen.out.steak = 500; for (let i = 0; i < 400; i++) pass(g, 0.01); return [500 - g.stand.shelf.corn, 500 - g.kitchen.out.steak, g.stand.box]; };
    const [corn, steak, box] = run(false);
    expect([corn, steak]).toEqual([40, 40]); expect(run(true)).toEqual([corn * HELP, steak * HELP, box * HELP]);
  });
  it('is saved, and comes to work in a save from before him with nothing lost', () => {
    const g = loaded(); g.clerk.works = false; g.hunt.cuts.roast = 0; g.hunt.cuts.meat = 5;
    const file = JSON.parse(JSON.stringify(pack(g, new Date()))) as SaveFile, { clerk, ...before } = file;
    expect(file.version).toBe(VERSION); expect(clerk).toEqual({ works: false, cooks: true }); expect(unpack(file).clerk.works).toBe(false);
    expect(unpack({ ...file, clerk: { works: false } } as unknown as SaveFile).clerk).toEqual({ works: false, cooks: true }); expect(unpack({ ...file, clerk: { works: true, cooks: false } }).clerk.cooks).toBe(false); // saves from before he cooked
    const old = unpack({ ...before, version: 9, hunt: { ...before.hunt, cuts: undefined, meat: 5 } } as unknown as SaveFile); // all meat was one kind then
    expect(old.clerk.works).toBe(true); expect({ ...old, clerk: g.clerk }).toEqual(g);
  });
  it('is clicked by looking at him, and does not cover the food in front of him', () => {
    const eye = { x: POST.x, y: 1.7, z: 1.6 }, to = (x: number, y: number, z: number) => { const d = [x - eye.x, y - eye.y, z - eye.z], l = Math.hypot(...d); return { x: d[0] / l, y: d[1] / l, z: d[2] / l }; };
    expect(lookingAtClerk(eye, to(POST.x, 1.5, POST.z))).toBe(true); expect(lookingAtClerk(eye, to(POST.x, 0.95, 0.3))).toBe(false);
    expect(lookingAtClerk(eye, to(POST.x - 1.2, 1.5, POST.z))).toBe(false); expect(lookingAtClerk(eye, { x: 0, y: 0, z: 1 })).toBe(false); expect(lookingAtClerk({ ...eye, z: 8 }, { x: 0, y: 0, z: -1 })).toBe(false);
  });
  it('talks about what is really there', () => {
    const g = newGarden();
    expect(hello(g, 12, 0)).toContain('empty'); g.stand.shelf.corn = 5; expect(hello(g, 12, 1)).toMatch(/out of (fruit|meat|fish|hot food)/);
    g.basket.corn = 1; expect(hello(g, 12, 0)).toContain('Hand it here'); g.basket.corn = 0;
    for (const s of SECTIONS) for (const h of [3, 8, 14, 21]) for (let n = 0; n < 30; n++) expect(hello(g, h, n).length, s.id).toBeGreaterThan(5);
    for (let n = 0; n < 30; n++) expect(hello(g, 14, n)).not.toMatch(/^Morning/);
    expect(thanks({ goods: 3, cash: 1200 })).toContain('$1,200'); expect(thanks({ goods: 0, cash: 0 })).toContain('Nothing'); expect(CLERK_NAME.length).toBeGreaterThan(0);
  });
});
