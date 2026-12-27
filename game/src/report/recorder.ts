/** Times every frame of the film and works out what it means: how smooth, where it was slow, and what held it back. No drawing in here. */
export type Frame = {
  /** Seconds into the film, and which place. */
  t: number; place: number;
  /** How long the frame was on screen, the processor's share of it, and the graphics chip's (ms). The chip's is NaN until known. */
  ms: number; cpu: number; gpu: number;
  scale: number; draws: number; triangles: number;
  /** Shaders and pictures made during the frame. */
  shaders: number; pictures: number;
};
export type Totals = { fps: number; low1: number; lowest: number; cpu: number; gpu: number; scale: number; frames: number; seconds: number; draws: number; triangles: number };
export type Stutter = { t: number; place: string; ms: number; why: string; cut: boolean };
export type Summary = { all: Totals; places: (Totals & { name: string })[]; stutters: Stutter[]; perSecond: number[]; screen: number; holding: Holding; verdict: string };
export type Holding = 'nothing' | 'processor' | 'graphics chip' | 'both' | 'a cap' | 'something else';

/** Frames this soon after a jump to a new place are left out of the speeds (s): the screen is black and the place is still arriving. */
export const CUT = 0.6;
const STUTTER = 50;
const median = (a: number[]) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

export function totals(f: Frame[]): Totals {
  if (!f.length) return { fps: 0, low1: 0, lowest: 0, cpu: NaN, gpu: NaN, scale: 1, frames: 0, seconds: 0, draws: 0, triangles: 0 };
  const slow = f.map((x) => x.ms).sort((a, b) => b - a), time = slow.reduce((a, b) => a + b, 0), worst = slow.slice(0, Math.max(1, Math.ceil(slow.length / 100)));
  return {
    fps: (1000 * f.length) / time, low1: 1000 / mean(worst), lowest: 1000 / slow[0], cpu: median(f.map((x) => x.cpu)), gpu: median(f.map((x) => x.gpu)),
    scale: f.reduce((s, x) => s + x.scale * x.ms, 0) / time, frames: f.length, seconds: time / 1000,
    draws: Math.max(...f.map((x) => x.draws)), triangles: Math.max(...f.map((x) => x.triangles)),
  };
}

/** What a middling frame was waiting for. */
export function holding(t: Totals, middle: number): Holding {
  if (t.fps >= 57) return 'nothing';
  const cpu = t.cpu > middle * 0.7, gpu = t.gpu > middle * 0.7;
  if (cpu && gpu) return 'both';
  if (cpu) return 'processor';
  if (gpu) return 'graphics chip';
  return Math.abs(middle - 1000 / 30) < 1.2 || Math.abs(middle - 20) < 0.7 ? 'a cap' : 'something else';
}
const HELD: Record<Holding, string> = {
  nothing: '',
  processor: 'The processor is what holds it back.',
  'graphics chip': 'The graphics chip is what holds it back.',
  both: 'The processor and the graphics chip are both working flat out.',
  'a cap': 'The computer could go faster. Something is capping it, most likely battery saver or the browser\'s energy saver.',
  'something else': 'Neither the processor nor the graphics chip was flat out, so something outside the game may be slowing it down.',
};

/** `before`: the few frames ahead of it. The browser often stops for a new shader a frame or two after it was asked for. */
export function why(f: Frame, before: Frame[] = []): string {
  if (f.shaders > 0 || before.some((x) => x.shaders > 0 && f.t >= x.t && f.t - x.t < 0.3)) return 'getting new graphics ready';
  if (f.pictures > 0) return 'loading pictures';
  if (f.cpu > f.ms * 0.5) return 'the processor was busy with the game';
  if (f.gpu > f.ms * 0.5) return 'the graphics chip was busy';
  return 'something outside the game, or the browser';
}

export function summarize(frames: Frame[], names: readonly string[], starts: readonly number[]): Summary {
  const late = (f: Frame) => f.t - starts[f.place] >= CUT, steady = frames.filter(late), all = totals(steady), middle = median(steady.map((f) => f.ms));
  const places = names.map((name, i) => ({ name, ...totals(steady.filter((f) => f.place === i)) })).filter((p) => p.frames > 0);
  const stutters = frames.flatMap((f, i) => (f.ms > Math.max(STUTTER, middle * 2) ? [{ t: f.t, place: names[f.place], ms: f.ms, why: why(f, frames.slice(Math.max(0, i - 3), i)), cut: !late(f) }] : []));
  const perSecond: number[] = [];
  for (const f of frames) { const s = Math.floor(f.t); while (perSecond.length <= s) perSecond.push(0); perSecond[s]++; }
  const quick = steady.map((f) => f.ms).sort((a, b) => a - b), held = holding(all, middle);
  const real = stutters.filter((s) => !s.cut).length, how = !steady.length ? 'Not enough was measured.' : all.fps >= 57 ? 'Runs smoothly.' : all.fps >= 45 ? 'Runs well, a little under 60 fps.' : all.fps >= 30 ? 'Playable, but not smooth.' : 'Too slow to enjoy.';
  const verdict = [how, steady.length ? HELD[held] : '', real ? `It stuttered ${real === 1 ? 'once' : `${real} times`}.` : steady.length ? 'No stutters.' : ''].filter(Boolean).join(' ');
  return { all, places, stutters, perSecond, screen: quick.length ? 1000 / quick[Math.floor(quick.length * 0.05)] : 0, holding: held, verdict };
}

export type Work = Pick<Frame, 't' | 'place' | 'cpu' | 'scale' | 'draws' | 'triangles'> & { shaders: number; pictures: number };
/** Fed once a frame. A frame's length is only known when the next one starts, and the chip's share when it reports back. */
export class Recorder {
  readonly frames: Frame[] = [];
  private open: Frame | null = null;
  private finished = 0; // when the chip was last done (ms)
  private had = { shaders: NaN, pictures: NaN };
  constructor(private done: (() => Promise<unknown>) | null, private now = () => performance.now()) {}
  /** A new frame begins, `ms` after the last one did. */
  start(ms: number) {
    if (this.open && ms > 0) { this.open.ms = ms; this.frames.push(this.open); }
    this.open = null;
  }
  /** Drop the frame in hand: time spent on another tab is not a slow frame. */
  skip() { this.open = null; }
  /** The frame's work is handed over. `drew` is when drawing began. `shaders` and `pictures` are how many exist now. */
  end(w: Work, drew: number) {
    const more = (k: 'shaders' | 'pictures') => { const n = w[k] - this.had[k]; this.had[k] = w[k]; return n > 0 ? n : 0; };
    const f: Frame = { ...w, ms: 0, gpu: NaN, shaders: more('shaders'), pictures: more('pictures') };
    this.open = f;
    void this.done?.().then(() => { const t = this.now(); f.gpu = Math.max(0, t - Math.max(drew, this.finished)); this.finished = t; }, () => {});
  }
}
