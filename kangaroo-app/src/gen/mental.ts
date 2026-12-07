// Endless mental-maths questions for the warm-up sprint, in 12 levels.
// Every question comes with a tip that says *how* to think it, not just the answer.

export interface MentalQ {
  text: string;
  answer: number;
  tip: string;
  level: number;
  /** For times-table facts: "7x8" (smaller first), used by the Tables heatmap. */
  fact?: string;
}

export type Rng = () => number;

export const LEVEL_NAMES = [
  '',
  'Add to 20',
  'Take away to 20',
  'Tables: 2, 5, 10',
  'Tables: 3, 4, 9',
  'Tables: 6, 7, 8, 11, 12',
  'Bridge through ten',
  'Two-digit add and take away',
  'Division facts',
  'Double, halve, ×10, ×100',
  'Fractions of numbers',
  'Squares, ×11 and ×25',
  'Missing numbers',
];
export const MAX_LEVEL = LEVEL_NAMES.length - 1;

const ri = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];

function timesTip(a: number, b: number): string {
  const [x, y] = a <= b ? [a, b] : [b, a];
  if (x === 9 || y === 9) { const o = x === 9 ? y : x; return `×9 is ×10 take away one lot: ${o} × 10 = ${o * 10}, minus ${o} = ${o * 9}.`; }
  if (x === 5 || y === 5) { const o = x === 5 ? y : x; return `×5 is half of ×10: ${o} × 10 = ${o * 10}, half is ${o * 5}.`; }
  if (x === 11 && y <= 9) return `11 × ${y}: the digit twice, ${y}${y}.`;
  if (y === 11 || x === 11) { const o = x === 11 ? y : x; return `11 × ${o} = 10 × ${o} + ${o} = ${o * 10} + ${o} = ${o * 11}.`; }
  if (x === 4 || y === 4) { const o = x === 4 ? y : x; return `×4 is double, then double again: ${o} → ${o * 2} → ${o * 4}.`; }
  if (x === y) return `${x} × ${x} is a square number: ${x * x}. Squares are worth learning by heart.`;
  if (y === 12 || x === 12) { const o = x === 12 ? y : x; return `12 × ${o} = 10 × ${o} + 2 × ${o} = ${o * 10} + ${o * 2} = ${o * 12}.`; }
  return `Use a fact you know: ${x} × ${y - 1} = ${x * (y - 1)}, then add one more ${x}: ${x * y}.`;
}

export function mentalQuestion(level: number, rng: Rng = Math.random): MentalQ {
  const L = Math.max(1, Math.min(MAX_LEVEL, Math.round(level)));
  switch (L) {
    case 1: {
      const a = ri(rng, 2, 10), b = ri(rng, 2, 10);
      const big = Math.max(a, b), small = Math.min(a, b);
      const tip = big === 10 ? `10 + ${small}: the ten stays and the ${small} goes in the ones place.`
        : a + b > 10 ? `Make ten: ${big} + ${10 - big} = 10, then add the other ${small - (10 - big)}.` : `Count on from the bigger number, ${big}.`;
      return { text: `${a} + ${b}`, answer: a + b, tip, level: L };
    }
    case 2: {
      const a = ri(rng, 11, 20), b = ri(rng, 3, 10);
      return { text: `${a} − ${b}`, answer: a - b, tip: `Count up from ${b} to ${a}: that gap is the answer.`, level: L };
    }
    case 3: case 4: case 5: {
      const set = L === 3 ? [2, 5, 10] : L === 4 ? [3, 4, 9] : [6, 7, 8, 11, 12];
      const a = pick(rng, set), b = ri(rng, 2, 12);
      const [x, y] = rng() < 0.5 ? [a, b] : [b, a];
      return { text: `${x} × ${y}`, answer: x * y, tip: timesTip(x, y), level: L, fact: factKey(x, y) };
    }
    case 6: {
      if (rng() < 0.5) {
        const a = ri(rng, 21, 89), b = ri(rng, 3, 9);
        const toTen = 10 - (a % 10);
        return { text: `${a} + ${b}`, answer: a + b, tip: b > toTen ? `Jump to the next ten: ${a} + ${toTen} = ${a + toTen}, then ${b - toTen} more.` : `Add the ones: ${a % 10} + ${b}.`, level: L };
      }
      const a = ri(rng, 23, 91), b = ri(rng, 3, 9);
      const down = a % 10;
      return { text: `${a} − ${b}`, answer: a - b, tip: b > down && down > 0 ? `Jump back to the ten: ${a} − ${down} = ${a - down}, then ${b - down} more.` : `Take away the ones.`, level: L };
    }
    case 7: {
      if (rng() < 0.5) {
        const a = ri(rng, 15, 69), b = ri(rng, 12, 39);
        return { text: `${a} + ${b}`, answer: a + b, tip: `Tens first: ${a} + ${b - (b % 10)} = ${a + b - (b % 10)}, then add ${b % 10}.`, level: L };
      }
      const a = ri(rng, 50, 99), b = ri(rng, 12, 45);
      const roundB = Math.ceil(b / 10) * 10;
      const tip = b % 10 === 0 ? `Take away ${b / 10} tens.` : `Take away ${roundB} (= ${a - roundB}), then give back ${roundB - b}.`;
      return { text: `${a} − ${b}`, answer: a - b, tip, level: L };
    }
    case 8: {
      const b = ri(rng, 2, 12), q = ri(rng, 2, 12);
      return { text: `${b * q} ÷ ${b}`, answer: q, tip: `Think backwards: what times ${b} makes ${b * q}? ${q} × ${b} = ${b * q}.`, level: L, fact: factKey(b, q) };
    }
    case 9: {
      const k = ri(rng, 0, 3);
      if (k === 0) { const a = ri(rng, 13, 49); return { text: `Double ${a}`, answer: 2 * a, tip: `Split it: double ${a - (a % 10)} = ${2 * (a - (a % 10))}, double ${a % 10} = ${2 * (a % 10)}.`, level: L }; }
      if (k === 1) { const a = 2 * ri(rng, 11, 49); return { text: `Half of ${a}`, answer: a / 2, tip: `Split it: half of ${a - (a % 20)} is ${(a - (a % 20)) / 2}, half of ${a % 20} is ${(a % 20) / 2}.`, level: L }; }
      if (k === 2) { const a = ri(rng, 3, 99); return { text: `${a} × 10`, answer: a * 10, tip: `×10 moves every digit one place left: ${a} becomes ${a * 10}.`, level: L }; }
      const a = ri(rng, 2, 45); return { text: `${a} × 100`, answer: a * 100, tip: `×100 moves every digit two places left.`, level: L };
    }
    case 10: {
      const fr = pick(rng, [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [1, 10], [3, 10], [1, 3], [2, 3], [1, 8]] as const);
      const unit = ri(rng, 2, 12);
      const n = unit * fr[1];
      const ans = unit * fr[0];
      const name = `${fr[0]}/${fr[1]}`;
      return { text: `${name} of ${n}`, answer: ans, tip: fr[0] === 1 ? `Divide ${n} into ${fr[1]} equal parts: each is ${unit}.` : `Find 1/${fr[1]} first: ${n} ÷ ${fr[1]} = ${unit}. Then ${fr[0]} of those: ${ans}.`, level: L };
    }
    case 11: {
      const k = ri(rng, 0, 2);
      if (k === 0) { const a = ri(rng, 11, 20); return { text: `${a} × ${a}`, answer: a * a, tip: `${a} × ${a} = ${a} × 10 + ${a} × ${a - 10} = ${a * 10} + ${a * (a - 10)}.`, level: L }; }
      if (k === 1) {
        const a = ri(rng, 12, 81);
        const t = Math.floor(a / 10), o = a % 10;
        return { text: `${a} × 11`, answer: a * 11, tip: t + o < 10 ? `Split the digits and put their sum in the middle: ${t} (${t + o}) ${o} → ${a * 11}.` : `${a} × 10 + ${a} = ${a * 10} + ${a} = ${a * 11}.`, level: L };
      }
      const a = 4 * ri(rng, 1, 12);
      return { text: `${a} × 25`, answer: a * 25, tip: `×25 is ×100 then ÷4: ${a} × 100 = ${a * 100}, ÷ 4 = ${a * 25}.`, level: L };
    }
    default: {
      const k = ri(rng, 0, 2);
      if (k === 0) { const b = ri(rng, 3, 12), q = ri(rng, 3, 12); return { text: `? × ${b} = ${b * q}`, answer: q, tip: `Undo the ×: ${b * q} ÷ ${b} = ${q}.`, level: L, fact: factKey(b, q) }; }
      if (k === 1) { const a = ri(rng, 15, 80), r = ri(rng, 12, 60); return { text: `${a} + ? = ${a + r}`, answer: r, tip: `Count up from ${a} to ${a + r}.`, level: L }; }
      const a = ri(rng, 2, 9), b = ri(rng, 2, 9), c = ri(rng, 2, 20);
      return { text: `${a} × ${b} + ${c}`, answer: a * b + c, tip: `Multiply first (${a} × ${b} = ${a * b}), then add ${c}.`, level: L };
    }
  }
}

export function factKey(a: number, b: number): string {
  return a <= b ? `${a}x${b}` : `${b}x${a}`;
}

/** Target seconds for an answer to count as "fast" at a level. */
export function fastSeconds(level: number): number {
  return level <= 5 ? 5 : level <= 8 ? 8 : 11;
}

/**
 * The adaptive rule: three fast right answers in a row move up a level;
 * two misses among the last four at this level move down one.
 */
export class Adaptive {
  level: number;
  private fastRun = 0;
  private recent: boolean[] = [];
  peak: number;
  constructor(start: number) { this.level = Math.max(1, Math.min(MAX_LEVEL, start)); this.peak = this.level; }
  record(correct: boolean, seconds: number): 'up' | 'down' | null {
    this.recent.push(correct);
    if (this.recent.length > 4) this.recent.shift();
    if (correct && seconds <= fastSeconds(this.level)) this.fastRun++;
    else if (!correct) this.fastRun = 0;
    if (this.fastRun >= 3 && this.level < MAX_LEVEL) {
      this.level++; this.fastRun = 0; this.recent = [];
      this.peak = Math.max(this.peak, this.level);
      return 'up';
    }
    if (this.recent.filter((x) => !x).length >= 2 && this.level > 1) {
      this.level--; this.fastRun = 0; this.recent = [];
      return 'down';
    }
    return null;
  }
}
