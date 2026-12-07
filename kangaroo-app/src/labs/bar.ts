// Bar-Model & Balance Lab: draw word problems as bars, and find mystery
// weights on a balance scale.

import { bars } from '../bank/figs';
import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { mulberry32, NAMES, numOptions, pick, ri, shuffle, type Rng } from './util';
import { btn, clear, h, panel, pic, say, seg, sfx, stepper } from './widgets';

const INK = '#1F1646';

// ---------- pure ----------

export type BarKind = 'times' | 'more' | 'both';
/** The smaller amount, from the relationship and the total (or the difference for 'both'). */
export function solveBar(kind: BarKind, k: number, d: number, total: number): number | null {
  const v = kind === 'times' ? total / (k + 1) : kind === 'more' ? (total - d) / 2 : d / (k - 1);
  return Number.isInteger(v) && v > 0 ? v : null;
}

// ---------- drawing a balance ----------

export type Thing = 'circle' | 'square' | 'tri' | `w${number}` | 'box';

function thingSvg(t: Thing, x: number, y: number): string {
  if (t === 'circle') return `<circle cx="${x}" cy="${y - 13}" r="13" fill="#FF8A8E" stroke="${INK}" stroke-width="2.5"/>`;
  if (t === 'square') return `<rect x="${x - 12}" y="${y - 25}" width="24" height="24" fill="#7CC4FA" stroke="${INK}" stroke-width="2.5"/>`;
  if (t === 'tri') return `<polygon points="${x - 14},${y - 1} ${x + 14},${y - 1} ${x},${y - 26}" fill="#FFD966" stroke="${INK}" stroke-width="2.5"/>`;
  if (t === 'box') return `<rect x="${x - 16}" y="${y - 30}" width="32" height="29" rx="4" fill="#B9A2F7" stroke="${INK}" stroke-width="2.5"/><text x="${x}" y="${y - 15}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="20">?</text>`;
  const w = t.slice(1);
  return `<path d="M${x - 13} ${y - 1} L${x - 9} ${y - 24} H${x + 9} L${x + 13} ${y - 1} Z" fill="#C9C3DE" stroke="${INK}" stroke-width="2.5"/><text x="${x}" y="${y - 12}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="${w.length > 1 ? 13 : 16}">${w}</text>`;
}

/** A balance: tilt -1 = left side down, 0 = level, 1 = right side down. */
export function scaleSvg(left: Thing[], right: Thing[], tilt: -1 | 0 | 1 = 0, o: { label?: string; w?: number } = {}): string {
  const W = o.w ?? 340, cx = W / 2, beamY = 60, half = W / 2 - 60;
  const dy = tilt * 14;
  const leftPt = [cx - half, beamY - dy];
  const rightPt = [cx + half, beamY + dy];
  const pan = (px: number, py: number, items: Thing[]) => {
    const panY = py + 54;
    let s = `<line x1="${px}" y1="${py}" x2="${px - 44}" y2="${panY}" stroke="${INK}" stroke-width="2"/><line x1="${px}" y1="${py}" x2="${px + 44}" y2="${panY}" stroke="${INK}" stroke-width="2"/>`;
    s += `<path d="M${px - 54} ${panY} H${px + 54} L${px + 42} ${panY + 10} H${px - 42} Z" fill="#E8C28F" stroke="${INK}" stroke-width="2.5"/>`;
    const per = 4;
    items.forEach((t, i) => {
      const row = Math.floor(i / per), col = i % per, inRow = Math.min(per, items.length - row * per);
      s += thingSvg(t, px - ((inRow - 1) * 26) / 2 + col * 26, panY - row * 28);
    });
    return s;
  };
  let body = `<path d="M${cx - 34} 196 H${cx + 34} L${cx + 10} 176 H${cx - 10} Z" fill="#C9874A" stroke="${INK}" stroke-width="2.5"/><line x1="${cx}" y1="${beamY}" x2="${cx}" y2="178" stroke="${INK}" stroke-width="6"/>`;
  body += `<line x1="${leftPt[0]}" y1="${leftPt[1]}" x2="${rightPt[0]}" y2="${rightPt[1]}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><circle cx="${cx}" cy="${beamY}" r="7" fill="#FFC93C" stroke="${INK}" stroke-width="2.5"/>`;
  body += pan(leftPt[0], leftPt[1], left) + pan(rightPt[0], rightPt[1], right);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 200" width="${W}" height="200" role="img" aria-label="${o.label ?? 'a balance scale'}">${body}</svg>`;
}

// ---------- challenge ----------

export function barQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:bar:${seed}:${level}`;
  if (level === 3) return r() < 0.5 ? chainScale(r, id) : weightScale(r, id);
  const [a, b] = shuffle(r, NAMES).slice(0, 2);
  const item = pick(r, ['stickers', 'marbles', 'shells', 'cards', 'stamps']);
  const kind: BarKind = level === 1 ? pick(r, ['times', 'more'] as const) : pick(r, ['times', 'both'] as const);
  const small = ri(r, 3, level === 1 ? 12 : 20);
  const k = ri(r, 2, level === 1 ? 3 : 5);
  const d = kind === 'more' ? ri(r, 2, 15) : small * (k - 1);
  const big = kind === 'more' ? small + d : small * k;
  const total = small + big;
  const askBig = r() < 0.5;
  const ans = askBig ? big : small;
  const rows = kind === 'more'
    ? [{ label: a, parts: [{ w: 2, text: '?', fill: 'y' }, { w: 1.4, text: `${d}`, fill: 'o' }] }, { label: b, parts: [{ w: 2, text: '?', fill: 'y' }] }]
    : [{ label: a, parts: Array.from({ length: k }, () => ({ w: 1, text: '', fill: 'y' })) }, { label: b, parts: [{ w: 1, text: '', fill: 'y' }] }];
  const text = kind === 'times' ? `${a} has ${k} times as many ${item} as ${b}. Together they have ${total}. How many ${item} does **${askBig ? a : b}** have?`
    : kind === 'more' ? `${a} has ${d} more ${item} than ${b}. Together they have ${total}. How many ${item} does **${askBig ? a : b}** have?`
    : `${a} has ${k} times as many ${item} as ${b}. ${a} has ${d} more than ${b}. How many ${item} does **${askBig ? a : b}** have?`;
  const steps = kind === 'times'
    ? [`Draw ${b}'s amount as 1 box, and ${a}'s as ${k} boxes.`, `Together that is ${k + 1} equal boxes = ${total}, so 1 box = ${total} ÷ ${k + 1} = ${small}.`, askBig ? `${a} has ${k} boxes: ${k} × ${small} = **${big}**.` : `${b} has 1 box: **${small}**.`]
    : kind === 'more'
      ? [`Draw two equal bars, and add an extra piece of ${d} to ${a}'s.`, `Take the extra piece away: ${total} − ${d} = ${total - d} is two equal bars, so each is ${small}.`, askBig ? `${a} has ${small} + ${d} = **${big}**.` : `${b} has **${small}**.`]
      : [`${a} has ${k} boxes and ${b} has 1 box, so the difference is ${k - 1} boxes.`, `${k - 1} boxes = ${d}, so 1 box = ${d} ÷ ${k - 1} = ${small}.`, askBig ? `${a} has ${k} × ${small} = **${big}**.` : `${b} has **${small}**.`];
  const o = numOptions(r, ans, [askBig ? small : big, total / 2, Math.round(total / k), ans + k, total - d, d]);
  return {
    id, topic: 'words', band: level === 1 ? 'A' : 'B', meta: { kind, total, k, d, askBig },
    text, fig: bars(rows, { unit: 50, label: 'a bar model' }), ...o,
    hint: kind === 'more' ? 'Take away the extra part first, then share equally.' : `Draw ${b} as one box. How many boxes is ${a}?`,
    steps, trick: 'Draw the bars, find one box',
  };
}

function chainScale(r: Rng, id: string): LabQuestion {
  const m = ri(r, 2, 3), n = ri(r, 2, 4), k = ri(r, 2, 3);
  const ans = k * m * n;
  const fig = scaleSvg(['circle'], Array(m).fill('square'), 0, { w: 260, label: `1 circle balances ${m} squares` }) + ' ' + scaleSvg(['square'], Array(n).fill('tri'), 0, { w: 260, label: `1 square balances ${n} triangles` });
  const o = numOptions(r, ans, [m * n, k * (m + n), m + n, ans + n, k * m]);
  return {
    id, topic: 'words', band: 'C', meta: { kind: 'chain', m, n, k },
    text: `Both scales balance. How many triangles balance **${k} circles**?`,
    fig, ...o,
    hint: 'Swap each circle for squares first, then each square for triangles.',
    steps: [`1 circle = ${m} squares, so ${k} circles = ${k * m} squares.`, `1 square = ${n} triangles, so ${k * m} squares = ${k * m} × ${n} triangles.`, `That is **${ans}** triangles.`],
    trick: 'Swap things that weigh the same',
  };
}

function weightScale(r: Rng, id: string): LabQuestion {
  const c = ri(r, 3, 9), s = c + ri(r, 1, 6);
  const total = c * 2 + s;
  const ans = s;
  const fig = scaleSvg(['circle', 'circle', 'square'], [`w${total}` as Thing], 0, { label: `2 circles and a square balance ${total} kg` }) + ' ' + scaleSvg(['square'], ['circle', `w${s - c}` as Thing], 0, { label: `a square balances a circle and ${s - c} kg` });
  const o = numOptions(r, ans, [c, total - c, (total) / 3 | 0, s + c, s - c]);
  return {
    id, topic: 'words', band: 'C', meta: { kind: 'weights', c, s, total },
    text: `Both scales balance. Weights are in kilograms. How much does **one square** weigh?`,
    fig, ...o,
    hint: 'On the first scale, swap the square for what it balances on the second scale.',
    steps: [`The second scale says: square = circle + ${s - c} kg.`, `So the first scale is 3 circles + ${s - c} kg = ${total} kg, which makes 3 circles = ${total - (s - c)} kg and 1 circle = ${c} kg.`, `The square is ${c} + ${s - c} = **${s}** kg.`],
    trick: 'Swap things that weigh the same',
  };
}

// ---------- play ----------

function barTool(host: HTMLElement, ctx: PlayCtx) {
  let kind: BarKind = 'times';
  let k = 3, d = 6, total = 24;
  const fig = h('div', { class: 'lab-pic lab-pic--bars' });
  const story = h('p', { class: 'lab-story' });
  const steps = h('ol', { class: 'steps' });
  const controls = h('div', { class: 'btn-row' });
  let reveal = 0;
  const paint = () => {
    const small = solveBar(kind, k, d, total);
    const big = small == null ? null : kind === 'more' ? small + d : small * k;
    const rows = kind === 'more'
      ? [{ label: 'Sam', parts: [{ w: 2.4, text: reveal > 1 && small ? String(small) : '?', fill: 'y' }, { w: Math.min(3, 0.6 + d / 6), text: String(d), fill: 'o' }] }, { label: 'Lee', parts: [{ w: 2.4, text: reveal > 1 && small ? String(small) : '?', fill: 'y' }] }]
      : [{ label: 'Sam', parts: Array.from({ length: k }, () => ({ w: 1, text: reveal > 1 && small ? String(small) : '', fill: 'y' })) }, { label: 'Lee', parts: [{ w: 1, text: reveal > 1 && small ? String(small) : '', fill: 'y' }] }];
    fig.innerHTML = bars(rows, { unit: 54, label: 'bar model for the story' });
    story.textContent = kind === 'times' ? `Sam has ${k} times as many as Lee. Together they have ${total}.`
      : kind === 'more' ? `Sam has ${d} more than Lee. Together they have ${total}.` : `Sam has ${k} times as many as Lee. Sam has ${d} more than Lee.`;
    clear(steps);
    if (small == null) { steps.append(h('li', null, 'These numbers do not share out fairly. Change the total.')); return; }
    const lines = kind === 'times' ? [`Sam is ${k} boxes, Lee is 1 box: ${k + 1} boxes altogether.`, `${k + 1} boxes = ${total}, so 1 box = ${total} ÷ ${k + 1} = ${small}.`, `Lee has ${small}, Sam has ${big}.`]
      : kind === 'more' ? [`Take Sam's extra ${d} away: ${total} − ${d} = ${total - d}.`, `That is 2 equal bars: ${total - d} ÷ 2 = ${small}.`, `Lee has ${small}, Sam has ${small} + ${d} = ${big}.`]
        : [`The difference is ${k} − 1 = ${k - 1} boxes.`, `${k - 1} boxes = ${d}, so 1 box = ${d} ÷ ${k - 1} = ${small}.`, `Lee has ${small}, Sam has ${big}.`];
    lines.slice(0, reveal).forEach((l) => steps.append(h('li', { class: 'pop-in' }, l)));
    if (!reveal) steps.append(h('li', { class: 'steps__wait' }, 'Draw it in your head first, then press "Solve: next step".'));
  };
  const build = () => {
    clear(controls);
    reveal = 0;
    // Steps keep the numbers sharing out fairly.
    if (kind === 'times') { total = (k + 1) * Math.max(1, Math.round(total / (k + 1))); controls.append(stepper('Times as many', k, 2, 6, (v) => { k = v; build(); ctx.touched(); }).el, stepper('Together', total, k + 1, (k + 1) * 15, (v) => { total = v; reveal = 0; paint(); ctx.touched(); }, { step: k + 1 }).el); }
    else if (kind === 'more') { if ((total - d) % 2 || total <= d) total = d + 2 * Math.max(1, Math.round((total - d) / 2)); controls.append(stepper('More by', d, 1, 20, (v) => { d = v; build(); ctx.touched(); }).el, stepper('Together', total, d + 2, d + 60, (v) => { total = v; reveal = 0; paint(); ctx.touched(); }, { step: 2 }).el); }
    else { d = (k - 1) * Math.max(1, Math.round(d / (k - 1))); controls.append(stepper('Times as many', k, 2, 6, (v) => { k = v; build(); ctx.touched(); }).el, stepper('Difference', d, k - 1, (k - 1) * 15, (v) => { d = v; reveal = 0; paint(); ctx.touched(); }, { step: k - 1 }).el); }
    controls.append(btn('Solve: next step', () => { reveal = Math.min(3, reveal + 1); sfx.tap(); paint(); }, 'btn--good btn--small', { 'data-step': '' }));
    paint();
  };
  const kindSeg = seg('Story type', [['times', '"times as many"'], ['more', '"more than"'], ['both', 'times + difference']], kind, (v) => { kind = v; build(); });
  host.append(kindSeg.el, controls, h('div', { class: 'lab-row' }, panel('The story', story, fig), panel('Solve it', steps)),
    h('p', { class: 'lab-tip' }, 'Bar models turn words into boxes. Find what one box is worth and everything else follows.'));
  build();
}

function balanceTool(host: HTMLElement, ctx: PlayCtx) {
  let mystery = 1 + Math.floor(Math.random() * 20);
  let left: number[] = [];
  let right: number[] = [];
  let side: 'left' | 'right' = 'right';
  const fig = h('div', { class: 'lab-pic lab-pic--scale' });
  const note = say();
  const paint = () => {
    const L = mystery + left.reduce((a, b) => a + b, 0), R = right.reduce((a, b) => a + b, 0);
    const tilt: -1 | 0 | 1 = L > R ? -1 : L < R ? 1 : 0;
    fig.innerHTML = scaleSvg(['box', ...left.map((w) => `w${w}` as Thing)], right.map((w) => `w${w}` as Thing), tilt, { w: 420, label: `the mystery box${left.length ? ' and weights' : ''} on the left, ${right.length} weights on the right` });
    if (!right.length && !left.length) note.set('Tap weights to put them on the scale. Can you make it level?');
    else if (tilt === 0) { note.set(`Level! So the box weighs ${R - (L - mystery)} kg.`, 'good'); sfx.correct(); }
    else note.set(tilt === -1 ? 'The left side is heavier: add more on the right (or take some off the left).' : 'The right side is heavier.', 'info');
  };
  const add = (w: number) => { ctx.touched(); (side === 'left' ? left : right).push(w); if (left.length + right.length > 14) (side === 'left' ? left : right).pop(); sfx.tap(); paint(); };
  const sideSeg = seg('Put weights on', [['right', 'Right pan'], ['left', 'Left pan (with the box)']], side, (v) => { side = v; });
  host.append(
    h('div', { class: 'btn-row' }, sideSeg.el),
    h('div', { class: 'btn-row' }, [1, 2, 5, 10].map((w) => btn(`+ ${w} kg`, () => add(w), 'btn--small btn--white', { 'data-weight': String(w) })),
      btn('Take off the last one', () => { (side === 'left' ? left : right).pop(); paint(); }, 'btn--small btn--white'),
      btn('New mystery box', () => { mystery = 1 + Math.floor(Math.random() * 20); left = []; right = []; paint(); }, 'btn--small btn--white')),
    fig, note.el,
    h('p', { class: 'lab-tip' }, 'A balance is like an = sign. Taking the same weight off both sides keeps it level.'));
  paint();
}

export const barLab: LabModule = {
  play: (host, ctx) => {
    const area = h('div');
    const s = seg('Tool', [['bar', 'Bar models'], ['scale', 'Balance scale']], 'bar', (v) => { clear(area); v === 'bar' ? barTool(area, ctx) : balanceTool(area, ctx); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    barTool(area, ctx);
  },
  challenge: (seed, level) => ({ kind: 'mc', q: barQuestion(seed, level) }),
};

export { pic };
