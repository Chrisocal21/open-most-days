import { describe, expect, it } from 'vitest';
import { Farmhand, HOME, walkTo } from '../src/farm/farmhand';
import { CROP_IDS, dig, newGarden, none, pass, plant, total, type CropId, type Garden } from '../src/farm/garden';
import { FIELD_BEDS, HEADS, STRIPS, stripBeds, stripOf } from '../src/farm/field';
import { CLIMB, EYE, GAP, HARVESTER, HOLDS, PARK, TRAILER, TRUCK, cutLegs, deliverLegs, onTrack, settle, towLegs, truckLegs, type Leg } from '../src/farm/machines';
import { needs, report } from '../src/farm/needs';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { BACK, PRICE, STAND, HALF, STORE } from '../src/farm/stand';
import { FARMYARD, pushOutOf } from '../src/world/farmyard';
import { TREE_LINES } from '../src/world/plan';

/** A field with every strip in `zs` sown and ripe. */
const ripe = (zs: number[], crops: CropId[]) => {
  const g = newGarden();
  for (const z of zs) for (const s of stripBeds(z)) { dig(g, s.x, s.z); plant(g, s.x, s.z, crops[stripOf(s) % crops.length]); g.beds.get(`${s.x},${s.z}`)!.plant!.grown = 20; }
  return g;
};
const played = (g: Garden, h: Farmhand, minutes: number, each?: () => void) => { for (let i = 0; i < minutes * 1200; i++) { pass(g, 1 / 1200); h.update(0.05); each?.(); } };
/** Everything there is of a crop, wherever it is. */
const everywhere = (g: Garden, c: CropId) => g.stand.shelf[c] + g.stand.sold[c] + g.hand.load[c] + g.hand.grain.tank[c] + g.hand.grain.truck[c] + g.hand.grain.trailer[c];

describe('the harvester, the truck and the trailer', () => {
  it('bring in the whole field: every ear and potato reaches the market, and everything is parked again', () => {
    const g = ripe(STRIPS, ['corn', 'potato']), h = new Farmhand(g, () => {}), due = needs(g).count, seen = new Set<string>();
    expect(total(due)).toBeGreaterThan(HOLDS.truck);
    g.hand.jobs.harvest = true;
    expect(needs(g)).toMatchObject({ cut: STRIPS, standing: total(due), ripe: [] });
    played(g, h, 13, () => { if (h.flow?.on) seen.add(h.flow.how); for (const c of CROP_IDS) if (everywhere(g, c) > due[c]) throw new Error(`more ${c} than there was`); });
    for (const c of CROP_IDS) expect(everywhere(g, c)).toBe(due[c]);
    expect(total(g.stand.shelf) + total(g.stand.sold)).toBe(total(due));
    expect(g.stand.box).toBe(CROP_IDS.reduce((n, c) => n + g.stand.sold[c] * PRICE[c], 0));
    expect([...seen].sort()).toEqual(['chute', 'pipe', 'tip']);
    expect([...g.beds.values()].filter((b) => b.plant)).toEqual([]); expect(g.beds.size).toBe(FIELD_BEDS); // dug, bare and ready to seed
    expect(h.tractor).toMatchObject({ ...PARK, driving: false, hauling: false }); expect(h.harvester).toMatchObject(HARVESTER); expect(h.truck).toMatchObject(TRUCK); expect(h.trailer).toMatchObject({ ...TRAILER, hitched: false });
    expect(h.job).toBe(null);
  }, 60_000);
  it('puts the trailer back about where it was, with no jump', () => {
    const g = newGarden(), h = new Farmhand(g, () => {}); g.hand.grain.trailer.corn = 50; g.hand.jobs.harvest = true;
    let was = { ...h.trailer }, jump = 0, bend = 0;
    played(g, h, 4, () => { const t = h.trailer; jump = Math.max(jump, Math.hypot(t.x - was.x, t.z - was.z)); if (t.hitched) bend = Math.max(bend, Math.abs(Math.atan2(Math.sin(t.yaw - h.tractor.yaw), Math.cos(t.yaw - h.tractor.yaw)))); was = { ...t }; });
    expect(g.stand.shelf.corn + g.stand.sold.corn).toBe(50);
    expect(jump).toBeLessThan(0.5); expect(bend).toBeLessThan(1.4);
  });
  it('wait until the rest of the crop is ripe, leave tomatoes and unripe beds alone, and stay out of it when the job is off', () => {
    const g = ripe(STRIPS.slice(0, 3), ['corn', 'corn', 'carrot']);
    expect(needs(g).cut).toEqual(STRIPS.slice(0, 3));
    for (const s of stripBeds(STRIPS[1])) g.beds.get(`${s.x},${s.z}`)!.plant!.grown = 9;
    expect(needs(g).cut).toEqual([STRIPS[2]]);
    const h = new Farmhand(g, () => {}); g.hand.jobs.pick = true;
    for (let i = 0; i < 400; i++) h.update(0.05);
    expect(h.harvester).toMatchObject(HARVESTER); expect(total(g.hand.load)).toBeGreaterThan(0); // by hand, as before
    const q = ripe([STRIPS[0]], ['corn']), [a, b] = stripBeds(STRIPS[0]), man = new Farmhand(q, () => {});
    q.beds.get(`${a.x},${a.z}`)!.plant = null; plant(q, a.x, a.z, 'tomato'); q.beds.get(`${b.x},${b.z}`)!.plant!.grown = 12;
    q.hand.jobs.harvest = true;
    for (let i = 0; i < 6000; i++) man.update(0.05);
    expect([...q.beds.values()].filter((x) => x.plant).map((x) => x.plant!.crop).sort()).toEqual(['corn', 'tomato']);
    expect(report(q).harvest.wants).toBe(false);
  });
  it('do not run back and forth when the market is full', () => {
    const g = newGarden(), h = new Farmhand(g, () => {}); g.hand.grain.truck.corn = 100; g.stand.shelf.corn = STORE; g.hand.jobs.harvest = true;
    for (let i = 0; i < 200; i++) h.update(0.05);
    expect(h.truck).toMatchObject(TRUCK); expect(g.hand.grain.truck.corn).toBe(100);
  });
  it('lose nothing when the game is closed in the middle of any of it', () => {
    const start = ripe(STRIPS, ['corn', 'potato']), due = needs(start).count; let g = start, h = new Farmhand(g, () => {});
    g.hand.jobs.harvest = true;
    for (let i = 0; i < 40; i++) {
      for (let k = 0; k < 497; k++) h.update(0.05);
      if (i % 6 === 5) { g = unpack(JSON.parse(JSON.stringify(pack(g, new Date())))); h = new Farmhand(g, () => {}); expect(total(g.hand.grain.tank)).toBe(0); }
      let left = none(); for (const b of g.beds.values()) if (b.plant) left[b.plant.crop] += b.plant.set.length;
      for (const c of CROP_IDS) expect(everywhere(g, c) + left[c]).toBe(due[c]);
    }
  }, 60_000);
  it('hold more than the field can grow, and settle what was in the tank', () => {
    expect(HOLDS.truck + HOLDS.trailer).toBeGreaterThan(FIELD_BEDS * 10);
    const grain = { tank: { ...none(), corn: 9000, potato: 10 }, truck: none(), trailer: none() }; settle(grain);
    expect(grain).toEqual({ tank: none(), truck: { ...none(), corn: 8000 }, trailer: { ...none(), corn: 1000, potato: 10 } });
  });
  it('came to older saves switched on for whoever picks', () => {
    const { grain: _g, ...hand } = pack(newGarden(), new Date()).hand, old = (pick: boolean) => unpack({ ...pack(newGarden(), new Date()), version: 14, hand: { ...hand, jobs: { ...hand.jobs, pick } } } as unknown as SaveFile).hand;
    expect(old(true).jobs.harvest).toBe(true); expect(old(false).jobs.harvest).toBe(false); expect(total(old(true).grain.truck)).toBe(0);
  });
  it('drive clear of the buildings, the trees, the sprinklers and each other, and no planter goes in their way', () => {
    const trunks = TREE_LINES.slice(0, 2).flatMap(([x0, z0, , z1, d]) => Array.from({ length: Math.floor((z0 - z1) / d) + 1 }, (_, i) => ({ x: x0, z: z0 - i * d })));
    const OAK = { x: -291.3, z: -72.1 }; // the wild tree nearest the yard, a metre thick
    const parked = { harvester: { ...HARVESTER, solid: { box: [-2.38, -3.5, 2.38, 4.1] as [number, number, number, number] } }, truck: { ...TRUCK, solid: { box: [-1.35, -4, 1.35, 3.5] as [number, number, number, number] } }, trailer: { ...TRAILER, solid: { box: [-1.24, -1.9, 1.24, EYE] as [number, number, number, number] } }, tractor: { ...PARK, solid: { box: [-1, -4.6, 1, 2.3] as [number, number, number, number] } } };
    const check = (name: string, legs: Leg[], half: number, others: (keyof typeof parked)[]) => {
      let end: { x: number; z: number } | null = null;
      for (const { path } of legs) {
        if (end) expect(Math.hypot(path[0].x - end.x, path[0].z - end.z)).toBeLessThan(0.01);
        end = path[path.length - 1];
        for (const [i, p] of path.entries()) {
          if (i) expect(Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z)).toBeLessThan(0.6);
          for (const b of FARMYARD) expect(pushOutOf(b, p.x, p.z, half)).toBeNull();
          for (const o of others) expect(pushOutOf(parked[o], p.x, p.z, half) && `${name} hits the ${o} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeNull();
          for (const t of trunks) expect(Math.hypot(t.x - p.x, t.z - p.z)).toBeGreaterThan(half + 0.5);
          expect(Math.hypot(OAK.x - p.x, OAK.z - p.z)).toBeGreaterThan(half + 1.7);
          if (p.z > -30) expect(pushOutOf({ ...STAND, solid: { box: [-HALF, BACK - 1, HALF + 5, 0.6] } }, p.x, p.z, half + 0.6)).toBeNull(); // the market
          expect(p.x).toBeGreaterThan(-291); expect(onTrack(Math.floor(p.x), Math.floor(p.z))).toBe(true);
        }
      }
    };
    for (const strips of [STRIPS, [STRIPS[0]], [STRIPS[1], STRIPS[2]], [STRIPS[3]], [STRIPS[5], STRIPS[6]]]) {
      check('harvester', cutLegs(strips), 1.8, ['truck', 'trailer', 'tractor']);
      for (const p of cutLegs(strips)[0].path) for (const d of HEADS) expect(Math.hypot(p.x - d.x, p.z - d.z)).toBeGreaterThan(2.4);
    }
    check('truck', truckLegs(), 1.35, ['harvester', 'trailer', 'tractor']);
    check('delivery', deliverLegs(), 1.35, ['harvester', 'trailer', 'tractor']);
    check('tractor', towLegs().slice(0, 1), 1, ['harvester', 'trailer', 'truck']); check('trailer', towLegs().slice(2, 4), 1.24, ['harvester', 'truck']);
  });
  it('are reached on foot by the gap between them', () => {
    for (const to of [CLIMB.truck, CLIMB.harvester]) { expect(walkTo(HOME, to)).toEqual([GAP, to]); expect(walkTo(to, HOME)).toEqual([GAP, HOME]); }
  });
});
