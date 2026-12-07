// Round 1: the warm-up sprint. Timed, adaptive, endless.

import { get, update } from '../core/store';
import { sfx } from '../core/audio';
import { award, markStep } from '../core/progress';
import { XP } from '../core/scoring';
import { Adaptive, LEVEL_NAMES, mentalQuestion, type MentalQ } from '../gen/mental';
import { celebrate, toast } from '../ui/fx';
import { h, clear } from '../ui/h';
import { icon } from '../ui/icons';
import { roo } from '../ui/mascot';

function params(): URLSearchParams {
  const q = location.hash.split('?')[1] ?? '';
  return new URLSearchParams(q);
}

export function sprintPage(root: HTMLElement) {
  const p = params();
  const forKey = p.get('for') ?? '';
  const minutes = Math.min(10, Math.max(1, Number(p.get('min')) || get().settings.warmupMinutes));
  let stopFn: (() => void) | null = null;

  const intro = () => {
    clear(root);
    const s = get();
    root.append(
      h('div', { class: 'page-title' }, roo('stopwatch', 'idle'),
        h('div', null, h('h1', null, 'Warm-up sprint'), h('p', null, `${minutes} minutes of quick mental maths. It gets harder as you get faster, and easier if you miss two.`))),
      h('section', { class: 'sticker', style: { background: '#FFF4D1' } },
        h('h2', null, 'How to play'),
        h('ul', null,
          h('li', null, 'Type the answer with the keyboard, or tap the big number keys.'),
          h('li', null, 'Press Enter (or the green ✓ key) to check.'),
          h('li', null, 'Three fast right answers in a row: level up!'),
          h('li', null, 'Missed one? Read the tip. It shows a smarter way to think it.')),
        h('p', null, `You start at level ${s.sprint.level}: `, h('b', null, LEVEL_NAMES[s.sprint.level]), s.sprint.best ? `. Your best sprint so far: ${s.sprint.best} right.` : '.'),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn btn--big', type: 'button', id: 'start-sprint', onclick: run }, icon('play'), 'Start the clock'),
          forKey ? h('a', { class: 'btn btn--white', href: '#/today' }, icon('back'), 'Back to today') : null)));
  };

  const run = () => {
    clear(root);
    const ad = new Adaptive(get().sprint.level);
    const endAt = Date.now() + minutes * 60_000;
    let q: MentalQ = mentalQuestion(ad.level);
    let typed = '';
    let shownAt = performance.now();
    let waiting = false; // after a wrong answer, wait for "Next"
    let right = 0, total = 0, run = 0, bestRun = 0;
    const factUpdates: { fact: string; ok: boolean; ms: number }[] = [];

    const timerEl = h('span', { class: 'timer', role: 'timer', 'aria-label': 'Time left' });
    const levelEl = h('span', { class: 'level-pill pill' });
    const exprEl = h('div', { class: 'sprint__expr', 'aria-live': 'polite' });
    const ansEl = h('div', { class: 'sprint__answer', 'aria-label': 'Your answer' });
    const fbEl = h('div', { class: 'sprint__feedback', 'aria-live': 'polite' });
    const statsEl = h('div', { class: 'sprint-stats' });

    const paint = () => {
      exprEl.textContent = `${q.text} =`;
      ansEl.textContent = typed || ' ';
      levelEl.textContent = `Level ${ad.level}: ${LEVEL_NAMES[ad.level]}`;
      clear(statsEl);
      statsEl.append(h('span', { class: 'pill' }, `✓ ${right} right`), h('span', { class: 'pill' }, icon('flame'), `${run} in a row`));
    };

    const next = () => {
      waiting = false;
      typed = '';
      ansEl.className = 'sprint__answer';
      fbEl.textContent = '';
      let nq = mentalQuestion(ad.level);
      for (let i = 0; i < 5 && nq.text === q.text; i++) nq = mentalQuestion(ad.level);
      q = nq;
      shownAt = performance.now();
      paint();
    };

    const check = () => {
      if (waiting) { next(); return; }
      if (!typed) return;
      const ms = performance.now() - shownAt;
      const ok = Number(typed) === q.answer;
      total++;
      if (q.fact) factUpdates.push({ fact: q.fact, ok, ms });
      const change = ad.record(ok, ms / 1000);
      if (ok) {
        right++; run++; bestRun = Math.max(bestRun, run);
        ansEl.className = 'sprint__answer ok pop-in';
        sfx.correct();
        fbEl.textContent = change === 'up' ? `Level up! Now: ${LEVEL_NAMES[ad.level]}` : pick(['Yes!', 'Spot on.', 'Nice and quick.', 'Correct!', 'Hop hop!']);
        if (change === 'up') sfx.levelUp();
        setTimeout(next, change === 'up' ? 900 : 420);
      } else {
        run = 0;
        waiting = true;
        ansEl.className = 'sprint__answer no shake';
        sfx.wrong();
        clear(fbEl);
        fbEl.append(h('div', null, h('b', null, `${q.text} = ${q.answer}. `), q.tip),
          h('button', { class: 'btn btn--small', type: 'button', style: 'margin-top:10px', onclick: next }, 'Next', icon('next')),
          ...(change === 'down' ? [h('div', { style: 'font-size:18px;margin-top:6px' }, `We'll go a little easier for a bit: ${LEVEL_NAMES[ad.level]}.`)] : []));
      }
      paint();
    };

    const press = (k: string) => {
      if (k === 'go') { check(); return; }
      if (waiting) return;
      if (k === 'del') typed = typed.slice(0, -1);
      else if (typed.length < 6) typed += k;
      sfx.tap();
      paint();
    };

    const keypad = h('div', { class: 'keypad', role: 'group', 'aria-label': 'Number keys' },
      ['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((d) => h('button', { type: 'button', onclick: () => press(d) }, d)),
      h('button', { type: 'button', class: 'k-del', 'aria-label': 'Delete', onclick: () => press('del') }, '⌫'),
      h('button', { type: 'button', onclick: () => press('0') }, '0'),
      h('button', { type: 'button', class: 'k-go', 'aria-label': 'Check', onclick: () => press('go') }, '✓'));

    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (/^[0-9]$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { press('del'); e.preventDefault(); }
      else if (e.key === 'Enter') {
        // Let Enter on a focused button do its own thing.
        if (document.activeElement instanceof HTMLButtonElement && document.activeElement.closest('.keypad') === null) return;
        press('go'); e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);

    root.append(
      h('h1', { class: 'sr-only' }, 'Warm-up sprint'),
      h('div', { class: 'sprint' },
        h('section', { class: 'sprint__q' },
          h('div', { class: 'sprint__bar' }, levelEl, timerEl),
          exprEl, ansEl, fbEl, statsEl),
        keypad));
    paint();

    const tick = () => {
      const left = Math.max(0, endAt - Date.now());
      const sec = Math.ceil(left / 1000);
      timerEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      timerEl.classList.toggle('timer--low', sec <= 15);
      if (left <= 0) finish();
    };
    const timer = window.setInterval(tick, 250);
    tick();

    const stop = () => { clearInterval(timer); window.removeEventListener('keydown', onKey); };
    stopFn = stop;

    function finish() {
      stop();
      stopFn = null;
      const prevBest = get().sprint.best;
      update((s) => {
        s.sprint.level = Math.max(1, ad.level);
        s.sprint.best = Math.max(s.sprint.best, right);
        s.sprint.runs += 1;
        for (const f of factUpdates) {
          const st = (s.facts[f.fact] ??= { n: 0, wrong: 0, totalMs: 0 });
          st.n++; st.totalMs += Math.round(f.ms); if (!f.ok) st.wrong++;
        }
      });
      const xp = right * XP.sprintAnswer + XP.stepDone;
      const res = award(xp, 0, minutes);
      if (forKey) markStep(forKey, 'warmup');
      const newBest = right > prevBest && prevBest > 0;
      if (newBest || res.rankedUp) { celebrate(res.rankedUp); sfx.fanfare(); } else sfx.star();
      if (res.rankedUp) toast(`New rank: ${res.newRank}!`, 'good', 5000);

      clear(root);
      root.append(
        h('div', { class: 'page-title' }, roo('stopwatch', 'cheer'), h('div', null, h('h1', null, 'Time!'), h('p', null, newBest ? 'A new personal best!' : 'Warm-up done. Brain switched on.'))),
        h('section', { class: 'sticker sprint-end', style: { background: '#FFF4D1' } },
          h('div', { class: 'btn-row', style: 'justify-content:center;gap:40px;margin-bottom:18px' },
            h('div', null, h('div', { class: 'big-num' }, String(right)), 'right'),
            h('div', null, h('div', { class: 'big-num' }, total ? `${Math.round((right / total) * 100)}%` : '–'), 'accuracy'),
            h('div', null, h('div', { class: 'big-num' }, String(ad.peak)), 'top level'),
            h('div', null, h('div', { class: 'big-num' }, `+${xp}`), 'XP')),
          h('p', null, bestRun >= 5 ? `Best run: ${bestRun} in a row. ` : '', `Next time you start at level ${ad.level}: ${LEVEL_NAMES[ad.level]}.`),
          h('div', { class: 'btn-row', style: 'justify-content:center' },
            forKey ? h('a', { class: 'btn btn--big btn--good', href: '#/today' }, 'Next round', icon('next')) : null,
            h('button', { class: 'btn btn--white', type: 'button', onclick: intro }, 'Sprint again'))));
    }
  };

  intro();
  return () => { if (stopFn) stopFn(); };
}

function pick<T>(xs: T[]): T { return xs[Math.floor(Math.random() * xs.length)]; }
