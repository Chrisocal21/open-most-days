/** The trailer's sound: a small guitar tune, the outdoors, and everything that goes wrong. All made here, but for the game's own recordings of outdoors. */
import { bearVoice } from '../src/animals/bearVoice';
import { synthStep } from '../src/player/footstepSynth';
import type { Shot, Sound } from './shots';

export const RATE = 48000;
type Wave = Float32Array<ArrayBuffer>;
let seed = 7;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const wave = (seconds: number, f: (t: number, i: number) => number): Wave => { const out = new Float32Array(Math.floor(seconds * RATE)); for (let i = 0; i < out.length; i++) out[i] = f(i / RATE, i); return out; };
const level = (w: Wave, to: number) => { let most = 0; for (const s of w) most = Math.max(most, Math.abs(s)); for (let i = 0; i < w.length; i++) w[i] *= to / (most || 1); return w; };
/** One ringing filter. */
const ring = (freq: () => number, width: number) => { let y1 = 0, y2 = 0; return (x: number) => { const f = freq(), r = Math.exp((-Math.PI * width) / RATE), y = x * (1 - r) + 2 * r * Math.cos((2 * Math.PI * f) / RATE) * y1 - r * r * y2; y2 = y1; y1 = y; return y; }; };

/** A plucked string: a burst of noise going round and round, softer each time. */
function pluck(note: number, seconds: number, bright = 0.5): Wave {
  const f = 440 * 2 ** ((note - 69) / 12), n = RATE / f, len = Math.floor(n), part = n - len, line = new Float32Array(len + 1); let soft = 0;
  for (let i = 0; i <= len; i++) { soft += ((rand() * 2 - 1) - soft) * (0.25 + bright * 0.6); line[i] = soft; }
  const mean = line.reduce((s, x) => s + x, 0) / line.length; for (let i = 0; i < line.length; i++) line[i] -= mean;
  let p = 0, last = 0; const hold = 0.9985 - Math.max(0, note - 60) * 0.00006;
  return level(wave(seconds, (t) => { const a = line[p], b = line[(p + 1) % (len + 1)], out = a + (b - a) * part; line[p] = (out * 0.5 + last * 0.5) * hold; last = out; p = (p + 1) % (len + 1); return out * Math.min(1, (seconds - t) * 12); }), 1);
}
/** A man shouting: a buzz through the shapes his mouth makes. */
function shout(long: number, pitch: (k: number) => number, mouth: (k: number) => [number, number], shake = 0.02): Wave {
  let phase = 0, k = 0, air = 0; const a = ring(() => mouth(k)[0], 110), b = ring(() => mouth(k)[1], 130), c = ring(() => 2650, 220), d = ring(() => 3500, 300);
  const w = wave(long, (t) => {
    k = t / long; const f = pitch(k) * (1 + shake * Math.sin(t * 2 * Math.PI * 6.3) + 0.008 * (rand() - 0.5)); phase = (phase + f / RATE) % 1; air += ((rand() * 2 - 1) - air) * 0.5;
    const s = (phase < 0.62 ? Math.sin((phase / 0.62) * Math.PI) ** 2 * (1 - phase) : 0) - 0.22 + air * 0.09, v = a(s) * 1 + b(s) * 0.75 + c(s) * 0.4 + d(s) * 0.2;
    return Math.tanh(v * 5) * Math.min(1, t / 0.04) * Math.min(1, (long - t) / 0.14);
  });
  return level(w, 0.9);
}
const noise = (long: number, low: number, high: number, shape: (t: number) => number): Wave => { let a = 0, b = 0; const kl = 1 - Math.exp((-2 * Math.PI * high) / RATE), kh = 1 - Math.exp((-2 * Math.PI * low) / RATE); return wave(long, (t) => { a += ((rand() * 2 - 1) - a) * kl; b += (a - b) * kh; return (a - b) * shape(t); }); };

export async function makeSound(shots: Shot[]): Promise<AudioBuffer> {
  const starts = shots.map((_, i) => shots.slice(0, i).reduce((s, x) => s + x.long, 0)), total = shots.reduce((s, x) => s + x.long, 0), at = (n: string) => starts[shots.findIndex((s) => s.name === n)];
  const audio = new OfflineAudioContext(2, Math.ceil(total * RATE), RATE), press = audio.createDynamicsCompressor(), master = audio.createGain();
  press.threshold.value = -14; press.ratio.value = 4; press.attack.value = 0.004; press.release.value = 0.2; master.gain.value = 0.95; master.connect(press).connect(audio.destination);
  const echo = audio.createConvolver(), wet = audio.createGain(), room = audio.createBuffer(2, RATE * 2.2, RATE); wet.gain.value = 0.35;
  for (const ch of [0, 1]) { const d = room.getChannelData(ch); let s = 0; for (let i = 0; i < d.length; i++) { s += ((rand() * 2 - 1) - s) * 0.45; d[i] = s * Math.exp((-i / RATE) * 3.2) * (i < 900 ? 0 : 1); } } echo.buffer = room; echo.connect(wet).connect(master);
  const buffer = (w: Wave) => { const b = audio.createBuffer(1, w.length, RATE); b.copyToChannel(w, 0); return b; };
  const play = (b: AudioBuffer, when: number, loud: number, o: { side?: number; far?: number; long?: number; rate?: number; to?: AudioNode; loop?: boolean; fade?: number } = {}) => {
    const s = audio.createBufferSource(), g = audio.createGain(), pan = audio.createStereoPanner(), low = audio.createBiquadFilter(), far = o.far ?? 0; s.buffer = b; s.loop = o.loop ?? false; s.playbackRate.value = o.rate ?? 1;
    low.type = 'lowpass'; low.frequency.value = 16000 * (1 - far) ** 1.6 + 1500; pan.pan.value = o.side ?? 0; const v = loud * (1 - far * 0.45), fade = o.fade ?? 0.02;
    g.gain.setValueAtTime(o.long ? 0 : v, when); if (o.long) { g.gain.linearRampToValueAtTime(v, when + fade); g.gain.setValueAtTime(v, Math.max(when + fade, when + o.long - fade)); g.gain.linearRampToValueAtTime(0, when + o.long); }
    s.connect(low).connect(pan).connect(g).connect(o.to ?? master); if (far) { const send = audio.createGain(); send.gain.value = far; g.connect(send).connect(echo); }
    s.start(when); if (o.long) s.stop(when + o.long + 0.05); return s;
  };

  // ---------- outdoors ----------
  const LOUD = { birds: 0.34, forest: 0.45, lake: 0.5, night: 0.45, wind: 0.5 }, air = Object.fromEntries(await Promise.all(Object.keys(LOUD).map(async (n) => [n, await audio.decodeAudioData(await (await fetch(`/assets/audio/${n}.ogg`)).arrayBuffer())] as const)));
  const owl = await audio.decodeAudioData(await (await fetch('/assets/audio/owl.ogg')).arrayBuffer());
  for (let i = 0; i < shots.length; i++) { const kind = shots[i].air; if (!kind || shots[i - 1]?.air === kind) continue; let j = i; while (shots[j + 1]?.air === kind) j++; const from = Math.max(0, starts[i] - 0.15); play(air[kind], from, LOUD[kind], { long: starts[j] + shots[j].long + 0.15 - from, fade: 0.3, loop: true }); }

  // ---------- what goes wrong ----------
  const yells = [0, 1, 2].map((n) => buffer(shout(1.15 + n * 0.15, (k) => (230 + n * 25) * (1 + 0.55 * Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.62)) * (1 - 0.25 * k), (k) => [760 - 90 * k, 1180 + 100 * k], 0.035)));
  // "heeey!": from an "ee" shape to an "eh"
  const helps = [0, 1].map((n) => buffer(shout(0.85, (k) => (190 + n * 30) * (1 + 0.5 * Math.sin(k * Math.PI * 0.8)), (k) => [560 - 190 * k, 1750 + 400 * k])));
  const yeehaw = buffer((() => { const a = shout(0.38, (k) => 290 + 190 * k, () => [330, 2250]), b = shout(0.95, (k) => 540 - 300 * k ** 1.4, (k) => [720, 1080 - 60 * k], 0.03), out = new Float32Array(a.length + b.length - 1500); out.set(a); b.forEach((x, i) => { out[a.length - 1500 + i] += x; }); return out; })());
  const roar = buffer(bearVoice('roar', RATE, rand)), growl = buffer(bearVoice('growl', RATE, rand)), hoof = [0, 1, 2].map((n) => buffer(level(noise(0.14, 50, 330 + n * 60, (t) => Math.exp(-t * 38)), 0.9))), step = [0, 1, 2].map(() => buffer(synthStep('dirt', RATE)));
  const whack = buffer(level(wave(0.35, (t) => (Math.sin(2 * Math.PI * (150 * t - 160 * t * t)) * 1.1 + (rand() * 2 - 1) * Math.exp(-t * 60) * 1.4) * Math.exp(-t * 13)), 1)), whoosh = buffer(level(noise(0.3, 300, 2600, (t) => Math.sin((t / 0.3) * Math.PI) ** 2), 0.6)), thud = buffer(level(wave(0.4, (t) => (Math.sin(2 * Math.PI * (75 * t - 50 * t * t)) + (rand() - 0.5) * 0.7 * Math.exp(-t * 25)) * Math.exp(-t * 11)), 1));
  const beep = buffer(wave(0.34, (t) => { const s = t < 0.1 ? 1318 : t > 0.14 && t < 0.3 ? 1760 : 0; return s ? Math.sin(2 * Math.PI * s * t) * 0.5 : 0; })), slosh = [0, 1, 2, 3].map(() => buffer(level(noise(0.42, 350, 3800, (t) => Math.min(1, t / 0.03) * Math.exp(-t * 9) * (0.7 + 0.3 * Math.sin(t * 90))), 0.8)));
  const motor = buffer((() => { let p = 0, low = 0; return level(wave(4, (t) => { p = (p + (31 * (1 + 0.03 * Math.sin(t * Math.PI * 1.5))) / RATE) % 1; const pop = Math.exp(-p * 9) * (rand() * 0.5 + 0.8) + 0.35 * Math.sin(2 * Math.PI * p * 3); low += (pop - low) * 0.11; return low - 0.12; }), 0.9); })());
  let shouts = 0;
  const make: Record<Sound, (when: number, c: NonNullable<Shot['cues']>[number]) => void> = {
    roar: (w, c) => play(roar, w, c.loud ?? 1, c), growl: (w, c) => play(growl, w, c.loud ?? 1, { side: c.side, far: c.far }), yell: (w, c) => play(yells[shouts++ % 3], w, (c.loud ?? 1) * 0.6, { side: c.side, far: Math.max(0.2, c.far ?? 0) }), help: (w, c) => play(helps[shouts++ % 2], w, (c.loud ?? 1) * 0.55, { side: c.side, far: Math.max(0.15, c.far ?? 0) }),
    yeehaw: (w, c) => play(yeehaw, w, (c.loud ?? 1) * 0.55, { far: 0.3 }), whack: (w, c) => { play(whoosh, w - 0.2, 0.5); play(whack, w, c.loud ?? 1, { far: 0.15 }); }, thud: (w, c) => play(thud, w, c.loud ?? 1, { far: 0.15 }), beep: (w, c) => play(beep, w, (c.loud ?? 1) * 0.5), owl: (w, c) => play(owl, w, c.loud ?? 1, { far: 0.3 }),
    motor: (w, c) => play(motor, w, (c.loud ?? 1) * 0.55, { ...c, loop: true, fade: 0.12 }),
    splash: (w, c) => { for (let t = 0; t < (c.long ?? 1) - 0.3; t += 0.21 + rand() * 0.07) play(slosh[Math.floor(rand() * 4)], w + t, (c.loud ?? 1) * (0.35 + rand() * 0.3), { rate: 0.8 + rand() * 0.5, side: rand() * 0.5 - 0.25, far: c.far }); },
    hooves: (w, c) => { for (let t = 0; t < (c.long ?? 1); t += 0.4) for (const [n, s] of [[0, 1], [0.085, 0.8], [0.17, 0.9]]) play(hoof[Math.floor(rand() * 3)], w + t + n, (c.loud ?? 1) * 0.75 * s * Math.min(1, 0.3 + t), { rate: 0.9 + rand() * 0.2 }); },
    steps: (w, c) => { for (let t = 0.1; t < (c.long ?? 1); t += 0.5) play(step[Math.floor(rand() * 3)], w + t, (c.loud ?? 1) * 0.6, { rate: 0.95 + rand() * 0.1 }); },
  };
  shots.forEach((s, i) => { for (const c of s.cues ?? []) make[c.what](starts[i] + c.at, c); });

  // ---------- the tune: G, C, D and E minor, picked with thumb and fingers. It stops dead when the bear turns up. ----------
  const CHORDS = { G: [43, 50, 59, 62, 67], C: [48, 55, 60, 64, 67], D: [50, 57, 62, 66, 69], Em: [40, 52, 59, 64, 67] }, BAR = 2, strings = new Map<string, AudioBuffer>(), string = (n: number, b = 0.5) => { const k = `${n}/${b}`; if (!strings.has(k)) strings.set(k, buffer(pluck(n, 2.8, b))); return strings.get(k)!; };
  const TUNE: [number, number][][] = [[[0, 74], [0.5, 71], [1, 74], [1.5, 76]], [[0, 76], [0.75, 74], [1, 72], [1.5, 71]], [[0, 74], [0.5, 71], [1, 67], [1.5, 69]], [[0, 69], [1, 66], [1.5, 69]], [[0, 67], [0.5, 71], [1, 76], [1.5, 74]], [[0, 72], [0.5, 76], [1, 79], [1.5, 76]], [[0, 74], [0.5, 71], [0.75, 69], [1, 67]], [[0, 69], [0.5, 71], [1, 69]]], ORDER = ['G', 'C', 'G', 'D', 'Em', 'C', 'G', 'D'] as const;
  const guitar = (from: number, to: number, first: number, fadeFrom?: number) => {
    const bus = audio.createGain(), body = audio.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 210; body.gain.value = 5; body.Q.value = 0.8; bus.gain.setValueAtTime(0.5, from); bus.connect(body).connect(master); const send = audio.createGain(); send.gain.value = 0.3; body.connect(send).connect(echo);
    if (fadeFrom) { bus.gain.setValueAtTime(0.5, fadeFrom); bus.gain.linearRampToValueAtTime(0, to); } else { bus.gain.setValueAtTime(0.5, to - 0.03); bus.gain.linearRampToValueAtTime(0, to); }
    for (let n = 0; from + n * BAR < to; n++) { const when = from + n * BAR, bar = (n + first) % 8, chord = CHORDS[ORDER[bar]];
      [[0, 0, 0.8], [0.25, 3, 0.35], [0.5, 1, 0.6], [0.75, 4, 0.35], [1, 0, 0.7], [1.25, 2, 0.35], [1.5, 1, 0.6], [1.75, 3, 0.35]].forEach(([t, s, l]) => { if (when + t < to) play(string(chord[s], 0.35), when + t + rand() * 0.008, l * 0.55, { to: bus, side: -0.15 }); });
      if (n + first > 0) for (const [t, m] of TUNE[bar]) if (when + t < to) play(string(m, 0.6), when + t + rand() * 0.008, 0.62, { to: bus, side: 0.15 }); }
  };
  const stop = at('market') + 4.3, again = at('business') + 1.2, end = at('logo') + 3.2;
  guitar(0.4, stop, 0);
  // the hand slapped on the strings
  play(buffer(level(noise(0.09, 200, 2400, (t) => Math.exp(-t * 45)), 0.6)), stop - 0.01, 0.6);
  guitar(again, end, 0, end - 0.4);
  [43, 50, 55, 59, 62, 67, 71].forEach((n, i) => play(string(n, 0.45), end - 0.15 + i * 0.045, 0.42, { side: -0.1 + i * 0.03 }));
  // one small phrase for the customer
  [[2.0, 67], [2.25, 71], [2.5, 74], [3.0, 73]].forEach(([t, n]) => play(string(n, 0.45), at('customer') + t, 0.3));
  return audio.startRendering();
}
