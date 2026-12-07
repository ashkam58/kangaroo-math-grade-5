// Graph Lab: draw figures in one stroke (the odd-dots rule) and colour maps
// so that neighbours are different.

import type { BuildPuzzle, LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, mulberry32, pick, shuffle } from './util';
import { btn, clear, h, panel, say, seg, sfx } from './widgets';

const INK = '#1F1646';

// ---------- figures ----------

export interface Fig { id: string; name: string; nodes: [number, number][]; edges: [number, number][] }

const ring = (n: number, r = 42, c = 50, rot = -Math.PI / 2): [number, number][] => Array.from({ length: n }, (_, i) => [c + r * Math.cos(rot + (i / n) * 2 * Math.PI), c + r * Math.sin(rot + (i / n) * 2 * Math.PI)]);

export const FIGS: Fig[] = [
  { id: 'housebare', name: 'House', nodes: [[20, 92], [80, 92], [80, 48], [20, 48], [50, 10]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 2]] },
  { id: 'kite', name: 'Kite', nodes: [[50, 6], [90, 46], [50, 94], [10, 46]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]] },
  { id: 'bowtie', name: 'Bow tie', nodes: [[10, 12], [10, 88], [50, 50], [90, 12], [90, 88]], edges: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] },
  { id: 'star', name: 'Star', nodes: ring(5), edges: [[0, 2], [2, 4], [4, 1], [1, 3], [3, 0]] },
  { id: 'domino', name: 'Two squares', nodes: [[8, 22], [50, 22], [92, 22], [8, 78], [50, 78], [92, 78]], edges: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4], [2, 5]] },
  { id: 'house', name: 'House with a cross', nodes: [[20, 92], [80, 92], [80, 48], [20, 48], [50, 10]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 2], [0, 2], [1, 3]] },
  { id: 'triforce', name: 'Triangle in a triangle', nodes: [[50, 8], [8, 90], [92, 90], [29, 49], [50, 90], [71, 49]], edges: [[0, 3], [3, 1], [1, 4], [4, 2], [2, 5], [5, 0], [3, 4], [4, 5], [5, 3]] },
  { id: 'k5', name: 'Star in a pentagon', nodes: ring(5), edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [2, 4], [4, 1], [1, 3], [3, 0]] },
  // Figures that cannot be drawn in one go (4 odd dots or more).
  { id: 'squarex', name: 'Square with both diagonals', nodes: [[12, 12], [88, 12], [88, 88], [12, 88]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]] },
  { id: 'window', name: 'Window', nodes: [[10, 10], [50, 10], [90, 10], [10, 50], [50, 50], [90, 50], [10, 90], [50, 90], [90, 90]], edges: [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3], [3, 6], [1, 4], [4, 7], [2, 5], [5, 8]] },
  { id: 'wheel', name: 'Triangle with a centre', nodes: [[50, 8], [10, 88], [90, 88], [50, 60]], edges: [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3], [2, 3]] },
  { id: 'H', name: 'Letter H', nodes: [[15, 10], [15, 50], [15, 90], [85, 10], [85, 50], [85, 90]], edges: [[0, 1], [1, 2], [3, 4], [4, 5], [1, 4]] },
  { id: 'plus', name: 'Plus sign', nodes: [[50, 50], [50, 8], [92, 50], [50, 92], [8, 50]], edges: [[0, 1], [0, 2], [0, 3], [0, 4]] },
];
export const FIG: Record<string, Fig> = Object.fromEntries(FIGS.map((f) => [f.id, f]));

// ---------- pure ----------

export function degrees(f: Fig): number[] {
  const d = f.nodes.map(() => 0);
  for (const [a, b] of f.edges) { d[a]++; d[b]++; }
  return d;
}
export const oddDots = (f: Fig) => degrees(f).map((d, i) => (d % 2 ? i : -1)).filter((i) => i >= 0);
/** Connected, and 0 or 2 odd dots. */
export function canTrace(f: Fig): boolean {
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) { const v = stack.pop()!; for (const [a, b] of f.edges) { const w = a === v ? b : b === v ? a : -1; if (w >= 0 && !seen.has(w)) { seen.add(w); stack.push(w); } } }
  return seen.size === f.nodes.length && oddDots(f).length <= 2;
}

/** One way to draw it in one go: a list of dots (search with backtracking). */
export function tracePath(f: Fig): number[] | null {
  const odd = oddDots(f);
  const starts = odd.length ? odd : f.nodes.map((_, i) => i);
  for (const s of starts) {
    const used = f.edges.map(() => false);
    const path = [s];
    const go = (v: number): boolean => {
      if (path.length === f.edges.length + 1) return true;
      for (let e = 0; e < f.edges.length; e++) {
        if (used[e]) continue;
        const [a, b] = f.edges[e];
        const w = a === v ? b : b === v ? a : -1;
        if (w < 0) continue;
        used[e] = true; path.push(w);
        if (go(w)) return true;
        used[e] = false; path.pop();
      }
      return false;
    };
    if (go(s)) return path;
  }
  return null;
}

export function figSvg(f: Fig, o: { size?: number; drawn?: boolean[]; odd?: boolean; label?: string; nodeR?: number } = {}): string {
  const s = o.size ?? 120, k = s / 100, pad = 8;
  const P = (i: number) => [pad + f.nodes[i][0] * k, pad + f.nodes[i][1] * k];
  let body = '';
  f.edges.forEach(([a, b], e) => {
    const [x1, y1] = P(a), [x2, y2] = P(b);
    body += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${o.drawn?.[e] ? '#2EC4B6' : INK}" stroke-width="${o.drawn?.[e] ? 7 : 4}" stroke-linecap="round"/>`;
  });
  const oddSet = new Set(o.odd ? oddDots(f) : []);
  f.nodes.forEach((_, i) => { const [x, y] = P(i); body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${o.nodeR ?? 5}" fill="${oddSet.has(i) ? '#FF5A5F' : INK}"/>`; });
  const W = s + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" role="img" aria-label="${o.label ?? f.name}">${body}</svg>`;
}

// ---------- maps ----------

export interface MapDef { id: string; rows: string[] }
export const MAPS: MapDef[] = [
  { id: 'blocks', rows: ['AABB', 'AABB', 'CCDD', 'CCDD'] },
  { id: 'bands', rows: ['AAABBB', 'AAABBB', 'CCCCCC', 'DDDEEE'] },
  { id: 'ring', rows: ['AAAAAA', 'ABBCCA', 'ABDDCA', 'AAAAAA'] },
  { id: 'grid6', rows: ['AABBCC', 'AABBCC', 'DDEEFF', 'DDEEFF'] },
  { id: 'island', rows: ['AAABBB', 'ACCCCB', 'ACDDCB', 'EEEFFF'] },
  { id: 'wheel5', rows: ['AABBBC', 'AFFFCC', 'EFFFDD', 'EEEDDD'] },
];

export function mapRegions(m: MapDef): { names: string[]; adj: [number, number][] } {
  const names = [...new Set(m.rows.join(''))].sort();
  const pairs = new Set<string>();
  m.rows.forEach((row, i) => [...row].forEach((ch, j) => {
    for (const [di, dj] of [[0, 1], [1, 0]]) {
      const o = m.rows[i + di]?.[j + dj];
      if (o && o !== ch) { const a = names.indexOf(ch), b = names.indexOf(o); pairs.add(`${Math.min(a, b)},${Math.max(a, b)}`); }
    }
  }));
  return { names, adj: [...pairs].map((p) => p.split(',').map(Number) as [number, number]) };
}

export function chromatic(n: number, adj: [number, number][]): number {
  for (let k = 1; k <= n; k++) {
    const col = Array(n).fill(-1);
    const ok = (v: number): boolean => {
      if (v === n) return true;
      for (let c = 0; c < k; c++) {
        if (adj.some(([a, b]) => (a === v && col[b] === c) || (b === v && col[a] === c))) continue;
        col[v] = c;
        if (ok(v + 1)) return true;
        col[v] = -1;
      }
      return false;
    };
    if (ok(0)) return k;
  }
  return n;
}

const MAP_COL = ['#FF8A8E', '#7CC4FA', '#FFD966', '#7ADBA0'];

export function mapSvg(m: MapDef, colours: (number | null)[] = [], o: { cell?: number; label?: string; conflicts?: boolean } = {}): string {
  const c = o.cell ?? 40, { names, adj } = mapRegions(m);
  const R = m.rows.length, C = m.rows[0].length;
  let body = '';
  m.rows.forEach((row, i) => [...row].forEach((ch, j) => {
    const r = names.indexOf(ch);
    body += `<rect x="${j * c}" y="${i * c}" width="${c}" height="${c}" fill="${colours[r] != null ? MAP_COL[colours[r]!] : '#fff'}" data-region="${r}"/>`;
  }));
  const bad = new Set(adj.filter(([a, b]) => colours[a] != null && colours[a] === colours[b]).map((p) => p.join(',')));
  m.rows.forEach((row, i) => [...row].forEach((ch, j) => {
    const r = names.indexOf(ch);
    const right = row[j + 1], down = m.rows[i + 1]?.[j];
    if (right && right !== ch) { const o2 = names.indexOf(right); const isBad = o.conflicts && bad.has(`${Math.min(r, o2)},${Math.max(r, o2)}`); body += `<line x1="${(j + 1) * c}" y1="${i * c}" x2="${(j + 1) * c}" y2="${(i + 1) * c}" stroke="${isBad ? '#E5484D' : INK}" stroke-width="${isBad ? 7 : 4}" stroke-linecap="round"/>`; }
    if (down && down !== ch) { const o2 = names.indexOf(down); const isBad = o.conflicts && bad.has(`${Math.min(r, o2)},${Math.max(r, o2)}`); body += `<line x1="${j * c}" y1="${(i + 1) * c}" x2="${(j + 1) * c}" y2="${(i + 1) * c}" stroke="${isBad ? '#E5484D' : INK}" stroke-width="${isBad ? 7 : 4}" stroke-linecap="round"/>`; }
  }));
  body += `<rect x="0" y="0" width="${C * c}" height="${R * c}" fill="none" stroke="${INK}" stroke-width="6"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 ${C * c + 6} ${R * c + 6}" width="${C * c + 6}" height="${R * c + 6}" role="img" aria-label="${o.label ?? `a map with ${names.length} countries`}">${body}</svg>`;
}

// ---------- challenge ----------

export function graphQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  if (level === 2 || r() < 0.5) {
    const m = pick(r, MAPS);
    const { names, adj } = mapRegions(m);
    const ans = chromatic(names.length, adj);
    return {
      id: `lab:graph-map:${seed}:${level}`, topic: 'graphs', band: level === 2 ? 'B' : 'C', meta: { kind: 'map', map: m.id },
      text: 'Roo colours this map so that countries sharing a border always have different colours. What is the **smallest** number of colours he needs?',
      fig: mapSvg(m, [], { cell: 46 }), opts: ['1', '2', '3', '4', '5'], ans: ans - 1, optData: [1, 2, 3, 4, 5],
      hint: 'Look for three countries that all touch each other: then you need at least 3.',
      steps: ['Find the country with the most neighbours and colour it first.', ans === 4 ? 'Here four countries all touch each other, so 4 colours are needed.' : ans === 3 ? 'Three countries all touch each other, so 2 colours are not enough, and 3 colours can be made to work.' : 'No three countries all touch each other, and you can alternate 2 colours like a chessboard.', `So the smallest number is **${ans}**.`],
      trick: 'Find countries that all touch',
    };
  }
  const good = pick(r, FIGS.filter(canTrace));
  const bad = shuffle(r, FIGS.filter((f) => !canTrace(f)));
  const o = anyOptions(r, good, bad, (f) => f.id, (f) => figSvg(f, { size: 110, label: f.name }));
  return {
    id: `lab:graph-trace:${seed}:${level}`, topic: 'graphs', band: 'C', meta: { kind: 'trace' }, optData: o.optData.map((f) => f.id),
    text: 'Which figure can be drawn **in one go**, without lifting the pencil and without going over any line twice?',
    opts: o.opts, ans: o.ans,
    hint: 'Count the lines at each dot. Dots with an odd number of lines are the problem.',
    steps: ['At each dot, count how many lines meet there.', 'A figure can be drawn in one go only if it has 0 or 2 dots with an odd number of lines.', `Only "${good.name}" passes: ${oddDots(good).length} odd dots.`],
    trick: 'The odd-dots rule',
  };
}

// ---------- the tracing board ----------

function tracer(f: Fig, onDone: (ok: boolean) => void, showOdd: () => boolean): { el: HTMLElement; reset: () => void; reveal: () => void; complete: () => boolean } {
  const wrap = h('div', { class: 'tracer' });
  let path: number[] = [];
  let used = f.edges.map(() => false);
  const note = say();
  const paint = () => {
    clear(wrap);
    const pic_ = h('div', { class: 'tracer__pic', html: figSvg(f, { size: 300, drawn: used, odd: showOdd(), nodeR: 7 }) });
    f.nodes.forEach(([x, y], i) => {
      const cur = path[path.length - 1] === i;
      pic_.append(h('button', { type: 'button', class: `tracer__dot ${cur ? 'tracer__dot--cur' : ''} ${path.length === 0 ? 'tracer__dot--start' : ''}`, style: { left: `${((8 + x * 3) / 316) * 100}%`, top: `${((8 + y * 3) / 316) * 100}%` }, 'aria-label': `dot ${i + 1}${cur ? ' (you are here)' : ''}`, 'data-dot': String(i), onclick: () => tap(i) }));
    });
    wrap.append(pic_, note.el);
  };
  const tap = (i: number) => {
    if (!path.length) { path = [i]; sfx.tap(); note.set('Now tap a dot joined to this one.'); paint(); return; }
    const v = path[path.length - 1];
    const e = f.edges.findIndex(([a, b], k) => !used[k] && ((a === v && b === i) || (b === v && a === i)));
    if (e < 0) { sfx.wrong(); note.set(i === v ? 'You are already here.' : 'No unused line goes there from here.', 'tip'); return; }
    used[e] = true; path.push(i); sfx.tap();
    const left = used.filter((u) => !u).length;
    note.set(left ? `${left} line${left === 1 ? '' : 's'} left.` : 'Done in one go! 🎉', left ? 'info' : 'good');
    paint();
    if (!left) onDone(true);
    else if (!f.edges.some(([a, b], k) => !used[k] && (a === i || b === i))) { note.set('Stuck! No unused lines from this dot. Undo or start again.', 'tip'); onDone(false); }
  };
  paint();
  note.set('Tap a dot to start.');
  return {
    el: wrap,
    reset: () => { path = []; used = f.edges.map(() => false); paint(); note.set('Tap a dot to start.'); },
    reveal: () => {
      const p = tracePath(f);
      if (!p) return;
      used = f.edges.map(() => true); path = p; paint();
      note.set(`One way: ${p.map((x) => x + 1).join(' → ')} (dot numbers in the order you visit them).`, 'good');
    },
    complete: () => used.every(Boolean),
  };
}

export function tracePuzzle(seed: number, level: Level): BuildPuzzle {
  const r = mulberry32(seed);
  const pool = level === 1 ? ['housebare', 'kite', 'bowtie', 'star'] : level === 2 ? ['domino', 'house', 'triforce'] : ['k5', 'house', 'triforce'];
  const f = FIG[pick(r, pool)];
  const odd = oddDots(f);
  return {
    kind: 'build', id: `lab:graph-tr:${seed}:${level}`,
    text: `Draw the "${f.name}" in one go: tap a dot to start, then tap the next dot along a line. You cannot use a line twice.`,
    hint: odd.length ? 'Two dots have an odd number of lines (count them!). Start at one of those.' : 'Every dot has an even number of lines, so you can start anywhere.',
    steps: [`Count the lines at each dot: ${odd.length ? `${odd.length} dots have an odd number` : 'every dot has an even number'}.`, odd.length ? 'Start at one odd dot; you will finish at the other.' : 'Start anywhere: you will finish where you started.', 'Do not cut off part of the figure you still need to draw: save the bridges for last.'],
    trick: 'The odd-dots rule',
    mount: (host, report) => {
      const t = tracer(f, (ok) => report(ok, ok ? undefined : 'You got stuck. Start at a dot with an odd number of lines.'), () => false);
      host.append(t.el);
      return { reset: t.reset, reveal: t.reveal };
    },
  };
}

// ---------- play ----------

function traceTool(host: HTMLElement, ctx: PlayCtx) {
  let f = FIG.house;
  let odd = false;
  const area = h('div');
  const info = h('div');
  const build = () => {
    clear(area); clear(info);
    const t = tracer(f, () => {}, () => odd);
    area.append(t.el, h('div', { class: 'btn-row' }, btn('Start again', () => t.reset(), 'btn--small btn--white'), btn('Show a way', () => { t.reveal(); }, 'btn--small btn--white')));
    const d = degrees(f), o = oddDots(f);
    info.append(h('p', { class: 'lab-big' }, `${o.length} odd dot${o.length === 1 ? '' : 's'}`),
      h('p', null, `Lines at each dot: ${d.join(', ')}.`),
      h('p', null, o.length === 0 ? 'Start anywhere. You end where you started.' : o.length === 2 ? 'Possible! Start at one red dot, finish at the other.' : 'Impossible in one go: more than 2 odd dots. Try it and see!'));
  };
  const picker = seg('Figure', FIGS.slice(0, 10).map((x) => [x.id, x.name] as [string, string]), f.id, (v) => { f = FIG[v]; ctx.touched(); build(); });
  const oddBox = h('label', { class: 'check-line' }, h('input', { type: 'checkbox', onchange: (e: Event) => { odd = (e.target as HTMLInputElement).checked; build(); } }), ' Show the odd dots in red');
  host.append(picker.el, h('div', { class: 'lab-row' }, h('div', null, area), panel('The odd-dots rule', oddBox, info, h('p', { class: 'lab-tip' }, 'Every time you pass through a dot you use 2 lines: one in, one out. Only the start and the end can have an odd number.'))));
  build();
}

function mapTool(host: HTMLElement, ctx: PlayCtx) {
  let m = MAPS[2];
  let colours: (number | null)[] = [];
  const pic_ = h('div', { class: 'lab-pic lab-pic--map' });
  const btns = h('div', { class: 'btn-row' });
  const note = say();
  const paint = () => {
    const { names, adj } = mapRegions(m);
    pic_.innerHTML = mapSvg(m, colours, { cell: 64, conflicts: true });
    clear(btns);
    names.forEach((n, i) => btns.append(h('button', { type: 'button', class: 'btn btn--small', style: { '--c': colours[i] != null ? MAP_COL[colours[i]!] : '#fff' }, 'aria-label': `country ${n}: ${colours[i] != null ? ['red', 'blue', 'yellow', 'green'][colours[i]!] : 'no colour'}. Tap to change.`, onclick: () => cycle(i) }, n)));
    const clash = adj.some(([a, b]) => colours[a] != null && colours[a] === colours[b]);
    const used = new Set(colours.filter((c) => c != null)).size;
    const done = names.every((_, i) => colours[i] != null);
    if (clash) note.set('Two neighbours have the same colour (red border).', 'tip');
    else if (done) note.set(`Every country coloured with ${used} colour${used === 1 ? '' : 's'}. ${used > chromatic(names.length, adj) ? 'Can you do it with fewer?' : 'That is the fewest possible!'}`, 'good');
    else note.set(`Tap a country to colour it. Colours used: ${used}.`);
  };
  const cycle = (i: number) => { ctx.touched(); const c = colours[i]; colours[i] = c == null ? 0 : c === 3 ? null : c + 1; sfx.tap(); paint(); };
  pic_.addEventListener('click', (e) => { const t = (e.target as Element).closest('[data-region]'); if (t) cycle(Number(t.getAttribute('data-region'))); });
  const picker = seg('Map', MAPS.map((x, i) => [i, `Map ${i + 1}`] as [number, string]), 2, (i) => { m = MAPS[i]; colours = []; paint(); });
  host.append(picker.el, h('div', { class: 'lab-row' }, h('div', null, pic_, btns), panel('Colour the map', note.el,
    btn('How many colours are needed?', () => { const { names, adj } = mapRegions(m); note.set(`This map needs ${chromatic(names.length, adj)} colours at least.`); }, 'btn--small btn--white'),
    h('p', { class: 'lab-tip' }, 'Any flat map can be coloured with just 4 colours. Some need fewer!'))));
  paint();
}

export const graphLab: LabModule = {
  play: (host, ctx) => {
    const area = h('div');
    const s = seg('Tool', [['trace', 'One-stroke drawing'], ['map', 'Map colouring']], 'trace', (v) => { clear(area); v === 'trace' ? traceTool(area, ctx) : mapTool(area, ctx); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    traceTool(area, ctx);
  },
  challenge: (seed, level) => (level === 1 || (level === 3 && seed % 3 === 0) ? tracePuzzle(seed, level) : { kind: 'mc', q: graphQuestion(seed, level) }),
};
