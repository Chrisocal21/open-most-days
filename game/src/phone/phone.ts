/** The phone in your hand: the time and your cash along the top, a home screen of apps, and one app open at a time. It holds no farm rules: what each app shows comes from apps.ts, and what needs you from home.ts. */
import { APPS, dollars, dots, nextUp, type AppId, type Note } from './home';
import { ICONS } from './icons';
import { RATES, rateLabel, rateName, type Pace } from '../farm/time';

/** An app is a page you fill in, or something that takes the phone's place, such as the big map. */
export type App = { page(into: HTMLElement): { fill(): void } } | { launch(): void };
export type Phone = { readonly open: boolean; show(): void; hide(): void; go(app: AppId): void; fill(): void };

export const make = <K extends keyof HTMLElementTagNameMap>(tag: K, into: Element, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; into.append(e); return e; };
export const set = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; };
export const button = (into: Element, cls: string, text: string, press: () => void) => { const b = make('button', into, cls, text); b.type = 'button'; b.addEventListener('click', press); return b; };

export function createPhone(dialog: HTMLDialogElement, now: { time(): string; cash(): number; box(): number; notes(): Note[]; pace: Pace }, apps: Record<AppId, App>, closed: () => void): Phone {
  const screen = make('div', dialog, 'screen'), top = make('div', screen, 'status'), time = make('span', top), cash = make('span', top);
  dialog.tabIndex = -1; // so opening it does not light up a button

  const home = make('div', screen, 'home'), clock = make('h2', home), purse = make('p', home), speeds = make('div', home, 'speeds'), next = make('div', home, 'next'), words = make('span', next), title = make('b', words), detail = make('small', words);
  speeds.setAttribute('role', 'group'); speeds.setAttribute('aria-label', 'How fast time goes');
  const rates = RATES.map((rate) => { const b = button(speeds, '', rateLabel(rate), () => { now.pace.to(rate); fill(); }); b.setAttribute('aria-label', rateName(rate)); return { rate, b }; });
  let leads: AppId | undefined;
  const open = button(next, '', 'Open', () => { if (leads) go(leads); }), grid = make('div', home, 'apps');
  const view = make('div', screen, 'app'), head = make('div', view, 'head'), back = button(head, 'back', 'Home', () => toHome()), name = make('h2', head), body = make('div', view, 'body');
  name.tabIndex = -1; back.setAttribute('aria-label', 'Back to the home screen');

  const icons = APPS.map(({ id, name: called }) => {
    const b = button(grid, 'icon', '', () => go(id)), tile = make('i', b), dot = make('em', b);
    b.dataset.app = id; tile.innerHTML = ICONS[id]; make('span', b, '', called); dot.hidden = true;
    return { id, called, b, dot };
  });
  const pages = new Map<AppId, { box: HTMLElement; fill(): void }>();
  for (const { id } of APPS) { const app = apps[id]; if ('page' in app) { const box = make('section', body); box.hidden = true; box.dataset.app = id; pages.set(id, { box, fill: app.page(box).fill }); } }
  button(dialog, 'away', 'Put it away', () => dialog.close());

  let on: AppId | null = null;
  const show = (id: AppId | null) => { on = id; home.hidden = id !== null; view.hidden = id === null; for (const [k, p] of pages) p.box.hidden = k !== id; body.scrollTop = 0; fill(); };
  const toHome = () => { const was = on; show(null); icons.find((i) => i.id === was)?.b.focus(); };
  function go(id: AppId) {
    const app = apps[id];
    if ('launch' in app) { dialog.close(); app.launch(); return; }
    set(name, APPS.find((a) => a.id === id)!.name); show(id); name.focus();
  }
  function fill() {
    const t = now.time();
    set(time, on ? t : ''); set(cash, on ? dollars(now.cash()) : ''); // the home screen has both, bigger
    if (on) { pages.get(on)!.fill(); return; }
    const all = now.notes(), up = nextUp(all), marked = dots(all), box = now.box();
    set(clock, t); set(purse, `${dollars(now.cash())} on you${box ? `, ${dollars(box)} in the cash box` : ''}`);
    for (const { rate, b } of rates) b.setAttribute('aria-pressed', `${rate === now.pace.rate}`);
    set(title, up.title); set(detail, up.detail); next.dataset.tone = up.tone; leads = up.app; open.hidden = !leads;
    for (const { id, called, b, dot } of icons) { dot.hidden = !marked.has(id); b.setAttribute('aria-label', marked.has(id) ? `${called}, needs you` : called); }
  }
  dialog.addEventListener('click', (e) => { if (e.target === dialog && e.detail) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); } }); // a click beside it puts it away
  dialog.addEventListener('close', closed);
  return { get open() { return dialog.open; }, show() { show(null); dialog.showModal(); dialog.focus(); }, hide() { if (dialog.open) dialog.close(); }, go, fill };
}
