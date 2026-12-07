// Fraction & Ratio Lab: a fraction wall for equal fractions, a pizza to
// shade, and a paint mixer for ratios.

import { grid } from '../bank/figs';
import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, gcd, mulberry32, NAMES, numOptions, pick, ri, shuffle, type Rng } from './util';
import { btn, clear, h, panel, say, seg, sfx, stepper } from './widgets';

const INK = '#1F1646';

// ---------- pure ----------

export type Frac = [number, number];
export const reduce = ([a, b]: Frac): Frac => { const g = gcd(a, b) || 1; return [a / g, b / g]; };
export const fracKey = (f: Frac) => reduce(f).join('/');
export const fracText = (f: Frac) => { const [a, b] = reduce(f); return b === 1 ? String(a) : `{${a}/${b}}`; };
export const fracLess = (x: Frac, y: Frac) => x[0] * y[1] < y[0] * x[1];

// ---------- challenge ----------

export function fractionQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:fraction:${seed}:${level}`;
  if (level === 1) return shadedQ(r, id);
  if (level === 2) return r() < 0.5 ? biggestQ(r, id) : twoStepQ(r, id);
  return ratioQ(r, id);
}

function shadedQ(r: Rng, id: string): LabQuestion {
  const [R, C] = pick(r, [[2, 3], [2, 4], [3, 4], [2, 5], [3, 3], [4, 4], [2, 6]] as [number, number][]);
  const n = R * C;
  let k = ri(r, 1, n - 1);
  if (gcd(k, n) === 1 && r() < 0.6) k = Math.max(1, Math.floor(n / 2) - (n % 4 === 0 ? 1 : 0)); // often simplifiable
  const cells = shuffle(r, Array.from({ length: n }, (_, i) => i)).slice(0, k);
  const rows = Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => (cells.includes(i * C + j) ? 'r' : '.')).join(''));
  const answer: Frac = [k, n];
  const cands: Frac[] = [[k, n - k], [n - k, n], [k + 1, n], [Math.max(1, k - 1), n], [1, k], [k, n + 1], [k, 2 * n], [R, C]];
  const o = anyOptions(r, answer, cands.filter(([a, b]) => a > 0 && b > 0 && a < b), fracKey, fracText);
  return {
    id, topic: 'fractions', band: 'A', meta: { kind: 'shaded', k, n }, optData: o.optData,
    text: 'What fraction of the shape is shaded?',
    fig: grid(rows, { cell: 44, label: `a ${R} by ${C} grid with ${k} squares shaded` }),
    opts: o.opts, ans: o.ans,
    hint: 'Count the shaded squares and all the squares. Then simplify if you can.',
    steps: [`${k} of the ${n} equal squares are shaded: {${k}/${n}}.`, gcd(k, n) > 1 ? `Divide top and bottom by ${gcd(k, n)}: ${fracText(answer)}.` : `It does not simplify: ${fracText(answer)}.`],
    trick: 'Shaded parts over all equal parts',
  };
}

function biggestQ(r: Rng, id: string): LabQuestion {
  const fs: Frac[] = [];
  const keys = new Set<string>();
  while (fs.length < 5) {
    const b = ri(r, 2, 12), a = ri(r, 1, b - 1);
    const f: Frac = [a, b];
    if (gcd(a, b) !== 1 || keys.has(fracKey(f))) continue;
    keys.add(fracKey(f)); fs.push(f);
  }
  const best = fs.reduce((m, f) => (fracLess(m, f) ? f : m));
  const order = fs.slice().sort((x, y) => x[1] - y[1]);
  return {
    id, topic: 'fractions', band: 'B', meta: { kind: 'biggest', fs: order }, optData: order,
    text: 'Which fraction is the **biggest**?',
    opts: order.map(fracText), ans: order.indexOf(best),
    hint: 'Compare each fraction with {1/2}. Or turn them into fractions with the same bottom number.',
    steps: ['A fraction is big when the top is close to the bottom.', 'Compare pairs by cross-multiplying: {a/b} is bigger than {c/d} when a × d is bigger than c × b.', `The biggest is ${fracText(best)}.`],
    trick: 'Compare with a half, or cross-multiply',
  };
}

function twoStepQ(r: Rng, id: string): LabQuestion {
  const a = ri(r, 2, 5), b = ri(r, 2, 4), m = ri(r, 1, 4);
  const N = a * b * m;
  const first = N / a, rest = N - first, second = rest / b, left = rest - second;
  const [p, q] = shuffle(r, NAMES).slice(0, 2);
  const o = numOptions(r, left, [rest, second, N - N / a - N / b, first, N / b, left + m]);
  return {
    id, topic: 'fractions', band: 'B', meta: { kind: 'twostep', N, a, b },
    text: `A jar holds ${N} sweets. ${p} eats {1/${a}} of them. Then ${q} eats {1/${b}} of the sweets that are left. How many sweets are still in the jar?`,
    ...o,
    hint: `"Of the rest" means: work out what is left after ${p} first.`,
    steps: [`${p} eats {1/${a}} of ${N} = ${first}. That leaves ${rest}.`, `${q} eats {1/${b}} of ${rest} = ${second}.`, `${rest} − ${second} = **${left}** sweets are left.`],
    trick: '"Of the rest": one step at a time',
  };
}

function ratioQ(r: Rng, id: string): LabQuestion {
  const kind = pick(r, ['class', 'paint', 'recipe'] as const);
  if (kind === 'class') {
    const p = ri(r, 2, 5), q = ri(r, 2, 5), unit = ri(r, 2, 6);
    if (p === q) return ratioQ(r, id + 'x');
    const boys = p * unit, ans = (p + q) * unit;
    const o = numOptions(r, ans, [boys + q, q * unit, boys * 2, p + q, ans + unit]);
    return { id, topic: 'fractions', band: 'C', meta: { kind, p, q, boys }, text: `In a class, the ratio of boys to girls is ${p} : ${q}. There are ${boys} boys. How many children are in the class?`, ...o,
      hint: `${p} parts are ${boys} boys. What is 1 part?`, steps: [`${p} parts = ${boys}, so 1 part = ${boys} ÷ ${p} = ${unit}.`, `Girls are ${q} parts = ${q * unit}.`, `Total: ${p + q} parts = **${ans}** children.`], trick: 'Find one part' };
  }
  if (kind === 'paint') {
    const p = ri(r, 1, 4), q = ri(r, 2, 5), unit = ri(r, 2, 6);
    const total = (p + q) * unit, ans = p * unit;
    const o = numOptions(r, ans, [q * unit, total / 2, p, total - p, ans + 1]);
    return { id, topic: 'fractions', band: 'C', meta: { kind, p, q, total }, text: `Red and white paint are mixed in the ratio ${p} : ${q}. Roo wants ${total} litres of the mix. How many litres of **red** paint does he need?`, ...o,
      hint: `The mix has ${p + q} equal parts.`, steps: [`${p} + ${q} = ${p + q} parts make ${total} litres.`, `1 part = ${total} ÷ ${p + q} = ${unit} litres.`, `Red is ${p} parts: **${ans}** litres.`], trick: 'Find one part' };
  }
  const people = pick(r, [2, 3, 4, 6]);
  let eggs = pick(r, [3, 4, 5, 6, 8, 9]);
  if (eggs === people) eggs += 1;
  const g = gcd(eggs, people);
  const step = people / g; // a group of this many people needs eggs / g eggs
  const choices = Array.from({ length: 12 }, (_, i) => i + 1).filter((w) => w % step === 0 && w !== people && w > 1);
  const want = pick(r, choices.length ? choices : [people * 2]);
  const ans = (eggs * want) / people;
  const o = numOptions(r, ans, [eggs + (want - people), eggs * 2, want, ans + 1, ans - 1, eggs * want]);
  return { id, topic: 'fractions', band: 'C', meta: { kind, people, eggs, want }, text: `A pancake recipe for ${people} people needs ${eggs} eggs. How many eggs are needed for ${want} people?`, ...o,
    hint: g > 1 ? `How many eggs for ${step} ${step === 1 ? 'person' : 'people'}?` : `How many groups of ${people} people is ${want} people?`,
    steps: [g > 1 ? `${eggs} eggs for ${people} people is the same as ${eggs / g} eggs for ${step} ${step === 1 ? 'person' : 'people'}.` : `${want} people is ${want} ÷ ${people} = ${want / people} groups of ${people}.`,
      g > 1 ? `${want} people is ${want / step} groups of ${step}: ${want / step} × ${eggs / g} = **${ans}** eggs.` : `${want / people} × ${eggs} = **${ans}** eggs.`,
      'Adding the same number of eggs as extra people (a common mistake) does not keep the recipe the same.'], trick: 'Go through one group' };
}

// ---------- play ----------

const DENOMS = [1, 2, 3, 4, 5, 6, 8, 10, 12];
const ROW_COL = ['#FF8A8E', '#FFB070', '#FFD966', '#C5E063', '#7ADBA0', '#9EE6EE', '#7CC4FA', '#B9A2F7', '#FFA8D2'];

function wallTool(host: HTMLElement, ctx: PlayCtx) {
  const shaded = DENOMS.map(() => 0);
  const wall = h('div', { class: 'fwall', role: 'group', 'aria-label': 'Fraction wall' });
  const note = say();
  const paint = () => {
    clear(wall);
    DENOMS.forEach((d, row) => {
      const val: Frac = [shaded[row], d];
      const twins = DENOMS.map((d2, k) => k).filter((k) => k !== row && shaded[row] > 0 && shaded[k] * d === shaded[row] * DENOMS[k]);
      const parts = Array.from({ length: d }, (_, i) => h('button', {
        type: 'button', class: `fwall__part ${i < shaded[row] ? 'fwall__part--on' : ''}`, style: { '--rc': ROW_COL[row] },
        'aria-label': `${d === 1 ? 'one whole' : `1/${d}`} piece ${i + 1} of ${d}${i < shaded[row] ? ', shaded' : ''}`,
        onclick: () => { ctx.touched(); shaded[row] = shaded[row] === i + 1 ? i : i + 1; sfx.tap(); paint(); },
      }, d <= 6 ? (d === 1 ? '1' : `1/${d}`) : ''));
      wall.append(h('div', { class: `fwall__row ${twins.length ? 'fwall__row--twin' : ''}` },
        h('div', { class: 'fwall__bar' }, parts),
        h('span', { class: 'fwall__val' }, shaded[row] ? `${shaded[row]}/${d}` : '0')));
    });
    const groups = new Map<string, string[]>();
    DENOMS.forEach((d, row) => { if (shaded[row] > 0) { const k = fracKey([shaded[row], d]); groups.set(k, [...(groups.get(k) ?? []), `${shaded[row]}/${d}`]); } });
    const eq = [...groups.values()].filter((g) => g.length > 1);
    note.set(eq.length ? `Equal fractions: ${eq.map((g) => g.join(' = ')).join(';  ')}` : 'Shade pieces in two rows so they end at the same place. Those fractions are equal!', eq.length ? 'good' : 'info');
  };
  host.append(wall, note.el, h('p', { class: 'lab-tip' }, 'Try: shade 1/2. Then find 2/4, 3/6, 4/8, 5/10 and 6/12. They all reach the same place.'));
  paint();
}

function pizzaTool(host: HTMLElement, ctx: PlayCtx) {
  let n = 8;
  let on = new Set<number>();
  const fig = h('div', { class: 'lab-pic lab-pic--pizza' });
  const out = h('p', { class: 'lab-big' });
  const more = h('p');
  const paint = () => {
    const r = 130, c = 140;
    let body = `<circle cx="${c}" cy="${c}" r="${r + 8}" fill="#E8B26A" stroke="${INK}" stroke-width="3"/>`;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
      const d = n === 1 ? `M${c} ${c - r} A${r} ${r} 0 1 1 ${c - 0.01} ${c - r} Z` : `M${c} ${c} L${(c + r * Math.cos(a0)).toFixed(1)} ${(c + r * Math.sin(a0)).toFixed(1)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${(c + r * Math.cos(a1)).toFixed(1)} ${(c + r * Math.sin(a1)).toFixed(1)} Z`;
      body += `<path d="${d}" data-slice="${i}" tabindex="0" role="button" aria-pressed="${on.has(i)}" aria-label="slice ${i + 1}" fill="${on.has(i) ? '#FF6FA8' : '#FFE29A'}" stroke="${INK}" stroke-width="3" style="cursor:pointer"/>`;
    }
    fig.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 280" width="280" height="280" role="group" aria-label="a pizza cut into ${n} slices">${body}</svg>`;
    const k = on.size;
    out.textContent = k === 0 ? 'Tap slices to shade them' : `${k}/${n}${gcd(k, n) > 1 ? `  =  ${reduce([k, n]).join('/')}` : ''}`;
    more.textContent = k ? `As a decimal: ${(k / n).toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}  ·  As a percent: ${Math.round((k / n) * 1000) / 10}%` : '';
  };
  const toggle = (i: number) => { ctx.touched(); on.has(i) ? on.delete(i) : on.add(i); sfx.tap(); paint(); };
  fig.addEventListener('click', (e) => { const t = (e.target as Element).closest('[data-slice]'); if (t) toggle(Number(t.getAttribute('data-slice'))); });
  fig.addEventListener('keydown', (e) => { const t = (e.target as Element).closest('[data-slice]'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(Number(t.getAttribute('data-slice'))); (fig.querySelector(`[data-slice="${t.getAttribute('data-slice')}"]`) as SVGElement | null)?.focus(); } });
  const ns = stepper('Slices', n, 1, 12, (v) => { n = v; on = new Set(); paint(); });
  host.append(h('div', { class: 'btn-row' }, ns.el, btn('Shade half', () => { on = new Set(Array.from({ length: Math.floor(n / 2) }, (_, i) => i)); paint(); }, 'btn--small btn--white'), btn('Clear', () => { on = new Set(); paint(); }, 'btn--small btn--white')),
    h('div', { class: 'lab-row' }, panel(null, fig), panel('Your fraction', out, more, h('p', { class: 'lab-tip' }, 'Cut the same pizza into more slices: the fraction can look different but be the same amount.'))));
  paint();
}

function mixTool(host: HTMLElement, ctx: PlayCtx) {
  let red = 2, white = 3;
  const blob = h('div', { class: 'paint-blob' });
  const cups = h('div', { class: 'cups' });
  const out = h('p', { class: 'lab-big' });
  const more = h('p');
  const mix = (a: number, b: number) => {
    const R = [255, 70, 80], W = [255, 247, 232];
    const t = a + b ? a / (a + b) : 0;
    return `rgb(${R.map((v, i) => Math.round(v * t + W[i] * (1 - t))).join(',')})`;
  };
  const paint = () => {
    blob.style.background = red + white ? mix(red, white) : 'transparent';
    clear(cups);
    for (let i = 0; i < red; i++) cups.append(h('span', { class: 'cup cup--red', 'aria-hidden': 'true' }));
    for (let i = 0; i < white; i++) cups.append(h('span', { class: 'cup', 'aria-hidden': 'true' }));
    const g = gcd(red, white) || 1;
    out.textContent = `red : white = ${red} : ${white}${g > 1 ? `  =  ${red / g} : ${white / g}` : ''}`;
    more.textContent = red + white ? `Red is ${red}/${red + white} of the paint${gcd(red, red + white) > 1 ? ` = ${reduce([red, red + white]).join('/')}` : ''}.` : '';
  };
  const rs = stepper('Red cups', red, 0, 12, (v) => { red = v; ctx.touched(); paint(); });
  const ws = stepper('White cups', white, 0, 12, (v) => { white = v; ctx.touched(); paint(); });
  const scale = (k: number) => { if (red * k > 12 || white * k > 12) return; red *= k; white *= k; rs.set(red); ws.set(white); sfx.hop(); paint(); };
  host.append(h('div', { class: 'btn-row' }, rs.el, ws.el, btn('Double both ×2', () => scale(2), 'btn--small btn--white'), btn('Treble both ×3', () => scale(3), 'btn--small btn--white')),
    h('div', { class: 'lab-row' }, panel('The mix', blob, cups), panel('The ratio', out, more, h('p', { class: 'lab-tip' }, 'Double both and the colour does not change: that is what "the same ratio" means.'))));
  paint();
}

export const fractionLab: LabModule = {
  play: (host, ctx) => {
    const area = h('div');
    const s = seg('Tool', [['wall', 'Fraction wall'], ['pizza', 'Pizza'], ['mix', 'Paint mixer']], 'wall', (v) => { clear(area); v === 'wall' ? wallTool(area, ctx) : v === 'pizza' ? pizzaTool(area, ctx) : mixTool(area, ctx); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    wallTool(area, ctx);
  },
  challenge: (seed, level) => ({ kind: 'mc', q: fractionQuestion(seed, level) }),
};
