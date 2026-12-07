// Fold-and-Cut Lab: fold a sheet in halves, punch holes through every layer,
// then unfold one step at a time and watch the holes multiply.
// Fold 'L' = the right half goes over onto the left (as in figs.foldSteps).

import { foldSteps, sheet } from '../bank/figs';
import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, mulberry32, pick, ri, shuffle, type Rng , last} from './util';
import { btn, cellGrid, h, panel, reduced, say, sfx } from './widgets';

export type Fold = 'L' | 'R' | 'U' | 'D';
export type Cell = [number, number];
export interface Region { r0: number; r1: number; c0: number; c1: number }

/** The region still showing before each fold, and after the last one. */
export function regions(n: number, folds: Fold[]): Region[] {
  const out: Region[] = [{ r0: 0, r1: n, c0: 0, c1: n }];
  for (const f of folds) {
    const g = { ...out[out.length - 1] };
    const mc = (g.c0 + g.c1) / 2, mr = (g.r0 + g.r1) / 2;
    if (f === 'L') g.c1 = mc; else if (f === 'R') g.c0 = mc; else if (f === 'U') g.r1 = mr; else g.r0 = mr;
    out.push(g);
  }
  return out;
}

export function canFold(n: number, folds: Fold[], f: Fold): boolean {
  const g = last(regions(n, folds));
  const w = g.c1 - g.c0, hh = g.r1 - g.r0;
  return (f === 'L' || f === 'R') ? w % 2 === 0 && w >= 2 : hh % 2 === 0 && hh >= 2;
}

/** Undo one fold: every hole gets a twin mirrored over that fold's crease. */
export function unfoldOnce(before: Region, f: Fold, holes: Cell[]): Cell[] {
  const out = new Map<string, Cell>();
  for (const [r, c] of holes) {
    out.set(`${r},${c}`, [r, c]);
    const t: Cell = f === 'L' || f === 'R' ? [r, before.c0 + before.c1 - 1 - c] : [before.r0 + before.r1 - 1 - r, c];
    out.set(t.join(','), t);
  }
  return [...out.values()];
}

/** Holes punched (absolute cells inside the folded piece) → holes in the opened sheet. */
export function unfoldAll(n: number, folds: Fold[], holes: Cell[]): Cell[] {
  const regs = regions(n, folds);
  let hs = holes.slice();
  for (let i = folds.length - 1; i >= 0; i--) hs = unfoldOnce(regs[i], folds[i], hs);
  return hs;
}

export const holeKey = (hs: Cell[]) => hs.map((x) => x.join(',')).sort().join(' ');

// ---------- challenge ----------

export function foldQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const n = 4;
  const nFolds = level === 1 ? 1 : level === 2 ? 2 : pick(r, [2, 3]);
  const folds: Fold[] = [];
  while (folds.length < nFolds) {
    const opts = (['L', 'R', 'U', 'D'] as Fold[]).filter((f) => canFold(n, folds, f));
    // Mix directions: avoid two folds the same way at level 2 so the picture stays readable.
    const nice = level === 2 && folds.length ? opts.filter((f) => (f === 'L' || f === 'R') !== (folds[0] === 'L' || folds[0] === 'R')) : opts;
    folds.push(pick(r, nice.length ? nice : opts));
  }
  const fin = last(regions(n, folds));
  const cellsIn: Cell[] = [];
  for (let i = fin.r0; i < fin.r1; i++) for (let j = fin.c0; j < fin.c1; j++) cellsIn.push([i, j]);
  const nHoles = level === 3 && nFolds === 2 ? 2 : 1;
  const punched = shuffle(r, cellsIn).slice(0, nHoles);
  const answer = unfoldAll(n, folds, punched);
  const rel = punched[0];
  const cands = distractors(r, n, folds, punched, answer);
  const o = anyOptions(r, answer, cands, holeKey, (hs) => sheet(n, hs, { cell: 24, folds: false, label: `an opened sheet with ${hs.length} holes` }));
  const layers = 2 ** nFolds;
  const fig = nHoles === 1
    ? foldSteps(n, folds, [rel[0] - fin.r0, rel[1] - fin.c0], { label: 'folding steps, then one hole punched' })
    : foldSteps(n, folds, [punched[0][0] - fin.r0, punched[0][1] - fin.c0], { label: 'folding steps, then holes punched' }).replace('</svg>', extraHole(n, folds, punched[1], fin) + '</svg>');
  return {
    id: `lab:foldcut:${seed}:${level}`, topic: 'folding', band: level === 1 ? 'A' : level === 2 ? 'B' : 'C',
    text: `A square sheet is folded ${nFolds === 1 ? 'once' : nFolds === 2 ? 'twice' : 'three times'} as shown, then ${nHoles === 1 ? 'one hole is' : 'two holes are'} punched through all the layers. What does the sheet look like when it is opened up?`,
    fig, ...o,
    hint: `${nFolds} fold${nFolds > 1 ? 's' : ''} make ${layers} layers, so every punched hole becomes ${layers} holes.`,
    steps: [
      `Count the layers: each fold doubles them, so there are ${layers} layers and ${layers * nHoles} holes in all.`,
      'Unfold one step at a time, starting with the last fold.',
      'Each unfold adds a mirror twin of every hole, reflected in that fold\'s crease line.',
    ],
    trick: 'Unfold backwards; mirror each time',
    meta: { n, folds, punched }, optData: o.optData,
  };
}

function extraHole(n: number, folds: Fold[], hole: Cell, fin: Region): string {
  // Position of the second hole on the last panel of foldSteps (same maths as figs.foldSteps).
  const c = 22, top = 14;
  let x = 10, w = n, hh = n;
  for (const d of folds) { const nx = x + w * c + 24; if (d === 'L' || d === 'R') w /= 2; else hh /= 2; x = nx + 40; }
  void hh;
  return `<circle cx="${x + (hole[1] - fin.c0) * c + c / 2}" cy="${top + (hole[0] - fin.r0) * c + c / 2}" r="6.6" fill="#1F1646"/>`;
}

function distractors(r: Rng, n: number, folds: Fold[], punched: Cell[], answer: Cell[]): Cell[][] {
  const out: Cell[][] = [];
  const inside = (hs: Cell[]) => hs.every(([a, b]) => a >= 0 && b >= 0 && a < n && b < n);
  const fin = last(regions(n, folds));
  const rel = punched.map(([a, b]) => [a - fin.r0, b - fin.c0] as Cell);
  // Folded the other way (L↔R, U↔D) with the hole in the same place on the piece.
  const flip: Record<Fold, Fold> = { L: 'R', R: 'L', U: 'D', D: 'U' };
  for (let k = 0; k < folds.length; k++) {
    const alt = folds.slice(); alt[k] = flip[alt[k]];
    const af = last(regions(n, alt));
    out.push(unfoldAll(n, alt, rel.map(([a, b]) => [a + af.r0, b + af.c0] as Cell)));
  }
  // Only the last fold undone, or only the first.
  if (folds.length > 1) {
    const regs = regions(n, folds);
    out.push(unfoldOnce(regs[folds.length - 1], folds[folds.length - 1], punched));
  }
  // Just the punched holes.
  out.push(punched);
  // Everything shifted by one square.
  for (const [dr, dc] of shuffle(r, [[0, 1], [1, 0], [0, -1], [-1, 0]] as Cell[])) {
    const s = answer.map(([a, b]) => [a + dr, b + dc] as Cell);
    if (inside(s)) out.push(s);
  }
  // Mirror over the wrong crease (rows instead of columns).
  out.push(answer.map(([a, b]) => [b, a] as Cell));
  // One hole missing.
  if (answer.length > 1) out.push(answer.slice(1));
  // Random sets of the same size as a last resort.
  for (let t = 0; t < 20; t++) {
    const s = new Map<string, Cell>();
    while (s.size < answer.length) { const c: Cell = [ri(r, 0, n - 1), ri(r, 0, n - 1)]; s.set(c.join(','), c); }
    out.push([...s.values()]);
  }
  return out.filter(inside);
}

// ---------- play ----------

function foldTool(host: HTMLElement, ctx: PlayCtx): () => void {
  const n = 8;
  let folds: Fold[] = [];
  let holes: Cell[] = [];
  let shown: { region: Region; holes: Cell[] } | null = null;
  let timers: number[] = [];
  const note = say();
  const g = cellGrid(n, n, {
    label: 'The paper. Tap the folded piece to punch a hole.', cls: 'cellgrid--paper',
    paint: (i, j, first) => {
      if (!first || shown) return;
      const fin = last(regions(n, folds));
      if (i < fin.r0 || i >= fin.r1 || j < fin.c0 || j >= fin.c1) return;
      ctx.touched();
      const k = holes.findIndex(([a, b]) => a === i && b === j);
      if (k >= 0) holes.splice(k, 1); else if (holes.length < 4) holes.push([i, j]);
      sfx.tap();
      paint();
    },
  });
  const layersOut = h('p', { class: 'lab-big' });
  const foldBtns: Record<Fold, HTMLButtonElement> = {
    L: btn('Fold the right half over ←', () => doFold('L'), 'btn--small btn--white', { 'data-fold': 'L' }),
    R: btn('Fold the left half over →', () => doFold('R'), 'btn--small btn--white', { 'data-fold': 'R' }),
    U: btn('Fold the bottom half up ↑', () => doFold('U'), 'btn--small btn--white', { 'data-fold': 'U' }),
    D: btn('Fold the top half down ↓', () => doFold('D'), 'btn--small btn--white', { 'data-fold': 'D' }),
  };
  const unfoldBtn = btn('Unfold!', () => doUnfold(), 'btn--good', { 'data-unfold': '' });
  const resetBtn = btn('New sheet', () => { stopTimers(); folds = []; holes = []; shown = null; paint(); }, 'btn--small btn--white');

  function doFold(f: Fold) {
    if (holes.length || shown || folds.length >= 3 || !canFold(n, folds, f)) return;
    ctx.touched();
    folds.push(f);
    sfx.hop();
    paint();
  }
  function stopTimers() { timers.forEach(clearTimeout); timers = []; }
  function doUnfold() {
    if (!holes.length || shown) return;
    ctx.touched();
    const regs = regions(n, folds);
    let hs = holes.slice();
    const frames: { region: Region; holes: Cell[] }[] = [];
    for (let i = folds.length - 1; i >= 0; i--) { hs = unfoldOnce(regs[i], folds[i], hs); frames.push({ region: regs[i], holes: hs }); }
    if (!frames.length) frames.push({ region: regs[0], holes: hs });
    const step = reduced() ? 0 : 750;
    frames.forEach((fr, k) => timers.push(window.setTimeout(() => {
      shown = fr; sfx.tap(); paint();
      note.set(k === frames.length - 1 ? `Open! ${fr.holes.length} holes from ${holes.length} punch${holes.length > 1 ? 'es' : ''}.` : `Unfolding… ${fr.holes.length} holes so far.`, k === frames.length - 1 ? 'good' : 'info');
    }, step * (k + 1))));
  }

  const paint = () => {
    const fin = shown ? shown.region : last(regions(n, folds));
    const hs = shown ? shown.holes : holes;
    const layers = shown ? 1 : 2 ** folds.length;
    g.cells.forEach((row, i) => row.forEach((b, j) => {
      const inside = i >= fin.r0 && i < fin.r1 && j >= fin.c0 && j < fin.c1;
      const hole = hs.some(([a, c]) => a === i && c === j);
      b.classList.toggle('paper--away', !inside);
      b.classList.toggle('paper--hole', hole);
      b.classList.toggle('paper--thick', inside && !shown && folds.length > 0);
      b.style.setProperty('--layers', String(Math.min(layers, 8)));
      b.disabled = !inside || !!shown;
      b.setAttribute('aria-label', `row ${i + 1}, column ${j + 1}: ${inside ? (hole ? 'hole' : 'paper') : 'folded away'}`);
    }));
    layersOut.textContent = shown ? `${hs.length} holes` : `${layers} layer${layers > 1 ? 's' : ''} thick`;
    (Object.keys(foldBtns) as Fold[]).forEach((f) => { foldBtns[f].disabled = !!holes.length || !!shown || folds.length >= 3 || !canFold(n, folds, f); });
    unfoldBtn.disabled = !holes.length || !!shown;
    if (!shown) {
      note.set(holes.length ? `${holes.length} hole${holes.length > 1 ? 's' : ''} punched through ${layers} layers. How many will there be when you open it? Then press Unfold!`
        : folds.length ? 'Fold again, or tap the yellow piece to punch holes (up to 4).' : 'Fold the paper (up to 3 times), then tap it to punch holes.');
    }
  };
  host.append(
    h('div', { class: 'lab-row' },
      panel('The paper', g.el),
      panel('Fold, punch, open', layersOut, h('div', { class: 'lab-stack' }, foldBtns.L, foldBtns.R, foldBtns.U, foldBtns.D), h('div', { class: 'btn-row' }, unfoldBtn, resetBtn), note.el)),
    h('p', { class: 'lab-tip' }, 'Each fold doubles the layers: 1 fold → 2 layers, 2 folds → 4, 3 folds → 8. Every hole you punch goes through all of them.'));
  paint();
  return stopTimers;
}

export const foldcutLab: LabModule = {
  play: (host, ctx) => foldTool(host, ctx),
  challenge: (seed, level) => ({ kind: 'mc', q: foldQuestion(seed, level) }),
};
