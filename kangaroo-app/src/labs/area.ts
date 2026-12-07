// Area & Perimeter Lab: paint squares on squared paper and watch the area and
// the perimeter (the thick outline) change. Same area, different perimeters!

import type { BuildPuzzle, LabModule, LabQuestion, Level, PlayCtx, Puzzle } from './types';
import { mulberry32, numOptions, pick, ri } from './util';
import { btn, cellGrid, h, panel, say, seg, sfx } from './widgets';

const INK = '#1F1646';

// ---------- pure ----------

export type Cells = Set<string>;
const k = (i: number, j: number) => `${i},${j}`;
const parse = (s: string) => s.split(',').map(Number) as [number, number];

export function perimeterOf(cells: Cells): number {
  let p = 0;
  for (const c of cells) {
    const [i, j] = parse(c);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(k(i + di, j + dj))) p++;
  }
  return p;
}

export function isConnected(cells: Cells): boolean {
  if (cells.size === 0) return false;
  const start = cells.values().next().value as string;
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const [i, j] = parse(stack.pop()!);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = k(i + di, j + dj);
      if (cells.has(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
    }
  }
  return seen.size === cells.size;
}

export function rectangleOf(cells: Cells): { w: number; h: number } | null {
  if (!cells.size) return null;
  const pts = [...cells].map(parse);
  const is = pts.map((p) => p[0]), js = pts.map((p) => p[1]);
  const w = Math.max(...js) - Math.min(...js) + 1, hh = Math.max(...is) - Math.min(...is) + 1;
  return w * hh === cells.size ? { w, h: hh } : null;
}

export const minPerimeter = (A: number) => Math.min(...Array.from({ length: A }, (_, i) => 2 * (i + 1 + Math.ceil(A / (i + 1)))));
export const maxPerimeter = (A: number) => 2 * A + 2;

export interface AreaGoal { kind: 'rect' | 'ap' | 'min' | 'max'; A: number; P?: number }

export function checkGoal(g: AreaGoal, cells: Cells): { ok: boolean; tip?: string } {
  const A = cells.size;
  if (!A) return { ok: false, tip: 'Paint some squares first.' };
  if (!isConnected(cells)) return { ok: false, tip: 'Your shape must be one piece: squares join along their sides.' };
  if (A !== g.A) return { ok: false, tip: `Your shape has area ${A}. It needs area ${g.A}.` };
  const P = perimeterOf(cells);
  if (g.kind === 'rect') return rectangleOf(cells) ? { ok: true } : { ok: false, tip: 'That is not a rectangle yet: fill in the corners.' };
  if (g.kind === 'ap') return P === g.P ? { ok: true } : { ok: false, tip: `Perimeter is ${P}, it needs to be ${g.P}. ${P < g.P! ? 'Stretch the shape out.' : 'Make it more compact.'}` };
  if (g.kind === 'min') return P === minPerimeter(g.A) ? { ok: true } : { ok: false, tip: `Perimeter ${P}: you can make it smaller. Squash it into a square-ish block.` };
  return P === maxPerimeter(g.A) ? { ok: true } : { ok: false, tip: `Perimeter ${P}: you can make it bigger. Make it long and thin, with no squares touching on two sides.` };
}

export function goalShort(g: AreaGoal): string {
  if (g.kind === 'rect') return `Rectangle, area ${g.A}`;
  if (g.kind === 'ap') return `Area ${g.A}, perimeter ${g.P}`;
  return `Area ${g.A}, ${g.kind === 'min' ? 'smallest' : 'biggest'} perimeter`;
}

export function goalText(g: AreaGoal): string {
  if (g.kind === 'rect') return `Make a **rectangle** with area **${g.A}** squares.`;
  if (g.kind === 'ap') return `Make one shape with area **${g.A}** squares and perimeter **${g.P}**.`;
  if (g.kind === 'min') return `Make a shape with area **${g.A}** and the **smallest** possible perimeter.`;
  return `Make a shape with area **${g.A}** and the **biggest** possible perimeter.`;
}

/** Can some one-piece shape on a W×H board have area A and perimeter P? (Used to keep goals solvable.) */
export function apPossible(A: number, P: number): boolean {
  return P % 2 === 0 && P >= minPerimeter(A) && P <= maxPerimeter(A);
}

export function makeGoal(seed: number, level: Level): AreaGoal {
  const r = mulberry32(seed);
  if (level === 1) return { kind: 'rect', A: pick(r, [6, 8, 10, 12, 15, 16, 18]) };
  if (level === 2) {
    const A = ri(r, 5, 9);
    const ps: number[] = [];
    for (let P = minPerimeter(A); P <= maxPerimeter(A); P += 2) ps.push(P);
    return { kind: 'ap', A, P: pick(r, ps.slice(1)) };
  }
  return { kind: pick(r, ['min', 'max'] as const), A: ri(r, 6, 12) };
}

// ---------- the L-shape question ----------

export function lShapeSvg(W: number, H: number, a: number, b: number, u = 34): string {
  const pad = 40;
  // Outer rectangle W × H with an a × b rectangle cut from the top-right corner.
  const pts: [number, number][] = [[0, 0], [W - a, 0], [W - a, b], [W, b], [W, H], [0, H]];
  const P = pts.map(([x, y]) => `${pad + x * u},${pad + y * u}`).join(' ');
  const lab = (x: number, y: number, t: string) => `<text x="${pad + x * u}" y="${pad + y * u}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="21" fill="${INK}">${t}</text>`;
  let body = `<polygon points="${P}" fill="#BFD0FF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
  body += lab((W - a) / 2, -0.55, `${W - a} cm`) + lab(-0.9, H / 2, `${H} cm`) + lab(W / 2, H + 0.6, `${W} cm`) + lab(W + 0.95, (b + H) / 2, `${H - b} cm`) + lab(W - a / 2, b - 0.5, `${a} cm`) + lab(W - a - 0.85, b / 2, `${b} cm`);
  const w = W * u + pad * 2 + 20, hh = H * u + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" aria-label="an L-shape with its side lengths marked">${body}</svg>`;
}

export function lShapeQuestion(seed: number): LabQuestion {
  const r = mulberry32(seed);
  const W = ri(r, 5, 9), H = ri(r, 4, 7), a = ri(r, 2, W - 2), b = ri(r, 1, H - 2);
  const askP = r() < 0.6;
  const P = 2 * (W + H), A = W * H - a * b;
  const ans = askP ? P : A;
  const o = numOptions(r, ans, askP ? [A, P - 2 * a, P + 2 * b, P - a - b, W + H + a + b] : [W * H, P, A + a * b * 2, A - a, (W - a) * H]);
  return {
    id: `lab:area-l:${seed}`, topic: 'area', band: 'C', meta: { W, H, a, b, askP },
    text: askP ? 'What is the **perimeter** of this shape (in cm)?' : 'What is the **area** of this shape (in square cm)?',
    fig: lShapeSvg(W, H, a, b), ...o,
    hint: askP ? 'Slide the two short edges of the notch outwards. What shape do you get?' : 'Find the area of the big rectangle, then take away the missing corner.',
    steps: askP
      ? ['Slide the notch\'s edges out to the corner: the outline becomes the full rectangle.', `The rectangle is ${W} cm by ${H} cm.`, `Perimeter = 2 × (${W} + ${H}) = **${P}** cm. The notch does not change it!`]
      : [`Big rectangle: ${W} × ${H} = ${W * H} square cm.`, `Missing corner: ${a} × ${b} = ${a * b} square cm.`, `${W * H} − ${a * b} = **${A}** square cm.`],
    trick: askP ? 'Slide the edges: same perimeter' : 'Big rectangle minus the missing piece',
  };
}

// ---------- the board ----------

function board(rows: number, cols: number, onChange: (cells: Cells) => void): { el: HTMLElement; cells: Cells; set: (c: Cells) => void } {
  let cells: Cells = new Set();
  let mode: 'on' | 'off' = 'on';
  const outline = h('div', { class: 'area-outline', 'aria-hidden': 'true' });
  const g = cellGrid(rows, cols, {
    label: 'Squared paper. Tap or drag to paint squares.', cls: 'cellgrid--area',
    paint: (i, j, first) => {
      const key = k(i, j);
      if (first) mode = cells.has(key) ? 'off' : 'on';
      if (mode === 'on') cells.add(key); else cells.delete(key);
      sfx.tap();
      paint();
      onChange(cells);
    },
  });
  const paint = () => {
    g.cells.forEach((row, i) => row.forEach((b, j) => {
      const on = cells.has(k(i, j));
      b.classList.toggle('area--on', on);
      b.setAttribute('aria-label', `row ${i + 1}, column ${j + 1}: ${on ? 'painted' : 'empty'}`);
    }));
    let lines = '';
    for (const c of cells) {
      const [i, j] = parse(c);
      if (!cells.has(k(i - 1, j))) lines += `<line x1="${j}" y1="${i}" x2="${j + 1}" y2="${i}"/>`;
      if (!cells.has(k(i + 1, j))) lines += `<line x1="${j}" y1="${i + 1}" x2="${j + 1}" y2="${i + 1}"/>`;
      if (!cells.has(k(i, j - 1))) lines += `<line x1="${j}" y1="${i}" x2="${j}" y2="${i + 1}"/>`;
      if (!cells.has(k(i, j + 1))) lines += `<line x1="${j + 1}" y1="${i}" x2="${j + 1}" y2="${i + 1}"/>`;
    }
    outline.innerHTML = `<svg viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="none"><g stroke="#D2337C" stroke-width="0.09" stroke-linecap="round">${lines}</g></svg>`;
  };
  g.el.append(outline);
  paint();
  return { el: g.el, get cells() { return cells; }, set: (c) => { cells = new Set(c); paint(); onChange(cells); } };
}

function goalPuzzle(seed: number, level: Level): BuildPuzzle {
  const goal = makeGoal(seed, level);
  const minP = minPerimeter(goal.A), maxP = maxPerimeter(goal.A);
  return {
    kind: 'build', id: `lab:area:${seed}:${level}`,
    text: `${goalText(goal)} Paint squares on the grid (tap or drag).`,
    hint: goal.kind === 'rect' ? `Which two numbers multiply to make ${goal.A}?` : goal.kind === 'ap' ? 'Long, thin shapes have big perimeters; square-ish blocks have small ones.' : goal.kind === 'min' ? 'Make it as close to a square as you can.' : 'A straight line of squares has the biggest perimeter.',
    steps: goal.kind === 'rect'
      ? [`Area of a rectangle = width × height.`, `${goal.A} = ${factorPairs(goal.A).map(([a, b]) => `${a} × ${b}`).join(' = ')}.`, 'Any of those rectangles works.']
      : goal.kind === 'ap'
        ? [`Every square adds 4 edges; every place where two squares touch hides 2 of them.`, `With ${goal.A} squares the perimeter can be anything even from ${minP} (a compact block) to ${maxP} (a long line).`, `For ${goal.P}: start with a line and fold it up until the perimeter shrinks to ${goal.P}.`]
        : goal.kind === 'min'
          ? [`Compact shapes hide the most edges.`, `The smallest perimeter for ${goal.A} squares is ${minP}, from a block as close to a square as possible.`]
          : [`Every touching side hides 2 edges, so touch as little as possible.`, `A line of ${goal.A} squares has perimeter 2 × ${goal.A} + 2 = ${maxP}.`],
    trick: 'Same area, different perimeters',
    mount: (host) => {
      const out = h('p', { class: 'area-read' });
      const b = board(6, 8, (c) => { out.textContent = `Area ${c.size} · Perimeter ${perimeterOf(c)}`; });
      out.textContent = 'Area 0 · Perimeter 0';
      host.append(b.el, out, btn('Clear', () => b.set(new Set()), 'btn--small btn--white'));
      return {
        check: () => checkGoal(goal, b.cells),
        reveal: () => b.set(exampleShape(goal)),
      };
    },
  };
}

function factorPairs(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a * a <= n; a++) if (n % a === 0) out.push([a, n / a]);
  return out;
}

/** One shape that meets the goal on the 6 × 8 board (for "Show me how"): a block plus a tail. */
export function exampleShape(g: AreaGoal): Cells {
  if (g.kind === 'rect') {
    const [a, b] = factorPairs(g.A).filter(([x, y]) => x <= 6 && y <= 8).pop()!;
    const s: Cells = new Set();
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) s.add(k(i, j));
    return s;
  }
  const target = g.kind === 'ap' ? g.P! : g.kind === 'min' ? minPerimeter(g.A) : maxPerimeter(g.A);
  for (let w = 1; w <= 8; w++) for (let t = 0; t < g.A; t++) {
    const B = g.A - t, ww = Math.min(w, B);
    if (Math.ceil(B / ww) > 6) continue;
    const s: Cells = new Set();
    for (let n = 0; n < B; n++) s.add(k(Math.floor(n / ww), n % ww));
    // The tail runs right along the top row, then down the last column.
    let i = 0, j = ww, ok = true;
    for (let n = 0; n < t; n++) {
      if (j <= 7) { s.add(k(0, j)); j++; } else { i++; if (i > 5) { ok = false; break; } s.add(k(i, 7)); }
    }
    if (ok && s.size === g.A && isConnected(s) && perimeterOf(s) === target) return s;
  }
  return new Set();
}

// ---------- play ----------

const GOALS: (AreaGoal | null)[] = [null, { kind: 'rect', A: 12 }, { kind: 'ap', A: 6, P: 12 }, { kind: 'ap', A: 6, P: 14 }, { kind: 'max', A: 5 }, { kind: 'min', A: 10 }];

function paperTool(host: HTMLElement, ctx: PlayCtx) {
  let goal: AreaGoal | null = null;
  const area = h('b', { class: 'big-num' }, '0');
  const per = h('b', { class: 'big-num' }, '0');
  const note = say();
  const b = board(8, 10, (c) => {
    ctx.touched();
    area.textContent = String(c.size);
    per.textContent = String(perimeterOf(c));
    if (c.size && !isConnected(c)) note.set('Two pieces! Area still counts every square; the perimeter goes round each piece.', 'info');
    else if (goal) { const res = checkGoal(goal, c); note.set(res.ok ? 'Goal reached! 🎉' : '', res.ok ? 'good' : 'info'); if (res.ok) sfx.correct(); }
    else note.set(c.size ? (rectangleOf(c) ? `A ${rectangleOf(c)!.w} × ${rectangleOf(c)!.h} rectangle: area = ${rectangleOf(c)!.w} × ${rectangleOf(c)!.h}, perimeter = 2 × (${rectangleOf(c)!.w} + ${rectangleOf(c)!.h}).` : '') : '');
  });
  const goals = seg('Goal', GOALS.map((g, i) => [i, g ? goalShort(g) : 'Free draw'] as [number, string]), 0, (i) => { goal = GOALS[i]; b.set(new Set()); note.set(goal ? goalText(goal).replace(/\*\*/g, '') : ''); });
  host.append(goals.el,
    h('div', { class: 'lab-row lab-row--area' }, b.el,
      panel('Your shape', h('div', { class: 'stat-row' }, h('div', { class: 'stat', style: { '--c': '#BFD0FF' } }, 'Area', area, 'squares'), h('div', { class: 'stat', style: { '--c': '#FFC2DA' } }, 'Perimeter', per, 'edges')),
        note.el, h('div', { class: 'btn-row' }, btn('Clear', () => b.set(new Set()), 'btn--small btn--white')))),
    h('p', { class: 'lab-tip' }, 'The pink outline is the perimeter. Paint 6 squares in a line, then in a 2 × 3 block. Same area, but which perimeter is bigger?'));
}

export const areaLab: LabModule = {
  play: (host, ctx) => paperTool(host, ctx),
  challenge: (seed, level): Puzzle => (level === 3 && seed % 2 === 0 ? { kind: 'mc', q: lShapeQuestion(seed) } : goalPuzzle(seed, level)),
};
