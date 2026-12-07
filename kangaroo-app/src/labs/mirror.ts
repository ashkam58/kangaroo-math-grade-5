// Mirror & Turn Lab: paint a tile, then flip and turn it; a symmetry painter;
// and mirror / upside-down clocks.

import { digital } from '../bank/figs';
import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, mulberry32, pick, ri, shuffle, type Rng } from './util';
import { btn, cellGrid, clear, FILL_OF, h, NAME_OF, palette, panel, pic, say, seg, sfx, stepper, tools } from './widgets';

// ---------- pure: patterns and their transformations ----------

export type Pat = string[];
export const flipH = (p: Pat): Pat => p.map((r) => [...r].reverse().join(''));
export const flipV = (p: Pat): Pat => p.slice().reverse();
export const rot90 = (p: Pat): Pat => [...p[0]].map((_, c) => p.map((r) => r[c]).reverse().join(''));
export const rot180 = (p: Pat): Pat => rot90(rot90(p));
export const rot270 = (p: Pat): Pat => rot90(rot180(p));
export const transpose = (p: Pat): Pat => [...p[0]].map((_, c) => p.map((r) => r[c]).join(''));
export const patKey = (p: Pat) => p.join('/');

export const MOVES = {
  h: { name: 'Mirror ↔', f: flipH },
  v: { name: 'Mirror ↕', f: flipV },
  cw: { name: 'Quarter turn ↻', f: rot90 },
  half: { name: 'Half turn', f: rot180 },
} as const;
export type Move = keyof typeof MOVES;

/** The 8 ways a square tile can land, with friendly names. */
export function eight(p: Pat): { name: string; pat: Pat }[] {
  return [
    { name: 'the same as the start', pat: p },
    { name: 'a quarter turn clockwise', pat: rot90(p) },
    { name: 'a half turn', pat: rot180(p) },
    { name: 'a quarter turn anticlockwise', pat: rot270(p) },
    { name: 'one left-right mirror', pat: flipH(p) },
    { name: 'one up-down mirror', pat: flipV(p) },
    { name: 'a flip over the diagonal ⟍', pat: transpose(p) },
    { name: 'a flip over the other diagonal ⟋', pat: rot180(transpose(p)) },
  ];
}

export function applyMoves(p: Pat, moves: Move[]): Pat {
  return moves.reduce((acc, m) => MOVES[m].f(acc), p);
}

/** A random tile whose 8 positions all look different. */
export function randomTile(r: Rng, n: number, k: number, colours: string[]): Pat {
  for (;;) {
    const cells = Array.from({ length: n * n }, () => '.');
    const spots = shuffle(r, cells.map((_, i) => i)).slice(0, k);
    spots.forEach((s, i) => { cells[s] = colours[i % colours.length]; });
    const p = Array.from({ length: n }, (_, i) => cells.slice(i * n, i * n + n).join(''));
    if (new Set(eight(p).map((e) => patKey(e.pat))).size === 8) return p;
  }
}

/** Mirror reading of a digital time: digits reversed, 2↔5, and only digits that still look like digits. */
const MIRROR_DIGIT: Record<string, string> = { '0': '0', '1': '1', '2': '5', '5': '2', '8': '8' };
export function mirrorRead(time: string): string | null {
  const d = time.replace(':', '').split('').reverse().map((c) => MIRROR_DIGIT[c]);
  if (d.some((x) => x == null)) return null;
  return `${d[0]}${d[1]}:${d[2]}${d[3]}`;
}
const validTime = (t: string) => /^\d\d:\d\d$/.test(t) && Number(t.slice(0, 2)) < 24 && Number(t.slice(3)) < 60;
const fmtT = (hh: number, mm: number) => `${String(((hh % 24) + 24) % 24).padStart(2, '0')}:${String(((mm % 60) + 60) % 60).padStart(2, '0')}`;

// ---------- drawing ----------

export function tileSvg(p: Pat, o: { cell?: number; mirror?: boolean; arrow?: boolean; label?: string } = {}): string {
  const c = o.cell ?? 34, n = p.length, pad = 5;
  const extra = o.mirror ? 26 : o.arrow ? 46 : 0;
  let body = '';
  p.forEach((row, i) => [...row].forEach((ch, j) => {
    body += `<rect x="${pad + j * c}" y="${pad + i * c}" width="${c}" height="${c}" fill="${FILL_OF[ch] ?? '#fff'}" stroke="#1F1646" stroke-width="2.5"/>`;
  }));
  if (o.mirror) {
    const x = pad + n * c + 14;
    body += `<line x1="${x}" y1="${pad - 2}" x2="${x}" y2="${pad + n * c + 2}" stroke="#2BA8F5" stroke-width="5" stroke-dasharray="8 6"/>`;
  }
  if (o.arrow) {
    const cx = pad + n * c + 24, cy = pad + 18;
    body += `<path d="M${cx - 12} ${cy + 6} A 13 13 0 1 1 ${cx + 10} ${cy + 10}" fill="none" stroke="#D2337C" stroke-width="4.5" stroke-linecap="round"/><polygon points="${cx + 16},${cy + 4} ${cx + 12},${cy + 18} ${cx + 3},${cy + 9}" fill="#D2337C"/>`;
  }
  const w = n * c + pad * 2 + extra, hh = n * c + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" aria-label="${o.label ?? 'a coloured tile'}">${body}</svg>`;
}

// ---------- challenge ----------

export function mirrorQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:mirror:${seed}:${level}`;
  const variant = level === 3 ? (r() < 0.5 ? 'two' : 'clock') : level === 2 ? 'turn' : 'flip';
  if (variant === 'clock') return clockQuestion(r, id, level);
  const n = level === 1 ? 3 : 4;
  const p = randomTile(r, n, level === 1 ? 4 : 5, level === 1 ? ['r', 'b'] : ['r', 'b', 'y']);
  const all = eight(p).map((e) => e.pat);
  let answer: Pat; let text: string; let hint: string; let steps: string[]; let trick: string; let fig: string;
  if (variant === 'flip') {
    answer = flipH(p);
    fig = tileSvg(p, { mirror: true, label: 'a tile next to a mirror (dashed line on the right)' });
    text = 'Roo holds this tile next to a mirror (the dashed blue line). What does Roo see in the mirror?';
    hint = 'In a mirror, left and right swap, but top stays top.';
    steps = ['A mirror on the right swaps left and right.', 'The top row stays on top; each row is read backwards.', 'Check one coloured square at a time: the square nearest the mirror stays nearest the mirror.'];
    trick = 'Mirror: left↔right, top stays top';
  } else if (variant === 'turn') {
    answer = rot90(p);
    fig = tileSvg(p, { arrow: true, label: 'a tile and an arrow for a quarter turn clockwise' });
    text = 'The tile is turned a **quarter turn clockwise** (like a clock\'s hands). What does it look like now?';
    hint = 'After a quarter turn clockwise, the top row becomes the right-hand column.';
    steps = ['Follow one corner: the top-left corner moves to the top-right.', 'The top row becomes the right-hand column, read from top to bottom.', 'Check every coloured square moves the same way.'];
    trick = 'Follow one corner';
  } else {
    answer = rot180(flipH(p));
    fig = tileSvg(p, { label: 'a coloured tile' });
    text = 'Roo flips this tile **left to right** like a mirror, and then turns it a **half turn**. What does it look like now?';
    hint = 'A mirror flip followed by a half turn is the same as one up-down flip.';
    steps = ['A left-right mirror swaps left and right.', 'A half turn swaps left with right AND top with bottom.', 'Left-right gets swapped twice (back to normal), top-bottom once: it is just an up-down flip.'];
    trick = 'Two moves can make one simple move';
  }
  const o = anyOptions(r, answer, shuffle(r, all.filter((x) => patKey(x) !== patKey(answer))), patKey, (x) => tileSvg(x, { cell: 26, label: 'a tile' }));
  return { id, topic: 'mirrors', band: level === 1 ? 'A' : level === 2 ? 'B' : 'C', text, fig, ...o, hint, steps, trick, meta: { variant, p } };
}

function clockQuestion(r: Rng, id: string, level: Level): LabQuestion {
  let real = '';
  let read: string | null = null;
  for (;;) {
    real = fmtT(ri(r, 10, 21), pick(r, [5, 10, 12, 15, 20, 21, 25, 32, 35, 50, 51, 52, 55]));
    read = mirrorRead(real);
    if (read !== real) break;
  }
  const naive = real.replace(':', '').split('').reverse().join('').replace(/^(\d\d)/, '$1:');
  const [hh, mm] = [Number(real.slice(0, 2)), Number(real.slice(3))];
  const cands = [read, naive, `${real.slice(3)}:${real.slice(0, 2)}`, fmtT(hh + 1, mm), fmtT(hh - 1, mm), fmtT(hh, mm + 10), fmtT(hh, 60 - mm), fmtT(24 - hh, mm), fmtT(hh + 2, mm), fmtT(hh, mm + 1), fmtT(hh - 2, mm), fmtT(hh, mm - 5)].filter((t): t is string => !!t && validTime(t));
  const o = anyOptions(r, real, cands, (t) => t, (t) => t);
  return {
    id, topic: 'mirrors', band: 'C', meta: { variant: 'clock', real },
    text: 'Roo sees this digital clock **in a mirror**. What time does the clock really show?',
    fig: digital(real, { mirror: true, label: 'a digital clock seen in a mirror' }),
    ...o,
    hint: 'Read it from right to left, and flip each digit back. A mirrored 2 looks like a 5!',
    steps: ['A mirror reverses the order of the digits: read them from right to left.', 'Each digit is also flipped: a mirrored 2 looks like 5, a mirrored 5 looks like 2; 0, 1 and 8 look the same.', `So the clock really shows **${real}**.`],
    trick: 'Mirror clocks: read right to left',
  };
}

// ---------- play ----------

function flipTool(host: HTMLElement, ctx: PlayCtx) {
  const n = 4;
  let pat: string[][] = ['rr..', 'r...', 'rb..', '....'].map((r) => [...r]);
  let moves: Move[] = [];
  let colour = 'r';
  let mode: 'on' | 'off' = 'on';
  const pal = palette('r', (c) => { colour = c; });
  const g = cellGrid(n, n, {
    label: 'Your tile: tap squares to paint them',
    paint: (i, j, first) => {
      ctx.touched();
      if (first) mode = pat[i][j] === colour ? 'off' : 'on';
      pat[i][j] = mode === 'on' ? colour : '.';
      sfx.tap();
      paint();
    },
  });
  const result = h('div', { class: 'lab-pic lab-pic--result' });
  const list = h('p', { class: 'lab-moves' });
  const note = say();
  const paint = () => {
    g.cells.forEach((row, i) => row.forEach((b, j) => { b.style.background = FILL_OF[pat[i][j]]; b.setAttribute('aria-label', `row ${i + 1}, column ${j + 1}: ${NAME_OF[pat[i][j]]}`); }));
    const p = pat.map((r) => r.join(''));
    const out = applyMoves(p, moves);
    clear(result);
    result.innerHTML = tileSvg(out, { cell: 46, label: `the tile after ${moves.length} moves` });
    list.textContent = moves.length ? moves.map((m) => MOVES[m].name).join('  →  ') : 'No moves yet: press a button below.';
    if (!moves.length) { note.set('Paint a tile on the left, then flip it and turn it.'); return; }
    const same = eight(p).filter((e) => patKey(e.pat) === patKey(out));
    if (same.length && patKey(same[0].pat) === patKey(p) && same[0].name.includes('start')) note.set('Back to the start! Those moves cancel each other out.', 'good');
    else if (same.length) note.set(`All those moves together are the same as ${same[0].name}.`);
    else note.set('');
  };
  const moveBtn = (m: Move) => btn(MOVES[m].name, () => { ctx.touched(); moves.push(m); sfx.hop(); paint(); result.classList.remove('pop-in'); void result.offsetWidth; result.classList.add('pop-in'); }, 'btn--small btn--white', { 'data-move': m });
  host.append(
    h('div', { class: 'lab-row' },
      panel('Your tile', pal.el, g.el),
      panel('After the moves', result, list, note.el)),
    h('div', { class: 'btn-row lab-actions' }, moveBtn('h'), moveBtn('v'), moveBtn('cw'), moveBtn('half'),
      btn('Undo', () => { moves.pop(); paint(); }, 'btn--small btn--white'),
      btn('Clear moves', () => { moves = []; paint(); }, 'btn--small btn--white'),
      btn('Clear tile', () => { pat = pat.map((r) => r.map(() => '.')); paint(); }, 'btn--small btn--white')),
    h('p', { class: 'lab-tip' }, 'Try: mirror ↔ twice. Then ↔ followed by ↕. Then four quarter turns. What do you notice?'));
  paint();
}

function symmetryTool(host: HTMLElement, ctx: PlayCtx) {
  const n = 6;
  let pat: string[][] = Array.from({ length: n }, () => Array(n).fill('.'));
  let colour = 'b';
  let lines: 'v' | 'h' | 'both' = 'v';
  let mode: 'on' | 'off' = 'on';
  const pal = palette('b', (c) => { colour = c; });
  const twins = (i: number, j: number): [number, number][] => {
    const out: [number, number][] = [[i, j]];
    if (lines === 'v' || lines === 'both') out.push([i, n - 1 - j]);
    if (lines === 'h' || lines === 'both') out.push([n - 1 - i, j]);
    if (lines === 'both') out.push([n - 1 - i, n - 1 - j]);
    return out;
  };
  const g = cellGrid(n, n, {
    label: 'Symmetry painter', cls: 'cellgrid--sym',
    paint: (i, j, first) => {
      ctx.touched();
      if (first) mode = pat[i][j] === colour ? 'off' : 'on';
      for (const [a, b] of twins(i, j)) pat[a][b] = mode === 'on' ? colour : '.';
      sfx.tap();
      paint();
    },
  });
  const paint = () => {
    g.el.dataset.lines = lines;
    g.cells.forEach((row, i) => row.forEach((b, j) => { b.style.background = FILL_OF[pat[i][j]]; b.setAttribute('aria-label', `row ${i + 1}, column ${j + 1}: ${NAME_OF[pat[i][j]]}`); }));
  };
  const lineSeg = seg('Mirror lines', [['v', 'Line ↕ (left|right)'], ['h', 'Line ↔ (top|bottom)'], ['both', 'Both lines']], lines, (v) => { lines = v; paint(); });
  host.append(
    h('div', { class: 'btn-row' }, lineSeg.el, btn('Clear', () => { pat = pat.map((r) => r.map(() => '.')); paint(); }, 'btn--small btn--white')),
    h('div', { class: 'lab-row' }, panel('Paint one side: the mirror paints the other', pal.el, g.el),
      panel('Did you know?', h('p', null, 'A shape has a line of symmetry when folding along the line makes both halves land exactly on top of each other.'),
        h('p', null, 'With both lines on, every square you paint appears 4 times. That is why some Kangaroo tiles have 4 matching corners.'))));
  paint();
}

function clockTool(host: HTMLElement, ctx: PlayCtx) {
  let hh = 12, mm = 51;
  const real = h('div', { class: 'lab-pic' });
  const mir = h('div', { class: 'lab-pic' });
  const up = h('div', { class: 'lab-pic lab-pic--upside' });
  const read = say();
  const paint = () => {
    const t = fmtT(hh, mm);
    real.innerHTML = digital(t, { label: `real clock ${t}`, w: 260 });
    mir.innerHTML = digital(t, { mirror: true, label: 'the clock in a mirror', w: 260 });
    up.innerHTML = digital(t, { label: 'the clock upside down', w: 260 });
    const m = mirrorRead(t);
    read.set(m === t ? `${t} looks exactly the same in a mirror!` : m ? `In the mirror it looks like ${m}.` : 'In the mirror some digits do not look like digits at all.', m === t ? 'good' : 'info');
  };
  const hs = stepper('Hours', hh, 0, 23, (v) => { hh = v; ctx.touched(); paint(); }, { fmt: (v) => String(v).padStart(2, '0') });
  const ms = stepper('Minutes', mm, 0, 59, (v) => { mm = v; ctx.touched(); paint(); }, { fmt: (v) => String(v).padStart(2, '0') });
  host.append(
    h('div', { class: 'btn-row' }, hs.el, ms.el),
    h('div', { class: 'lab-row lab-row--3' },
      h('figure', { class: 'lab-fig' }, real, h('figcaption', null, 'The real clock')),
      h('figure', { class: 'lab-fig' }, mir, h('figcaption', null, 'In a mirror')),
      h('figure', { class: 'lab-fig' }, up, h('figcaption', null, 'Upside down (half turn)'))),
    read.el,
    h('p', { class: 'lab-tip' }, 'Find a time that looks the same in the mirror (try 12:51 or 10:01). Which digits still look like digits upside down?'));
  paint();
}

export const mirrorLab: LabModule = {
  play: (host, ctx) => {
    host.append(tools([
      { id: 'flip', label: 'Flip & turn', build: (el) => flipTool(el, ctx) },
      { id: 'sym', label: 'Symmetry painter', build: (el) => symmetryTool(el, ctx) },
      { id: 'clock', label: 'Mirror clocks', build: (el) => clockTool(el, ctx) },
    ]));
  },
  challenge: (seed, level) => ({ kind: 'mc', q: mirrorQuestion(seed, level) }),
};
