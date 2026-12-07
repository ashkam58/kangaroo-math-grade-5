// Random helpers and option builders shared by the lab puzzle generators.
// Pure functions only: the unit tests import these in Node.

import { mulberry32 } from '../gen/questions';

export { mulberry32 };
export type Rng = () => number;

export const ri = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

export function shuffle<T>(r: Rng, xs: readonly T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Numbers as options: the answer plus distinct positive distractors, in order (Kangaroo style). */
export function numOptions(r: Rng, answer: number, candidates: number[], fmt: (n: number) => string = String, allowZero = false): { opts: string[]; ans: number; optData: number[] } {
  const ok = (c: number) => Number.isInteger(c) && (allowZero ? c >= 0 : c > 0);
  const set: number[] = [answer];
  for (const c of candidates) if (ok(c) && !set.includes(c) && set.length < 5) set.push(c);
  let k = 1;
  while (set.length < 5) {
    for (const c of [answer + k, answer - k]) if (ok(c) && !set.includes(c) && set.length < 5) set.push(c);
    k++;
  }
  const order = set.slice().sort((a, b) => a - b);
  void r;
  return { opts: order.map(fmt), ans: order.indexOf(answer), optData: order };
}

/**
 * Any kind of option (pictures, words): the answer plus the first distinct
 * distractors, shuffled. key() decides when two options are "the same".
 */
export function anyOptions<T>(r: Rng, answer: T, distractors: T[], key: (t: T) => string, render: (t: T) => string, keepOrder = false): { opts: string[]; ans: number; optData: T[] } {
  const chosen: T[] = [answer];
  const keys = new Set([key(answer)]);
  for (const d of distractors) {
    if (chosen.length >= 5) break;
    const k = key(d);
    if (!keys.has(k)) { keys.add(k); chosen.push(d); }
  }
  if (chosen.length < 5) throw new Error(`not enough distinct options (${chosen.length})`);
  const order = keepOrder ? chosen : shuffle(r, chosen);
  return { opts: order.map(render), ans: order.indexOf(answer), optData: order };
}

/** A stable seed from text. */
export function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const NAMES = ['Ana', 'Ben', 'Cara', 'Dev', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'Jia'];

export const last = <T>(xs: readonly T[]): T => xs[xs.length - 1];
