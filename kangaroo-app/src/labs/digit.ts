// Digit Lab: arrange digit cards into the biggest, smallest, even or odd
// number, and test any number against the divisibility rules.

import type { BuildPuzzle, LabModule, Level, PlayCtx } from './types';
import { mulberry32, pick, ri, shuffle, type Rng } from './util';
import { btn, clear, h, panel, placeBoard, say, seg, sfx } from './widgets';

// ---------- pure ----------

export type DigitGoal = 'biggest' | 'smallest' | 'biggestEven' | 'smallestOdd' | 'biggestMult5' | 'closest' | 'biggestMult4';

export function arrangements(cards: number[]): number[] {
  const out = new Set<number>();
  const go = (left: number[], acc: string) => {
    if (!left.length) { if (acc[0] !== '0' || acc.length === 1) out.add(Number(acc)); return; }
    left.forEach((d, i) => go([...left.slice(0, i), ...left.slice(i + 1)], acc + d));
  };
  go(cards, '');
  return [...out];
}

const fits = (g: DigitGoal, n: number) => g === 'biggestEven' ? n % 2 === 0 : g === 'smallestOdd' ? n % 2 === 1 : g === 'biggestMult5' ? n % 5 === 0 : g === 'biggestMult4' ? n % 4 === 0 : true;

/** The one right answer, or null if there is none (or a tie for "closest"). */
export function bestNumber(cards: number[], g: DigitGoal, target = 0): number | null {
  const all = arrangements(cards).filter((n) => fits(g, n));
  if (!all.length) return null;
  if (g === 'closest') {
    const d = all.map((n) => Math.abs(n - target));
    const m = Math.min(...d);
    const hits = all.filter((_, i) => d[i] === m);
    return hits.length === 1 ? hits[0] : null;
  }
  return g === 'smallest' || g === 'smallestOdd' ? Math.min(...all) : Math.max(...all);
}

export function goalWords(g: DigitGoal, target = 0): string {
  switch (g) {
    case 'biggest': return 'the **biggest** number';
    case 'smallest': return 'the **smallest** number';
    case 'biggestEven': return 'the **biggest even** number';
    case 'smallestOdd': return 'the **smallest odd** number';
    case 'biggestMult5': return 'the **biggest multiple of 5**';
    case 'biggestMult4': return 'the **biggest multiple of 4**';
    case 'closest': return `the number **closest to ${target}**`;
  }
}

export interface DigitPuzzle { cards: number[]; goal: DigitGoal; target: number; answer: number }

export function makeDigitPuzzle(r: Rng, level: Level): DigitPuzzle {
  for (;;) {
    let cards: number[];
    let goal: DigitGoal;
    let target = 0;
    if (level === 1) { cards = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3); goal = pick(r, ['biggest', 'smallest'] as const); }
    else if (level === 2) { cards = [0, ...shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3)]; goal = pick(r, ['smallest', 'biggestEven', 'smallestOdd'] as const); }
    else {
      cards = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
      goal = pick(r, ['closest', 'biggestMult4', 'biggestMult5'] as const);
      target = pick(r, [2000, 3000, 5000, 7000]);
    }
    const answer = bestNumber(cards, goal, target);
    if (answer != null && arrangements(cards).length > 2) return { cards: cards.sort((a, b) => a - b), goal, target, answer };
  }
}

export interface DivRule { d: number; ok: boolean; why: string }

export function divRules(s: string): DivRule[] {
  const n = BigInt(s || '0');
  const digits = s.split('').map(Number);
  const sum = digits.reduce((a, b) => a + b, 0);
  const last = digits[digits.length - 1] ?? 0;
  const last2 = Number(s.slice(-2) || '0'), last3 = Number(s.slice(-3) || '0');
  let alt = 0;
  [...digits].reverse().forEach((d, i) => { alt += i % 2 ? -d : d; });
  const div = (k: number) => n % BigInt(k) === 0n;
  return [
    { d: 2, ok: div(2), why: `last digit ${last} is ${last % 2 ? 'odd' : 'even'}` },
    { d: 3, ok: div(3), why: `digit sum ${sum} ${sum % 3 ? 'is not' : 'is'} a multiple of 3` },
    { d: 4, ok: div(4), why: `last two digits ${last2} ${last2 % 4 ? 'are not' : 'are'} a multiple of 4` },
    { d: 5, ok: div(5), why: `last digit is ${last}${last % 5 ? '' : ' (0 or 5)'}` },
    { d: 6, ok: div(6), why: `${div(2) ? 'even' : 'not even'} and ${div(3) ? 'divisible by 3' : 'not divisible by 3'}` },
    { d: 8, ok: div(8), why: `last three digits ${last3} ${last3 % 8 ? 'are not' : 'are'} a multiple of 8` },
    { d: 9, ok: div(9), why: `digit sum ${sum} ${sum % 9 ? 'is not' : 'is'} a multiple of 9` },
    { d: 10, ok: div(10), why: `last digit ${last === 0 ? 'is' : 'is not'} 0` },
    { d: 11, ok: div(11), why: `alternating sum ${alt} ${alt % 11 ? 'is not' : 'is'} a multiple of 11` },
  ];
}

// ---------- the card board ----------

const PLACE = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];

function cardBoard(cards: number[], onChange?: (n: string) => void): { el: HTMLElement; tray: HTMLElement; pb: ReturnType<typeof placeBoard>; value: () => string } {
  const n = cards.length;
  const slots = Array.from({ length: n }, (_, i) => h('button', { type: 'button', class: 'spot digit-slot', 'data-name': `${PLACE[n - 1 - i]} place` }) as HTMLButtonElement);
  const labels = h('div', { class: 'digit-places', style: { '--n': String(n) } }, Array.from({ length: n }, (_, i) => h('span', null, ['O', 'T', 'H', 'Th', 'TTh', 'HTh'][n - 1 - i])));
  const row = h('div', { class: 'digit-row', style: { '--n': String(n) } }, slots);
  const pb = placeBoard(cards, slots);
  const value = () => pb.values().map((v) => (v == null ? '' : String(v))).join('');
  pb.onChange(() => onChange?.(value()));
  return { el: h('div', { class: 'digit-board' }, labels, row), tray: pb.tray, pb, value };
}

export function digitPuzzle(seed: number, level: Level): BuildPuzzle {
  const r = mulberry32(seed);
  const pz = makeDigitPuzzle(r, level);
  const ans = String(pz.answer);
  const hint: Record<DigitGoal, string> = {
    biggest: 'Put the biggest digit in the biggest place (on the left).',
    smallest: pz.cards.includes(0) ? 'Smallest digits on the left, but a number cannot start with 0.' : 'Put the smallest digit on the left.',
    biggestEven: 'Choose the last digit first: it must be even. Use the smallest even card there, then go big.',
    smallestOdd: 'Choose the last digit first: it must be odd. Keep the small digits on the left (not 0 first!).',
    biggestMult5: 'A multiple of 5 ends in 0 or 5.',
    biggestMult4: 'A number is a multiple of 4 when its last two digits are. Try the endings first.',
    closest: `Start with the thousands digit nearest to ${pz.target}, then try both sides.`,
  };
  return {
    kind: 'build', id: `lab:digit:${seed}:${level}`,
    text: `Use all the cards **${pz.cards.join(', ')}** to make ${goalWords(pz.goal, pz.target)}. Tap a card, then tap a box.`,
    hint: hint[pz.goal],
    steps: [hint[pz.goal], pz.goal === 'closest' ? `Check the best numbers just below and just above ${pz.target}.` : 'Then fill the other places from left to right, best digit first.', `The answer is **${ans}**.`],
    trick: pz.goal === 'biggest' ? 'Biggest place, biggest digit' : pz.goal === 'smallest' ? 'Biggest place, smallest digit (never 0)' : 'Do the fussy place first',
    mount: (host) => {
      const b = cardBoard(pz.cards);
      host.append(b.el, b.tray);
      return {
        check: () => {
          const v = b.value();
          if (v.length < pz.cards.length) return { ok: false, tip: 'Put every card in a box.' };
          if (v[0] === '0') return { ok: false, tip: 'A number cannot start with 0.' };
          return v === ans ? { ok: true } : { ok: false, tip: `${v} is not ${goalWords(pz.goal, pz.target).replace(/\*\*/g, '')}.` };
        },
        reveal: () => b.pb.setAll(ans.split('').map(Number)),
      };
    },
  };
}

// ---------- play ----------

function cardTool(host: HTMLElement, ctx: PlayCtx) {
  let cards = [3, 0, 7, 5];
  const area = h('div');
  const note = say();
  const build = () => {
    clear(area);
    const out = h('p', { class: 'lab-big' }, 'Tap a card, then a box.');
    const expand = h('p');
    const b = cardBoard(cards, (v) => {
      ctx.touched();
      out.textContent = v.length === cards.length ? Number(v).toLocaleString('en-CA') : v || '—';
      expand.textContent = v.length === cards.length && v[0] !== '0' ? v.split('').map((d, i) => Number(d) * 10 ** (v.length - 1 - i)).filter((x) => x).join(' + ') : v[0] === '0' ? 'A number cannot start with 0!' : '';
    });
    const auto = (g: DigitGoal, why: string) => {
      const best = bestNumber(cards, g);
      if (best == null) { note.set(`There is no ${goalWords(g).replace(/\*\*/g, '').replace('the ', '')} with these cards.`, 'tip'); return; }
      b.pb.setAll(String(best).split('').map(Number));
      sfx.hop();
      note.set(why, 'good');
    };
    area.append(h('div', { class: 'lab-row' }, h('div', null, b.el, b.tray, out, expand),
      panel('Ask Roo', h('div', { class: 'lab-stack' },
        btn('Biggest', () => auto('biggest', 'Biggest: the biggest digit goes in the biggest place.'), 'btn--small btn--white'),
        btn('Smallest', () => auto('smallest', cards.includes(0) ? 'Smallest: smallest digits first, but 0 cannot go first, so it goes second.' : 'Smallest: smallest digit in the biggest place.'), 'btn--small btn--white'),
        btn('Biggest even', () => auto('biggestEven', 'Biggest even: put the smallest even card last, the rest biggest first.'), 'btn--small btn--white'),
        btn('Smallest odd', () => auto('smallestOdd', 'Smallest odd: put an odd card last (the biggest odd one leaves small digits for the front).'), 'btn--small btn--white')),
        note.el)));
  };
  const keypad = h('div', { class: 'keypad keypad--small' }, Array.from({ length: 10 }, (_, d) => h('button', { type: 'button', 'aria-label': `add card ${d}`, onclick: () => { if (cards.length < 6) { cards = [...cards, d]; build(); } } }, String(d))));
  host.append(h('div', { class: 'lab-row' },
    panel('Your cards', h('p', null, 'Add up to 6 cards:'), keypad, h('div', { class: 'btn-row', style: 'margin-top:10px' },
      btn('Remove last card', () => { if (cards.length > 1) { cards = cards.slice(0, -1); build(); } }, 'btn--small btn--white'),
      btn('New random cards', () => { cards = shuffle(Math.random, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, ri(Math.random, 3, 5)); build(); }, 'btn--small btn--white'))),
    area));
  build();
}

function divTool(host: HTMLElement, ctx: PlayCtx) {
  let s = '2024';
  const input = h('input', { class: 'input div-input', inputmode: 'numeric', maxlength: '12', value: s, 'aria-label': 'Type a number' }) as HTMLInputElement;
  const table = h('div', { class: 'div-grid' });
  const paint = () => {
    clear(table);
    if (!s) { table.append(h('p', null, 'Type a number.')); return; }
    for (const rule of divRules(s)) {
      table.append(h('div', { class: `div-cell ${rule.ok ? 'div-cell--ok' : ''}` }, h('b', null, `÷ ${rule.d}`), h('span', { class: 'div-cell__mark' }, rule.ok ? '✓ yes' : '✗ no'), h('small', null, rule.why)));
    }
  };
  input.addEventListener('input', () => { s = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 12); input.value = s; ctx.touched(); paint(); });
  host.append(h('div', { class: 'field' }, h('label', null, 'Type any number'), input),
    table, h('p', { class: 'lab-tip' }, 'Try your birthday year, 111, 1001 or 123 456 789. Divisible by 6 means divisible by both 2 and 3.'));
  paint();
}

export const digitLab: LabModule = {
  play: (host, ctx) => {
    const area = h('div');
    const s = seg('Tool', [['cards', 'Digit cards'], ['div', 'Divisibility checker']], 'cards', (v) => { clear(area); v === 'cards' ? cardTool(area, ctx) : divTool(area, ctx); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    cardTool(area, ctx);
  },
  challenge: (seed, level) => digitPuzzle(seed, level),
};
