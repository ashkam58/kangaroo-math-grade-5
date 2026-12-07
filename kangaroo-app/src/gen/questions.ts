// Question generators: endless fresh questions for fractions, ratio, ages,
// digits, the calendar and quick maths. Each question's id holds its seed
// ("g:frac:1234"), so the same question can be rebuilt later for the Error Log.
// Every generator is checked by an independent brute-force solver in the tests.

import type { Question } from '../bank/types';
import type { Band } from '../core/scoring';
import type { TopicId } from '../core/topics';
import { mentalQuestion } from './mental';

export type GenKind = 'frac' | 'ratio' | 'ages' | 'digits' | 'cal' | 'mental';

export interface GenQuestion extends Question {
  gen: GenKind;
  /** The numbers the question was built from (used by the verifier). */
  meta: Record<string, number | string>;
}

export const GEN_TOPIC: Record<GenKind, TopicId> = {
  frac: 'fractions', ratio: 'fractions', ages: 'words', digits: 'digits', cal: 'time', mental: 'speed',
};

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;
const ri = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Put the answer among distractors, all different, in a shuffled order. */
function options(r: Rng, answer: number, candidates: number[], fmt: (n: number) => string = String): { opts: string[]; ans: number } {
  const set: number[] = [answer];
  for (const c of candidates) if (c > 0 && Number.isInteger(c) && !set.includes(c) && set.length < 5) set.push(c);
  let k = 1;
  while (set.length < 5) {
    for (const c of [answer + k, answer - k]) if (c > 0 && !set.includes(c) && set.length < 5) set.push(c);
    k++;
  }
  const order = set.slice().sort((a, b) => a - b);
  // Keep numbers in order (Kangaroo style) most of the time.
  const opts = r() < 0.85 ? order : shuffle(r, order);
  return { opts: opts.map(fmt), ans: opts.indexOf(answer) };
}

function shuffle<T>(r: Rng, xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ---------- the generators ----------

function genFrac(r: Rng, seed: number): GenQuestion {
  const d = pick(r, [2, 3, 4, 5, 6, 8, 10]);
  let n = ri(r, 1, d - 1);
  while (gcd(n, d) !== 1) n = ri(r, 1, d - 1);
  const k = ri(r, 2, 12);
  const whole = d * k;
  const reverse = d >= 3 && r() < 0.4;
  const band: Band = reverse ? 'B' : d <= 5 ? 'A' : 'B';
  if (!reverse) {
    const answer = n * k;
    const o = options(r, answer, [k, whole - answer, answer + k, whole, n + k]);
    return {
      id: `g:frac:${seed}`, gen: 'frac', topic: 'fractions', band, meta: { kind: 'of', n, d, whole },
      text: `What is {${n}/${d}} of ${whole}?`, ...o,
      hint: `First find {1/${d}} of ${whole}: share ${whole} into ${d} equal parts.`,
      steps: [`{1/${d}} of ${whole} is ${whole} ÷ ${d} = ${k}.`, n === 1 ? `So the answer is **${answer}**.` : `{${n}/${d}} is ${n} of those parts: ${n} × ${k} = **${answer}**.`],
      trick: 'Find one part first',
    };
  }
  const part = n * k;
  const o = options(r, whole, [part, k, part * d, whole + k, part + k]);
  return {
    id: `g:frac:${seed}`, gen: 'frac', topic: 'fractions', band, meta: { kind: 'whole', n, d, part },
    text: `{${n}/${d}} of a number is ${part}. What is the number?`, ...o,
    hint: n === 1 ? `One part out of ${d} is ${part}. How much are all ${d} parts?` : `If ${n} parts are ${part}, how much is one part?`,
    steps: [n === 1 ? `One part is ${part}.` : `${n} parts are ${part}, so one part is ${part} ÷ ${n} = ${k}.`, `The whole is ${d} parts: ${d} × ${k} = **${whole}**.`],
    trick: 'Find one part first',
  };
}

const MIXES = [
  { a: 'red paint', b: 'white paint', unit: ' litres', whole: 'pink paint', count: false },
  { a: 'orange juice', b: 'water', unit: ' cups', whole: 'drink', count: false },
  { a: 'flour', b: 'sugar', unit: ' cups', whole: 'cake mix', count: false },
  { a: 'boys', b: 'girls', unit: '', whole: 'children', count: true },
] as const;

function genRatio(r: Rng, seed: number): GenQuestion {
  let a = ri(r, 1, 5), b = ri(r, 2, 7);
  while (a === b || gcd(a, b) !== 1) { a = ri(r, 1, 5); b = ri(r, 2, 7); }
  const mx = pick(r, MIXES);
  const m = ri(r, 2, 9);
  const how = mx.count ? 'How many' : 'How much';
  if (b > a && r() < 0.35) {
    // "There are D more of B than of A. How many altogether?"
    const diff = (b - a) * m;
    const total = (a + b) * m;
    const o = options(r, total, [diff * 2, a * m, b * m, total + m, (a + b) * diff], (n) => `${n}${mx.unit}`);
    const text = mx.count
      ? `In a club, boys and girls are in the ratio ${a} : ${b}. There are ${diff} more girls than boys. How many children are in the club?`
      : `A batch of ${mx.whole} is made from ${mx.a} and ${mx.b} in the ratio ${a} : ${b}. It has ${diff}${mx.unit} more ${mx.b} than ${mx.a}. How much ${mx.whole} is there altogether?`;
    return {
      id: `g:ratio:${seed}`, gen: 'ratio', topic: 'fractions', band: 'C', meta: { kind: 'diff', a, b, diff },
      text, ...o,
      hint: `The difference is ${b} − ${a} = ${b - a} part${b - a > 1 ? 's' : ''}. How big is one part?`,
      steps: [`There ${b - a > 1 ? 'are' : 'is'} ${b - a} more part${b - a > 1 ? 's' : ''} of ${mx.b}, and that is ${diff}${mx.unit}, so one part is ${diff} ÷ ${b - a} = ${m}${mx.unit}.`, `Altogether there are ${a} + ${b} = ${a + b} parts: ${a + b} × ${m} = **${total}**${mx.unit}.`],
      trick: 'Add the ratio parts',
    };
  }
  const total = (a + b) * m;
  const answer = a * m;
  const o = options(r, answer, [b * m, m, total - m, answer + m, total / 2], (n) => `${n}${mx.unit}`);
  const text = mx.count
    ? `A club has ${total} children. Boys and girls are in the ratio ${a} : ${b}. How many boys are there?`
    : `To make ${total}${mx.unit} of ${mx.whole}, ${mx.a} and ${mx.b} are mixed in the ratio ${a} : ${b}. ${how} ${mx.a} is used?`;
  return {
    id: `g:ratio:${seed}`, gen: 'ratio', topic: 'fractions', band: 'B', meta: { kind: 'part', a, b, total },
    text, ...o,
    hint: `${a} part${a > 1 ? 's' : ''} and ${b} parts make ${a + b} parts in total.`,
    steps: [`There are ${a} + ${b} = ${a + b} equal parts.`, `One part is ${total} ÷ ${a + b} = ${m}.`, `The ${mx.a} ${a > 1 ? 'are' : 'is'} ${a} part${a > 1 ? 's' : ''}: ${a} × ${m} = **${answer}**${mx.unit}.`],
    trick: 'Add the ratio parts',
  };
}

const NAMES = ['Ana', 'Ben', 'Cleo', 'Dev', 'Ella', 'Finn', 'Gia', 'Hugo', 'Isla', 'Jai', 'Kim', 'Leo', 'Mia', 'Nia', 'Omar', 'Pia'];

function genAges(r: Rng, seed: number): GenQuestion {
  const k = pick(r, [2, 2, 3, 3, 4]);
  // In n years the parent is k times the child's age c.
  let c = 0, n = 0, child = 0, parent = 0;
  for (let tries = 0; tries < 200; tries++) {
    c = ri(r, 8, 20); n = ri(r, 1, 12);
    child = c - n; parent = k * c - n;
    if (child >= 2 && parent - child >= 20 && parent - child <= 40) break;
  }
  const name = pick(r, NAMES);
  const who = pick(r, ['mum', 'dad', 'aunt', 'uncle']);
  const answer = n;
  const o = options(r, answer, [n + 1, n - 1, c, n + 2, parent - child]);
  const gap = parent - child;
  return {
    id: `g:ages:${seed}`, gen: 'ages', topic: 'words', band: k === 2 ? 'B' : 'C', meta: { child, parent, k },
    text: `${name} is ${child} years old and ${name}'s ${who} is ${parent}. In how many years will the ${who} be exactly ${k === 2 ? 'twice' : `${k} times`} as old as ${name}?`, ...o,
    hint: `The age gap never changes: it is always ${gap} years.`,
    steps: [
      `The gap is ${parent} − ${child} = ${gap} years, and it stays the same forever.`,
      `When the ${who} is ${k} times as old, the ${who} is ${k} boxes and ${name} is 1 box, so the gap is ${k - 1} box${k - 1 > 1 ? 'es' : ''}: 1 box = ${gap} ÷ ${k - 1} = ${c}.`,
      `${name} will be ${c}, which is ${c} − ${child} = **${n}** years from now. (Check: ${c} × ${k} = ${k * c} = ${parent} + ${n}.)`,
    ],
    trick: 'The age gap stays the same',
  };
}

function genDigits(r: Rng, seed: number): GenQuestion {
  const kind = pick(r, ['sum2', 'sum2', 'sum3', 'cards']);
  if (kind === 'sum2' || kind === 'sum3') {
    const three = kind === 'sum3';
    const s = three ? ri(r, 2, 7) : ri(r, 3, 15);
    let count = 0;
    for (let x = three ? 100 : 10; x <= (three ? 999 : 99); x++) if (String(x).split('').reduce((t, d) => t + Number(d), 0) === s) count++;
    const o = options(r, count, [count + 1, count - 1, s, s + 1, count + 2]);
    return {
      id: `g:digits:${seed}`, gen: 'digits', topic: 'digits', band: three ? 'C' : s <= 9 ? 'A' : 'B', meta: { kind, s },
      text: `How many ${three ? '3' : '2'}-digit numbers have digits that add up to ${s}?`, ...o,
      hint: three ? 'Sort them by the first digit, and count each group with an organised list.' : 'Make an organised list, going through the tens digit 1, 2, 3, …',
      steps: three
        ? [`Go through the first digit: 1, 2, …, ${Math.min(9, s)}. For each, the other two digits must add up to what is left.`, `If two digits must add up to t (t up to 9), there are t + 1 ways (0 + t, 1 + t − 1, …).`, `Adding up the groups gives **${count}**.`]
        : [`For each tens digit, the ones digit is fixed: it is ${s} minus the tens digit, and must be 0 to 9.`, s <= 9 ? `The tens digit can be 1 to ${s}: that is ${s} numbers. (0 cannot be first.)` : `The tens digit can be ${s - 9} to 9.`, `So there are **${count}** numbers.`],
      trick: 'Organised list',
    };
  }
  // Cards: biggest even / smallest odd number from four digit cards.
  let ds: number[] = [];
  while (ds.length < 4) { const d = ri(r, 0, 9); if (!ds.includes(d)) ds.push(d); }
  if (!ds.some((d) => d % 2 === 0)) ds[0] = 4;
  if (!ds.some((d) => d % 2 === 1)) ds[1] = 7;
  ds = [...new Set(ds)];
  while (ds.length < 4) { const d = ri(r, 1, 9); if (!ds.includes(d)) ds.push(d); }
  const want = pick(r, ['largest even', 'smallest odd'] as const);
  const perms: number[] = [];
  const permute = (rest: number[], acc: number[]) => {
    if (!rest.length) { if (acc[0] !== 0) perms.push(Number(acc.join(''))); return; }
    rest.forEach((d, i) => permute([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, d]));
  };
  permute(ds, []);
  const ok = perms.filter((p) => (want === 'largest even' ? p % 2 === 0 : p % 2 === 1));
  const answer = want === 'largest even' ? Math.max(...ok) : Math.min(...ok);
  const plainBest = want === 'largest even' ? Math.max(...perms) : Math.min(...perms);
  const near = ok.filter((p) => p !== answer).sort((a, b) => Math.abs(a - answer) - Math.abs(b - answer));
  const o = options(r, answer, [plainBest, ...near.slice(0, 4)]);
  return {
    id: `g:digits:${seed}`, gen: 'digits', topic: 'digits', band: 'B', meta: { kind: 'cards', digits: ds.join(''), want },
    text: `Using each of the digit cards ${ds.join(', ')} exactly once, what is the **${want}** 4-digit number you can make?`, ...o,
    hint: want === 'largest even' ? 'First decide which even digit goes at the end. Then put the rest from biggest to smallest.' : 'First decide which odd digit goes at the end. Then put the rest from smallest to biggest (but 0 cannot go first).',
    steps: [want === 'largest even' ? 'An even number must end in an even digit.' : 'An odd number must end in an odd digit.', 'Try each possible last digit and arrange the other three digits in the best order.', `The best one is **${answer}**.`],
    trick: 'Fix the last digit first',
  };
}

function genCal(r: Rng, seed: number): GenQuestion {
  const start = ri(r, 0, 6);
  const far = r() < 0.4;
  const d1 = ri(r, 1, 10);
  const gap = far ? pick(r, [30, 50, 60, 70, 100, 99, 45]) : ri(r, 8, 20);
  const answerDay = (start + gap) % 7;
  const others = [1, 2, 3, 4, 5, 6].map((k) => (answerDay + k) % 7);
  const pickOthers = shuffle(r, others).slice(0, 4);
  const set = shuffle(r, [answerDay, ...pickOthers]);
  const text = far
    ? `Today is a ${DAYS[start]}. What day of the week will it be in ${gap} days?`
    : `In a month, the ${ordinal(d1)} is a ${DAYS[start]}. What day of the week is the ${ordinal(d1 + gap)} of the same month?`;
  return {
    id: `g:cal:${seed}`, gen: 'cal', topic: 'time', band: far ? 'B' : 'A', meta: { start, gap },
    text, opts: set.map((d) => DAYS[d]), ans: set.indexOf(answerDay),
    hint: 'Every 7 days it is the same day of the week again. Take away as many 7s as you can.',
    steps: [`${gap} = ${Math.floor(gap / 7)} × 7 + ${gap % 7}. The whole weeks bring us back to ${DAYS[start]}.`, gap % 7 === 0 ? `Nothing is left over, so it is **${DAYS[answerDay]}** again.` : `Then move on ${gap % 7} more day${gap % 7 > 1 ? 's' : ''}: **${DAYS[answerDay]}**.`],
    trick: 'Cycles of 7',
  };
}

function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

function genMental(r: Rng, seed: number): GenQuestion {
  const level = ri(r, 5, 12);
  const m = mentalQuestion(level, r);
  const a = m.answer;
  const o = options(r, a, [a + 10, a - 10, a + 1, a - 1, a + 2]);
  return {
    id: `g:mental:${seed}`, gen: 'mental', topic: 'speed', band: 'A', meta: { level, text: m.text, answer: a },
    text: m.text.includes('?')
      ? `Which number goes in the box?

${m.text.replace('?', '□')}`
      : `What is ${m.text.replace(/^Double/, 'double').replace(/^Half/, 'half').replace(/(\d+)\/(\d+) of/, '{$1/$2} of')}?`, ...o,
    hint: m.tip,
    steps: [m.tip, `So the answer is **${a}**.`],
    trick: 'Know your facts',
  };
}

const GENERATORS: Record<GenKind, (r: Rng, seed: number) => GenQuestion> = {
  frac: genFrac, ratio: genRatio, ages: genAges, digits: genDigits, cal: genCal, mental: genMental,
};

export function generate(kind: GenKind, seed: number): GenQuestion {
  return GENERATORS[kind](mulberry32(seed), seed);
}

/** Rebuild a generated question from its id, or undefined if the id is not a generated one. */
export function fromGenId(id: string): GenQuestion | undefined {
  const m = /^g:(\w+):(\d+)$/.exec(id);
  if (!m || !(m[1] in GENERATORS)) return undefined;
  return generate(m[1] as GenKind, Number(m[2]));
}

/** Generators that make questions for a topic. */
export function generatorsFor(topic: TopicId): GenKind[] {
  return (Object.keys(GEN_TOPIC) as GenKind[]).filter((k) => GEN_TOPIC[k] === topic);
}
