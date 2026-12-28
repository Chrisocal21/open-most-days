/**
 * What your phone says, with nothing about how it looks: its apps, what needs you and which app it belongs to, the money page and the
 * weather. One list of notes makes both the "do this next" bar and the dots on the apps, so they can never disagree. The bar is an idea
 * from Chris's FieldKit (lib/flow.ts).
 */
import { has } from '../farm/base';
import { CLERK_NAME } from '../farm/clerk';
import { NESTS_HOLD } from '../farm/coop';
import { BASKET, carried, total, type Garden } from '../farm/garden';
import { CLOTHES, GARMENTS, lacking } from '../farm/hunt';
import { kitchenWork } from '../farm/kitchen';
import { PRODUCT_IDS, inStock, nameOf, priceOf, selling, soldOf, type ProductId } from '../farm/market';
import { everyone, needs } from '../farm/needs';
import { CRATE_HOLDS, crated } from '../farm/hydro';
import { roomInSilos } from '../farm/silos';
import { roomInStorage } from '../farm/storage';
import { supplyLine, type Tone } from '../farm/supplyLine';
import { elevationDeg, moonPhase, sunDirection } from '../land/world/clock';

export type AppId = 'jobs' | 'base' | 'supply' | 'smoke' | 'hunter' | 'clothes' | 'money' | 'map' | 'weather';
/** In the order they are on the home screen. A new business is one more here, and its page in apps.ts. */
export const APPS: { id: AppId; name: string }[] = [
  { id: 'jobs', name: 'Contacts' }, { id: 'base', name: 'Property' }, { id: 'supply', name: 'Supply line' }, { id: 'smoke', name: 'Smokehouse' }, { id: 'hunter', name: 'Hunter' },
  { id: 'clothes', name: 'Clothes' }, { id: 'money', name: 'Money' }, { id: 'map', name: 'Map' }, { id: 'weather', name: 'Weather' },
];
export const dollars = (n: number) => `$${n.toLocaleString('en-US')}`;

export type Note = { app: AppId; tone: Tone; title: string; detail: string };
/** This much in the cash box is worth a walk. */
export const WORTH_IT = 50;
/** Everything that could do with you, the most pressing first. `stuck` ones put a dot on their app; `wait` ones are only ideas. */
export function notes(g: Garden): Note[] {
  const out: Note[] = [], all = everyone(g), n = needs(g, all), { jobs } = all, line = supplyLine(g).next, ripe = total(n.count), { box } = g.stand, grill = kitchenWork(g).off;
  const stuck = (app: AppId, title: string, detail: string) => out.push({ app, tone: 'stuck', title, detail });
  if (line.tone === 'stuck') stuck(line.at === 'smoke' ? 'smoke' : 'supply', line.title, line.detail);
  if (carried(g) >= BASKET * 0.75) stuck('jobs', 'Your basket is nearly full', g.clerk.works ? `Hand it to ${CLERK_NAME} at the market.` : 'Put it out at the market.');
  if (box >= WORTH_IT && !jobs.stand) stuck('money', `${dollars(box)} is in the cash box`, g.clerk.works ? `Ask ${CLERK_NAME} for it at the market.` : 'It is at the end of the market, by the grill.');
  if (grill && !(g.clerk.works && g.clerk.cooks)) stuck('jobs', 'Food is done cooking', `Take it off at the kitchen, or let ${CLERK_NAME} cook.`);
  if (n.dry.length && !jobs.water) stuck('jobs', `${n.dry.length} ${n.dry.length === 1 ? 'plant is' : 'plants are'} dry`, 'Water them, or turn on Water.');
  if ((n.ripe.length || n.crated) && !jobs.pick) stuck('jobs', `${ripe + n.crated} ready to pick`, 'Pick them, or turn on Pick what is ripe.');
  if (has(g, 'silos') && g.silos.keep && !roomInSilos(g)) stuck('base', 'The silos are full', 'Sell some corn to the grain buyer. Until then it goes to the market.');
  if (has(g, 'storage') && g.storage.keep && !roomInStorage(g)) stuck('base', 'The farm storage is full', 'Pack some crates. Until then the rest goes to the market.');
  if (has(g, 'hydro') && !g.hydro.send && crated(g) >= CRATE_HOLDS) stuck('base', 'The hydroponic crates are full', 'Empty them into your basket, or let the store in town come for them.');
  if (has(g, 'coop') && !jobs.hens && !g.coop.meals) stuck('base', 'The hens are out of corn', 'Pour some corn in their feeder, or turn on Look after the hens.');
  if (has(g, 'coop') && !jobs.hens && g.coop.nests >= NESTS_HOLD) stuck('base', 'The nests are full of eggs', 'Gather them, or turn on Look after the hens.');
  const can = GARMENTS.find((c) => !g.hunt.made.includes(c) && !lacking(g.hunt, c).length);
  if (can) stuck('clothes', 'You have the furs for new clothes', `${CLOTHES[can].name}: ${CLOTHES[can].about}.`);
  if (!n.planted) out.push({ app: 'jobs', tone: 'wait', title: 'Nothing is growing', detail: 'Dig and plant, or give your farmhand some jobs.' });
  if (line.tone === 'wait') out.push({ app: 'hunter', tone: 'wait', title: 'Nobody is hunting', detail: line.detail });
  return out;
}
export const nextUp = (all: Note[]): Omit<Note, 'app'> & { app?: AppId } => all[0] ?? { tone: 'going', title: 'All good', detail: 'Nothing needs you right now.' };
export const dots = (all: Note[]) => new Set(all.filter((n) => n.tone === 'stuck').map((n) => n.app));

export type Sales = { cash: number; box: number; earned: number; sold: number; /** What is out for sale now, and what it will bring. */ out: number; worth: number; lines: { id: ProductId | 'silos' | 'crates' | 'hydro'; name: string; sold: number; earned: number }[] };
/** What sold, the best earner first. */
export function sales(g: Garden): Sales {
  const lines = [{ id: 'silos' as const, name: 'corn to the grain buyer', sold: g.silos.sold, earned: g.silos.earned }, { id: 'crates' as const, name: 'crates to the store in town', sold: g.storage.sold, earned: g.storage.earned }, { id: 'hydro' as const, name: 'greens to the store in town', sold: g.hydro.sold, earned: g.hydro.earned }, ...PRODUCT_IDS.map((id) => ({ id, name: nameOf(id), sold: soldOf(g, id), earned: soldOf(g, id) * priceOf(id) }))].filter((l) => l.sold).sort((a, b) => b.earned - a.earned), out = PRODUCT_IDS.filter((id) => selling(g, id));
  return {
    cash: g.stand.cash, box: g.stand.box, lines, earned: lines.reduce((n, l) => n + l.earned, 0), sold: lines.reduce((n, l) => n + l.sold, 0),
    out: out.reduce((n, id) => n + inStock(g, id), 0), worth: out.reduce((n, id) => n + inStock(g, id) * priceOf(id), 0),
  };
}

/** 13.5 is 1:30 PM. */
export function clockText(hour: number): string {
  const m = Math.floor((((hour % 24) + 24) % 24) * 60 + 1e-6), h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
/** When the top of the sun crosses the horizon, from one hour to a later one. */
const crossing = (from: number, to: number) => { const up = (h: number) => elevationDeg(sunDirection(h)) > -0.83, was = up(from); for (let i = 0; i < 24; i++) { const mid = (from + to) / 2; if (up(mid) === was) from = mid; else to = mid; } return to; };
export const SUNRISE = crossing(0, 12), SUNSET = crossing(12, 24);
const MOONS = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'], WINDS = ['west', 'northwest', 'north', 'northeast', 'east', 'southeast', 'south', 'southwest'];
export type Weather = { day: boolean; sky: string; sun: string; wind: string; moon: string; tip: string };
/** The real wind and sky of the land. There is no rain yet, so it never promises any. The wind blows toward (dirX, dirZ), and north is -z. */
export function weather(hours: number, w: { dirX: number; dirZ: number; strength: number }): Weather {
  const hour = ((hours % 24) + 24) % 24, day = hour >= SUNRISE && hour < SUNSET, to = day ? SUNSET - hour : (SUNRISE - hour + 24) % 24, left = Math.max(1, Math.round(to));
  return {
    day, sky: day ? 'Clear and sunny' : 'Clear night',
    sun: `${day ? 'Sunset' : 'Sunrise'} in about ${left} hour${left === 1 ? '' : 's'}`,
    wind: `${w.strength < 0.4 ? 'Light' : w.strength < 0.57 ? 'Steady' : 'Strong'}, from the ${WINDS[(Math.round(Math.atan2(w.dirZ, w.dirX) / (Math.PI / 4)) + 8) % 8]}`,
    moon: MOONS[Math.round(moonPhase(hours) * 8) % 8],
    tip: day ? 'Animals see farther in daylight. Crouch and stay in the trees.' : 'Animals do not see as far in the dark. A good time to hunt.',
  };
}
