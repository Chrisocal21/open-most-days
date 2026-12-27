/** What each wild animal is like. Its look is in animalView.ts. */
export type Kind = 'deer' | 'rabbit' | 'boar' | 'bear';
export const KINDS: Kind[] = ['deer', 'rabbit', 'boar', 'bear'];
export type Nature = {
  name: string;
  /** Metres a second. */
  walk: number; run: number;
  /** How far it sees and hears, against a deer. */
  wary: number;
  /** Lies down when it rests. */
  beds: boolean;
  /** For arrows: half its length, how high its middle is, and how thick it is (m). A little kind to the archer. */
  half: number; high: number; thick: number;
  /** Pieces of meat on one, and what its fur sells for ($). */
  meat: number; fur: string; price: number;
  /** Stands its ground, and how many full draws of the bow it takes. Its temper is in bears.ts. */
  tough?: number;
  /** Game hours until another comes, if it is not the usual. */
  back?: number;
};
export const NATURE: Record<Kind, Nature> = {
  deer: { name: 'deer', walk: 1.15, run: 9, wary: 1, beds: true, half: 0.6, high: 0.85, thick: 0.36, meat: 4, fur: 'deer hide', price: 15 },
  rabbit: { name: 'rabbit', walk: 0.7, run: 7, wary: 0.6, beds: false, half: 0.14, high: 0.14, thick: 0.2, meat: 1, fur: 'rabbit fur', price: 5 },
  boar: { name: 'boar', walk: 1, run: 7.5, wary: 0.75, beds: false, half: 0.5, high: 0.42, thick: 0.32, meat: 5, fur: 'boar hide', price: 12 },
  bear: { name: 'bear', walk: 0.95, run: 8.2, wary: 1.3, beds: false, half: 0.7, high: 0.8, thick: 0.48, meat: 15, fur: 'bear hide', price: 60, tough: 2.8, back: 24 },
};
