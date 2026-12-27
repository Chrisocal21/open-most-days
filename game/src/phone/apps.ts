/** The farm's own apps: the farmhand and the store worker, the supply line, the hunter, clothes and furs, money and the weather. They only show and switch things; the rules are in src/farm. */
import { KINDS, NATURE, type Kind } from '../animals/kinds';
import { CLERK_NAME } from '../farm/clerk';
import type { Farmhand } from '../farm/farmhand';
import { total } from '../farm/garden';
import type { Gardening } from '../farm/gardening';
import { CLOTHES, GARMENTS, HUNT_JOBS, SPARE, lacking, make as sew, named, wear, type HuntJob } from '../farm/hunt';
import type { Hunter } from '../farm/hunter';
import { sellFur } from '../farm/market';
import { JOBS, needs, report, type Job } from '../farm/needs';
import { HELP } from '../farm/stand';
import { sum } from '../farm/supply';
import { createSupplyPage } from '../farm/supplyPage';
import { SUNRISE, SUNSET, clockText, dollars, sales, weather, type AppId } from './home';
import { MOON, SUN } from './icons';
import { button, make, set, type App } from './phone';

const NAMES: Record<Job, string> = { dig: 'Dig beds', plow: 'Plow the field', plant: 'Plant tomatoes', corn: 'Plant corn', carrot: 'Plant carrots', potato: 'Plant potatoes', onion: 'Plant onions', lettuce: 'Plant lettuce', strawberry: 'Plant strawberries', water: 'Water', pick: 'Pick what is ripe', stand: 'Run the stand', cook: 'Cook meals' };
const HUNTS: Record<HuntJob, string> = { deer: 'Hunt deer', rabbit: 'Hunt rabbits', boar: 'Hunt boar', sell: 'Sell spare furs' };
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

/** A row with a switch, or with a button. */
const toggle = (into: Element, title: string, flip: (on: boolean) => void) => { const row = make('label', into, 'line'), words = make('span', row), need = (make('b', words, '', title), make('small', words)), tick = make('input', row); tick.type = 'checkbox'; tick.setAttribute('role', 'switch'); tick.addEventListener('change', () => flip(tick.checked)); return { row, need, tick }; };
const item = (into: Element, title: string, press: () => void) => { const row = make('div', into, 'line'), words = make('span', row), need = (make('b', words, '', title), make('small', words)); return { need, press: button(row, '', '', press) }; };
/** A strip of numbers. */
const numbers = (into: Element, names: string[]) => { const box = make('div', into, 'sum'), all = names.map((n) => { const c = make('div', box), b = make('b', c); c.append(n); return b; }); return (...now: string[]) => now.forEach((t, i) => set(all[i], t)); };

export type FarmApps = { gardening: Gardening; hand: Farmhand; hunter(): Hunter | null; sky(): { hours: number; wind: Parameters<typeof weather>[1] }; go(app: AppId): void; openMap(): void };
export function farmApps({ gardening, hand, hunter, sky, go, openMap }: FarmApps): Record<AppId, App> {
  const { garden } = gardening;
  return {
    jobs: { page(into) {
      const count = numbers(into, ['Plants', 'Ripe', 'Dry']), did = () => { gardening.changed(); fill(); };
      const clerk = toggle(into, `${CLERK_NAME} works at the market`, (on) => { garden.clerk.works = on; did(); });
      make('h3', into, '', 'The farmhand');
      const saying = make('p', into, 'small'), both = make('div', into, 'row'), all = (on: boolean) => { for (const j of JOBS) garden.hand.jobs[j] = on; did(); };
      button(both, '', 'Do everything', () => all(true)); button(both, '', 'Stop all', () => all(false));
      const rows = JOBS.map((job) => ({ job, ...toggle(into, NAMES[job], (on) => { garden.hand.jobs[job] = on; did(); }) }));
      function fill() {
        const n = needs(garden), r = report(garden, n), { jobs } = garden.hand;
        count(`${n.planted}`, `${total(n.count)}`, `${n.dry.length}`);
        for (const { job, row, need, tick } of rows) { set(need, r[job].text); tick.checked = jobs[job]; row.classList.toggle('wants', r[job].wants && !jobs[job]); row.classList.toggle('now', hand.job === job); }
        set(clerk.need, garden.clerk.works ? `Everything sells ${Math.round((HELP - 1) * 100)}% faster. Hand him what you carry and he gives you the cash` : 'Turned off. The market still sells by itself');
        clerk.tick.checked = garden.clerk.works;
        set(saying, `Right now: ${JOBS.some((j) => jobs[j]) || hand.job ? hand.doing : 'waiting for a job. Turn one on below.'}`);
      }
      return { fill };
    } },
    supply: { page: (into) => createSupplyPage(into, garden, { changed: () => gardening.changed(), toHunter: () => go('hunter') }) },
    hunter: { page(into) {
      const says = make('p', into, 'small'), rows = HUNT_JOBS.map((job) => ({ job, ...toggle(into, HUNTS[job], (on) => { garden.hunt.hunter.jobs[job] = on; gardening.changed(); fill(); }) }));
      make('p', into, 'small', 'He camps at the edge of the woods behind the garden. He carries what he shoots to the butcher shop, past the grill.');
      function fill() {
        const { furs, hunter: { jobs, game } } = garden.hunt, man = hunter();
        for (const { job, row, need, tick } of rows) {
          const n = job === 'sell' ? KINDS.reduce((a, k) => a + Math.max(0, furs[k] - SPARE), 0) : man?.about(job) ?? 0;
          set(need, job === 'sell' ? `Keeps ${SPARE} of each for clothes${n ? `. ${n} to sell on his next trip` : ''}` : n ? `${n} in the woods behind the farm` : 'None about just now. They come back');
          tick.checked = jobs[job]; row.classList.toggle('now', job !== 'sell' && man?.hunting === job);
        }
        set(says, `Right now: ${man?.doing ?? 'not here yet'}${sum(game) ? `. ${named(game)} on his back` : ''}`);
      }
      return { fill };
    } },
    clothes: { page(into) {
      const { hunt } = garden, many = (k: Kind, n: number) => `${n} ${NATURE[k].fur}${n === 1 ? '' : 's'}`, did = () => { gardening.changed(); fill(); };
      const clothes = GARMENTS.map((g) => ({ g, ...item(into, CLOTHES[g].name, () => { if (hunt.made.includes(g)) wear(hunt, g, !hunt.wear.includes(g)); else sew(hunt, g); did(); }) }));
      make('h3', into, '', 'Furs');
      const furs = KINDS.map((k) => ({ k, ...item(into, cap(`${NATURE[k].fur}s`), () => { sellFur(garden, k); did(); }) }));
      make('p', into, 'small', 'Dried on the racks by the butcher shop, they sell for twice as much at the market.');
      function fill() {
        for (const { k, need, press } of furs) { set(need, `You have ${hunt.furs[k]}`); set(press, `Sell one, $${NATURE[k].price}`); press.disabled = !hunt.furs[k]; }
        for (const { g, need, press } of clothes) {
          const c = CLOTHES[g], made = hunt.made.includes(g);
          set(need, made ? c.about : `${c.about}. Takes ${KINDS.filter((k) => c.needs[k]).map((k) => many(k, c.needs[k]!)).join(' and ')}`);
          set(press, made ? (hunt.wear.includes(g) ? 'Take off' : 'Put on') : 'Make it'); press.disabled = !made && lacking(hunt, g).length > 0;
        }
      }
      return { fill };
    } },
    money: { page(into) {
      const count = numbers(into, ['On you', 'In the box', 'Earned in all']), out = make('p', into, 'small'), none = make('p', into, 'small', 'Nothing has sold yet. Put something out at the market.'), list = make('div', into, 'sold'), rows = new Map<string, { row: HTMLElement; name: Element; note: Element; bar: HTMLElement }>();
      function fill() {
        const s = sales(garden);
        count(dollars(s.cash), dollars(s.box), dollars(s.earned));
        set(out, s.out ? `${s.out.toLocaleString('en-US')} thing${s.out === 1 ? '' : 's'} out for sale now, worth ${dollars(s.worth)}.` : 'Nothing is out for sale right now.');
        none.hidden = s.lines.length > 0;
        s.lines.forEach((l, i) => {
          let r = rows.get(l.id);
          if (!r) { const row = make('div', list), words = make('span', row); r = { row, name: make('b', words, '', cap(l.name)), note: make('small', words), bar: make('i', row) }; rows.set(l.id, r); }
          if (list.children[i] !== r.row) list.insertBefore(r.row, list.children[i] ?? null); // best earner first
          set(r.note, `${l.sold.toLocaleString('en-US')} sold, ${dollars(l.earned)}`); r.bar.style.width = `${(100 * l.earned) / s.lines[0].earned}%`;
        });
      }
      return { fill };
    } },
    map: { launch: openMap },
    weather: { page(into) {
      const big = make('div', into, 'sky'), picture = make('i', big), time = make('b', big), what = make('span', big), rows = ['Next', 'Sunrise', 'Sunset', 'Wind', 'Moon'].map((n) => { const row = make('div', into, 'line fact'); make('b', row, '', n); return make('span', row); }), tip = make('p', into, 'small');
      let up: boolean | null = null;
      return { fill() {
        const { hours, wind } = sky(), w = weather(hours, wind);
        if (up !== w.day) { up = w.day; picture.innerHTML = up ? SUN : MOON; big.classList.toggle('night', !up); } set(time, clockText(hours)); set(what, w.sky); set(tip, w.tip);
        [w.sun, clockText(SUNRISE), clockText(SUNSET), w.wind, w.moon].forEach((t, i) => set(rows[i], t));
      } };
    } },
  };
}
