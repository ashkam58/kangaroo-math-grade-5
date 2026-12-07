// Logic Lab: Hop Island (truth-tellers and liars) and cross-out grids.
// Every puzzle is generated and kept only if brute force finds exactly one answer.

import type { BuildPuzzle, LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, mulberry32, NAMES, pick, ri, shuffle, type Rng , last} from './util';
import { btn, clear, h, panel, say, seg, sfx } from './widgets';

// ---------- pure: truth-tellers and liars ----------

export interface Stmt { kind: string; about: number[]; k?: number }

export function stmtText(s: Stmt, speaker: number, names: string[]): string {
  const [j, k] = s.about.map((x) => names[x]);
  switch (s.kind) {
    case 'liar': return `${j} is a liar.`;
    case 'truth': return `${j} tells the truth.`;
    case 'same': return `${j} and I are the same kind.`;
    case 'diff': return `${j} and I are different kinds.`;
    case 'count': return s.k === 1 ? 'Exactly one of us is a liar.' : `Exactly ${s.k} of us are liars.`;
    case 'oneOf': return `At least one of ${j} and ${k} is a liar.`;
    case 'both': return `${j} and ${k} both tell the truth.`;
    case 'all': return 'We are all liars.';
    default: void speaker; return '';
  }
}

/** Is statement s true, if truth[i] says who tells the truth? */
export function stmtTrue(s: Stmt, speaker: number, truth: boolean[]): boolean {
  const [j, k] = s.about;
  switch (s.kind) {
    case 'liar': return !truth[j];
    case 'truth': return truth[j];
    case 'same': return truth[speaker] === truth[j];
    case 'diff': return truth[speaker] !== truth[j];
    case 'count': return truth.filter((t) => !t).length === s.k;
    case 'oneOf': return !truth[j] || !truth[k];
    case 'both': return truth[j] && truth[k];
    case 'all': return truth.every((t) => !t);
    default: return false;
  }
}

/** Every assignment where truth-tellers say true things and liars say false things. */
export function solveIsland(stmts: Stmt[]): boolean[][] {
  const n = stmts.length;
  const out: boolean[][] = [];
  for (let m = 0; m < 1 << n; m++) {
    const truth = Array.from({ length: n }, (_, i) => !!(m & (1 << i)));
    if (stmts.every((s, i) => stmtTrue(s, i, truth) === truth[i])) out.push(truth);
  }
  return out;
}

export function makeIsland(r: Rng, n: number, hard: boolean): Stmt[] {
  const simple = ['liar', 'truth', 'count'];
  const kinds = hard ? ['liar', 'truth', 'same', 'diff', 'count', 'oneOf', 'both', 'all'] : simple;
  for (;;) {
    const stmts = Array.from({ length: n }, (_, i) => {
      const others = shuffle(r, Array.from({ length: n }, (_, x) => x).filter((x) => x !== i));
      const kind = pick(r, kinds);
      return { kind, about: others.slice(0, 2), k: kind === 'count' ? ri(r, 1, n - 1) : undefined } as Stmt;
    });
    // Not everyone may make the same kind of claim, and "all liars" only once.
    if (new Set(stmts.map((s) => s.kind)).size < Math.min(2, n)) continue;
    if (solveIsland(stmts).length === 1) return stmts;
  }
}

const who = (truth: boolean[], names: string[]) => {
  const t = names.filter((_, i) => truth[i]);
  return t.length === 0 ? 'Nobody' : t.length === 1 ? `Only ${t[0]}` : t.length === names.length ? 'All of them' : `${t.slice(0, -1).join(', ')} and ${last(t)}`;
};

export function islandQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const n = level === 3 ? 4 : 3;
  const names = shuffle(r, NAMES.slice(0, 6)).slice(0, n);
  const stmts = makeIsland(r, n, level > 1);
  const sol = solveIsland(stmts)[0];
  const intro = `On Hop Island every kangaroo is either a **truth-teller** (always tells the truth) or a **liar** (always lies).\n\n` +
    stmts.map((s, i) => `**${names[i]}:** "${stmtText(s, i, names)}"`).join('\n');
  const steps = [
    'Try one possibility at a time: suppose the first kangaroo tells the truth, and see what follows.',
    'If you reach a contradiction (a truth-teller saying something false, or a liar saying something true), that guess was wrong.',
    `The only way everything fits: ${names.map((nm, i) => `${nm} is a ${sol[i] ? 'truth-teller' : 'liar'}`).join(', ')}.`,
  ];
  if (level === 3) {
    const liars = sol.filter((t) => !t).length;
    const order = [0, 1, 2, 3, 4];
    return {
      id: `lab:logic:${seed}:${level}`, topic: 'logic', band: 'C', meta: { stmts, n }, optData: order,
      text: `${intro}\n\nHow many of them are liars?`, opts: order.map(String), ans: liars,
      hint: 'Look for a statement that cannot be said by a truth-teller or by a liar. Or try each case.', steps: [...steps, `So there ${liars === 1 ? 'is' : 'are'} **${liars}** liar${liars === 1 ? '' : 's'}.`],
      trick: 'Suppose, then look for a contradiction',
    };
  }
  const all: boolean[][] = [];
  for (let m = 0; m < 1 << n; m++) all.push(Array.from({ length: n }, (_, i) => !!(m & (1 << i))));
  const o = anyOptions(r, sol, shuffle(r, all), (t) => t.map(Number).join(''), (t) => who(t, names));
  return {
    id: `lab:logic:${seed}:${level}`, topic: 'logic', band: level === 1 ? 'A' : 'B', meta: { stmts, n }, optData: o.optData,
    text: `${intro}\n\nWho tells the truth?`, opts: o.opts, ans: o.ans,
    hint: 'Suppose the first kangaroo tells the truth. What must the others be? Does it all fit?', steps, trick: 'Suppose, then look for a contradiction',
  };
}

// ---------- pure: cross-out grids ----------

export interface GridClue { kind: 'not' | 'is' | 'or'; p: number; q?: number; t: number }
export interface GridPuzzle { people: string[]; things: string[]; clues: GridClue[]; sol: number[] }

const THING_SETS = [
  ['cat', 'dog', 'fish', 'rabbit'],
  ['apple', 'banana', 'cherry', 'mango'],
  ['red', 'blue', 'green', 'yellow'],
  ['piano', 'drum', 'flute', 'violin'],
];

function perms(n: number): number[][] {
  if (n === 1) return [[0]];
  const out: number[][] = [];
  for (const p of perms(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
  return out;
}

export const clueOk = (c: GridClue, sol: number[]) => c.kind === 'not' ? sol[c.p] !== c.t : c.kind === 'is' ? sol[c.p] === c.t : sol[c.p] === c.t || sol[c.q!] === c.t;

export function gridSolutions(n: number, clues: GridClue[]): number[][] {
  return perms(n).filter((p) => clues.every((c) => clueOk(c, p)));
}

export function makeGrid(r: Rng, n: number): GridPuzzle {
  const people = shuffle(r, NAMES).slice(0, n);
  const things = pick(r, THING_SETS).slice(0, n);
  const sol = shuffle(r, Array.from({ length: n }, (_, i) => i));
  const pool: GridClue[] = [];
  for (let p = 0; p < n; p++) for (let t = 0; t < n; t++) {
    if (sol[p] !== t) pool.push({ kind: 'not', p, t });
    for (let q = p + 1; q < n; q++) if (sol[p] === t || sol[q] === t) pool.push({ kind: 'or', p, q, t });
  }
  const clues: GridClue[] = [];
  for (const c of shuffle(r, pool)) {
    if (gridSolutions(n, clues).length === 1) break;
    clues.push(c);
  }
  // Drop clues that are not needed.
  for (let i = clues.length - 1; i >= 0; i--) {
    const without = clues.filter((_, k) => k !== i);
    if (gridSolutions(n, without).length === 1) clues.splice(i, 1);
  }
  return { people, things, clues, sol };
}

export function clueText(c: GridClue, g: GridPuzzle): string {
  const P = g.people, T = g.things;
  if (c.kind === 'not') return `${P[c.p]} does not have the ${T[c.t]}.`;
  if (c.kind === 'is') return `${P[c.p]} has the ${T[c.t]}.`;
  return `The ${T[c.t]} belongs to ${P[c.p]} or ${P[c.q!]}.`;
}

// ---------- the grid widget (play and challenge) ----------

function gridWidget(g: GridPuzzle, onChange?: () => void): { el: HTMLElement; marks: number[][]; check: () => { ok: boolean; tip?: string }; reveal: () => void } {
  const n = g.people.length;
  const marks = Array.from({ length: n }, () => Array(n).fill(0)); // 0 blank, 1 ✗, 2 ✓
  let auto = true;
  const table = h('table', { class: 'xgrid' });
  const cellBtns: HTMLButtonElement[][] = [];
  const paint = () => cellBtns.forEach((row, p) => row.forEach((b, t) => {
    b.textContent = ['', '✗', '✓'][marks[p][t]];
    b.dataset.m = String(marks[p][t]);
    b.setAttribute('aria-label', `${g.people[p]} and the ${g.things[t]}: ${['blank', 'crossed out', 'yes'][marks[p][t]]}`);
  }));
  table.append(h('thead', null, h('tr', null, h('th'), g.things.map((t) => h('th', { scope: 'col' }, t)))));
  const tb = h('tbody');
  g.people.forEach((pn, p) => {
    const row: HTMLButtonElement[] = [];
    tb.append(h('tr', null, h('th', { scope: 'row' }, pn), g.things.map((_, t) => {
      const b = h('button', { type: 'button', class: 'xgrid__c', 'data-p': String(p), 'data-t': String(t), onclick: () => {
        marks[p][t] = (marks[p][t] + 1) % 3;
        if (auto && marks[p][t] === 2) for (let k = 0; k < n; k++) { if (k !== t && marks[p][k] === 0) marks[p][k] = 1; if (k !== p && marks[k][t] === 0) marks[k][t] = 1; }
        sfx.tap(); paint(); onChange?.();
      } }) as HTMLButtonElement;
      row.push(b);
      return h('td', null, b);
    })));
    cellBtns.push(row);
  });
  table.append(tb);
  const autoBox = h('label', { class: 'check-line' }, h('input', { type: 'checkbox', checked: true, onchange: (e: Event) => { auto = (e.target as HTMLInputElement).checked; } }), ' Cross out the rest of the row and column when I tick ✓');
  paint();
  return {
    el: h('div', { class: 'xgrid-wrap' }, h('div', { class: 'xgrid-scroll' }, table), autoBox),
    marks,
    check: () => {
      for (let p = 0; p < n; p++) {
        const ticks = marks[p].map((m, t) => (m === 2 ? t : -1)).filter((t) => t >= 0);
        if (ticks.length !== 1) return { ok: false, tip: `Give ${g.people[p]} exactly one ✓.` };
      }
      const wrong = g.people.findIndex((_, p) => marks[p][g.sol[p]] !== 2);
      return wrong < 0 ? { ok: true } : { ok: false, tip: `Check ${g.people[wrong]}'s row against every clue.` };
    },
    reveal: () => { for (let p = 0; p < n; p++) for (let t = 0; t < n; t++) marks[p][t] = g.sol[p] === t ? 2 : 1; paint(); },
  };
}

export function gridPuzzle(seed: number, level: Level): BuildPuzzle {
  const r = mulberry32(seed);
  const n = level === 3 ? 4 : 3;
  const g = makeGrid(r, n);
  return {
    kind: 'build', id: `lab:logic-grid:${seed}:${level}`,
    text: `Each friend has a different ${g.things.join(', ').replace(/, ([^,]*)$/, ' or $1')}. Use the clues to fill in the grid: ✓ for yes, ✗ for no. Tap a square to change it.\n\n${g.clues.map((c, i) => `${i + 1}. ${clueText(c, g)}`).join('\n')}`,
    hint: 'Start with the "does not have" clues: cross them out. Then look for a row or column with only one square left.',
    steps: ['Put a ✗ for every "does not have" clue.', 'A row (or column) with only one empty square left must be ✓.', 'Each ✓ crosses out the rest of its row and column. Repeat until the grid is full.', `Answer: ${g.people.map((p, i) => `${p} has the ${g.things[g.sol[i]]}`).join(', ')}.`],
    trick: 'Cross out what cannot be',
    mount: (host) => {
      const w = gridWidget(g);
      host.append(w.el);
      return { check: w.check, reveal: w.reveal };
    },
  };
}

// ---------- play ----------

function islandTool(host: HTMLElement, ctx: PlayCtx) {
  let n = 3;
  let names: string[] = [];
  let stmts: Stmt[] = [];
  let guess: (boolean | null)[] = [];
  const cards = h('div', { class: 'roo-cards' });
  const note = say();
  const table = h('div');
  const fresh = () => {
    const r = Math.random;
    names = shuffle(r, NAMES).slice(0, n);
    stmts = makeIsland(r, n, n > 2);
    guess = Array(n).fill(null);
    clear(table);
    paint();
  };
  const paint = () => {
    clear(cards);
    const all = guess.every((g) => g !== null);
    stmts.forEach((s, i) => {
      const g = guess[i];
      const truth = guess.map((x) => !!x);
      const fits = all ? stmtTrue(s, i, truth) === truth[i] : null;
      cards.append(h('div', { class: `roo-card ${fits === true ? 'roo-card--ok' : fits === false ? 'roo-card--bad' : ''}` },
        h('b', { class: 'roo-card__name' }, `${names[i]} says:`),
        h('p', { class: 'roo-card__say' }, `“${stmtText(s, i, names)}”`),
        h('button', { type: 'button', class: `btn btn--small ${g === null ? 'btn--white' : g ? 'btn--good' : ''}`, 'data-who': String(i), 'aria-label': `${names[i]} is ${g === null ? 'not decided yet' : g ? 'a truth-teller' : 'a liar'}. Tap to change.`, onclick: () => {
          ctx.touched(); guess[i] = g === null ? true : g ? false : null; sfx.tap(); paint();
        } }, g === null ? '?' : g ? 'Truth-teller' : 'Liar'),
        fits === false ? h('small', null, g ? 'A truth-teller cannot say something false!' : 'A liar cannot say something true!') : fits ? h('small', null, 'This fits ✓') : null));
    });
    if (!all) note.set('Decide for each kangaroo: truth-teller or liar? Each card checks itself when everyone is decided.');
    else if (stmts.every((s, i) => stmtTrue(s, i, guess.map((x) => !!x)) === !!guess[i])) { note.set('Everything fits! You solved the island.', 'good'); sfx.correct(); }
    else note.set('Something does not fit yet. Change one guess and look again.', 'tip');
  };
  const showAll = () => {
    clear(table);
    const rows: HTMLElement[] = [];
    for (let m = 0; m < 1 << n; m++) {
      const truth = Array.from({ length: n }, (_, i) => !!(m & (1 << i)));
      const ok = stmts.every((s, i) => stmtTrue(s, i, truth) === truth[i]);
      rows.push(h('tr', { class: ok ? 'ok' : '' }, truth.map((t) => h('td', null, t ? 'T' : 'L')), h('td', null, ok ? '✓ fits' : '✗')));
    }
    table.append(h('table', { class: 'lab-table lab-table--tight' }, h('thead', null, h('tr', null, names.map((nm) => h('th', null, nm)), h('th', null, 'All fit?'))), h('tbody', null, rows)),
      h('p', { class: 'lab-tip' }, `With ${n} kangaroos there are only ${1 << n} possibilities. Checking them all always works!`));
  };
  const size = seg('Kangaroos', [[2, '2 kangaroos'], [3, '3 kangaroos'], [4, '4 kangaroos']], n, (v) => { n = v; fresh(); });
  host.append(h('div', { class: 'btn-row' }, size.el, btn('New island', fresh, 'btn--small btn--white'), btn('Show every possibility', showAll, 'btn--small btn--white')),
    h('p', { class: 'lab-tip' }, 'On Hop Island, truth-tellers always tell the truth and liars always lie.'),
    cards, note.el, table);
  fresh();
}

function gridTool(host: HTMLElement, ctx: PlayCtx) {
  let n = 3;
  const area = h('div');
  const note = say();
  const fresh = () => {
    clear(area);
    const g = makeGrid(Math.random, n);
    const w = gridWidget(g, () => ctx.touched());
    area.append(h('div', { class: 'lab-row' },
      panel('Clues', h('ol', { class: 'clue-list' }, g.clues.map((c) => h('li', null, clueText(c, g))))),
      panel('Grid', w.el, h('div', { class: 'btn-row' },
        btn('Check', () => { const res = w.check(); res.ok ? (sfx.correct(), note.set('All correct! Every clue fits.', 'good')) : (sfx.wrong(), note.set(res.tip ?? 'Not yet.', 'tip')); }, 'btn--good btn--small'),
        btn('Show answer', () => { w.reveal(); note.set('Here is the answer. Check each clue against it.'); }, 'btn--small btn--white')), note.el)));
    note.set('');
  };
  const size = seg('Grid size', [[3, '3 × 3'], [4, '4 × 4']], n, (v) => { n = v; fresh(); });
  host.append(h('div', { class: 'btn-row' }, size.el, btn('New puzzle', fresh, 'btn--small btn--white')), area);
  fresh();
}

export const logicLab: LabModule = {
  play: (host, ctx) => {
    const area = h('div');
    const s = seg('Tool', [['island', 'Hop Island'], ['grid', 'Cross-out grid']], 'island', (v) => { clear(area); v === 'island' ? islandTool(area, ctx) : gridTool(area, ctx); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    islandTool(area, ctx);
  },
  challenge: (seed, level) => level === 2 && seed % 2 === 0 ? gridPuzzle(seed, level) : { kind: 'mc', q: islandQuestion(seed, level) },
};
