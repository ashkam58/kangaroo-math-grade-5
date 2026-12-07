// Counting Lab: street paths that add themselves up, outfit trees, and handshakes.

import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { mulberry32, numOptions, pick, ri, type Rng } from './util';
import { btn, clear, h, panel, reduced, say, seg, sfx, stepper } from './widgets';

const INK = '#1F1646';

// ---------- pure ----------

/** Routes from the top-left corner to every corner, moving only right or down. */
export function pathCounts(w: number, hh: number, blocked: Set<string>): number[][] {
  const c: number[][] = Array.from({ length: hh + 1 }, () => Array(w + 1).fill(0));
  for (let i = 0; i <= hh; i++) for (let j = 0; j <= w; j++) {
    if (blocked.has(`${i},${j}`)) { c[i][j] = 0; continue; }
    if (i === 0 && j === 0) { c[i][j] = 1; continue; }
    c[i][j] = (i > 0 ? c[i - 1][j] : 0) + (j > 0 ? c[i][j - 1] : 0);
  }
  return c;
}

export const handshakes = (n: number) => (n * (n - 1)) / 2;

/** Numbers made from distinct digits (no leading zero), optionally even only. */
export function countNumbers(digits: number[], len: number, even: boolean): number {
  let n = 0;
  const go = (used: number[], acc: number[]) => {
    if (acc.length === len) { if (!even || acc[len - 1] % 2 === 0) n++; return; }
    digits.forEach((d, i) => { if (used.includes(i) || (acc.length === 0 && d === 0)) return; go([...used, i], [...acc, d]); });
  };
  go([], []);
  return n;
}

export function streetsSvg(w: number, hh: number, blocked: [number, number][], o: { cell?: number; label?: string } = {}): string {
  const c = o.cell ?? 56, pad = 26;
  let body = '';
  for (let i = 0; i <= hh; i++) body += `<line x1="${pad}" y1="${pad + i * c}" x2="${pad + w * c}" y2="${pad + i * c}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  for (let j = 0; j <= w; j++) body += `<line x1="${pad + j * c}" y1="${pad}" x2="${pad + j * c}" y2="${pad + hh * c}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
  for (const [i, j] of blocked) {
    const x = pad + j * c, y = pad + i * c;
    body += `<circle cx="${x}" cy="${y}" r="13" fill="#FF8A8E" stroke="${INK}" stroke-width="2.5"/><path d="M${x - 6} ${y - 6} L${x + 6} ${y + 6} M${x + 6} ${y - 6} L${x - 6} ${y + 6}" stroke="${INK}" stroke-width="3.5"/>`;
  }
  const dot = (x: number, y: number, t: string, f: string) => `<circle cx="${x}" cy="${y}" r="16" fill="${f}" stroke="${INK}" stroke-width="3"/><text x="${x}" y="${y + 1}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka, sans-serif" font-weight="700" font-size="18" fill="${INK}">${t}</text>`;
  body += dot(pad, pad, 'S', '#7ADBA0') + dot(pad + w * c, pad + hh * c, 'E', '#FFD966');
  const W = w * c + pad * 2, H = hh * c + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${o.label ?? `a grid of streets ${w} blocks wide and ${hh} blocks tall`}">${body}</svg>`;
}

// ---------- challenge ----------

export function countingQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:counting:${seed}:${level}`;
  if (level === 1) return r() < 0.5 ? outfitQ(r, id) : twoDigitQ(r, id);
  if (level === 2) return r() < 0.6 ? pathQ(r, id, false) : handshakeQ(r, id);
  return r() < 0.6 ? pathQ(r, id, true) : evenNumbersQ(r, id);
}

function outfitQ(r: Rng, id: string): LabQuestion {
  const a = ri(r, 2, 5), b = ri(r, 2, 4), c = r() < 0.4 ? ri(r, 2, 3) : 0;
  const ans = a * b * (c || 1);
  const o = numOptions(r, ans, [a + b + c, a * b + c, a + b, ans + a, ans * 2]);
  return {
    id, topic: 'counting', band: 'A', meta: { kind: 'outfit', a, b, c },
    text: `Ana has ${a} T-shirts and ${b} pairs of shorts${c ? ` and ${c} caps` : ''}. An outfit is one T-shirt, one pair of shorts${c ? ' and one cap' : ''}. How many different outfits can she make?`,
    ...o,
    hint: 'For each T-shirt, how many choices of shorts are there?',
    steps: [`Each of the ${a} T-shirts goes with each of the ${b} pairs of shorts: ${a} × ${b} = ${a * b}.`, c ? `Each of those goes with each of the ${c} caps: ${a * b} × ${c} = **${ans}**.` : `So there are **${ans}** outfits.`],
    trick: 'Choices multiply',
  };
}

function twoDigitQ(r: Rng, id: string): LabQuestion {
  const n = ri(r, 3, 5);
  const digits = Array.from({ length: n }, (_, i) => i + 1 + (i >= 2 ? ri(r, 0, 1) * 2 : 0)).filter((d, i, a) => a.indexOf(d) === i);
  const ans = countNumbers(digits, 2, false);
  const o = numOptions(r, ans, [digits.length * digits.length, digits.length * 2, ans / 2, ans + 2, digits.length]);
  return {
    id, topic: 'counting', band: 'A', meta: { kind: 'twodigit', digits },
    text: `How many different 2-digit numbers can you make with the cards ${digits.join(', ')}, using each card at most once?`,
    ...o,
    hint: 'Choose the tens digit first. How many cards are left for the ones digit?',
    steps: [`The tens digit can be any of the ${digits.length} cards.`, `The ones digit can be any of the ${digits.length - 1} cards left.`, `${digits.length} × ${digits.length - 1} = **${ans}**.`],
    trick: 'Choices multiply',
  };
}

function pathQ(r: Rng, id: string, withBlock: boolean): LabQuestion {
  const w = withBlock ? ri(r, 3, 4) : ri(r, 2, 3), hh = withBlock ? 3 : ri(r, 2, 3);
  const blocked: [number, number][] = [];
  if (withBlock) {
    for (;;) {
      const b: [number, number] = [ri(r, 1, hh - 1), ri(r, 1, w - 1)];
      blocked.splice(0, 1, b);
      if (pathCounts(w, hh, new Set([b.join(',')]))[hh][w] > 0) break;
    }
  }
  const counts = pathCounts(w, hh, new Set(blocked.map((b) => b.join(','))));
  const ans = counts[hh][w];
  const full = pathCounts(w, hh, new Set())[hh][w];
  const o = numOptions(r, ans, [full, w * hh, w + hh, ans + 2, ans - 2, full - 1, 2 * (w + hh)]);
  return {
    id, topic: 'counting', band: withBlock ? 'C' : 'B', meta: { kind: 'paths', w, hh, blocked },
    text: `Roo walks along the streets from S to E, always going **right or down**.${withBlock ? ' The crossing marked ✗ is closed.' : ''} How many different routes can Roo take?`,
    fig: streetsSvg(w, hh, blocked),
    ...o,
    hint: 'Write a number at every crossing: the number of ways to get there. Each crossing adds the numbers from the left and from above.',
    steps: ['Every crossing on the top edge and the left edge can only be reached one way: write 1.', `Every other crossing gets the number from its left plus the number from above${withBlock ? ' (the closed crossing gets 0)' : ''}.`, `Keep adding until you reach E: **${ans}** routes.`],
    trick: 'Add the ways in, crossing by crossing',
  };
}

function handshakeQ(r: Rng, id: string): LabQuestion {
  const n = ri(r, 5, 9);
  const ans = handshakes(n);
  const o = numOptions(r, ans, [n * (n - 1), n * n, n, ans + n, ans - 1]);
  return {
    id, topic: 'counting', band: 'B', meta: { kind: 'hand', n },
    text: `${n} friends meet and every friend shakes hands with every other friend exactly once. How many handshakes are there?`,
    ...o,
    hint: 'The first friend shakes hands with everyone else. The next one has one fewer new person to meet …',
    steps: [`The first friend shakes ${n - 1} hands, the next ${n - 2} new hands, and so on down to 1.`, `${Array.from({ length: n - 1 }, (_, i) => n - 1 - i).join(' + ')} = **${ans}**.`, `Or: each of the ${n} friends shakes ${n - 1} hands, but that counts every handshake twice: ${n} × ${n - 1} ÷ 2 = ${ans}.`],
    trick: 'Count, then fix the double count',
  };
}

function evenNumbersQ(r: Rng, id: string): LabQuestion {
  const digits = pick(r, [[0, 1, 2, 3], [1, 2, 3, 4], [0, 2, 5, 7], [1, 3, 4, 6], [0, 1, 2, 3, 4].slice(0, 4)]);
  const ans = countNumbers(digits, 3, true);
  const all = countNumbers(digits, 3, false);
  const o = numOptions(r, ans, [all, all / 2, ans + 2, ans - 2, 12, 6]);
  return {
    id, topic: 'counting', band: 'C', meta: { kind: 'even3', digits },
    text: `How many different **even** 3-digit numbers can you make with the cards ${digits.join(', ')}, using each card at most once?`,
    ...o,
    hint: digits.includes(0) ? 'Start with the last digit (it must be even). Be careful: 0 cannot go first.' : 'Start with the last digit: it must be even.',
    steps: ['Choose the ones digit first: it has to be even.', digits.includes(0) ? 'Split into two cases: the number ends in 0, or it ends in another even digit (then 0 cannot be the first digit).' : 'Then the hundreds digit can be any card left, and the tens digit any card left after that.', `Adding the cases up gives **${ans}** numbers.`],
    trick: 'Do the fussy place first',
  };
}

// ---------- play ----------

function pathTool(host: HTMLElement, ctx: PlayCtx): () => void {
  let w = 4, hh = 3;
  let blocked = new Set<string>();
  let shown: number[][] | null = null;
  let timers: number[] = [];
  const board = h('div', { class: 'streets' });
  const note = say();
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const draw = (upto = Infinity) => {
    clear(board);
    const W = w * 80 + 52, H = hh * 80 + 52;
    board.style.width = `min(100%, ${Math.round(W * 1.35)}px)`;
    board.style.aspectRatio = `${W} / ${H}`;
    board.innerHTML = streetsSvg(w, hh, [], { cell: 80 }).replace(/<circle[^>]*\/><text[^>]*>[SE]<\/text>/g, '');
    for (let i = 0; i <= hh; i++) for (let j = 0; j <= w; j++) {
      const key = `${i},${j}`;
      const isEnd = (i === 0 && j === 0) || (i === hh && j === w);
      const v = shown && i + j <= upto ? shown[i][j] : null;
      const b = h('button', {
        type: 'button', class: `corner ${blocked.has(key) ? 'corner--blocked' : ''} ${isEnd ? 'corner--end' : ''} ${i === hh && j === w && v != null ? 'corner--goal' : ''}`,
        style: { left: `${((26 + j * 80) / W) * 100}%`, top: `${((26 + i * 80) / H) * 100}%` },
        'aria-label': `crossing row ${i + 1}, column ${j + 1}${blocked.has(key) ? ', closed' : ''}${v != null ? `, ${v} routes` : ''}`,
        disabled: isEnd,
        onclick: () => { ctx.touched(); stop(); if (blocked.has(key)) blocked.delete(key); else blocked.add(key); shown = null; sfx.tap(); draw(); note.set('Press "Fill in the numbers" to count the routes.'); },
      }, blocked.has(key) ? '✗' : v != null ? String(v) : i === 0 && j === 0 ? 'S' : i === hh && j === w ? 'E' : '');
      board.append(b);
    }
  };
  const fill = () => {
    ctx.touched(); stop();
    shown = pathCounts(w, hh, blocked);
    const total = shown[hh][w];
    const step = reduced() ? 0 : 420;
    for (let d = 0; d <= w + hh; d++) timers.push(window.setTimeout(() => { draw(d); sfx.tick(); if (d === w + hh) { note.set(`${total} different routes from S to E.`, 'good'); sfx.correct(); } }, step * d));
  };
  const ws = stepper('Blocks wide', w, 1, 6, (v) => { w = v; blocked = new Set(); shown = null; stop(); draw(); });
  const hs = stepper('Blocks tall', hh, 1, 5, (v) => { hh = v; blocked = new Set(); shown = null; stop(); draw(); });
  host.append(h('div', { class: 'btn-row' }, ws.el, hs.el, btn('Fill in the numbers', fill, 'btn--good', { 'data-fill': '' }), btn('Clear', () => { stop(); shown = null; blocked = new Set(); draw(); note.set(''); }, 'btn--small btn--white')),
    h('p', { class: 'lab-tip' }, 'Roo walks from S to E, only right or down. Tap a crossing to close it (✗).'),
    board, note.el,
    h('p', { class: 'lab-tip' }, 'Every crossing = the number from the left + the number from above. Close a crossing and watch the numbers change.'));
  draw();
  return stop;
}

function outfitTool(host: HTMLElement, ctx: PlayCtx) {
  let a = 3, b = 2, c = 0;
  const pic_ = h('div', { class: 'lab-pic lab-pic--tree' });
  const out = h('p', { class: 'lab-big' });
  const SH = ['#FF8A8E', '#7CC4FA', '#FFD966', '#7ADBA0'];
  const draw = () => {
    const leaves = a * b * Math.max(1, c);
    const W = 520, rowH = 26, H = Math.max(120, leaves * rowH + 30);
    let body = '';
    const x0 = 30, x1 = 170, x2 = 320, x3 = 470;
    const yLeaf = (k: number) => 20 + k * rowH + rowH / 2;
    let k = 0;
    const rootY = H / 2;
    for (let i = 0; i < a; i++) {
      const per = b * Math.max(1, c);
      const yA = yLeaf(i * per) + ((per - 1) * rowH) / 2;
      body += `<line x1="${x0}" y1="${rootY}" x2="${x1}" y2="${yA}" stroke="${INK}" stroke-width="2"/>`;
      for (let j = 0; j < b; j++) {
        const per2 = Math.max(1, c);
        const yB = yLeaf(i * per + j * per2) + ((per2 - 1) * rowH) / 2;
        body += `<line x1="${x1}" y1="${yA}" x2="${x2}" y2="${yB}" stroke="${INK}" stroke-width="2"/>`;
        if (c) for (let m = 0; m < c; m++) { const yC = yLeaf(k); body += `<line x1="${x2}" y1="${yB}" x2="${x3}" y2="${yC}" stroke="${INK}" stroke-width="2"/><polygon points="${x3 - 9},${yC + 7} ${x3 + 9},${yC + 7} ${x3},${yC - 8}" fill="#B9A2F7" stroke="${INK}" stroke-width="2"/>`; k++; }
        else k++;
        body += `<rect x="${x2 - 11}" y="${yB - 9}" width="22" height="18" rx="4" fill="#C9C3DE" stroke="${INK}" stroke-width="2"/><text x="${x2}" y="${yB + 1}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka" font-size="13" font-weight="700">${j + 1}</text>`;
      }
      body += `<circle cx="${x1}" cy="${yA}" r="12" fill="${SH[i]}" stroke="${INK}" stroke-width="2"/>`;
    }
    body += `<circle cx="${x0}" cy="${rootY}" r="9" fill="${INK}"/>`;
    pic_.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="a tree diagram with ${leaves} outfits">${body}</svg>`;
    out.textContent = `${a} × ${b}${c ? ` × ${c}` : ''} = ${leaves} outfits`;
  };
  const as = stepper('T-shirts', a, 1, 4, (v) => { a = v; ctx.touched(); draw(); });
  const bs = stepper('Shorts', b, 1, 3, (v) => { b = v; ctx.touched(); draw(); });
  const cs = stepper('Caps', c, 0, 3, (v) => { c = v; ctx.touched(); draw(); });
  host.append(h('div', { class: 'btn-row' }, as.el, bs.el, cs.el), out,
    h('div', { class: 'lab-row' }, panel('Tree diagram', pic_), panel('Why multiply?', h('p', null, 'Each branch splits into the same number of branches. Count the ends of the branches: that is the number of outfits.'), h('p', null, 'Colours are T-shirts, grey boxes are shorts, purple triangles are caps.'))));
  draw();
}

function handshakeTool(host: HTMLElement, ctx: PlayCtx) {
  let n = 5;
  const pic_ = h('div', { class: 'lab-pic' });
  const out = h('p', { class: 'lab-big' });
  const sum = h('p');
  const draw = () => {
    const R = 120, c = 150;
    const pts = Array.from({ length: n }, (_, i) => [c + R * Math.cos(-Math.PI / 2 + (i / n) * 2 * Math.PI), c + R * Math.sin(-Math.PI / 2 + (i / n) * 2 * Math.PI)]);
    let body = '';
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) body += `<line x1="${pts[i][0].toFixed(1)}" y1="${pts[i][1].toFixed(1)}" x2="${pts[j][0].toFixed(1)}" y2="${pts[j][1].toFixed(1)}" stroke="#8E6CF0" stroke-width="2.5"/>`;
    pts.forEach(([x, y], i) => { body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="#FFD966" stroke="${INK}" stroke-width="3"/><text x="${x.toFixed(1)}" y="${(y + 1).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="Fredoka" font-weight="700" font-size="16">${i + 1}</text>`; });
    pic_.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300" role="img" aria-label="${n} people with a line for every handshake">${body}</svg>`;
    out.textContent = `${handshakes(n)} handshakes`;
    sum.textContent = `${Array.from({ length: n - 1 }, (_, i) => n - 1 - i).join(' + ') || '0'} = ${handshakes(n)}   ·   or ${n} × ${n - 1} ÷ 2 = ${handshakes(n)}`;
  };
  const ns = stepper('People', n, 2, 10, (v) => { n = v; ctx.touched(); draw(); });
  host.append(h('div', { class: 'btn-row' }, ns.el), h('div', { class: 'lab-row' }, panel(null, pic_), panel('Every line is one handshake', out, sum, h('p', { class: 'lab-tip' }, 'Each person shakes hands with everyone else, but every handshake has two people: so halve it.'))));
  draw();
}

export const countingLab: LabModule = {
  play: (host, ctx) => {
    let stop: void | (() => void);
    const area = h('div');
    const s = seg('Tool', [['paths', 'Street paths'], ['tree', 'Outfit tree'], ['hands', 'Handshakes']], 'paths', (v) => {
      if (typeof stop === 'function') stop();
      clear(area);
      stop = v === 'paths' ? pathTool(area, ctx) : v === 'tree' ? outfitTool(area, ctx) : handshakeTool(area, ctx);
    });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    stop = pathTool(area, ctx);
    return () => { if (typeof stop === 'function') stop(); };
  },
  challenge: (seed, level) => ({ kind: 'mc', q: countingQuestion(seed, level) }),
};
