// Brute-force solvers, one per bank question. Each one works the answer out
// from scratch (search, simulation, or folding a net in 3D) without looking
// at the stored key. bank.test.ts then checks that the answer matches exactly
// one option and that it is the keyed option.

import type { Question } from '../../src/bank/types';
import {
  SUDOKU4, TRACE_GRAPHS, ROADS, WHEEL, SPINNERS,
} from '../../src/bank/q-logic';
import {
  NET_A1, NET_B1, NET_C1, STACK_A1, STACK_B1, STACK_C1, FOLD_A1, FOLD_B1, TURN_A1, MIRROR_CLOCK_B1, TURN_C1,
  GEARS_A1, GEARS_C1, AREA_A1, AREA_C1,
} from '../../src/bank/q-space';

/** A solver returns a number, a string (compared with the option text), or { index }. */
export type Answer = number | string | { index: number };
export type Solver = (q: Question) => Answer;

// ---------- helpers ----------

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const digitsOf = (n: number) => String(n).split('').map(Number);
const dsum = (n: number) => digitsOf(n).reduce((a, b) => a + b, 0);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n: number, d: number) => { const g = gcd(n, d); return `${n / g}/${d / g}`; };
const fracVal = (s: string) => { const m = /(\d+)\/(\d+)/.exec(s)!; return Number(m[1]) / Number(m[2]); };

function perms<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs.slice()];
  const out: T[][] = [];
  xs.forEach((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).forEach((p) => out.push([x, ...p])));
  return out;
}

function only<T>(xs: T[], what: string): T {
  const u = [...new Set(xs.map((x) => JSON.stringify(x)))];
  if (u.length !== 1) throw new Error(`${what}: expected exactly one answer, found ${u.length}: ${u.join(' | ')}`);
  return JSON.parse(u[0]);
}

function argmax(xs: number[]): number {
  const m = Math.max(...xs);
  if (xs.filter((x) => x === m).length !== 1) throw new Error('tie for the maximum');
  return xs.indexOf(m);
}

/** Evaluate +, −, ×, ÷ with normal order of operations (no eval of strings from elsewhere). */
function calc(expr: string): number {
  const toks = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').match(/\d+|[-+*/]/g)!;
  let i = 0;
  const term = (): number => {
    let v = Number(toks[i++]);
    while (toks[i] === '*' || toks[i] === '/') { const op = toks[i++]; const w = Number(toks[i++]); v = op === '*' ? v * w : v / w; }
    return v;
  };
  let v = term();
  while (toks[i] === '+' || toks[i] === '-') { const op = toks[i++]; const w = term(); v = op === '+' ? v + w : v - w; }
  return v;
}

// ---------- cube nets: fold the net in 3D ----------

type V3 = [number, number, number];
const neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
const key3 = (v: V3) => v.join(',');
const det3 = (a: V3, b: V3, c: V3) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);

/**
 * Fold a net drawn as seen from above (pictures on top). The first square stays
 * flat as the top face; every other square folds down, away from the viewer, so
 * the pictures end up on the outside. Returns each square's outward normal.
 */
export function foldNet(rows: string[]): { normals: V3[]; valid: boolean } {
  const cells: [number, number][] = [];
  rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'x') cells.push([r, c]); }));
  const idx = new Map(cells.map(([r, c], i) => [`${r},${c}`, i]));
  const state: { n: V3; e: V3; no: V3 }[] = [];
  state[0] = { n: [0, 0, 1], e: [1, 0, 0], no: [0, 1, 0] };
  const queue = [0];
  while (queue.length) {
    const i = queue.shift()!;
    const [r, c] = cells[i];
    const s = state[i];
    const nbrs: [number, number, { n: V3; e: V3; no: V3 }][] = [
      [r, c + 1, { n: s.e, e: neg(s.n), no: s.no }],
      [r, c - 1, { n: neg(s.e), e: s.n, no: s.no }],
      [r - 1, c, { n: s.no, e: s.e, no: neg(s.n) }],
      [r + 1, c, { n: neg(s.no), e: s.e, no: s.n }],
    ];
    for (const [rr, cc, st] of nbrs) {
      const j = idx.get(`${rr},${cc}`);
      if (j != null && !state[j]) { state[j] = st; queue.push(j); }
    }
  }
  const normals = state.map((s) => s.n);
  const valid = cells.length === 6 && new Set(normals.map(key3)).size === 6;
  return { normals, valid };
}

/** Can a cube with these labels show [top, left, right] when seen from a top corner? */
function cubeShows(labels: string[], normals: V3[], [t, l, r]: string[]): boolean {
  const n = (s: string) => normals[labels.indexOf(s)];
  const nt = n(t), nl = n(l), nr = n(r);
  if (!nt || !nl || !nr) return false;
  return det3(nl, nr, nt) === 1;
}

// ---------- grids ----------

const rot90 = (g: string[]) => g[0].split('').map((_, c) => g.map((row) => row[c]).reverse().join(''));
const flipH = (g: string[]) => g.map((row) => row.split('').reverse().join(''));
const same = (a: string[], b: string[]) => a.join('/') === b.join('/');
const matchGrid = (target: string[], opts: string[][]) => ({ index: only(opts.map((o, i) => (same(o, target) ? i : -1)).filter((i) => i >= 0), 'grid match') });

function perimeterOf(rows: string[]): number {
  let p = 0;
  const filled = (r: number, c: number) => (rows[r]?.[c] ?? ' ') !== ' ';
  rows.forEach((row, r) => [...row].forEach((_, c) => {
    if (!filled(r, c)) return;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!filled(r + dr, c + dc)) p++;
  }));
  return p;
}

// ---------- folding paper ----------

type Cell = [number, number];
function unfoldHoles(n: number, folds: string[], hole: Cell): Cell[] {
  let w = n, h = n;
  let layers = new Map<string, Cell[]>();
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) layers.set(`${r},${c}`, [[r, c]]);
  for (const f of folds) {
    const next = new Map<string, Cell[]>();
    if (f === 'L' || f === 'R') {
      const nw = w / 2;
      for (let r = 0; r < h; r++) for (let c = 0; c < nw; c++) {
        const keep = f === 'L' ? c : nw + c;
        const over = f === 'L' ? w - 1 - c : nw - 1 - c;
        next.set(`${r},${c}`, [...layers.get(`${r},${keep}`)!, ...layers.get(`${r},${over}`)!]);
      }
      w = nw;
    } else {
      const nh = h / 2;
      for (let r = 0; r < nh; r++) for (let c = 0; c < w; c++) {
        const keep = f === 'U' ? r : nh + r;
        const over = f === 'U' ? h - 1 - r : nh - 1 - r;
        next.set(`${r},${c}`, [...layers.get(`${keep},${c}`)!, ...layers.get(`${over},${c}`)!]);
      }
      h = nh;
    }
    layers = next;
  }
  return layers.get(`${hole[0]},${hole[1]}`)!;
}
const holeKey = (hs: Cell[]) => hs.map((x) => x.join(',')).sort().join(' ');

/** Fold a strip in half k times (always the same way), unfold, and count the creases. */
function stripCreases(k: number): number {
  const N = 2 ** k * 4;
  // y(x): where original point x lands in the folded strip.
  let len = N;
  const pos = range(0, N).map((x) => x);
  for (let i = 0; i < k; i++) {
    const half = len / 2;
    for (let j = 0; j < pos.length; j++) if (pos[j] > half) pos[j] = len - pos[j];
    len = half;
  }
  let creases = 0;
  for (let x = 1; x < N; x++) {
    const a = pos[x] - pos[x - 1], b = pos[x + 1] - pos[x];
    if (a * b < 0) creases++;
  }
  return creases;
}

// ---------- seven-segment mirror clock ----------

const SEG: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' };
const MIRROR_SEG: Record<string, string> = { a: 'a', b: 'f', c: 'e', d: 'd', e: 'c', f: 'b', g: 'g' };
function mirrorPicture(time: string): string {
  return [...time].reverse().map((ch) => (ch === ':' ? ':' : [...SEG[ch]].map((s) => MIRROR_SEG[s]).sort().join(''))).join('|');
}
function readPicture(pic: string): string {
  const back: Record<string, string> = Object.fromEntries(Object.entries(SEG).map(([d, s]) => [[...s].sort().join(''), d]));
  back.ef = '1'; // a 1 drawn on the left-hand segments still reads as 1
  return pic.split('|').map((p) => (p === ':' ? ':' : back[p] ?? '?')).join('');
}

// ---------- graphs ----------

function connected(n: number, edges: [number, number][]): boolean {
  const used = new Set(edges.flat());
  const adj = range(0, n - 1).map(() => [] as number[]);
  edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const start = edges[0][0];
  const seen = new Set([start]);
  const st = [start];
  while (st.length) { const v = st.pop()!; for (const w of adj[v]) if (!seen.has(w)) { seen.add(w); st.push(w); } }
  return [...used].every((v) => seen.has(v));
}

/** One-stroke drawing exists: try every order of the edges (small graphs only). */
function traceable(n: number, edges: [number, number][]): boolean {
  const m = edges.length;
  const used = Array(m).fill(false);
  const dfs = (v: number, left: number): boolean => {
    if (left === 0) return true;
    for (let i = 0; i < m; i++) {
      if (used[i]) continue;
      const [a, b] = edges[i];
      if (a !== v && b !== v) continue;
      used[i] = true;
      if (dfs(a === v ? b : a, left - 1)) return true;
      used[i] = false;
    }
    return false;
  };
  return range(0, n - 1).some((v) => dfs(v, m));
}

function chromatic(n: number, edges: [number, number][]): number {
  for (let k = 1; k <= n; k++) {
    const col = Array(n).fill(0);
    const go = (i: number): boolean => {
      if (i === n) return edges.every(([a, b]) => col[a] !== col[b]);
      for (let c = 0; c < k; c++) { col[i] = c; if (edges.every(([a, b]) => a >= i || b >= i || col[a] !== col[b]) && go(i + 1)) return true; }
      return false;
    };
    if (go(0)) return k;
  }
  return n;
}

// ---------- sudoku ----------

function sudoku4(givens: number[][]): number[][][] {
  const g = givens.map((r) => r.slice());
  const sols: number[][][] = [];
  const ok = (r: number, c: number, v: number) => {
    for (let i = 0; i < 4; i++) if (g[r][i] === v || g[i][c] === v) return false;
    const br = r - (r % 2), bc = c - (c % 2);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (g[br + i][bc + j] === v) return false;
    return true;
  };
  const go = (k: number) => {
    if (k === 16) { sols.push(g.map((r) => r.slice())); return; }
    const r = Math.floor(k / 4), c = k % 4;
    if (g[r][c]) { go(k + 1); return; }
    for (let v = 1; v <= 4; v++) if (ok(r, c, v)) { g[r][c] = v; go(k + 1); g[r][c] = 0; }
  };
  // Givens must not clash with each other.
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (g[r][c]) { const v = g[r][c]; g[r][c] = 0; if (!ok(r, c, v)) return []; g[r][c] = v; }
  go(0);
  return sols;
}

// ---------- games ----------

/** win[n] for the player to move: normal play (last counter wins) or misère. */
function takeGame(max: number, take: number[], misere: boolean): boolean[] {
  const win: boolean[] = [];
  for (let n = 0; n <= max; n++) {
    if (n === 0) { win[n] = misere; continue; } // no counters: previous player took the last one
    win[n] = take.some((t) => t <= n && !win[n - t]);
  }
  return win;
}

// ---------- the solvers ----------

export const SOLVERS: Record<string, Solver> = {
  // speed
  'speed-A1': () => 9 + 99 + 999,
  'speed-A2': (q) => ({ index: argmax(q.opts.map(calc)) }),
  'speed-A3': () => 25 * 4 * 7,
  'speed-A4': () => only(range(1, 50).filter((n) => 8 * n === 96), 'hops'),
  'speed-B1': () => range(1, 20).reduce((a, b) => a + b, 0),
  'speed-B2': () => only(range(1, 100).filter((x) => x * 7 === 91), 'box') + 7,
  'speed-B3': () => only(range(1, 63).filter((b) => 63 / b === 36 / 4), 'box'),
  'speed-B4': () => only(range(1, 216).filter((n) => n * 6 === 216), 'start') / 6,
  'speed-C1': () => 999 * 25 + 25,
  'speed-C2': () => { const f = range(1, 10).reduce((a, b) => a * b, 1); return String(f).length - String(f).replace(/0+$/, '').length; },
  'speed-C3': () => range(1, 100).find((k) => Number.isInteger(Math.sqrt(12 * k)))!,
  'speed-C4': () => {
    const sols: number[] = [];
    for (const t of range(1, 30)) for (const c of range(1, 30)) for (const s of range(1, 30)) if (3 * t === 27 && t + c === 15 && c * s === 30) sols.push(s);
    return only(sols, 'square');
  },

  // digits
  'digits-A1': () => Math.max(...perms([3, 8, 1, 6]).map((p) => Number(p.join(''))).filter((n) => n % 2 === 0)),
  'digits-A2': () => range(1, 20).map(String).join('').length,
  'digits-A3': () => only(range(100, 999).filter((n) => { const [h, t, o] = digitsOf(n); return h === 4 && t === 2 * o && h + t + o === 13; }), 'number'),
  'digits-A4': () => {
    const d = [...'5071'];
    const outs: number[] = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const e = d.slice(); [e[i], e[j]] = [e[j], e[i]]; if (e[0] !== '0') outs.push(Number(e.join(''))); }
    return Math.max(...outs);
  },
  'digits-B1': () => range(10, 99).filter((n) => dsum(n) === 7).length,
  'digits-B2': (q) => {
    // Sums reachable with exactly five odd numbers (1, 3, 5, …).
    let reach = new Set([0]);
    for (let k = 0; k < 5; k++) { const nx = new Set<number>(); reach.forEach((s) => { for (let o = 1; s + o <= 100; o += 2) nx.add(s + o); }); reach = nx; }
    return { index: only(q.opts.map((o, i) => (reach.has(Number(o)) ? i : -1)).filter((i) => i >= 0), 'possible total') };
  },
  'digits-B3': () => range(1, 100).join('').split('').filter((c) => c === '7').length,
  'digits-B4': () => range(100, 999).find((n) => digitsOf(n).reduce((a, b) => a * b, 1) === 24)!,
  'digits-C1': () => range(100, 999).filter((n) => dsum(n) === 5).length,
  'digits-C2': () => range(100, 9999).filter((n) => { const d = digitsOf(n); return d.every((x, i) => i === 0 || x === d[i - 1] + 1); }).length,
  'digits-C3': () => { const all = perms([1, 3, 5, 7, 9]).map((p) => Number(p.join(''))); return Math.max(...all) - Math.min(...all); },
  'digits-C4': () => only(range(1, 500).filter((n) => range(1, n).map(String).join('').length === 192), 'pages'),

  // words
  'words-A1': () => 3 * only(range(1, 48).filter((s) => s + 3 * s === 48), 'Sam'),
  'words-A2': () => only(range(0, 26).filter((b) => b + (b + 4) === 26), 'boys') + 4,
  'words-A3': () => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].length * 12,
  'words-A4': () => only(range(0, 29).filter((x) => 2 * x + 5 === 29), 'number'),
  'words-B1': () => `${only(range(0, 110).filter((e) => e + (e + 100) === 110), 'eraser')}¢`,
  'words-B2': () => 8 + only(range(0, 100).filter((t) => 32 + t === 3 * (8 + t)), 'years'),
  'words-B3': () => { const s: number[] = []; for (const a of range(1, 1300)) for (const m of [1300 - 4 * a]) if (m > 0 && 2 * a + m === 900) s.push(a); return only(s, 'apple'); },
  'words-B4': () => only(range(0, 20).filter((g) => 4 * g + 2 * (20 - g) === 56), 'goats'),
  'words-C1': () => only(range(1, 200).filter((s) => { if (s % 2) return false; let x = s / 2 - 3; if (x < 0 || x % 2) return false; x = x / 2; return x === 7; }), 'stickers'),
  'words-C2': () => only(range(1, 60).filter((s) => 4 * s + 20 === 2 * (s + 20)), 'son'),
  'words-C3': () => { const s: number[] = []; for (const c of range(0, 90)) { const b = 2 * c, a = b + 10; if (a + b + c === 90) s.push(a); } return only(s, 'Ana'); },
  'words-C4': () => only(range(0, 14).filter((b) => 5 * b + 2 * (14 - b) === 43), 'bills'),

  // fractions
  'fractions-A1': () => { const rows = ['rr..', 'r...', '....']; const all = rows.join('').length; const sh = rows.join('').replace(/\./g, '').length; return frac(sh, all); },
  'fractions-A2': () => only(range(0, 20).filter((x) => x * 4 === 20 * 3), 'part'),
  'fractions-A3': () => 8 - 8 / 4 - 3,
  'fractions-A4': (q) => ({ index: argmax(q.opts.map(fracVal)) }),
  'fractions-B1': () => only(range(1, 200).filter((n) => n * 2 === 24 * 3), 'number') / 2,
  'fractions-B2': () => only(range(0, 750).filter((j) => 4 * j === 750 - j), 'juice'),
  'fractions-B3': () => only(range(1, 200).filter((n) => n % 5 === 0 && (3 * n) / 5 - (2 * n) / 5 === 8), 'class'),
  'fractions-B4': () => (300 / 4) * 10,
  'fractions-C1': () => `$${only(range(1, 500).filter((m) => { if (m % 3) return false; const left = m - m / 3; if (left % 4) return false; return left - left / 4 === 12; }), 'money')}`,
  'fractions-C2': () => 5 * only(range(1, 100).filter((k) => (3 * k + 6) * 4 === 5 * k * 3), 'k'),
  'fractions-C3': () => { const s: number[] = []; for (const w of range(1, 2000)) { if (w % 3) continue; const b = 700 - (2 * w) / 3; if (b > 0 && b + w / 3 === 450) s.push(b); } return only(s, 'bottle'); },
  'fractions-C4': () => { let n = 1, d = 1; for (const [a, b] of [[1, 2], [2, 3], [3, 4]]) { n *= a; d *= b; } return frac(n, d); },

  // logic
  'logic-A1': () => { const people = ['Ali', 'Bea', 'Cy']; return only(perms(['cat', 'dog', 'fish']).filter((p) => p[0] !== 'cat' && p[1] === 'dog').map((p) => people[p.indexOf('fish')]), 'fish'); },
  'logic-A2': () => only(perms(['Dan', 'Eva', 'Fay', 'Gus']).filter((p) => p.indexOf('Dan') < p.indexOf('Eva') && p.indexOf('Fay') > p.indexOf('Eva') && p.indexOf('Gus') < p.indexOf('Dan')).map((p) => p[3]), 'last'),
  'logic-A3': () => range(1, 8).find((n) => {
    for (let code = 0; code < 3 ** n; code++) { const cols = range(0, n - 1).map((i) => Math.floor(code / 3 ** i) % 3); if (new Set(cols).size === n) return false; }
    return true;
  })!,
  'logic-A4': () => only(perms(['Ana', 'Bo', 'Cal', 'Dee']).filter((p) => p.indexOf('Ana') < p.indexOf('Bo') && p.indexOf('Cal') === p.indexOf('Ana') + 1 && p.indexOf('Bo') !== 3).map((p) => p[3]), 'last'),
  'logic-B1': () => `Box ${only(range(1, 3).filter((t) => [t === 1, t !== 2, t !== 1].filter(Boolean).length === 1), 'box')}`,
  'logic-B2': () => {
    const res: string[] = [];
    for (const a of [true, false]) for (const b of [true, false]) {
      const sA = !b; const sB = a === b;
      if (sA === a && sB === b) res.push(`Ava a ${a ? 'knight' : 'knave'}, Bo a ${b ? 'knight' : 'knave'}`);
    }
    const r = only(res, 'types');
    return r === 'Ava a knight, Bo a knight' ? 'Both knights' : r === 'Ava a knave, Bo a knave' ? 'Both knaves' : r;
  },
  'logic-B3': () => only(perms(['piano', 'drums', 'violin'])
    // Ann not drums; Cat and Ben are not the violinist; Cat is not the pianist.
    .filter(([ann, ben, cat]) => ann !== 'drums' && cat !== 'violin' && ben !== 'violin' && cat !== 'piano')
    .map((p) => `The ${p[1]}`), 'Ben'),
  'logic-B4': () => only(perms([1, 2, 3, 4, 5]).filter(([A, B, C, D, E]) => C === 5 && A > B && D === A - 1 && E % 2 === 0).map((p) => p[1]), 'B'),
  'logic-C1': () => {
    const out: number[] = [];
    for (let mask = 0; mask < 32; mask++) {
      const truth = range(0, 4).map((i) => !!(mask & (1 << i)));
      const ok = truth.every((t, i) => { const stmt = truth.every((u, j) => j === i || !u); return stmt === t; });
      if (ok) out.push(truth.filter((t) => !t).length);
    }
    return only(out, 'liars');
  },
  'logic-C2': () => only(['Ada', 'Bo', 'Cy', 'Dot'].filter((who) => {
    const sAda = who === 'Bo', sBo = who === 'Dot', sCy = who !== 'Cy', sDot = !sBo;
    return [sAda, sBo, sCy, sDot].filter(Boolean).length === 1;
  }), 'culprit'),
  'logic-C3': () => { const sols = sudoku4(SUDOKU4.givens); if (!sols.length) return 'It cannot be filled'; return only(sols.map((s) => s[SUDOKU4.ask[0]][SUDOKU4.ask[1]]), 'sudoku cell'); },
  'logic-C4': () => only(range(1, 20).filter((n) => {
    const sq = Number.isInteger(Math.sqrt(n));
    return [n % 2 === 1, sq, n > 10, n % 9 === 0].filter((x) => !x).length === 1;
  }), 'number'),

  // number puzzles
  'puzzles-A1': () => only(perms([1, 2, 3, 4, 5]).filter(([c, u, d, l, r]) => u + c + d === 10 && l + c + r === 10).map((p) => p[0]), 'middle'),
  'puzzles-B1': () => only(perms([1, 2, 3, 4, 5, 6]).filter(([A, B, C, ab, ac, bc]) => A + ab + B === 9 && A + ac + C === 9 && B + bc + C === 9).map((p) => p.slice(0, 3).sort().join(', ')), 'corners'),
  'puzzles-C1': () => new Set(perms([1, 2, 3, 4, 5, 6, 7]).filter(([c, a, b, d, e, f, g]) => a + c + e === b + c + f && b + c + f === d + c + g).map((p) => p[0])).size,

  // counting
  'counting-A1': () => range(1, 3).reduce((t, k) => t + (4 - k) ** 2, 0),
  'counting-B1': () => { let n = 0; for (const _t of range(1, 3)) for (const _s of range(1, 4)) for (const _c of [true, false]) n++; return n; },
  'counting-C1': () => { const walk = (x: number, y: number): number => (x === 3 && y === 3 ? 1 : (x < 3 ? walk(x + 1, y) : 0) + (y < 3 ? walk(x, y + 1) : 0)); return walk(0, 0); },

  // patterns
  'patterns-A1': () => ({ r: 'Red', b: 'Blue', y: 'Yellow' } as Record<string, string>)['rbby'[(30 - 1) % 4]],
  'patterns-B1': () => { const sticks = new Set<string>(); for (let i = 0; i < 15; i++) { sticks.add(`h${i},0`); sticks.add(`h${i},1`); sticks.add(`v${i}`); sticks.add(`v${i + 1}`); } return sticks.size; },
  'patterns-C1': () => { let n = 0; for (let row = 1; row < 100; row++) for (let k = 0; k < row; k++) { n++; if (n === 50) return row; } return -1; },

  // divisibility
  'divis-A1': (q) => ({ index: only(q.opts.map((o, i) => (Number(o) % 2 === 0 && Number(o) % 3 === 0 && Number(o) % 5 === 0 ? i : -1)).filter((i) => i >= 0), 'shareable') }),
  'divis-B1': () => 2026 % 9,
  'divis-C1': () => { const t = range(1, 1000).find((s) => s % 6 === 0 && s % 8 === 0 && s % 10 === 0)!; return `9:${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; },

  // clock and calendar
  'time-A1': () => { const m = (18 * 60 + 45) + 110; const hh = Math.floor(m / 60) - 12; return `${hh}:${String(m % 60).padStart(2, '0')} pm`; },
  'time-B1': () => {
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const year = range(2020, 2040).find((y) => new Date(y, 2, 1).getDay() === 1)!;
    return names[new Date(year, 3, 1).getDay()];
  },
  'time-C1': () => { let n = 0; for (let h = 0; h < 24; h++) for (let m = 0; m < 60; m++) { const s = `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}`; if ([...s].sort().join('') === '0226') n++; } return n; },

  // graphs
  'graphs-A1': () => ({ index: only(TRACE_GRAPHS.map((g, i) => (connected(g.n, g.edges) && traceable(g.n, g.edges) ? i : -1)).filter((i) => i >= 0), 'traceable') }),
  'graphs-B1': () => {
    let best = Infinity;
    const go = (v: number, dist: number, seen: Set<number>) => {
      if (v === 4) { best = Math.min(best, dist); return; }
      for (const [a, b, d] of ROADS.edges) {
        const w = a === v ? b : b === v ? a : -1;
        if (w >= 0 && !seen.has(w)) { seen.add(w); go(w, dist + d, seen); seen.delete(w); }
      }
    };
    go(0, 0, new Set([0]));
    return best;
  },
  'graphs-C1': () => chromatic(WHEEL.n, WHEEL.edges),

  // games
  'games-A1': () => { const win = takeGame(7, [1, 2], false); return only([1, 2].filter((t) => !win[7 - t]).map(String), 'move'); },
  'games-B1': () => { const win = takeGame(10, [1, 2, 3], true); return only([1, 2, 3].filter((t) => !win[10 - t]).map(String), 'move'); },
  'games-C1': () => {
    // good[s]: saying s guarantees a win (s = 20, or every reply leaves a good number reachable).
    const good: boolean[] = [];
    for (let s = 20; s >= 0; s--) {
      if (s === 20) { good[s] = true; continue; }
      const replies = [1, 2, 3].map((k) => s + k).filter((t) => t <= 20);
      good[s] = replies.every((t) => !good[t] && [1, 2, 3].some((k) => t + k <= 20 && good[t + k]));
    }
    const goodNums = range(1, 20).filter((s) => good[s]);
    const secondWins = good[0];
    if (secondWins && goodNums.every((s) => s % 4 === 0) && goodNums.length === 5) return 'The second player, by always saying a multiple of 4';
    return 'unexpected';
  },

  // chance
  'probability-A1': () => ['Red', 'Blue', 'Green'][argmax([3, 5, 2])],
  'probability-B1': () => ({ index: argmax(SPINNERS.map(([k, n]) => k / n)) }),
  'probability-C1': () => { let n = 0; for (const a of range(1, 6)) for (const b of range(1, 6)) if (a + b === 10) n++; return frac(n, 36); },

  // nets
  'nets-A1': () => ({ index: only(NET_A1.map((rows, i) => (foldNet(rows).valid ? -1 : i)).filter((i) => i >= 0), 'bad net') }),
  'nets-B1': () => {
    const f = foldNet(NET_B1.rows);
    if (!f.valid) throw new Error('net B1 does not fold');
    const nStar = f.normals[NET_B1.labels.indexOf(NET_B1.ask)];
    const opp = NET_B1.labels[f.normals.findIndex((n) => key3(n) === key3(neg(nStar)))];
    return { index: NET_B1.opts.indexOf(opp) };
  },
  'nets-C1': () => {
    const f = foldNet(NET_C1.rows);
    if (!f.valid) throw new Error('net C1 does not fold');
    return { index: only(NET_C1.opts.map((o, i) => (cubeShows(NET_C1.labels, f.normals, o) ? i : -1)).filter((i) => i >= 0), 'cube') };
  },

  // views
  'views-A1': () => STACK_A1.flat().reduce((a, b) => a + b, 0),
  'views-B1': () => {
    const front = STACK_B1.top[0].map((_, c) => Math.max(...STACK_B1.top.map((row) => row[c])));
    return { index: only(STACK_B1.opts.map((o, i) => (o.join() === front.join() ? i : -1)).filter((i) => i >= 0), 'front view') };
  },
  'views-C1': () => {
    let best = Infinity;
    for (let code = 0; code < 4 ** 6; code++) {
      const h = range(0, 5).map((i) => Math.floor(code / 4 ** i) % 4);
      const grid = [h.slice(0, 3), h.slice(3, 6)]; // row 0 back, row 1 front
      const front = [0, 1, 2].map((c) => Math.max(grid[0][c], grid[1][c]));
      const sideFromRight = [Math.max(...grid[1]), Math.max(...grid[0])]; // front row on the left
      if (front.join() === STACK_C1.front.join() && sideFromRight.join() === STACK_C1.side.join()) best = Math.min(best, h.reduce((a, b) => a + b, 0));
    }
    return best;
  },

  // folding
  'folding-A1': () => { const k = holeKey(unfoldHoles(FOLD_A1.n, FOLD_A1.folds, FOLD_A1.hole)); return { index: only(FOLD_A1.opts.map((o, i) => (holeKey(o) === k ? i : -1)).filter((i) => i >= 0), 'holes') }; },
  'folding-B1': () => { const k = holeKey(unfoldHoles(FOLD_B1.n, FOLD_B1.folds, FOLD_B1.hole)); return { index: only(FOLD_B1.opts.map((o, i) => (holeKey(o) === k ? i : -1)).filter((i) => i >= 0), 'holes') }; },
  'folding-C1': () => stripCreases(4),

  // mirrors
  'mirrors-A1': () => matchGrid(rot90(rot90(TURN_A1.start)), TURN_A1.opts),
  'mirrors-B1': () => {
    const pic = mirrorPicture(MIRROR_CLOCK_B1.real);
    // The naive reading of the picture should be one of the wrong options.
    if (!MIRROR_CLOCK_B1.opts.includes(readPicture(pic))) throw new Error(`naive reading ${readPicture(pic)} is not an option`);
    return { index: only(MIRROR_CLOCK_B1.opts.map((o, i) => (mirrorPicture(o) === pic ? i : -1)).filter((i) => i >= 0), 'clock') };
  },
  'mirrors-C1': () => matchGrid(flipH(rot90(TURN_C1.start)), TURN_C1.opts),

  // gears
  'gears-A1': () => {
    const n = GEARS_A1.length;
    const edges: [number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = GEARS_A1[i], b = GEARS_A1[j];
      if (Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - (a.r + b.r)) <= 6) edges.push([i, j]);
    }
    const dir: number[] = [1];
    const q = [0];
    while (q.length) { const v = q.shift()!; for (const [a, b] of edges) { const w = a === v ? b : b === v ? a : -1; if (w >= 0 && dir[w] == null) { dir[w] = -dir[v]; q.push(w); } } }
    return dir[3] === 1 ? 'Clockwise' : dir[3] === -1 ? 'Anticlockwise' : 'It does not move';
  },
  'gears-B1': () => (2 * 30) / 10,
  'gears-C1': () => { const tA = GEARS_C1.turnsA * GEARS_C1.A; const turnsB = tA / GEARS_C1.B; const tC = turnsB * GEARS_C1.C; return tC / GEARS_C1.D; },

  // area
  'area-A1': () => `${perimeterOf(AREA_A1)} cm`,
  'area-B1': () => { const w = only(range(1, 15).filter((x) => 2 * (x + 2 * x) === 30), 'width'); return `${w * 2 * w} cm²`; },
  'area-C1': () => {
    let s = 0;
    for (let i = 0; i < AREA_C1.length; i++) { const [x1, y1] = AREA_C1[i], [x2, y2] = AREA_C1[(i + 1) % AREA_C1.length]; s += x1 * y2 - x2 * y1; }
    return `${Math.abs(s) / 2} cm²`;
  },
};

// ---------- generated questions ----------

export function solveGenerated(q: Question & { meta: Record<string, number | string> }): Answer {
  const m = q.meta;
  switch (q.gen) {
    case 'frac':
      if (m.kind === 'of') return only(range(0, 1000).filter((x) => x * Number(m.d) === Number(m.n) * Number(m.whole)), 'frac of');
      return only(range(1, 2000).filter((w) => w * Number(m.n) === Number(m.part) * Number(m.d)), 'frac whole');
    case 'ratio': {
      const a = Number(m.a), b = Number(m.b);
      if (m.kind === 'part') { const T = Number(m.total); return only(range(0, T).filter((x) => x * b === (T - x) * a), 'ratio part'); }
      return only(range(1, 2000).filter((T) => T % (a + b) === 0 && (b * T) / (a + b) - (a * T) / (a + b) === Number(m.diff)), 'ratio total');
    }
    case 'ages': return only(range(0, 100).filter((n) => Number(m.parent) + n === Number(m.k) * (Number(m.child) + n)), 'ages');
    case 'digits':
      if (m.kind === 'sum2') return range(10, 99).filter((n) => dsum(n) === Number(m.s)).length;
      if (m.kind === 'sum3') return range(100, 999).filter((n) => dsum(n) === Number(m.s)).length;
      {
        const nums = perms(String(m.digits).split('').map(Number)).filter((p) => p[0] !== 0).map((p) => Number(p.join('')));
        return m.want === 'largest even' ? Math.max(...nums.filter((n) => n % 2 === 0)) : Math.min(...nums.filter((n) => n % 2 === 1));
      }
    case 'cal': {
      const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const d0 = range(1, 7).map((d) => new Date(2027, 0, d)).find((d) => d.getDay() === Number(m.start))!;
      const later = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + Number(m.gap));
      return names[later.getDay()];
    }
    case 'mental': {
      const t = String(m.text);
      if (/^Double (\d+)$/.test(t)) return 2 * Number(t.split(' ')[1]);
      if (/^Half of (\d+)$/.test(t)) return Number(t.split(' ')[2]) / 2;
      const fr = /^(\d+)\/(\d+) of (\d+)$/.exec(t);
      if (fr) return only(range(0, 2000).filter((x) => x * Number(fr[2]) === Number(fr[1]) * Number(fr[3])), 'fraction');
      if (t.includes('?')) {
        const [lhs, rhs] = t.split('=').map((s) => s.trim());
        return only(range(0, 2000).filter((x) => calc(lhs.replace('?', String(x))) === Number(rhs)), 'missing');
      }
      return calc(t);
    }
  }
  throw new Error(`no solver for generator ${q.gen}`);
}
