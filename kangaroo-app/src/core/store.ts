// All of Ayyanesh's progress lives in one versioned record in localStorage.
// Export writes it to a .json file; Import checks a file and restores it.

import { toISO, isValidISO, type ISODate } from './dates';
import type { TopicId } from './topics';

export const STORAGE_KEY = 'kangaroo-coach/v1';
export const SCHEMA_VERSION = 1;

export interface Settings {
  studentName: string;
  startDate: ISODate;
  contestDate: ISODate;
  muted: boolean;
  motion: 'auto' | 'reduce' | 'full';
  warmupMinutes: number;
  /** Phase 1-2 Fridays: swap the mental-maths warm-up for a 10-minute spatial lab. */
  spatialSnackFridays: boolean;
  /** Phase 3-4 Saturdays: alternate real past papers with mocks from the bank. */
  pastPaperMocks: boolean;
  /** Days that only get warm-up + flashcards (holidays). */
  lightDays: ISODate[];
  /** Testing only: pretend today is this date. Empty = use the real date. */
  pretendToday: ISODate | '';
}

export type StepId = 'warmup' | 'learn' | 'practice' | 'twister' | 'recap';

export interface LessonProgress {
  steps: Partial<Record<StepId, ISODate>>;
  /** Set when the Practice round is finished: the lesson then counts as done. */
  doneOn?: ISODate;
}

export interface Attempt {
  qid: string;
  topic: TopicId;
  band: 'A' | 'B' | 'C';
  correct: boolean;
  ms: number;
  date: ISODate;
  mode: 'practice' | 'twister' | 'mock' | 'review' | 'warmup';
  hint?: boolean;
}

export interface ErrorEntry {
  qid: string;
  topic: TopicId;
  added: ISODate;
  /** 0 = waiting for the 1-day re-test, 1 = 3-day, 2 = 7-day, 3 = mastered */
  stage: 0 | 1 | 2 | 3;
  due: ISODate;
  history: { date: ISODate; correct: boolean }[];
}

export interface CardState { box: number; due: ISODate; seen: number }

export interface MockResult {
  id: string;
  kind: 'mini' | 'full' | 'paper';
  date: ISODate;
  score: number;
  max: number;
  questions: { qid: string; band: 'A' | 'B' | 'C'; topic: TopicId; answer: string | null; correct: string; ms: number }[];
  paperYear?: number;
  label?: string;
  /** Time used, in milliseconds. */
  usedMs?: number;
  minutes?: number;
}

/** One question inside a practice, twister or review session. */
export interface SessionItem {
  qid: string;
  tries: number;
  hint: boolean;
  /** right = first try, retry = right on the second try, wrong = missed or shown. */
  result: 'right' | 'retry' | 'wrong' | null;
  ms: number;
}

export interface Session {
  kind: 'practice' | 'twister' | 'review' | 'free';
  key: string;
  title: string;
  items: SessionItem[];
  idx: number;
  started: ISODate;
  xp: number;
  stars: number;
}

/** A mock in progress: saved after every answer so a reload never loses it. */
export interface ActiveMock {
  id: string;
  kind: 'mini' | 'full';
  label: string;
  qids: string[];
  answers: (string | null)[];
  flags: boolean[];
  ms: number[];
  /** Wall-clock start (ms since 1970); the timer keeps running like the real contest. */
  startedAt: number;
  minutes: number;
  current: number;
}

export interface PaperEntry { answers: string; keyOverride?: string; scoredOn?: ISODate }

export interface FactStat { n: number; wrong: number; totalMs: number }

/** How Ayyanesh has used one lab. */
export interface LabStat {
  visits: number;
  /** Challenge rounds finished. */
  rounds: number;
  /** Best challenge score (puzzles right first time, out of 5). */
  best: number;
  lastOn?: ISODate;
}

export interface DayActivity { xp: number; minutes: number; steps: number; restDay?: boolean }

export interface AppState {
  v: number;
  createdOn: ISODate;
  settings: Settings;
  xp: number;
  stars: number;
  activity: Record<ISODate, DayActivity>;
  lessons: Record<string, LessonProgress>;
  attempts: Attempt[];
  errorLog: Record<string, ErrorEntry>;
  cards: Record<string, CardState>;
  mocks: MockResult[];
  papers: Record<string, PaperEntry>;
  facts: Record<string, FactStat>;
  sprint: { level: number; best: number; runs: number };
  badges: string[];
  /** Practice sessions in progress, by session key. */
  sessions: Record<string, Session>;
  activeMock: ActiveMock | null;
  /** Days that already got the all-rounds-done bonus. */
  dayBonus: ISODate[];
  labs: Record<string, LabStat>;
}

export function defaultSettings(): Settings {
  return {
    studentName: 'Ayyanesh',
    startDate: '2026-12-07',
    contestDate: '2027-03-18',
    muted: false,
    motion: 'auto',
    warmupMinutes: 6,
    spatialSnackFridays: true,
    pastPaperMocks: true,
    lightDays: ['2026-12-24', '2026-12-25', '2027-01-01'],
    pretendToday: '',
  };
}

export function freshState(): AppState {
  return {
    v: SCHEMA_VERSION,
    createdOn: toISO(new Date()),
    settings: defaultSettings(),
    xp: 0,
    stars: 0,
    activity: {},
    lessons: {},
    attempts: [],
    errorLog: {},
    cards: {},
    mocks: [],
    papers: {},
    facts: {},
    sprint: { level: 1, best: 0, runs: 0 },
    badges: [],
    sessions: {},
    activeMock: null,
    dayBonus: [],
    labs: {},
  };
}

/** Fill in anything missing (older saves, hand-edited files) without losing what is there. */
export function normalise(raw: unknown): AppState {
  const base = freshState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppState>;
  const s = { ...base.settings, ...(r.settings ?? {}) } as Settings;
  if (!isValidISO(s.startDate)) s.startDate = base.settings.startDate;
  if (!isValidISO(s.contestDate)) s.contestDate = base.settings.contestDate;
  if (s.pretendToday && !isValidISO(s.pretendToday)) s.pretendToday = '';
  if (!Array.isArray(s.lightDays)) s.lightDays = base.settings.lightDays;
  s.lightDays = s.lightDays.filter(isValidISO);
  s.warmupMinutes = clampNum(s.warmupMinutes, 3, 10, 6);
  return {
    ...base,
    ...r,
    v: SCHEMA_VERSION,
    settings: s,
    xp: clampNum(r.xp, 0, 1e9, 0),
    stars: clampNum(r.stars, 0, 1e9, 0),
    activity: obj(r.activity),
    lessons: obj(r.lessons),
    attempts: Array.isArray(r.attempts) ? r.attempts : [],
    errorLog: obj(r.errorLog),
    cards: obj(r.cards),
    mocks: Array.isArray(r.mocks) ? r.mocks : [],
    papers: obj(r.papers),
    facts: obj(r.facts),
    sprint: { ...base.sprint, ...(r.sprint ?? {}) },
    badges: Array.isArray(r.badges) ? r.badges : [],
    sessions: obj(r.sessions),
    activeMock: r.activeMock && typeof r.activeMock === 'object' && Array.isArray(r.activeMock.qids) ? r.activeMock : null,
    dayBonus: Array.isArray(r.dayBonus) ? r.dayBonus : [],
    labs: obj(r.labs),
  };
}

function obj<T>(x: T | undefined): T {
  return (x && typeof x === 'object' && !Array.isArray(x) ? x : {}) as T;
}
function clampNum(x: unknown, lo: number, hi: number, dflt: number): number {
  return typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : dflt;
}

// ---------- the live store ----------

type Listener = (s: AppState) => void;
let state: AppState = freshState();
const listeners = new Set<Listener>();
let storageOk = true;

export function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state = raw ? normalise(JSON.parse(raw)) : freshState();
  } catch {
    storageOk = false;
    state = freshState();
  }
  return state;
}

export function get(): AppState { return state; }
export function storageWorks(): boolean { return storageOk; }

export function save(): void {
  // Keep the attempt history bounded so the save never outgrows localStorage.
  if (state.attempts.length > 6000) state.attempts = state.attempts.slice(-6000);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageOk = true;
  } catch {
    storageOk = false;
  }
}

/** Change the state, save it, and tell every screen that cares. */
export function update(fn: (s: AppState) => void): void {
  fn(state);
  save();
  listeners.forEach((l) => l(state));
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function replace(next: AppState): void {
  state = normalise(next);
  save();
  listeners.forEach((l) => l(state));
}

export function resetAll(): void {
  replace(freshState());
}

/** Today's date, unless Settings > For testing pretends otherwise. */
export function today(): ISODate {
  const p = state.settings.pretendToday;
  return p && isValidISO(p) ? p : toISO(new Date());
}

// ---------- backup ----------

export function exportJSON(): string {
  return JSON.stringify({ app: 'kangaroo-coach', exportedAt: new Date().toISOString(), state }, null, 1);
}

export interface ImportResult { ok: boolean; message: string; state?: AppState }

export function parseBackup(text: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: 'That file is not a Kangaroo Coach backup (it is not valid JSON).' };
  }
  const d = data as { app?: string; state?: unknown };
  if (!d || d.app !== 'kangaroo-coach' || !d.state || typeof d.state !== 'object') {
    return { ok: false, message: 'That file is not a Kangaroo Coach backup.' };
  }
  const st = normalise(d.state);
  return { ok: true, message: `Backup found: ${st.xp} XP, ${Object.keys(st.lessons).length} lessons started.`, state: st };
}
