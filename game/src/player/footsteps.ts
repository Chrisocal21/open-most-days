/**
 * Footsteps that match the ground. Timing from Least Concern's player/footsteps.ts; the sounds are made in code by
 * footstepSynth.ts, whose recipes come from Ocean Drive by Prasenjit (MIT, licenses/ocean-drive-LICENSE.txt).
 */
import type { Valley } from '../land';
import { synthStep, type StepGround } from './footstepSynth';
import type { Walker } from './walker';

const KINDS: StepGround[] = ['grass', 'dirt', 'sand', 'rock', 'water'];
const VERSIONS = 4;

/** What the ground at (x, z) sounds like underfoot. */
export function stepGround(valley: Pick<Valley, 'waterDepthAt' | 'coverAt' | 'biomeAt'>, x: number, z: number): StepGround {
  if (valley.waterDepthAt(x, z) > 0.08) return 'water';
  if (valley.coverAt(x, z) < -0.4) return 'dirt';
  const b = valley.biomeAt(x, z);
  if (b.rock > 0.5) return 'rock';
  if (b.beach > 0.5) return 'sand';
  return b.shore > 0.6 ? 'dirt' : 'grass';
}

export class Footsteps {
  private timer = 0;
  private sounds = new Map<StepGround, AudioBuffer[]>();
  private audio: AudioContext | null = null;

  constructor(private valley: Valley) {}

  /** Browsers only allow sound after a click, so call this from one. */
  start() {
    if (this.audio) return void this.audio.resume();
    const audio = (this.audio = new AudioContext());
    for (const kind of KINDS) this.sounds.set(kind, Array.from({ length: VERSIONS }, () => {
      const data = synthStep(kind, audio.sampleRate), buffer = audio.createBuffer(1, data.length, audio.sampleRate);
      buffer.copyToChannel(data, 0);
      return buffer;
    }));
  }

  update(dt: number, w: Walker) {
    this.timer -= dt;
    if (w.speed < 0.6 || !w.grounded) { this.timer = Math.max(this.timer, 0.12); return; }
    if (this.timer > 0 || !this.audio) return;
    const quiet = w.crouched > 0.5;
    this.timer = w.running ? 0.3 : quiet ? 0.6 : 0.45;
    const set = this.sounds.get(stepGround(this.valley, w.x, w.z))!, source = this.audio.createBufferSource(), gain = this.audio.createGain();
    source.buffer = set[Math.floor(Math.random() * set.length)];
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    gain.gain.value = quiet ? 0.6 : 1.6;
    source.connect(gain).connect(this.audio.destination);
    source.start();
  }
}
