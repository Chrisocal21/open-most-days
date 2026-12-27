import { describe, expect, it } from 'vitest';
import { PLACES, onMap, pageTurn } from '../src/map/places';
import { pushOutOf } from '../src/world/farmyard';
import { SITES } from '../src/world/sites';
import { SQUARE_0_0 } from '../src/world/square_0_0';

describe('the M map', () => {
  it('has a pin for every place the number keys go to, each on the map and named once', () => {
    const names = PLACES.map((p) => p.name);
    for (const v of SQUARE_0_0.viewpoints) expect(names).toContain(v.name);
    expect(new Set(names).size).toBe(names.length);
    for (const p of PLACES) expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(800);
  });
  it('never puts you inside a building', () => {
    for (const p of PLACES) for (const b of SITES) expect(pushOutOf(b, p.view.pos.x, p.view.pos.z, 0.4)).toBeNull();
  });
  it('points the arrow the way you face, and keeps the camera over the land', () => {
    const here = { x: 100, y: 100 };
    expect(pageTurn(here, { x: 100, y: 50 })).toBeCloseTo(0);
    expect(pageTurn(here, { x: 150, y: 100 })).toBeCloseTo(Math.PI / 2);
    expect(pageTurn(here, { x: 50, y: 100 })).toBeCloseTo(-Math.PI / 2);
    expect(onMap(5000)).toBe(760);
    expect(onMap(-5000)).toBe(-760);
  });
});
