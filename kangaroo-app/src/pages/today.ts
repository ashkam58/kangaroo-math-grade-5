// Today: the five rounds of the daily loop, game-show style.

import { today } from '../core/store';
import { prettyDate } from '../core/dates';
import { textOn, tint, TOPIC } from '../core/topics';
import { missionFor, type Round } from '../plan/mission';
import { labsForTopic } from '../labs/registry';
import { h } from '../ui/h';
import { icon } from '../ui/icons';
import { roo, propIcon } from '../ui/mascot';

const ROUND_COLOURS = ['#FFC93C', '#2BA8F5', '#FF5A5F', '#E35FD3', '#2EBD6B'];

export function todayPage(root: HTMLElement) {
  const t = today();
  const m = missionFor(t);
  const c = m.topic.colour;

  root.append(
    h('section', { class: 'today-head', style: { '--c': c, '--t': tint(c, 0.78) } },
      roo(m.topic.prop, m.allDone ? 'cheer' : 'hop'),
      h('div', null,
        h('p', { class: 'ticket__kicker' }, h('span', null, prettyDate(t)),
          m.lesson ? h('span', { class: 'pill', style: { background: c, color: textOn(c) } }, propIcon(m.topic.prop, 24), m.topic.name) : null),
        h('h1', null, m.title),
        h('p', { style: 'font-size:22px;margin:0' }, m.subtitle))));

  if (m.kind === 'contest') {
    root.append(contestChecklist());
    return;
  }

  if (m.rounds.length) {
    root.append(
      h('ol', { class: 'rounds', 'aria-label': 'Rounds' },
        m.rounds.map((r, i) => roundRow(r, i))));
  }

  const labs = m.lesson ? labsForTopic(m.lesson.topic) : [];
  if (labs.length && m.kind === 'lesson') {
    root.append(h('section', { class: 'lab-corner', style: { '--c': c, '--t': tint(c, 0.86) } },
      h('div', null, h('h2', null, 'Lab corner'), h('p', null, "Stuck, or curious? Play with today's idea with your hands.")),
      h('div', { class: 'btn-row' }, labs.map((lab) => h('a', { class: 'btn btn--white', href: `#/lab/${lab.id}` }, icon('labs'), lab.title)))));
  }

  if (m.allDone) {
    root.append(h('div', { class: 'banner banner--good' }, icon('trophy'),
      h('div', null, h('b', null, 'Every round done today. '), 'Brilliant work. Rest now, or hop ahead to the next lesson if you feel like more.')));
  }

  const next = m.schedule.remaining.find((l) => l.id !== m.lesson?.id);
  if (next && (m.allDone || m.kind === 'rest' || m.kind === 'mock')) {
    const nt = TOPIC[next.topic];
    root.append(h('section', { class: 'sticker', style: { background: tint(nt.colour, 0.85) } },
      h('h2', null, 'Feeling strong? Hop ahead'),
      h('p', null, `Next on the plan: `, h('b', null, next.title), '. Doing it early is fine: the calendar adjusts by itself.'),
      h('a', { class: 'btn', href: `#/lesson/${next.id}/practice`, style: { '--c': nt.colour, '--cf': textOn(nt.colour) } }, propIcon(nt.prop, 30), 'Start it')));
  }
}

function roundRow(r: Round, i: number): HTMLElement {
  const colour = ROUND_COLOURS[i % ROUND_COLOURS.length];
  let action: HTMLElement;
  if (r.comingIn) {
    action = h('span', { class: 'later-note' }, `Opens in ${r.comingIn}`);
  } else if (r.done) {
    action = h('a', { class: 'btn btn--small btn--white', href: r.href ?? '#/today' }, 'Play again');
  } else {
    action = h('a', { class: 'btn', href: r.href ?? '#/today', style: { '--c': colour } }, icon('play'), 'Play');
  }
  return h('li', { class: `round ${r.done ? 'round--done' : ''} ${r.comingIn ? 'round--later' : ''}`, style: { '--rc': colour } },
    h('span', { class: 'round__num', 'aria-hidden': 'true' }, r.done ? icon('check') : String(i + 1)),
    h('div', null,
      h('h3', null, r.name, r.done ? h('span', { class: 'sr-only' }, ' (done)') : null),
      h('p', null, h('b', null, r.minutes), ' · ', r.what)),
    action);
}

function contestChecklist(): HTMLElement {
  const items = [
    'Two sharp pencils, an eraser, and a watch without alarms.',
    'Eat breakfast. Arrive early and calm.',
    'Do 1–10 first, but skip anything that takes over 2 minutes.',
    'Mark the ones you skip. Come back after a first pass.',
    'Guess only after crossing out at least two options.',
    'Last 5 minutes: check every answer is on the answer sheet.',
  ];
  return h('section', { class: 'sticker' },
    h('h2', null, 'Contest-morning checklist'),
    h('ul', { style: 'font-size:22px' }, items.map((x) => h('li', null, x))));
}
