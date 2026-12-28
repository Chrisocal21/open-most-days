/** The farm's own apps: the crew, the home base, the supply line, the hunter, clothes and furs, money and the weather. They only show and switch things; the rules are in src/farm. */
import { KINDS, NATURE, type Kind } from '../animals/kinds';
import { BUILDS, BUILD_IDS, has, raise, type BuildId } from '../farm/base';
import { PLOTS, PLOT_IDS, owns } from '../farm/property';
import { BRIDGE, begun, bridgeHours, mended } from '../farm/bridge';
import { hoursLeft, placeable, started, upTo } from '../farm/blueprint';
import type { Fisher } from '../farm/fisher';
import { FISHES_WELL, FISH_JOBS, caught, stacked, type FishJob, type FisherId } from '../farm/fishers';
import { onIce } from '../farm/fishShed';
import { BUTCHERY, BUTCHER_NAME, cutsReady } from '../farm/butcher';
import { EXTRAS, BEDS, MATES, freeBeds, hireOf, isFisher, isHunter, type HireId } from '../farm/cast';
import { CLERK_NAME } from '../farm/clerk';
import { FEEDER_HOLDS, NESTS_HOLD, feedLeft } from '../farm/coop';
import type { Farmhand } from '../farm/farmhand';
import { TUNES, TUNE_IDS, nextTune, tune, tuned } from '../farm/garage';
import { CROP_NAME, total } from '../farm/garden';
import type { Gardening } from '../farm/gardening';
import { CLOTHES, GARMENTS, HUNT_JOBS, SPARE, lacking, make as sew, named, wear, type HuntJob, type HuntWork, type HunterId } from '../farm/hunt';
import { calls } from '../farm/huntShed';
import type { Hunter } from '../farm/hunter';
import { FOOD, SMOKABLE, SMOKES } from '../farm/kitchen';
import { inStock, nameOf, sellFur } from '../farm/market';
import { JOBS, MATE_IDS, kitchenReport, needs, report, workers, type Job, type MateId, type Worker } from '../farm/needs';
import { STRIPS } from '../farm/field';
import { SMOKERY, SMOKER_NAME, bagged, fireOut, hanging } from '../farm/smokehouse';
import { CRATE_HOLDS, ROWS, crateValue, crated } from '../farm/hydro';
import { PEOPLE, hello, hirePerson, needsBed, putToWork, roster, type PersonId } from '../farm/roster';
import { SILO_HOLDS, market, offer, sellCorn } from '../farm/silos';
import { HELP } from '../farm/stand';
import { CRATEFUL, KEPT, STORAGE_HOLDS, crateMoney, held, waiting } from '../farm/storage';
import { hire, sum } from '../farm/supply';
import { createSupplyPage } from '../farm/supplyPage';
import { SUNRISE, SUNSET, clockText, dollars, sales, weather, type AppId } from './home';
import { MOON, SUN } from './icons';
import { button, make, set, type App } from './phone';

const NAMES: Record<Job, string> = { dig: 'Dig beds', plow: 'Plow the field', plant: 'Plant tomatoes', corn: 'Plant corn', carrot: 'Plant carrots', potato: 'Plant potatoes', onion: 'Plant onions', lettuce: 'Plant lettuce', strawberry: 'Plant strawberries', water: 'Water', harvest: 'Harvest the field', pick: 'Pick what is ripe', stand: 'Run the stand', pack: 'Pack crates', hens: 'Look after the hens' };
const HUNTS: Record<HuntJob, string> = { deer: 'Hunt deer', rabbit: 'Hunt rabbits', boar: 'Hunt boar', sell: 'Sell spare furs' };
const FISHES: Record<FishJob, string> = { fish: 'Fish the river', clean: 'Clean fish at the fishing shed' };
/** Ears in one lot for the grain buyer. */
const LOT = 1000;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

/** A row with a switch, or with a button. */
const toggle = (into: Element, title: string, flip: (on: boolean) => void) => { const row = make('label', into, 'line'), words = make('span', row), need = (make('b', words, '', title), make('small', words)), tick = make('input', row); tick.type = 'checkbox'; tick.setAttribute('role', 'switch'); tick.addEventListener('change', () => flip(tick.checked)); return { row, need, tick }; };
const item = (into: Element, title: string, press: () => void) => { const row = make('div', into, 'line'), words = make('span', row), need = (make('b', words, '', title), make('small', words)); return { need, press: button(row, '', '', press) }; };
/** A round badge with somebody's first letter, each in their own colour. */
const face = (into: Element, name: string) => { const i = make('i', into, 'face', name[0]); i.setAttribute('aria-hidden', 'true'); i.style.setProperty('--hue', `${(name.charCodeAt(0) * 47 + name.length * 83) % 360}`); return i; };
/** The top of somebody's page: they pick up and say hello. */
const call = (into: Element) => { const box = make('div', into, 'call'), i = face(box, ' '), words = make('span', box), work = make('small', words), line = make('b', words); return { box, says(name: string, job: string, hi: string) { set(i, name[0]); i.style.setProperty('--hue', `${(name.charCodeAt(0) * 47 + name.length * 83) % 360}`); set(work, job); set(line, `"${hi}"`); } }; };
/** A strip of numbers. */
const numbers = (into: Element, names: string[]) => { const box = make('div', into, 'sum'), all = names.map((n) => { const c = make('div', box), b = make('b', c); c.append(n); return b; }); return (...now: string[]) => now.forEach((t, i) => set(all[i], t)); };

export type FarmApps = { /** What Hal is doing. */ keeper(): string; gardening: Gardening; hand: Farmhand; mates: Map<MateId, Farmhand>; hunter(): Hunter | null; hunters(): Map<HunterId, Hunter>; fishers(): Map<FisherId, Fisher>; sky(): { hours: number; wind: Parameters<typeof weather>[1] }; go(app: AppId): void; openMap(): void; /** Puts the phone away and takes up the blueprint of a building you place yourself. */ place(id: BuildId): void };
export function farmApps({ keeper, gardening, hand, mates, hunter, hunters, fishers, sky, go, openMap, place }: FarmApps): Record<AppId, App> {
  const { garden } = gardening;
  /** One switch for each farmhand you have, for a job that belongs to a building. Returns what brings them up to date. */
  const crewToggles = (into: Element, does: string, job: Job, did: () => void) => {
    const rows = [{ name: 'Eli', who: () => garden.hand as Worker, here: () => true }, ...MATE_IDS.map((id) => ({ name: MATES[id].name.split(' ')[0], who: () => garden.mates[id] as Worker, here: () => garden.mates[id].hired }))].map((p) => ({ ...p, ...toggle(into, `${p.name} ${does}`, (on) => { p.who().jobs[job] = on; did(); }) }));
    return (yes: string, no: string) => { for (const { row, need, tick, who, here } of rows) { const on = who().jobs[job]; row.hidden = !here(); tick.checked = on; set(need, on ? yes : no); } };
  };
  /** A hunter's page: what they hunt, what they are doing and where they take it. */
  const huntPage = (into: Element, work: () => HuntWork, him: () => Hunter | null | undefined, them: string) => {
    const says = make('p', into, 'small'), rows = HUNT_JOBS.map((job) => ({ job, ...toggle(into, HUNTS[job], (on) => { work().jobs[job] = on; gardening.changed(); fill(); }) }));
    const where = make('p', into, 'small');
    make('p', into, 'small', 'Bears are left to you. Two live deep in the Big Woods, north of the creek. You will hear one before you see it. If it stands up and growls, back away. It takes three full draws of the bow.');
    function fill() {
      const { furs } = garden.hunt, { jobs, game } = work(), man = him();
      for (const { job, row, need, tick } of rows) {
        const n = job === 'sell' ? KINDS.reduce((a, k) => a + Math.max(0, furs[k] - SPARE), 0) : man?.about(job) ?? 0;
        set(need, job === 'sell' ? `Keeps ${SPARE} of each for clothes${n ? `. ${n} to sell on the next trip` : ''}` : n ? `${n} in the woods behind the farm` : 'None about just now. They come back');
        tick.checked = jobs[job]; row.classList.toggle('now', job !== 'sell' && man?.hunting === job);
      }
      set(where, `${them} waits at the camp at the edge of the woods, behind the garden. ${!has(garden, 'hunting') ? 'What is shot goes to the butcher shop, on the highway east of your drive. Build the hunting shed and it goes there instead.' : `What is shot goes to your hunting shed, and is skinned and cut there. ${calls(garden) ? 'Walt comes by for the cuts and the dry hides.' : 'The cuts and dry hides wait there for you, until Walt the butcher is hired and working.'}`}`);
      set(says, `Right now: ${man?.doing ?? 'on the way over'}${sum(game) ? `. Carrying ${named(game)}` : ''}`);
    }
    return { fill };
  };
  /** A fisher's page: whether they fish, whether they clean, and what is in the basket. */
  const fishPage = (into: Element, id: FisherId, them: string) => {
    const work = () => garden.fishers[id], count = numbers(into, ['Fish in the basket', 'Trays', 'For sale']), says = make('p', into, 'small'), rows = FISH_JOBS.map((job) => ({ job, ...toggle(into, FISHES[job], (on) => { work().jobs[job] = on; gardening.changed(); fill(); }) }));
    make('p', into, 'small', `${them} fishes from the river bank west of the market, and carries every full basket in to sell. Whole fish can be grilled by Hal or smoked by Gus, which pays the most. Fillets sell for half as much again as whole fish.`);
    function fill() {
      const w = work(), shed = has(garden, 'fishing'), ice = onIce(garden.fishShed);
      count(`${caught(w)} of ${FISHES_WELL[id].holds}`, `${stacked(w)}`, `${inStock(garden, 'bluegill') + inStock(garden, 'pike') + inStock(garden, 'bluegillfillet') + inStock(garden, 'pikefillet')}`);
      set(says, `Right now: ${fishers().get(id)?.doing ?? 'On the way over'}`);
      for (const { job, need, tick } of rows) { tick.checked = w.jobs[job]; tick.disabled = job === 'clean' && !shed; set(need, job === 'fish' ? (w.jobs.fish ? `Brings in ${FISHES_WELL[id].holds} at a time` : 'Turned off') : !shed ? 'Buy the fishing shed first, in Property' : w.jobs.clean ? `Cleans every catch and whatever you put on ice${ice ? `. ${ice} on ice now` : ''}` : 'Turned off. The fish are sold whole'); }
    }
    return { fill };
  };
  const apps: Record<AppId, App> = {
    jobs: { page(into, turned) {
      const did = () => { gardening.changed(); fill(); }, crew = () => roster(garden, { farmhand: hand.doing, clerk: keeper(), owen: mates.get('owen')?.doing, tess: mates.get('tess')?.doing, hunter: hunter()?.doing, reed: hunters().get('reed')?.doing, mae: hunters().get('mae')?.doing, earl: fishers().get('earl')?.doing });
      let who: PersonId | null = null;
      const list = make('div', into);
      make('p', list, 'small', 'Call somebody to give them jobs or to hire them. You pay to hire once, and never again.');
      const yours = (make('h3', list, '', 'Work for you'), make('div', list)), hiring = make('h3', list, '', 'For hire'), others = make('div', list);
      const rows = PEOPLE.map(({ id, name, work }) => {
        const row = button(yours, 'line person', '', () => { who = id; turned(); }), words = (face(row, name), make('span', row));
        make('b', words, '', `${name}, ${work.toLowerCase()}`);
        return { row, need: make('small', words), state: make('span', row, 'state') };
      });
      make('h3', list, '', 'Coming later');
      const beds = make('p', list, 'small'); // stand-ins, see cast.ts
      for (const p of EXTRAS.filter((e) => e.yours && !(e.id in MATES))) { const row = make('div', list, 'line'), words = (face(row, p.name), make('span', row)); make('b', words, '', `${p.name}, ${p.work.toLowerCase()}`); make('small', words, '', `${p.yours!.good}. ${dollars(p.yours!.fee)} once, not for hire yet`); }
      /** One page for each, made the first time it is opened. */
      const pages = new Map<PersonId, { box: HTMLElement; fill(): void }>();
      const { box: caller, says: answer } = call(into);
      const page = (id: PersonId) => {
        let p = pages.get(id);
        if (!p) { const box = make('div', into); pages.set(id, (p = { box, fill: PAGES[id](box).fill })); }
        return p;
      };
      const share = (id: 'hunter' | 'smoke') => (box: HTMLElement) => { const app = apps[id]; return 'page' in app ? app.page(box, turned) : { fill() {} }; }; // the same page as their own app
      /** What a farmhand does: the jobs, and which strips of the field are theirs. */
      const farmhand = (box: HTMLElement, me: () => Worker, him: () => Farmhand | undefined) => {
          const count = numbers(box, ['Plants', 'Ripe', 'Dry']), saying = make('p', box, 'small'), both = make('div', box, 'row'), all = (on: boolean) => { for (const j of JOBS) me().jobs[j] = on; did(); };
          button(both, '', 'Do everything', () => all(true)); button(both, '', 'Stop all', () => all(false));
          const rows = JOBS.map((job) => ({ job, ...toggle(box, NAMES[job], (on) => { me().jobs[job] = on; did(); }) }));
          make('h3', box, '', 'Strips of the field');
          const says = make('p', box, 'small'), row = make('div', box, 'row strips'), strips = STRIPS.map((_, i) => button(row, '', `${i + 1}`, () => { me().strips[i] = !me().strips[i]; did(); }));
          return { fill() {
            const n = needs(garden, me()), r = report(garden, n, me()), { jobs } = me(), hand = him(), others = workers(garden).filter((w) => w !== me());
            set(says, `1 is the north end, by the house. ${others.length ? 'Share them out so everybody has some, or let two work the same ones.' : 'Turn some off to keep them for yourself.'}`);
            strips.forEach((b, i) => { b.setAttribute('aria-pressed', `${me().strips[i]}`); b.title = `Strip ${i + 1}${others.some((w) => w.strips[i]) ? ', somebody else works it too' : ''}`; });
            count(`${n.planted}`, `${total(n.count)}`, `${n.dry.length}`);
            for (const { job, row, need, tick } of rows) { set(need, r[job].text); tick.checked = jobs[job]; row.classList.toggle('wants', r[job].wants && !jobs[job]); row.classList.toggle('now', hand?.job === job); }
            set(saying, `Right now: ${JOBS.some((j) => jobs[j]) || hand?.job ? hand?.doing ?? 'On the way over' : 'waiting for a job. Turn one on below.'}`);
          } };
      };
      /** One you hire: first what it costs, then the same page as Eli's. */
      const mate = (id: HireId) => (box: HTMLElement) => {
        const { yours, name } = MATES[id], first = name.split(' ')[0], offer = make('div', box), work = make('div', box), hunts = isHunter(id), fishes = isFisher(id);
        make('p', offer, 'small', fishes ? `${yours!.good}. ${first} fishes the river and brings the catch to the market, starting right away.` : hunts ? `${yours!.good}. ${first} hunts the same woods as Dale, with jobs of their own.` : `${yours!.good}. ${first} does everything Eli does, with a basket and jobs of their own.`);
        const why = make('p', offer, 'small'), take = button(make('div', offer, 'row'), '', `Hire, ${dollars(yours!.fee)}`, () => { if (hirePerson(garden, id)) did(); }), page = isFisher(id) ? fishPage(work, id, first) : isHunter(id) ? huntPage(work, () => garden.hunt.more[id], () => hunters().get(id), first) : farmhand(work, () => garden.mates[id], () => mates.get(id));
        return { fill() {
          const { hired } = hireOf(garden, id), bed = needsBed(garden, id), poor = garden.stand.cash < yours!.fee;
          offer.hidden = hired; work.hidden = !hired; take.disabled = bed || poor;
          set(why, bed ? `${first} needs a bed. Buy the bunkhouse first, in Property.` : poor ? `You pay once. You have ${dollars(garden.stand.cash)} on you.` : 'You pay once, and never again.');
          if (hired) page.fill();
        } };
      };
      const PAGES: Record<PersonId, (box: HTMLElement) => { fill(): void }> = {
        farmhand: (box) => farmhand(box, () => garden.hand, () => hand), owen: mate('owen'), tess: mate('tess'),
        hunter: share('hunter'), reed: mate('reed'), mae: mate('mae'), earl: mate('earl'), smoker: share('smoke'),
        butcher: (box) => {
          const { butcher, stand } = garden, count = numbers(box, ['To cut', 'Cuts ready', 'Cut so far']);
          const man = toggle(box, `${BUTCHER_NAME} works at the butcher shop`, (on) => { putToWork(garden, 'butcher', on); did(); }), take = button(man.row, '', `Hire, ${dollars(BUTCHERY.fee)}`, () => { if (hirePerson(garden, 'butcher')) did(); });
          button(make('div', box, 'row'), '', 'See the supply line', () => go('supply'));
          return { fill() {
            const poor = stand.cash < BUTCHERY.fee;
            count(`${sum(butcher.in) + Number(!!butcher.on)}`, `${cutsReady(butcher)}`, `${sum(butcher.used)}`);
            man.tick.hidden = !butcher.hired; take.hidden = butcher.hired; take.disabled = poor; man.tick.checked = butcher.works;
            set(man.need, butcher.works ? 'He cuts everything, carries it to the market and keeps the hide racks full' : butcher.hired ? 'Turned off. You cut and carry it yourself' : `You pay him once. He cuts and carries everything for you${poor ? `. You have ${dollars(stand.cash)} on you` : ''}`);
          } };
        },
        clerk: (box) => {
          const man = toggle(box, `${CLERK_NAME} works at the market`, (on) => { putToWork(garden, 'clerk', on); did(); }), chef = toggle(box, `${CLERK_NAME} cooks`, (on) => { garden.clerk.cooks = on; did(); });
          return { fill() { set(man.need, garden.clerk.works ? `Everything sells ${Math.round((HELP - 1) * 100)}% faster. Hand him what you carry and he gives you the cash` : 'Turned off. The market still sells by itself'); man.tick.checked = garden.clerk.works; chef.row.hidden = !garden.clerk.works; chef.tick.checked = garden.clerk.cooks; set(chef.need, garden.clerk.cooks ? kitchenReport(garden) : 'Turned off. You can still cook by hand'); } };
        },
      };
      function fill() {
        list.hidden = who !== null;
        set(beds, has(garden, 'bunkhouse') ? `The bunkhouse has ${BEDS.length} beds, and ${freeBeds(garden)} are free. These people are waiting outside it.` : 'They will need a bed. Buy the bunkhouse first, in Property.');
        caller.hidden = !who;
        if (who) { const { name, work } = PEOPLE.find((p) => p.id === who)!; answer(name, work, hello(who, sky().hours)); page(who).fill(); }
        for (const [id, p] of pages) p.box.hidden = id !== who;
        if (who) return;
        crew().forEach((p, i) => {
          const { row, need, state } = rows[i], at = p.hired ? yours : others;
          if (row.parentElement !== at) at.append(row);
          set(need, p.wants ? `${p.now}. ${p.wants} thing${p.wants === 1 ? ' needs' : 's need'} doing and ${p.wants === 1 ? 'is' : 'are'} turned off` : p.now);
          set(state, !p.hired ? dollars(p.fee) : p.on ? 'Working' : 'Resting');
          row.classList.toggle('wants', p.wants > 0); row.classList.toggle('now', p.hired && p.on && !p.wants);
        });
        hiring.hidden = !others.children.length;
      }
      return { fill, inside: () => PEOPLE.find((p) => p.id === who)?.name ?? null, out() { who = null; } };
    } },
    base: { page(root, turned) {
      let open: BuildId | null = null;
      const list = make('div', root), into = make('div', root), about0 = make('p', into), where = make('p', into, 'small'), deal = make('div', into, 'row');
      const buy = button(deal, 'buy', '', () => { if (open && placeable(open)) return place(open); if (open && raise(garden, open)) { gardening.changed(); turned(); } });
      make('p', list, 'small', 'Pick a building to see what it does and to buy it. Paid once. The fishing shed goes where you put it, and builds itself. The others go up right away, on the spot with their sign at Home.');
      const lots = PLOT_IDS.map((id) => ({ id, need: null as unknown as HTMLElement, cost: null as unknown as HTMLElement }));
      const mine = (make('h3', list, '', 'For sale'), make('div', list)), owned = make('h3', list, '', 'Yours'), theirs = make('div', list);
      make('h3', list, '', 'Land'); make('p', list, 'small', 'Walk up to the sign by the road to buy it. Paid once, and yours for good. You can fish and hunt anywhere, also on land that is not yours.');
      for (const l of lots) { const row = make('div', list, 'line'), words = make('span', row); make('b', words, '', PLOTS[l.id].name); l.need = make('small', words); l.cost = make('span', row, 'state'); }
      const span = make('div', list, 'line'), told = make('span', span); make('b', told, '', 'Creek Bridge'); const spanNeed = make('small', told), spanCost = make('span', span, 'state');
      button(make('div', list, 'row'), '', 'See it on the map', () => go('map'));
      const rows = BUILD_IDS.map((id) => { const row = button(mine, 'line person', '', () => { open = id; turned(); }), words = make('span', row); make('b', words, '', BUILDS[id].name); return { id, row, need: make('small', words), cost: make('span', row, 'state') }; });
      const corn = make('div', into); make('h3', corn, '', 'The grain silos');
      const count = numbers(corn, ['Ears in them', 'Price for 100', 'Next price']), says = make('p', corn, 'small'), did = () => { gardening.changed(); fill(); };
      const keep = toggle(corn, 'Keep the corn from the field', (on) => { garden.silos.keep = on; did(); }), sells = make('div', corn, 'row');
      const some = button(sells, '', '', () => { if (sellCorn(garden, LOT)) did(); }), rest = button(sells, '', '', () => { if (sellCorn(garden, SILO_HOLDS)) did(); });
      const shed = make('div', into); make('h3', shed, '', 'The farm storage');
      const crates = numbers(shed, ['Stored', 'Crates packed', 'Crates worth']), about = make('p', shed, 'small'), stores = make('p', shed, 'small');
      const save = toggle(shed, 'Keep vegetables and berries', (on) => { garden.storage.keep = on; did(); }), packers = crewToggles(shed, 'packs crates', 'pack', did);
      function storage() {
        shed.hidden = open !== 'storage' || !has(garden, 'storage');
        if (shed.hidden) return;
        const { storage: s } = garden, h = Math.max(1, Math.ceil(s.next)), all = held(garden);
        crates(all.toLocaleString('en-US'), waiting(garden).toLocaleString('en-US'), dollars(crateMoney(garden)));
        set(about, `The store in town picks up every crate in ${h} hour${h === 1 ? '' : 's'}, and pays you right away. Loose vegetables have to be packed first, ${CRATEFUL} to a crate.`);
        set(stores, all ? `Inside: ${KEPT.filter((c) => s.loose[c]).map((c) => `${s.loose[c].toLocaleString('en-US')} ${CROP_NAME[c][s.loose[c] === 1 ? 0 : 1]}`).join(', ')}.` : `It is empty. It holds ${STORAGE_HOLDS.toLocaleString('en-US')}.`);
        set(save.need, s.keep ? 'What the farmhand picks and harvests goes here. Whoever keeps the stand stocked takes it to the market by the truckload' : 'Turned off. It goes to the market. What is stored stays there'); save.tick.checked = s.keep;
        packers('Packs whenever there is enough for a crate', 'Turned off');
      }
      const glass = make('div', into); make('h3', glass, '', 'The hydroponic house');
      const greens = numbers(glass, ['In the crates', 'Worth', 'Sold so far']), inside = make('p', glass, 'small'), send = toggle(glass, 'The store in town comes for it', (on) => { garden.hydro.send = on; did(); });
      function hydro() {
        glass.hidden = open !== 'hydro' || !has(garden, 'hydro');
        if (glass.hidden) return;
        const { hydro: s } = garden, h = Math.max(1, Math.ceil(s.next)), n = crated(garden);
        greens(`${n} of ${CRATE_HOLDS}`, dollars(crateValue(garden)), dollars(s.earned));
        set(inside, n ? `Packed: ${ROWS.filter((c) => s.crate[c]).map((c) => `${s.crate[c]} ${CROP_NAME[c][s.crate[c] === 1 ? 0 : 1]}`).join(', ')}. Take some yourself at the table by the door.` : 'Nothing is packed yet. What gets ripe is picked for you.');
        set(send.need, s.send ? `It picks up in ${h} hour${h === 1 ? '' : 's'}, and pays you right away` : 'Turned off. It waits in the crates for you'); send.tick.checked = s.send;
      }
      const pen = make('div', into); make('h3', pen, '', 'The chicken coop');
      const eggs = numbers(pen, ['Eggs in the nests', 'Corn left', 'Laid so far']), feeding = make('p', pen, 'small'), tend = crewToggles(pen, 'looks after the hens', 'hens', did);
      function coop() {
        pen.hidden = open !== 'coop' || !has(garden, 'coop');
        if (pen.hidden) return;
        const { coop: s } = garden;
        eggs(`${s.nests} of ${NESTS_HOLD}`, `${feedLeft(s)} of ${FEEDER_HOLDS}`, s.laid.toLocaleString('en-US'));
        set(feeding, !s.meals ? 'The feeder is empty. The hens are fine, but they lay no eggs without corn.' : s.nests >= NESTS_HOLD ? 'The nests are full. Gather the eggs and they will lay some more.' : `The corn is enough for ${s.meals} more egg${s.meals === 1 ? '' : 's'}. An egg sells for $${FOOD.egg.price} at the market.`);
        tend('Brings them corn from the market, and takes the eggs back to sell', 'Turned off');
      }
      const bench = make('div', into); make('h3', bench, '', 'The workbench'); make('p', bench, 'small', 'Better tools, done one after the other. Each lasts for good. You can also do them by hand at the bench.');
      const jobs = TUNE_IDS.map((id) => { const row = make('div', bench, 'line'), words = make('span', row); make('b', words, '', TUNES[id].name); make('small', words, '', `${TUNES[id].about}.`); return { id, cost: make('span', row) }; });
      const better = button(make('div', bench, 'row'), '', '', () => { if (tune(garden)) { did(); } });
      function workbench() {
        bench.hidden = open !== 'garage' || !has(garden, 'garage');
        const next = nextTune(garden);
        for (const { id, cost } of jobs) set(cost, tuned(garden, id) ? 'Done' : dollars(TUNES[id].price));
        better.hidden = !next; if (next) { set(better, `Buy the ${TUNES[next].name.toLowerCase()}, ${dollars(TUNES[next].price)}`); better.disabled = garden.stand.cash < TUNES[next].price; }
      }
      function silos() {
        corn.hidden = open !== 'silos' || !has(garden, 'silos');
        if (corn.hidden) return;
        const { silos: s } = garden, { now, next, left } = market(garden), h = Math.max(1, Math.ceil(left));
        count(s.corn.toLocaleString('en-US'), dollars(now), dollars(next));
        set(says, `The next price comes in ${h} hour${h === 1 ? '' : 's'}. ${next > now ? 'It is going up, so it pays to wait' : next < now ? 'It is going down, so now is better' : 'It stays the same'}. The market pays more for each ear, but sells them one at a time.`);
        set(keep.need, s.keep ? 'The harvest goes into the silos. When they are full it goes to the market' : 'Turned off. The harvest goes to the market. What is in the silos stays there'); keep.tick.checked = s.keep;
        set(some, `Sell ${LOT.toLocaleString('en-US')}, ${dollars(offer(garden, LOT))}`); some.hidden = s.corn <= LOT; set(rest, s.corn ? `Sell all of it, ${dollars(offer(garden, s.corn))}` : 'No corn to sell yet'); rest.disabled = !offer(garden, s.corn);
      }
      function fill() {
        list.hidden = open !== null; into.hidden = open === null;
        if (open) {
          const b = BUILDS[open], up = has(garden, open), short = b.price - garden.stand.cash;
          set(about0, `${b.about}.`); set(where, up ? 'It is yours.' : `${b.where}. ${short > 0 ? `You have ${dollars(garden.stand.cash)} on you, ${dollars(short)} short.` : `You have ${dollars(garden.stand.cash)} on you.`}`);
          deal.hidden = up; set(buy, `Buy it, ${dollars(b.price)}`); buy.disabled = short > 0;
          if (placeable(open)) {
            const mine = started(garden, open), h = Math.max(1, Math.round(hoursLeft(garden, open)));
            if (mine) set(where, up ? 'It is yours. You can move it as often as you like, with everything in it, for nothing.' : `It is going up, ${Math.floor(upTo(garden, open) * 100)}% done. About ${h} hour${h === 1 ? '' : 's'} to go.`);
            deal.hidden = false; set(buy, mine ? 'Move it' : `Choose the spot, ${dollars(b.price)}`); buy.disabled = !mine && short > 0;
          }
        }
        silos(); storage(); hydro(); coop(); workbench();
        for (const { id, row, need, cost } of rows) {
          const b = BUILDS[id], up = started(garden, id), at = up ? theirs : mine, short = b.price - garden.stand.cash;
          if (row.parentElement !== at) at.append(row);
          set(need, up ? `${b.about.split(/[.,:] /)[0]}` : short > 0 ? `${dollars(short)} to go` : 'You can afford it'); set(cost, up ? 'Yours' : dollars(b.price)); row.classList.toggle('now', !up && short <= 0);
        }
        for (const { id, need, cost } of lots) { const p = PLOTS[id], up = owns(garden, id); set(need, `${p.about}. ${up ? p.later : p.where}.`); set(cost, up ? 'Yours' : dollars(p.price)); }
        set(spanNeed, mended(garden) ? 'Open. North Road runs on to the lake and the hunting camp.' : begun(garden) ? `Going up, about ${Math.max(1, Math.round(bridgeHours(garden)))} game hours to go.` : 'Washed out. Mend it to walk or drive to Lake Cabin and Hunting Camp. Pay at the barricade, up North Road.'); set(spanCost, mended(garden) ? 'Open' : begun(garden) ? `${Math.floor(garden.bridge! * 100)}%` : dollars(BRIDGE.price));
        owned.hidden = !theirs.children.length; if (mine.previousElementSibling) (mine.previousElementSibling as HTMLElement).hidden = !mine.children.length;
      }
      return { fill, inside: () => (open ? BUILDS[open].name : null), out() { open = null; } };
    } },
    supply: { page: (into) => createSupplyPage(into, garden, { changed: () => gardening.changed(), go }) },
    smoke: { page(into) {
      const { smoke, stand } = garden, count = numbers(into, ['Smoking', 'Ready', 'Wood split']), says = make('p', into, 'small'), did = () => { gardening.changed(); fill(); };
      const man = toggle(into, `${SMOKER_NAME} works at the smokehouse`, (on) => { smoke.works = on; did(); }), take = button(man.row, '', `Hire, ${dollars(SMOKERY.fee)}`, () => { if (hire(SMOKERY, smoke, stand)) did(); });
      const what = make('h3', into, '', `What ${SMOKER_NAME} smokes`), rows = SMOKABLE.map((f) => ({ f, ...toggle(into, `${cap(nameOf(SMOKES[f]))}, $${FOOD[SMOKES[f]].price}`, (on) => { smoke.skip = smoke.skip.filter((s) => s !== f); if (!on) smoke.skip.push(f); did(); }) }));
      make('p', into, 'small', 'By hand: carry cuts or fish to the smokehouse, on the highway past the butcher shop, hang them up, and put split wood in the firebox. Nothing burns.');
      function fill() {
        const h = hanging(smoke), poor = stand.cash < SMOKERY.fee, m = Math.max(1, Math.ceil(h.next)), bag = bagged(smoke);
        count(`${h.left}`, `${h.done}`, `${smoke.wood}`);
        set(says, `Right now: ${fireOut(smoke) && !smoke.works ? 'the fire is out. Put some wood on it' : h.left ? `the next piece is done in about ${m} hour${m === 1 ? '' : 's'}` : h.done ? 'ready to take down' : 'nothing is smoking'}${bag ? `. You are carrying ${bag} smoked thing${bag === 1 ? '' : 's'} to sell` : ''}.`);
        man.tick.hidden = !smoke.hired; take.hidden = smoke.hired; take.disabled = poor; man.tick.checked = smoke.works;
        set(man.need, smoke.works ? 'He takes meat and fish from the market, smokes it and puts it back out to sell' : smoke.hired ? 'Turned off. You tend it yourself' : `You pay him once. He does all of it, and splits his own wood${poor ? `. You have ${dollars(stand.cash)} on you` : ''}`);
        what.hidden = !smoke.hired;
        for (const { f, row, need, tick } of rows) { row.hidden = !smoke.hired; tick.checked = !smoke.skip.includes(f); const n = inStock(garden, SMOKES[f]); set(need, `From ${nameOf(f)}, $${FOOD[f].price} raw${n ? `. ${n.toLocaleString('en-US')} for sale` : ''}`); }
      }
      return { fill };
    } },
    hunter: { page: (into) => huntPage(into, () => garden.hunt.hunter, hunter, 'Dale') },
    clothes: { page(into) {
      const { hunt } = garden, many = (k: Kind, n: number) => `${n} ${NATURE[k].fur}${n === 1 ? '' : 's'}`, did = () => { gardening.changed(); fill(); };
      const clothes = GARMENTS.map((g) => ({ g, ...item(into, CLOTHES[g].name, () => { if (hunt.made.includes(g)) wear(hunt, g, !hunt.wear.includes(g)); else sew(hunt, g); did(); }) }));
      make('h3', into, '', 'Furs');
      const furs = KINDS.map((k) => ({ k, ...item(into, cap(`${NATURE[k].fur}s`), () => { sellFur(garden, k); did(); }) }));
      make('p', into, 'small', 'Dried on the racks by the butcher shop or the hunting shed, they sell for twice as much at the market.');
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
  return apps;
}
