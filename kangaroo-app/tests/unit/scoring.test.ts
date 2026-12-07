import { describe, expect, it } from 'vitest';
import { bandOf, guessValue, kangarooScore, rankFor, type Band } from '../../src/core/scoring';

const paper = (answers: (string | null)[], key: string) =>
  answers.map((a, i) => ({ band: bandOf(i + 1) as Band, answer: a, correct: key[i] }));

describe('Kangaroo scoring', () => {
  const key = 'ABCDEABCDEABCDEABCDEABCDEABCDE';

  it('all right = 150', () => {
    expect(kangarooScore(paper(key.split(''), key)).score).toBe(150);
  });
  it('all blank = 30 (the starting points)', () => {
    expect(kangarooScore(paper(Array(30).fill(null), key)).score).toBe(30);
  });
  it('all wrong = 0', () => {
    const wrong = key.split('').map((c) => (c === 'A' ? 'B' : 'A'));
    expect(kangarooScore(paper(wrong, key)).score).toBe(0);
  });
  it('mixes bands correctly: 3 / 4 / 5 points and −1 per wrong', () => {
    const ans: (string | null)[] = Array(30).fill(null);
    ans[0] = 'A';   // right, band A: +3
    ans[1] = 'A';   // wrong: −1
    ans[10] = 'A';  // right, band B: +4
    ans[20] = 'A';  // right, band C: +5
    ans[29] = 'A';  // wrong: −1
    const r = kangarooScore(paper(ans, key));
    expect(r.score).toBe(30 + 3 - 1 + 4 + 5 - 1);
    expect(r).toMatchObject({ right: 3, wrong: 2, blank: 25, max: 150 });
  });
  it('a 15-question mini mock starts at 15 and tops out at 75', () => {
    const items = Array.from({ length: 15 }, (_, i) => ({ band: bandOf(i + 1, 15) as Band, answer: 'A', correct: 'A' }));
    const r = kangarooScore(items);
    expect(r).toMatchObject({ score: 75, max: 75, scaled150: 150 });
    expect(bandOf(5, 15)).toBe('A');
    expect(bandOf(6, 15)).toBe('B');
    expect(bandOf(11, 15)).toBe('C');
  });
  it('bands of a 30-question paper', () => {
    expect([1, 10, 11, 20, 21, 30].map((n) => bandOf(n))).toEqual(['A', 'A', 'B', 'B', 'C', 'C']);
  });
});

describe('guessing under the −1 rule', () => {
  it('a blind guess is slightly negative on 3, neutral on 4, slightly positive on 5', () => {
    expect(guessValue('A')).toBeCloseTo(-0.2);
    expect(guessValue('B')).toBeCloseTo(0);
    expect(guessValue('C')).toBeCloseTo(0.2);
  });
  it('after crossing out two options every guess is worth taking', () => {
    expect(guessValue('A', 3)).toBeGreaterThan(0);
    expect(guessValue('B', 3)).toBeGreaterThan(0);
    expect(guessValue('C', 3)).toBeGreaterThan(0);
  });
});

describe('ranks', () => {
  it('Joey → Hopper → Jumper → Champion', () => {
    expect(rankFor(0).rank.name).toBe('Joey');
    expect(rankFor(1500).rank.name).toBe('Hopper');
    expect(rankFor(4500).rank.name).toBe('Jumper');
    expect(rankFor(9000).rank.name).toBe('Champion');
    expect(rankFor(750).pct).toBeCloseTo(0.5);
    expect(rankFor(20000).pct).toBe(1);
  });
});
