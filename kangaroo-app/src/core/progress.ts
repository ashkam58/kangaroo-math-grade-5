// Awarding XP and stars, tracking study days, and the streak.

import { addDays, dow, type ISODate } from './dates';
import { get, today, update, type AppState, type StepId } from './store';
import { rankFor } from './scoring';

export interface AwardResult { rankedUp: boolean; newRank?: string }

/** Add XP (and optionally stars) for today, and report a rank-up so the screen can celebrate. */
export function award(xp: number, stars = 0, minutes = 0): AwardResult {
  const before = rankFor(get().xp).index;
  const d = today();
  update((s) => {
    s.xp = Math.max(0, s.xp + xp);
    s.stars = Math.max(0, s.stars + stars);
    const a = (s.activity[d] ??= { xp: 0, minutes: 0, steps: 0 });
    a.xp += Math.max(0, xp);
    a.minutes += minutes;
  });
  const after = rankFor(get().xp);
  return after.index > before ? { rankedUp: true, newRank: after.rank.name } : { rankedUp: false };
}

export function spendStars(n: number): boolean {
  if (get().stars < n) return false;
  update((s) => { s.stars -= n; });
  return true;
}

export function markStep(lessonId: string, step: StepId): void {
  const d = today();
  update((s) => {
    const lp = (s.lessons[lessonId] ??= { steps: {} });
    if (!lp.steps[step]) {
      lp.steps[step] = d;
      const a = (s.activity[d] ??= { xp: 0, minutes: 0, steps: 0 });
      a.steps += 1;
    }
    // A lesson counts as done once its Practice round is finished. (Learn is
    // the recommended way in, but the calendar moves on with Practice.)
    if (!lp.doneOn && lp.steps.practice) lp.doneOn = d;
  });
}

/** Rest days (Sundays) and light days never break a streak. */
export function isRestLike(state: AppState, date: ISODate): boolean {
  return dow(date) === 0 || state.settings.lightDays.includes(date);
}

/**
 * Days in a row with some study. Today only adds to the streak once something
 * is done; until then the streak runs up to yesterday.
 */
export function streak(state: AppState, todayDate: ISODate): number {
  const active = (d: ISODate) => (state.activity[d]?.xp ?? 0) > 0 || (state.activity[d]?.steps ?? 0) > 0;
  let n = 0;
  let d = todayDate;
  if (!active(d)) d = addDays(d, -1);
  for (let guard = 0; guard < 500; guard++) {
    if (d < state.settings.startDate && !active(d)) break;
    if (active(d)) n++;
    else if (!isRestLike(state, d)) break;
    d = addDays(d, -1);
  }
  return n;
}
