/**
 * STAND-INS: the people and the markets that are still to come (Phase 19). Names, lines, prices and strengths are ChatGPT's, from
 * docs/NEW_WORKERS.md and docs/MILLER_MARKETS.md. Change the words or the colours here and the game follows. Owen, Tess, Reed, Mae and Earl are real: they stand here until you hire them, then they work (needs.ts and farmhand.ts, hunt.ts and hunter.ts, fishers.ts and fisher.ts). The rest do not work, sell or hire out yet.
 */
import { atBunk } from './base';
import type { Garden } from './garden';
import { FISHER_IDS, type FisherId } from './fishers';
import { HUNTER_IDS, type HunterId } from './hunt';
import { MATE_IDS, type MateId } from './needs';

type Rgb = [number, number, number];
export type Extra = {
  id: string; name: string; work: 'Farmhand' | 'Hunter' | 'Fishing' | 'Independent hunter' | 'Runs the market';
  /** What they say, one each time you look at them. */ lines: string[];
  /** Someone you will be able to hire, what it will cost, once ($), and what they are good at. They wait in front of the bunkhouse. */ yours?: { fee: number; good: string };
  /** Their clothes, as a wash over the one man's body they all share for now. 1 is unchanged. */ tint: Rgb; /** In a hunter's fur coat and hat, the coat this colour. */ coat?: number;
  /** Where they stand, and which way they look. */ x: number; z: number; yaw: number; /** Up on a market's floor. */ up?: number;
};
export type Market = { id: 'town' | 'farm'; /** On the board over the front, and on the map. */ sign: string; about: string; /** The boards and the trim. */ paint: Rgb; trim: Rgb; x: number; z: number; /** Which way the counter looks. */ yaw: number };

/** The Millers' two markets, in metres of their own: how wide, how far back and out, and the floor. */
export const SHOP = { half: 4.4, back: -3, front: 2.9, floor: 0.16, eaves: 2.75, rise: 1.5, counter: { z: 1.55, wide: 7.4, deep: 0.75, tall: 0.95 } };
export const MARKETS: Market[] = [
  { id: 'town', sign: "Miller's Corner Market", about: 'Miller\'s Corner Market, Leah Miller\'s place in town. Not open yet.', paint: [0.92, 0.87, 0.74], trim: [0.2, 0.28, 0.42], x: -99, z: 92, yaw: Math.PI },
  { id: 'farm', sign: 'Back Forty Farm Market', about: 'Back Forty Farm Market, Marlene Miller\'s place by the farm. Not open yet.', paint: [0.92, 0.86, 0.72], trim: [0.55, 0.2, 0.14], x: 632, z: -27, yaw: 0 },
];
export const atMarket = (m: Market, x: number, out: number) => ({ x: m.x + x * Math.cos(m.yaw) + out * Math.sin(m.yaw), z: m.z - x * Math.sin(m.yaw) + out * Math.cos(m.yaw) });
const [TOWN, FARM] = MARKETS, WEST = -Math.PI / 2;

export const EXTRAS: Extra[] = [
  { id: 'owen', name: 'Owen Harlan', work: 'Farmhand', lines: ['Morning. Looking good out here.', 'I stacked the crates by personality.', 'Take your time.', 'My boots have their own little farm going.'], yours: { fee: 300, good: 'Carries a little more each trip' }, tint: [0.8, 0.95, 0.78], ...atBunk(-6, 6.2), yaw: WEST + 0.3 },
  { id: 'tess', name: 'Tess Adler', work: 'Farmhand', lines: ['Good to see you.', 'I asked the tomatoes nicely. It worked.', 'One thing at a time.', 'The weeds don\'t respect boundaries.'], yours: { fee: 400, good: 'Plants a little faster' }, tint: [1, 0.84, 0.64], ...atBunk(-3.4, 7), yaw: WEST - 0.2 },
  { id: 'reed', name: 'Reed Calder', work: 'Hunter', lines: ['Hey. Quiet morning.', 'A squirrel just audited my entire route.', 'Good day for a walk.', 'My field notes have field notes.'], yours: { fee: 450, good: 'Finds animals a little quicker' }, tint: [0.95, 0.88, 0.76], coat: 0x46566a, ...atBunk(0.2, 6.3), yaw: WEST + 0.1 },
  { id: 'mae', name: 'Mae Brooks', work: 'Hunter', lines: ['How\'s your day going?', 'That rabbit looks like a Gerald.', 'Nice to get out for a bit.', 'Nature has terrible customer service.'], yours: { fee: 500, good: 'Hauls an animal back a little faster' }, tint: [0.72, 0.72, 0.74], coat: 0x5a5f38, ...atBunk(3, 7.1), yaw: WEST - 0.4 },
  { id: 'earl', name: 'Earl Finch', work: 'Fishing', lines: ['Afternoon.', 'I told the fish I\'d be reasonable.', 'No hurry out here.', 'My retirement plan was more of this.'], yours: { fee: 350, good: 'The fish bite a little more often' }, tint: [0.76, 0.86, 1], ...atBunk(5.8, 6.4), yaw: WEST },
  { id: 'fisher-2', name: 'Micah Torres', work: 'Fishing', lines: ['Hey! Good to see you.', 'That pike and I have history now.', 'What a day, huh?', 'I am extremely popular with mosquitoes.'], yours: { fee: 450, good: 'Brings a few more fish each trip' }, tint: [1, 0.72, 0.62], ...atBunk(7.6, 7.2), yaw: WEST + 0.5 },
  { id: 'miller-town', name: 'Leah Miller', work: 'Runs the market', lines: ['Take your time. I\'ll be right here.', 'Mom says your corn is good. That\'s practically a medal.', 'Fresh fish never hangs around long.', 'We\'re out of jerky again. Personally, I blame the jerky.'], tint: [0.8, 0.88, 1], ...atMarket(TOWN, 0, 0.5), yaw: TOWN.yaw, up: SHOP.floor },
  { id: 'miller-farm', name: 'Marlene Miller', work: 'Runs the market', lines: ['Morning! Good to see you out here.', 'Your tomatoes look good. I reluctantly approve.', 'You\'ve got a little something growing, then?', 'Tell Dean the barn door squeaked again. He\'ll know which squeak.'], tint: [1, 0.78, 0.75], ...atMarket(FARM, 0, 0.5), yaw: FARM.yaw, up: SHOP.floor },
  { id: 'loner-1', name: 'Ray Whitcomb', work: 'Independent hunter', lines: ['Marlene likes the delivery neat.', 'Quiet out there today. Just how I like it.', 'I\'ll let you have the next stretch of woods.', 'The deer don\'t read my calendar, apparently.'], tint: [0.8, 0.8, 0.74], coat: 0x55503f, ...atMarket(FARM, -5.8, 3.6), yaw: FARM.yaw + 0.5 },
  { id: 'loner-2', name: 'Jordan Pike', work: 'Independent hunter', lines: ['Good to see another face out here.', 'I came for the hunting, stayed for the weather commentary.', 'Leah\'s expecting a delivery.', 'I\'ll take the other trail.'], tint: [0.9, 0.82, 0.7], coat: 0x6a4a34, ...atMarket(TOWN, 5.9, 3.4), yaw: TOWN.yaw - 0.4 },
];

/** The names on the eight apartments of the bunkhouse. The first four are downstairs. Null: no name yet. */
export const BEDS: (string | null)[] = ['Eli', 'Dale', null, null, null, null, null, null];
/** Who gets each room once you hire them, in the order of `BEDS`. Micah cannot be hired yet. Null: they live there from the start (`BEDS`). */
export const SAVED_FOR: (HireId | 'fisher-2' | null)[] = [null, null, 'owen', 'tess', 'reed', 'mae', 'earl', 'fisher-2'];
/** Whose room it is, by first name, and whether they live there yet. */
export const ownerOf = (i: number) => BEDS[i] ?? EXTRAS.find((e) => e.id === SAVED_FOR[i])!.name.split(' ')[0];
export const livesIn = (g: Garden, i: number) => { const id = SAVED_FOR[i]; return !id || (id !== 'fisher-2' && hireOf(g, id).hired); };
/** Everybody you can hire who is ready to work, and whether they have been. */
export type HireId = MateId | HunterId | FisherId;
export const HIRE_IDS: HireId[] = [...MATE_IDS, ...HUNTER_IDS, ...FISHER_IDS];
export const isHunter = (id: string): id is HunterId => (HUNTER_IDS as string[]).includes(id);
export const isFisher = (id: string): id is FisherId => (FISHER_IDS as string[]).includes(id);
export const hireOf = (g: Garden, id: HireId): { hired: boolean } => (isHunter(id) ? g.hunt.more[id] : isFisher(id) ? g.fishers[id] : g.mates[id]);
/** Each one you hire takes one more. */
export const freeBeds = (g: Garden) => BEDS.filter((b) => !b).length - HIRE_IDS.filter((id) => hireOf(g, id).hired).length;
/** Not hired yet, so still waiting by the bunkhouse. */
export const forHire = (g: Garden, e: Extra) => !HIRE_IDS.some((id) => id === e.id && hireOf(g, id).hired);
export const MATES = Object.fromEntries(HIRE_IDS.map((id) => [id, EXTRAS.find((e) => e.id === id)!])) as Record<HireId, Extra>;
