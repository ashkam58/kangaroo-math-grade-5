// Choosing questions: practice sets for a lesson, the brain twister, free
// practice, and mock tests weighted like the real paper.
// Unseen questions come first; then ones he got wrong; then the rest.

import { BANK } from '.';
import type { Question } from './types';
import type { AppState } from '../core/store';
import type { Band } from '../core/scoring';
import { TOPIC, TOPICS, type TopicId } from '../core/topics';
import { generate, generatorsFor, mulberry32 } from '../gen/questions';
import { lessonQueue, type LessonDef } from '../plan/lessons';

/** How often each topic shows up in a real Grade 5-6 paper (percent, roughly). */
export const MOCK_WEIGHT: Record<TopicId, number> = {
  nets: 6, views: 7, folding: 5, mirrors: 7, gears: 2,
  logic: 10, puzzles: 8, words: 8, digits: 9, area: 8, patterns: 6,
  counting: 4, fractions: 4, time: 4, divis: 4, graphs: 4, games: 3,
  speed: 2, probability: 1, strategy: 0,
};

export const PRACTICE_BANDS: Band[] = ['A', 'A', 'B', 'B', 'B', 'C', 'C'];

export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

interface Seen { n: number; lastRight: boolean }

export function seenMap(s: AppState): Map<string, Seen> {
  const m = new Map<string, Seen>();
  for (const a of s.attempts) {
    const e = m.get(a.qid) ?? { n: 0, lastRight: true };
    e.n++; e.lastRight = a.correct;
    m.set(a.qid, e);
  }
  for (const r of s.mocks) for (const q of r.questions) {
    const e = m.get(q.qid) ?? { n: 0, lastRight: true };
    e.n++; e.lastRight = q.answer === q.correct;
    m.set(q.qid, e);
  }
  return m;
}

/** Accuracy per topic from first tries (needs 3+ attempts to count). */
export function topicAccuracy(s: AppState): Record<string, { right: number; total: number }> {
  const out: Record<string, { right: number; total: number }> = {};
  for (const a of s.attempts) {
    if (a.mode === 'warmup') continue;
    const t = (out[a.topic] ??= { right: 0, total: 0 });
    t.total++; if (a.correct) t.right++;
  }
  return out;
}

/** The weakest topics: lowest accuracy first; untried "must" topics fill the gaps. */
export function weakestTopics(s: AppState, n = 3): TopicId[] {
  const acc = topicAccuracy(s);
  const tried = TOPICS.filter((t) => t.id !== 'strategy' && (acc[t.id]?.total ?? 0) >= 3)
    .sort((a, b) => acc[a.id].right / acc[a.id].total - acc[b.id].right / acc[b.id].total);
  const out = tried.slice(0, n).map((t) => t.id);
  const rest = TOPICS.filter((t) => t.id !== 'strategy' && !out.includes(t.id))
    .sort((a, b) => MOCK_WEIGHT[b.id] - MOCK_WEIGHT[a.id]);
  for (const t of rest) { if (out.length >= n) break; if (!(acc[t.id]?.total)) out.push(t.id); }
  return out;
}

/** Which topics a lesson practises. */
export function lessonTopics(s: AppState, l: LessonDef): TopicId[] {
  if (l.kind === 'topic') return [l.topic];
  if (l.kind === 'mixed') {
    const ts = new Set<TopicId>();
    lessonQueue(s.settings.pastPaperMocks).forEach((x) => { if (x.kind === 'topic' && x.phase <= l.phase) ts.add(x.topic); });
    return [...ts];
  }
  if (l.kind === 'strategy') return TOPICS.filter((t) => t.priority === 'must' && t.id !== 'strategy').map((t) => t.id);
  return weakestTopics(s, 3);
}

function lessonNumber(l: LessonDef): number | undefined {
  const m = /-(\d+)$/.exec(l.id);
  return l.kind === 'topic' && m ? Number(m[1]) : undefined;
}

interface PickOpts { lessonNo?: number; exclude?: Set<string>; rng: () => number }

/** Pick one question of `topic` in `band`, best first. */
function pickOne(s: AppState, seen: Map<string, Seen>, topic: TopicId, band: Band, chosen: Set<string>, o: PickOpts): string | undefined {
  const score = (q: Question) => {
    const sn = seen.get(q.id);
    let v = o.rng() * 0.8;
    if (!sn) v += 5; else if (!sn.lastRight) v += 2.5; else v -= sn.n;
    if (o.lessonNo && q.lesson === o.lessonNo) v += 3;
    else if (o.lessonNo && q.lesson == null) v += 1;
    return v;
  };
  const free = (q: Question) => !chosen.has(q.id) && !o.exclude?.has(q.id);
  const hand = BANK.filter((q) => q.topic === topic && q.band === band && free(q));
  // A generated question beats a hand-written one he has already seen twice.
  const best = hand.sort((a, b) => score(b) - score(a))[0];
  const bestSeen = best ? seen.get(best.id)?.n ?? 0 : Infinity;
  if (best && bestSeen < 2) return best.id;
  for (const kind of generatorsFor(topic)) {
    for (let tries = 0; tries < 40; tries++) {
      const g = generate(kind, Math.floor(o.rng() * 1e9));
      if (g.band === band && free(g) && !seen.has(g.id)) return g.id;
    }
  }
  return best?.id;
}

/** Questions for a list of band slots, rotating through the topics. */
/**
 * strictBand: never swap in another band (mocks must keep 3/4/5-pointers exact);
 * otherwise a topic with no question left in that band lends one from another band.
 */
export function pickSet(s: AppState, topics: TopicId[], bands: Band[], seedKey: string, opts: { lessonNo?: number; exclude?: Set<string>; strictBand?: boolean } = {}): string[] {
  const rng = mulberry32(hashSeed(seedKey));
  const seen = seenMap(s);
  const chosen = new Set<string>();
  const out: string[] = [];
  bands.forEach((band, i) => {
    const topic = topics[i % topics.length];
    const o = { ...opts, rng };
    let id = pickOne(s, seen, topic, band, chosen, o);
    // Fallbacks: other bands of the topic, then the same family, then anything.
    if (!id && !opts.strictBand) for (const b of (['A', 'B', 'C'] as Band[]).filter((x) => x !== band)) { id = pickOne(s, seen, topic, b, chosen, o); if (id) break; }
    if (!id) {
      const fam = TOPICS.filter((t) => t.family === TOPIC[topic].family && t.id !== topic && t.id !== 'strategy');
      for (const t of fam) { id = pickOne(s, seen, t.id, band, chosen, o); if (id) break; }
    }
    if (!id) id = BANK.find((q) => q.band === band && !chosen.has(q.id) && !opts.exclude?.has(q.id))?.id;
    if (id) { chosen.add(id); out.push(id); }
  });
  return out;
}

export function practiceFor(s: AppState, l: LessonDef, seedKey: string): string[] {
  const topics = lessonTopics(s, l);
  const n = lessonNumber(l);
  // Early lessons of a topic lean easier.
  const bands: Band[] = n === 1 ? ['A', 'A', 'A', 'B', 'B', 'B', 'C'] : PRACTICE_BANDS;
  return pickSet(s, topics, bands, seedKey, { lessonNo: n });
}

export function twisterFor(s: AppState, l: LessonDef, seedKey: string, exclude: string[] = []): string {
  const topics = lessonTopics(s, l);
  return pickSet(s, [topics[0]], ['C'], `${seedKey}/twister`, { lessonNo: lessonNumber(l), exclude: new Set(exclude) })[0];
}

export function freePractice(s: AppState, topic: TopicId | 'mixed', band: Band | 'mixed', seedKey: string): string[] {
  const topics = topic === 'mixed' ? weightedTopics(mulberry32(hashSeed(seedKey)), 7) : [topic];
  const bands = band === 'mixed' ? PRACTICE_BANDS : Array(7).fill(band) as Band[];
  return pickSet(s, topics, bands, seedKey);
}

function weightedTopics(rng: () => number, n: number): TopicId[] {
  const pool = (Object.keys(MOCK_WEIGHT) as TopicId[]).filter((t) => MOCK_WEIGHT[t] > 0);
  const out: TopicId[] = [];
  const count: Record<string, number> = {};
  while (out.length < n) {
    const total = pool.reduce((a, t) => a + ((count[t] ?? 0) >= 2 ? 0 : MOCK_WEIGHT[t]), 0);
    let x = rng() * total;
    for (const t of pool) {
      const w = (count[t] ?? 0) >= 2 ? 0 : MOCK_WEIGHT[t];
      if ((x -= w) <= 0 && w > 0) { out.push(t); count[t] = (count[t] ?? 0) + 1; break; }
    }
  }
  return out;
}

/** A mock: questions/3 per band, topics drawn by how often they appear in real papers. */
export function mockFor(s: AppState, questions: 15 | 30, seedKey: string): string[] {
  const per = questions / 3;
  const rng = mulberry32(hashSeed(seedKey));
  const out: string[] = [];
  for (const band of ['A', 'B', 'C'] as Band[]) {
    const topics = weightedTopics(rng, per);
    const ids = pickSet(s, topics, Array(per).fill(band), `${seedKey}/${band}`, { exclude: new Set(out), strictBand: true });
    out.push(...ids);
  }
  return out;
}
