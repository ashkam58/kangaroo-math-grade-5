import { describe, expect, it } from 'vitest';
import { freshState, type AppState } from '../../src/core/store';
import { addDays, dow } from '../../src/core/dates';
import { buildSchedule, countdown, fit } from '../../src/plan/calendar';
import { lessonQueue, PHASE1, PHASE2, PHASE3 } from '../../src/plan/lessons';

const lessonOn = (st: AppState, today: string, date: string) =>
  buildSchedule(st, today).byDate[date].lessons.map((l) => l.id);

describe('default plan (7 Dec 2026 to 18 Mar 2027)', () => {
  const st = freshState();
  const sched = buildSchedule(st, '2026-12-07');

  it('starts on a Monday and the contest is a Thursday', () => {
    expect(dow('2026-12-07')).toBe(1);
    expect(dow('2027-03-18')).toBe(4);
  });

  it('covers 101 study days plus contest day', () => {
    expect(sched.days.length).toBe(102);
    expect(sched.days[0].date).toBe('2026-12-07');
    expect(sched.days[sched.days.length - 1].type).toBe('contest');
  });

  it('has exactly as many lessons as topic days, so nothing moves or folds', () => {
    const topicDays = sched.days.filter((d) => d.type === 'topic').length;
    expect(lessonQueue(true).length).toBe(topicDays);
    expect(sched.movedCount).toBe(0);
    expect(sched.behind).toBe(0);
    expect(sched.folded).toHaveLength(0);
    expect(PHASE1).toHaveLength(17);
    expect(PHASE2).toHaveLength(25);
    expect(PHASE3).toHaveLength(15);
  });

  it('puts each phase on the dates the plan gave it', () => {
    expect(lessonOn(st, '2026-12-07', '2026-12-07')).toEqual(['speed-1']);
    expect(lessonOn(st, '2026-12-07', '2026-12-11')).toEqual(['logic-1']);
    expect(lessonOn(st, '2026-12-07', '2026-12-23')).toEqual(['fractions-3']);
    expect(lessonOn(st, '2026-12-07', '2026-12-31')).toEqual(['digits-4']);
    expect(lessonOn(st, '2026-12-07', '2027-01-04')).toEqual(['logic-4']);
    expect(lessonOn(st, '2026-12-07', '2027-02-05')).toEqual(['mixed-2']);
    expect(lessonOn(st, '2026-12-07', '2027-02-08')).toEqual(['nets-1']);
    expect(lessonOn(st, '2026-12-07', '2027-02-26')).toEqual(['mixed-3']);
    expect(lessonOn(st, '2026-12-07', '2027-03-01')).toEqual(['strategy-1']);
    expect(lessonOn(st, '2026-12-07', '2027-03-16')).toEqual(['blitz-3']);
  });

  it('labels the phases by date', () => {
    expect(sched.byDate['2027-01-03'].phase).toBe(1);
    expect(sched.byDate['2027-01-04'].phase).toBe(2);
    expect(sched.byDate['2027-02-07'].phase).toBe(2);
    expect(sched.byDate['2027-02-08'].phase).toBe(3);
    expect(sched.byDate['2027-03-01'].phase).toBe(4);
  });

  it('makes holidays and the day before the contest light days', () => {
    for (const d of ['2026-12-24', '2026-12-25', '2027-01-01', '2027-03-17']) expect(sched.byDate[d].type).toBe('light');
  });

  it('runs mini mocks on Saturdays in Phases 1-2 and full mocks from Phase 3', () => {
    expect(sched.byDate['2026-12-12'].mock).toMatchObject({ kind: 'mini', questions: 15, minutes: 35, id: 'mock-mini-1' });
    expect(sched.byDate['2027-02-06'].mock).toMatchObject({ kind: 'mini', id: 'mock-mini-9' });
    expect(sched.byDate['2027-02-13'].mock).toMatchObject({ kind: 'paper', paperYear: 2020, questions: 30, minutes: 75 });
    expect(sched.byDate['2027-02-20'].mock).toMatchObject({ kind: 'full', id: 'mock-full-1' });
    expect(sched.byDate['2027-02-27'].mock).toMatchObject({ kind: 'paper', paperYear: 2021 });
    expect(sched.byDate['2027-03-06'].mock).toMatchObject({ kind: 'full', id: 'mock-full-2' });
    expect(sched.byDate['2027-03-13'].mock).toMatchObject({ kind: 'paper', paperYear: 2022 });
  });

  it('uses only bank mocks when past-paper mocks are switched off, with unique ids', () => {
    const s2 = freshState();
    s2.settings.pastPaperMocks = false;
    const sc = buildSchedule(s2, '2026-12-07');
    const ids = sc.days.filter((d) => d.mock).map((d) => d.mock!.id);
    const mid = sc.queue.filter((l) => l.mock).map((l) => l.mock!.id);
    const all = [...ids, ...mid];
    expect(new Set(all).size).toBe(all.length);
    expect(sc.days.some((d) => d.mock?.kind === 'paper')).toBe(false);
  });

  it('gives Phase 1-2 Fridays a spatial snack, and none in Phase 3', () => {
    expect(sched.byDate['2026-12-11'].snack?.lab).toBe('nets');
    expect(sched.byDate['2027-02-05'].snack).toBeDefined();
    expect(sched.byDate['2027-02-12'].snack).toBeUndefined();
  });
});

describe('catch-up', () => {
  it('moves the queue forward after missed days and folds the least important days', () => {
    const st = freshState();
    st.lessons['speed-1'] = { steps: { learn: '2026-12-07', practice: '2026-12-07' }, doneOn: '2026-12-07' };
    // Missed Tue 8 and Wed 9 Dec. Today is Thu 10 Dec.
    const sc = buildSchedule(st, '2026-12-10');
    expect(sc.byDate['2026-12-07'].done).toEqual(['speed-1']);
    expect(sc.byDate['2026-12-08'].lessons).toEqual([]); // a quiet free day, not a red mark
    expect(sc.byDate['2026-12-10'].lessons.map((l) => l.id)).toEqual(['digits-1']);
    expect(sc.byDate['2026-12-10'].moved).toBe(true);
    expect(sc.behind).toBe(2); // digits-1 and words-1 were planned before today
    expect(sc.folded.map((f) => f.id)).toEqual(['weak-3', 'weak-4']);
    // Everything still ends before the contest.
    expect(sc.byDate['2027-03-16'].lessons.length).toBeGreaterThan(0);
    expect(sc.byDate['2027-03-17'].type).toBe('light');
  });

  it('never folds key lessons: it doubles up days instead', () => {
    const st = freshState();
    // Nothing done at all, and today is 1 March: 60 lessons, 12 days.
    const sc = buildSchedule(st, '2027-03-01');
    const ids = sc.folded.map((f) => f.id);
    expect(ids).not.toContain('speed-1');
    expect(ids).not.toContain('nets-1');
    expect(ids).not.toContain('strategy-1');
    const placed = sc.days.filter((d) => d.date >= '2027-03-01').flatMap((d) => d.lessons.map((l) => l.id));
    expect(placed).toContain('nets-1');
    expect(sc.days.some((d) => d.isDouble)).toBe(true);
  });

  it('fills spare days with boosts when the student works ahead', () => {
    const st = freshState();
    for (const id of ['speed-1', 'digits-1', 'words-1']) st.lessons[id] = { steps: {}, doneOn: '2026-12-07' };
    const sc = buildSchedule(st, '2026-12-08');
    expect(sc.byDate['2026-12-08'].lessons.map((l) => l.id)).toEqual(['fractions-1']);
    expect(sc.folded).toHaveLength(0);
    const boosts = sc.days.flatMap((d) => d.lessons).filter((l) => l.id.startsWith('flex-'));
    expect(boosts.length).toBe(2);
  });

  it('re-flows when the contest date changes', () => {
    const st = freshState();
    st.settings.contestDate = '2027-03-25';
    const sc = buildSchedule(st, '2026-12-07');
    expect(sc.days[sc.days.length - 1].date).toBe('2027-03-25');
    expect(sc.byDate['2027-03-24'].type).toBe('light');
    expect(sc.byDate['2027-03-17'].type).toBe('topic');
    expect(sc.folded).toHaveLength(0);
  });
});

describe('fit()', () => {
  const L = (id: string, keep: number) => ({ id, topic: 'speed' as const, kind: 'topic' as const, phase: 1 as const, title: id, keep });
  it('places one per slot when it fits exactly', () => {
    const r = fit([L('a', 5), L('b', 5)], 2);
    expect(r.placed.map((p) => p.map((x) => x.id))).toEqual([['a'], ['b']]);
  });
  it('folds lowest keep first, latest first among ties', () => {
    const r = fit([L('a', 9), L('b', 1), L('c', 1), L('d', 9)], 3);
    expect(r.folded.map((x) => x.id)).toEqual(['c']);
  });
  it('folds everything when no days remain', () => {
    const r = fit([L('a', 9)], 0);
    expect(r.placed).toEqual([]);
    expect(r.folded.map((x) => x.id)).toEqual(['a']);
  });
});

describe('countdown', () => {
  it('counts to 8:00 on contest morning', () => {
    const c = countdown('2027-03-18', new Date(2027, 2, 17, 8, 0, 0));
    expect(c).toMatchObject({ days: 1, hours: 0, minutes: 0, seconds: 0, past: false });
    expect(countdown('2027-03-18', new Date(2027, 2, 18, 9)).past).toBe(true);
  });
  it('shows 101 days on the first morning', () => {
    expect(countdown('2027-03-18', new Date(2026, 11, 7, 8, 0, 0)).days).toBe(101);
  });
  it('addDays crosses year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
