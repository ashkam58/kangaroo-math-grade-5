// Every answer key in the bank is checked by an independent brute-force solver,
// and every generator is checked on hundreds of seeds.

import { describe, expect, it } from 'vitest';
import { BANK } from '../../src/bank';
import { TOPICS } from '../../src/core/topics';
import { generate, type GenKind } from '../../src/gen/questions';
import { SOLVERS, solveGenerated, type Answer } from '../verify/solvers';
import type { Question } from '../../src/bank/types';

const norm = (s: string) => s.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const numOf = (s: string) => {
  if (s.startsWith('<svg') || /[{}/]/.test(s) || /\d:\d/.test(s)) return NaN;
  const t = s.replace(/(\d) (\d)/g, '$1$2').replace(/[^0-9.]/g, '');
  return t ? Number(t) : NaN;
};

/** Which options match the solver's answer? */
function matches(q: Question, a: Answer): number[] {
  if (typeof a === 'object') return [a.index];
  if (typeof a === 'number') {
    const byNum = q.opts.map((o, i) => (numOf(o) === a ? i : -1)).filter((i) => i >= 0);
    if (byNum.length) return byNum;
    return q.opts.map((o, i) => (norm(o) === norm(String(a)) ? i : -1)).filter((i) => i >= 0);
  }
  return q.opts.map((o, i) => (norm(o) === norm(a) ? i : -1)).filter((i) => i >= 0);
}

function checkShape(q: Question) {
  expect(q.opts, `${q.id} has 5 options`).toHaveLength(5);
  expect(new Set(q.opts).size, `${q.id} options are all different`).toBe(5);
  expect(q.ans).toBeGreaterThanOrEqual(0);
  expect(q.ans).toBeLessThan(5);
  expect(q.hint.length, `${q.id} has a hint`).toBeGreaterThan(10);
  expect(q.steps.length, `${q.id} explains in steps`).toBeGreaterThanOrEqual(2);
  expect(q.trick.length, `${q.id} has a Kangaroo trick`).toBeGreaterThan(3);
  expect(['A', 'B', 'C']).toContain(q.band);
}

describe('hand-written bank', () => {
  it('has unique ids and valid topics', () => {
    const ids = BANK.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    const topicIds = new Set(TOPICS.map((t) => t.id));
    BANK.forEach((q) => expect(topicIds.has(q.topic), q.id).toBe(true));
    BANK.forEach((q) => expect(q.id.startsWith(`${q.topic}-${q.band}`), q.id).toBe(true));
  });

  it('covers every topic in every band (Phase 1 topics with at least 4 each)', () => {
    for (const t of TOPICS) {
      if (t.id === 'strategy') continue;
      for (const b of ['A', 'B', 'C'] as const) {
        const n = BANK.filter((q) => q.topic === t.id && q.band === b).length;
        const need = ['speed', 'digits', 'words', 'fractions', 'logic'].includes(t.id) ? 4 : 1;
        expect(n, `${t.id} band ${b}`).toBeGreaterThanOrEqual(need);
      }
    }
  });

  for (const q of BANK) {
    it(`${q.id}: key verified by brute force`, () => {
      checkShape(q);
      const solver = SOLVERS[q.id];
      expect(solver, `solver for ${q.id}`).toBeDefined();
      const found = matches(q, solver(q));
      expect(found, `${q.id}: solver answer matches exactly one option`).toHaveLength(1);
      expect(found[0], `${q.id}: that option is the key`).toBe(q.ans);
    });
  }
});

describe('generators', () => {
  const kinds: GenKind[] = ['frac', 'ratio', 'ages', 'digits', 'cal', 'mental'];
  for (const k of kinds) {
    it(`${k}: 400 seeds all verified`, () => {
      for (let seed = 1; seed <= 400; seed++) {
        const q = generate(k, seed);
        checkShape(q);
        const found = matches(q, solveGenerated(q));
        expect(found, `${q.id} ${q.text}`).toHaveLength(1);
        expect(found[0], `${q.id} ${q.text} opts ${q.opts.join('|')}`).toBe(q.ans);
        // Same seed, same question.
        expect(generate(k, seed).text).toBe(q.text);
      }
    });
  }
});
