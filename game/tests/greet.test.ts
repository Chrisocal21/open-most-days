import { describe, expect, it } from 'vitest';
import { AGAIN, Greetings, MEET, NONE, PART, TALK, WAVE, YOU, type Greeter } from '../src/farm/greet';

const one = (id: string, x: number, more: Partial<Greeter> = {}): Greeter => ({ id, x, z: 0, yaw: 0, idle: false, free: true, ...more });
const run = (g: Greetings, s: number, people: Greeter[], each?: () => void) => { for (let t = 0; t < s; t += 0.05) { g.step(0.05, people); each?.(); } };

describe('people greeting each other', () => {
  it('waves when two meet, one just after the other, and then stops', () => {
    const g = new Greetings(), people = [one('eli', 0), one('hal', MEET - 1)];
    g.step(0.05, people);
    expect(g.of('eli')).toMatchObject({ wave: true, at: { x: MEET - 1 } }); expect(g.of('hal').wave).toBe(false);
    run(g, 1, people); expect(g.of('hal').wave).toBe(true);
    run(g, WAVE + 1, people); expect([g.of('eli'), g.of('hal')]).toEqual([NONE, NONE]);
  });
  it('nods with full hands, and leaves people who are far apart alone', () => {
    const g = new Greetings();
    g.step(0.05, [one('eli', 0, { free: false }), one('hal', 2), one('walt', 50)]);
    expect(g.of('eli')).toMatchObject({ wave: false, nod: true }); expect(g.of('walt')).toEqual(NONE);
  });
  it('does not greet the same person again until they have parted for a while', () => {
    const g = new Greetings(), near = [one('eli', 0), one('hal', 2)], apart = [one('eli', 0), one('hal', PART + 1)];
    run(g, 5, near); run(g, 5, apart); g.step(0.05, near); expect(g.of('eli').wave).toBe(false);
    run(g, AGAIN, near); expect(g.of('eli').wave).toBe(false); // they never parted
    run(g, 1, apart); g.step(0.05, near); expect(g.of('eli').wave).toBe(true);
  });
  it('lets two with nothing to do talk, one at a time, and not somebody at work', () => {
    const g = new Greetings(), idle = [one('eli', 0, { idle: true }), one('owen', TALK - 1, { idle: true })];
    run(g, WAVE + 1, idle);
    const spoke = new Set<string>();
    run(g, 12, idle, () => { expect(Number(g.of('eli').speaks) + Number(g.of('owen').speaks)).toBe(1); spoke.add(g.of('eli').speaks ? 'eli' : 'owen'); });
    expect(spoke.size).toBe(2); expect(g.of('eli').chat).toBe(true);
    g.step(0.05, [idle[0], { ...idle[1], idle: false }]); expect(g.of('eli')).toEqual(NONE);
  });
  it('greets you, and never asks anything of you', () => {
    const g = new Greetings();
    g.step(0.05, [one('gus', 0), one(YOU, 4, { free: false })]);
    expect(g.of('gus').wave).toBe(true); expect(g.of(YOU)).toEqual(NONE);
  });
});
