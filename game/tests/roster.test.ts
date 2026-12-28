import { describe, expect, it } from 'vitest';
import { BUTCHERY } from '../src/farm/butcher';
import { newGarden } from '../src/farm/garden';
import { PEOPLE, hello, hirePerson, putToWork, roster, type PersonId } from '../src/farm/roster';
import { pack, unpack } from '../src/farm/save';
import { SMOKERY } from '../src/farm/smokehouse';

const doing = { farmhand: 'All caught up', hunter: 'Following a deer' };
const find = (g: ReturnType<typeof newGarden>, id: PersonId) => roster(g, doing).find((p) => p.id === id)!;

describe('the crew', () => {
  it('has each person once, with a name of their own', () => {
    expect(new Set(PEOPLE.map((p) => p.id)).size).toBe(PEOPLE.length); expect(new Set(PEOPLE.map((p) => p.name)).size).toBe(PEOPLE.length);
  });
  it('starts with three who came with the farm, and seven to hire', () => {
    const g = newGarden(); expect(roster(g, doing).filter((p) => !p.hired).map((p) => [p.id, p.fee])).toEqual([['owen', 300], ['tess', 400], ['reed', 450], ['mae', 500], ['earl', 350], ['butcher', BUTCHERY.fee], ['smoker', SMOKERY.fee]]);
  });
  it('takes the price once, and never twice or when you are short', () => {
    for (const [id, fee] of [['butcher', BUTCHERY.fee], ['smoker', SMOKERY.fee]] as const) {
      const g = newGarden(); g.stand.cash = fee - 1; expect(hirePerson(g, id)).toBe(false); expect(g.stand.cash).toBe(fee - 1); expect(find(g, id).hired).toBe(false);
      g.stand.cash = fee * 3; expect(hirePerson(g, id)).toBe(true); expect(g.stand.cash).toBe(fee * 2); expect(find(g, id)).toMatchObject({ hired: true, on: true });
      expect(hirePerson(g, id)).toBe(false); expect(g.stand.cash).toBe(fee * 2);
    }
  });
  it('charges nothing for those who came with the farm', () => {
    const g = newGarden(); g.stand.cash = 5000; for (const id of ['farmhand', 'hunter', 'clerk'] as const) expect(hirePerson(g, id)).toBe(false); expect(g.stand.cash).toBe(5000);
  });
  it('can rest somebody and put them back to work for free, but not before they are hired', () => {
    const g = newGarden(); expect(putToWork(g, 'butcher', true)).toBe(false); expect(g.butcher.works).toBe(false);
    g.stand.cash = BUTCHERY.fee; hirePerson(g, 'butcher'); putToWork(g, 'butcher', false); expect(find(g, 'butcher')).toMatchObject({ hired: true, on: false });
    putToWork(g, 'butcher', true); expect(find(g, 'butcher').on).toBe(true); expect(g.stand.cash).toBe(0);
    putToWork(g, 'clerk', false); expect(find(g, 'clerk').on).toBe(false); expect(unpack(JSON.parse(JSON.stringify(pack(g, new Date())))).butcher.hired).toBe(true);
  });
  it('says who has work turned off that wants doing', () => {
    const g = newGarden(); g.beds.set('1,2', { x: 1, z: 2, wet: 0, plant: { crop: 'corn', planted: 0, grown: 0.2, set: Array(15).fill(500) } });
    const before = find(g, 'farmhand').wants; expect(before).toBeGreaterThan(0); g.hand.jobs.water = true; expect(find(g, 'farmhand')).toMatchObject({ wants: before - 1, on: true, now: 'All caught up' });
    g.hunt.hunter.jobs.deer = true; expect(find(g, 'hunter')).toMatchObject({ on: true, now: 'Following a deer' }); expect(roster(g, { farmhand: '' }).find((p) => p.id === 'hunter')!.now).toBe('Not here yet');
  });
});

describe('ringing somebody', () => {
  it('everybody says something, and it fits the time of day, however long the farm has run', () => {
    for (const { id } of PEOPLE) for (let h = 0; h < 24; h++) expect(hello(id, h).length).toBeGreaterThan(3);
    expect(hello('farmhand', 8)).toMatch(/Morning/); expect(hello('farmhand', 20)).toMatch(/Evening/); expect(hello('farmhand', 2)).toMatch(/Evening/);
    expect(hello('farmhand', 24 * 9 + 14)).toBe(hello('farmhand', 14));
  });
});
