// Runs a set of questions one at a time: practice, the brain twister, free
// practice and Error-Log reviews.
//
// First try right: XP and stars. Wrong: a tip and one more go. Wrong again
// (or "Show me how"): the explanation step by step, and the question goes
// to the Error Log to come back after 1, 3 and 7 days.

import { getQuestion } from '../bank';
import type { Question } from '../bank/types';
import { LETTERS } from '../bank/types';
import { get, today, update, type Session, type SessionItem } from '../core/store';
import { award, spendStars } from '../core/progress';
import { HINT_COST, STARS, XP } from '../core/scoring';
import { logMistake, paperRef, reviewResult } from '../core/errorlog';
import { sfx } from '../core/audio';
import { textOn, TOPIC } from '../core/topics';
import { PAPER_BY_YEAR } from '../data/papers';
import { celebrate, toast } from '../ui/fx';
import { h, clear } from '../ui/h';
import { icon } from '../ui/icons';
import { roo } from '../ui/mascot';
import { bandBadge, explanation, optionButtons, questionBody, topicChip, trickTag } from '../ui/qcard';
import { maybeDayBonus } from '../plan/bonus';

export interface SessionConfig {
  /** Where the session is saved, e.g. "digits-1/practice". */
  key: string;
  kind: Session['kind'];
  title: string;
  /** Question ids for a fresh session. */
  build: () => string[];
  /** Called once when the last question is finished. */
  onDone?: (s: Session) => void;
  back: { href: string; label: string };
  next?: { href: string; label: string };
  intro?: HTMLElement;
}

export function runSession(root: HTMLElement, cfg: SessionConfig): () => void {
  let cleanupKeys: (() => void) | null = null;

  const ensure = (): Session | null => {
    const existing = get().sessions[cfg.key];
    if (existing && existing.items.length) return existing;
    const ids = cfg.build().filter(Boolean);
    if (!ids.length) return null;
    const sess: Session = {
      kind: cfg.kind, key: cfg.key, title: cfg.title, started: today(), idx: 0, xp: 0, stars: 0,
      items: ids.map((qid) => ({ qid, tries: 0, hint: false, result: null, ms: 0 })),
    };
    update((s) => { s.sessions[cfg.key] = sess; });
    return get().sessions[cfg.key];
  };

  const show = () => {
    if (cleanupKeys) { cleanupKeys(); cleanupKeys = null; }
    clear(root);
    const sess = ensure();
    if (!sess) {
      root.append(h('section', { class: 'sticker soon-room' }, roo('magnifier', 'think'), h('h1', null, cfg.title),
        h('p', null, 'There is nothing here right now.'), h('a', { class: 'btn', href: cfg.back.href }, icon('back'), cfg.back.label)));
      return;
    }
    if (sess.idx >= sess.items.length) { finish(sess); return; }
    const item = sess.items[sess.idx];
    const paper = paperRef(item.qid);
    if (paper) { cleanupKeys = paperCard(root, sess, item, paper, advance, cfg); return; }
    const q = getQuestion(item.qid);
    if (!q) { advance(); return; }
    cleanupKeys = questionCard(root, sess, item, q, advance, cfg);
  };

  const advance = () => {
    update((s) => { const ss = s.sessions[cfg.key]; if (ss) ss.idx++; });
    show();
    window.scrollTo(0, 0);
    root.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  const finish = (sess: Session) => {
    const items = sess.items;
    const right = items.filter((i) => i.result === 'right').length;
    const retry = items.filter((i) => i.result === 'retry').length;
    const missed = items.filter((i) => i.result === 'wrong').length;
    update((s) => { delete s.sessions[cfg.key]; });
    cfg.onDone?.(sess);
    const bonus = maybeDayBonus();
    const great = right >= Math.ceil(items.length * 0.7);
    if (great || bonus) { celebrate(bonus); sfx.fanfare(); } else sfx.star();
    if (bonus) toast(`Every round done today! +${XP.dayDone} XP`, 'good', 5000);

    const isReview = cfg.kind === 'review';
    root.append(
      h('div', { class: 'page-title' }, roo('trophy', 'cheer'),
        h('div', null, h('h1', null, items.length === 1 ? 'Done!' : great ? 'Fantastic round!' : 'Round complete'),
          h('p', null, isReview ? 'Every re-test makes the idea stick a little more.' : great ? 'You really know this.' : 'Every miss is now in your Error Log, so it will come back when you are ready.'))),
      h('section', { class: 'sticker sprint-end', style: { background: '#FFF4D1' } },
        h('div', { class: 'btn-row', style: 'justify-content:center;gap:40px;margin-bottom:18px' },
          h('div', null, h('div', { class: 'big-num' }, `${right}/${items.length}`), 'right first time'),
          retry ? h('div', null, h('div', { class: 'big-num' }, String(retry)), 'on the second go') : null,
          h('div', null, h('div', { class: 'big-num' }, `+${sess.xp}`), 'XP'),
          h('div', null, h('div', { class: 'big-num' }, `+${sess.stars}`), 'stars')),
        h('ul', { class: 'result-dots', 'aria-label': 'Results' }, items.map((it, i) => {
          const q = getQuestion(it.qid);
          const pr = paperRef(it.qid);
          const name = q ? TOPIC[q.topic].short : pr ? `Paper ${pr.year} Q${pr.n}` : '';
          return h('li', { class: `rd rd--${it.result ?? 'wrong'}` }, h('b', null, String(i + 1)), it.result === 'right' ? '✓' : it.result === 'retry' ? '↺' : '✗', h('span', null, name));
        })),
        missed && !isReview ? h('p', null, `${missed} question${missed > 1 ? 's' : ''} went to the Error Log. They come back tomorrow.`) : null,
        h('div', { class: 'btn-row', style: 'justify-content:center' },
          cfg.next ? h('a', { class: 'btn btn--big btn--good', href: cfg.next.href }, cfg.next.label, icon('next')) : null,
          h('a', { class: 'btn btn--white', href: cfg.back.href }, icon('back'), cfg.back.label))));
  };

  if (cfg.intro && !get().sessions[cfg.key]) {
    clear(root);
    root.append(cfg.intro);
    cfg.intro.querySelector('[data-start]')?.addEventListener('click', show);
  } else {
    show();
  }
  return () => { if (cleanupKeys) cleanupKeys(); };
}

function progressBar(sess: Session): HTMLElement {
  return h('ol', { class: 'qdots', 'aria-label': `Question ${sess.idx + 1} of ${sess.items.length}` },
    sess.items.map((it, i) => h('li', { class: `qdot ${i === sess.idx ? 'qdot--now' : ''} ${it.result ? `qdot--${it.result}` : ''}`, 'aria-hidden': 'true' })));
}

function header(sess: Session, cfg: SessionConfig): HTMLElement {
  return h('div', { class: 'session-head' },
    h('a', { class: 'icon-link', href: cfg.back.href, 'aria-label': cfg.back.label }, icon('back')),
    h('div', { class: 'session-head__mid' },
      h('h1', { class: 'session-title' }, cfg.title),
      h('div', { class: 'session-head__row' }, h('span', { class: 'session-count' }, `Question ${sess.idx + 1} of ${sess.items.length}`), progressBar(sess))));
}

function saveItem(key: string, patch: Partial<SessionItem>, xp = 0, stars = 0) {
  update((s) => {
    const ss = s.sessions[key];
    if (!ss) return;
    Object.assign(ss.items[ss.idx], patch);
    ss.xp += xp; ss.stars += stars;
  });
}

function questionCard(root: HTMLElement, sess: Session, item: SessionItem, q: Question, next: () => void, cfg: SessionConfig): () => void {
  const isReview = cfg.kind === 'review';
  const shownAt = performance.now();
  let tries = 0;
  let hinted = item.hint;
  let done = false;

  const feedback = h('div', { class: 'q-feedback', 'aria-live': 'polite' });
  const hintBox = h('div', { class: 'hint-bubble', hidden: !hinted }, h('b', null, 'Hint: '), q.hint);
  const opts = optionButtons(q, (i) => pick(i));
  const hintBtn = h('button', { type: 'button', class: 'btn btn--small btn--white' }) as HTMLButtonElement;
  const showBtn = h('button', { type: 'button', class: 'btn btn--small btn--white', onclick: () => reveal(true) }, icon('info'), 'Show me how');
  const nextBtn = h('button', { type: 'button', class: 'btn btn--big btn--good next-btn', hidden: true, onclick: next },
    sess.idx + 1 >= sess.items.length ? 'See my results' : 'Next question', icon('next')) as HTMLButtonElement;

  const paintHint = () => {
    clear(hintBtn);
    const stars = get().stars;
    if (hinted) { hintBtn.hidden = true; return; }
    hintBtn.append(icon('star'), stars >= HINT_COST ? `Hint (costs ${HINT_COST} ★)` : 'Hint (needs 1 ★)');
    hintBtn.disabled = stars < HINT_COST;
    hintBtn.title = stars < HINT_COST ? 'Win a star with a right answer first, or use "Show me how".' : '';
  };
  hintBtn.addEventListener('click', () => {
    if (hinted || done) return;
    if (!spendStars(HINT_COST)) { toast('You need 1 star for a hint. "Show me how" is always free.', 'tip'); return; }
    hinted = true;
    hintBox.hidden = false;
    saveItem(cfg.key, { hint: true });
    sfx.tap();
    paintHint();
  });
  paintHint();

  const t = TOPIC[q.topic];
  const card = h('section', { class: 'q-card', style: { '--c': t.colour, '--cf': textOn(t.colour) } },
    h('div', { class: 'q-head' }, bandBadge(q.band), topicChip(q.topic), cfg.kind === 'twister' ? h('span', { class: 'pill' }, icon('brain'), 'Brain twister') : null, isReview ? h('span', { class: 'pill' }, icon('errors'), 'Re-test') : null),
    questionBody(q),
    opts.el,
    hintBox,
    feedback,
    h('div', { class: 'q-actions' }, hintBtn, showBtn, nextBtn));

  root.append(header(sess, cfg), card);

  function pick(i: number) {
    if (done) return;
    if (i === q.ans) {
      opts.mark(i, 'right');
      finishItem(tries === 0 ? 'right' : 'retry');
      return;
    }
    tries++;
    opts.mark(i, 'miss');
    opts.buttons[i].disabled = true;
    sfx.wrong();
    if (tries === 1) {
      clear(feedback);
      feedback.append(h('div', { class: 'tip-bubble shake' }, roo('magnifier', 'think'),
        h('div', null, h('b', null, 'Not this one. '), hinted ? `Look again: ${stripMarks(q.steps[0])}` : `Tip: ${q.hint}`, h('br'), h('b', null, 'Have another go!'))));
      saveItem(cfg.key, { tries });
    } else {
      finishItem('wrong');
    }
  }

  function reveal(_byButton: boolean) {
    if (done) return;
    finishItem('wrong');
  }

  function finishItem(result: 'right' | 'retry' | 'wrong') {
    done = true;
    const ms = Math.round(performance.now() - shownAt);
    opts.buttons.forEach((b) => (b.disabled = true));
    opts.mark(q.ans, 'answer');
    hintBtn.hidden = true;
    showBtn.hidden = true;
    let xp = 0, stars = 0;
    const d = today();
    if (isReview) {
      xp = result === 'right' ? XP.reviewFixed : result === 'retry' ? XP.correctRetry : 0;
    } else {
      xp = result === 'right' ? XP.correctFirstTry[q.band] : result === 'retry' ? XP.correctRetry : 0;
      stars = result === 'right' ? STARS[q.band] : 0;
    }
    let stage = -1;
    update((s) => {
      s.attempts.push({ qid: q.id, topic: q.topic, band: q.band, correct: result === 'right', ms, date: d, mode: isReview ? 'review' : cfg.kind === 'twister' ? 'twister' : 'practice', hint: hinted || undefined });
      if (isReview) stage = reviewResult(s, q.id, result === 'right', d);
      else if (result !== 'right') logMistake(s, q.id, q.topic, d);
    });
    saveItem(cfg.key, { result, tries: tries + (result === 'wrong' ? 0 : 1), ms }, xp, stars);
    const res = xp || stars ? award(xp, stars) : { rankedUp: false };
    if (res.rankedUp) { celebrate(true); toast(`New rank: ${res.newRank}!`, 'good', 5000); }

    clear(feedback);
    if (result === 'right') {
      sfx.correct();
      if (q.band === 'C' || stage === 3) celebrate(false);
      feedback.append(
        h('div', { class: 'win-bubble pop-in' }, roo(TOPIC[q.topic].prop, 'cheer'),
          h('div', null,
            h('b', { class: 'win-title' }, pickOne(['Correct!', 'Spot on!', 'Brilliant!', 'Yes!', 'Hop hop hooray!'])),
            h('div', null, xp ? `+${xp} XP` : '', stars ? `  +${stars} ★` : ''),
            stage === 3 ? h('div', null, h('b', null, 'Mastered! '), 'This one is off your Error Log for good.') : stage > 0 ? h('div', null, `Fixed for now. Next re-test in ${[0, 3, 7][stage]} days.`) : null,
            h('div', { style: 'margin-top:8px' }, trickTag(q.trick)))),
        details('Why it works', explanation(q, false)));
    } else if (result === 'retry') {
      sfx.star();
      feedback.append(
        h('div', { class: 'win-bubble pop-in' }, roo(TOPIC[q.topic].prop, 'hop'),
          h('div', null, h('b', { class: 'win-title' }, 'Got it on the second go!'), h('div', null, xp ? `+${xp} XP` : ''),
            isReview ? h('div', null, 'Close! It stays on the 1-day re-test so it sticks.') : null)),
        explanation(q, false));
    } else {
      feedback.append(
        h('div', { class: 'tip-bubble' }, roo(TOPIC[q.topic].prop, 'think'),
          h('div', null, h('b', null, `The answer is ${LETTERS[q.ans]}. `), isReview ? 'No problem: it comes back tomorrow for another try.' : 'Let\'s see how it works. This question goes into your Error Log and comes back tomorrow.')),
        explanation(q, true));
    }
    nextBtn.hidden = false;
    nextBtn.focus({ preventScroll: true });
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toUpperCase();
    const li = 'ABCDE'.indexOf(k);
    const ni = '12345'.indexOf(k);
    if (!done && (li >= 0 || ni >= 0)) { const i = li >= 0 ? li : ni; if (!opts.buttons[i].disabled) { pick(i); e.preventDefault(); } }
    else if (!done && k === 'H') { hintBtn.click(); }
    else if (done && (e.key === 'Enter' || e.key === 'ArrowRight') && document.activeElement !== nextBtn) { next(); e.preventDefault(); }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

/** A re-test of a past-paper question: open the PDF, choose an answer again. */
function paperCard(root: HTMLElement, sess: Session, item: SessionItem, ref: { year: number; n: number }, next: () => void, cfg: SessionConfig): () => void {
  const paper = PAPER_BY_YEAR[ref.year];
  const key = (get().papers[String(ref.year)]?.keyOverride || paper.key)[ref.n - 1];
  const topic = paper.topics[ref.n - 1];
  const band = ref.n <= 10 ? 'A' : ref.n <= 20 ? 'B' : 'C';
  const feedback = h('div', { class: 'q-feedback', 'aria-live': 'polite' });
  const nextBtn = h('button', { type: 'button', class: 'btn btn--big btn--good next-btn', hidden: true, onclick: next },
    sess.idx + 1 >= sess.items.length ? 'See my results' : 'Next question', icon('next')) as HTMLButtonElement;
  const shownAt = performance.now();
  let done = false;
  const buttons = LETTERS.map((L) => h('button', { type: 'button', class: 'opt', onclick: () => choose(L) }, h('span', { class: 'opt__letter' }, L), h('span', { class: 'opt__text' }, `Answer ${L}`)) as HTMLButtonElement);

  function choose(L: string) {
    if (done) return;
    done = true;
    buttons.forEach((b) => (b.disabled = true));
    const ok = L === key;
    buttons['ABCDE'.indexOf(L)].classList.add(ok ? 'opt--right' : 'opt--miss');
    buttons['ABCDE'.indexOf(key)].classList.add('opt--answer');
    const d = today();
    let stage = -1;
    update((s) => {
      s.attempts.push({ qid: item.qid, topic, band, correct: ok, ms: Math.round(performance.now() - shownAt), date: d, mode: 'review' });
      stage = reviewResult(s, item.qid, ok, d);
    });
    const xp = ok ? XP.reviewFixed : 0;
    saveItem(cfg.key, { result: ok ? 'right' : 'wrong', tries: 1 }, xp);
    if (xp) award(xp);
    clear(feedback);
    if (ok) { sfx.correct(); feedback.append(h('div', { class: 'win-bubble pop-in' }, roo(TOPIC[topic].prop, 'cheer'), h('div', null, h('b', { class: 'win-title' }, 'Fixed!'), stage === 3 ? ' Mastered for good.' : ` Next re-test in ${[0, 3, 7][stage]} days.`))); }
    else { sfx.wrong(); feedback.append(h('div', { class: 'tip-bubble' }, roo(TOPIC[topic].prop, 'think'), h('div', null, h('b', null, `The answer is ${key}. `), `Try the ${TOPIC[topic].name} practice, then look at this question again with a grown-up. It comes back tomorrow.`))); }
    nextBtn.hidden = false;
    nextBtn.focus({ preventScroll: true });
  }

  root.append(header(sess, cfg),
    h('section', { class: 'q-card', style: { '--c': TOPIC[topic].colour } },
      h('div', { class: 'q-head' }, bandBadge(band), topicChip(topic), h('span', { class: 'pill' }, icon('paper'), `${paper.year} paper`)),
      h('div', { class: 'q-text' }, h('p', null, `Open the ${paper.title} paper and find `, h('b', null, `question ${ref.n}`), '. You missed it before. Try it again, then pick your answer.')),
      h('p', null, h('a', { class: 'btn btn--small btn--white', href: encodeURI(paper.file), target: '_blank', rel: 'noopener' }, icon('paper'), 'Open the PDF')),
      h('div', { class: 'opts opts--short', role: 'group', 'aria-label': 'Answers' }, buttons),
      feedback,
      h('div', { class: 'q-actions' }, nextBtn)));
  return () => {};
}

function details(summary: string, content: HTMLElement): HTMLElement {
  return h('details', { class: 'why' }, h('summary', null, summary), content);
}

function stripMarks(s: string): string { return s.replace(/\*\*/g, '').replace(/\{(\d+)\/(\d+)\}/g, '$1/$2'); }
function pickOne<T>(xs: T[]): T { return xs[Math.floor(Math.random() * xs.length)]; }
