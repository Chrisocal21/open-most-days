/** Draws the Supply Line page from supplyLine.ts into any box on the page, so it can move to a phone or a computer later. The status dots and the "next step" bar follow Chris's FieldKit. */
import { BUTCHERY, BUTCHER_NAME } from './butcher';
import type { Garden } from './garden';
import { hire } from './supply';
import { supplyLine, type Action, type Stop } from './supplyLine';

const PILL: Record<Stop['tone'], string> = { going: 'Working', idle: 'Quiet', wait: 'Waiting', stuck: 'Needs you' };
const money = (n: number) => `$${n.toLocaleString('en-US')}`, num = (n: number) => n.toLocaleString('en-US');

export function createSupplyPage(into: Element, garden: Garden, did: { changed(): void; go(app: 'hunter' | 'smoke'): void }): { fill(): void } {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, box: Element, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; box.append(e); return e; };
  const set = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; }, tone = (e: HTMLElement, t: string) => { if (e.dataset.tone !== t) e.dataset.tone = t; };
  into.classList.add('supply');
  const act = (a: Action | undefined) => { if (a === 'hunter' || a === 'smoke') did.go(a); else if (a === 'hire' && hire(BUTCHERY, garden.butcher, garden.stand)) did.changed(); fill(); };
  const words: Record<Action, string> = { hire: `Hire ${BUTCHER_NAME}, ${money(BUTCHERY.fee)}`, hunter: 'Hunter jobs', smoke: 'Smokehouse' };

  const next = make('div', into, 'next'), nextWords = make('span', next), title = make('b', nextWords), detail = make('small', nextWords), go = make('button', next);
  let action: Action | undefined;
  go.type = 'button'; go.addEventListener('click', () => act(action));

  const flow = make('ol', into, 'flow'), stop = () => {
    const li = make('li', flow), head = make('div', li, 'head'), name = make('b', head), pill = make('i', head), text = make('small', li), counts = make('div', li, 'counts');
    const count = () => { const c = make('span', counts), n = make('b', c); return { n, name: make('em', c) }; };
    return { li, name, pill, text, a: count(), b: count() };
  };
  let stops: ReturnType<typeof stop>[] = [];

  const post = make('label', into), postWords = make('span', post); make('b', postWords, '', `${BUTCHER_NAME} works at the butcher shop`);
  const postText = make('small', postWords), tick = make('input', post), take = make('button', post);
  tick.type = 'checkbox'; tick.setAttribute('role', 'switch'); take.type = 'button';
  tick.addEventListener('change', () => { garden.butcher.works = tick.checked; did.changed(); fill(); });
  take.addEventListener('click', () => act('hire'));

  const total = make('p', into, 'small'), table = make('table', into), top = make('tr', make('thead', table)), body = make('tbody', table);
  for (const h of ['', 'Made', 'For sale', 'Sold', 'Earned']) make('th', top, '', h);
  const rows = new Map<string, HTMLElement[]>(), saved = make('p', into, 'small');

  function fill() {
    const s = supplyLine(garden), { butcher, stand } = garden, poor = stand.cash < BUTCHERY.fee;
    set(title, s.next.title); set(detail, s.next.detail); tone(next, s.next.tone);
    action = s.next.action === 'hire' && poor ? undefined : s.next.action;
    go.hidden = !action; if (action) set(go, words[action]);
    if (stops.length !== s.stops.length) { flow.replaceChildren(); stops = s.stops.map(stop); } // a new place joined the line
    s.stops.forEach((q, i) => { const e = stops[i]; tone(e.li, q.tone); set(e.name, q.name); set(e.pill, PILL[q.tone]); set(e.text, q.text); set(e.a.n, num(q.in[1])); set(e.a.name, q.in[0]); set(e.b.n, num(q.out[1])); set(e.b.name, q.out[0]); });
    tick.hidden = !butcher.hired; take.hidden = butcher.hired; tick.checked = butcher.works;
    set(take, `Hire, ${money(BUTCHERY.fee)}`); take.disabled = poor;
    set(postText, butcher.works ? 'He cuts everything, carries it to the market and keeps the hide racks full' : butcher.hired ? 'Turned off. You cut and carry it yourself' : `You pay him once. He cuts and carries everything for you${poor ? `. You have ${money(stand.cash)} on you` : ''}`);
    set(total, s.used || s.lines.length ? `${num(s.used)} animal${s.used === 1 ? '' : 's'} cut, ${num(s.sold)} thing${s.sold === 1 ? '' : 's'} sold, ${money(s.earned)} earned.` : 'Nothing has come through yet. Hang an animal on the rail in the butcher shop, past the grill.');
    table.hidden = !s.lines.length;
    for (const l of s.lines) {
      let cells = rows.get(l.id);
      if (!cells) { const tr = make('tr', body); cells = [make('th', tr), ...[0, 1, 2, 3].map(() => make('td', tr))]; rows.set(l.id, cells); }
      [l.name[0].toUpperCase() + l.name.slice(1), num(l.made), num(l.here), num(l.sold), money(l.earned)].forEach((t, i) => set(cells![i], t));
    }
    set(saved, `Saved for later businesses: ${s.saved.map(([n, k]) => `${n.toLowerCase()} ${num(k)}`).join(', ')}.`);
  }
  return { fill };
}
