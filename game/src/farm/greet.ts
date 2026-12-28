/**
 * Who greets whom. People who come near each other look over and wave, and those with nothing to do near each other talk. They greet you too.
 * It only says who looks where and which arm is up: nobody stops work for it, and it touches nothing on the farm. The moves are in gestures.ts.
 */
import type { Pt } from '../land/valley/types';

/** Somebody who can greet, as they are this moment. */
export type Greeter = Pt & { id: string; /** Which way they face. */ yaw: number; /** Standing about with nothing to do, so they can turn and talk. */ idle: boolean; /** Their right hand is free to wave. Otherwise they nod. */ free: boolean };
/** What greeting adds to the way they stand. */
export type Gesture = { /** Look here. */ at: Pt | null; wave: boolean; nod: boolean; /** Turned to somebody, passing the time. */ chat: boolean; /** It is their turn to talk. */ speaks: boolean };
export const YOU = 'you';
export const NONE: Gesture = { at: null, wave: false, nod: false, chat: false, speaks: false };

/** They greet from this near, talk from this near, and have parted once they are this far apart (m). */
export const MEET = 9, TALK = 3.6, PART = 16;
/** Seconds a greeting lasts, how long the second one takes to answer, how long before the same two greet again, and how long each talks for. */
export const WAVE = 2.6, ANSWER = 0.6, AGAIN = 100, TURN = 4;
/** Seconds two people talk for, then leave each other be. */
export const CHAT = 24, QUIET = 76;

type Pair = { /** Seconds since they met. */ t: number; near: boolean };
export class Greetings {
  private pairs = new Map<string, Pair>();
  private now = new Map<string, Gesture>();
  private clock = 0;
  of(id: string): Gesture { return this.now.get(id) ?? NONE; }

  /** Let `dt` seconds pass. `people` is everybody who can be seen, and you if you are on foot. */
  step(dt: number, people: readonly Greeter[]): void {
    this.clock += dt;
    const next = new Map<string, Gesture>(), best = new Map<string, number>();
    /** The most important thing wins: a greeting, then a talk, and then whoever is nearest. */
    const give = (who: Greeter, rank: number, g: Gesture) => { if (who.id !== YOU && rank > (best.get(who.id) ?? -Infinity)) { best.set(who.id, rank); next.set(who.id, g); } };
    for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
      const a = people[i], b = people[j], far = Math.hypot(a.x - b.x, a.z - b.z), key = a.id < b.id ? `${a.id} ${b.id}` : `${b.id} ${a.id}`;
      let p = this.pairs.get(key);
      if (p) { p.t += dt; if (far > PART) p.near = false; }
      if (far > MEET) continue;
      if (!p || (!p.near && p.t > AGAIN)) this.pairs.set(key, (p = { t: 0, near: true }));
      p.near = true;
      for (const [me, other, late] of [[a, b, a.id > b.id], [b, a, b.id > a.id]] as const) {
        const t = p.t - (late && other.id !== YOU ? ANSWER : 0);
        if (t >= 0 && t < WAVE) give(me, 100 - far, { ...NONE, at: other, wave: me.free, nod: !me.free });
      }
      if (p.t > WAVE + ANSWER && far < TALK && a.idle && b.idle && a.id !== YOU && b.id !== YOU && (p.t % (CHAT + QUIET)) < CHAT) {
        const first = Math.floor(this.clock / TURN) % 2 === 0;
        give(a, 50 - far, { ...NONE, at: b, chat: true, speaks: first });
        give(b, 50 - far, { ...NONE, at: a, chat: true, speaks: !first });
      }
    }
    this.now = next;
  }
}
