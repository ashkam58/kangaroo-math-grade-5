import { describe, expect, it } from 'vitest';
import { freshState, normalise, parseBackup } from '../../src/core/store';
import { streak } from '../../src/core/progress';
import { Adaptive, MAX_LEVEL, mentalQuestion } from '../../src/gen/mental';

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

describe('backup and restore', () => {
  it('round-trips through export JSON', () => {
    const st = freshState();
    st.xp = 1234;
    st.lessons['speed-1'] = { steps: { warmup: '2026-12-07' } };
    const text = JSON.stringify({ app: 'kangaroo-coach', exportedAt: 'x', state: st });
    const r = parseBackup(text);
    expect(r.ok).toBe(true);
    expect(r.state!.xp).toBe(1234);
    expect(r.state!.lessons['speed-1'].steps.warmup).toBe('2026-12-07');
  });
  it('rejects files that are not backups', () => {
    expect(parseBackup('not json').ok).toBe(false);
    expect(parseBackup('{"hello":1}').ok).toBe(false);
  });
  it('repairs broken or missing fields', () => {
    const st = normalise({ xp: -5, settings: { contestDate: 'nope', warmupMinutes: 99 }, attempts: 'x' });
    expect(st.xp).toBe(0);
    expect(st.settings.contestDate).toBe('2027-03-18');
    expect(st.settings.warmupMinutes).toBe(10);
    expect(Array.isArray(st.attempts)).toBe(true);
  });
});

describe('streak', () => {
  it('counts study days and lets Sundays rest without breaking it', () => {
    const st = freshState();
    for (const d of ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-14']) st.activity[d] = { xp: 10, minutes: 5, steps: 1 };
    // 13 Dec is a Sunday with nothing done: still a 4-day streak on the 14th.
    expect(streak(st, '2026-12-14')).toBe(4);
  });
  it('does not drop today before anything is done', () => {
    const st = freshState();
    st.activity['2026-12-09'] = { xp: 10, minutes: 5, steps: 1 };
    expect(streak(st, '2026-12-10')).toBe(1);
  });
  it('breaks on a missed weekday', () => {
    const st = freshState();
    st.activity['2026-12-08'] = { xp: 10, minutes: 5, steps: 1 };
    st.activity['2026-12-10'] = { xp: 10, minutes: 5, steps: 1 };
    expect(streak(st, '2026-12-10')).toBe(1);
  });
});

describe('mental maths generator', () => {
  it('every level gives whole-number answers that match the question', () => {
    const rng = seeded(42);
    for (let level = 1; level <= MAX_LEVEL; level++) {
      for (let i = 0; i < 400; i++) {
        const q = mentalQuestion(level, rng);
        expect(Number.isInteger(q.answer)).toBe(true);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.tip.length).toBeGreaterThan(5);
        // Re-compute the answer from the text, independently of the generator.
        expect(evaluate(q.text)).toBe(q.answer);
      }
    }
  });
  it('levels up after three fast right answers and down after two misses', () => {
    const ad = new Adaptive(3);
    ad.record(true, 1); ad.record(true, 1);
    expect(ad.record(true, 1)).toBe('up');
    expect(ad.level).toBe(4);
    ad.record(false, 3);
    expect(ad.record(false, 3)).toBe('down');
    expect(ad.level).toBe(3);
  });
});

/** Independent checker: solve each sprint question from its text. */
function evaluate(text: string): number {
  let m: RegExpMatchArray | null;
  if ((m = text.match(/^Double (\d+)$/))) return 2 * +m[1];
  if ((m = text.match(/^Half of (\d+)$/))) return +m[1] / 2;
  if ((m = text.match(/^(\d+)\/(\d+) of (\d+)$/))) return (+m[3] / +m[2]) * +m[1];
  if ((m = text.match(/^\? × (\d+) = (\d+)$/))) return +m[2] / +m[1];
  if ((m = text.match(/^(\d+) \+ \? = (\d+)$/))) return +m[2] - +m[1];
  if ((m = text.match(/^(\d+) × (\d+) \+ (\d+)$/))) return +m[1] * +m[2] + +m[3];
  if ((m = text.match(/^(\d+) ([+−×÷]) (\d+)$/))) {
    const a = +m[1], b = +m[3];
    return m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b;
  }
  throw new Error('Unknown question form: ' + text);
}
