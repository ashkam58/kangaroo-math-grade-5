// What today asks of Ayyanesh: the lesson (or mock, or rest) and its rounds.

import { addDays, dow, type ISODate } from '../core/dates';
import { get, today, type AppState, type StepId } from '../core/store';
import { TOPIC, type Topic } from '../core/topics';
import { buildSchedule, type DayPlan, type Schedule, type SnackLab } from './calendar';
import type { LessonDef, MockSpec } from './lessons';
import { labLive } from '../labs/registry';

export interface Round {
  step: StepId | 'mock' | 'review' | 'lab';
  name: string;
  minutes: string;
  what: string;
  href?: string;
  /** Which stage of the build brings this round to life (shown until it exists). */
  comingIn?: string;
  done: boolean;
}

export type MissionKind = 'lesson' | 'mock' | 'rest' | 'light' | 'contest' | 'before' | 'after' | 'free';

export interface Mission {
  kind: MissionKind;
  date: ISODate;
  day?: DayPlan;
  lesson?: LessonDef;
  mock?: MockSpec;
  topic: Topic;
  title: string;
  subtitle: string;
  rounds: Round[];
  /** The id rounds are saved under (lesson id, or day-YYYY-MM-DD for non-lesson days). */
  key: string;
  allDone: boolean;
  schedule: Schedule;
}

/** Which build stage brings each round to life; removed as the stages land. */
export const COMING: Partial<Record<Round['step'], string>> = {
  learn: 'Stage 5',
  recap: 'Stage 5',
};

/** All the rounds that can be played today are done. */
function playableDone(rounds: Round[]): boolean {
  const live = rounds.filter((r) => !r.comingIn);
  return live.length > 0 && live.every((r) => r.done);
}

function stepDone(s: AppState, key: string, step: StepId): boolean {
  return !!s.lessons[key]?.steps[step];
}

function lessonRounds(s: AppState, l: LessonDef, snack?: SnackLab): Round[] {
  const key = l.id;
  // A Friday snack whose lab is not built yet falls back to the usual sprint.
  const warm: Round = snack && labLive(snack.lab)
    ? { step: 'warmup', name: 'Spatial snack', minutes: '10 min', what: `Play in the ${snack.title}: it is Friday!`, href: `#/lab/${snack.lab}?for=${key}`, done: stepDone(s, key, 'warmup') }
    : { step: 'warmup', name: 'Warm-up sprint', minutes: '5–8 min', what: 'Quick mental maths that gets harder as you get faster.', href: `#/sprint?for=${key}`, done: stepDone(s, key, 'warmup') };
  const isWeak = l.kind === 'weak';
  return [
    warm,
    { step: 'learn', name: 'Learn', minutes: '10–15 min', what: isWeak ? 'A quick refresher on your weakest topic.' : 'Picture first, then a worked example step by step, then your turn.', href: `#/lesson/${key}/learn`, done: stepDone(s, key, 'learn'), comingIn: COMING.learn },
    { step: 'practice', name: 'Practice', minutes: '15–20 min', what: '6–8 questions worth 3, 4 and 5 points. Hints cost a star.', href: `#/lesson/${key}/practice`, done: stepDone(s, key, 'practice'), comingIn: COMING.practice },
    { step: 'twister', name: 'Brain twister', minutes: '5 min', what: 'One 5-point challenge. Take your time.', href: `#/lesson/${key}/twister`, done: stepDone(s, key, 'twister'), comingIn: COMING.twister },
    { step: 'recap', name: 'Recap cards', minutes: '2 min', what: '3 fact cards that come back just before you forget them.', href: `#/lesson/${key}/recap`, done: stepDone(s, key, 'recap'), comingIn: COMING.recap },
  ];
}

export function missionFor(date: ISODate = today()): Mission {
  const s = get();
  const schedule = buildSchedule(s, date);
  const day = schedule.byDate[date];
  const set = s.settings;
  const base = { date, day, schedule };

  if (date < set.startDate) {
    const l = schedule.nextLesson;
    return { ...base, kind: 'before', key: `day-${date}`, topic: TOPIC[l?.topic ?? 'speed'], title: 'The plan starts soon', subtitle: `Day one is ${set.startDate}. You can start early if you like.`, lesson: l, rounds: l ? lessonRounds(s, l) : [], allDone: false };
  }
  if (date === set.contestDate) {
    return { ...base, kind: 'contest', key: `day-${date}`, topic: TOPIC.strategy, title: 'Kangaroo Day!', subtitle: 'You have trained for this. Read carefully, skip and return, and enjoy it.', rounds: [], allDone: false };
  }
  if (date > set.contestDate) {
    return { ...base, kind: 'after', key: `day-${date}`, topic: TOPIC.strategy, title: 'The contest is done!', subtitle: 'Every lab and question is still here for fun.', rounds: [], allDone: false };
  }

  const key = `day-${date}`;
  if (!day) {
    return { ...base, kind: 'free', key, topic: TOPIC.speed, title: 'Free play', subtitle: 'Pick any lab or practice set.', rounds: [], allDone: false };
  }

  if (day.type === 'mock' && day.mock) {
    const rounds: Round[] = [
      { step: 'mock', name: day.mock.label, minutes: `${day.mock.minutes} min`, what: day.mock.kind === 'paper' ? `Print or open the ${day.mock.paperYear} PDF, set the timer, then type your answers into Past papers.` : 'Real timer, real scoring: +3/+4/+5, −1 for a wrong answer, 0 for a blank.', href: day.mock.kind === 'paper' ? `#/papers/${day.mock.paperYear}?for=${key}` : `#/mock/${day.mock.id}?for=${key}`, done: !!day.mockDone, comingIn: COMING.mock },
      { step: 'review', name: 'Review your mock', minutes: '10 min', what: 'Look at every question you missed, and whether guessing would have helped.', href: day.mock.kind === 'paper' ? `#/papers/${day.mock.paperYear}?for=${key}` : `#/mock/${day.mock.id}/review?for=${key}`, done: stepDone(s, key, 'recap'), comingIn: COMING.review },
    ];
    return { ...base, kind: 'mock', key, mock: day.mock, topic: TOPIC.strategy, title: 'Mock test Saturday', subtitle: day.mock.label, rounds, allDone: playableDone(rounds) };
  }

  if (day.type === 'rest') {
    const rounds: Round[] = [
      { step: 'review', name: 'Error-Log review', minutes: '10–15 min', what: 'Re-try questions you missed 1, 3 and 7 days ago.', href: `#/errors?for=${key}`, done: stepDone(s, key, 'practice'), comingIn: COMING.review },
    ];
    return { ...base, kind: 'rest', key, topic: TOPIC.strategy, title: 'Rest day', subtitle: 'Rest your brain. One short Error-Log review, then enjoy your Sunday.', rounds, allDone: playableDone(rounds) };
  }

  if (day.type === 'light') {
    const rounds: Round[] = [
      { step: 'warmup', name: 'Short warm-up', minutes: '5 min', what: 'A quick sprint to keep the facts fresh.', href: `#/sprint?for=${key}&min=5`, done: stepDone(s, key, 'warmup') },
      { step: 'recap', name: 'Recap cards', minutes: '5 min', what: 'Your fact cards that are due.', href: `#/lesson/${key}/recap`, done: stepDone(s, key, 'recap'), comingIn: COMING.recap },
    ];
    const isEve = date === addDays(set.contestDate, -1);
    return { ...base, kind: 'light', key, topic: TOPIC.speed, title: isEve ? 'Light day before the contest' : 'Light day', subtitle: isEve ? 'Easy wins only. Pack your pencils, sleep early.' : 'A short warm-up and your cards. Enjoy the holiday!', rounds, allDone: playableDone(rounds) };
  }

  // A topic day: the first lesson not yet done today, or the one done today.
  const pending = day.lessons.filter((l) => !day.done.includes(l.id));
  const lesson = pending[0] ?? day.lessons[0] ?? schedule.nextLesson;
  if (!lesson) {
    return { ...base, kind: 'free', key, topic: TOPIC.speed, title: 'All lessons done!', subtitle: 'Every lesson on the plan is finished. Mix practice and labs freely.', rounds: [], allDone: true };
  }
  const topic = TOPIC[lesson.topic];
  if (lesson.kind === 'mockday' && lesson.mock) {
    const m = lesson.mock;
    const done = !!s.mocks.find((x) => x.id === m.id);
    const rounds: Round[] = [
      { step: 'mock', name: m.label, minutes: `${m.minutes} min`, what: 'A full 30-question mock with the real timer and scoring.', href: m.kind === 'paper' ? `#/papers/${m.paperYear}?for=${lesson.id}` : `#/mock/${m.id}?for=${lesson.id}`, done, comingIn: COMING.mock },
      { step: 'review', name: 'Review your mock', minutes: '10 min', what: 'Every miss, the time you spent, and whether guessing would have helped.', href: m.kind === 'paper' ? `#/papers/${m.paperYear}?for=${lesson.id}` : `#/mock/${m.id}/review?for=${lesson.id}`, done: stepDone(s, lesson.id, 'recap'), comingIn: COMING.review },
    ];
    return { ...base, kind: 'lesson', key: lesson.id, lesson, mock: m, topic, title: lesson.title, subtitle: 'Exam mode: treat it like the real day.', rounds, allDone: playableDone(rounds) };
  }
  const rounds = lessonRounds(s, lesson, day.snack);
  const allDone = playableDone(rounds);
  return { ...base, kind: 'lesson', key: lesson.id, lesson, topic, title: lesson.title, subtitle: topic.blurb, rounds, allDone };
}

export function isWeekend(d: ISODate) { const w = dow(d); return w === 0 || w === 6; }
