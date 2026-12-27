/** The store worker's rules, with nothing about how he looks: where he stands, what he does for you, and what he says. */
import type { Garden } from './garden';
import { SPARE } from './hunt';
import { PRODUCT_IDS, SECTIONS, inStock, isRawHide, onYou, putOut, type ProductId } from './market';
import { collect } from './stand';

export const CLERK_NAME = 'Hal';

/** His post, from the middle of the market's front: behind the hot food, by the cash box (m). */
export const POST = { x: 3.45, z: -1.3 }, ROUND = 0.32, TALL = 1.78;

/** What you would hand him: everything, but not the raw hides you may want for clothes. */
const toSell = (g: Garden, id: ProductId) => (isRawHide(id) ? Math.max(0, onYou(g, id) - SPARE) : onYou(g, id));
/** Hand over all the goods you have on you, and he hands you the cash. */
export function handOver(g: Garden): { goods: number; cash: number } {
  let goods = 0;
  for (const id of PRODUCT_IDS) goods += putOut(g, id, toSell(g, id));
  return { goods, cash: collect(g.stand) };
}
export const carrying = (g: Garden) => PRODUCT_IDS.reduce((n, id) => n + toSell(g, id), 0);

type Ray = { x: number; y: number; z: number };
/** Does a look from `eye` along `ahead` land on him? Both in metres from the middle of the market's front, floor up. Over the counter you only see his top half. */
export function lookingAtClerk(eye: Ray, ahead: Ray, reach = 4.5): boolean {
  const flat = Math.hypot(ahead.x, ahead.z);
  if (flat < 0.2) return false;
  const dx = POST.x - eye.x, dz = POST.z - eye.z, along = (dx * ahead.x + dz * ahead.z) / flat, across = Math.abs(dx * ahead.z - dz * ahead.x) / flat;
  if (along <= 0 || along > reach || across > ROUND) return false;
  const y = eye.y + (ahead.y / flat) * along;
  return y < TALL + 0.1 && y > (eye.z > -0.7 ? 1.08 : 0.1);
}

// ---------- what he says ----------
const HELLO = ['Morning. Good to see you.', 'There you are. Come on in.', 'Take your time. I am not going anywhere.', 'Folks have been stopping all day.', 'Quiet out here. I like it that way.', 'We are open. Most days.'];
const EVENING = ['Evening. Still got the lights on.', 'Long day? Set it down, I will put it out.', 'Late customers tip better, I swear.'];
/** `n` picks the line, so it can be tested. */
export function hello(g: Garden, hour: number, n: number): string {
  const bare = SECTIONS.filter((s) => s.products.every((p) => !inStock(g, p)));
  if (carrying(g)) return 'Is that for the shelves? Hand it here.';
  if (bare.length === SECTIONS.length) return 'Shelves are empty. Bring me something to sell.';
  if (n % 3 === 1 && bare.length) return `We are out of ${bare[Math.floor(n / 3) % bare.length].name.toLowerCase()}, if you have any.`;
  const lines = hour < 5 || hour >= 18 ? EVENING : hour < 11 ? HELLO : HELLO.slice(1);
  return lines[n % lines.length];
}
export function thanks({ goods, cash }: { goods: number; cash: number }): string {
  const money = `$${cash.toLocaleString('en-US')}`;
  if (goods && cash) return `Got it, all ${goods} of them. And here is your ${money}.`;
  if (goods) return goods === 1 ? 'Got it. I will put it out.' : `Got it. I will put all ${goods} out.`;
  return cash ? `Here you go, ${money}.` : 'Nothing in the box yet. Give it a minute.';
}
