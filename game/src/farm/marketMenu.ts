/** The market's menu: a tab for each section, a row for each thing in it. Made from SECTIONS, so whatever is added there shows up here. */
import type { Gardening } from './gardening';
import { SECTIONS, carriable, inStock, nameOf, onYou, priceOf, putOut, roomFor, selling, soldOf, setSelling, takeBack, type ProductId, type Section } from './market';
import { collect } from './stand';

/** The most one press of Take gives you. */
const HANDFUL = 10;
export type MarketMenu = { readonly open: boolean; show(s: Section): void; hide(): void; fill(): void };

export function createMarketMenu(menu: HTMLDialogElement, gardening: Gardening, closed: () => void): MarketMenu {
  const { garden, sounds } = gardening, tabs = menu.querySelector('.tabs')!, pages = menu.querySelector('.goods')!, till = menu.querySelector<HTMLButtonElement>('.till')!, box = menu.querySelector('.box')!;
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, into: Element, text = '') => { const e = document.createElement(tag); e.textContent = text; into.append(e); return e; };
  const set = (e: Element, t: string) => { if (e.textContent !== t) e.textContent = t; }, cap = (t: string) => t[0].toUpperCase() + t.slice(1);
  const rows: { id: ProductId; about: Element; add: HTMLButtonElement; take: HTMLButtonElement; tick: HTMLInputElement }[] = [];
  const did = (rate: number) => { sounds.play('pick', 0.6, rate); gardening.changed(); fill(); };
  const sheets = SECTIONS.map((s) => {
    const tab = make('button', tabs, s.name), page = make('div', pages);
    tab.type = 'button'; tab.setAttribute('role', 'tab'); tab.addEventListener('click', () => open(s));
    for (const id of s.products) {
      const row = make('div', page), words = make('span', row), press = (act: () => number, rate: number) => { const b = make('button', row); b.type = 'button'; b.addEventListener('click', () => { if (act()) did(rate); }); return b; };
      row.className = 'item';
      make('b', words, `${cap(nameOf(id))}, $${priceOf(id)}`);
      const about = make('small', words), add = press(() => putOut(garden, id), 1.2), take = press(() => takeBack(garden, id, HANDFUL), 0.9), sell = make('label', row, 'Sell'), tick = make('input', sell);
      tick.type = 'checkbox'; tick.setAttribute('role', 'switch'); tick.setAttribute('aria-label', `Sell ${nameOf(id)}`);
      tick.addEventListener('change', () => { setSelling(garden, id, tick.checked); gardening.changed(); fill(); });
      add.hidden = take.hidden = !carriable(id);
      rows.push({ id, about, add, take, tick });
    }
    return { s, tab, page };
  });
  const open = (s: Section) => { for (const o of sheets) { o.tab.setAttribute('aria-selected', String(o.s === s)); o.page.hidden = o.s !== s; } fill(); };
  function fill() {
    for (const { id, about, add, take, tick } of rows) {
      const n = inStock(garden, id), mine = onYou(garden, id), on = selling(garden, id), back = Math.min(HANDFUL, n, roomFor(garden, id));
      set(about, `${n.toLocaleString('en-US')} here${mine ? `, ${mine} on you` : ''}${carriable(id) ? '' : `, ${soldOf(garden, id).toLocaleString('en-US')} sold. Comes straight from the kitchen`}${on ? '' : '. Not for sale'}`);
      set(add, mine ? `Put out ${mine}` : 'Put out'); add.disabled = !mine;
      set(take, back ? `Take ${back}` : 'Take'); take.disabled = !back;
      tick.checked = on;
    }
    const { box: cash } = garden.stand;
    set(box, cash ? `$${cash.toLocaleString('en-US')} in the cash box` : 'The cash box is empty'); till.disabled = !cash;
  }
  till.addEventListener('click', () => { if (collect(garden.stand)) did(1.5); });
  menu.addEventListener('close', closed);
  return {
    get open() { return menu.open; },
    show(s) { open(s); menu.showModal(); document.exitPointerLock(); },
    hide() { if (menu.open) menu.close(); },
    fill,
  };
}
