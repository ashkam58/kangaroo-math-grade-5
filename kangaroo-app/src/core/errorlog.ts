// The Error Log: every missed question comes back after 1 day, then 3 days,
// then 7 days. Getting the 7-day re-test right marks it as mastered.
// A miss at any re-test starts the cycle again from 1 day.

import { addDays, type ISODate } from './dates';
import type { AppState, ErrorEntry } from './store';
import type { TopicId } from './topics';

export const INTERVALS = [1, 3, 7] as const;

/** Record a miss: a new entry, or an existing one back to the 1-day re-test. */
export function logMistake(s: AppState, qid: string, topic: TopicId, date: ISODate): void {
  const e = s.errorLog[qid];
  if (e) {
    e.stage = 0;
    e.due = addDays(date, INTERVALS[0]);
    e.history.push({ date, correct: false });
    return;
  }
  s.errorLog[qid] = { qid, topic, added: date, stage: 0, due: addDays(date, INTERVALS[0]), history: [{ date, correct: false }] };
}

/** Record a re-test. Returns the new stage (3 = mastered). */
export function reviewResult(s: AppState, qid: string, correct: boolean, date: ISODate): number {
  const e = s.errorLog[qid];
  if (!e) return -1;
  e.history.push({ date, correct });
  if (!correct) {
    e.stage = 0;
    e.due = addDays(date, INTERVALS[0]);
    return 0;
  }
  const next = Math.min(3, e.stage + 1) as ErrorEntry['stage'];
  e.stage = next;
  e.due = next < 3 ? addDays(date, (INTERVALS as readonly number[])[next]) : e.due;
  return next;
}

export function isActive(e: ErrorEntry): boolean { return e.stage < 3; }

export function dueOn(s: AppState, date: ISODate): ErrorEntry[] {
  return Object.values(s.errorLog).filter((e) => isActive(e) && e.due <= date).sort((a, b) => a.due.localeCompare(b.due));
}

export function waiting(s: AppState, date: ISODate): ErrorEntry[] {
  return Object.values(s.errorLog).filter((e) => isActive(e) && e.due > date).sort((a, b) => a.due.localeCompare(b.due));
}

export function mastered(s: AppState): ErrorEntry[] {
  return Object.values(s.errorLog).filter((e) => !isActive(e));
}

/** Questions from past papers are stored as "paper:2021:14". */
export function paperRef(qid: string): { year: number; n: number } | null {
  const m = /^paper:(\d{4}):(\d{1,2})$/.exec(qid);
  return m ? { year: Number(m[1]), n: Number(m[2]) } : null;
}
