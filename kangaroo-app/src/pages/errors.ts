// The Error Log: what is due today, what comes back later, and what is mastered.

import { getQuestion } from '../bank';
import { dueOn, mastered, paperRef, waiting } from '../core/errorlog';
import { get, today, update, type ErrorEntry } from '../core/store';
import { markStep } from '../core/progress';
import { daysBetween, shortDate } from '../core/dates';
import { TOPIC, textOn } from '../core/topics';
import { PAPER_BY_YEAR } from '../data/papers';
import { h } from '../ui/h';
import { icon } from '../ui/icons';
import { roo, propIcon } from '../ui/mascot';
import { plain } from '../ui/rich';
import { runSession } from './session';
import { maybeDayBonus } from '../plan/bonus';
import { toast } from '../ui/fx';

function params(): URLSearchParams { return new URLSearchParams(location.hash.split('?')[1] ?? ''); }

export function errorsPage(root: HTMLElement) {
  const s = get();
  const t = today();
  const forKey = params().get('for') ?? '';
  const due = dueOn(s, t);
  const later = waiting(s, t);
  const done = mastered(s);

  root.append(
    h('div', { class: 'page-title' }, roo('magnifier', due.length ? 'think' : 'cheer'),
      h('div', null, h('h1', null, 'Error Log'), h('p', null, 'Every missed question comes back after 1 day, then 3 days, then 7 days. Right on the 7-day re-test means mastered.'))),
    h('div', { class: 'stat-row' },
      stat(String(due.length), 'due today', '#FFC93C'),
      stat(String(later.length), 'waiting', '#7CC4FA'),
      stat(String(done.length), 'mastered', '#7ADBA0')));

  if (due.length) {
    root.append(h('div', { class: 'btn-row', style: 'margin:0 0 26px' },
      h('a', { class: 'btn btn--big', href: `#/errors/review${forKey ? `?for=${forKey}` : ''}` }, icon('play'), `Start today's review (${Math.min(due.length, 12)})`)));
  } else {
    root.append(h('div', { class: 'banner banner--good' }, icon('check'),
      h('div', null, h('b', null, 'Nothing is due today. '), Object.keys(s.errorLog).length ? 'Your missed questions are resting until their re-test day.' : 'When you miss a question in practice or a mock, it lands here and comes back later.')));
    if (forKey && !s.lessons[forKey]?.steps.practice) {
      root.append(h('div', { class: 'btn-row', style: 'margin:0 0 26px' },
        h('button', { type: 'button', class: 'btn btn--good', onclick: () => { markStep(forKey, 'practice'); if (maybeDayBonus()) toast('Rest day done!', 'good'); location.hash = '#/today'; } }, icon('check'), 'Mark today\'s review as done')));
    }
  }

  if (due.length) root.append(section('Due today', due, t));
  if (later.length) root.append(section('Coming back later', later, t));
  if (done.length) {
    root.append(h('details', { class: 'sticker why', style: { marginTop: '20px' } },
      h('summary', null, `Mastered (${done.length})`),
      h('ul', { class: 'elog' }, done.map((e) => row(e, t)))));
  }
}

function stat(n: string, label: string, c: string): HTMLElement {
  return h('div', { class: 'stat', style: { '--c': c } }, h('b', null, n), h('span', null, label));
}

function section(title: string, list: ErrorEntry[], t: string): HTMLElement {
  return h('section', { class: 'sticker', style: { marginBottom: '22px' } }, h('h2', null, title), h('ul', { class: 'elog' }, list.map((e) => row(e, t))));
}

function row(e: ErrorEntry, t: string): HTMLElement {
  const tp = TOPIC[e.topic];
  const pr = paperRef(e.qid);
  const q = pr ? undefined : getQuestion(e.qid);
  const what = pr ? `${PAPER_BY_YEAR[pr.year]?.title ?? pr.year} paper, question ${pr.n}` : q ? shorten(plain(q.text), 90) : e.qid;
  const when = e.stage >= 3 ? 'mastered' : e.due <= t ? 'due now' : `back in ${daysBetween(t, e.due)} day${daysBetween(t, e.due) === 1 ? '' : 's'} (${shortDate(e.due)})`;
  return h('li', { class: 'elog__row' },
    h('span', { class: 'elog__chip', style: { background: tp.colour, color: textOn(tp.colour) } }, propIcon(tp.prop, 26), tp.short),
    h('span', { class: 'elog__what' }, what),
    h('span', { class: 'elog__stages', 'aria-label': `Re-tests passed: ${Math.min(3, e.stage)} of 3` },
      [1, 3, 7].map((d, i) => h('span', { class: `elog__stage ${e.stage > i ? 'on' : ''}` }, `${d}d`))),
    h('span', { class: 'elog__when' }, when));
}

function shorten(s: string, n: number): string { const one = s.replace(/\s+/g, ' '); return one.length > n ? `${one.slice(0, n - 1)}…` : one; }

export function errorReview(root: HTMLElement) {
  const forKey = params().get('for') ?? '';
  return runSession(root, {
    key: `review/${today()}`, kind: 'review', title: 'Error-Log review',
    build: () => dueOn(get(), today()).slice(0, 12).map((e) => e.qid),
    onDone: () => { if (forKey) markStep(forKey, 'practice'); },
    back: { href: '#/errors', label: 'Back to the Error Log' },
    next: { href: forKey ? '#/today' : '#/errors', label: forKey ? 'Back to today' : 'See the Error Log' },
  });
}

/** Tests and the Parent corner can clear an entry. */
export function forget(qid: string) { update((s) => { delete s.errorLog[qid]; }); }
