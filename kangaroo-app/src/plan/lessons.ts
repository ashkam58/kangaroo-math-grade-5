// The ordered queue of lesson days, phase by phase.
// On the default dates (7 Dec 2026 to 17 Mar 2027) every lesson lands exactly
// on the weekday the plan gave it. When days are missed, calendar.ts moves the
// queue forward and folds in the least important days first.

import type { TopicId } from '../core/topics';

export type LessonKind = 'topic' | 'mixed' | 'strategy' | 'blitz' | 'weak' | 'mockday';

export interface LessonDef {
  id: string;
  topic: TopicId;
  kind: LessonKind;
  phase: 1 | 2 | 3 | 4;
  title: string;
  /** Lower numbers are folded away first if the calendar runs short. */
  keep: number;
  /** For mock days: which mock runs. */
  mock?: MockSpec;
}

export interface MockSpec {
  id: string;
  kind: 'mini' | 'full' | 'paper';
  questions: 15 | 30;
  minutes: 35 | 75;
  paperYear?: 2020 | 2021 | 2022 | 2023;
  label: string;
}

const T = (id: string, topic: TopicId, phase: 1 | 2 | 3 | 4, title: string, keep = 6): LessonDef =>
  ({ id, topic, kind: 'topic', phase, title, keep });

export const PHASES = [
  { n: 1, name: 'Foundations', from: '2026-12-07', to: '2027-01-03', colour: '#FFC93C' },
  { n: 2, name: 'Core skills', from: '2027-01-04', to: '2027-02-07', colour: '#8E6CF0' },
  { n: 3, name: 'Spatial & hard problems', from: '2027-02-08', to: '2027-02-28', colour: '#FF5A5F' },
  { n: 4, name: 'Exam mode', from: '2027-03-01', to: '2027-03-17', colour: '#2EC4B6' },
] as const;

export const PHASE1: LessonDef[] = [
  // Week 1
  T('speed-1', 'speed', 1, 'Times-table turbo: 2, 5, 9 and 10', 9),
  T('digits-1', 'digits', 1, 'Place value: biggest and smallest numbers', 9),
  T('words-1', 'words', 1, 'Bar models: parts and wholes', 9),
  T('fractions-1', 'fractions', 1, 'Fractions are fair shares', 9),
  T('logic-1', 'logic', 1, 'Cross it out: elimination grids', 9),
  // Week 2
  T('speed-2', 'speed', 1, 'Tricky tables: 6, 7 and 8'),
  T('digits-2', 'digits', 1, 'Odd and even: parity tricks'),
  T('words-2', 'words', 1, 'Bar models: "more than" and "twice as much"'),
  T('fractions-2', 'fractions', 1, 'A fraction of a number'),
  T('logic-2', 'logic', 1, 'Truth-tellers and liars'),
  // Week 3 (24 and 25 Dec are light days)
  T('digits-3', 'digits', 1, 'Digit sums and digit puzzles'),
  T('words-3', 'words', 1, 'Age problems: everyone gets older together'),
  T('fractions-3', 'fractions', 1, 'Ratio and recipes'),
  // Week 4 (1 Jan is a light day)
  T('speed-3', 'speed', 1, 'Mental tricks: doubling, halving, ×11 and ×25', 5),
  T('words-4', 'words', 1, 'Working backwards'),
  T('logic-3', 'logic', 1, '"Exactly one statement is true"'),
  T('digits-4', 'digits', 1, 'Build the number: digits with rules', 5),
];

export const PHASE2: LessonDef[] = [
  // Week 5
  T('logic-4', 'logic', 2, 'Who is lying? Advanced truth puzzles'),
  T('puzzles-1', 'puzzles', 2, 'Magic sums and the total trick', 9),
  T('counting-1', 'counting', 2, 'Count it all: lists and tree diagrams', 9),
  T('patterns-1', 'patterns', 2, 'Repeating cycles: the 100th item', 9),
  T('area-1', 'area', 2, 'Perimeter and area of rectangles', 9),
  // Week 6
  T('divis-1', 'divis', 2, 'Divisibility rules from 2 to 11', 9),
  T('time-1', 'time', 2, 'Clocks and elapsed time', 9),
  T('logic-5', 'logic', 2, 'Seating and ordering puzzles'),
  T('puzzles-2', 'puzzles', 2, 'Circles and hexagons: corner numbers count twice'),
  T('counting-2', 'counting', 2, 'Grid paths and handshakes'),
  // Week 7
  T('patterns-2', 'patterns', 2, 'Number tables and growing patterns'),
  T('area-2', 'area', 2, 'L-shapes: slide the edges'),
  T('divis-2', 'divis', 2, 'Multiples, factors and remainders'),
  T('time-2', 'time', 2, 'Calendars and days of the week'),
  T('logic-6', 'logic', 2, 'Statements that talk about each other'),
  // Week 8
  T('puzzles-3', 'puzzles', 2, 'Missing digits in sums', 5),
  T('counting-3', 'counting', 2, 'Arrangements and seats around a table'),
  T('patterns-3', 'patterns', 2, 'Matchstick and dot patterns', 5),
  T('area-3', 'area', 2, 'Triangles are half rectangles'),
  T('divis-3', 'divis', 2, 'Divisibility puzzles with digits', 4),
  // Week 9
  T('time-3', 'time', 2, 'Time puzzles: mixing clocks and calendars', 4),
  T('logic-7', 'logic', 2, 'Logic mix: 5-point puzzles', 5),
  T('puzzles-4', 'puzzles', 2, 'Number puzzle mix: 5-point puzzles', 4),
  T('area-4', 'area', 2, 'Area tricks and angle facts', 5),
  { id: 'mixed-2', topic: 'strategy', kind: 'mixed', phase: 2, title: 'Phase 2 mixed review', keep: 2 },
];

export const PHASE3: LessonDef[] = [
  // Week 10
  T('nets-1', 'nets', 3, 'The 11 cube nets', 9),
  T('views-1', 'views', 3, 'Cube stacks: counting the hidden cubes', 9),
  T('folding-1', 'folding', 3, 'Fold and cut: halves and quarters', 9),
  T('mirrors-1', 'mirrors', 3, 'Mirror images and symmetry', 9),
  T('gears-1', 'gears', 3, 'Gears: direction and turns', 9),
  // Week 11
  T('nets-2', 'nets', 3, 'Opposite faces and dice'),
  T('views-2', 'views', 3, 'Views from the top, front and side'),
  T('mirrors-2', 'mirrors', 3, 'Mirror clocks and upside-down digits'),
  T('graphs-1', 'graphs', 3, 'Networks: paths that visit every dot', 9),
  T('games-1', 'games', 3, 'Winning strategies: work back from the end', 9),
  // Week 12
  T('views-3', 'views', 3, 'Most and fewest cubes; painted cubes'),
  T('folding-2', 'folding', 3, 'Folded paper: layers and holes'),
  T('mirrors-3', 'mirrors', 3, 'Rotations and jigsaw pieces'),
  T('graphs-2', 'graphs', 3, 'Map colouring and one-stroke drawings', 4),
  { id: 'mixed-3', topic: 'strategy', kind: 'mixed', phase: 3, title: 'Spatial mixed review', keep: 2 },
];

export function phase4(paperMocks: boolean): LessonDef[] {
  const midweek1: MockSpec = { id: 'mock-mid-1', kind: 'full', questions: 30, minutes: 75, label: 'Midweek full mock (bank)' };
  const midweek2: MockSpec = paperMocks
    ? { id: 'paper-2023', kind: 'paper', questions: 30, minutes: 75, paperYear: 2023, label: 'Past paper 2023 (full, timed)' }
    : { id: 'mock-mid-2', kind: 'full', questions: 30, minutes: 75, label: 'Midweek full mock (bank)' };
  return [
    // Week 13
    { id: 'strategy-1', topic: 'strategy', kind: 'strategy', phase: 4, title: 'Exam strategy: skip, eliminate, guess smart', keep: 9 },
    { id: 'blitz-1', topic: 'strategy', kind: 'blitz', phase: 4, title: 'Error-Log blitz', keep: 8 },
    { id: 'mockday-1', topic: 'strategy', kind: 'mockday', phase: 4, title: midweek1.label, keep: 5, mock: midweek1 },
    { id: 'weak-1', topic: 'strategy', kind: 'weak', phase: 4, title: 'Weak-topic boost', keep: 3 },
    { id: 'weak-2', topic: 'strategy', kind: 'weak', phase: 4, title: 'Weak-topic boost', keep: 1 },
    // Week 14
    { id: 'blitz-2', topic: 'strategy', kind: 'blitz', phase: 4, title: 'Error-Log blitz', keep: 3 },
    { id: 'weak-3', topic: 'strategy', kind: 'weak', phase: 4, title: 'Weak-topic boost', keep: 1 },
    { id: 'mockday-2', topic: 'strategy', kind: 'mockday', phase: 4, title: midweek2.label, keep: 5, mock: midweek2 },
    { id: 'strategy-2', topic: 'strategy', kind: 'strategy', phase: 4, title: 'Strategy review: your 75-minute plan', keep: 7 },
    { id: 'weak-4', topic: 'strategy', kind: 'weak', phase: 4, title: 'Weak-topic boost', keep: 1 },
    // Week 15
    { id: 'weak-5', topic: 'strategy', kind: 'weak', phase: 4, title: 'Weak-topic boost', keep: 2 },
    { id: 'blitz-3', topic: 'strategy', kind: 'blitz', phase: 4, title: 'Final Error-Log blitz', keep: 4 },
  ];
}

export function lessonQueue(paperMocks: boolean): LessonDef[] {
  return [...PHASE1, ...PHASE2, ...PHASE3, ...phase4(paperMocks)];
}

/** Extra lessons that are not on the calendar but live in the Library. */
export const BONUS_LESSONS: LessonDef[] = [
  T('probability-1', 'probability', 3, 'Spinners and fair chances', 3),
  T('probability-2', 'probability', 3, 'Speed, distance and time', 3),
  T('area-5', 'area', 3, 'Boxes: volume and surface', 3),
];

/** Saturday mocks: mini mocks in Phases 1-2, full ones from Phase 3. */
export function saturdayMock(date: string, index: number, phase3Start: string, paperMocks: boolean, fullIndex: number): MockSpec {
  if (date < phase3Start) {
    return { id: `mock-mini-${index + 1}`, kind: 'mini', questions: 15, minutes: 35, label: `Mini mock #${index + 1} (15 questions, 35 min)` };
  }
  if (paperMocks) {
    // Alternate: real paper, bank, real paper, bank, real paper ...
    const papers = [2020, 2021, 2022] as const;
    if (fullIndex % 2 === 0 && fullIndex / 2 < papers.length) {
      const y = papers[fullIndex / 2];
      return { id: `paper-${y}`, kind: 'paper', questions: 30, minutes: 75, paperYear: y, label: `Past paper ${y} (full, timed)` };
    }
    const bankNo = Math.floor(fullIndex / 2) + 1;
    return { id: `mock-full-${bankNo}`, kind: 'full', questions: 30, minutes: 75, label: `Full mock (bank) #${bankNo}` };
  }
  return { id: `mock-full-${fullIndex + 1}`, kind: 'full', questions: 30, minutes: 75, label: `Full mock (bank) #${fullIndex + 1}` };
}
