/** Everybody who works for you, with nothing about how it looks: who they are, what hiring them costs (once, never a wage), and how each one is getting on. A new person to hire is one more here, and their page in src/phone/apps.ts. */
import { BUTCHERY, BUTCHER_NAME } from './butcher';
import { CLERK_NAME } from './clerk';
import type { Garden } from './garden';
import { JOBS, MATE_IDS, everyone, needs, report, type MateId } from './needs';
import { HUNTER_IDS, type HunterId } from './hunt';
import { FISHER_IDS, type FisherId } from './fishers';
import { HIRE_IDS, MATES, hireOf, type HireId } from './cast';
import { has } from './base';
import { SMOKERY, SMOKER_NAME, fireOut, hanging } from './smokehouse';
import { hire, sum } from './supply';
import { NATURE } from '../animals/kinds';

export type PersonId = 'farmhand' | MateId | 'hunter' | HunterId | FisherId | 'butcher' | 'smoker' | 'clerk';
/** Those who are simply at work or not. The farmhand and the hunter have a list of jobs instead. */
export type PostId = 'butcher' | 'smoker' | 'clerk';
/** Names of the first two are from docs/NPC_ROSTER.md. To change one, change it here. */
export const PEOPLE: { id: PersonId; name: string; work: string; /** Paid once ($). None: they came with the farm. */ fee: number }[] = [
  { id: 'farmhand', name: 'Eli', work: 'Farmhand', fee: 0 },
  ...MATE_IDS.map((id) => ({ id, name: MATES[id].name, work: 'Farmhand', fee: MATES[id].yours!.fee })),
  { id: 'hunter', name: 'Dale', work: 'Hunter', fee: 0 },
  ...HUNTER_IDS.map((id) => ({ id, name: MATES[id].name, work: 'Hunter', fee: MATES[id].yours!.fee })),
  ...FISHER_IDS.map((id) => ({ id, name: MATES[id].name, work: 'Fishing', fee: MATES[id].yours!.fee })),
  { id: 'butcher', name: BUTCHER_NAME, work: 'Butcher', fee: BUTCHERY.fee },
  { id: 'smoker', name: SMOKER_NAME, work: 'Smokehouse', fee: SMOKERY.fee },
  { id: 'clerk', name: CLERK_NAME, work: 'Market and cook', fee: 0 },
];

/** What each one says when you ring: in the morning, by day and in the evening. From docs/TALK_LINES.md. */
const HELLO: Record<PersonId, [string, string, string]> = {
  farmhand: ['Morning. Ready when you are.', 'Hey. Nice day for it.', 'Evening. We did all right today.'],
  owen: ["Morning. Let's get moving.", 'Hey! Looking good today.', 'Evening. Still some daylight left.'],
  tess: ['Morning. One thing at a time.', 'Hey. Nice weather for work.', "Evening. We've had a good rhythm."],
  hunter: ['Quiet morning.', 'Hey there.', 'Evening. Woods are settling down.'],
  reed: ['Hey. Quiet morning.', 'Good day for a walk.', 'Evening. I wrote it all down.'],
  mae: ['Morning. How\'s your day going?', 'Nice to get out for a bit.', 'Evening. The rabbits say hi.'],
  earl: ['Morning.', 'Afternoon. No hurry.', "Evening. Water's nice and quiet."],
  butcher: ["Morning. What've you got?", 'Hey. Take your time.', 'Evening. Wrapping things up.'],
  smoker: ['Well, hello there.', 'Hey, friend.', 'Evening. Nice quiet time.'],
  clerk: ['Good morning, neighbor.', "Well, look who's here!", 'Evening! Take your time.'],
};
export const hello = (id: PersonId, hours: number): string => { const h = ((hours % 24) + 24) % 24; return HELLO[id][h >= 4 && h < 12 ? 0 : h >= 12 && h < 18 ? 1 : 2]; };

export type Person = (typeof PEOPLE)[number] & { hired: boolean; /** At work, or with at least one job turned on. */ on: boolean; now: string; /** Jobs that want doing and are turned off. */ wants: number };
/** How everybody is getting on. What the two who walk about are doing comes from outside, as only they know. */
export function roster(g: Garden, doing: { farmhand: string; hunter?: string; clerk?: string } & Partial<Record<HireId, string>>): Person[] {
  const all = everyone(g), asked = report(g, needs(g, all), all), wants = JOBS.filter((j) => asked[j].wants && !all.jobs[j]).length, h = hanging(g.smoke), cut = g.butcher.on, any = (r: Record<string, boolean>) => Object.values(r).some(Boolean);
  const is: Record<PersonId, Pick<Person, 'hired' | 'on' | 'now'>> = {
    farmhand: { hired: true, on: any(g.hand.jobs), now: doing.farmhand },
    owen: { hired: g.mates.owen.hired, on: any(g.mates.owen.jobs), now: doing.owen ?? 'On the way over' }, tess: { hired: g.mates.tess.hired, on: any(g.mates.tess.jobs), now: doing.tess ?? 'On the way over' },
    hunter: { hired: true, on: any(g.hunt.hunter.jobs), now: doing.hunter ?? 'Not here yet' },
    reed: { hired: g.hunt.more.reed.hired, on: any(g.hunt.more.reed.jobs), now: doing.reed ?? 'On the way over' }, mae: { hired: g.hunt.more.mae.hired, on: any(g.hunt.more.mae.jobs), now: doing.mae ?? 'On the way over' },
    earl: { hired: g.fishers.earl.hired, on: any(g.fishers.earl.jobs), now: doing.earl ?? 'On the way over' },
    butcher: { hired: g.butcher.hired, on: g.butcher.works, now: cut ? `Cutting a ${NATURE[cut].name}` : sum(g.butcher.in) ? 'Starting on the next animal' : 'Nothing to cut just now' },
    smoker: { hired: g.smoke.hired, on: g.smoke.works, now: fireOut(g.smoke) ? 'Getting the fire going' : h.left ? `Smoking ${h.left} piece${h.left === 1 ? '' : 's'}` : 'Nothing to smoke just now' },
    clerk: { hired: true, on: g.clerk.works, now: doing.clerk ?? 'Selling at the market' },
  };
  return PEOPLE.map((p) => {
    const s = is[p.id], list = p.id === 'farmhand' || p.id === 'hunter' || isNew(p.id);
    return { ...p, ...s, wants: p.id === 'farmhand' ? wants : 0, now: !s.hired ? 'Not hired yet. You pay once' : s.on || list ? s.now : 'Taking it easy. Turned off' };
  });
}

const isNew = (id: PersonId): id is HireId => (HIRE_IDS as string[]).includes(id);
/** The new farmhands, hunters and fishers need a bed first. */
export const needsBed = (g: Garden, id: PersonId) => isNew(id) && !has(g, 'bunkhouse');
/** Pay for one of them, once. A farmhand or a hunter starts with nothing to do; a fisher starts fishing. */
function hireNew(g: Garden, id: HireId): boolean {
  const m = hireOf(g, id), { fee } = MATES[id].yours!;
  if (m.hired || needsBed(g, id) || g.stand.cash < fee) return false;
  g.stand.cash -= fee; m.hired = true;
  return true;
}
/** Pay for somebody, once. False, and nothing paid, if they already work for you or you cannot afford it. */
export const hirePerson = (g: Garden, id: PersonId): boolean => (isNew(id) ? hireNew(g, id) : id === 'butcher' ? hire(BUTCHERY, g.butcher, g.stand) : id === 'smoker' ? hire(SMOKERY, g.smoke, g.stand) : false);
/** Send somebody to work, or let them rest. Only if they work for you. */
export function putToWork(g: Garden, id: PostId, on: boolean): boolean {
  if (id === 'clerk') { g.clerk.works = on; return true; }
  const at = id === 'butcher' ? g.butcher : g.smoke;
  if (!at.hired) return false;
  at.works = on;
  return true;
}
