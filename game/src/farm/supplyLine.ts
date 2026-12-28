/**
 * What the Supply Line page says, with nothing about how it looks: each stop from the woods to the market, what is waiting there, what
 * is stuck and the one thing to do about it. The single "do this next" line began in Chris's FieldKit (lib/flow.ts, jobNextStep), and
 * the plain-words reason for each stop in his Supply Line (sim/diagnose.ts).
 */
import { KINDS } from '../animals/kinds';
import { BUTCHERY, BUTCHER_NAME, HOOKS, cutsReady, isDry } from './butcher';
import { has } from './base';
import type { Garden } from './garden';
import { calls, hunterOut } from './huntShed';
import { SPARE, carriedCuts, hunters, named } from './hunt';
import { CUT_IDS, DRIED, FOOD, HIDE_IDS, RAW, SMOKED, type FoodId, type SmokedId } from './kitchen';
import { nameOf } from './market';
import { HANGERS, SMOKERY, SMOKER_NAME, bagged, fireOut, hanging } from './smokehouse';
import { sum } from './supply';

/** going: working. idle: nothing to do. wait: held up for now. stuck: only you can move it. */
export type Tone = 'going' | 'idle' | 'wait' | 'stuck';
export type Action = 'hire' | 'hunter' | 'smoke';
export type Stop = { id: 'woods' | 'butcher' | 'racks' | 'shed' | 'smoke' | 'market'; name: string; tone: Tone; /** Two counts: what waits to go in, and what is ready to go on. */ in: [string, number]; out: [string, number]; text: string; /** What to do, if it is stuck. */ fix?: string; action?: Action };
export type Line = { id: string; name: string; made: number; here: number; sold: number; earned: number };
export type SupplyLine = { next: { /** The stop it is about, if it is stuck. */ at?: Stop['id']; tone: Tone; title: string; detail: string; action?: Action }; stops: Stop[]; lines: Line[]; saved: [string, number][]; used: number; sold: number; earned: number };

const some = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
/** Everything the butcher shop and the smokehouse make that the market sells. */
export const SHOP_GOODS: FoodId[] = [...CUT_IDS, ...HIDE_IDS, ...SMOKED];

export function supplyLine(g: Garden): SupplyLine {
  const { hunt, butcher: s, kitchen: k, stand } = g, hunting = hunterOut(g), yours = sum(hunt.game), his = hunters(hunt).reduce((n, w) => n + sum(w.game), 0), waiting = sum(s.in) + Number(!!s.on), ready = cutsReady(s), dry = s.rack.filter(isDry).length, hung = s.rack.filter(Boolean).length;
  const furs = KINDS.reduce((n, q) => n + Math.max(0, hunt.furs[q] - SPARE), 0), onYou = carriedCuts(hunt) + sum(hunt.dry) + bagged(g.smoke), here = SHOP_GOODS.reduce((n, f) => n + k.out[f], 0), held = SHOP_GOODS.filter((f) => k.out[f] && stand.held.includes(f));

  const woods: Stop = { id: 'woods', name: 'The woods', in: ['On you', yours], out: ['On the hunters', his], tone: yours ? 'stuck' : hunting ? 'going' : 'idle',
    text: yours ? `You are carrying ${named(hunt.game)}` : hunting ? 'Your hunters are out' : 'Nobody is hunting',
    ...(yours ? { fix: `Hang them on the rail in the butcher shop${has(g, 'hunting') ? ' or your hunting shed' : ''}` } : !hunting && { fix: 'Turn on a hunt, or take the bow out yourself', action: 'hunter' as const }) };
  const shop: Stop = { id: 'butcher', name: BUTCHERY.name, in: ['To cut', waiting], out: ['Cuts ready', ready], tone: s.works ? (waiting ? 'going' : 'wait') : waiting || ready ? 'stuck' : 'idle',
    text: s.works ? (waiting ? `${BUTCHER_NAME} is cutting` : `${BUTCHER_NAME} is waiting for animals`) : waiting ? `${some(waiting, 'animal')} waiting to be cut` : ready ? `${some(ready, 'cut')} waiting to go to the market` : 'Nothing to cut',
    ...(!s.works && waiting ? { fix: s.hired ? `Cut at the table, or turn ${BUTCHER_NAME} back on` : 'Cut at the table, or hire a butcher', ...(!s.hired && { action: 'hire' as const }) } : !s.works && ready ? { fix: 'Take them out of the cooler and over to the market' } : {}) };
  const racks: Stop = { id: 'racks', name: 'Hide racks', in: ['Hung up', hung], out: ['Dry', dry], tone: dry && !s.works ? 'stuck' : hung ? 'going' : 'idle',
    text: dry && !s.works ? `${some(dry, 'hide is', 'hides are')} dry` : hung ? `${hung} of ${HOOKS} hooks in use` : 'The racks are empty',
    ...(dry && !s.works ? { fix: 'Take them down and over to the market' } : !hung && furs && !s.works ? { fix: `You have ${some(furs, 'spare hide')} to hang up` } : {}) };
  const c = g.shed, cut = sum(c.in) + Number(!!c.on), done = cutsReady(c), dried = c.rack.filter(isDry).length, up = c.rack.filter(Boolean).length, fetch = calls(g);
  const shed: Stop = { id: 'shed', name: 'Hunting shed', in: ['To cut', cut], out: ['Ready to go', done + dried], tone: (cut && !hunting) || ((done || dried) && !fetch) ? 'stuck' : cut || done || up ? 'going' : 'idle',
    text: cut && !(hunting && (done || dried) && !fetch) ? (hunting ? `${some(cut, 'animal')} for the hunter to cut` : `${some(cut, 'animal')} waiting in the hunting shed`) : done || dried ? (fetch ? `${BUTCHER_NAME} comes by in ${some(Math.max(1, Math.ceil(c.next)), 'hour')}` : `${some(done + dried, 'thing is', 'things are')} ready in the hunting shed`) : up ? `${up} of ${HOOKS} hooks in use` : 'Nothing to cut',
    ...(cut && !hunting ? { fix: 'Cut at the table there, turn a hunt on so the hunter does it, or take them down and carry them to the butcher shop' } : (done || dried) && !fetch ? { fix: 'Take them over to the market' } : {}) };
  const { smoke } = g, pieces = hanging(smoke), out = fireOut(smoke) && !smoke.works, busy = pieces.left > 0;
  const house: Stop = { id: 'smoke', name: SMOKERY.name, in: ['Smoking', pieces.left], out: ['Ready', pieces.done], tone: smoke.works ? (pieces.all ? 'going' : 'wait') : out || (pieces.done && !busy) ? 'stuck' : busy ? 'going' : 'idle',
    text: smoke.works ? (pieces.all ? `${SMOKER_NAME} is tending the fire` : `${SMOKER_NAME} is waiting for something to smoke`) : out ? 'The smokehouse fire is out' : busy ? `${pieces.all} of ${HANGERS} hooks in use` : pieces.done ? `${some(pieces.done, 'smoked thing is', 'smoked things are')} ready` : 'Nothing is smoking',
    ...(smoke.works ? {} : out ? { fix: smoke.wood ? 'Put wood in the firebox' : 'Split some wood at the chopping block', action: 'smoke' as const } : pieces.done && !busy ? { fix: 'Take them down and over to the market', action: 'smoke' as const } : {}) };
  const market: Stop = { id: 'market', name: 'Farm market', in: ['On you', onYou], out: ['For sale', here], tone: onYou ? 'stuck' : held.length ? 'wait' : here ? 'going' : 'idle',
    text: onYou ? `You are carrying ${some(onYou, 'thing')} to sell` : held.length ? `You are holding back ${nameOf(held[0])}${held.length > 1 ? ` and ${held.length - 1} more` : ''}` : here ? 'Selling' : 'Nothing from this line to sell',
    ...(onYou && { fix: g.clerk.works ? 'Hand them to the store worker' : 'Put them out in the Meat, Smoked and Hides sections' }) };

  const stops = [woods, ...(has(g, 'hunting') ? [shed] : []), shop, racks, house, market], stuck = [market, house, shop, racks, ...(has(g, 'hunting') ? [shed] : []), woods].find((q) => q.tone === 'stuck'); // the far end first, so goods move out before more come in
  const next = stuck ? { at: stuck.id, tone: 'stuck' as const, title: stuck.text, detail: `${stuck.fix}.`, action: stuck.action }
    : !hunting && !waiting && !done && !up && !his && !pieces.all ? { tone: 'wait' as const, title: 'Nothing is coming in', detail: `${woods.fix}.`, action: woods.action }
    : { tone: 'going' as const, title: 'Everything is moving', detail: s.works ? 'This line is running without you.' : 'Nothing is stuck right now.' };

  const made = (f: FoodId) => { const raw = KINDS.find((q) => RAW[q] === f), cured = KINDS.find((q) => DRIED[q] === f); return raw || cured ? 0 : s.made[f as (typeof CUT_IDS)[number]] + c.made[f as (typeof CUT_IDS)[number]]; }, smoked = (f: SmokedId) => row(f, nameOf(f), [f], smoke.made[f]);
  const row = (id: string, name: string, ids: FoodId[], n: number): Line => { const sold = ids.reduce((a, f) => a + k.sold[f], 0); return { id, name, made: n, here: ids.reduce((a, f) => a + k.out[f], 0), sold, earned: ids.reduce((a, f) => a + k.sold[f] * FOOD[f].price, 0) }; };
  const lines = [...CUT_IDS.map((c) => row(c, nameOf(c), [c], made(c))), ...SMOKED.map(smoked), row('raw', 'raw hides', Object.values(RAW), s.made.hide + c.made.hide), row('dried', 'dried hides', Object.values(DRIED), s.cured + c.cured)].filter((l) => l.made || l.here || l.sold);
  return { next, stops, lines, saved: [['Bones', s.out.bones + c.out.bones], ['Fat', s.out.fat + c.out.fat]], used: sum(s.used) + sum(c.used), sold: lines.reduce((a, l) => a + l.sold, 0), earned: lines.reduce((a, l) => a + l.earned, 0) };
}
