// Chance Lab: build a spinner and spin it many times; two dice and why 7
// comes up most. (Plus a little speed = distance ÷ time in the challenge.)

import { spinner } from '../bank/figs';
import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, gcd, mulberry32, NAMES, numOptions, pick, ri, shuffle, type Rng } from './util';
import { animate, btn, clear, h, panel, reduced, say, seg, sfx, stepper } from './widgets';

const INK = '#1F1646';
const SPIN_COL = [{ id: 'r', name: 'red', fill: '#FF5A5F' }, { id: 'b', name: 'blue', fill: '#2BA8F5' }, { id: 'y', name: 'yellow', fill: '#FFC93C' }, { id: 'g', name: 'green', fill: '#2EBD6B' }];

// ---------- pure ----------

export type F = [number, number];
const red = ([a, b]: F): F => { const g = gcd(a, b) || 1; return [a / g, b / g]; };
export const fkey = (f: F) => red(f).join('/');
export const ftext = (f: F) => { const [a, b] = red(f); return b === 1 ? String(a) : `{${a}/${b}}`; };
export const diceWays = (t: number) => (t < 2 || t > 12 ? 0 : 6 - Math.abs(t - 7));

// ---------- challenge ----------

export function chanceQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:chance:${seed}:${level}`;
  if (level === 1) return spinnerQ(r, id);
  if (level === 2) return r() < 0.6 ? bagQ(r, id) : speedQ(r, id);
  return diceQ(r, id);
}

function spinnerQ(r: Rng, id: string): LabQuestion {
  const den = pick(r, [8, 12]);
  const reds = shuffle(r, Array.from({ length: den - 1 }, (_, i) => i + 1)).slice(0, 5);
  const best = Math.max(...reds);
  const pics = reds.map((k) => {
    // Split the red part into two pieces sometimes, so it is not just "the biggest slice".
    const split = k > 2 && r() < 0.5;
    const rest = den - k;
    const sectors = split
      ? [{ frac: Math.floor(k / 2) / den, fill: '#FF5A5F' }, { frac: Math.ceil(rest / 2) / den, fill: '#7CC4FA' }, { frac: Math.ceil(k / 2) / den, fill: '#FF5A5F' }, { frac: Math.floor(rest / 2) / den, fill: '#FFD966' }]
      : [{ frac: k / den, fill: '#FF5A5F' }, { frac: rest / den, fill: '#7CC4FA' }];
    return { k, svg: spinner(sectors.filter((s) => s.frac > 0), { r: 56, label: `a spinner with ${k} out of ${den} equal parts red` }) };
  });
  return {
    id, topic: 'probability', band: 'A', meta: { kind: 'spin', reds, den }, optData: reds,
    text: 'Each spinner is cut into equal parts. Which spinner gives the **best chance** of landing on **red**?',
    opts: pics.map((p) => p.svg), ans: reds.indexOf(best),
    hint: 'The more of the circle is red, the better the chance. Add up all the red pieces.',
    steps: ['The chance of red is the fraction of the circle that is red.', 'Add up all the red pieces on each spinner (they may be split up).', `The best spinner has ${best} out of ${den} parts red.`],
    trick: 'Chance = favourable ÷ all',
  };
}

function bagQ(r: Rng, id: string): LabQuestion {
  const [rd, bl, gr] = [ri(r, 1, 6), ri(r, 2, 7), ri(r, 1, 6)];
  const total = rd + bl + gr;
  const who = pick(r, NAMES);
  const ans: F = [rd + gr, total];
  const cands: F[] = [[bl, total], [rd, total], [gr, total], [rd + gr, bl], [1, 3], [2, 3], [rd + gr, total + 1], [rd + gr + 1, total]];
  for (let k = 1; k < total; k++) cands.push([k, total]);
  const o = anyOptions(r, ans, cands.filter(([a, b]) => a > 0 && a < b), fkey, ftext);
  return {
    id, topic: 'probability', band: 'B', meta: { kind: 'bag', rd, bl, gr }, optData: o.optData,
    text: `A bag has ${rd} red, ${bl} blue and ${gr} green marbles. ${who} takes one marble without looking. What is the chance that it is **not blue**?`,
    opts: o.opts, ans: o.ans,
    hint: 'How many marbles are there in all? How many are not blue?',
    steps: [`There are ${rd} + ${bl} + ${gr} = ${total} marbles.`, `Not blue means red or green: ${rd} + ${gr} = ${rd + gr}.`, `The chance is {${rd + gr}/${total}}${gcd(rd + gr, total) > 1 ? ` = ${ftext(ans)}` : ''}.`],
    trick: 'Chance = favourable ÷ all',
  };
}

function speedQ(r: Rng, id: string): LabQuestion {
  const speed = ri(r, 3, 12), t1 = ri(r, 2, 4), t2 = ri(r, 5, 9);
  const d1 = speed * t1, ans = speed * t2;
  const o = numOptions(r, ans, [d1 + t2, d1 + (t2 - t1), speed * (t2 + 1), d1 * 2, speed + t2]);
  return {
    id, topic: 'probability', band: 'B', meta: { kind: 'speed', speed, t1, t2 },
    text: `Roo hops ${d1} km in ${t1} hours. At the same speed, how far does he hop in ${t2} hours?`,
    ...o,
    hint: 'How far does he hop in 1 hour?',
    steps: [`Speed = distance ÷ time = ${d1} ÷ ${t1} = ${speed} km each hour.`, `In ${t2} hours: ${t2} × ${speed} = **${ans}** km.`],
    trick: 'Go through one hour',
  };
}

function diceQ(r: Rng, id: string): LabQuestion {
  const t = pick(r, [3, 4, 5, 6, 8, 9, 10, 11]);
  const ways = diceWays(t);
  if (r() < 0.5) {
    const o = numOptions(r, ways, [Math.floor(t / 2), ways + 1, ways - 1, t - 1, 6, 7].filter((x) => x !== ways), String, false);
    return {
      id, topic: 'probability', band: 'C', meta: { kind: 'ways', t },
      text: `A red dice and a blue dice are rolled and the two numbers are added. In how many different ways can the total be **${t}**? (Red 1 + blue 2 is different from red 2 + blue 1.)`,
      ...o,
      hint: 'List the red number from 1 to 6. What must the blue number be each time?',
      steps: [`Go through red = 1, 2, 3, 4, 5, 6 and work out blue = ${t} − red.`, 'Keep only the ones where blue is between 1 and 6.', `That gives **${ways}** ways.`],
      trick: 'Make a list in order',
    };
  }
  const ans: F = [ways, 36];
  const cands: F[] = [[ways, 12], [ways, 11], [1, 6], [ways + 1, 36], [ways - 1 || 2, 36], [t, 36], [1, 11]];
  const o = anyOptions(r, ans, cands.filter(([a, b]) => a > 0 && a < b), fkey, ftext);
  return {
    id, topic: 'probability', band: 'C', meta: { kind: 'chance', t }, optData: o.optData,
    text: `Two dice are rolled and the numbers are added. What is the chance that the total is **${t}**?`,
    opts: o.opts, ans: o.ans,
    hint: 'There are 6 × 6 = 36 equally likely results. How many give the total?',
    steps: ['Two dice give 6 × 6 = 36 equally likely pairs.', `${ways} of them add up to ${t}.`, `So the chance is {${ways}/36}${gcd(ways, 36) > 1 ? ` = ${ftext(ans)}` : ''}.`],
    trick: 'Chance = favourable ÷ all',
  };
}

// ---------- play ----------

function spinnerTool(host: HTMLElement, ctx: PlayCtx): () => void {
  const parts = [3, 4, 2, 3];
  const tally = [0, 0, 0, 0];
  let angle = 0;
  let stopAnim: (() => void) | null = null;
  const wheel = h('div', { class: 'spin-wheel' });
  const chart = h('div', { class: 'tally' });
  const note = say();
  const total = () => parts.reduce((a, b) => a + b, 0);
  const drawWheel = () => {
    const sectors = parts.map((p, i) => ({ frac: p / Math.max(1, total()), fill: SPIN_COL[i].fill })).filter((s) => s.frac > 0);
    wheel.innerHTML = spinner(sectors, { r: 120, label: 'your spinner' }).replace(/<path d="M\d+(\.\d+)? \d+(\.\d+)? l-6[^"]*" fill="#1F1646"\/>/, '');
    wheel.append(h('div', { class: 'spin-arrow', style: { transform: `rotate(${angle}deg)` }, 'aria-hidden': 'true' }));
  };
  const landOn = (deg: number) => {
    const t = total();
    let a = (((deg % 360) + 360) % 360) / 360 * t;
    for (let i = 0; i < 4; i++) { if (a < parts[i]) return i; a -= parts[i]; }
    return 3;
  };
  const drawChart = () => {
    clear(chart);
    const n = tally.reduce((a, b) => a + b, 0);
    SPIN_COL.forEach((c, i) => {
      const exp = parts[i] / Math.max(1, total());
      const got = n ? tally[i] / n : 0;
      chart.append(h('div', { class: 'tally__row' },
        h('b', null, c.name),
        h('div', { class: 'tally__track' }, h('div', { class: 'tally__bar', style: { width: `${got * 100}%`, background: c.fill } }), h('div', { class: 'tally__exp', style: { left: `${exp * 100}%` }, title: 'expected' })),
        h('span', null, `${tally[i]}${n ? ` (${Math.round(got * 100)}%)` : ''}`)));
    });
    chart.append(h('p', { class: 'tally__note' }, n ? `${n} spins. The black marks show the fraction of the spinner: ${SPIN_COL.map((c, i) => `${c.name} ${parts[i]}/${total()}`).join(', ')}.` : 'Spin to start counting.'));
  };
  const spinOnce = (animateIt: boolean) => {
    const target = angle + 720 + Math.random() * 360;
    const finish = () => { angle = target; const i = landOn(angle); tally[i]++; drawWheel(); drawChart(); note.set(`It landed on ${SPIN_COL[i].name}!`); };
    if (!animateIt || reduced()) { finish(); return; }
    stopAnim?.();
    const start = angle;
    stopAnim = animate((ms) => {
      const k = Math.min(1, ms / 1400);
      angle = start + (target - start) * (1 - Math.pow(1 - k, 3));
      const arrow = wheel.querySelector('.spin-arrow') as HTMLElement | null;
      if (arrow) arrow.style.transform = `rotate(${angle}deg)`;
      if (k >= 1) { finish(); sfx.tick(); return false; }
      return true;
    });
  };
  const many = (n: number) => { ctx.touched(); stopAnim?.(); for (let i = 0; i < n; i++) { const a = Math.random() * 360; tally[landOn(a)]++; angle = a; } drawWheel(); drawChart(); note.set(`${n} quick spins added.`); sfx.hop(); };
  const steppers = SPIN_COL.map((c, i) => stepper(`${c.name} parts`, parts[i], 0, 12, (v) => {
    parts[i] = v;
    if (total() === 0) { parts[i] = 1; steppers[i].set(1); }
    tally.fill(0); ctx.touched(); drawWheel(); drawChart();
  }));
  host.append(h('div', { class: 'lab-row' },
    h('div', null, wheel, h('div', { class: 'btn-row', style: 'justify-content:center' }, btn('Spin!', () => { ctx.touched(); spinOnce(true); }, 'btn--good', { 'data-spin': '' }), btn('Spin 10', () => many(10), 'btn--small btn--white'), btn('Spin 100', () => many(100), 'btn--small btn--white', { 'data-spin100': '' }), btn('Reset count', () => { tally.fill(0); drawChart(); }, 'btn--small btn--white')), note.el),
    h('div', null, panel('Build your spinner', h('div', { class: 'lab-stack' }, steppers.map((s) => s.el))), panel('What happened', chart))),
    h('p', { class: 'lab-tip' }, 'With only 10 spins the results jump around. With 100 or 1000, they get close to the fractions. That is what "chance" means.'));
  drawWheel(); drawChart();
  return () => stopAnim?.();
}

function diceTool(host: HTMLElement, ctx: PlayCtx) {
  let pick_ = 7;
  const rolls = Array(13).fill(0);
  const table = h('div', { class: 'dice-table' });
  const chips = h('div', { class: 'btn-row' });
  const hist = h('div', { class: 'dice-hist' });
  const note = say();
  const paint = () => {
    clear(table);
    table.append(h('b', null, '+'), ...[1, 2, 3, 4, 5, 6].map((b) => h('b', { class: 'dice-head--blue' }, String(b))));
    for (let a = 1; a <= 6; a++) {
      table.append(h('b', { class: 'dice-head--red' }, String(a)));
      for (let b = 1; b <= 6; b++) table.append(h('span', { class: a + b === pick_ ? 'on' : '' }, String(a + b)));
    }
    clear(chips);
    for (let t = 2; t <= 12; t++) chips.append(h('button', { type: 'button', class: 'btn btn--small', 'aria-pressed': String(t === pick_), style: { '--c': t === pick_ ? '#FFC93C' : '#fff' }, onclick: () => { pick_ = t; ctx.touched(); paint(); } }, String(t)));
    note.set(`Total ${pick_}: ${diceWays(pick_)} way${diceWays(pick_) === 1 ? '' : 's'} out of 36, a chance of ${ftext([diceWays(pick_), 36]).replace(/[{}]/g, '')}.`, 'info');
    clear(hist);
    const n = rolls.reduce((x, y) => x + y, 0);
    const max = Math.max(1, ...rolls);
    for (let t = 2; t <= 12; t++) hist.append(h('div', { class: 'dice-hist__col' }, h('div', { class: 'dice-hist__bar', style: { height: `${(rolls[t] / max) * 100}%` } }), h('span', null, String(t))));
    if (n) hist.append(h('p', { class: 'tally__note' }, `${n} rolls of two dice.`));
  };
  const roll = (n: number) => { ctx.touched(); for (let i = 0; i < n; i++) rolls[2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6)]++; sfx.hop(); paint(); };
  host.append(h('div', { class: 'lab-row' },
    panel('Every way two dice can land', table, h('p', null, 'Tap a total:'), chips, note.el),
    panel('Roll them', h('div', { class: 'btn-row' }, btn('Roll 10 times', () => roll(10), 'btn--small btn--white'), btn('Roll 100 times', () => roll(100), 'btn--small btn--white'), btn('Clear', () => { rolls.fill(0); paint(); }, 'btn--small btn--white')), hist)),
    h('p', { class: 'lab-tip' }, '7 is the most likely total: it has 6 ways (1+6, 2+5, 3+4, 4+3, 5+2, 6+1). 2 and 12 have just one way each.'));
  paint();
}

export const probabilityLab: LabModule = {
  play: (host, ctx) => {
    let stop: void | (() => void);
    const area = h('div');
    const s = seg('Tool', [['spin', 'Spinner'], ['dice', 'Two dice']], 'spin', (v) => { if (typeof stop === 'function') stop(); clear(area); stop = v === 'spin' ? spinnerTool(area, ctx) : diceTool(area, ctx); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    stop = spinnerTool(area, ctx);
    return () => { if (typeof stop === 'function') stop(); };
  },
  challenge: (seed, level) => ({ kind: 'mc', q: chanceQuestion(seed, level) }),
};

export { INK };
