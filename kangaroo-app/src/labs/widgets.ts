// Small building blocks the labs share: tool tabs, steppers, toggles,
// tap-to-place tiles, and a polite live region for screen readers.
// No store or confetti imports here, so lab modules stay light.

import { h, clear, svg } from '../ui/h';
import { sfx } from '../core/audio';

export { h, clear, svg, sfx };

/** A row of big toggle buttons; exactly one is pressed. */
export function seg<T extends string | number>(label: string, options: [T, string][], value: T, onChange: (v: T) => void): { el: HTMLElement; set: (v: T) => void } {
  const el = h('div', { class: 'seg lab-seg', role: 'group', 'aria-label': label });
  let cur = value;
  const paint = () => {
    clear(el);
    for (const [v, text] of options) {
      el.append(h('button', {
        type: 'button', 'aria-pressed': String(v === cur), 'data-v': String(v),
        onclick: () => { if (v !== cur) { cur = v; paint(); sfx.tap(); onChange(v); } },
      }, text));
    }
  };
  paint();
  return { el, set: (v) => { cur = v; paint(); } };
}

/** [−] value [+] with big buttons. */
export function stepper(label: string, value: number, min: number, max: number, onChange: (v: number) => void, o: { step?: number; fmt?: (v: number) => string; id?: string } = {}): { el: HTMLElement; set: (v: number) => void; get: () => number } {
  let v = value;
  const step = o.step ?? 1;
  const out = h('output', { class: 'stepper__v', 'aria-live': 'polite' });
  const minus = h('button', { type: 'button', class: 'stepper__b', 'aria-label': `${label}: less` }, '−') as HTMLButtonElement;
  const plus = h('button', { type: 'button', class: 'stepper__b', 'aria-label': `${label}: more` }, '+') as HTMLButtonElement;
  const paint = () => {
    out.textContent = o.fmt ? o.fmt(v) : String(v);
    minus.disabled = v - step < min;
    plus.disabled = v + step > max;
  };
  const change = (d: number) => {
    const nv = Math.min(max, Math.max(min, v + d));
    if (nv === v) return;
    v = nv; paint(); sfx.tap(); onChange(v);
  };
  minus.addEventListener('click', () => change(-step));
  plus.addEventListener('click', () => change(step));
  paint();
  const el = h('div', { class: 'stepper', role: 'group', 'aria-label': label, id: o.id },
    h('span', { class: 'stepper__l' }, label), minus, out, plus);
  return { el, set: (nv) => { v = nv; paint(); }, get: () => v };
}

/** Tools inside a lab's play area: a tab row plus the area that swaps. */
export function tools(list: { id: string; label: string; build: (host: HTMLElement) => void | (() => void) }[], start = 0): HTMLElement {
  const area = h('div', { class: 'lab-tool' });
  let stop: void | (() => void);
  const show = (id: string) => {
    if (typeof stop === 'function') stop();
    clear(area);
    const t = list.find((x) => x.id === id) ?? list[0];
    stop = t.build(area);
  };
  const tabs = seg('Tools', list.map((t) => [t.id, t.label] as [string, string]), list[start].id, show);
  tabs.el.classList.add('lab-tabs');
  const wrap = h('div', { class: 'lab-tools' }, list.length > 1 ? tabs.el : null, area);
  show(list[start].id);
  // Let the runner stop timers when the page closes.
  (wrap as any).__stop = () => { if (typeof stop === 'function') stop(); };
  return wrap;
}

/** A panel with a heading. */
export function panel(title: string | null, ...children: (Node | string | null | false)[]): HTMLElement {
  return h('section', { class: 'lab-panel' }, title ? h('h3', null, title) : null, ...children);
}

/** A short line of feedback that screen readers announce. */
export function say(): { el: HTMLElement; set: (text: string, kind?: 'good' | 'tip' | 'info') => void } {
  const el = h('p', { class: 'lab-say', role: 'status', 'aria-live': 'polite' });
  return {
    el,
    set: (text, kind = 'info') => { el.textContent = text; el.dataset.kind = kind; },
  };
}

export function btn(label: string | Node, onclick: () => void, cls = '', attrs: Record<string, unknown> = {}): HTMLButtonElement {
  return h('button', { type: 'button', class: `btn ${cls}`, onclick, ...attrs }, label) as HTMLButtonElement;
}

/** Inline SVG from markup, wrapped so it scales nicely. */
export function pic(markup: string, cls = 'lab-pic'): HTMLElement {
  const d = h('div', { class: cls });
  d.append(svg(markup));
  return d;
}

/**
 * Tap-to-place: tap a tile, then tap a spot. Tapping a filled spot sends its
 * tile back to the tray. Works the same with a mouse, a finger or a keyboard.
 */
export interface PlaceBoard {
  tray: HTMLElement;
  /** Current value in each spot (null = empty). */
  values: () => (number | null)[];
  set: (spot: number, v: number | null) => void;
  setAll: (vs: (number | null)[]) => void;
  lock: (spots: number[]) => void;
  onChange: (fn: () => void) => void;
}

export function placeBoard(tiles: number[], spots: HTMLButtonElement[], fmt: (n: number) => string = String): PlaceBoard {
  const vals: (number | null)[] = spots.map(() => null);
  const locked = new Set<number>();
  let selected: number | null = null;
  const listeners: (() => void)[] = [];
  const tray = h('div', { class: 'tray', role: 'group', 'aria-label': 'Number tiles' });
  const paint = () => {
    clear(tray);
    const used = vals.filter((v): v is number => v != null);
    const left = tiles.slice();
    for (const u of used) { const i = left.indexOf(u); if (i >= 0) left.splice(i, 1); }
    left.forEach((t) => {
      tray.append(h('button', {
        type: 'button', class: `tile ${selected === t ? 'tile--sel' : ''}`, 'aria-pressed': String(selected === t), 'data-tile': String(t),
        onclick: () => { selected = selected === t ? null : t; sfx.tap(); paint(); },
      }, fmt(t)));
    });
    if (!left.length) tray.append(h('span', { class: 'tray__empty' }, 'All tiles placed'));
    spots.forEach((s, i) => {
      const v = vals[i];
      s.textContent = v == null ? '' : fmt(v);
      s.classList.toggle('spot--full', v != null);
      s.classList.toggle('spot--locked', locked.has(i));
      s.classList.toggle('spot--target', selected != null && v == null && !locked.has(i));
      s.setAttribute('aria-label', `${s.dataset.name ?? `Spot ${i + 1}`}: ${v == null ? 'empty' : fmt(v)}${locked.has(i) ? ' (fixed)' : ''}`);
    });
  };
  spots.forEach((s, i) => s.addEventListener('click', () => {
    if (locked.has(i)) return;
    if (vals[i] != null) { vals[i] = null; }
    else if (selected != null) { vals[i] = selected; selected = null; }
    else return;
    sfx.tap();
    paint();
    listeners.forEach((l) => l());
  }));
  paint();
  return {
    tray,
    values: () => vals.slice(),
    set: (i, v) => { vals[i] = v; paint(); listeners.forEach((l) => l()); },
    setAll: (vs) => { vs.forEach((v, i) => { vals[i] = v; }); selected = null; paint(); listeners.forEach((l) => l()); },
    lock: (ls) => { ls.forEach((i) => locked.add(i)); paint(); },
    onChange: (fn) => listeners.push(fn),
  };
}

/** Run fn every frame until it returns false; respects nothing else. Returns a stopper. */
export function animate(fn: (t: number) => boolean): () => void {
  let raf = 0;
  const t0 = performance.now();
  const loop = (now: number) => { if (fn(now - t0)) raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}

export function reduced(): boolean {
  return document.documentElement.classList.contains('reduce-motion');
}

/**
 * A grid of cell buttons you can tap or drag across (mouse, finger or pen).
 * paint(i, j, first) is called for the first cell and every cell dragged over;
 * the caller decides what painting means. Keyboard: Enter/Space on a cell.
 */
export function cellGrid(rows: number, cols: number, o: { label: string; cellLabel?: (i: number, j: number) => string; paint: (i: number, j: number, first: boolean) => void; cls?: string }): { el: HTMLElement; cells: HTMLButtonElement[][]; cell: (i: number, j: number) => HTMLButtonElement } {
  const el = h('div', { class: `cellgrid ${o.cls ?? ''}`, role: 'grid', 'aria-label': o.label, style: { '--rows': String(rows), '--cols': String(cols) } });
  const cells: HTMLButtonElement[][] = [];
  let dragging = false;
  let last = '';
  for (let i = 0; i < rows; i++) {
    const row: HTMLButtonElement[] = [];
    for (let j = 0; j < cols; j++) {
      const b = h('button', { type: 'button', class: 'cellgrid__c', 'data-i': String(i), 'data-j': String(j), 'aria-label': o.cellLabel?.(i, j) ?? `row ${i + 1}, column ${j + 1}` }) as HTMLButtonElement;
      b.addEventListener('click', (e) => { if ((e as MouseEvent).detail === 0) o.paint(i, j, true); });
      row.push(b);
      el.append(b);
    }
    cells.push(row);
  }
  const at = (x: number, y: number): [number, number] | null => {
    const t = document.elementFromPoint(x, y) as HTMLElement | null;
    if (!t || !el.contains(t) || !t.dataset.i) return null;
    return [Number(t.dataset.i), Number(t.dataset.j)];
  };
  el.addEventListener('pointerdown', (e) => {
    const c = at(e.clientX, e.clientY);
    if (!c) return;
    e.preventDefault();
    dragging = true;
    last = c.join(',');
    o.paint(c[0], c[1], true);
  });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const c = at(e.clientX, e.clientY);
    if (!c || c.join(',') === last) return;
    last = c.join(',');
    o.paint(c[0], c[1], false);
  });
  const up = () => { dragging = false; last = ''; };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  return { el, cells, cell: (i, j) => cells[i][j] };
}

export const COLOURS: { id: string; name: string; fill: string }[] = [
  { id: 'r', name: 'red', fill: '#FF8A8E' },
  { id: 'b', name: 'blue', fill: '#7CC4FA' },
  { id: 'y', name: 'yellow', fill: '#FFD966' },
  { id: 'g', name: 'green', fill: '#7ADBA0' },
  { id: 'p', name: 'purple', fill: '#B9A2F7' },
];
export const FILL_OF: Record<string, string> = { '.': '#FFFFFF', ...Object.fromEntries(COLOURS.map((c) => [c.id, c.fill])) };
export const NAME_OF: Record<string, string> = { '.': 'blank', ...Object.fromEntries(COLOURS.map((c) => [c.id, c.name])) };

/** Colour swatches plus an eraser. */
export function palette(start: string, onPick: (id: string) => void): { el: HTMLElement; get: () => string } {
  let cur = start;
  const el = h('div', { class: 'palette', role: 'group', 'aria-label': 'Paint colour' });
  const paint = () => {
    clear(el);
    [...COLOURS, { id: '.', name: 'eraser', fill: '#FFFFFF' }].forEach((c) => {
      el.append(h('button', {
        type: 'button', class: `swatch ${c.id === '.' ? 'swatch--erase' : ''}`, style: { background: c.fill }, 'aria-pressed': String(cur === c.id), 'aria-label': c.name,
        onclick: () => { cur = c.id; paint(); onPick(c.id); },
      }, c.id === '.' ? '⌫' : ''));
    });
  };
  paint();
  return { el, get: () => cur };
}
