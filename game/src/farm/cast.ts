/**
 * STAND-INS, for ChatGPT and Chris to change: the people and the markets that are still to come (Phase 19). Every name, line, sign and
 * colour here is a placeholder. Change the words or the colours and the game follows. None of them works, sells or can be hired yet.
 */
import { atBunk } from './base';

type Rgb = [number, number, number];
export type Extra = {
  id: string; /** Placeholder. */ name: string; work: 'Farmhand' | 'Hunter' | 'Fishing' | 'Hunts for himself' | 'Runs the market';
  /** What they say when you look at them. Placeholder. */ line: string;
  /** Someone you will be able to hire. They wait in front of the bunkhouse. */ yours: boolean;
  /** Their clothes, as a wash over the one man's body they all share for now. 1 is unchanged. */ tint: Rgb; /** In a hunter's fur coat and hat. */ coat?: boolean;
  /** Where they stand, and which way they look. */ x: number; z: number; yaw: number; /** Up on a market's floor. */ up?: number;
};
export type Market = { id: 'town' | 'farm'; /** On the board over the front. Placeholder. */ sign: string; about: string; /** The boards and the trim. */ paint: Rgb; trim: Rgb; x: number; z: number; /** Which way the counter looks. */ yaw: number };

/** The Millers' two markets, in metres of their own: how wide, how far back and out, and the floor. */
export const SHOP = { half: 4.4, back: -3, front: 2.9, floor: 0.16, eaves: 2.75, rise: 1.5, counter: { z: 1.55, wide: 7.4, deep: 0.75, tall: 0.95 } };
export const MARKETS: Market[] = [
  { id: 'town', sign: "MILLER'S MARKET", about: 'The Millers\' market in town. Not open yet.', paint: [0.5, 0.62, 0.5], trim: [0.92, 0.88, 0.78], x: -99, z: 92, yaw: Math.PI },
  { id: 'farm', sign: 'MILLER FARM STAND', about: 'The Millers\' market by their farm. Not open yet.', paint: [0.92, 0.86, 0.72], trim: [0.55, 0.2, 0.14], x: 632, z: -27, yaw: 0 },
];
export const atMarket = (m: Market, x: number, out: number) => ({ x: m.x + x * Math.cos(m.yaw) + out * Math.sin(m.yaw), z: m.z - x * Math.sin(m.yaw) + out * Math.cos(m.yaw) });
const [TOWN, FARM] = MARKETS, WEST = -Math.PI / 2;

export const EXTRAS: Extra[] = [
  { id: 'farmhand-2', name: 'Cody', work: 'Farmhand', line: 'Point me at a field.', yours: true, tint: [0.72, 0.86, 1], ...atBunk(-6, 6.2), yaw: WEST + 0.3 },
  { id: 'farmhand-3', name: 'Russ', work: 'Farmhand', line: 'I can start whenever.', yours: true, tint: [1, 0.82, 0.62], ...atBunk(-3.4, 7), yaw: WEST - 0.2 },
  { id: 'hunter-2', name: 'Ray', work: 'Hunter', line: 'Dale says the deer are up north.', yours: true, tint: [0.8, 0.85, 0.7], coat: true, ...atBunk(0.2, 6.3), yaw: WEST + 0.1 },
  { id: 'hunter-3', name: 'Wes', work: 'Hunter', line: 'Quiet morning. I like those.', yours: true, tint: [0.7, 0.68, 0.66], coat: true, ...atBunk(3, 7.1), yaw: WEST - 0.4 },
  { id: 'fisher-1', name: 'Otis', work: 'Fishing', line: 'The pike are in the reeds.', yours: true, tint: [0.7, 0.95, 0.85], ...atBunk(5.8, 6.4), yaw: WEST },
  { id: 'fisher-2', name: 'Lyle', work: 'Fishing', line: 'Otis talks too much for a fisherman.', yours: true, tint: [0.95, 0.9, 0.7], ...atBunk(7.6, 7.2), yaw: WEST + 0.5 },
  { id: 'miller-town', name: 'Tom Miller', work: 'Runs the market', line: 'We open soon. Bring something good.', yours: false, tint: [0.95, 0.95, 0.75], ...atMarket(TOWN, 0, 0.5), yaw: TOWN.yaw, up: SHOP.floor },
  { id: 'miller-farm', name: 'Marlene Miller', work: 'Runs the market', line: 'I hear your tomatoes are nearly as good as mine.', yours: false, tint: [1, 0.78, 0.75], ...atMarket(FARM, 0, 0.5), yaw: FARM.yaw, up: SHOP.floor },
  { id: 'loner-1', name: 'Boyd', work: 'Hunts for himself', line: 'I sell to the Millers. Nothing personal.', yours: false, tint: [0.6, 0.62, 0.55], coat: true, ...atMarket(FARM, -5.8, 3.6), yaw: FARM.yaw + 0.5 },
  { id: 'loner-2', name: 'Len', work: 'Hunts for himself', line: 'Big Woods, mostly. Stay out of the bear hollow.', yours: false, tint: [0.85, 0.75, 0.6], coat: true, ...atMarket(TOWN, 5.9, 3.4), yaw: TOWN.yaw - 0.4 },
];

/** Who has which apartment in the bunkhouse, 1 to 8. The first four are downstairs. Null: nobody yet. */
export const BEDS: (string | null)[] = ['Eli', 'Dale', null, null, null, null, null, null];
export const freeBeds = () => BEDS.filter((b) => !b).length;
