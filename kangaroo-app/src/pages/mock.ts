// Mock tests: 15 questions in 35 minutes (Phases 1-2) or 30 in 75 (Phase 3 on).
// Real timer, no feedback until the end, Kangaroo scoring, then a full review:
// every question, time per question, and "should I have guessed?".

import { getQuestion } from '../bank';
import { mockFor } from '../bank/select';
import type { Question } from '../bank/types';
import { LETTERS } from '../bank/types';
import { get, today, update, type ActiveMock, type MockResult } from '../core/store';
import { award, markStep } from '../core/progress';
import { BAND_POINTS, guessValue, kangarooScore, type Band } from '../core/scoring';
import { logMistake } from '../core/errorlog';
import { sfx } from '../core/audio';
import { shortDate } from '../core/dates';
import { TOPIC, textOn } from '../core/topics';
import { buildSchedule } from '../plan/calendar';
import { lessonQueue } from '../plan/lessons';
import { maybeDayBonus } from '../plan/bonus';
import { celebrate, toast } from '../ui/fx';
import { h, clear, append } from '../ui/h';
import { icon } from '../ui/icons';
import { roo } from '../ui/mascot';
import { bandBadge, explanation, optionButtons, questionBody, topicChip } from '../ui/qcard';

function params(): URLSearchParams { return new URLSearchParams(location.hash.split('?')[1] ?? ''); }

export interface MockInfo { id: string; questions: 15 | 30; minutes: 35 | 75; label: string }

export function mockInfo(id: string): MockInfo {
  const s = get();
  const sched = buildSchedule(s, today());
  const fromCal = sched.days.find((d) => d.mock?.id === id)?.mock ?? sched.queue.find((l) => l.mock?.id === id)?.mock;
  if (fromCal && fromCal.kind !== 'paper') return { id, questions: fromCal.questions, minutes: fromCal.minutes, label: fromCal.label };
  const mini = id.includes('mini');
  const n = /(\d+)$/.exec(id)?.[1] ?? '';
  return { id, questions: mini ? 15 : 30, minutes: mini ? 35 : 75, label: mini ? `Mini mock ${n ? `#${n} ` : ''}(15 questions, 35 min)` : `Full mock ${n ? `#${n} ` : ''}(30 questions, 75 min)` };
}

const fmt = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function mockPage(root: HTMLElement, p: string[]) {
  const id = p[0];
  const info = mockInfo(id);
  const forKey = params().get('for') ?? '';
  let stop: (() => void) | null = null;

  const intro = () => {
    clear(root);
    const s = get();
    const past = s.mocks.filter((m) => m.id === id);
    const other = s.activeMock && s.activeMock.id !== id ? s.activeMock : null;
    const mine = s.activeMock && s.activeMock.id === id ? s.activeMock : null;
    const max = info.questions + (info.questions / 3) * 12;
    append(root, [
      h('div', { class: 'page-title' }, roo('flag', 'idle'), h('div', null, h('h1', null, info.label), h('p', null, `${info.questions} questions · ${info.minutes} minutes · scored like the real contest`))),
      other ? h('div', { class: 'banner banner--tip' }, icon('info'), h('div', null, h('b', null, 'Another mock is still running: '), other.label, '. ',
        h('a', { href: `#/mock/${other.id}` }, 'Go back to it'), ' or start this one (the other one is then dropped).')) : null,
      h('section', { class: 'sticker', style: { background: '#FFF4D1' } },
        h('h2', null, 'How it is scored'),
        h('table', { class: 'score-table' },
          h('tbody', null,
            h('tr', null, h('th', null, 'You start with'), h('td', null, `${info.questions} points`)),
            h('tr', null, h('th', null, `Questions 1–${info.questions / 3}`), h('td', null, '+3 each if right')),
            h('tr', null, h('th', null, `Questions ${info.questions / 3 + 1}–${(2 * info.questions) / 3}`), h('td', null, '+4 each if right')),
            h('tr', null, h('th', null, `Questions ${(2 * info.questions) / 3 + 1}–${info.questions}`), h('td', null, '+5 each if right')),
            h('tr', null, h('th', null, 'Wrong answer'), h('td', null, '−1')),
            h('tr', null, h('th', null, 'Left blank'), h('td', null, '0')),
            h('tr', null, h('th', null, 'Best possible'), h('td', null, `${max}`)))),
        h('h3', null, 'Game plan'),
        h('ul', null,
          h('li', null, 'Go through once. Skip anything that takes more than 2 minutes, and flag it.'),
          h('li', null, 'Come back to the flagged ones on a second pass.'),
          h('li', null, 'Guess on a 5-pointer if you can cross out one answer. On a 3-pointer, cross out two first.'),
          h('li', null, 'No hints and no feedback until the end, just like the real day.')),
        past.length ? h('p', null, `Last time (${shortDate(past[past.length - 1].date)}): `, h('b', null, `${past[past.length - 1].score} out of ${past[past.length - 1].max}`), '. ', h('a', { href: `#/mock/${id}/review${forKey ? `?for=${forKey}` : ''}` }, 'See that review')) : null,
        h('div', { class: 'btn-row' },
          mine
            ? h('button', { type: 'button', class: 'btn btn--big btn--good', id: 'start-mock', onclick: () => run() }, icon('play'), `Carry on (${fmt(mine.startedAt + mine.minutes * 60000 - Date.now())} left)`)
            : h('button', { type: 'button', class: 'btn btn--big btn--good', id: 'start-mock', onclick: start }, icon('play'), past.length ? 'Take it again (new questions)' : 'Start the clock'),
          h('a', { class: 'btn btn--white', href: forKey ? '#/today' : '#/practice' }, icon('back'), 'Back')))]);
  };

  const start = () => {
    const s = get();
    const attempt = s.mocks.filter((m) => m.id === id).length;
    const qids = mockFor(s, info.questions, `${id}/${attempt}/${today()}`);
    const am: ActiveMock = {
      id, kind: info.questions === 15 ? 'mini' : 'full', label: info.label, qids,
      answers: qids.map(() => null), flags: qids.map(() => false), ms: qids.map(() => 0),
      startedAt: Date.now(), minutes: info.minutes, current: 0,
    };
    update((st) => { st.activeMock = am; });
    sfx.hop();
    run();
  };

  const run = () => {
    clear(root);
    const am = get().activeMock;
    if (!am || am.id !== id) { intro(); return; }
    const endsAt = am.startedAt + am.minutes * 60000;
    if (Date.now() >= endsAt) { finish(true); return; }
    let cur = am.current;
    let enteredAt = Date.now();

    const timer = h('span', { class: 'timer', role: 'timer', 'aria-label': 'Time left' });
    const countEl = h('span', { class: 'mock-count' });
    const cardHost = h('div');
    const nav = h('div', { class: 'mock-nav', role: 'group', 'aria-label': 'Questions' });
    const finishBtn = h('button', { type: 'button', class: 'btn btn--small', onclick: () => confirmFinish() }, icon('flag'), 'Finish');

    const saveTime = () => {
      const now = Date.now();
      const spent = now - enteredAt;
      enteredAt = now;
      update((s) => { if (s.activeMock) { s.activeMock.ms[cur] += spent; s.activeMock.current = cur; } });
    };

    const goTo = (i: number) => { if (i < 0 || i >= am.qids.length) return; saveTime(); cur = i; paint(); window.scrollTo(0, 0); };

    const paint = () => {
      const a = get().activeMock!;
      countEl.textContent = `Question ${cur + 1} of ${a.qids.length}`;
      clear(cardHost);
      const q = getQuestion(a.qids[cur]);
      if (!q) { cardHost.append(h('p', null, 'This question could not be loaded. Skip it.')); return; }
      const opts = optionButtons(q, (i) => {
        update((s) => { const m = s.activeMock!; m.answers[cur] = m.answers[cur] === LETTERS[i] ? null : LETTERS[i]; });
        sfx.tap();
        paint();
      });
      const chosen = a.answers[cur];
      if (chosen) opts.mark(LETTERS.indexOf(chosen as typeof LETTERS[number]), 'chosen');
      opts.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(chosen === LETTERS[i])));
      cardHost.append(h('section', { class: 'q-card q-card--mock' },
        h('div', { class: 'q-head' }, h('span', { class: 'q-num' }, `${cur + 1}`), bandBadge(q.band), a.flags[cur] ? h('span', { class: 'pill flag-pill' }, icon('flag'), 'Flagged') : null),
        questionBody(q), opts.el,
        h('div', { class: 'q-actions' },
          h('button', { type: 'button', class: 'btn btn--small btn--white', disabled: cur === 0, onclick: () => goTo(cur - 1) }, icon('back'), 'Back'),
          h('button', { type: 'button', class: 'btn btn--small btn--white', 'aria-pressed': String(a.flags[cur]), onclick: () => { update((s) => { s.activeMock!.flags[cur] = !s.activeMock!.flags[cur]; }); paint(); } }, icon('flag'), a.flags[cur] ? 'Unflag' : 'Flag for later'),
          chosen ? h('button', { type: 'button', class: 'btn btn--small btn--white', onclick: () => { update((s) => { s.activeMock!.answers[cur] = null; }); paint(); } }, 'Clear answer') : null,
          cur < a.qids.length - 1
            ? h('button', { type: 'button', class: 'btn btn--small btn--good', onclick: () => goTo(cur + 1) }, 'Next', icon('next'))
            : h('button', { type: 'button', class: 'btn btn--small btn--good', onclick: () => confirmFinish() }, 'Finish', icon('flag')))));
      clear(nav);
      a.qids.forEach((qid, i) => {
        const b = (getQuestion(qid)?.band ?? 'A') as Band;
        nav.append(h('button', {
          type: 'button', class: `mnav mnav--${b} ${a.answers[i] ? 'mnav--done' : ''} ${i === cur ? 'mnav--now' : ''}`,
          'aria-label': `Question ${i + 1}${a.answers[i] ? `, answered ${a.answers[i]}` : ', blank'}${a.flags[i] ? ', flagged' : ''}`,
          'aria-current': i === cur ? 'step' : null, onclick: () => goTo(i),
        }, String(i + 1), a.answers[i] ? h('small', null, a.answers[i]) : null, a.flags[i] ? h('i', { class: 'mnav__flag', 'aria-hidden': 'true' }, '⚑') : null));
      });
    };

    const tick = () => {
      const left = endsAt - Date.now();
      timer.textContent = fmt(left);
      timer.classList.toggle('timer--low', left <= 5 * 60000);
      if (left <= 0) { cleanup(); toast("Time's up! Pencils down.", 'info', 4000); finish(true); }
    };
    const iv = window.setInterval(tick, 500);
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toUpperCase();
      const li = 'ABCDE'.indexOf(k);
      if (li >= 0 && k.length === 1) { cardHost.querySelectorAll<HTMLButtonElement>('.opt')[li]?.click(); e.preventDefault(); }
      else if (e.key === 'ArrowRight') goTo(cur + 1);
      else if (e.key === 'ArrowLeft') goTo(cur - 1);
    };
    window.addEventListener('keydown', onKey);
    const cleanup = () => { clearInterval(iv); window.removeEventListener('keydown', onKey); };
    stop = () => { saveTime(); cleanup(); };

    const confirmFinish = () => {
      const a = get().activeMock!;
      const blanks = a.answers.filter((x) => !x).length;
      const flagged = a.flags.filter(Boolean).length;
      const dlg = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fin-h' },
        h('div', { class: 'modal__box sticker' },
          h('h2', { id: 'fin-h' }, 'Finish the mock?'),
          h('p', null, blanks ? `You have ${blanks} blank${blanks > 1 ? 's' : ''}` : 'Every question has an answer', flagged ? ` and ${flagged} flagged.` : '.', ` Time left: ${fmt(endsAt - Date.now())}.`),
          blanks ? h('p', null, 'Tip: on a 5-pointer, a guess is worth it even with no idea, and more so if you can cross one answer out.') : null,
          h('div', { class: 'btn-row' },
            h('button', { type: 'button', class: 'btn btn--good', id: 'confirm-finish', onclick: () => { dlg.remove(); stop?.(); stop = null; finish(false); } }, icon('check'), 'Yes, finish'),
            h('button', { type: 'button', class: 'btn btn--white', onclick: () => dlg.remove() }, 'Keep going'))));
      document.body.append(dlg);
      (dlg.querySelector('#confirm-finish') as HTMLElement).focus();
      dlg.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Escape') dlg.remove(); });
    };

    root.append(
      h('h1', { class: 'sr-only' }, info.label),
      h('div', { class: 'mock-bar' }, h('b', { class: 'mock-bar__title' }, info.label), countEl, timer, finishBtn),
      cardHost,
      h('h2', { class: 'sr-only' }, 'All questions'),
      nav);
    paint();
    tick();
  };

  const finish = (timeUp: boolean) => {
    const am = get().activeMock;
    if (!am) { intro(); return; }
    const qs = am.qids.map((qid) => getQuestion(qid)).filter((q): q is Question => !!q);
    const items = am.qids.map((qid, i) => {
      const q = qs.find((x) => x.id === qid)!;
      return { qid, band: q.band, topic: q.topic, answer: am.answers[i], correct: LETTERS[q.ans], ms: am.ms[i] };
    });
    const sc = kangarooScore(items.map((x) => ({ band: x.band, answer: x.answer, correct: x.correct })));
    const d = today();
    const result: MockResult = {
      id, kind: am.kind, date: d, score: sc.score, max: sc.max, questions: items,
      label: am.label, minutes: am.minutes, usedMs: Math.min(am.minutes * 60000, Date.now() - am.startedAt),
    };
    update((s) => {
      s.mocks.push(result);
      s.activeMock = null;
      for (const it of items) {
        if (it.answer && it.answer !== it.correct) logMistake(s, it.qid, it.topic, d);
        s.attempts.push({ qid: it.qid, topic: it.topic, band: it.band, correct: it.answer === it.correct, ms: Math.round(it.ms), date: d, mode: 'mock' });
      }
    });
    if (forKey) markStep(forKey, 'practice');
    const lesson = lessonQueue(get().settings.pastPaperMocks).find((l) => l.mock?.id === id);
    if (lesson) markStep(lesson.id, 'practice');
    const xp = sc.right * 6 + 30;
    const res = award(xp, Math.round(sc.right / 2), am.minutes);
    if (res.rankedUp) toast(`New rank: ${res.newRank}!`, 'good', 5000);
    celebrate(sc.right >= items.length * 0.6);
    sfx.fanfare();
    if (timeUp) toast('Time was up, so your answers were handed in.', 'info', 4000);
    location.replace(`#/mock/${id}/review${forKey ? `?for=${forKey}` : ''}`);
  };

  const am = get().activeMock;
  if (am && am.id === id && params().get('resume') !== '0') run();
  else intro();
  return () => { stop?.(); };
}

// ---------------- review ----------------

export function mockReview(root: HTMLElement, p: string[]) {
  const id = p[0];
  const forKey = params().get('for') ?? '';
  const s = get();
  const all = s.mocks.filter((m) => m.id === id);
  const r = all[all.length - 1];
  if (!r) {
    root.append(h('section', { class: 'sticker soon-room' }, roo('flag', 'think'), h('h1', null, 'No result yet'),
      h('p', null, 'Take this mock first, then the review appears here.'),
      h('a', { class: 'btn', href: `#/mock/${id}${forKey ? `?for=${forKey}` : ''}` }, icon('play'), 'Go to the mock')));
    return;
  }
  renderReview(root, r, forKey);
}

export function renderReview(root: HTMLElement, r: MockResult, forKey: string) {
  const sc = kangarooScore(r.questions.map((q) => ({ band: q.band, answer: q.answer, correct: q.correct })));
  const n = r.questions.length;
  root.append(
    h('div', { class: 'page-title' }, roo('trophy', sc.right >= n * 0.6 ? 'cheer' : 'wave'),
      h('div', null, h('h1', null, `${r.label ?? 'Mock'}: your results`), h('p', null, `${shortDate(r.date)} · time used ${fmt(r.usedMs ?? 0)} of ${r.minutes ?? (n === 15 ? 35 : 75)}:00`))),
    scoreHero(sc, n),
    guessPanel(r),
    breakdown(r),
    timeChart(r),
    questionList(r),
    h('div', { class: 'btn-row', style: 'margin-top:26px' },
      blankButton(r),
      h('button', { type: 'button', class: 'btn btn--good', onclick: () => { if (forKey) markStep(forKey, 'recap'); if (maybeDayBonus()) toast('Every round done today!', 'good'); location.hash = forKey ? '#/today' : '#/practice'; } }, icon('check'), "I've reviewed it"),
      h('a', { class: 'btn btn--white', href: `#/mock/${r.id}?resume=0${forKey ? `&for=${forKey}` : ''}` }, 'Take it again')));
}

function scoreHero(sc: ReturnType<typeof kangarooScore>, n: number): HTMLElement {
  return h('section', { class: 'score-hero' },
    h('div', { class: 'score-hero__big' }, h('b', null, String(sc.score)), h('span', null, `out of ${sc.max}`)),
    h('div', { class: 'score-hero__parts' },
      h('span', { class: 'pill', style: { background: '#D6F5E2' } }, `✓ ${sc.right} right`),
      h('span', { class: 'pill', style: { background: '#FFE6D3' } }, `✗ ${sc.wrong} wrong`),
      h('span', { class: 'pill' }, `– ${sc.blank} blank`),
      n !== 30 ? h('span', { class: 'pill', style: { background: '#FFF4D1' } }, `about ${sc.scaled150} out of 150 on a full paper`) : null),
    h('p', null, `You started with ${sc.start} points, got ${sc.score - sc.start + sc.wrong} for right answers, and lost ${sc.wrong} for wrong ones.`));
}

/** "Should I have guessed?": the expected value of guessing on each blank. */
export function guessPanel(r: MockResult): HTMLElement {
  const blanks = r.questions.map((q, i) => ({ ...q, n: i + 1 })).filter((q) => !q.answer);
  const wrong = r.questions.filter((q) => q.answer && q.answer !== q.correct).length;
  const ev = (b: Band, left: number) => guessValue(b, left);
  const sign = (x: number) => (Math.abs(x) < 0.005 ? '0.00' : x > 0 ? `+${x.toFixed(2)}` : x.toFixed(2));
  const table = h('table', { class: 'score-table guess-table' },
    h('thead', null, h('tr', null, h('th', null, 'Question'), h('th', null, 'Blind guess (5 left)'), h('th', null, 'Crossed out 1'), h('th', null, 'Crossed out 2'))),
    h('tbody', null, (['A', 'B', 'C'] as Band[]).map((b) => h('tr', null,
      h('th', null, `${BAND_POINTS[b]}-pointer`), h('td', null, sign(ev(b, 5))), h('td', null, sign(ev(b, 4))), h('td', null, sign(ev(b, 3)))))));
  const blankC = blanks.filter((q) => q.band === 'C').length;
  const blankB = blanks.filter((q) => q.band === 'B').length;
  const blankA = blanks.filter((q) => q.band === 'A').length;
  const blind = blanks.reduce((t, q) => t + ev(q.band, 5), 0);
  const lines: (HTMLElement | string)[] = [];
  if (!blanks.length) lines.push(h('p', null, 'You answered every question. That is the right call when you can cross out at least one answer on 4- and 5-pointers.'));
  else {
    lines.push(h('p', null, `You left ${blanks.length} blank (questions ${blanks.map((q) => q.n).join(', ')}).`));
    if (blankC) lines.push(h('p', null, h('b', null, `${blankC} were 5-pointers. `), 'A blind guess there is worth +0.2 points on average, so guessing is the smart move, even with no idea.'));
    if (blankB) lines.push(h('p', null, h('b', null, `${blankB} were 4-pointers. `), 'A blind guess breaks even (0). Cross out just one answer and the guess is worth +0.25.'));
    if (blankA) lines.push(h('p', null, h('b', null, `${blankA} were 3-pointers. `), 'A blind guess loses 0.2 on average. Cross out two answers first and it is worth +0.33.'));
    lines.push(h('p', null, `If you had guessed blindly on every blank, you would expect about ${sign(blind)} points overall.`));
  }
  if (wrong) lines.push(h('p', null, `${wrong} wrong answer${wrong > 1 ? 's' : ''} cost ${wrong} point${wrong > 1 ? 's' : ''}. Small price: one right answer is worth 3 to 5.`));
  return h('section', { class: 'sticker', style: { background: '#F1EEFF', marginBottom: '24px' } }, h('h2', null, 'Should I have guessed?'), ...lines, table,
    h('p', { class: 'help', style: { fontSize: '18px', marginTop: '10px' } }, 'Average points from a guess = points × chance of being right − 1 × chance of being wrong.'));
}

function breakdown(r: MockResult): HTMLElement {
  const bands = (['A', 'B', 'C'] as Band[]).map((b) => {
    const qs = r.questions.filter((q) => q.band === b);
    return h('tr', null, h('th', null, `${BAND_POINTS[b]} points`), h('td', null, `${qs.filter((q) => q.answer === q.correct).length} / ${qs.length}`), h('td', null, String(qs.filter((q) => q.answer && q.answer !== q.correct).length)), h('td', null, String(qs.filter((q) => !q.answer).length)));
  });
  const topics = [...new Set(r.questions.map((q) => q.topic))].map((t) => {
    const qs = r.questions.filter((q) => q.topic === t);
    const right = qs.filter((q) => q.answer === q.correct).length;
    return { t, right, total: qs.length };
  }).sort((a, b) => a.right / a.total - b.right / b.total);
  return h('section', { class: 'sticker', style: { marginBottom: '24px' } },
    h('h2', null, 'Where the points came from'),
    h('div', { class: 'two-col' },
      h('table', { class: 'score-table' }, h('thead', null, h('tr', null, h('th', null, 'Band'), h('th', null, 'Right'), h('th', null, 'Wrong'), h('th', null, 'Blank'))), h('tbody', null, bands)),
      h('ul', { class: 'topic-bars' }, topics.map(({ t, right, total }) => h('li', null,
        topicChip(t), h('span', { class: 'topic-bars__bar' }, h('i', { style: { width: `${(right / total) * 100}%`, background: TOPIC[t].colour } })), h('b', null, `${right}/${total}`))))));
}

function timeChart(r: MockResult): HTMLElement {
  const max = Math.max(60000, ...r.questions.map((q) => q.ms));
  const sinks = r.questions.map((q, i) => ({ ...q, n: i + 1 })).filter((q) => q.ms > 4 * 60000);
  return h('section', { class: 'sticker', style: { marginBottom: '24px' } },
    h('h2', null, 'Time per question'),
    sinks.length ? h('p', null, h('b', null, 'Time sinks: '), sinks.map((q) => `Q${q.n} (${fmt(q.ms)})`).join(', '), '. Next time, flag a question after 2 minutes and come back.') : h('p', null, 'No question took more than 4 minutes. Good pacing!'),
    h('ol', { class: 'time-bars' }, r.questions.map((q) => {
      const ok = q.answer === q.correct, blank = !q.answer;
      return h('li', { class: ok ? 'ok' : blank ? 'blank' : 'no' },
        h('span', { class: 'time-bars__bar' }, h('i', { style: { width: `${Math.max(2, (q.ms / max) * 100)}%` } })),
        h('span', { class: 'time-bars__t' }, fmt(q.ms)));
    })));
}

function questionList(r: MockResult): HTMLElement {
  return h('section', null, h('h2', null, 'Every question'),
    h('div', { class: 'qreview' }, r.questions.map((it, i) => {
      const q = getQuestion(it.qid);
      const ok = it.answer === it.correct;
      const status = ok ? '✓' : it.answer ? '✗' : '–';
      const sum = h('summary', null,
        h('span', { class: `qr-status qr-status--${ok ? 'ok' : it.answer ? 'no' : 'blank'}` }, status),
        h('b', null, `Q${i + 1}`), bandBadge(it.band), topicChip(it.topic),
        h('span', null, it.answer ? `you: ${it.answer}` : 'blank', ok ? '' : ` · answer: ${it.correct}`),
        h('span', { class: 'qr-time' }, fmt(it.ms)));
      if (!q) return h('details', { class: 'qr' }, sum, h('p', null, 'Question not found.'));
      const body = h('div', { class: 'qr-body' });
      // Build the card only when opened, so the page stays light.
      const d = h('details', { class: 'qr' }, sum, body);
      d.addEventListener('toggle', () => {
        if (!d.open || body.childElementCount) return;
        const opts = optionButtons(q, () => {});
        opts.buttons.forEach((b) => (b.disabled = true));
        if (it.answer && !ok) opts.mark(LETTERS.indexOf(it.answer as typeof LETTERS[number]), 'miss');
        opts.mark(q.ans, 'answer');
        body.append(questionBody(q), opts.el, explanation(q, false));
      });
      return d;
    })));
}

function blankButton(r: MockResult): HTMLElement | null {
  const blanks = r.questions.filter((q) => !q.answer);
  if (!blanks.length) return null;
  const btn = h('button', { type: 'button', class: 'btn btn--white' }, icon('errors'), `Add my ${blanks.length} blank${blanks.length > 1 ? 's' : ''} to the Error Log`) as HTMLButtonElement;
  btn.addEventListener('click', () => {
    const d = today();
    update((s) => { for (const q of blanks) if (!s.errorLog[q.qid] || s.errorLog[q.qid].stage === 3) logMistake(s, q.qid, q.topic, d); });
    btn.disabled = true;
    btn.textContent = 'Added: they come back tomorrow';
  });
  return btn;
}

export { textOn };
