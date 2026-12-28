/** The bear's voice, made in code until there are real recordings: a rough buzz and breath, shaped by a big throat. */
export type BearSound = 'huff' | 'growl' | 'roar';
type Voice = { long: number; /** Pitch at the start, the middle and the end (Hz). */ pitch: [number, number, number]; /** Flutter of the throat (Hz) and how deep. */ flutter: number; rough: number; breath: number; /** The throat's ringing tones (Hz). */ throat: [number, number]; drive: number; loud: number };
const VOICES: Record<BearSound, Voice> = {
  huff: { long: 0.5, pitch: [75, 60, 50], flutter: 21, rough: 0.5, breath: 1.6, throat: [420, 950], drive: 1.4, loud: 0.5 },
  growl: { long: 2.4, pitch: [62, 54, 46], flutter: 27, rough: 0.85, breath: 0.35, throat: [260, 640], drive: 2.4, loud: 0.75 },
  roar: { long: 1.9, pitch: [88, 128, 66], flutter: 33, rough: 0.6, breath: 0.8, throat: [470, 1050], drive: 4, loud: 0.95 },
};

/** One sound, sample by sample, never louder than its `loud`. */
export function bearVoice(which: BearSound, rate: number, rand: () => number = Math.random): Float32Array<ArrayBuffer> {
  const { long, pitch, flutter, rough, breath, throat, drive, loud } = VOICES[which], n = Math.floor(long * rate), out = new Float32Array(n), ring = throat.map(() => [0, 0]);
  let phase = 0, shake = 0, wobble = 0, air = 0, most = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n, f = t < 0.4 ? pitch[0] + (pitch[1] - pitch[0]) * (t / 0.4) : pitch[1] + (pitch[2] - pitch[1]) * ((t - 0.4) / 0.6), hiss = rand() * 2 - 1;
    wobble += (hiss * 0.5 - wobble) * 0.002; air += (hiss - air) * 0.25;
    phase = (phase + (f * (1 + wobble * 2.5)) / rate) % 1; shake = (shake + (flutter * (1 + wobble * 6)) / rate) % 1;
    const source = (1 - 2 * phase) * (1 - rough * (0.5 - 0.5 * Math.cos(shake * Math.PI * 2))) + air * breath;
    let v = source * 0.3;
    throat.forEach((tone, k) => { // two ringing filters
      const r = Math.exp((-Math.PI * tone * 0.45) / rate), y = source * (1 - r) + 2 * r * Math.cos((2 * Math.PI * tone) / rate) * ring[k][0] - r * r * ring[k][1];
      ring[k][1] = ring[k][0]; ring[k][0] = y; v += y * (k ? 0.5 : 0.9);
    });
    const swell = Math.min(1, t / 0.08) * Math.min(1, (1 - t) / 0.35);
    out[i] = Math.tanh(v * drive) * swell * swell * (3 - 2 * swell);
    most = Math.max(most, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] *= loud / (most || 1);
  return out;
}
