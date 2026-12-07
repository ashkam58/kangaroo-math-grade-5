// The lab page: header, Play / Challenge switch, and the 5-puzzle challenge.
//
// Challenge: puzzles go 3, 3, 4, 4, 5 points. Right first time = XP and a
// star; wrong = a tip and one more go; wrong again = the answer, step by
// step. Hints are free in the labs: they are for playing and learning.

import { LETTERS, type Question } from '../bank/types';
import { get, today, update } from '../core/store';
import { award, markStep } from '../core/progress';
import { XP } from '../core/scoring';
import { sfx } from '../core/audio';
import { TOPIC, textOn, tint } from '../core/topics';
import { lessonQueue } from '../plan/lessons';
import { maybeDayBonus } from '../plan/bonus';
import { celebrate, toast } from '../ui/fx';
import { h, clear } from '../ui/h';
import { icon } from '../ui/icons';
import { roo, propIcon } from '../ui/mascot';
import { rich } from '../ui/rich';
import { BAND_COLOUR, explanation, optionButtons, questionBody, trickTag } from '../ui/qcard';
import { LAB, labLive, type LabDef } from './registry';
import { LAB_MODULES } from './index';
import type { BuildView, Level, Puzzle } from './types';
import { hashSeed } from './util';

const LEVELS: Level[] = [1, 1, 2, 2, 3];
const BAND: Record<Level, 'A' | 'B' | 'C'> = { 1: 'A', 2: 'B', 3: 'C' };
const POINTS: Record<Level, number> = { 1: 3, 2: 4, 3: 5 };

function params(): URLSearchParams { return new URLSearchParams(location.hash.split('?')[1] ?? ''); }

function setMode(id: string, mode: 'play' | 'challenge') {
  const p = params();
  p.set('mode', mode);
  history.replaceState(null, '', `#/lab/${id}?${p.toString()}`);
}

export function labPage(root: HTMLElement, p: string[]): () => void {
  const def = LAB[p[0]];
  if (!def) { location.replace('#/labs'); return () => {}; }
  const t = TOPIC[def.topic];
  if (!labLive(def.id) || !LAB_MODULES[def.id]) {
    root.append(h('section', { class: 'sticker soon-room', style: { background: tint(t.colour, 0.85) } },
      roo(t.prop, 'think'),
      h('h1', null, def.title),
      h('p', { style: 'font-size:22px' }, `Roo is still building this lab. It opens in Stage ${def.stage}, with real 3D you can spin.`),
      h('p', null, def.play),
      h('div', { class: 'btn-row', style: 'justify-content:center' },
        h('a', { class: 'btn', href: '#/labs' }, icon('back'), 'All labs'),
        h('a', { class: 'btn btn--white', href: `#/practice/${def.topic}` }, icon('practice'), `Practise ${t.short}`))));
    return () => {};
  }
  const mod = LAB_MODULES[def.id];
  const forKey = params().get('for');
  let mode: 'play' | 'challenge' = params().get('mode') === 'challenge' ? 'challenge' : 'play';
  let stop: void | (() => void);
  let touchedOnce = false;

  update((s) => {
    const st = (s.labs[def.id] ??= { visits: 0, rounds: 0, best: 0 });
    st.visits++;
    st.lastOn = today();
  });

  const body = h('div', { class: 'lab-body' });
  const modeSeg = h('div', { class: 'lab-modes', role: 'group', 'aria-label': 'Mode' });
  const paintModes = () => {
    clear(modeSeg);
    ([['play', 'Play', 'Explore freely'], ['challenge', 'Challenge', '5 puzzles']] as const).forEach(([m, label, sub]) => {
      modeSeg.append(h('button', {
        type: 'button', class: 'lab-mode', 'aria-pressed': String(mode === m), 'data-mode': m,
        onclick: () => { if (mode !== m) { mode = m; setMode(def.id, m); sfx.tap(); paintModes(); show(); } },
      }, icon(m === 'play' ? 'play' : 'trophy'), h('span', null, h('b', null, label), h('small', null, sub))));
    });
  };

  const show = () => {
    if (typeof stop === 'function') stop();
    stop = undefined;
    clear(body);
    if (mode === 'play') {
      body.append(h('p', { class: 'lab-intro' }, def.play));
      const host = h('div', { class: 'lab-play' });
      body.append(host);
      stop = mod.play(host, { colour: t.colour, touched: () => { touchedOnce = true; } });
    } else {
      stop = runChallenge(body, def, forKey, () => { mode = 'play'; setMode(def.id, 'play'); paintModes(); show(); });
    }
  };

  root.append(labHeader(def));
  if (forKey) root.append(snackBanner(def, forKey));
  paintModes();
  root.append(modeSeg, body, labFooter(def));
  show();
  void touchedOnce;
  return () => { if (typeof stop === 'function') stop(); };
}

function labHeader(def: LabDef): HTMLElement {
  const t = TOPIC[def.topic];
  const st = get().labs[def.id];
  return h('section', { class: 'lab-head', style: { '--c': t.colour, '--t': tint(t.colour, 0.8) } },
    h('a', { class: 'icon-link', href: '#/labs', 'aria-label': 'All labs' }, icon('back')),
    roo(t.prop, 'hop'),
    h('div', { class: 'lab-head__text' },
      h('p', { class: 'ticket__kicker' },
        h('span', { class: 'pill', style: { background: t.colour, color: textOn(t.colour) } }, propIcon(t.prop, 24), t.name),
        st?.best ? h('span', { class: 'pill' }, icon('star'), `Best: ${st.best}/5`) : null),
      h('h1', null, def.title),
      h('p', null, def.line)));
}

function snackBanner(def: LabDef, forKey: string): HTMLElement {
  const done = !!get().lessons[forKey]?.steps.warmup;
  const tick = h('button', { type: 'button', class: 'btn btn--small btn--good' }, icon('check'), 'I played: tick it off') as HTMLButtonElement;
  const note = h('div', null, h('b', null, 'Friday spatial snack. '),
    done ? 'Already ticked off today. Play as long as you like!' : `Play in the ${def.title} for about 10 minutes, or finish a Challenge, to tick off today's warm-up.`);
  tick.hidden = done;
  tick.addEventListener('click', () => {
    markStep(forKey, 'warmup');
    sfx.star();
    toast('Warm-up ticked off. Nice snack!', 'good');
    tick.hidden = true;
    maybeDayBonus();
  });
  return h('div', { class: 'banner banner--tip', role: 'note' }, icon('info'), note, tick);
}

function labFooter(def: LabDef): HTMLElement {
  const topics = [def.topic, ...(def.also ?? [])];
  const lessons = lessonQueue(get().settings.pastPaperMocks).filter((l) => l.kind === 'topic' && topics.includes(l.topic));
  return h('section', { class: 'lab-foot' },
    h('h2', null, 'Use it with'),
    h('div', { class: 'btn-row' },
      topics.map((tp) => h('a', { class: 'btn btn--small btn--white', href: `#/practice/${tp}` }, propIcon(TOPIC[tp].prop, 26), `Practise ${TOPIC[tp].short}`))),
    lessons.length ? h('p', { class: 'lab-foot__lessons' }, h('b', null, 'On the plan: '),
      lessons.map((l, i) => [i ? ' · ' : '', h('a', { href: `#/lesson/${l.id}/practice` }, l.title)])) : null);
}

// ---------- the challenge ----------

type Result = 'right' | 'retry' | 'wrong';

function runChallenge(host: HTMLElement, def: LabDef, forKey: string | null, toPlay: () => void): () => void {
  const mod = LAB_MODULES[def.id];
  const t = TOPIC[def.topic];
  const base = hashSeed(`${def.id}/${Date.now()}/${Math.random()}`);
  // A puzzle that fails to build (never seen in 90,000 tries, but just in case) gets a new seed.
  const make = (lv: Level, seed: number): Puzzle => {
    for (let k = 0; k < 8; k++) { try { return mod.challenge((seed + k * 104729) >>> 0, lv); } catch { /* try the next seed */ } }
    return mod.challenge(1, lv);
  };
  const puzzles: Puzzle[] = LEVELS.map((lv, i) => make(lv, (base + i * 7919) >>> 0));
  const results: Result[] = [];
  let idx = 0;
  let unkey: (() => void) | null = null;

  const showPuzzle = () => {
    if (unkey) { unkey(); unkey = null; }
    clear(host);
    if (idx >= puzzles.length) { finish(); return; }
    const lv = LEVELS[idx];
    const pz = puzzles[idx];
    const dots = h('ol', { class: 'qdots', 'aria-label': `Puzzle ${idx + 1} of 5` },
      LEVELS.map((_, i) => h('li', { class: `qdot ${i === idx ? 'qdot--now' : results[i] ? `qdot--${results[i]}` : ''}` })));
    host.append(h('div', { class: 'session-head__row lab-ch-head' }, h('span', { class: 'session-count' }, `Puzzle ${idx + 1} of 5`), dots));

    let tries = 0;
    let done = false;
    const feedback = h('div', { class: 'q-feedback', 'aria-live': 'polite' });
    const hintText = pz.kind === 'mc' ? pz.q.hint : pz.hint;
    const hintBox = h('div', { class: 'hint-bubble', hidden: true }, h('b', null, 'Hint: '), hintText);
    const hintBtn = h('button', { type: 'button', class: 'btn btn--small btn--white', onclick: () => { hintBox.hidden = false; hintBtn.hidden = true; sfx.tap(); } }, icon('info'), 'Hint (free)') as HTMLButtonElement;
    const showBtn = h('button', { type: 'button', class: 'btn btn--small btn--white', onclick: () => end('wrong') }, 'Show me how') as HTMLButtonElement;
    const checkBtn = h('button', { type: 'button', class: 'btn btn--good check-btn', hidden: true }, icon('check'), 'Check') as HTMLButtonElement;
    const retryBtn = h('button', { type: 'button', class: 'btn btn--small', hidden: true }, 'Try again') as HTMLButtonElement;
    const nextBtn = h('button', { type: 'button', class: 'btn btn--big btn--good next-btn', hidden: true, onclick: () => { idx++; showPuzzle(); } },
      idx + 1 >= puzzles.length ? 'See my score' : 'Next puzzle', icon('next')) as HTMLButtonElement;
    const card = h('section', { class: 'q-card lab-card', style: { '--c': t.colour } },
      h('div', { class: 'q-head' },
        h('span', { class: 'band-badge', style: { '--c': BAND_COLOUR[BAND[lv]] } }, `Level ${lv} · ${POINTS[lv]}-point style`)));
    host.append(card);

    let mcView: ReturnType<typeof optionButtons> | null = null;
    let view: BuildView | null = null;
    const steps: Question = pz.kind === 'mc' ? pz.q : ({ steps: pz.steps, trick: pz.trick } as Question);

    const miss = (tip?: string) => {
      if (done) return;
      tries++;
      sfx.wrong();
      if (tries === 1) {
        clear(feedback);
        feedback.append(h('div', { class: 'tip-bubble shake' }, roo(t.prop, 'think'),
          h('div', null, h('b', null, 'Not quite. '), tip ? `${tip} ` : '', hintBox.hidden ? `Tip: ${hintText}` : '', h('br'), h('b', null, 'Have another go!'))));
        if (view?.reset) { retryBtn.hidden = false; }
      } else {
        end('wrong');
      }
    };

    const end = (r: Result) => {
      if (done) return;
      done = true;
      results[idx] = r;
      hintBtn.hidden = true; showBtn.hidden = true; checkBtn.hidden = true; retryBtn.hidden = true;
      clear(feedback);
      if (pz.kind === 'mc' && mcView) {
        mcView.buttons.forEach((b) => (b.disabled = true));
        mcView.mark(pz.q.ans, 'answer');
      } else if (view && r === 'wrong') {
        view.reveal();
      }
      host.querySelectorAll<HTMLElement>('.lab-card [data-lock-on-end]').forEach((el) => el.setAttribute('inert', ''));
      if (r !== 'wrong') {
        sfx.correct();
        feedback.append(h('div', { class: 'win-bubble pop-in' }, roo(t.prop, r === 'right' ? 'cheer' : 'hop'),
          h('div', null,
            h('b', { class: 'win-title' }, r === 'right' ? pickOne(['Correct!', 'Spot on!', 'Brilliant!', 'Lab genius!']) : 'Got it on the second go!'),
            h('div', { style: 'margin-top:8px' }, trickTag(steps.trick)))),
          details('Why it works', explanation(steps, false)));
      } else {
        feedback.append(h('div', { class: 'tip-bubble' }, roo(t.prop, 'think'),
          h('div', null, h('b', null, pz.kind === 'mc' ? `The answer is ${LETTERS[pz.q.ans]}. ` : 'Here is one way that works. '), "Let's see how it goes.")),
          explanation(steps, true));
      }
      nextBtn.hidden = false;
      nextBtn.focus({ preventScroll: true });
    };

    if (pz.kind === 'mc') {
      card.append(questionBody(pz.q));
      mcView = optionButtons(pz.q, (i) => {
        if (done) return;
        if (i === pz.q.ans) { mcView!.mark(i, 'right'); end(tries === 0 ? 'right' : 'retry'); return; }
        mcView!.mark(i, 'miss');
        mcView!.buttons[i].disabled = true;
        miss();
      });
      card.append(mcView.el);
    } else {
      card.append(rich(pz.text, 'q-text'));
      if (pz.fig) card.append(h('div', { class: 'q-fig', html: pz.fig }));
      const stage = h('div', { class: 'lab-build', 'data-lock-on-end': '' });
      card.append(stage);
      view = pz.mount(stage, (ok, tip) => { if (ok) end(tries === 0 ? 'right' : 'retry'); else miss(tip); });
      if (view.check) {
        checkBtn.hidden = false;
        checkBtn.addEventListener('click', () => {
          const res = view!.check!();
          if (res.ok) end(tries === 0 ? 'right' : 'retry'); else miss(res.tip);
        });
      }
      retryBtn.addEventListener('click', () => { view?.reset?.(); retryBtn.hidden = true; clear(feedback); });
    }
    card.append(hintBox, feedback, h('div', { class: 'q-actions' }, checkBtn, retryBtn, hintBtn, showBtn, nextBtn));

    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      if (!done && mcView) {
        const i = 'ABCDE'.indexOf(k) >= 0 ? 'ABCDE'.indexOf(k) : '12345'.indexOf(k);
        if (i >= 0 && !mcView.buttons[i].disabled) { mcView.buttons[i].click(); e.preventDefault(); }
      } else if (done && e.key === 'Enter' && document.activeElement !== nextBtn) { nextBtn.click(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    unkey = () => window.removeEventListener('keydown', onKey);
  };

  const finish = () => {
    const right = results.filter((r) => r === 'right').length;
    const retry = results.filter((r) => r === 'retry').length;
    const xp = right * XP.labChallenge + retry * XP.correctRetry;
    const stars = right;
    const prevBest = get().labs[def.id]?.best ?? 0;
    update((s) => {
      const st = (s.labs[def.id] ??= { visits: 1, rounds: 0, best: 0 });
      st.rounds++;
      st.best = Math.max(st.best, right);
      st.lastOn = today();
    });
    const res = award(xp, stars, 10);
    if (forKey) markStep(forKey, 'warmup');
    maybeDayBonus();
    if (right >= 4) celebrate(right === 5);
    sfx.fanfare();
    if (res.rankedUp) toast(`New rank: ${res.newRank}!`, 'good', 5000);
    host.append(h('section', { class: 'sticker sprint-end lab-end', style: { background: tint(t.colour, 0.85) } },
      roo(t.prop, right >= 3 ? 'cheer' : 'wave'),
      h('h2', null, right === 5 ? 'Perfect lab run!' : right >= 3 ? 'Great challenge!' : 'Challenge done!'),
      h('p', { class: 'big-num' }, `${right}/5`),
      h('p', null, 'right first time', retry ? ` · ${retry} on the second go` : ''),
      h('ul', { class: 'result-dots', 'aria-label': 'Results' }, results.map((r, i) =>
        h('li', { class: `rd rd--${r}` }, `${i + 1}`, h('span', null, r === 'right' ? '✓' : r === 'retry' ? '2nd go' : 'shown')))),
      h('p', null, h('b', null, `+${xp} XP · +${stars} ★`), right > prevBest && prevBest > 0 ? h('span', null, ' · New best!') : null),
      forKey ? h('p', null, "Today's warm-up is ticked off.") : null,
      h('div', { class: 'btn-row', style: 'justify-content:center' },
        h('button', { type: 'button', class: 'btn btn--big btn--good', onclick: () => { clear(host); stopAll(); stopAll = runChallenge(host, def, forKey, toPlay); } }, icon('play'), 'New puzzles'),
        h('button', { type: 'button', class: 'btn btn--white', onclick: toPlay }, 'Back to free play'),
        h('a', { class: 'btn btn--white', href: '#/labs' }, icon('labs'), 'All labs'))));
  };

  let stopAll = () => { if (unkey) { unkey(); unkey = null; } };
  showPuzzle();
  return () => stopAll();
}

function details(summary: string, body: HTMLElement): HTMLElement {
  return h('details', { class: 'why' }, h('summary', null, summary), body);
}

function pickOne<T>(xs: T[]): T { return xs[Math.floor(Math.random() * xs.length)]; }
