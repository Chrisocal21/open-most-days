/**
 * Garden sounds. Planting, picking and watering are from Project Flowerbed (Meta Platforms, CC BY 4.0,
 * licenses/project-flowerbed-sounds-LICENSE.txt). The hoe is made here from the footstep recipes,
 * and the bear in animals/bearVoice.ts.
 */
import { bearVoice, type BearSound } from '../animals/bearVoice';
import { synthStep } from '../player/footstepSynth';

const BASE = `${import.meta.env.BASE_URL}assets/garden/sounds/`;
const FILES = ['plant', 'pick', 'water'] as const;
type Name = (typeof FILES)[number] | 'hoe' | BearSound;

export class GardenSounds {
  private audio: AudioContext | null = null;
  private readonly sounds = new Map<Name, AudioBuffer>();
  private pour: GainNode | null = null;

  /** Browsers only allow sound after a click, so call this from one. */
  start() {
    if (this.audio) return void this.audio.resume();
    const audio = (this.audio = new AudioContext()), chop = synthStep('dirt', audio.sampleRate), b = audio.createBuffer(1, chop.length, audio.sampleRate);
    b.copyToChannel(chop, 0);
    this.sounds.set('hoe', b);
    for (const n of ['huff', 'growl', 'roar'] as const) { const v = bearVoice(n, audio.sampleRate), s = audio.createBuffer(1, v.length, audio.sampleRate); s.copyToChannel(v, 0); this.sounds.set(n, s); }
    for (const n of FILES) void fetch(`${BASE}${n}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((d) => audio.decodeAudioData(d)).then((d) => this.sounds.set(n, d)).catch((e) => console.warn(`sound: ${n}.mp3 did not load`, e));
  }
  /** `side` is where it comes from, -1 left to 1 right. */
  play(name: Name, volume: number, rate = 1, side = 0) {
    const buffer = this.sounds.get(name), audio = this.audio;
    if (!buffer || !audio) return;
    const s = audio.createBufferSource(), g = audio.createGain();
    s.buffer = buffer; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = volume;
    const pan = audio.createStereoPanner(); pan.pan.value = side;
    s.connect(g).connect(pan).connect(audio.destination);
    s.start();
  }
  /** Running water, 0 to 1. */
  water(amount: number) {
    const audio = this.audio, buffer = this.sounds.get('water');
    if (!audio || !buffer) return;
    if (!this.pour) {
      if (amount <= 0) return;
      const s = audio.createBufferSource();
      this.pour = audio.createGain(); this.pour.gain.value = 0;
      s.buffer = buffer; s.loop = true; s.connect(this.pour).connect(audio.destination); s.start();
    }
    this.pour.gain.setTargetAtTime(amount, audio.currentTime, 0.06);
  }
}
