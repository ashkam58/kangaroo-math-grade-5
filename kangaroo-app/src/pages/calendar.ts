// The plan: four phases and every day to Kangaroo Day. Missed days are never red.

import { get, today } from '../core/store';
import { dow, fromISO, monthName, prettyDate, shortDate, type ISODate } from '../core/dates';
import { textOn, tint, TOPIC } from '../core/topics';
import { buildSchedule, type DayPlan } from '../plan/calendar';
import { PHASES, type LessonDef } from '../plan/lessons';
import { h, clear } from '../ui/h';
import { icon } from '../ui/icons';
import { propIcon, roo } from '../ui/mascot';

export function calendarPage(root: HTMLElement) {
  const s = get();
  const t = today();
  const sched = buildSchedule(s, t);
  const detail = h('div', { class: 'day-detail', 'aria-live': 'polite' });

  root.append(
    h('div', { class: 'page-title' }, roo('map', 'idle'),
      h('div', null, h('h1', null, 'The plan'), h('p', null, `${sched.days.length - 1} days from ${shortDate(s.settings.startDate)} to Kangaroo Day on ${shortDate(s.settings.contestDate)}.`))));

  if (sched.behind > 0) {
    root.append(h('div', { class: 'banner banner--tip' }, icon('info'),
      h('div', null, h('b', null, 'Catch-up mode: '), `${sched.behind} lesson${sched.behind === 1 ? '' : 's'} slid forward and the plan moved along.`,
        sched.folded.length ? ` To make room, ${sched.folded.length} lower-priority day${sched.folded.length === 1 ? '' : 's'} went to the Extra-practice shelf: ${sched.folded.map((f) => f.title).join(', ')}.` : '',
        ' Nothing is lost.')));
  }

  root.append(
    h('div', { class: 'phase-strip' }, PHASES.map((p) =>
      h('div', { style: { '--c': tint(p.colour, 0.55) } }, h('b', null, `Phase ${p.n}: ${p.name}`), h('span', null, `${shortDate(p.from)} – ${shortDate(p.to)}`)))),
    h('div', { class: 'legend', 'aria-label': 'Key' },
      h('span', { class: 'pill' }, icon('mock'), 'Saturday mock'),
      h('span', { class: 'pill' }, icon('moon'), 'Sunday: rest + Error-Log'),
      h('span', { class: 'pill' }, icon('snow'), 'Light day'),
      h('span', { class: 'pill', style: 'background:#D6F5E2' }, '✓ Done'),
      s.settings.spatialSnackFridays ? h('span', { class: 'pill' }, propIcon('cube', 24), 'Friday spatial snack') : null),
    detail);

  const showDetail = (d: DayPlan) => {
    clear(detail);
    detail.append(dayDetail(d, sched.plannedDate));
    detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  // Months from the start month to the contest month.
  const first = fromISO(s.settings.startDate);
  const last = fromISO(s.settings.contestDate);
  for (let y = first.getFullYear(), mth = first.getMonth(); y < last.getFullYear() || (y === last.getFullYear() && mth <= last.getMonth()); mth === 11 ? (y++, mth = 0) : mth++) {
    root.append(monthGrid(y, mth, sched.byDate, t, showDetail));
  }

  const td = sched.byDate[t];
  if (td) showDetail(td);
}

function monthGrid(y: number, m: number, byDate: Record<ISODate, DayPlan>, t: ISODate, onPick: (d: DayPlan) => void): HTMLElement {
  const grid = h('div', { class: 'cal' });
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d) => grid.append(h('div', { class: 'cal__dow', 'aria-hidden': 'true' }, d)));
  const daysIn = new Date(y, m + 1, 0).getDate();
  const firstIso = iso(y, m, 1);
  const lead = (dow(firstIso) + 6) % 7; // Monday-first
  for (let i = 0; i < lead; i++) grid.append(h('div', { class: 'cal__day cal__day--blank', 'aria-hidden': 'true' }));
  for (let d = 1; d <= daysIn; d++) {
    const date = iso(y, m, d);
    const plan = byDate[date];
    grid.append(plan ? dayCell(plan, t, onPick) : h('div', { class: 'cal__day cal__day--blank', 'aria-hidden': 'true' }));
  }
  return h('section', { class: 'month', 'aria-label': `${monthName(m)} ${y}` }, h('h2', null, `${monthName(m)} ${y}`), grid);
}

function iso(y: number, m: number, d: number): ISODate {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function chip(l: LessonDef): HTMLElement {
  const tp = TOPIC[l.topic];
  const label = l.kind === 'topic' ? tp.short : l.kind === 'weak' ? 'Boost' : l.kind === 'blitz' ? 'Blitz' : l.kind === 'mockday' ? 'Mock' : l.kind === 'mixed' ? 'Mixed' : 'Strategy';
  return h('span', { class: 'cal__chip', style: { '--c': tp.colour, '--cf': textOn(tp.colour) } }, propIcon(tp.prop, 22), h('span', null, label));
}

function dayCell(d: DayPlan, t: ISODate, onPick: (d: DayPlan) => void): HTMLElement {
  const n = fromISO(d.date).getDate();
  const cls = ['cal__day', `cal__day--${d.type}`, d.status === 'past' ? 'cal__day--past' : '', d.date === t ? 'cal__day--today' : ''].join(' ');
  const parts: (HTMLElement | SVGSVGElement | string | null)[] = [h('span', { class: 'cal__n' }, String(n))];
  let doneAll = false;
  if (d.type === 'topic') {
    d.lessons.forEach((l) => parts.push(chip(l)));
    doneAll = d.lessons.length > 0 && d.lessons.every((l) => d.done.includes(l.id));
  } else if (d.type === 'mock' && d.mock) {
    parts.push(h('span', { class: 'cal__chip', style: { '--c': '#FFC93C', '--cf': '#1F1646' } }, icon('mock'), h('span', null, d.mock.kind === 'paper' ? `Paper ${d.mock.paperYear}` : d.mock.kind === 'mini' ? 'Mini mock' : 'Full mock')));
    doneAll = !!d.mockDone;
  } else if (d.type === 'rest') {
    parts.push(h('span', { class: 'cal__note' }, icon('moon'), ' Rest'));
  } else if (d.type === 'light') {
    parts.push(h('span', { class: 'cal__note' }, icon('snow'), ' Light'));
  } else if (d.type === 'contest') {
    parts.push(h('span', { class: 'cal__note' }, icon('trophy'), ' Kangaroo Day!'));
  }
  if (doneAll) parts.push(h('span', { class: 'cal__done', 'aria-label': 'done' }, icon('check')));
  const label = `${prettyDate(d.date)}: ${describe(d)}`;
  return h('button', { type: 'button', class: cls, 'aria-label': label, onclick: () => onPick(d) }, ...parts);
}

function describe(d: DayPlan): string {
  switch (d.type) {
    case 'topic': return d.lessons.length ? d.lessons.map((l) => l.title).join(' and ') : 'free day';
    case 'mock': return d.mock?.label ?? 'mock';
    case 'rest': return 'rest day and Error-Log review';
    case 'light': return 'light day';
    case 'contest': return 'the contest';
  }
}

function dayDetail(d: DayPlan, planned: Record<string, ISODate>): HTMLElement {
  const body: (HTMLElement | string)[] = [];
  if (d.type === 'topic') {
    if (!d.lessons.length) {
      body.push(h('p', null, d.status === 'past' ? 'A free day. That is fine: the plan moved forward by itself.' : 'A free day.'));
    }
    d.lessons.forEach((l) => {
      const tp = TOPIC[l.topic];
      const done = d.done.includes(l.id);
      const p = planned[l.id];
      body.push(h('div', { style: 'display:flex;gap:14px;align-items:center;margin:0 0 12px' },
        h('span', { style: `background:${tp.colour};border:3px solid #1F1646;border-radius:50%;width:62px;height:62px;display:grid;place-items:center;flex:none` }, propIcon(tp.prop, 44)),
        h('div', null,
          h('b', { style: 'font-family:var(--font-head);font-size:24px;font-weight:600' }, l.title),
          h('div', { style: 'font-size:18px' }, `${tp.name} · Phase ${l.phase}`, done ? ' · ✓ done' : '', p && p < d.date && !done ? ` · first planned for ${shortDate(p)}` : ''))));
    });
    if (d.snack) body.push(h('p', null, h('b', null, 'Friday spatial snack: '), `the warm-up is 10 minutes in the ${d.snack.title}.`));
  } else if (d.type === 'mock' && d.mock) {
    body.push(h('p', null, h('b', null, d.mock.label), d.mockDone ? ' · ✓ done' : ''),
      h('p', null, d.mock.kind === 'paper'
        ? `Open the ${d.mock.paperYear} Grade 5–6 PDF, time yourself for 75 minutes, then type your answers into Past papers.`
        : `${d.mock.questions} questions in ${d.mock.minutes} minutes, scored by Kangaroo rules.`));
  } else if (d.type === 'rest') {
    body.push(h('p', null, 'Rest your brain. A short Error-Log review keeps old mistakes from coming back.'));
  } else if (d.type === 'light') {
    body.push(h('p', null, 'Just a short warm-up and your recap cards.'));
  } else {
    body.push(h('p', null, 'Contest day. Good luck!'));
  }
  return h('section', { class: 'sticker', style: { background: '#fff' } },
    h('h2', { style: 'font-size:28px' }, prettyDate(d.date)), ...body);
}
