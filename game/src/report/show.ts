/** What the film puts on screen: the movie bars, the black between places, the captions, the logo, and the card at the end. */
import { LOGO, SHOTS, type Pose } from './film';
import type { Summary } from './recorder';

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const button = (text: string, press: () => void) => { const b = make('button', '', text); b.type = 'button'; b.addEventListener('click', press); return b; };

export type Show = ReturnType<typeof createShow>;
export function createShow(o: { save(): Promise<void>; again(): void }) {
  const stage = make('div'), black = make('div', 'black'), caption = make('div', 'caption'), wait = make('div', 'wait'), logo = make('img', 'logo');
  stage.id = 'film';
  logo.src = `${import.meta.env.BASE_URL}assets/title-logo.webp`;
  logo.alt = 'Open Most Days';
  stage.append(black, make('div', 'bar top'), make('div', 'bar bottom'), caption, logo, wait);
  const card = make('dialog', 'panel'), body = make('div'), row = make('div', 'row');
  card.id = 'result';
  const saver = button('Save report', async () => { saver.disabled = true; try { await o.save(); saver.textContent = 'Saved to your downloads'; } catch (e) { console.error(e); saver.textContent = 'That did not work. Try again'; } saver.disabled = false; });
  row.append(saver, button('Watch again', () => { card.close(); o.again(); }), button('Close', () => card.close()));
  card.append(make('h2', '', 'How it ran'), body, make('p', 'small', 'The report is one text file. It holds the speeds, what this computer is, any errors, and a copy of the farm. It has no name, email or location in it, and nothing is sent anywhere until you send it.'), row);
  document.body.append(stage, card);
  let shot = -1;
  return {
    get up() { return card.open; },
    /** Curtain up, with a word while things get ready. */
    begin(text: string) {
      if (card.open) card.close();
      shot = -1; black.style.opacity = '1'; caption.textContent = ''; wait.textContent = text;
      logo.classList.remove('show');
      document.body.classList.add('filming');
    },
    frame(p: Pose, t: number) {
      wait.textContent = '';
      black.style.opacity = String(p.black);
      if (p.shot !== shot) { shot = p.shot; caption.textContent = SHOTS[shot].name; caption.classList.remove('show'); void caption.offsetWidth; caption.classList.add('show'); }
      logo.classList.toggle('show', t >= LOGO);
    },
    end() { document.body.classList.remove('filming'); },
    result(s: Summary, early: boolean) {
      const table = make('table'), line = (cells: string[], tag: 'td' | 'th') => { const r = make('tr'); r.append(...cells.map((c) => make(tag, '', c))); table.append(r); };
      line(['', 'Average fps', 'Slowest 1%'], 'th');
      for (const p of s.places) line([p.name, p.fps.toFixed(0), p.low1.toFixed(0)], 'td');
      line(['All of it', s.all.fps.toFixed(0), s.all.low1.toFixed(0)], 'td');
      body.replaceChildren(make('p', '', `${early ? 'Stopped early. ' : ''}${s.verdict}`), table);
      saver.textContent = 'Save report';
      card.showModal();
    },
  };
}

export function download(name: string, text: string) {
  const a = make('a'), url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
