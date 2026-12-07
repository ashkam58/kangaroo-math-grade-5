import { describe, expect, it } from 'vitest';
import { freshState } from '../../src/core/store';
import { dueOn, logMistake, mastered, reviewResult } from '../../src/core/errorlog';
import { mockFor, practiceFor, twisterFor, pickSet } from '../../src/bank/select';
import { getQuestion } from '../../src/bank';
import { lessonQueue } from '../../src/plan/lessons';

describe('Error Log: re-tests after 1, 3 and 7 days', () => {
  it('walks a question through 1 → 3 → 7 days to mastered', () => {
    const s = freshState();
    logMistake(s, 'digits-B1', 'digits', '2026-12-07');
    expect(s.errorLog['digits-B1']).toMatchObject({ stage: 0, due: '2026-12-08' });
    expect(dueOn(s, '2026-12-07')).toHaveLength(0);
    expect(dueOn(s, '2026-12-08')).toHaveLength(1);
    reviewResult(s, 'digits-B1', true, '2026-12-08');
    expect(s.errorLog['digits-B1']).toMatchObject({ stage: 1, due: '2026-12-11' });
    reviewResult(s, 'digits-B1', true, '2026-12-11');
    expect(s.errorLog['digits-B1']).toMatchObject({ stage: 2, due: '2026-12-18' });
    reviewResult(s, 'digits-B1', true, '2026-12-18');
    expect(s.errorLog['digits-B1'].stage).toBe(3);
    expect(mastered(s)).toHaveLength(1);
    expect(dueOn(s, '2027-01-30')).toHaveLength(0);
  });

  it('a miss at any re-test starts again from 1 day', () => {
    const s = freshState();
    logMistake(s, 'logic-C2', 'logic', '2026-12-07');
    reviewResult(s, 'logic-C2', true, '2026-12-08');
    reviewResult(s, 'logic-C2', false, '2026-12-11');
    expect(s.errorLog['logic-C2']).toMatchObject({ stage: 0, due: '2026-12-12' });
    expect(s.errorLog['logic-C2'].history).toHaveLength(3);
  });
});

describe('choosing questions', () => {
  const s = freshState();
  const q = lessonQueue(true);

  it('every lesson gets 7 different questions that exist', () => {
    for (const l of q.filter((x) => x.kind !== 'mockday')) {
      const ids = practiceFor(s, l, `${l.id}/test`);
      expect(ids, l.id).toHaveLength(7);
      expect(new Set(ids).size, l.id).toBe(7);
      ids.forEach((id) => expect(getQuestion(id), id).toBeDefined());
    }
  });

  it('topic lessons practise their own topic', () => {
    const l = q.find((x) => x.id === 'fractions-2')!;
    expect(practiceFor(s, l, 'x').every((id) => getQuestion(id)!.topic === 'fractions')).toBe(true);
  });

  it('the twister is a 5-pointer', () => {
    for (const id of ['speed-1', 'logic-2', 'nets-1', 'words-3']) {
      const l = q.find((x) => x.id === id)!;
      expect(getQuestion(twisterFor(s, l, 'x'))!.band, id).toBe('C');
    }
  });

  it('mocks have 5/5/5 or 10/10/10 questions by band, all different, in contest order', () => {
    for (const n of [15, 30] as const) {
      const ids = mockFor(s, n, `mock/${n}`);
      expect(ids).toHaveLength(n);
      expect(new Set(ids).size).toBe(n);
      const qs = ids.map((id) => getQuestion(id)!);
      expect(qs.map((x) => x.band).join('')).toBe('A'.repeat(n / 3) + 'B'.repeat(n / 3) + 'C'.repeat(n / 3));
    }
  });

  it('never repeats a question inside one set', () => {
    const st = freshState();
    const first = pickSet(st, ['logic'], ['A', 'A', 'A', 'A'], 'seed');
    expect(new Set(first).size).toBe(4);
  });
});

describe('mocks keep the bands exact for many draws', () => {
  it('200 different mocks all have the right bands and no repeats', () => {
    const s = freshState();
    for (let i = 0; i < 100; i++) {
      for (const n of [15, 30] as const) {
        const ids = mockFor(s, n, `many/${n}/${i}`);
        const bands = ids.map((id) => getQuestion(id)!.band).join('');
        expect(bands, `draw ${i}`).toBe('A'.repeat(n / 3) + 'B'.repeat(n / 3) + 'C'.repeat(n / 3));
        expect(new Set(ids).size).toBe(n);
      }
    }
  });
});
