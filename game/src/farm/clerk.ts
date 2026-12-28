/** The store worker's rules, with nothing about how he looks: where he stands, what he does for you, and what he says. */
import type { Garden } from './garden';
import { SPARE } from './hunt';
import { PRODUCT_IDS, SECTIONS, inStock, isRawHide, onYou, putOut, type ProductId } from './market';
import { HALF, KITCHEN, BOARD, STAND, collect } from './stand';
import { kitchenWork, workKitchen } from './kitchen';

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

/** The way from his post to the kitchen: out by the gap between the bins and along the front, and where he stands to cook (m, from the middle of the market's front). */
const STOVE = { x: KITCHEN.x - STAND.x, z: 1.1 }, WAY = [POST, { x: -0.44, z: -1.4 }, { x: -0.44, z: 1.5 }, { x: HALF + 0.7, z: 1.7 }, STOVE];
/** How fast he walks (m/s), how long each turn at the kitchen takes, and how long he waits there for more to do before he goes back to his post (s). */
const PACE = 1.5, TURN = 2.6, LINGERS = 6;
/** Hal's day at the market: he keeps the shop, and cooks whatever there is to cook between customers. The meat, the fish, the vegetables, the salads and the stew are all his. */
export class Keeper {
  x = POST.x; z = POST.z; yaw = 0;
  /** Walking, and busy with his hands. */
  walking = false; working = false;
  doing = 'Selling at the market';
  /** The last turn of the way he reached, and the one he is heading for. */
  private leg = 0; private next = 0; private t = 0;
  constructor(private readonly g: Garden, /** He put something on, took it off or chopped it. */ private readonly did: () => void) {}
  /** `held`: you are talking to him, so he stays where he is. */
  update(dt: number, held = false): void {
    const { g } = this, on = g.clerk.works && g.clerk.cooks, food = kitchenWork(g), some = food.off + food.on + food.salads > 0, last = WAY.length - 1;
    this.walking = this.working = false;
    if (!g.clerk.works) { Object.assign(this, POST, { leg: 0, next: 0, t: 0, yaw: 0 }); return; }
    const there = this.x === WAY[this.leg].x && this.z === WAY[this.leg].z;
    if (this.leg === last && there) { // at the grill
      this.yaw = Math.PI - (food.salads && !food.off && !food.on ? Math.atan2(BOARD, STOVE.z) : 0);
      if (on && some) {
        this.working = true; this.doing = food.off ? 'Taking food off the grill' : food.on ? 'Cooking for the market' : 'Chopping a salad';
        if ((this.t += dt) < TURN) return;
        this.t = 0; if (workKitchen(g)) this.did();
        return;
      }
      if (on && (g.kitchen.grill.some(Boolean) || this.t < LINGERS)) { this.t = g.kitchen.grill.some(Boolean) ? 0 : this.t + dt; this.doing = 'Minding the grill'; return; }
      this.t = 0;
    }
    const to = on && some ? last : 0;
    this.doing = to ? 'Going to the kitchen' : this.leg ? 'Going back to the counter' : 'Selling at the market';
    if (held || (this.leg === to && there)) return;
    // the next turn of the way. If he changes his mind between two of them he goes back to the last one first, so he never cuts a corner
    const way = Math.sign(to - this.leg); if (there || way !== Math.sign(this.next - this.leg)) this.next = there ? this.leg + way : this.leg;
    const at = this.next, p = WAY[at], dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz);
    this.walking = true; if (d > 1e-3) { const off = Math.atan2(dx, dz) - this.yaw; this.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * Math.min(1, dt * 7); }
    if (d <= PACE * dt) { this.x = p.x; this.z = p.z; this.leg = at; if (at === to) { this.t = 0; if (!to) this.yaw = 0; } } else { this.x += (dx / d) * PACE * dt; this.z += (dz / d) * PACE * dt; }
  }
}

type Ray = { x: number; y: number; z: number };
/** Does a look from `eye` along `ahead` land on him? Both in metres from the middle of the market's front, floor up. Over the counter you only see his top half. */
export function lookingAtClerk(eye: Ray, ahead: Ray, reach = 4.5, at: { x: number; z: number } = POST): boolean {
  const flat = Math.hypot(ahead.x, ahead.z);
  if (flat < 0.2) return false;
  const dx = at.x - eye.x, dz = at.z - eye.z, along = (dx * ahead.x + dz * ahead.z) / flat, across = Math.abs(dx * ahead.z - dz * ahead.x) / flat;
  if (along <= 0 || along > reach || across > ROUND) return false;
  const y = eye.y + (ahead.y / flat) * along;
  return y < TALL + 0.1 && y > (at.z < -0.7 && eye.z > -0.7 ? 1.08 : 0.1);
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
