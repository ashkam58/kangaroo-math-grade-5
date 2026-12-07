// Kangaroo contest scoring, plus the app's own stars, XP and ranks.

export type Band = 'A' | 'B' | 'C';

export const BAND_POINTS: Record<Band, number> = { A: 3, B: 4, C: 5 };

/** Band of question number n (1-based) in a 30-question paper. */
export function bandOf(n: number, total = 30): Band {
  const per = total / 3;
  return n <= per ? 'A' : n <= 2 * per ? 'B' : 'C';
}

export interface ScoreInput { band: Band; answer: string | null; correct: string }

export interface ScoreResult {
  score: number;
  max: number;
  start: number;
  right: number;
  wrong: number;
  blank: number;
  /** For short mocks: the same performance shown out of 150. */
  scaled150: number;
}

/**
 * Kangaroo rules: start with one point per question (30 for a full paper),
 * add 3/4/5 for each right answer, take 1 away for each wrong answer,
 * blanks score 0. A full paper's maximum is 30 + 10×3 + 10×4 + 10×5 = 150.
 */
export function kangarooScore(items: ScoreInput[]): ScoreResult {
  const start = items.length;
  let score = start;
  let max = start;
  let right = 0, wrong = 0, blank = 0;
  for (const it of items) {
    const pts = BAND_POINTS[it.band];
    max += pts;
    if (it.answer == null || it.answer === '') { blank++; continue; }
    if (it.answer === it.correct) { score += pts; right++; }
    else { score -= 1; wrong++; }
  }
  const scaled150 = max > 0 ? Math.round((score / max) * 150) : 0;
  return { score, max, start, right, wrong, blank, scaled150 };
}

/** Expected points from a guess when `left` options remain (one is right). */
export function guessValue(band: Band, left = 5): number {
  if (left < 1) return 0;
  return BAND_POINTS[band] / left - (left - 1) / left;
}

// ---------- stars, XP and ranks ----------

export const RANKS = [
  { name: 'Joey', xp: 0, line: 'Every champion starts in the pouch.' },
  { name: 'Hopper', xp: 1500, line: 'Out of the pouch and hopping!' },
  { name: 'Jumper', xp: 4500, line: 'Big jumps, steady landings.' },
  { name: 'Champion', xp: 9000, line: 'Ready for Kangaroo Day.' },
] as const;

export function rankFor(xp: number) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  const cur = RANKS[i];
  const next = RANKS[i + 1];
  const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { index: i, rank: cur, next, pct: Math.max(0, Math.min(1, pct)) };
}

/** XP for the things a student does. Kept in one place so the balance is easy to tune. */
export const XP = {
  correctFirstTry: { A: 10, B: 14, C: 20 } as Record<Band, number>,
  correctRetry: 4,
  stepDone: 15,
  dayDone: 50,
  sprintAnswer: 2,
  reviewFixed: 12,
  labChallenge: 15,
};

/** Stars per right answer on the first try; hints cost one star. */
export const STARS: Record<Band, number> = { A: 1, B: 2, C: 3 };
export const HINT_COST = 1;
