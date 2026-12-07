// Every lab challenge, on hundreds of seeds and all three levels, is re-solved
// by the independent brute-force code in tests/verify/lab-solvers.ts.

import { describe, expect, it } from 'vitest';
import type { LabQuestion, Level } from '../../src/labs/types';
import { mirrorQuestion, mirrorRead } from '../../src/labs/mirror';
import { foldQuestion } from '../../src/labs/foldcut';
import { gearQuestion } from '../../src/labs/gears';
import { islandQuestion, makeGrid, gridSolutions, clueOk } from '../../src/labs/logic';
import { countingQuestion } from '../../src/labs/counting';
import { makeMagic, SHAPES, checkMagic, magicSolutions } from '../../src/labs/magic';
import { barQuestion } from '../../src/labs/bar';
import { fractionQuestion } from '../../src/labs/fraction';
import { lShapeQuestion, makeGoal, exampleShape, checkGoal, minPerimeter } from '../../src/labs/area';
import { patternQuestion } from '../../src/labs/pattern';
import { clockQuestion, WEEK } from '../../src/labs/clock';
import { makeDigitPuzzle } from '../../src/labs/digit';
import { graphQuestion, FIG, MAPS, tracePuzzle, canTrace, tracePath } from '../../src/labs/graph';
import { gameQuestion, GAME_OPTS, beatRooPuzzle } from '../../src/labs/game';
import { chanceQuestion } from '../../src/labs/probability';
import { LAB_MODULES } from '../../src/labs';
import { LABS, labLive } from '../../src/labs/registry';
import { mulberry32 } from '../../src/labs/util';
import * as V from '../verify/lab-solvers';

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 13);
const LEVELS: Level[] = [1, 2, 3];
const num = (s: string) => Number(s.replace(/[^0-9.]/g, ''));
const fracVal = (s: string) => { const m = /\{(\d+)\/(\d+)\}/.exec(s); return m ? Number(m[1]) / Number(m[2]) : Number(s); };

function shape(q: LabQuestion) {
  expect(q.opts, q.id).toHaveLength(5);
  expect(new Set(q.opts).size, `${q.id} options are all different`).toBe(5);
  expect(q.ans, q.id).toBeGreaterThanOrEqual(0);
  expect(q.ans, q.id).toBeLessThan(5);
  expect(q.hint.length, q.id).toBeGreaterThan(5);
  expect(q.steps.length, q.id).toBeGreaterThan(0);
  expect(q.trick.length, q.id).toBeGreaterThan(2);
  expect(q.text, q.id).not.toMatch(/undefined|NaN/);
  q.steps.forEach((s) => expect(s, q.id).not.toMatch(/undefined|NaN/));
}

/** The answer index must be the only option matching. */
function only(q: LabQuestion, matches: (i: number) => boolean) {
  const hits = q.opts.map((_, i) => i).filter(matches);
  expect(hits, `${q.id}: ${q.text.slice(0, 80)}`).toEqual([q.ans]);
}

describe('lab registry', () => {
  it('has 17 labs; every live lab is built, and every built lab is live', () => {
    expect(LABS).toHaveLength(17);
    for (const l of LABS) expect(!!LAB_MODULES[l.id], l.id).toBe(labLive(l.id));
    expect(Object.keys(LAB_MODULES)).toHaveLength(15);
  });
  it('every lab makes 5 puzzles at every level without errors', () => {
    for (const [id, m] of Object.entries(LAB_MODULES)) for (const s of SEEDS.slice(0, 60)) for (const lv of LEVELS) {
      const p = m.challenge(s, lv);
      expect(p, id).toBeTruthy();
      if (p.kind === 'mc') shape(p.q);
      else { expect(p.text.length, id).toBeGreaterThan(10); expect(p.steps.length, id).toBeGreaterThan(0); }
    }
  });
});

describe('Mirror & Turn', () => {
  it('flips, turns and two-step moves match a coordinate re-computation', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = mirrorQuestion(s, lv);
      shape(q);
      const m = q.meta as { variant: string; p: string[]; real?: string };
      if (m.variant === 'clock') {
        expect(q.opts[q.ans]).toBe(m.real);
        expect(mirrorRead(m.real!)).not.toBe(m.real);
        continue;
      }
      const want = V.mirrorExpected(m.variant, m.p).join('/');
      only(q, (i) => (q.optData![i] as string[]).join('/') === want);
    }
  });
});

describe('Fold-and-Cut', () => {
  it('holes match folding the paper layer by layer', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = foldQuestion(s, lv);
      shape(q);
      const m = q.meta as { n: number; folds: string[]; punched: [number, number][] };
      const want = V.holeSetKey(V.foldExpected(m.n, m.folds, m.punched));
      only(q, (i) => V.holeSetKey(q.optData![i] as [number, number][]) === want);
      expect(V.foldExpected(m.n, m.folds, m.punched).length).toBe(2 ** m.folds.length * m.punched.length);
    }
  });
});

describe('Gears', () => {
  it('directions and turns are right', () => {
    const L = 'ABCDEFG';
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = gearQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      if (m.kind === 'same') {
        const want = Array.from({ length: m.n }, (_, i) => i).filter((i) => i > 0 && i % 2 === 0).map((i) => L[i]).join('');
        only(q, (i) => (q.optData![i] as string[]).join('') === want);
      } else if (m.kind === 'idler') {
        only(q, (i) => num(q.opts[i]) === (m.times * m.tA) / m.tC);
      } else {
        const t: number[] = m.teeth;
        const want = `${t[0] / t[t.length - 1]} turns ${(t.length - 1) % 2 === 0 ? 'clockwise' : 'anticlockwise'}`;
        only(q, (i) => q.optData![i] === want);
      }
    }
  });
});

describe('Logic', () => {
  it('islands have exactly one answer and the right option shows it', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = islandQuestion(s, lv);
      shape(q);
      const sols = V.islandSolutions((q.meta as any).stmts);
      expect(sols, q.id).toHaveLength(1);
      if (lv === 3) only(q, (i) => q.optData![i] === sols[0].filter((x) => !x).length);
      else only(q, (i) => (q.optData![i] as boolean[]).join() === sols[0].join());
    }
  });
  it('cross-out grids have exactly one answer, and every clue is true for it', () => {
    for (const s of SEEDS) for (const n of [3, 4]) {
      const g = makeGrid(mulberry32(s), n);
      expect(gridSolutions(n, g.clues)).toHaveLength(1);
      g.clues.forEach((c) => expect(clueOk(c, g.sol)).toBe(true));
    }
  });
});

describe('Counting', () => {
  it('counts match enumeration', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = countingQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      let want = 0;
      if (m.kind === 'outfit') { for (let a = 0; a < m.a; a++) for (let b = 0; b < m.b; b++) for (let c = 0; c < (m.c || 1); c++) want++; }
      else if (m.kind === 'twodigit') want = V.numbersFrom(m.digits, 2, () => true);
      else if (m.kind === 'paths') want = V.countPaths(m.w, m.hh, m.blocked);
      else if (m.kind === 'hand') { for (let a = 0; a < m.n; a++) for (let b = a + 1; b < m.n; b++) want++; }
      else want = V.numbersFrom(m.digits, 3, (x) => Number(x) % 2 === 0);
      only(q, (i) => num(q.opts[i]) === want);
    }
  });
});

describe('Magic sums', () => {
  it('every puzzle can be finished, and the checker agrees with brute force', () => {
    for (const s of SEEDS.slice(0, 120)) for (const lv of LEVELS) {
      const pz = makeMagic(mulberry32(s), lv);
      const shp = SHAPES[pz.shape];
      const fill = V.magicFill(shp.nums, shp.lines, pz.target, pz.given);
      expect(fill, `${pz.shape} ${pz.target}`).not.toBeNull();
      expect(checkMagic(shp, pz.target, fill!).ok).toBe(true);
      expect(checkMagic(shp, pz.target, pz.solution).ok).toBe(true);
      pz.given.forEach((v, i) => { if (v != null) expect(pz.solution[i]).toBe(v); });
      const broken = pz.solution.slice(); [broken[0], broken[broken.length - 1]] = [broken[broken.length - 1], broken[0]];
      if (!shp.lines.every((l) => l.reduce((a, i) => a + broken[i], 0) === pz.target)) expect(checkMagic(shp, pz.target, broken).ok).toBe(false);
    }
  });
  it('the magic square has exactly 8 solutions (one, turned and flipped)', () => {
    expect(magicSolutions(SHAPES.sq9, 15)).toHaveLength(8);
  });
});

describe('Bar models and balances', () => {
  it('answers match a search over all small numbers', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = barQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      let want = -1;
      if (m.kind === 'chain') want = m.k * m.m * m.n;
      else if (m.kind === 'weights') {
        const diff = m.s - m.c;
        const hits: number[] = [];
        for (let C = 1; C < 60; C++) for (let S = 1; S < 60; S++) if (2 * C + S === m.total && S === C + diff) hits.push(S);
        expect(hits).toHaveLength(1);
        want = hits[0];
      } else {
        const hits: [number, number][] = [];
        for (let small = 1; small < 400; small++) for (let big = 1; big < 900; big++) {
          const ok = m.kind === 'times' ? big === m.k * small && big + small === m.total : m.kind === 'more' ? big === small + m.d && big + small === m.total : big === m.k * small && big - small === m.d;
          if (ok) hits.push([small, big]);
        }
        expect(hits, q.id).toHaveLength(1);
        want = m.askBig ? hits[0][1] : hits[0][0];
      }
      only(q, (i) => num(q.opts[i]) === want);
    }
  });
});

describe('Fractions and ratio', () => {
  it('answers match exact arithmetic', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = fractionQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      if (m.kind === 'shaded') only(q, (i) => Math.abs(fracVal(q.opts[i]) - m.k / m.n) < 1e-9);
      else if (m.kind === 'biggest') { const best = Math.max(...m.fs.map(([a, b]: number[]) => a / b)); only(q, (i) => Math.abs(fracVal(q.opts[i]) - best) < 1e-9); }
      else if (m.kind === 'twostep') { let left = m.N; left -= m.N / m.a; left -= left / m.b; only(q, (i) => num(q.opts[i]) === left); }
      else if (m.kind === 'class') only(q, (i) => num(q.opts[i]) === (m.boys / m.p) * (m.p + m.q));
      else if (m.kind === 'paint') only(q, (i) => num(q.opts[i]) === (m.total / (m.p + m.q)) * m.p);
      else only(q, (i) => num(q.opts[i]) === (m.eggs / m.people) * m.want);
    }
  });
});

describe('Area and perimeter', () => {
  it('L-shape answers match counting squares and edges', () => {
    for (const s of SEEDS) {
      const q = lShapeQuestion(s);
      shape(q);
      const m = q.meta as Record<string, any>;
      const cells = V.lShapeCells(m.W, m.H, m.a, m.b);
      only(q, (i) => num(q.opts[i]) === (m.askP ? V.edgesAround(cells) : cells.size));
    }
  });
  it('every build goal has a shape that meets it on the 6 × 8 board ("Show me how")', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const g = makeGoal(s, lv);
      const shp = exampleShape(g);
      expect(checkGoal(g, shp).ok, JSON.stringify(g)).toBe(true);
      expect(V.oneComponent(shp)).toBe(true);
      for (const c of shp) { const [i, j] = c.split(',').map(Number); expect(i < 6 && j < 8 && i >= 0 && j >= 0).toBe(true); }
      if (g.kind === 'ap') expect(V.edgesAround(shp)).toBe(g.P);
    }
  });
  it('smallest perimeters are really the smallest (brute force over all small shapes)', () => {
    // Grow every shape square by square up to 7 squares and record the smallest perimeter.
    const best = new Map<number, number>();
    const seen = new Set<string>();
    let layer = [new Set(['0,0'])];
    for (let A = 1; A <= 7; A++) {
      const next: Set<string>[] = [];
      for (const sh of layer) {
        best.set(A, Math.min(best.get(A) ?? 99, V.edgesAround(sh)));
        if (A === 7) continue;
        for (const c of sh) {
          const [y, x] = c.split(',').map(Number);
          for (const nb of [`${y + 1},${x}`, `${y - 1},${x}`, `${y},${x + 1}`, `${y},${x - 1}`]) {
            if (sh.has(nb)) continue;
            const ns = new Set(sh); ns.add(nb);
            const k = [...ns].sort().join('|');
            if (!seen.has(k)) { seen.add(k); next.push(ns); }
          }
        }
      }
      layer = next;
    }
    for (let A = 1; A <= 7; A++) expect(minPerimeter(A), `area ${A}`).toBe(best.get(A));
  });
});

describe('Patterns', () => {
  it('answers match writing the pattern out', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = patternQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      if (m.kind === 'bead' || m.kind === 'count') {
        const line: string[] = [];
        while (line.length < m.N) line.push(...m.cycle);
        if (m.kind === 'bead') only(q, (i) => q.optData![i] === line[m.N - 1]);
        else only(q, (i) => num(q.opts[i]) === line.slice(0, m.N).filter((x) => x === m.target).length);
      } else if (m.kind === 'letter') {
        only(q, (i) => q.opts[i] === m.word.repeat(Math.ceil(m.N / m.word.length) + 1)[m.N - 1]);
      } else {
        const n = m.n as number;
        const segs = new Set<string>();
        if (m.sticks === 'squares') for (let i = 0; i < n; i++) ['T', 'B', 'L', 'R'].forEach((side) => segs.add(side === 'R' ? `L${i + 1}` : side === 'L' ? `L${i}` : `${side}${i}`));
        else if (m.sticks === 'grid') for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) [`h${y},${x}`, `h${y + 1},${x}`, `v${y},${x}`, `v${y},${x + 1}`].forEach((e) => segs.add(e));
        const want = m.sticks === 'triangles' ? 3 * n - (n - 1) : segs.size;
        only(q, (i) => num(q.opts[i]) === want);
      }
    }
  });
});

describe('Clock and calendar', () => {
  it('answers match minute-by-minute and day-by-day counting', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = clockQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      if (m.kind === 'end' || m.kind === 'mid') only(q, (i) => q.opts[i] === V.addMinutesSlow(m.start, m.d));
      else if (m.kind === 'long') { let d = 0; while (V.addMinutesSlow(m.start, d) !== V.addMinutesSlow(m.end, 0)) d++; only(q, (i) => q.opts[i] === `${Math.floor(d / 60) ? `${Math.floor(d / 60)} h ` : ''}${d % 60 ? `${d % 60} min` : ''}`.trim()); }
      else if (m.kind === 'jump') only(q, (i) => q.opts[i] === WEEK[V.dayAfterSlow(m.d0, m.n)]);
      else if (m.kind === 'date') only(q, (i) => q.opts[i] === WEEK[V.dayAfterSlow(m.first, m.date - 1)]);
      else if (m.kind === 'count') { let c = 0; for (let d = 1; d <= m.days; d++) if (V.dayAfterSlow(m.first, d - 1) === m.target) c++; only(q, (i) => num(q.opts[i]) === c); }
      else { let real = m.s * 60, shown = m.s * 60; for (let hr = 0; hr < m.hours; hr++) { real += 60; shown += 60 + m.g; } only(q, (i) => q.opts[i] === V.addMinutesSlow(0, shown)); void real; }
    }
  });
});

describe('Digit cards', () => {
  it('the target number is the one best arrangement', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const pz = makeDigitPuzzle(mulberry32(s), lv);
      const all = new Set<number>();
      const go = (left: number[], acc: string) => { if (!left.length) { if (acc[0] !== '0') all.add(Number(acc)); return; } left.forEach((d, i) => go([...left.slice(0, i), ...left.slice(i + 1)], acc + d)); };
      go(pz.cards, '');
      const ok = [...all].filter((x) => pz.goal === 'biggestEven' ? x % 2 === 0 : pz.goal === 'smallestOdd' ? x % 2 === 1 : pz.goal === 'biggestMult5' ? x % 5 === 0 : pz.goal === 'biggestMult4' ? x % 4 === 0 : true);
      let want: number;
      if (pz.goal === 'closest') { const d = Math.min(...ok.map((x) => Math.abs(x - pz.target))); const hits = ok.filter((x) => Math.abs(x - pz.target) === d); expect(hits).toHaveLength(1); want = hits[0]; }
      else want = pz.goal.startsWith('smallest') ? Math.min(...ok) : Math.max(...ok);
      expect(pz.answer, JSON.stringify(pz)).toBe(want);
    }
  });
});

describe('Graphs', () => {
  it('map colouring and one-stroke answers match brute force', () => {
    for (const s of SEEDS) for (const lv of [2, 3] as Level[]) {
      const q = graphQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      if (m.kind === 'map') only(q, (i) => num(q.opts[i]) === V.mapColours(MAPS.find((x) => x.id === m.map)!.rows));
      else only(q, (i) => { const f = FIG[q.optData![i] as string]; return V.hasEulerPath(f.nodes.length, f.edges); });
    }
  });
  it('every figure is labelled traceable exactly when brute force can trace it, and the shown path is valid', () => {
    for (const f of Object.values(FIG)) {
      expect(canTrace(f), f.id).toBe(V.hasEulerPath(f.nodes.length, f.edges));
      const p = tracePath(f);
      if (canTrace(f)) {
        expect(p, f.id).not.toBeNull();
        const used = new Set<number>();
        for (let i = 1; i < p!.length; i++) {
          const e = f.edges.findIndex(([a, b], k) => !used.has(k) && ((a === p![i - 1] && b === p![i]) || (b === p![i - 1] && a === p![i])));
          expect(e, f.id).toBeGreaterThanOrEqual(0);
          used.add(e);
        }
        expect(used.size).toBe(f.edges.length);
      }
    }
  });
  it('trace puzzles only use traceable figures', () => {
    for (const s of SEEDS.slice(0, 60)) for (const lv of LEVELS) {
      const p = tracePuzzle(s, lv);
      const name = /"(.+)"/.exec(p.text)![1];
      const f = Object.values(FIG).find((x) => x.name === name)!;
      expect(V.hasEulerPath(f.nodes.length, f.edges)).toBe(true);
    }
  });
});

describe('Games', () => {
  it('winning moves match the full game tree', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = gameQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      if (m.kind === 'lose') only(q, (i) => !V.canWin(num(q.opts[i]), m.k, false));
      else {
        const w = V.winningTakes(m.n, 3, m.misere);
        const want = w.length === 0 ? 'No move is sure to win' : w.length === 3 ? 'Any of them wins' : `Take ${w[0]}`;
        expect(w.length).toBeLessThan(2);
        only(q, (i) => GAME_OPTS[i] === want);
      }
    }
  });
  it('"Beat Roo" always starts from a pile you can win', () => {
    for (const s of SEEDS) {
      const n = Number(/There are (\d+) counters/.exec(beatRooPuzzle(s, 2).text)![1]);
      expect(V.canWin(n, 3, false), String(n)).toBe(true);
    }
  });
});

describe('Chance', () => {
  it('answers match counting outcomes', () => {
    for (const s of SEEDS) for (const lv of LEVELS) {
      const q = chanceQuestion(s, lv);
      shape(q);
      const m = q.meta as Record<string, any>;
      const ways = (t: number) => { let c = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === t) c++; return c; };
      if (m.kind === 'spin') only(q, (i) => q.optData![i] === Math.max(...m.reds));
      else if (m.kind === 'bag') only(q, (i) => Math.abs(fracVal(q.opts[i]) - (m.rd + m.gr) / (m.rd + m.bl + m.gr)) < 1e-9);
      else if (m.kind === 'speed') only(q, (i) => num(q.opts[i]) === (m.speed * m.t1 / m.t1) * m.t2);
      else if (m.kind === 'ways') only(q, (i) => num(q.opts[i]) === ways(m.t));
      else only(q, (i) => Math.abs(fracVal(q.opts[i]) - ways(m.t) / 36) < 1e-9);
    }
  });
});
