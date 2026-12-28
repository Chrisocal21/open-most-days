import { describe, expect, it } from 'vitest';
import { BUILDS, BUILD_IDS, BUNK, CLEARED, has, raise } from '../src/farm/base';
import { BEDS, EXTRAS, MARKETS, MATES, SHOP, atMarket, freeBeds } from '../src/farm/cast';
import { WAY } from '../src/farm/farmhand';
import { newGarden } from '../src/farm/garden';
import { PEOPLE } from '../src/farm/roster';
import { pack, unpack } from '../src/farm/save';
import { pushOutOf } from '../src/world/farmyard';
import { FIELDS, HIGHWAY_Z, ROADS } from '../src/world/plan';
import { SITES } from '../src/world/sites';

/** How far a spot is from the middle of a road. */
const off = (p: { x: number; z: number }, r: (typeof ROADS)[number]) => Math.min(...r.points.slice(1).map((b, i) => { const a = r.points[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); }));
const clear = (p: { x: number; z: number }) => { for (const b of SITES) expect(pushOutOf(b, p.x, p.z, 1.5)).toBeNull(); for (const r of ROADS) expect(off(p, r)).toBeGreaterThan(r.half + 1); for (const f of FIELDS) expect(p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1).toBe(false); };
const { walls, posts, corners, sign } = BUILDS.bunkhouse;

describe('the bunkhouse', () => {
  it('is paid for once and is still there after a save', () => {
    const g = newGarden(); g.stand.cash = 1499; expect(raise(g, 'bunkhouse')).toBe(false);
    g.stand.cash = 1600; expect(raise(g, 'bunkhouse')).toBe(true); expect(g.stand.cash).toBe(100); expect(raise(g, 'bunkhouse')).toBe(false);
    expect(has(unpack(JSON.parse(JSON.stringify(pack(g, new Date())))), 'bunkhouse')).toBe(true);
  });
  it('stands clear of roads, buildings, fields and the way to the market, on ground that is kept bare', () => {
    for (const p of [...corners, sign]) { clear(p); for (const w of WAY) expect(Math.hypot(p.x - w.x, p.z - w.z)).toBeGreaterThan(6); }
    for (const id of BUILD_IDS) if (id !== 'bunkhouse') for (const p of BUILDS[id].corners) for (const w of walls!) expect(pushOutOf(w, p.x, p.z, 5)).toBeNull();
    expect(CLEARED.some((c) => corners.every((p) => p.x >= c.x0 && p.x <= c.x1 && p.z >= c.z0 && p.z <= c.z1))).toBe(true); expect(posts.length).toBe(BUNK.posts.length + 1);
  });
  it('has a bed for each person still to be hired', () => {
    expect(BEDS.length).toBe(8); const g = newGarden(); expect(freeBeds(g)).toBeGreaterThanOrEqual(EXTRAS.filter((e) => e.yours).length); g.mates.owen.hired = true; expect(freeBeds(g)).toBe(5); for (const b of BEDS) if (b) expect(PEOPLE.map((p) => p.name)).toContain(b);
  });
});

describe('the stand-ins', () => {
  it('are all different, and share no name with the crew', () => {
    const names = [...EXTRAS.filter((e) => !(e.id in MATES)), ...PEOPLE].map((p) => p.name); expect(new Set(names).size).toBe(names.length); expect(new Set(EXTRAS.map((e) => e.id)).size).toBe(EXTRAS.length);
    for (const e of EXTRAS) { expect(new Set(e.lines).size).toBeGreaterThanOrEqual(3); if (e.yours) expect(e.yours.fee).toBeGreaterThan(0); }
  });
  it('stand on clear ground, not in a wall', () => {
    for (const e of EXTRAS) { clear(e); if (e.yours) for (const w of walls!) expect(pushOutOf(w, e.x, e.z, 0.5)).toBeNull(); }
  });
  it('have two markets, off the road and facing it', () => {
    for (const m of MARKETS) { for (const x of [-SHOP.half, SHOP.half]) for (const z of [SHOP.back, SHOP.front]) clear(atMarket(m, x, z)); const road = m.id === 'town' ? 72 : HIGHWAY_Z, out = atMarket(m, 0, 5); expect(Math.abs(out.z - road)).toBeLessThan(Math.abs(m.z - road)); }
  });
});
