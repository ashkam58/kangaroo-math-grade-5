// Gears Lab: build a chain or a ring of gears, turn gear A, and watch each
// gear's direction and number of turns. Odd rings jam!

import type { LabModule, LabQuestion, Level, PlayCtx } from './types';
import { anyOptions, mulberry32, numOptions, pick, ri, shuffle, type Rng , last} from './util';
import { animate, btn, clear, h, panel, reduced, say, seg, sfx, stepper } from './widgets';

const INK = '#1F1646';
const FILLS = ['#E8C28F', '#9EE6EE', '#FFD966', '#B9A2F7', '#7ADBA0', '#FF8A8E', '#FFB070'];
const L = 'ABCDEFG';

// ---------- pure ----------

/** In a chain, neighbours turn opposite ways: gear i turns like gear 0 when i is even. */
export const sameAsFirst = (i: number) => i % 2 === 0;
/** Turns of gear i while gear 0 turns once: teeth0 / teeth_i (the gears in between do not matter). */
export const turnsOf = (teeth: number[], i: number) => teeth[0] / teeth[i];
/** A closed ring of gears can only turn if it has an even number of gears. */
export const ringTurns = (n: number) => n % 2 === 0;

export function radius(teeth: number) { return 12 + teeth * 1.5; }

export function gearShape(teeth: number, fill: string): string {
  const ro = radius(teeth), ri_ = ro - Math.min(9, ro * 0.22);
  const pts: string[] = [];
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const rr = i % 4 === 1 || i % 4 === 2 ? ro : ri_;
    pts.push(`${(rr * Math.cos(a)).toFixed(1)},${(rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<circle r="${Math.max(4, ro * 0.16).toFixed(1)}" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` +
    `<circle cx="0" cy="${(-ro * 0.55).toFixed(1)}" r="${Math.max(4, ro * 0.1).toFixed(1)}" fill="#D2337C"/>`;
}

export function chainLayout(teeth: number[]): { x: number; y: number; r: number }[] {
  const rs = teeth.map(radius);
  const H = Math.max(...rs) * 2 + 40;
  let x = rs[0] + 14;
  return rs.map((r, i) => {
    if (i > 0) x += rs[i - 1] + r - 5;
    // A gentle zig-zag keeps long chains from getting too wide.
    return { x, y: H / 2 + (teeth.length > 4 ? (i % 2 ? 14 : -14) : 0), r };
  });
}

export function chainSvg(teeth: number[], o: { labels?: boolean; arrow?: boolean; angles?: number[]; label?: string } = {}): string {
  const pos = chainLayout(teeth);
  const W = last(pos).x + last(pos).r + 14;
  const H = Math.max(...pos.map((p) => p.r)) * 2 + 70;
  let body = '';
  pos.forEach((p, i) => {
    body += `<g transform="translate(${p.x.toFixed(1)},${(p.y + 14).toFixed(1)}) rotate(${(o.angles?.[i] ?? 0).toFixed(2)})" data-gear="${i}">${gearShape(teeth[i], FILLS[i % FILLS.length])}</g>`;
  });
  if (o.labels !== false) pos.forEach((p, i) => {
    body += `<text x="${p.x.toFixed(1)}" y="${(p.y + 14 + p.r + 22).toFixed(1)}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="22" fill="${INK}">${L[i]}${o.labels === undefined ? '' : ''}</text>`;
  });
  if (o.arrow) {
    const p = pos[0];
    const r = p.r + 10, cx = p.x, cy = p.y + 14;
    body += `<path d="M${(cx - r * 0.8).toFixed(1)} ${(cy - r * 0.6).toFixed(1)} A ${r} ${r} 0 0 1 ${(cx + r * 0.6).toFixed(1)} ${(cy - r * 0.8).toFixed(1)}" fill="none" stroke="#D2337C" stroke-width="5" stroke-linecap="round"/>` +
      `<polygon points="${(cx + r * 0.6 + 9).toFixed(1)},${(cy - r * 0.8 + 3).toFixed(1)} ${(cx + r * 0.6 - 4).toFixed(1)},${(cy - r * 0.8 - 8).toFixed(1)} ${(cx + r * 0.6 - 3).toFixed(1)},${(cy - r * 0.8 + 9).toFixed(1)}" fill="#D2337C"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="${W.toFixed(0)}" height="${H.toFixed(0)}" role="img" aria-label="${o.label ?? `a chain of ${teeth.length} gears`}">${body}</svg>`;
}

export function ringLayout(n: number, teeth: number): { x: number; y: number; r: number }[] {
  const r = radius(teeth);
  const R = (2 * r - 5) / (2 * Math.sin(Math.PI / n));
  const c = R + r + 16;
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { x: c + R * Math.cos(a), y: c + R * Math.sin(a), r };
  });
}

// ---------- challenge ----------

const listLetters = (xs: string[]) => xs.length === 0 ? 'none of them' : xs.length === 1 ? `only ${xs[0]}` : `${xs.slice(0, -1).join(', ')} and ${last(xs)}`;

export function gearQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:gears:${seed}:${level}`;
  if (level === 1) return sameWayQuestion(r, id);
  if (level === 2) return idlerQuestion(r, id);
  return dirTurnsQuestion(r, id);
}

function sameWayQuestion(r: Rng, id: string): LabQuestion {
  const n = ri(r, 5, 7);
  const teeth = Array.from({ length: n }, () => pick(r, [10, 12, 14, 16]));
  const answer = Array.from({ length: n }, (_, i) => i).filter((i) => i > 0 && sameAsFirst(i)).map((i) => L[i]);
  const others = Array.from({ length: n - 1 }, (_, i) => L[i + 1]);
  const odd = others.filter((x) => !answer.includes(x));
  const cands: string[][] = [odd, others, answer.slice(0, -1), [...answer, odd[0]], answer.slice(1), [last(odd)], [answer[0]], [...odd.slice(0, 1), ...answer.slice(1)]];
  const o = anyOptions(r, answer, cands.filter((c) => c.length), (x) => x.join(''), listLetters);
  return {
    id, topic: 'gears', band: 'A', meta: { kind: 'same', n }, optData: o.optData,
    text: 'Gear A turns clockwise (the arrow). **Which other gears turn clockwise too?**',
    fig: chainSvg(teeth, { arrow: true, label: `a chain of ${n} gears, A to ${L[n - 1]}, with an arrow on A` }),
    opts: o.opts, ans: o.ans,
    hint: 'Touching gears always turn opposite ways.',
    steps: ['Two gears that touch turn in opposite directions.', 'So the directions go: clockwise, anticlockwise, clockwise, anticlockwise …', `Every second gear turns like A: **${listLetters(answer)}**.`],
    trick: 'Neighbours turn opposite ways',
  };
}

function idlerQuestion(r: Rng, id: string): LabQuestion {
  const tC = pick(r, [6, 8, 10, 12]);
  const k = ri(r, 2, 4);
  const tA = tC * k;
  let tB = pick(r, [9, 14, 15, 18, 20, 21]);
  if (tB === tA || tB === tC) tB += 1;
  const times = ri(r, 2, 3);
  const ans = times * k;
  const wrongB = (times * tA) / tB;
  const o = numOptions(r, ans, [times * tB / tC, k, times + k, Number.isInteger(wrongB) ? wrongB : ans + times, ans * 2]);
  return {
    id, topic: 'gears', band: 'B', meta: { kind: 'idler', tA, tB, tC, times },
    text: `Gear A has ${tA} teeth, gear B has ${tB} teeth and gear C has ${tC} teeth. Gear A turns ${times} full times. **How many full turns does gear C make?**`,
    fig: chainSvg([tA, tB, tC], { label: `gears A with ${tA} teeth, B with ${tB} teeth, C with ${tC} teeth` }),
    ...o,
    hint: 'Count teeth: how many teeth of A go past? The middle gear just passes them along.',
    steps: [`When A turns ${times} times, ${times} × ${tA} = ${times * tA} teeth go past.`, 'Gear B passes every tooth along to C, whatever its size.', `C has ${tC} teeth, so it turns ${times * tA} ÷ ${tC} = **${ans}** times.`],
    trick: 'Count teeth; the middle gear does not matter',
  };
}

function dirTurnsQuestion(r: Rng, id: string): LabQuestion {
  const n = pick(r, [3, 4]);
  const tLast = pick(r, [8, 10, 12]);
  const k = pick(r, [2, 3]);
  const tA = tLast * k;
  const mids = Array.from({ length: n - 2 }, () => pick(r, [14, 16, 18, 20]));
  const teeth = [tA, ...mids, tLast];
  const cw = sameAsFirst(n - 1);
  const say_ = (t: string, c: boolean) => `${t} ${c ? 'clockwise' : 'anticlockwise'}`;
  const answer = say_(`${k} turns`, cw);
  const cands = [say_(`${k} turns`, !cw), say_(`1/${k} of a turn`, cw), say_(`1/${k} of a turn`, !cw), say_(`${k + 1} turns`, cw), say_('1 turn', cw), say_(`${n} turns`, !cw)];
  const o = anyOptions(r, answer, shuffle(r, cands), (x) => x, (x) => x.replace(/1\/(\d)/, '{1/$1}'));
  return {
    id, topic: 'gears', band: 'C', meta: { kind: 'dirturns', teeth }, optData: o.optData,
    text: `Gear A has ${tA} teeth and the last gear, ${L[n - 1]}, has ${tLast} teeth. Gear A turns **once clockwise**. How does gear ${L[n - 1]} turn?`,
    fig: chainSvg(teeth, { arrow: true, label: `a chain of ${n} gears` }),
    opts: o.opts, ans: o.ans,
    hint: 'Two questions: which way (count the gears), and how many turns (count the teeth).',
    steps: [`Direction: A ↻, B ↺${n > 2 ? ', C ↻' : ''}${n > 3 ? ', D ↺' : ''}. So ${L[n - 1]} turns ${cw ? 'clockwise' : 'anticlockwise'}.`, `Turns: ${tA} teeth of A go past, and ${L[n - 1]} has ${tLast}, so it turns ${tA} ÷ ${tLast} = ${k} times.`, `Answer: **${answer}**.`],
    trick: 'Direction from counting gears, turns from counting teeth',
  };
}

// ---------- play ----------

function chainTool(host: HTMLElement, ctx: PlayCtx): () => void {
  let teeth = [24, 12, 16, 8];
  let sel = 0;
  let angle = 0;
  let stopAnim: (() => void) | null = null;
  const pic_ = h('div', { class: 'lab-pic lab-pic--gears' });
  const table = h('table', { class: 'lab-table' });
  const note = say();
  const selSeg = h('div');
  const teethStep = stepper('Teeth', teeth[0], 6, 36, (v) => { teeth[sel] = v; ctx.touched(); reset(); }, { step: 2 });
  const countStep = stepper('Number of gears', teeth.length, 2, 6, (v) => {
    ctx.touched();
    while (teeth.length < v) teeth.push(pick(Math.random, [10, 12, 14, 16, 20]));
    teeth = teeth.slice(0, v);
    sel = Math.min(sel, v - 1);
    reset();
  });
  const draw = () => {
    pic_.innerHTML = chainSvg(teeth, { angles: teeth.map((_, i) => (sameAsFirst(i) ? 1 : -1) * angle * turnsOf(teeth, i)), label: `a chain of ${teeth.length} gears` });
  };
  const paintTable = () => {
    clear(table);
    table.append(h('thead', null, h('tr', null, h('th', null, 'Gear'), h('th', null, 'Teeth'), h('th', null, 'Turns while A turns once'), h('th', null, 'Direction'))));
    const tb = h('tbody');
    teeth.forEach((t, i) => {
      const tu = turnsOf(teeth, i);
      const nice = Number.isInteger(tu) ? String(tu) : `${teeth[0]} ÷ ${t} = ${(Math.round(tu * 100) / 100).toString()}`;
      tb.append(h('tr', null, h('td', null, h('b', null, L[i])), h('td', null, String(t)), h('td', null, i === 0 ? '1' : nice), h('td', null, sameAsFirst(i) ? '↻ clockwise' : '↺ anticlockwise')));
    });
    table.append(tb);
  };
  const paintSel = () => {
    clear(selSeg);
    const s = seg('Choose a gear', teeth.map((_, i) => [i, `Gear ${L[i]}`] as [number, string]), sel, (v) => { sel = v; teethStep.set(teeth[sel]); });
    selSeg.append(s.el);
    teethStep.set(teeth[sel]);
  };
  const reset = () => { stopAnim?.(); stopAnim = null; angle = 0; draw(); paintTable(); paintSel(); countStep.set(teeth.length); note.set('Press "Turn gear A once" and watch the red dots.'); };
  const turnOnce = () => {
    ctx.touched();
    stopAnim?.();
    sfx.hop();
    const start = angle;
    if (reduced()) { angle = start + 360; draw(); note.set('A turned once. Look at the table to see the other gears.', 'good'); return; }
    stopAnim = animate((ms) => {
      const k = Math.min(1, ms / 3000);
      angle = start + 360 * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
      draw();
      if (k >= 1) { note.set('A turned once. Count how often each red dot went round.', 'good'); return false; }
      return true;
    });
  };
  host.append(
    h('div', { class: 'btn-row' }, countStep.el, btn('Turn gear A once', turnOnce, 'btn--good', { 'data-turn': '' }), btn('Reset', reset, 'btn--small btn--white')),
    pic_,
    h('div', { class: 'lab-row' },
      panel('Change a gear', selSeg, teethStep.el),
      panel('What happens', table, note.el)),
    h('p', { class: 'lab-tip' }, 'Make the middle gears huge or tiny: does the last gear change how many times it turns?'));
  reset();
  return () => stopAnim?.();
}

function ringTool(host: HTMLElement, ctx: PlayCtx): () => void {
  let n = 5;
  let stopAnim: (() => void) | null = null;
  const pic_ = h('div', { class: 'lab-pic lab-pic--gears' });
  const note = say();
  const draw = (angle = 0) => {
    const pos = ringLayout(n, 14);
    const W = (pos[0].x) * 2;
    let body = '';
    pos.forEach((p, i) => { body += `<g transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${((i % 2 ? -1 : 1) * angle).toFixed(1)})">${gearShape(14, FILLS[i % FILLS.length])}</g><text x="${p.x.toFixed(1)}" y="${(p.y + 6).toFixed(1)}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="20" fill="${INK}"></text>`; });
    pic_.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(0)} ${W.toFixed(0)}" width="${W.toFixed(0)}" height="${W.toFixed(0)}" role="img" aria-label="a ring of ${n} gears">${body}</svg>`;
  };
  const count = stepper('Gears in the ring', n, 3, 8, (v) => { n = v; ctx.touched(); stopAnim?.(); draw(); note.set(''); });
  const turn = () => {
    ctx.touched();
    stopAnim?.();
    if (!ringTurns(n)) {
      sfx.wrong();
      pic_.classList.remove('shake'); void pic_.offsetWidth; pic_.classList.add('shake');
      note.set(`Jammed! With ${n} gears, the last gear would have to turn both ways at once.`, 'tip');
      return;
    }
    sfx.hop();
    note.set(`It turns! ${n} is even, so the directions go ↻ ↺ ↻ ↺ … all the way round and match up.`, 'good');
    if (reduced()) { draw(30); return; }
    stopAnim = animate((ms) => { draw((ms / 3000) * 360); return ms < 3000; });
  };
  host.append(h('div', { class: 'btn-row' }, count.el, btn('Try to turn', turn, 'btn--good', { 'data-ring-turn': '' })), pic_, note.el,
    h('p', { class: 'lab-tip' }, 'Try 3, 4, 5 and 6 gears. Which rings can turn? Why?'));
  draw();
  return () => stopAnim?.();
}

export const gearsLab: LabModule = {
  play: (host, ctx) => {
    let stop: (() => void) | null = null;
    const area = h('div');
    const s = seg('Gear set-up', [['chain', 'A chain of gears'], ['ring', 'A ring of gears']], 'chain', (v) => { stop?.(); clear(area); stop = v === 'chain' ? chainTool(area, ctx) : ringTool(area, ctx); });
    s.el.classList.add('lab-tabs');
    host.append(s.el, area);
    stop = chainTool(area, ctx);
    return () => stop?.();
  },
  challenge: (seed, level) => ({ kind: 'mc', q: gearQuestion(seed, level) }),
};
