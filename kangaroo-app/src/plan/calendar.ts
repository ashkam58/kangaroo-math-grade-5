// Turns the lesson queue into a day-by-day calendar from the start date to
// contest day, and re-flows it when days are missed ("catch-up").
//
// The rule: lessons are a queue, not fixed dates. Each remaining lesson goes
// on the next free topic day. If there are more lessons than days left, the
// least important ones (lowest `keep`) are folded onto the Extra-practice shelf;
// if even that is not enough, some days get two lessons. Missed days are never
// shown as failures: they simply hold no lesson.

import { addDays, dow, type ISODate } from '../core/dates';
import type { AppState, Settings } from '../core/store';
import { lessonQueue, saturdayMock, type LessonDef, type MockSpec } from './lessons';

export type DayType = 'topic' | 'mock' | 'rest' | 'light' | 'contest';

export interface DayPlan {
  date: ISODate;
  type: DayType;
  phase: 1 | 2 | 3 | 4;
  /** Lessons done on this day (past) or planned for it (today/future). */
  lessons: LessonDef[];
  done: string[];
  mock?: MockSpec;
  mockDone?: boolean;
  status: 'past' | 'today' | 'future';
  /** A lesson sits later than the original plan put it. */
  moved?: boolean;
  /** Phase 1-2 Friday: lab to play instead of the mental-maths warm-up. */
  snack?: SnackLab;
  isDouble?: boolean;
}

export interface SnackLab { lab: string; title: string }

export interface Schedule {
  days: DayPlan[];
  byDate: Record<ISODate, DayPlan>;
  /** Lessons folded onto the Extra-practice shelf to make the calendar fit. */
  folded: LessonDef[];
  movedCount: number;
  /** Lessons the original plan put before today that are not done yet. */
  behind: number;
  plannedDate: Record<string, ISODate>;
  remaining: LessonDef[];
  nextLesson?: LessonDef;
  queue: LessonDef[];
}

export const SNACK_ROTATION: SnackLab[] = [
  { lab: 'nets', title: 'Cube Net Folder' },
  { lab: 'mirror', title: 'Mirror & Turn Lab' },
  { lab: 'stack', title: 'Cube Stack Builder' },
  { lab: 'foldcut', title: 'Fold-and-Cut Lab' },
  { lab: 'gears', title: 'Gears Lab' },
  { lab: 'nets', title: 'Net Folder: opposite faces' },
  { lab: 'mirror', title: 'Mirror clocks' },
];

function baseType(date: ISODate, s: Settings): DayType {
  if (date === s.contestDate) return 'contest';
  if (date === addDays(s.contestDate, -1)) return 'light';
  if (s.lightDays.includes(date)) return 'light';
  const d = dow(date);
  if (d === 6) return 'mock';
  if (d === 0) return 'rest';
  return 'topic';
}

let flexCounter = 0;
function flexDay(): LessonDef {
  flexCounter += 1;
  return { id: `flex-${flexCounter}`, topic: 'strategy', kind: 'weak', phase: 4, title: 'Weak-topic boost', keep: 0 };
}

/**
 * Fit `items` into `slots` days. Returns one list of lessons per slot plus
 * whatever had to be folded away.
 */
export function fit(items: LessonDef[], slots: number): { placed: LessonDef[][]; folded: LessonDef[] } {
  const list = [...items];
  const folded: LessonDef[] = [];
  // 1. Fold the least important lessons (but never the ones marked keep >= 8).
  while (list.length > slots) {
    let idx = -1;
    let min = 8;
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].keep < min) { min = list[i].keep; idx = i; }
    }
    if (idx < 0) break;
    folded.unshift(list.splice(idx, 1)[0]);
  }
  // 2. Spare days at the end become extra weak-topic boosts.
  while (list.length < slots) list.push(flexDay());
  // 3. If there are still more lessons than days, some days take two.
  const placed: LessonDef[][] = [];
  if (slots <= 0) return { placed, folded: [...folded, ...list] };
  const n = list.length;
  const per = Math.floor(n / slots);
  const extra = n % slots;
  let k = 0;
  for (let i = 0; i < slots; i++) {
    const take = per + (i < extra ? 1 : 0);
    placed.push(list.slice(k, k + take));
    k += take;
  }
  return { placed, folded };
}

export function buildSchedule(state: AppState, today: ISODate): Schedule {
  flexCounter = 0;
  const s = state.settings;
  const queue = lessonQueue(s.pastPaperMocks);

  // Every date from the start to contest day.
  const dates: ISODate[] = [];
  for (let d = s.startDate; d <= s.contestDate && dates.length < 400; d = addDays(d, 1)) dates.push(d);
  const types = dates.map((d) => baseType(d, s));
  const topicDates = dates.filter((_, i) => types[i] === 'topic');

  // The original plan: what each day would hold if no day were ever missed.
  const original = fit(queue, topicDates.length);
  const plannedDate: Record<string, ISODate> = {};
  original.placed.forEach((ls, i) => ls.forEach((l) => { plannedDate[l.id] = topicDates[i]; }));
  const phaseOfPlanned = new Map<ISODate, 1 | 2 | 3 | 4>();
  original.placed.forEach((ls, i) => { if (ls[0]) phaseOfPlanned.set(topicDates[i], ls[0].phase); });

  const phase3Start = queue.find((l) => l.phase === 3);
  const p3Date = (phase3Start && plannedDate[phase3Start.id]) || '9999-12-31';

  // What has been done, and on which day.
  const doneOn: Record<ISODate, LessonDef[]> = {};
  const isDone = (l: LessonDef) => !!state.lessons[l.id]?.doneOn;
  for (const l of queue) {
    const on = state.lessons[l.id]?.doneOn;
    if (on) (doneOn[on] ??= []).push(l);
  }

  // Remaining lessons go on the remaining topic days.
  const remaining = queue.filter((l) => !isDone(l));
  const todayHasDone = (doneOn[today] ?? []).length > 0;
  const futureSlots = topicDates.filter((d) => d > today || (d === today && !todayHasDone));
  flexCounter = 100;
  const projected = fit(remaining, futureSlots.length);
  const projectedOn: Record<ISODate, LessonDef[]> = {};
  futureSlots.forEach((d, i) => { projectedOn[d] = projected.placed[i] ?? []; });

  const mockById = new Set(state.mocks.map((m) => m.id));
  const days: DayPlan[] = [];
  let currentPhase: 1 | 2 | 3 | 4 = 1;
  let satIndex = 0;
  let fullIndex = 0;
  let snackIndex = 0;
  let movedCount = 0;

  dates.forEach((date, i) => {
    const type = types[i];
    const p = phaseOfPlanned.get(date);
    if (p) currentPhase = p;
    const status: DayPlan['status'] = date < today ? 'past' : date === today ? 'today' : 'future';
    const done = (doneOn[date] ?? []).map((l) => l.id);
    let lessons: LessonDef[] = [...(doneOn[date] ?? [])];
    if (date >= today && projectedOn[date]) lessons = [...lessons, ...projectedOn[date]];
    const day: DayPlan = { date, type, phase: currentPhase, lessons, done, status };
    if (type === 'topic') {
      const pending = lessons.filter((l) => !done.includes(l.id));
      day.moved = pending.some((l) => plannedDate[l.id] && plannedDate[l.id] < date);
      if (day.moved) movedCount += pending.filter((l) => plannedDate[l.id] && plannedDate[l.id] < date).length;
      day.isDouble = pending.length > 1;
      if (s.spatialSnackFridays && dow(date) === 5 && currentPhase <= 2) {
        day.snack = SNACK_ROTATION[snackIndex % SNACK_ROTATION.length];
        snackIndex++;
      }
    }
    if (type === 'mock') {
      day.mock = saturdayMock(date, satIndex, p3Date, s.pastPaperMocks, fullIndex);
      if (date >= p3Date) fullIndex++;
      satIndex++;
      day.mockDone = mockById.has(day.mock.id);
    }
    days.push(day);
  });

  // Mock days inside the lesson queue (Phase 4 midweek mocks).
  for (const d of days) {
    const md = d.lessons.find((l) => l.kind === 'mockday' && l.mock);
    if (md && md.mock && d.type === 'topic') d.mockDone = mockById.has(md.mock.id);
  }

  const byDate: Record<ISODate, DayPlan> = {};
  days.forEach((d) => { byDate[d.date] = d; });

  const behind = queue.filter((l) => plannedDate[l.id] && plannedDate[l.id] < today && !isDone(l)).length;

  return {
    days,
    byDate,
    folded: projected.folded,
    movedCount,
    behind,
    plannedDate,
    remaining,
    nextLesson: remaining[0],
    queue,
  };
}

/** Days, hours, minutes and seconds until 8:00 on contest morning. */
export function countdown(contestDate: ISODate, now: Date): { days: number; hours: number; minutes: number; seconds: number; past: boolean } {
  const [y, m, d] = contestDate.split('-').map(Number);
  const target = new Date(y, m - 1, d, 8, 0, 0).getTime();
  let diff = Math.floor((target - now.getTime()) / 1000);
  const past = diff <= 0;
  diff = Math.max(0, diff);
  return {
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    minutes: Math.floor((diff % 3600) / 60),
    seconds: diff % 60,
    past,
  };
}
