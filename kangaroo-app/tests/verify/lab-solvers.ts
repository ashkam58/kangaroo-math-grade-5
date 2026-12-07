// Independent brute-force solvers for the lab challenges. None of this code
// is shared with the app: each solver re-does the maths its own way
// (simulating, enumerating, folding layer by layer) and returns the answer.

type Cell = [number, number];
const key = (cs: Cell[]) => cs.map((c) => c.join(',')).sort().join(' ');

// ---------- mirror ----------
export function mirrorExpected(variant: string, p: string[]): string[] {
  const n = p.length;
  const at = (f: (i: number, j: number) => [number, number]) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => { const [a, b] = f(i, j); return p[a][b]; }).join(''));
  if (variant === 'flip') return at((i, j) => [i, n - 1 - j]);
  if (variant === 'turn') return at((i, j) => [n - 1 - j, i]);
  // mirror left-right, then half turn: (i, j) ← (n-1-i, j)
  return at((i, j) => [n - 1 - i, j]);
}

// ---------- fold and punch: fold layer by layer ----------
export function foldExpected(n: number, folds: string[], punched: Cell[]): Cell[] {
  // grid[r][c] = list of original cells stacked there
  let grid: Cell[][][] = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => [[r, c] as Cell]));
  let r0 = 0, c0 = 0;
  for (const f of folds) {
    const H = grid.length, W = grid[0].length;
    if (f === 'L') grid = grid.map((row) => row.slice(0, W / 2).map((st, c) => [...st, ...row[W - 1 - c]]));
    else if (f === 'R') { grid = grid.map((row) => row.slice(W / 2).map((st, c) => [...st, ...row[W / 2 - 1 - c]])); c0 += W / 2; }
    else if (f === 'U') grid = grid.slice(0, H / 2).map((row, r) => row.map((st, c) => [...st, ...grid[H - 1 - r][c]]));
    else { grid = grid.slice(H / 2).map((row, r) => row.map((st, c) => [...st, ...grid[H / 2 - 1 - r][c]])); r0 += H / 2; }
  }
  const out = new Map<string, Cell>();
  for (const [r, c] of punched) for (const cell of grid[r - r0][c - c0]) out.set(cell.join(','), cell);
  return [...out.values()];
}
export { key as holeSetKey };

// ---------- truth-tellers ----------
export function islandSolutions(stmts: { kind: string; about: number[]; k?: number }[]): boolean[][] {
  const n = stmts.length;
  const sols: boolean[][] = [];
  for (let m = 0; m < 2 ** n; m++) {
    const t = Array.from({ length: n }, (_, i) => Math.floor(m / 2 ** i) % 2 === 1);
    const says = (s: typeof stmts[number], me: number): boolean => {
      const [a, b] = s.about;
      const liars = t.filter((x) => !x).length;
      return ({ liar: !t[a], truth: t[a], same: t[me] === t[a], diff: t[me] !== t[a], count: liars === s.k, oneOf: !t[a] || !t[b], both: t[a] && t[b], all: liars === n } as Record<string, boolean>)[s.kind];
    };
    if (stmts.every((s, i) => says(s, i) === t[i])) sols.push(t);
  }
  return sols;
}

// ---------- counting ----------
export function countPaths(w: number, h: number, blocked: Cell[]): number {
  const bad = new Set(blocked.map((b) => b.join(',')));
  let n = 0;
  const walk = (i: number, j: number) => {
    if (bad.has(`${i},${j}`)) return;
    if (i === h && j === w) { n++; return; }
    if (j < w) walk(i, j + 1);
    if (i < h) walk(i + 1, j);
  };
  walk(0, 0);
  return n;
}
export function numbersFrom(digits: number[], len: number, test: (s: string) => boolean): number {
  const seen = new Set<string>();
  const go = (used: number[], s: string) => {
    if (s.length === len) { if (s[0] !== '0' && test(s)) seen.add(s); return; }
    digits.forEach((d, i) => { if (!used.includes(i)) go([...used, i], s + d); });
  };
  go([], '');
  return seen.size;
}

// ---------- games ----------
export function canWin(n: number, maxTake: number, misere: boolean, memo = new Map<number, boolean>()): boolean {
  if (memo.has(n)) return memo.get(n)!;
  let win = false;
  for (let t = 1; t <= Math.min(maxTake, n); t++) {
    const left = n - t;
    if (left === 0) { if (!misere) win = true; continue; }
    if (!canWin(left, maxTake, misere, memo)) win = true;
  }
  memo.set(n, win);
  return win;
}
export function winningTakes(n: number, maxTake: number, misere: boolean): number[] {
  const out: number[] = [];
  for (let t = 1; t <= Math.min(maxTake, n); t++) {
    const left = n - t;
    if (left === 0 ? !misere : !canWin(left, maxTake, misere)) out.push(t);
  }
  return out;
}

// ---------- graphs ----------
export function hasEulerPath(nNodes: number, edges: [number, number][]): boolean {
  const used = edges.map(() => false);
  const go = (v: number, k: number): boolean => {
    if (k === edges.length) return true;
    for (let e = 0; e < edges.length; e++) {
      if (used[e]) continue;
      const [a, b] = edges[e];
      if (a !== v && b !== v) continue;
      used[e] = true;
      if (go(a === v ? b : a, k + 1)) return true;
      used[e] = false;
    }
    return false;
  };
  for (let s = 0; s < nNodes; s++) if (go(s, 0)) return true;
  return false;
}
export function mapColours(rows: string[]): number {
  const names = [...new Set(rows.join(''))];
  const adj = new Set<string>();
  rows.forEach((row, i) => [...row].forEach((ch, j) => {
    const nb = [rows[i][j + 1], rows[i + 1]?.[j]];
    for (const o of nb) if (o && o !== ch) adj.add([ch, o].sort().join(''));
  }));
  for (let k = 1; k <= 5; k++) {
    for (let m = 0; m < k ** names.length; m++) {
      const col: Record<string, number> = {};
      names.forEach((nm, i) => { col[nm] = Math.floor(m / k ** i) % k; });
      if ([...adj].every((p) => col[p[0]] !== col[p[1]])) return k;
    }
  }
  return 99;
}

// ---------- area ----------
export function lShapeCells(W: number, H: number, a: number, b: number): Set<string> {
  const s = new Set<string>();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!(x >= W - a && y < b)) s.add(`${y},${x}`);
  return s;
}
export function edgesAround(cells: Set<string>): number {
  // Count unit edges that belong to exactly one cell.
  const count = new Map<string, number>();
  for (const c of cells) {
    const [y, x] = c.split(',').map(Number);
    for (const e of [`h${y},${x}`, `h${y + 1},${x}`, `v${y},${x}`, `v${y},${x + 1}`]) count.set(e, (count.get(e) ?? 0) + 1);
  }
  return [...count.values()].filter((v) => v === 1).length;
}
export function oneComponent(cells: Set<string>): boolean {
  const all = [...cells];
  if (!all.length) return false;
  const seen = new Set([all[0]]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of all) {
      if (seen.has(c)) continue;
      const [y, x] = c.split(',').map(Number);
      if ([`${y - 1},${x}`, `${y + 1},${x}`, `${y},${x - 1}`, `${y},${x + 1}`].some((nb) => seen.has(nb))) { seen.add(c); grew = true; }
    }
  }
  return seen.size === all.length;
}

// ---------- time ----------
export function addMinutesSlow(start: number, d: number): string {
  let hh = Math.floor(start / 60), mm = start % 60;
  for (let i = 0; i < d; i++) { mm++; if (mm === 60) { mm = 0; hh = (hh + 1) % 24; } }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
export function dayAfterSlow(d0: number, n: number): number {
  let d = d0;
  for (let i = 0; i < n; i++) d = d === 6 ? 0 : d + 1;
  return d;
}

// ---------- magic shapes ----------
export function magicFill(nums: number[], lines: number[][], target: number, given: (number | null)[]): number[] | null {
  const vals = given.slice();
  const free = nums.filter((x) => !given.includes(x));
  const holes = vals.map((v, i) => (v == null ? i : -1)).filter((i) => i >= 0);
  const perms = (xs: number[]): number[][] => xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
  for (const p of perms(free)) {
    holes.forEach((h, k) => { vals[h] = p[k]; });
    if (lines.every((l) => l.reduce((a, i) => a + (vals[i] as number), 0) === target)) return vals as number[];
  }
  return null;
}
