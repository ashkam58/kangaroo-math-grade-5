// Pattern Lab: bead cycles (find the 100th bead with a remainder) and
// growing matchstick patterns.

import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, mulberry32, numOptions, pick, ri, shuffle, type Rng } from './util';
import { btn, clear, COLOURS, FILL_OF, h, NAME_OF, panel, say, seg, sfx, stepper } from './widgets';

const INK = '#1F1646';

// ---------- pure ----------

export const beadAt = <T>(cycle: T[], n: number): T => cycle[(n - 1) % cycle.length];
export const countIn = <T>(cycle: T[], n: number, x: T): number => {
  let c = 0;
  for (let i = 1; i <= n; i++) if (beadAt(cycle, i) === x) c++;
  return c;
};
export type Sticks = 'squares' | 'triangles' | 'grid';
export function sticks(kind: Sticks, n: number): number {
  return kind === 'squares' ? 3 * n + 1 : kind === 'triangles' ? 2 * n + 1 : 2 * n * (n + 1);
}

// ---------- drawing ----------

export function beadsSvg(beads: string[], o: { dots?: boolean; label?: string; numbers?: boolean; r?: number } = {}): string {
  const r = o.r ?? 18, gap = 6;
  let body = `<line x1="0" y1="${r + 6}" x2="${beads.length * (2 * r + gap) + (o.dots ? 60 : 10)}" y2="${r + 6}" stroke="${INK}" stroke-width="3"/>`;
  beads.forEach((b, i) => {
    const x = r + 4 + i * (2 * r + gap);
    body += `<circle cx="${x}" cy="${r + 6}" r="${r}" fill="${FILL_OF[b]}" stroke="${INK}" stroke-width="3"/>`;
    if (o.numbers) body += `<text x="${x}" y="${2 * r + 26}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="15" fill="${INK}">${i + 1}</text>`;
  });
  const W = beads.length * (2 * r + gap) + (o.dots ? 64 : 10);
  if (o.dots) body += `<text x="${W - 34}" y="${r + 12}" font-family="Fredoka, sans-serif" font-weight="700" font-size="30" fill="${INK}">…</text>`;
  const H = 2 * r + (o.numbers ? 34 : 14);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${o.label ?? `beads: ${beads.map((b) => NAME_OF[b]).join(', ')}`}">${body}</svg>`;
}

function beadOption(c: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 70" width="90" height="70" role="img" aria-label="a ${NAME_OF[c]} bead"><circle cx="45" cy="26" r="22" fill="${FILL_OF[c]}" stroke="${INK}" stroke-width="3"/><text x="45" y="62" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="16" fill="${INK}">${NAME_OF[c]}</text></svg>`;
}

export function sticksSvg(kind: Sticks, n: number, u = 40): string {
  const pad = 10;
  const seg_ = (x1: number, y1: number, x2: number, y2: number) => `<line x1="${pad + x1 * u}" y1="${pad + y1 * u}" x2="${pad + x2 * u}" y2="${pad + y2 * u}" stroke="#C9874A" stroke-width="6" stroke-linecap="round"/><circle cx="${pad + x2 * u}" cy="${pad + y2 * u}" r="4.5" fill="#E5484D"/>`;
  let body = '';
  let W = 0, H = 0;
  if (kind === 'squares') {
    for (let i = 0; i < n; i++) { body += seg_(i, 0, i + 1, 0) + seg_(i, 1, i + 1, 1) + seg_(i, 1, i, 0); }
    body += seg_(n, 1, n, 0);
    W = n; H = 1;
  } else if (kind === 'triangles') {
    const hgt = Math.sqrt(3) / 2;
    // Each triangle's 3 sides go into a set, so shared sides are drawn once.
    const edges = new Map<string, [number, number, number, number]>();
    const add = (x1: number, y1: number, x2: number, y2: number) => {
      const a = [x1, y1, x2, y2].map((v) => v.toFixed(2)).join(), b = [x2, y2, x1, y1].map((v) => v.toFixed(2)).join();
      if (!edges.has(a) && !edges.has(b)) edges.set(a, [x1, y1, x2, y2]);
    };
    for (let i = 0; i < n; i++) {
      if (i % 2 === 0) { const m = i / 2; add(m, hgt, m + 1, hgt); add(m, hgt, m + 0.5, 0); add(m + 1, hgt, m + 0.5, 0); }
      else { const m = (i - 1) / 2; add(m + 0.5, 0, m + 1.5, 0); add(m + 0.5, 0, m + 1, hgt); add(m + 1.5, 0, m + 1, hgt); }
    }
    for (const [x1, y1, x2, y2] of edges.values()) body += seg_(x1, y1, x2, y2);
    W = (n + 1) / 2; H = hgt;
  } else {
    for (let i = 0; i <= n; i++) for (let j = 0; j < n; j++) { body += seg_(j, i, j + 1, i) + seg_(i, j, i, j + 1); }
    W = n; H = n;
  }
  const w = W * u + pad * 2, hh = H * u + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w.toFixed(0)} ${hh.toFixed(0)}" width="${w.toFixed(0)}" height="${hh.toFixed(0)}" role="img" aria-label="${sticks(kind, n)} matchsticks">${body}</svg>`;
}

// ---------- challenge ----------

const WORDS = ['KANGAROO', 'MATHS', 'PUZZLE', 'CANADA', 'HOPPING'];

export function patternQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:pattern:${seed}:${level}`;
  if (level === 1) return beadQ(r, id, false);
  if (level === 2) return r() < 0.5 ? letterQ(r, id) : sticksQ(r, id, 'squares');
  return r() < 0.5 ? beadQ(r, id, true) : sticksQ(r, id, pick(r, ['triangles', 'grid'] as const));
}

function beadQ(r: Rng, id: string, count: boolean): LabQuestion {
  const L = ri(r, 3, 5);
  const palette = shuffle(r, COLOURS.map((c) => c.id)).slice(0, Math.min(L, 4));
  const cycle = Array.from({ length: L }, (_, i) => palette[i % palette.length]);
  // Make sure the cycle is not itself made of a shorter repeat.
  if (L === 4 && cycle[0] === cycle[2] && cycle[1] === cycle[3]) cycle[3] = palette.find((p) => p !== cycle[1] && p !== cycle[0]) ?? cycle[3];
  const shown = [...cycle, ...cycle];
  if (!count) {
    const N = ri(r, 17, 60);
    const ans = beadAt(cycle, N);
    const o = anyOptions(r, ans, shuffle(r, COLOURS.map((c) => c.id)), (x) => x, beadOption);
    const rem = N % L;
    return {
      id, topic: 'patterns', band: 'A', meta: { kind: 'bead', cycle, N }, optData: o.optData,
      text: `Roo threads beads in a pattern that repeats again and again. What colour is bead number **${N}**?`,
      fig: beadsSvg(shown, { dots: true, numbers: true, label: `the first ${shown.length} beads` }),
      opts: o.opts, ans: o.ans,
      hint: `The pattern repeats every ${L} beads. Divide ${N} by ${L}.`,
      steps: [`The pattern repeats every ${L} beads.`, `${N} = ${L} × ${Math.floor(N / L)} + ${rem}: ${Math.floor(N / L)} whole patterns, then ${rem || L} more ${rem ? '' : '(a remainder of 0 means the last bead of a pattern)'}.`, `Bead ${rem || L} of the pattern is **${NAME_OF[ans]}**.`],
      trick: 'Repeating cycles: use the remainder',
    };
  }
  const N = ri(r, 20, 50);
  const target = cycle[0];
  const ans = countIn(cycle, N, target);
  const per = cycle.filter((c) => c === target).length;
  const o = numOptions(r, ans, [Math.floor(N / L), Math.ceil(N / L) * per, Math.floor(N / L) * per, ans + 1, ans - 1, Math.round(N / palette.length)]);
  const q = Math.floor(N / L), rem = N % L;
  return {
    id, topic: 'patterns', band: 'C', meta: { kind: 'count', cycle, N, target },
    text: `The beads repeat in this pattern. How many of the first **${N}** beads are **${NAME_OF[target]}**?`,
    fig: beadsSvg(shown, { dots: true, numbers: true, label: `the first ${shown.length} beads` }),
    ...o,
    hint: `Count the ${NAME_OF[target]} beads in one pattern of ${L}, then think about how many whole patterns fit into ${N}.`,
    steps: [`One pattern of ${L} beads has ${per} ${NAME_OF[target]}.`, `${N} = ${L} × ${q} + ${rem}: ${q} whole patterns give ${q * per}.`, `The last ${rem} bead${rem === 1 ? '' : 's'} add ${ans - q * per} more: **${ans}** in all.`],
    trick: 'Whole cycles, then the leftover',
  };
}

function letterQ(r: Rng, id: string): LabQuestion {
  const word = pick(r, WORDS);
  const N = ri(r, 40, 120);
  const ans = beadAt([...word], N);
  const letters = [...new Set([...word, 'E', 'T', 'S', 'I'])];
  const o = anyOptions(r, ans, shuffle(r, letters), (x) => x, (x) => x);
  const rem = N % word.length;
  return {
    id, topic: 'patterns', band: 'B', meta: { kind: 'letter', word, N }, optData: o.optData,
    text: `The word ${word} is written again and again: ${word}${word}${word.slice(0, 3)}… What is letter number **${N}**?`,
    opts: o.opts, ans: o.ans,
    hint: `${word} has ${word.length} letters. Divide ${N} by ${word.length}.`,
    steps: [`The pattern repeats every ${word.length} letters.`, `${N} = ${word.length} × ${Math.floor(N / word.length)} + ${rem}.`, `So it is letter ${rem || word.length} of ${word}: **${ans}**.`],
    trick: 'Repeating cycles: use the remainder',
  };
}

function sticksQ(r: Rng, id: string, kind: Sticks): LabQuestion {
  const n = kind === 'grid' ? ri(r, 3, 5) : ri(r, 8, 25);
  const ans = sticks(kind, n);
  const names = { squares: 'squares in a row', triangles: 'triangles in a row', grid: `by ${n} grid of squares` };
  const shown = kind === 'grid' ? 2 : 3;
  const figs = Array.from({ length: shown }, (_, i) => sticksSvg(kind, i + 1, 32)).join(' ');
  const o = numOptions(r, ans, kind === 'grid' ? [4 * n * n, n * n * 2, 2 * n * (n + 1) - 2, (n + 1) * (n + 1), ans + 2 * n] : kind === 'squares' ? [4 * n, 3 * n, 3 * n + 2, 4 * n - 1, ans + 3] : [3 * n, 2 * n, 2 * n + 2, 3 * n - 1, ans + 2]);
  return {
    id, topic: 'patterns', band: kind === 'squares' ? 'B' : 'C', meta: { kind: 'sticks', sticks: kind, n },
    text: kind === 'grid' ? `Matchsticks make square grids like these. How many matchsticks are needed for a **${n} ${names.grid}**?` : `Matchsticks make ${names[kind]} like these. How many matchsticks are needed for **${n}** ${names[kind]}?`,
    fig: figs, ...o,
    hint: kind === 'squares' ? 'The first square needs 4 sticks. How many more does each new square need?' : kind === 'triangles' ? 'The first triangle needs 3 sticks. Each new triangle needs 2 more.' : 'Count the horizontal sticks and the vertical sticks separately.',
    steps: kind === 'squares' ? ['The first square needs 4 sticks.', 'Each new square shares one side, so it adds only 3.', `4 + 3 × ${n - 1} = **${ans}** (or 3 × ${n} + 1).`]
      : kind === 'triangles' ? ['The first triangle needs 3 sticks.', 'Each new triangle shares a side, so it adds 2.', `3 + 2 × ${n - 1} = **${ans}** (or 2 × ${n} + 1).`]
        : [`There are ${n + 1} rows of horizontal sticks, each ${n} long: ${(n + 1) * n}.`, `The vertical sticks are the same: another ${(n + 1) * n}.`, `${(n + 1) * n} × 2 = **${ans}**.`],
    trick: 'Count what each new piece adds',
  };
}

// ---------- play ----------

function beadTool(host: HTMLElement, ctx: PlayCtx) {
  let cycle = ['r', 'y', 'b'];
  let N = 100;
  const strip = h('div', { class: 'lab-pic lab-pic--beads' });
  const calc = h('div', { class: 'bead-calc' });
  const cyc = h('div', { class: 'lab-pic' });
  const paint = () => {
    cyc.innerHTML = cycle.length ? beadsSvg(cycle, { label: 'your pattern', r: 22 }) : '';
    const beads = Array.from({ length: 24 }, (_, i) => beadAt(cycle, i + 1));
    strip.innerHTML = cycle.length ? beadsSvg(beads, { numbers: true, dots: true, label: 'the first 24 beads', r: 15 }) : '';
    clear(calc);
    if (!cycle.length) { calc.append(h('p', null, 'Add some beads to make a pattern.')); return; }
    const L = cycle.length, q = Math.floor(N / L), rem = N % L;
    const ans = beadAt(cycle, N);
    calc.append(
      h('p', { class: 'lab-big' }, `${N} = ${L} × ${q} + ${rem}`),
      h('p', null, `${q} whole patterns of ${L}, then ${rem === 0 ? 'nothing left over: it is the LAST bead of a pattern' : `${rem} more: bead ${rem} of the pattern`}.`),
      h('div', { class: 'bead-answer' }, h('span', { class: 'bead-dot', style: { background: FILL_OF[ans] } }), h('b', null, `Bead ${N} is ${NAME_OF[ans]}.`)));
  };
  const add = (c: string) => { if (cycle.length >= 6) return; ctx.touched(); cycle.push(c); sfx.tap(); paint(); };
  const ns = stepper('Which bead?', N, 1, 999, (v) => { N = v; ctx.touched(); paint(); });
  const jump = (d: number) => { N = Math.max(1, Math.min(999, N + d)); ns.set(N); paint(); };
  host.append(
    h('div', { class: 'lab-row' },
      panel('Your repeating pattern (up to 6 beads)', h('div', { class: 'palette' }, COLOURS.map((c) => h('button', { type: 'button', class: 'swatch', style: { background: c.fill }, 'aria-label': `add a ${c.name} bead`, onclick: () => add(c.id) }))), cyc,
        h('div', { class: 'btn-row' }, btn('Remove last', () => { cycle.pop(); paint(); }, 'btn--small btn--white'), btn('Clear', () => { cycle = []; paint(); }, 'btn--small btn--white'))),
      panel('Find any bead', h('div', { class: 'btn-row' }, ns.el, btn('+10', () => jump(10), 'btn--small btn--white'), btn('+100', () => jump(100), 'btn--small btn--white')), calc)),
    strip,
    h('p', { class: 'lab-tip' }, 'Change the pattern length and keep bead 100. The remainder tells you where you land.'));
  paint();
}

function sticksTool(host: HTMLElement, ctx: PlayCtx) {
  let kind: Sticks = 'squares';
  let n = 3;
  const fig = h('div', { class: 'lab-pic lab-pic--sticks' });
  const out = h('p', { class: 'lab-big' });
  const table = h('table', { class: 'lab-table' });
  const paint = () => {
    fig.innerHTML = sticksSvg(kind, n, kind === 'grid' ? 44 : 52);
    out.textContent = `${sticks(kind, n)} matchsticks`;
    clear(table);
    table.append(h('thead', null, h('tr', null, h('th', null, kind === 'grid' ? 'Grid size' : kind === 'squares' ? 'Squares' : 'Triangles'), h('th', null, 'Matchsticks'), h('th', null, 'Added'))));
    const tb = h('tbody');
    for (let i = 1; i <= Math.max(n, 5); i++) tb.append(h('tr', { class: i === n ? 'ok' : '' }, h('td', null, kind === 'grid' ? `${i} × ${i}` : String(i)), h('td', null, String(sticks(kind, i))), h('td', null, i === 1 ? '' : `+${sticks(kind, i) - sticks(kind, i - 1)}`)));
    table.append(tb);
  };
  const ks = seg('Pattern', [['squares', 'Squares in a row'], ['triangles', 'Triangles in a row'], ['grid', 'Square grid']], kind, (v) => { kind = v; n = Math.min(n, v === 'grid' ? 6 : 10); ns.set(n); paint(); });
  const ns = stepper('Size', n, 1, 10, (v) => { n = kind === 'grid' ? Math.min(v, 6) : v; ns.set(n); ctx.touched(); paint(); });
  host.append(ks.el, h('div', { class: 'btn-row', style: 'margin-top:12px' }, ns.el, out), fig,
    h('div', { class: 'lab-row' }, panel('The table', table), panel('Spot the rule', h('p', null, 'Look at the "Added" column. When it is the same every time, the rule is: first one + (that number × the rest).'), h('p', { class: 'lab-tip' }, 'Squares in a row: 4, 7, 10, 13 … each new square adds 3 because it shares a side.'))));
  paint();
}

export const patternLab: LabModule = {
  play: (host, ctx) => {
    const area = h('div');
    const s = seg('Tool', [['beads', 'Bead machine'], ['sticks', 'Matchsticks']], 'beads', (v) => { clear(area); v === 'beads' ? beadTool(area, ctx) : sticksTool(area, ctx); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    beadTool(area, ctx);
  },
  challenge: (seed, level) => ({ kind: 'mc', q: patternQuestion(seed, level) }),
};
