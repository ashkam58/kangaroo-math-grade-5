// A wide sweep: every lab, 2,000 random seeds, every level. No puzzle may fail
// to build (the app uses a fresh random seed each time a challenge starts).

import { describe, expect, it } from 'vitest';
import { LAB_MODULES } from '../../src/labs';

describe('lab challenge sweep', () => {
  it('2,000 seeds × 3 levels × 15 labs all build', () => {
    let n = 0;
    for (const [id, m] of Object.entries(LAB_MODULES)) {
      for (let i = 0; i < 2000; i++) {
        const seed = (Math.imul(i + 1, 2654435761) ^ 0x5bd1e995) >>> 0;
        for (const lv of [1, 2, 3] as const) {
          let p;
          try { p = m.challenge(seed, lv); } catch (e) { throw new Error(`${id} seed ${seed} level ${lv}: ${e}`); }
          if (p.kind === 'mc') {
            expect(new Set(p.q.opts).size, `${id} ${seed} ${lv}`).toBe(5);
            expect(p.q.opts[p.q.ans], `${id} ${seed} ${lv}`).toBeDefined();
          }
          n++;
        }
      }
    }
    expect(n).toBe(15 * 2000 * 3);
  }, 120000);
});
