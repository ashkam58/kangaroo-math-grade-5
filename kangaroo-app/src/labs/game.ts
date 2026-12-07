// Game Lab: take-away against Roo. Whoever takes the last counter wins
// (or loses, in the tricky version). Work back from the end to find the
// "safe" numbers.

import type { BuildPuzzle, LabModule, LabQuestion, Level, PlayCtx } from './types';
import { mulberry32, numOptions, pick, ri } from './util';
import { btn, clear, h, panel, reduced, say, seg, sfx, stepper } from './widgets';

// ---------- pure ----------

/** Is n counters a losing position for the player about to move? */
export function losing(n: number, k: number, misere: boolean): boolean {
  return misere ? n % (k + 1) === 1 : n % (k + 1) === 0;
}

/** A move that leaves the other player in a losing position, or null. */
export function winningMove(n: number, k: number, misere: boolean): number | null {
  for (let t = 1; t <= Math.min(k, n); t++) {
    const left = n - t;
    if (misere && left === 0) continue; // taking the last one loses
    if (losing(left, k, misere)) return t;
  }
  return null;
}

export const GAME_OPTS = ['Take 1', 'Take 2', 'Take 3', 'Any of them wins', 'No move is sure to win'];

// ---------- challenge ----------

export function gameQuestion(seed: number, level: Level): LabQuestion {
  const r = mulberry32(seed);
  const id = `lab:game:${seed}:${level}`;
  if (level === 3) {
    const k = pick(r, [2, 3, 4]);
    const m = (k + 1) * ri(r, 3, 6);
    const cands = [m - 1, m + 1, m + 2, m - 2, m + 3, m - 3, m + k];
    const o = numOptions(r, m, cands.filter((c) => c % (k + 1) !== 0));
    return {
      id, topic: 'games', band: 'C', meta: { kind: 'lose', k }, optData: o.optData,
      text: `Two players take turns to take 1 to ${k} counters from a pile. Whoever takes the **last** counter wins. With which starting pile will the player who goes **first** lose, if both play as well as possible?`,
      opts: o.opts, ans: o.ans,
      hint: `Work back from the end. With ${k + 1} counters, whatever you take, your friend can take the rest.`,
      steps: [`With 1 to ${k} counters you take them all and win.`, `With ${k + 1} you must leave 1 to ${k}, so your friend wins: ${k + 1} is a losing number. So are ${2 * (k + 1)}, ${3 * (k + 1)}, … (the multiples of ${k + 1}).`, `Only **${m}** is a multiple of ${k + 1}.`],
      trick: 'Work back from the end',
    };
  }
  const misere = level === 2 && r() < 0.5;
  const n = level === 1 ? ri(r, 5, 12) : ri(r, 13, 30);
  const w = winningMove(n, 3, misere);
  const ans = w == null ? 4 : w - 1;
  const safe = misere ? 'one more than a multiple of 4 (1, 5, 9, 13, …)' : 'a multiple of 4';
  return {
    id, topic: 'games', band: level === 1 ? 'A' : 'B', meta: { kind: 'move', n, misere }, optData: GAME_OPTS,
    text: `There are **${n}** counters on the table. You and a friend take turns to take 1, 2 or 3 counters. Whoever takes the last counter **${misere ? 'loses' : 'wins'}**. You go first. What should you do to be sure to win?`,
    opts: GAME_OPTS, ans,
    hint: misere ? 'You want your friend to be left with 1 counter at the very end. Work back in steps of 4.' : 'Try to leave your friend a multiple of 4.',
    steps: [misere ? 'Leaving your friend exactly 1 counter wins. Then 5, 9, 13 … also win: whatever they take, you take enough to make 4.' : 'Leaving your friend 4 counters wins: whatever they take (1, 2 or 3), you take the rest. So do 8, 12, 16 …',
      `So you want to leave ${safe}.`,
      w == null ? `${n} is already one of those numbers, so **no move is sure to win**: a clever friend can always keep it that way.` : `From ${n}, take **${w}** to leave ${n - w}.`],
    trick: 'Work back from the end',
  };
}

export function beatRooPuzzle(seed: number, level: Level): BuildPuzzle {
  const r = mulberry32(seed);
  let n = ri(r, 9, 17);
  if (n % 4 === 0) n++;
  return {
    kind: 'build', id: `lab:game-roo:${seed}:${level}`,
    text: `Beat Roo! There are ${n} counters. Take 1, 2 or 3 each turn. Whoever takes the **last** counter wins. You go first, and Roo plays perfectly.`,
    hint: 'After each of your turns, leave Roo a multiple of 4 (4, 8, 12, 16 …).',
    steps: ['Whatever Roo takes, you take enough to make 4 together.', `So first take ${n % 4} to leave ${n - (n % 4)}, a multiple of 4.`, 'Keep leaving multiples of 4 until Roo has 4 left; then you get the last one.'],
    trick: 'Leave a multiple of 4',
    mount: (host, report) => {
      const g = gameBoard(host, { n, k: 3, misere: false, rooFirst: false, smart: true, onEnd: (youWon) => report(youWon, youWon ? undefined : 'Roo took the last one.') });
      return { reset: g.reset, reveal: () => g.showSecret() };
    },
  };
}

// ---------- the game board ----------

interface GameCfg { n: number; k: number; misere: boolean; rooFirst: boolean; smart: boolean; onEnd?: (youWon: boolean) => void }

function gameBoard(host: HTMLElement, cfg: GameCfg): { reset: () => void; showSecret: () => void; stop: () => void } {
  let left = cfg.n;
  let turn: 'you' | 'roo' = cfg.rooFirst ? 'roo' : 'you';
  let over = false;
  let secret = false;
  let timer = 0;
  const pile = h('div', { class: 'pile', role: 'img' });
  const moves = h('div', { class: 'btn-row' });
  const note = say();
  const log = h('p', { class: 'game-log' });
  const paint = () => {
    clear(pile);
    pile.setAttribute('aria-label', `${left} counters left`);
    for (let i = 0; i < left; i++) pile.append(h('span', { class: `counter ${secret && losing(i + 1, cfg.k, cfg.misere) ? 'counter--safe' : ''}` }));
    clear(moves);
    for (let t = 1; t <= cfg.k; t++) moves.append(btn(`Take ${t}`, () => take('you', t), 'btn--small', { disabled: over || turn !== 'you' || t > left, 'data-take': String(t) }));
  };
  const end = (who: 'you' | 'roo') => {
    over = true;
    const tookLast = who;
    const youWon = cfg.misere ? tookLast === 'roo' : tookLast === 'you';
    note.set(youWon ? 'You win! 🎉' : 'Roo wins this time.', youWon ? 'good' : 'tip');
    youWon ? sfx.correct() : sfx.wrong();
    paint();
    cfg.onEnd?.(youWon);
  };
  const take = (who: 'you' | 'roo', t: number) => {
    if (over || turn !== who || t < 1 || t > Math.min(cfg.k, left)) return;
    left -= t;
    log.textContent = `${who === 'you' ? 'You' : 'Roo'} took ${t}. ${left} left.`;
    sfx.tap();
    if (left === 0) { end(who); return; }
    turn = who === 'you' ? 'roo' : 'you';
    paint();
    if (turn === 'roo') rooTurn();
    else note.set('Your turn.');
  };
  const rooTurn = () => {
    note.set('Roo is thinking…');
    timer = window.setTimeout(() => {
      const best = cfg.smart ? winningMove(left, cfg.k, cfg.misere) : null;
      const t = best ?? Math.max(1, Math.min(left, cfg.k, 1 + Math.floor(Math.random() * cfg.k)));
      take('roo', cfg.misere && left > 1 && t === left ? left - 1 : t);
    }, reduced() ? 150 : 750);
  };
  const reset = () => { clearTimeout(timer); left = cfg.n; turn = cfg.rooFirst ? 'roo' : 'you'; over = false; log.textContent = ''; paint(); if (turn === 'roo') rooTurn(); else note.set('Your turn: how many will you take?'); };
  host.append(pile, moves, log, note.el);
  reset();
  return { reset, showSecret: () => { secret = true; paint(); note.set(cfg.misere ? 'Gold counters mark the numbers to leave Roo: 1, 5, 9, 13 …' : 'Gold counters mark the numbers to leave Roo: multiples of 4.', 'info'); }, stop: () => clearTimeout(timer) };
}

// ---------- play ----------

function playTool(host: HTMLElement, ctx: PlayCtx): () => void {
  let n = 15, k = 3, misere = false, rooFirst = false, smart = true;
  let score = { you: 0, roo: 0 };
  let game: ReturnType<typeof gameBoard> | null = null;
  const area = h('div', { class: 'lab-panel' });
  const scoreEl = h('p', { class: 'lab-big' });
  const secretBox = h('div');
  const paintScore = () => { scoreEl.textContent = `You ${score.you} : ${score.roo} Roo`; };
  const start = () => {
    game?.stop();
    clear(area); clear(secretBox);
    ctx.touched();
    game = gameBoard(area, { n, k, misere, rooFirst, smart, onEnd: (w) => { w ? score.you++ : score.roo++; paintScore(); } });
    area.append(h('div', { class: 'btn-row', style: 'margin-top:10px' }, btn('Play again', start, 'btn--good btn--small'), btn('Show the secret', () => { game?.showSecret(); explain(); }, 'btn--small btn--white')));
  };
  const explain = () => {
    clear(secretBox);
    const safe = Array.from({ length: n }, (_, i) => i + 1).filter((x) => losing(x, k, misere));
    secretBox.append(h('p', null, h('b', null, 'The secret: '), `leave Roo ${safe.slice(0, 6).join(', ')}${safe.length > 6 ? ' …' : ''}. `,
      misere ? `Those are 1 more than multiples of ${k + 1}.` : `Those are the multiples of ${k + 1}.`,
      ` Whatever Roo takes, you take enough to make ${k + 1} together.`));
  };
  const controls = h('div', { class: 'game-controls' },
    stepper('Counters', n, 5, 30, (v) => { n = v; start(); }).el,
    stepper('Take up to', k, 2, 4, (v) => { k = v; start(); }).el,
    seg('Rule', [['win', 'Last one wins'], ['lose', 'Last one loses']], 'win', (v) => { misere = v === 'lose'; start(); }).el,
    seg('Who starts', [['you', 'You start'], ['roo', 'Roo starts']], 'you', (v) => { rooFirst = v === 'roo'; start(); }).el,
    seg('Roo is', [['smart', 'Smart'], ['learning', 'Still learning']], 'smart', (v) => { smart = v === 'smart'; start(); }).el);
  host.append(controls, h('div', { class: 'lab-row' }, area, panel('Score', scoreEl, secretBox, h('p', { class: 'lab-tip' }, 'Play a few games with small piles (5, 6, 7, 8). Which piles can you always win from?'))));
  paintScore();
  start();
  return () => game?.stop();
}

export const gameLab: LabModule = {
  play: (host, ctx) => playTool(host, ctx),
  challenge: (seed, level) => (level === 2 && seed % 2 === 1 ? beatRooPuzzle(seed, level) : { kind: 'mc', q: gameQuestion(seed, level) }),
};
