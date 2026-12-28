import { describe, expect, it } from 'vitest';
import { LAYERS, mixAt, type Listener } from '../../../src/land/audio/mix';
import { elevationDeg, sunDirection } from '../../../src/land/world/clock';

/** A listener in the forest at noon, standing at the ground, far from any water, in a moderate breeze. */
const base = (o: Partial<Listener> = {}): Listener => ({
  pos: { x: 0, y: 0, z: 0 }, hour: 12, sunElevation: elevationDeg(sunDirection(12)), gust: 0.3, strength: 0.5,
  heightAboveGround: 1.7, lakeDistance: 500, riverDistance: 500, riverSlope: 0.01, forestAround: 1, ...o,
});
const midnight = { hour: 0, sunElevation: elevationDeg(sunDirection(0)) };

describe('mixAt', () => {
  it('has birds at noon in the forest and none at midnight', () => {
    expect(mixAt(base()).birds).toBeGreaterThan(0.4);
    expect(mixAt(base(midnight)).birds).toBe(0);
  });

  it('has the night layer full at midnight and silent at noon', () => {
    expect(mixAt(base(midnight)).night).toBe(1);
    expect(mixAt(base()).night).toBe(0);
  });

  it('is only birds and crickets, and never both at full', () => {
    expect([...LAYERS]).toEqual(['birds', 'night']);
    for (let hour = 0; hour < 24; hour += 0.25) { const m = mixAt(base({ hour, sunElevation: elevationDeg(sunDirection(hour)) })); expect(m.birds * m.night).toBeLessThan(0.1); }
  });

  it('keeps every gain in [0, 1] over a sweep of listeners', () => {
    for (const hour of [0, 3, 5, 6, 12, 20, 21.5, 23])
      for (const h of [0, 3, 30, 300])
        for (const s of [0, 0.5, 1])
          for (const d of [0, 10, 50, 200]) {
            const m = mixAt(base({ hour, sunElevation: elevationDeg(sunDirection(hour)), heightAboveGround: h, strength: s, gust: s,
              lakeDistance: d, riverDistance: d, riverSlope: s / 5, forestAround: s }));
            for (const k of LAYERS) {
              expect(m[k], `${k} ${hour} ${h} ${s} ${d}`).toBeGreaterThanOrEqual(0);
              expect(m[k], `${k} ${hour} ${h} ${s} ${d}`).toBeLessThanOrEqual(1);
            }
          }
  });
});
