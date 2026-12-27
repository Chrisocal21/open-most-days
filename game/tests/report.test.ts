import { describe, expect, it } from 'vitest';
import type { FlyWorld } from '../src/land/camera/freefly';
import { EACH, LENGTH, SHOTS, STARTS, filmAt } from '../src/report/film';
import { scrub } from '../src/report/log';
import { Recorder, summarize, type Frame } from '../src/report/recorder';
import { FULL, fileName, write, type Report } from '../src/report/report';

const frame = (t: number, more: Partial<Frame> = {}): Frame => ({ t, place: Math.min(SHOTS.length - 1, Math.floor(t / EACH)), ms: 16.7, cpu: 5, gpu: 9, scale: 1, draws: 100, triangles: 1e6, shaders: 0, pictures: 0, ...more });
const run = (ms: number, more: Partial<Frame> = {}) => Array.from({ length: Math.floor((LENGTH * 1000) / ms) }, (_, i) => frame((i * ms) / 1000, { ms, ...more }));
const sum = (f: Frame[]) => summarize(f, SHOTS.map((s) => s.name), STARTS);

describe('the film', () => {
  const hills: FlyWorld = { heightAt: (x, z) => 25 * Math.sin(x / 30) * Math.cos(z / 30), isWater: () => false, waterLevelAt: () => NaN, trunksNear: () => [], inside: () => true };
  it('is a minute long, runs from sunrise to night, and stays on the map and off the ground', () => {
    expect(LENGTH).toBe(60);
    let hour = 0;
    for (let t = 0; t <= LENGTH + 1; t += 0.1) {
      const p = filmAt(t, hills);
      expect(p.y - hills.heightAt(p.x, p.z)).toBeGreaterThanOrEqual(1.49);
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(790);
      expect(p.hour).toBeGreaterThanOrEqual(hour);
      expect(p.black).toBeGreaterThanOrEqual(0);
      hour = p.hour;
    }
    expect(filmAt(1e9, hills).shot).toBe(SHOTS.length - 1);
  });
  it('is black at every cut, and not in between', () => {
    for (const s of STARTS.slice(1)) for (const t of [s - 0.001, s]) expect(filmAt(t, hills).black).toBeGreaterThan(0.99);
    expect(filmAt(EACH / 2, hills).black).toBe(0);
    expect(filmAt(LENGTH, hills).black).toBe(0);
  });
});

describe('what the times mean', () => {
  it('gives each place its own speed', () => {
    const s = sum(run(20).map((f) => (f.place === 2 ? { ...f, ms: 40 } : f)));
    expect(s.places).toHaveLength(8);
    expect(s.places[0].fps).toBeCloseTo(50);
    expect(s.places[2].fps).toBeCloseTo(25);
    expect(s.places.map((p) => p.name)).toEqual(SHOTS.map((p) => p.name));
  });
  it('names what holds it back', () => {
    expect(sum(run(16.6)).holding).toBe('nothing');
    expect(sum(run(30, { gpu: 28 })).holding).toBe('graphics chip');
    expect(sum(run(30, { cpu: 28 })).holding).toBe('processor');
    expect(sum(run(30, { cpu: 28, gpu: 28 })).holding).toBe('both');
    expect(sum(run(33.3)).holding).toBe('a cap');
    expect(sum(run(27)).holding).toBe('something else');
  });
  it('finds a stutter, says why, and does not count the ones hidden by a cut', () => {
    const f = [...run(16.7), frame(20, { ms: 180, shaders: 2 }), frame(7.6, { ms: 300, cpu: 250 })], s = sum(f);
    expect(s.stutters.map((x) => [x.place, x.why, x.cut])).toEqual([['East Field', 'getting new graphics ready', false], ['The garden', 'the processor was busy with the game', true]]);
    expect(s.all.lowest).toBeCloseTo(1000 / 180);
    expect(s.verdict).toContain('stuttered once');
  });
  it('blames a freeze on a shader made a frame or two before it', () => {
    const f = [frame(20, { shaders: 2 }), frame(20.02), frame(20.04, { ms: 250 })];
    expect(sum([...run(16.7), ...f]).stutters[0].why).toBe('getting new graphics ready');
  });
  it('copes with a film stopped at once', () => { expect(sum([]).verdict).toBe('Not enough was measured.'); });
  it('puts a frame\'s length on the frame that took it, and works out the chip\'s share', async () => {
    let now = 0; const waiting: (() => void)[] = [], r = new Recorder(() => new Promise<void>((ok) => waiting.push(ok)), () => now);
    const work = { t: 0, place: 0, cpu: 4, scale: 1, draws: 1, triangles: 1, shaders: 5, pictures: 5 };
    r.start(0); r.end(work, 10);
    r.start(20); r.end({ ...work, t: 0.02, shaders: 7 }, 30);
    r.start(50); r.end(work, 90); r.skip(); r.start(9999);
    now = 25; waiting[0](); await Promise.resolve(); await Promise.resolve();
    now = 60; waiting[1](); await Promise.resolve(); await Promise.resolve();
    expect(r.frames.map((f) => [f.ms, f.gpu, f.shaders])).toEqual([[20, 15, 0], [50, 30, 2]]);
  });
});

describe('the report', () => {
  const none = { files: 200, megabytes: 41.2, missing: [], slowest: [] };
  const report = (more: Partial<Report> = {}): Report => ({
    made: '2026-12-26T18:30:12.000Z', version: 'abc1234', built: '2026-12-26T18:00:00.000Z', stopped: null, graphics: { quality: 'low', chosen: 'picked automatically', pick: null },
    film: { length: LENGTH, watched: LENGTH, summary: sum(run(20)), frames: run(20) }, computer: { system: 'Windows 11', 'plugged in': false, 'battery %': null }, loading: [{ what: 'Raising the barns', seconds: 1.23 }], landRemembered: true,
    files: none, errors: [{ at: 3, what: 'error: oh no', times: 4 }], events: [], farm: { note: '3 beds dug', save: { version: 1, hours: 12.5 } }, ...more,
  });
  const full = (text: string) => JSON.parse(text.split(FULL)[1]);
  it('says it in plain words on top, with everything underneath, the farm save included', () => {
    const text = write(report());
    for (const w of ['50 fps on average', 'The Crossroads', 'Windows 11', 'plugged in: no', 'the browser would not say', 'Raising the barns', '4 times: error: oh no', '3 beds dug']) expect(text).toContain(w);
    const f = full(text);
    expect(f.farm.save).toEqual({ version: 1, hours: 12.5 });
    expect(f.film.frames.rows).toHaveLength(3000);
    expect(f.film.frames.rows[0]).toHaveLength(f.film.frames.what.length);
    expect(text.length).toBeLessThan(400_000);
  });
  it('still works when the game never started, or the film was cut short', () => {
    const text = write(report({ film: null, stopped: 'This needs WebGPU', landRemembered: null }));
    expect(text).toContain('The game stopped: This needs WebGPU');
    expect(full(text).film).toBeNull();
    expect(write(report({ film: { length: 60, watched: 12, summary: sum([]), frames: [] } }))).toContain('stopped after 12 of 60 seconds');
  });
  it('leaves out names and addresses', () => {
    expect(scrub('at C:\\Users\\somebody\\game\\a.js, /home/somebody/b, /Users/somebody/c')).not.toContain('somebody');
    expect(scrub('from some.body+x@mail.example.com')).toBe('from (email)');
    expect(scrub('https://a.b/c.js?token=9:12:3')).toBe('https://a.b/c.js');
  });
  it('names the file by date', () => { expect(fileName('2026-12-26T18:30:12.000Z')).toBe('open-most-days-report-2026-12-26-1830.txt'); });
});
