// Home: the stage. Countdown, today's mission ticket, and the rooms.

import { get, today } from '../core/store';
import { prettyDate, shortDate } from '../core/dates';
import { tint, textOn, TOPIC } from '../core/topics';
import { countdown } from '../plan/calendar';
import { missionFor } from '../plan/mission';
import { h } from '../ui/h';
import { icon, type IconName } from '../ui/icons';
import { roo, propIcon } from '../ui/mascot';
import type { Prop } from '../core/topics';

export function marquee(contestDate: string): { el: HTMLElement; stop: () => void } {
  const cells = {
    days: h('span', { class: 'marquee__num' }),
    hours: h('span', { class: 'marquee__num' }),
    minutes: h('span', { class: 'marquee__num' }),
    seconds: h('span', { class: 'marquee__num' }),
  };
  const label = h('span', { class: 'sr-only' });
  const el = h('div', { class: 'marquee', role: 'timer', 'aria-live': 'off' },
    label,
    h('div', { class: 'marquee__cell marquee__cell--days', 'aria-hidden': 'true' }, cells.days, h('span', { class: 'marquee__lbl' }, 'days')),
    h('div', { class: 'marquee__cell', 'aria-hidden': 'true' }, cells.hours, h('span', { class: 'marquee__lbl' }, 'hours')),
    h('div', { class: 'marquee__cell', 'aria-hidden': 'true' }, cells.minutes, h('span', { class: 'marquee__lbl' }, 'minutes')),
    h('div', { class: 'marquee__cell', 'aria-hidden': 'true' }, cells.seconds, h('span', { class: 'marquee__lbl' }, 'seconds')),
  );
  const tick = () => {
    const c = countdown(contestDate, new Date());
    cells.days.textContent = String(c.days);
    cells.hours.textContent = String(c.hours).padStart(2, '0');
    cells.minutes.textContent = String(c.minutes).padStart(2, '0');
    cells.seconds.textContent = String(c.seconds).padStart(2, '0');
    label.textContent = c.past ? 'The contest has started.' : `${c.days} days, ${c.hours} hours and ${c.minutes} minutes until the contest.`;
  };
  tick();
  const t = window.setInterval(tick, 1000);
  return { el, stop: () => clearInterval(t) };
}

interface RoomDef { href: string; title: string; line: string; colour: string; prop?: Prop; icon?: IconName; soon?: string }

const ROOMS: RoomDef[] = [
  { href: '#/labs', title: 'Labs', line: '17 hands-on labs: fold, flip, spin, build.', colour: '#E35FD3', icon: 'labs' },
  { href: '#/practice', title: 'Practice', line: 'Pick a topic and a points band.', colour: '#FF5A5F', icon: 'practice' },
  { href: '#/errors', title: 'Error Log', line: 'Missed questions come back after 1, 3, 7 days.', colour: '#FF8A3D', icon: 'errors' },
  { href: '#/vault', title: 'Formula Vault', line: 'Every fact and rule, searchable.', colour: '#FFC93C', icon: 'vault', soon: 'Stage 5' },
  { href: '#/tables', title: 'Tables', line: 'Times-table heatmap, squares, primes.', colour: '#2BA8F5', icon: 'table', soon: 'Stage 5' },
  { href: '#/priority', title: 'Priority Guide', line: 'What to master, memorise, or skip.', colour: '#2EBD6B', icon: 'priority', soon: 'Stage 5' },
  { href: '#/papers', title: 'Past papers', line: 'Score 2020–2025 by Kangaroo rules.', colour: '#C5E063', icon: 'paper' },
  { href: '#/calendar', title: 'The plan', line: '15 weeks to Kangaroo Day.', colour: '#8E6CF0', icon: 'calendar' },
  { href: '#/parent', title: 'Parent corner', line: 'Weekly summary and how to help.', colour: '#48D1E0', icon: 'parent', soon: 'Stage 5' },
];

export function homePage(root: HTMLElement) {
  const s = get();
  const t = today();
  const m = missionFor(t);
  const mq = marquee(s.settings.contestDate);
  const firstName = s.settings.studentName || 'Champion';

  // --- the stage ---
  root.append(
    h('section', { class: 'stage', 'aria-labelledby': 'hello' },
      h('div', { class: 'stage__row' },
        h('div', { class: 'stage__text' },
          h('p', { class: 'stage__hello' }, greeting()),
          h('h1', { class: 'stage__name', id: 'hello' }, `Hi, ${firstName}!`),
          h('p', { class: 'stage__date' },
            `Kangaroo Day is ${prettyDate(s.settings.contestDate, true)}.`,
            h('button', { type: 'button', onclick: () => { location.hash = '#/settings'; } }, 'Change date'))),
        mq.el,
        roo('trophy', 'wave'))));
  root.querySelector('.stage__row .roo')?.classList.add('stage__roo');

  // --- catch-up note: friendly, never red ---
  const behind = m.schedule.behind;
  const folded = m.schedule.folded.length;
  if (behind > 0) {
    root.append(h('div', { class: 'banner banner--tip', role: 'note' }, icon('info'),
      h('div', null, h('b', null, 'Catch-up mode is on. '),
        `${behind} lesson${behind === 1 ? '' : 's'} slid forward, so the plan moved along with you`,
        folded ? `, and ${folded} boost day${folded === 1 ? '' : 's'} near the end ${folded === 1 ? 'was' : 'were'} folded in to make room` : '',
        `. You still finish before ${shortDate(s.settings.contestDate)}.`)));
  }

  // --- today's mission ticket ---
  const c = m.topic.colour;
  const doneCount = m.rounds.filter((r) => r.done).length;
  const ticket = h('section', { class: 'ticket', style: { '--c': c, '--t': tint(c, 0.8) }, 'aria-labelledby': 'mission-title' },
    h('div', { class: 'ticket__roo' }, roo(m.topic.prop, m.allDone ? 'cheer' : 'idle')),
    h('div', null,
      h('p', { class: 'ticket__kicker' },
        h('span', null, missionKicker(m.kind)),
        m.lesson ? h('span', { class: 'pill', style: { background: c, color: textOn(c) } }, propIcon(m.topic.prop, 24), m.topic.name) : null,
        m.day ? h('span', { class: 'pill' }, `Phase ${m.day.phase}`) : null),
      h('h2', { class: 'ticket__title', id: 'mission-title' }, m.title),
      h('p', { class: 'ticket__meta' }, m.subtitle),
      m.rounds.length ? h('ul', { class: 'rounds-mini', 'aria-label': 'Rounds today' },
        m.rounds.map((r) => h('li', { class: r.done ? 'done' : '' }, (r.done ? '✓ ' : '') + r.name))) : null,
      h('div', { class: 'btn-row' },
        m.kind === 'contest' || m.kind === 'after'
          ? h('a', { class: 'btn btn--big', href: '#/today' }, 'Open today')
          : h('a', { class: 'btn btn--big', href: '#/today', style: { '--c': c, '--cf': textOn(c) } },
              m.allDone ? 'All done! See today' : doneCount ? 'Keep hopping' : "Let's hop!", icon('next')),
        h('a', { class: 'btn btn--white', href: '#/calendar' }, icon('calendar'), 'See the plan'))));
  root.append(ticket);

  // --- rooms ---
  root.append(
    h('div', { class: 'section-h' }, h('h2', null, 'Rooms to explore')),
    h('nav', { class: 'rooms', 'aria-label': 'Rooms' },
      ROOMS.map((r) => h('a', { class: 'room', href: r.href, style: { '--c': r.colour, '--cf': textOn(r.colour) } },
        r.soon ? h('span', { class: 'soon' }, `Opens in ${r.soon}`) : null,
        h('span', { class: 'room__icon' }, r.prop ? propIcon(r.prop, 48) : icon(r.icon!)),
        h('b', null, r.title),
        h('span', null, r.line)))));

  return () => mq.stop();
}

function greeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

function missionKicker(kind: string): string {
  switch (kind) {
    case 'mock': return "Today's show: mock test";
    case 'rest': return 'Today: rest day';
    case 'light': return 'Today: light day';
    case 'contest': return 'Today';
    case 'before': return 'Coming up';
    default: return "Today's mission";
  }
}

export { TOPIC };
