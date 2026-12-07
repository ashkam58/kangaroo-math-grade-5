// One question in the bank. Every question is original, written in the
// Kangaroo style, and its key is checked by brute force in tests/unit/bank.test.ts.

import type { TopicId } from '../core/topics';
import type { Band } from '../core/scoring';

export interface Question {
  id: string;
  topic: TopicId;
  band: Band;
  /**
   * Light markup: **bold**, {3/4} for a stacked fraction, and a blank line
   * for a new paragraph. Everything else is plain text.
   */
  text: string;
  /** Optional SVG figure (markup). */
  fig?: string;
  /** Five options, A to E. An option that starts with "<svg" is drawn as a picture. */
  opts: string[];
  /** Index of the right option, 0 = A. */
  ans: number;
  hint: string;
  /** The explanation, one step at a time. */
  steps: string[];
  /** The "Kangaroo trick" this question practises. */
  trick: string;
  /** Which lesson of the topic it suits best (1, 2, 3 …), if it matters. */
  lesson?: number;
  /** Generated questions remember their generator. */
  gen?: string;
}

export const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
export type Letter = (typeof LETTERS)[number];
