// Magic Sums Lab: magic triangles (1–6 and 1–9) and the 3 × 3 magic square.
// The "total trick": add up all the sides and the corners are counted twice.

import type { BuildPuzzle, LabModule, Level, PlayCtx } from './types';
import { mulberry32, pick, shuffle, type Rng } from './util';
import { btn, clear, h, panel, placeBoard, say, seg, sfx, stepper } from './widgets';

const INK = '#1F1646';

export interface Shape {
  id: 'tri6' | 'tri9' | 'sq9';
  name: string;
  nums: number[];
  lines: number[][];
  lineName: (i: number) => string;
  pos: [number, number][];
  corners: number[];
  targets: number[];
}

export const SHAPES: Record<Shape['id'], Shape> = {
  tri6: {
    id: 'tri6', name: 'Triangle with 1 to 6', nums: [1, 2, 3, 4, 5, 6],
    lines: [[0, 3, 1], [1, 4, 2], [2, 5, 0]], lineName: (i) => ['Left side', 'Bottom side', 'Right side'][i],
    pos: [[50, 12], [12, 86], [88, 86], [31, 49], [50, 86], [69, 49]], corners: [0, 1, 2], targets: [9, 10, 11, 12],
  },
  tri9: {
    id: 'tri9', name: 'Triangle with 1 to 9', nums: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    lines: [[0, 3, 4, 1], [1, 5, 6, 2], [2, 7, 8, 0]], lineName: (i) => ['Left side', 'Bottom side', 'Right side'][i],
    pos: [[50, 10], [10, 88], [90, 88], [36.7, 36], [23.3, 62], [36.7, 88], [63.3, 88], [76.7, 62], [63.3, 36]], corners: [0, 1, 2], targets: [17, 18, 19, 20, 21, 22, 23],
  },
  sq9: {
    id: 'sq9', name: 'Magic square with 1 to 9', nums: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    lines: [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]],
    lineName: (i) => ['Top row', 'Middle row', 'Bottom row', 'Left column', 'Middle column', 'Right column', 'Diagonal ⟍', 'Diagonal ⟋'][i],
    pos: [[20, 20], [50, 20], [80, 20], [20, 50], [50, 50], [80, 50], [20, 80], [50, 80], [80, 80]], corners: [], targets: [15],
  },
};

// ---------- pure ----------

const cache = new Map<string, number[][]>();
/** Every way to fill the shape so each line adds to target (backtracking search, cached). */
export function magicSolutions(shape: Shape, target: number): number[][] {
  const key = `${shape.id}/${target}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const n = shape.nums.length;
  const vals: number[] = Array(n).fill(0);
  const used = new Set<number>();
  // Check each line as soon as its last circle is filled.
  const linesAt: number[][][] = Array.from({ length: n }, () => []);
  shape.lines.forEach((l) => linesAt[Math.max(...l)].push(l));
  const out: number[][] = [];
  const go = (k: number) => {
    if (k === n) { out.push(vals.slice()); return; }
    for (const x of shape.nums) {
      if (used.has(x)) continue;
      vals[k] = x;
      if (!linesAt[k].every((l) => l.reduce((a, i) => a + vals[i], 0) === target)) continue;
      used.add(x); go(k + 1); used.delete(x);
    }
  };
  go(0);
  cache.set(key, out);
  return out;
}

export function lineSums(shape: Shape, vals: (number | null)[]): (number | null)[] {
  return shape.lines.map((l) => (l.every((i) => vals[i] != null) ? l.reduce((a, i) => a + (vals[i] as number), 0) : null));
}

export function checkMagic(shape: Shape, target: number, vals: (number | null)[]): { ok: boolean; tip?: string } {
  if (vals.some((v) => v == null)) return { ok: false, tip: 'Fill every circle first.' };
  if (new Set(vals).size !== vals.length) return { ok: false, tip: 'Each number can only be used once.' };
  const sums = lineSums(shape, vals);
  const bad = sums.findIndex((s) => s !== target);
  return bad < 0 ? { ok: true } : { ok: false, tip: `${shape.lineName(bad)} adds up to ${sums[bad]}, not ${target}.` };
}

export interface MagicPuzzle { shape: Shape['id']; target: number; given: (number | null)[]; solution: number[] }

export function makeMagic(r: Rng, level: Level): MagicPuzzle {
  const id: Shape['id'] = level === 3 ? pick(r, ['sq9', 'tri9'] as const) : 'tri6';
  const shape = SHAPES[id];
  const targets = shape.targets.filter((t) => magicSolutions(shape, t).length > 0);
  const target = pick(r, targets);
  const solution = pick(r, magicSolutions(shape, target));
  const nGiven = id === 'tri6' ? (level === 1 ? 3 : 1) : 3;
  // Level 1 gives the corners away (the hard part); level 2 gives one edge circle.
  const pool = id === 'tri6' && level === 1 ? shape.corners : id === 'tri6' ? [3, 4, 5] : shuffle(r, solution.map((_, i) => i)).filter((i) => id !== 'sq9' || i !== 4);
  const keep = new Set(shuffle(r, pool).slice(0, nGiven));
  return { shape: id, target, given: solution.map((v, i) => (keep.has(i) ? v : null)), solution };
}

// ---------- the board (play and challenge) ----------

function board(shape: Shape, onChange: () => void): { el: HTMLElement; tray: HTMLElement; pb: ReturnType<typeof placeBoard> } {
  const wrap = h('div', { class: `magic magic--${shape.id}` });
  let lines = '';
  if (shape.id === 'sq9') {
    lines = `<rect x="5" y="5" width="90" height="90" rx="4" fill="#fff" stroke="${INK}" stroke-width="1.6"/><path d="M35 5 V95 M65 5 V95 M5 35 H95 M5 65 H95" stroke="${INK}" stroke-width="1.2"/>`;
  } else {
    const [a, b, c] = shape.corners.map((i) => shape.pos[i]);
    lines = `<polygon points="${a.join(',')} ${b.join(',')} ${c.join(',')}" fill="#FFF4D1" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  }
  wrap.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
  const spots = shape.pos.map(([x, y], i) => {
    const b = h('button', { type: 'button', class: `spot magic__spot ${shape.corners.includes(i) ? 'magic__spot--corner' : ''}`, style: { left: `${x}%`, top: `${y}%` }, 'data-name': shape.corners.includes(i) ? `Corner ${shape.corners.indexOf(i) + 1}` : `Circle ${i + 1}` }) as HTMLButtonElement;
    wrap.append(b);
    return b;
  });
  const pb = placeBoard(shape.nums, spots);
  pb.onChange(onChange);
  return { el: wrap, tray: pb.tray, pb };
}

function sumsList(shape: Shape, target: number | null, vals: (number | null)[]): HTMLElement {
  const sums = lineSums(shape, vals);
  return h('ul', { class: 'sum-chips' }, shape.lines.map((l, i) => {
    const s = sums[i];
    const ok = s != null && target != null && s === target;
    return h('li', { class: `sum-chip ${s == null ? '' : ok ? 'sum-chip--ok' : target != null ? 'sum-chip--off' : ''}` },
      h('b', null, shape.lineName(i)), ': ', l.map((k) => (vals[k] == null ? '□' : String(vals[k]))).join(' + '), s != null ? ` = ${s}` : '', ok ? ' ✓' : '');
  }));
}

export function magicPuzzle(seed: number, level: Level): BuildPuzzle {
  const r = mulberry32(seed);
  const pz = makeMagic(r, level);
  const shape = SHAPES[pz.shape];
  const what = shape.id === 'sq9' ? 'every row, every column and both diagonals' : 'each side of the triangle';
  const cornerSum = shape.id === 'tri6' ? 3 * pz.target - 21 : shape.id === 'tri9' ? 3 * pz.target - 45 : 0;
  return {
    kind: 'build', id: `lab:magic:${seed}:${level}`,
    text: `Put the numbers ${shape.nums[0]} to ${shape.nums[shape.nums.length - 1]} in the circles, once each, so that ${what} adds up to **${pz.target}**. Some numbers are already in place. Tap a number, then tap a circle.`,
    hint: shape.id === 'sq9' ? 'The middle square is always 5. Opposite squares add up to 10.' : `Total trick: the corners must add up to ${cornerSum}.`,
    steps: shape.id === 'sq9'
      ? ['All 9 numbers add to 45, and the 3 rows share them out, so each line is 45 ÷ 3 = 15.', 'The middle number is in 4 lines; only 5 works there.', 'Even numbers go in the corners, odd numbers in the middles of the edges. Then fill in the rest so each line makes 15.']
      : [`Add all three sides: 3 × ${pz.target} = ${3 * pz.target}.`, `That uses every number once (${shape.id === 'tri6' ? '1 + … + 6 = 21' : '1 + … + 9 = 45'}) plus the corners a second time.`, `So the corners add up to ${3 * pz.target} − ${shape.id === 'tri6' ? 21 : 45} = ${cornerSum}. Choose the corners first, then fill in the edges.`],
    trick: 'The total trick: corners count twice',
    mount: (host) => {
      const sums = h('div');
      const b = board(shape, () => { clear(sums); sums.append(sumsList(shape, pz.target, b.pb.values())); });
      b.pb.setAll(pz.given);
      b.pb.lock(pz.given.map((v, i) => (v != null ? i : -1)).filter((i) => i >= 0));
      host.append(h('div', { class: 'lab-row' }, h('div', null, b.el), h('div', null, b.tray, sums)));
      return {
        check: () => checkMagic(shape, pz.target, b.pb.values()),
        reveal: () => b.pb.setAll(pz.solution),
      };
    },
  };
}

// ---------- play ----------

function magicTool(host: HTMLElement, ctx: PlayCtx, id: Shape['id']) {
  const shape = SHAPES[id];
  let target = shape.targets[Math.floor(shape.targets.length / 2)];
  const sums = h('div');
  const trick = h('div');
  const note = say();
  const b = board(shape, () => { ctx.touched(); paint(); });
  const paint = () => {
    const vals = b.pb.values();
    clear(sums); sums.append(sumsList(shape, target, vals));
    clear(trick);
    if (shape.id === 'sq9') {
      trick.append(h('p', null, 'All the numbers 1 to 9 add up to 45. Three rows use them all, so each row must make 45 ÷ 3 = ', h('b', null, '15'), '.'), h('p', null, 'The middle number is in 4 different lines. Try 5 there!'));
    } else {
      const all = shape.id === 'tri6' ? 21 : 45;
      const need = 3 * target - all;
      const cs = shape.corners.map((i) => vals[i]);
      const have = cs.every((v) => v != null) ? (cs as number[]).reduce((a, c) => a + c, 0) : null;
      trick.append(h('p', null, `Three sides: 3 × ${target} = ${3 * target}. All the numbers add to ${all}, and the corners get counted twice, so:`),
        h('p', { class: 'lab-big' }, `corners = ${3 * target} − ${all} = ${need}`),
        h('p', null, have == null ? 'Put numbers in all 3 corners to compare.' : have === need ? `Your corners add to ${have}. ✓ Now fill the edges!` : `Your corners add to ${have}. They need to make ${need}.`));
    }
    const res = checkMagic(shape, target, vals);
    if (res.ok) { note.set('Magic! Every line adds up the same.', 'good'); sfx.correct(); }
    else note.set(vals.every((v) => v != null) ? (res.tip ?? '') : '', 'tip');
  };
  const tgt = shape.id === 'sq9' ? null : stepper('Every side adds to', target, shape.targets[0], shape.targets[shape.targets.length - 1], (v) => { target = v; paint(); });
  host.append(
    h('div', { class: 'btn-row' }, tgt?.el ?? null,
      btn('Clear', () => b.pb.setAll(shape.nums.map(() => null)), 'btn--small btn--white'),
      btn('Show me one', () => { const sol = magicSolutions(shape, target); if (sol.length) { b.pb.setAll(pick(Math.random, sol)); } else note.set(`No way works with ${target}! Try another total.`, 'tip'); }, 'btn--small btn--white')),
    h('div', { class: 'lab-row' }, h('div', null, b.el, note.el), h('div', null, panel('Numbers', b.tray, sums), panel('The total trick', trick))));
  paint();
}

export const magicLab: LabModule = {
  play: (host, ctx) => {
    const area = h('div');
    const s = seg('Shape', [['tri6', 'Triangle 1–6'], ['tri9', 'Triangle 1–9'], ['sq9', 'Magic square']], 'tri6', (v) => { clear(area); magicTool(area, ctx, v); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    magicTool(area, ctx, 'tri6');
  },
  challenge: (seed, level) => magicPuzzle(seed, level),
};
