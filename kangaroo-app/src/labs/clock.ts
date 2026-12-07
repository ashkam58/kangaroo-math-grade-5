// Clock & Calendar Lab: hop along a time line, jump through the week in
// sevens, and build any month to see which days come 5 times.

import { clockFace, digital } from '../bank/figs';
import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, mulberry32, numOptions, pick, ri, shuffle, type Rng } from './util';
import { btn, clear, h, panel, reduced, say, seg, sfx, stepper } from './widgets';

const INK = '#1F1646';
export const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// ---------- pure ----------

export const toMin = (hh: number, mm: number) => hh * 60 + mm;
export const fmt = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
export const dur = (m: number) => `${Math.floor(m / 60) ? `${Math.floor(m / 60)} h ` : ''}${m % 60 ? `${m % 60} min` : ''}`.trim() || '0 min';
export const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
export const dayAfter = (d: number, n: number) => (d + n) % 7;
export function weekdayCounts(days: number, first: number): number[] {
  const c = Array(7).fill(0);
  for (let i = 0; i < days; i++) c[(first + i) % 7]++;
  return c;
}

// ---------- challenge ----------

export function clockQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:clock:${seed}:${level}`;
  if (level === 1) return r() < 0.5 ? endTimeQ(r, id) : howLongQ(r, id);
  if (level === 2) return r() < 0.5 ? dayJumpQ(r, id) : midnightQ(r, id);
  return r() < 0.5 ? monthQ(r, id) : gainQ(r, id);
}

function timeOpts(r: Rng, ans: number, cands: number[]) {
  return anyOptions(r, fmt(ans), shuffle(r, cands.map(fmt)), (x) => x, (x) => x);
}

function endTimeQ(r: Rng, id: string): LabQuestion {
  const start = toMin(ri(r, 8, 16), pick(r, [5, 15, 20, 35, 40, 45, 50]));
  const d = ri(r, 1, 2) * 60 + pick(r, [25, 30, 35, 40, 45, 50]);
  const end = start + d;
  const o = timeOpts(r, end, [end - 60, end + 60, end + 30, end + 10, end - 10, start + d % 60]);
  return {
    id, topic: 'time', band: 'A', meta: { kind: 'end', start, d }, optData: o.optData,
    text: `A film starts at ${fmt(start)} and lasts ${dur(d)}. At what time does it end?`,
    fig: digital(fmt(start), { label: `a clock showing ${fmt(start)}` }), opts: o.opts, ans: o.ans,
    hint: 'Add the hours first, then the minutes. Remember 60 minutes make an hour.',
    steps: [`${fmt(start)} + ${Math.floor(d / 60)} h = ${fmt(start + 60 * Math.floor(d / 60))}.`, `Then add ${d % 60} min: ${fmt(start + 60 * Math.floor(d / 60))} + ${d % 60} min = **${fmt(end)}** (count past the next o'clock).`],
    trick: 'Hop to the next o\'clock',
  };
}

function howLongQ(r: Rng, id: string): LabQuestion {
  const start = toMin(ri(r, 7, 11), pick(r, [10, 15, 25, 40, 45, 50]));
  const end = toMin(ri(r, 12, 17), pick(r, [5, 20, 30, 35, 55]));
  const d = end - start;
  const o = anyOptions(r, dur(d), shuffle(r, [d - 60, d + 60, d + 40, d - 40, d + 10, d - 10].filter((x) => x > 0).map(dur)), (x) => x, (x) => x);
  const toHour = 60 - (start % 60);
  return {
    id, topic: 'time', band: 'A', meta: { kind: 'long', start, end }, optData: o.optData,
    text: `Roo's school trip leaves at ${fmt(start)} and gets back at ${fmt(end)}. How long is the trip?`,
    opts: o.opts, ans: o.ans,
    hint: 'Hop from the start to the next o\'clock, then whole hours, then the last minutes.',
    steps: [`${fmt(start)} → ${fmt(start + toHour)} is ${toHour} min.`, `${fmt(start + toHour)} → ${fmt(end - (end % 60))} is ${(end - (end % 60) - start - toHour) / 60} h.`, `${fmt(end - (end % 60))} → ${fmt(end)} is ${end % 60} min. Total: **${dur(d)}**.`],
    trick: 'Hop to the next o\'clock',
  };
}

function dayJumpQ(r: Rng, id: string): LabQuestion {
  const d0 = ri(r, 0, 6);
  const n = ri(r, 20, 200);
  const ans = WEEK[dayAfter(d0, n)];
  const o = anyOptions(r, ans, shuffle(r, WEEK), (x) => x, (x) => x);
  return {
    id, topic: 'time', band: 'B', meta: { kind: 'jump', d0, n }, optData: o.optData,
    text: `Today is ${WEEK[d0]}. What day of the week will it be in **${n} days**?`,
    opts: o.opts, ans: o.ans,
    hint: 'Every 7 days it is the same day again. Take away as many 7s as you can.',
    steps: [`${n} = 7 × ${Math.floor(n / 7)} + ${n % 7}.`, `After ${Math.floor(n / 7)} whole weeks it is ${WEEK[d0]} again.`, `${n % 7} more day${n % 7 === 1 ? '' : 's'}: **${ans}**.`],
    trick: 'Days repeat every 7: use the remainder',
  };
}

function midnightQ(r: Rng, id: string): LabQuestion {
  const start = toMin(ri(r, 21, 23), pick(r, [10, 25, 35, 40, 50]));
  const d = pick(r, [75, 90, 105, 125, 150, 165, 200]);
  const end = start + d;
  const o = timeOpts(r, end, [end + 60, end - 60, end + 40, start + d - 100, end - 10, end + 12 * 60]);
  return {
    id, topic: 'time', band: 'B', meta: { kind: 'mid', start, d }, optData: o.optData,
    text: `It is ${fmt(start)} on a digital clock. What will the clock show **${d} minutes** later?`,
    fig: digital(fmt(start), { label: `a clock showing ${fmt(start)}` }), opts: o.opts, ans: o.ans,
    hint: `${d} minutes is ${dur(d)}. After 23:59 the clock goes to 00:00.`,
    steps: [`${d} minutes = ${dur(d)}.`, `${fmt(start)} + ${dur(d)}: going past midnight, 24:00 becomes 00:00.`, `The clock shows **${fmt(end)}**.`],
    trick: 'Minutes into hours first',
  };
}

function monthQ(r: Rng, id: string): LabQuestion {
  const days = pick(r, [28, 29, 30, 31]);
  const first = ri(r, 0, 6);
  if (r() < 0.5) {
    const date = ri(r, 15, days);
    const ans = WEEK[(first + date - 1) % 7];
    const o = anyOptions(r, ans, shuffle(r, WEEK), (x) => x, (x) => x);
    return {
      id, topic: 'time', band: 'C', meta: { kind: 'date', first, date }, optData: o.optData,
      text: `The 1st of a month is a ${WEEK[first]}. What day of the week is the **${ordinal(date)}** of that month?`,
      opts: o.opts, ans: o.ans,
      hint: 'The 1st, 8th, 15th, 22nd and 29th are all the same day of the week.',
      steps: [`The 1st, 8th, 15th, 22nd and 29th are all ${WEEK[first]}s.`, `The ${ordinal(date)} is ${(date - 1) % 7} day${(date - 1) % 7 === 1 ? '' : 's'} after one of those.`, `So it is a **${ans}**.`],
      trick: 'Jump in sevens',
    };
  }
  const target = ri(r, 0, 6);
  const ans = weekdayCounts(days, first)[target];
  return {
    id, topic: 'time', band: 'C', meta: { kind: 'count', days, first, target },
    text: `A month has ${days} days and the 1st is a ${WEEK[first]}. How many **${WEEK[target]}s** are in that month?`,
    ...numOptions(r, ans, [3, 4, 5, 6, 7]),
    hint: `${days} days is 4 whole weeks${days > 28 ? ` and ${days - 28} more day${days - 28 > 1 ? 's' : ''}` : ''}.`,
    steps: [`4 whole weeks (28 days) contain every day exactly 4 times.`, days > 28 ? `The extra ${days - 28} day${days - 28 > 1 ? 's are' : ' is'} ${Array.from({ length: days - 28 }, (_, i) => WEEK[(first + i) % 7]).join(', ')}.` : 'There are no extra days.', `So there are **${ans}** ${WEEK[target]}s.`],
    trick: '4 weeks, then the extra days',
  };
}

function gainQ(r: Rng, id: string): LabQuestion {
  const g = pick(r, [2, 3, 4, 5, 6]);
  const s = ri(r, 7, 10);
  const hours = ri(r, 3, 8);
  const shows = toMin(s + hours, g * hours);
  const o = timeOpts(r, shows, [toMin(s + hours, 0), toMin(s + hours, g), toMin(s + hours, g * (hours - 1)), toMin(s + hours, -g * hours), toMin(s + hours, g * (hours + 1))]);
  return {
    id, topic: 'time', band: 'C', meta: { kind: 'gain', g, s, hours }, optData: o.optData,
    text: `Roo's clock gains ${g} minutes every hour. He sets it to the right time at ${fmt(toMin(s, 0))}. What does his clock show when the real time is ${fmt(toMin(s + hours, 0))}?`,
    opts: o.opts, ans: o.ans,
    hint: 'How many hours go by? Each one adds an extra few minutes.',
    steps: [`From ${fmt(toMin(s, 0))} to ${fmt(toMin(s + hours, 0))} is ${hours} hours.`, `It gains ${g} minutes each hour: ${hours} × ${g} = ${g * hours} minutes too fast.`, `It shows ${fmt(toMin(s + hours, 0))} + ${g * hours} min = **${fmt(shows)}**.`],
    trick: 'Count the hours, multiply the gain',
  };
}

// ---------- play ----------

function clockTool(host: HTMLElement, ctx: PlayCtx) {
  let start = toMin(9, 40), end = toMin(13, 15);
  const clocks = h('div', { class: 'lab-row lab-row--3' });
  const hop = h('div', { class: 'lab-pic lab-pic--hop' });
  const out = h('p', { class: 'lab-big' });
  const paint = () => {
    clear(clocks);
    clocks.append(
      h('figure', { class: 'lab-fig' }, h('div', { class: 'lab-pic', html: clockFace(Math.floor(start / 60), start % 60, { r: 80 }) }), h('figcaption', null, `Start ${fmt(start)}`)),
      h('figure', { class: 'lab-fig' }, h('div', { class: 'lab-pic', html: clockFace(Math.floor(end / 60) % 24, end % 60, { r: 80 }) }), h('figcaption', null, `End ${fmt(end)}`)));
    let e = end;
    if (e <= start) e += 1440;
    const d = e - start;
    // Hops: to the next o'clock, whole hours, the last minutes.
    const firstHop = Math.min(d, (60 - (start % 60)) % 60);
    const hours = Math.floor((d - firstHop) / 60);
    const last = d - firstHop - hours * 60;
    const hops = [firstHop ? { t: firstHop, label: `+${firstHop} min` } : null, hours ? { t: hours * 60, label: `+${hours} h` } : null, last ? { t: last, label: `+${last} min` } : null].filter(Boolean) as { t: number; label: string }[];
    const W = 640, x0 = 30, sc = (W - 60) / Math.max(d, 1);
    let x = x0;
    let body = `<line x1="${x0}" y1="110" x2="${W - 30}" y2="110" stroke="${INK}" stroke-width="4"/>`;
    let t = start;
    body += `<text x="${x0}" y="140" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="18">${fmt(t)}</text>`;
    hops.forEach((hp) => {
      const nx = x + hp.t * sc;
      body += `<path d="M${x.toFixed(1)} 108 Q ${((x + nx) / 2).toFixed(1)} ${Math.max(20, 108 - (nx - x) * 0.6).toFixed(1)} ${nx.toFixed(1)} 108" fill="none" stroke="#B26CF0" stroke-width="4"/><text x="${((x + nx) / 2).toFixed(1)}" y="${Math.max(16, 100 - (nx - x) * 0.3).toFixed(1)}" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="18" fill="#6B2FA8">${hp.label}</text>`;
      t += hp.t; x = nx;
      body += `<circle cx="${x.toFixed(1)}" cy="110" r="6" fill="${INK}"/><text x="${x.toFixed(1)}" y="140" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="18">${fmt(t)}</text>`;
    });
    hop.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 150" width="${W}" height="150" role="img" aria-label="time line from ${fmt(start)} to ${fmt(end)}">${body}</svg>`;
    out.textContent = `${fmt(start)} → ${fmt(end)} = ${dur(d)}`;
  };
  const sh = stepper('Start hour', Math.floor(start / 60), 0, 23, (v) => { start = v * 60 + (start % 60); ctx.touched(); paint(); });
  const sm = stepper('min', start % 60, 0, 55, (v) => { start = Math.floor(start / 60) * 60 + v; ctx.touched(); paint(); }, { step: 5 });
  const eh = stepper('End hour', Math.floor(end / 60), 0, 23, (v) => { end = v * 60 + (end % 60); ctx.touched(); paint(); });
  const em = stepper('min', end % 60, 0, 55, (v) => { end = Math.floor(end / 60) * 60 + v; ctx.touched(); paint(); }, { step: 5 });
  host.append(h('div', { class: 'btn-row' }, sh.el, sm.el), h('div', { class: 'btn-row', style: 'margin-top:10px' }, eh.el, em.el), clocks, out, hop,
    h('p', { class: 'lab-tip' }, 'Hop to the next o\'clock first, then whole hours, then the minutes that are left. No clock maths with 100s!'));
  paint();
}

function weekTool(host: HTMLElement, ctx: PlayCtx): () => void {
  let d0 = 0, n = 100;
  let timers: number[] = [];
  let pointer = 0;
  const wheel = h('div', { class: 'lab-pic' });
  const out = h('div');
  const note = say();
  const draw = (hl: number) => {
    const R = 120, c = 150;
    let body = '';
    WEEK.forEach((d, i) => {
      const a0 = (i / 7) * 2 * Math.PI - Math.PI / 2 - Math.PI / 7, a1 = a0 + (2 * Math.PI) / 7;
      const p = (a: number, rr: number) => `${(c + rr * Math.cos(a)).toFixed(1)} ${(c + rr * Math.sin(a)).toFixed(1)}`;
      body += `<path d="M${p(a0, 50)} L${p(a0, R)} A${R} ${R} 0 0 1 ${p(a1, R)} L${p(a1, 50)} A50 50 0 0 0 ${p(a0, 50)} Z" fill="${i === hl ? '#FFC93C' : i === d0 ? '#E9DBFF' : '#fff'}" stroke="${INK}" stroke-width="3"/>`;
      const am = (a0 + a1) / 2;
      body += `<text x="${(c + 86 * Math.cos(am)).toFixed(1)}" y="${(c + 86 * Math.sin(am)).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka" font-weight="700" font-size="17">${d.slice(0, 3)}</text>`;
    });
    body += `<circle cx="${c}" cy="${c}" r="44" fill="#B26CF0" stroke="${INK}" stroke-width="3"/><text x="${c}" y="${c + 1}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka" font-weight="700" font-size="22" fill="#fff">7</text>`;
    wheel.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300" role="img" aria-label="a week wheel; ${WEEK[hl]} is lit">${body}</svg>`;
  };
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const go = () => {
    ctx.touched(); stop();
    const q = Math.floor(n / 7), rem = n % 7;
    clear(out);
    out.append(h('p', { class: 'lab-big' }, `${n} = 7 × ${q} + ${rem}`), h('p', null, `${q} whole weeks bring you back to ${WEEK[d0]}. Then ${rem} more step${rem === 1 ? '' : 's'}.`));
    pointer = d0;
    draw(pointer);
    const step = reduced() ? 0 : 450;
    for (let i = 1; i <= rem; i++) timers.push(window.setTimeout(() => { pointer = (d0 + i) % 7; sfx.tick(); draw(pointer); }, step * i));
    timers.push(window.setTimeout(() => { note.set(`In ${n} days it will be ${WEEK[dayAfter(d0, n)]}.`, 'good'); }, step * rem + 10));
  };
  const daySeg = seg('Today is', WEEK.map((d, i) => [i, d.slice(0, 3)] as [number, string]), d0, (v) => { d0 = v; stop(); draw(d0); note.set(''); clear(out); });
  const ns = stepper('Days ahead', n, 0, 999, (v) => { n = v; });
  const bump = (k: number) => { n = Math.min(999, n + k); ns.set(n); };
  host.append(h('div', { class: 'field' }, h('span', { class: 'label' }, 'Today is'), daySeg.el),
    h('div', { class: 'btn-row' }, ns.el, btn('+7', () => bump(7), 'btn--small btn--white'), btn('+10', () => bump(10), 'btn--small btn--white'), btn('+100', () => bump(100), 'btn--small btn--white'), btn('Jump!', go, 'btn--good', { 'data-jump': '' })),
    h('div', { class: 'lab-row' }, panel(null, wheel), panel('How it works', out, note.el, h('p', { class: 'lab-tip' }, 'Every 7 days you land on the same day. So only the remainder after dividing by 7 matters.'))));
  draw(d0);
  return stop;
}

function monthTool(host: HTMLElement, ctx: PlayCtx) {
  let days = 31, first = 4;
  const cal = h('div');
  const counts = h('div');
  const paint = () => {
    clear(cal); clear(counts);
    const g = h('div', { class: 'cal-mini' }, WEEK.map((d) => h('b', null, d.slice(0, 2))));
    for (let i = 0; i < first; i++) g.append(h('span'));
    const c = weekdayCounts(days, first);
    for (let i = 1; i <= days; i++) g.append(h('span', { class: c[(first + i - 1) % 7] === 5 ? 'five' : '' }, String(i)));
    cal.append(g);
    counts.append(h('ul', { class: 'sum-chips' }, WEEK.map((d, i) => h('li', { class: `sum-chip ${c[i] === 5 ? 'sum-chip--ok' : ''}` }, h('b', null, d), `: ${c[i]} times`))));
  };
  const ds = seg('Days in the month', [[28, '28'], [29, '29'], [30, '30'], [31, '31']], days, (v) => { days = v; ctx.touched(); paint(); });
  const fs = seg('The 1st is a', WEEK.map((d, i) => [i, d.slice(0, 3)] as [number, string]), first, (v) => { first = v; ctx.touched(); paint(); });
  host.append(h('div', { class: 'field' }, h('span', { class: 'label' }, 'Days in the month'), ds.el), h('div', { class: 'field' }, h('span', { class: 'label' }, 'The 1st is a'), fs.el),
    h('div', { class: 'lab-row' }, panel('The month', cal), panel('How many of each day?', counts, h('p', { class: 'lab-tip' }, '28 days = exactly 4 weeks. Every extra day makes one day of the week appear 5 times.'))));
  paint();
}

export const clockLab: LabModule = {
  play: (host, ctx) => {
    let stop: void | (() => void);
    const area = h('div');
    const s = seg('Tool', [['clock', 'Time hops'], ['week', 'Day jumper'], ['month', 'Month maker']], 'clock', (v) => {
      if (typeof stop === 'function') stop();
      clear(area);
      stop = v === 'clock' ? clockTool(area, ctx) : v === 'week' ? weekTool(area, ctx) : monthTool(area, ctx);
    });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    stop = clockTool(area, ctx);
    return () => { if (typeof stop === 'function') stop(); };
  },
  challenge: (seed, level) => ({ kind: 'mc', q: clockQuestion(seed, level) }),
};
