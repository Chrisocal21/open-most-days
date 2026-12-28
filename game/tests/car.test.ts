import { describe, expect, it } from 'vitest';
import { BUILDS, IN_GARAGE } from '../src/farm/base';
import { Car, DRIVE_SPOT, DRIVING, FORD, SIZE, STOPPED, onCar, panelAt, pedal, stepOut, type Pedals, type Pose } from '../src/farm/car';
import { newGarden } from '../src/farm/garden';
import { onTrack } from '../src/farm/machines';
import { pack, unpack, type SaveFile } from '../src/farm/save';
import { BODY, type Ground } from '../src/player/walker';
import { FARMYARD, pushOutOf, type Building } from '../src/world/farmyard';

const flat = (o: Partial<Ground> = {}): Ground => ({ heightAt: () => 0, waterDepthAt: () => 0, trunksNear: () => [], inside: (x, z, m = 0) => Math.max(Math.abs(x), Math.abs(z)) <= 800 - m, ...o });
const go: Pedals = { go: 1, turn: 0, brake: false }, coast: Pedals = { go: 0, turn: 0, brake: false }, back: Pedals = { ...go, go: -1 };
const run = (car: Car, want: Pedals, seconds: number, fps = 60) => { for (let i = 0; i < Math.round(seconds * fps); i++) car.update(1 / fps, want); return car; };
const at = (x = 0, z = 0, yaw = 0): Pose => ({ x, z, yaw });
type Wall = Pick<Building, 'x' | 'z' | 'yaw' | 'solid'>;
const walls = (all: Wall[]) => (x: number, z: number, r: number) => { for (const w of all) { const p = pushOutOf(w, x, z, r); if (p) return p; } return null; };

describe('the pedals', () => {
  it('goes the same way at any frame rate, up to its top speed', () => {
    const far = [20, 60, 144].map((fps) => run(new Car(at(), flat()), go, 5, fps).at.z);
    for (const z of far) expect(z).toBeCloseTo(far[1], 0);
    const fast = run(new Car(at(), flat()), go, 40);
    expect(fast.speed).toBeGreaterThan(DRIVING.top * 0.85); expect(fast.speed).toBeLessThanOrEqual(DRIVING.top);
  });
  it('brakes before it backs up, and rolls to a stop when you let go', () => {
    expect(pedal(10, -1, false, 0.1)).toBeCloseTo(10 - DRIVING.brake * 0.1); expect(pedal(-3, 1, false, 0.1)).toBeCloseTo(-3 + DRIVING.brake * 0.1);
    const car = run(new Car(at(), flat()), go, 4);
    run(car, back, 1); expect(car.speed).toBeGreaterThanOrEqual(-0.1);
    run(car, back, 10); expect(car.speed).toBe(-DRIVING.reverse);
    run(car, coast, 6); expect(car.speed).toBe(0);
  });
});

describe('steering', () => {
  it('turns left to the left, backs round the other way, and stands still when stopped', () => {
    const left = run(new Car(at(), flat()), { ...go, turn: 1 }, 2);
    expect(left.at.x).toBeGreaterThan(0.5); expect(left.at.yaw).toBeGreaterThan(0); // its left is +x
    expect(run(new Car(at(), flat()), { ...back, turn: 1 }, 2).at.yaw).toBeLessThan(0);
    expect(run(new Car(at(), flat()), { ...coast, turn: 1 }, 2).at).toEqual(at());
  });
  it('never corners harder than is comfortable', () => {
    const car = new Car(at(), flat());
    for (let i = 0; i < 1200; i++) { const { yaw } = car.at; car.update(1 / 60, { ...go, turn: 1 }); expect(Math.abs((car.at.yaw - yaw) * 60 * car.speed)).toBeLessThan(DRIVING.corner * 1.05); }
  });
});

describe('what stops it', () => {
  it('a wall, straight on or at a slant, and it can always back away', () => {
    for (const yaw of [0, 0.5, -0.8]) {
      const wallPush = walls([{ x: 0, z: 14, yaw: 0, solid: { box: [-60, -0.1, 60, 0.1] } }]), car = new Car(at(0, 0, yaw), flat({ wallPush }));
      for (let i = 0; i < 600; i++) { car.update(1 / 60, go); expect(onCar(car.at, 0, SIZE.front).z).toBeLessThan(13.95); }
      if (!yaw) expect(car.speed).toBe(0);
      const z = car.at.z; run(car, back, 3); expect(car.at.z).toBeLessThan(z - 2);
    }
  });
  it('a tree trunk', () => {
    const t = { x: 0.2, z: 12, r: 0.3 }, car = new Car(at(), flat({ trunksNear: () => [t] }));
    for (let i = 0; i < 600; i++) { car.update(1 / 60, go); for (const a of [-1.8, 0, 1.8]) { const p = onCar(car.at, 0, a); expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThan(1.2); } }
  });
  it('deep water, a cliff and the edge of the map, and it can always go back', () => {
    const lake = flat({ waterDepthAt: (_x, z) => Math.max(0, (z - 10) * 0.2) }), cliff = flat({ heightAt: (_x, z) => Math.max(0, z - 10) * 3 }), drop = flat({ heightAt: (_x, z) => (z > 10 ? -4 : 0) });
    for (const g of [lake, cliff, drop]) {
      const car = run(new Car(at(), g), go, 10); expect(car.speed).toBeLessThan(0.1); expect(car.at.z).toBeLessThan(14);
      expect(g.waterDepthAt(car.at.x, onCar(car.at, 0, SIZE.front).z)).toBeLessThanOrEqual(FORD + 0.01);
      run(car, back, 4); expect(car.at.z).toBeLessThan(5);
    }
    expect(run(new Car(at(0, 760), flat()), go, 20).at.z).toBeLessThan(790);
  });
  it('drives out of something that was built round it', () => {
    const car = new Car(at(), flat({ wallPush: walls([{ x: 0, z: 0, yaw: 0, solid: { box: [-1.6, -4, 1.6, 4] } }, { x: 2, z: 0, yaw: 0, solid: { box: [-1.6, -4, 1.6, 4] } }]) }));
    expect(Math.abs(run(car, go, 8).at.z)).toBeGreaterThan(5);
  });
});

describe('getting in and out', () => {
  it('lets you out by your own door, or where there is room, or not at all', () => {
    const clear = stepOut(at(), flat())!; expect(clear.x).toBeGreaterThan(SIZE.half + BODY);
    const one = walls([{ x: 1.6, z: 0, yaw: 0, solid: { box: [-0.1, -9, 0.1, 9] } }]); expect(stepOut(at(), flat({ wallPush: one }))!.x).toBeLessThan(-SIZE.half - BODY);
    expect(stepOut(at(), flat({ waterDepthAt: () => 5 }))).toBeNull();
    expect(STOPPED).toBeLessThan(1);
  });
  it('knows which part you look at', () => {
    const look = (x: number, z: number) => panelAt({ x, y: 1.1, z }, { x: -Math.sign(x), y: 0, z: 0 }, 2.4);
    expect([look(2, 0), look(-2, 0), look(2, 1.8), look(2, -1.2), look(2, -2.5), look(5, 0)]).toEqual(['driver', 'passenger', 'hood', 'side', 'tailgate', null]);
  });
});

describe('where it stands', () => {
  const farm = [...FARMYARD, ...Object.values(BUILDS).flatMap((b) => [...(b.walls ?? []), ...(b.round ?? []).map((r) => ({ x: r.x, z: r.z, yaw: 0, solid: { round: r.r } }))])];
  it('has room at Home, clear of every building and of the farm machines', () => {
    for (const a of [-2.7, -1.4, 0, 1.4, 2.7]) { const p = onCar(DRIVE_SPOT, 0, a); expect(walls(farm)(p.x, p.z, 1.2)).toBeNull(); for (const s of [-1.1, 1.1]) { const q = onCar(DRIVE_SPOT, s, a); expect(onTrack(q.x, q.z)).toBe(false); } }
  });
  it('drives out of the garage and backs into it again', () => {
    const car = new Car({ ...IN_GARAGE }, flat({ wallPush: walls(farm) }));
    expect(stepOut(car.at, flat({ wallPush: walls(farm) }))).not.toBeNull();
    run(car, go, 2.2); expect(IN_GARAGE.x - car.at.x).toBeGreaterThan(5);
    run(car, back, 6); expect(Math.abs(car.at.x - IN_GARAGE.x)).toBeLessThan(0.7); expect(Math.abs(car.at.z - IN_GARAGE.z)).toBeLessThan(0.1);
  });
  it('is saved, and older farms get one: in the garage if they have it, else on the drive', () => {
    const g = newGarden(); g.car = { x: 12.3456, z: -40, yaw: 1 };
    const file = pack(g, new Date()); expect(unpack(file).car).toEqual({ x: 12.346, z: -40, yaw: 1 });
    const { car: _, ...rest } = file, old = (built: string[]) => unpack({ ...rest, version: 25, built } as unknown as SaveFile).car;
    expect(old([])).toEqual(DRIVE_SPOT); expect(old(['garage'])).toEqual(IN_GARAGE);
    expect(unpack({ ...file, car: { x: NaN, z: 0, yaw: 0 } }).car).toEqual(DRIVE_SPOT); expect(unpack({ ...file, car: undefined } as unknown as SaveFile).car).toEqual(DRIVE_SPOT);
  });
});
