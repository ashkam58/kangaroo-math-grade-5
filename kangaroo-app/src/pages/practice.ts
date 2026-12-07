// The practice gym: any topic, any band, any time. Also the doors to the mocks.

import { BANK } from '../bank';
import { freePractice, topicAccuracy } from '../bank/select';
import { get, today } from '../core/store';
import type { Band } from '../core/scoring';
import { TOPIC, TOPICS, textOn, tint, type TopicId } from '../core/topics';
import { generatorsFor } from '../gen/questions';
import { h, clear } from '../ui/h';
import { icon } from '../ui/icons';
import { roo, propIcon } from '../ui/mascot';
import { runSession } from './session';

const BANDS: [Band | 'mixed', string][] = [['mixed', 'Mixed'], ['A', '3 points'], ['B', '4 points'], ['C', '5 points']];

function params(): URLSearchParams { return new URLSearchParams(location.hash.split('?')[1] ?? ''); }

export function practiceGym(root: HTMLElement) {
  const acc = topicAccuracy(get());
  let band: Band | 'mixed' = (params().get('band') as Band) || 'mixed';
  const grid = h('nav', { class: 'topic-grid', 'aria-label': 'Topics' });
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Points band' });

  const paint = () => {
    clear(seg);
    BANDS.forEach(([b, label]) => seg.append(h('button', { type: 'button', 'aria-pressed': String(band === b), onclick: () => { band = b; paint(); } }, label)));
    clear(grid);
    grid.append(h('a', { class: 'topic-tile topic-tile--mix', href: `#/practice/mixed?band=${band}` },
      h('span', { class: 'topic-tile__icon' }, icon('practice')), h('b', null, 'Mixed bag'), h('span', null, 'Like a real paper: a bit of everything')));
    for (const t of TOPICS) {
      if (t.id === 'strategy') continue;
      const n = BANK.filter((q) => q.topic === t.id).length;
      const gen = generatorsFor(t.id).length > 0;
      const a = acc[t.id];
      grid.append(h('a', { class: 'topic-tile', href: `#/practice/${t.id}?band=${band}`, style: { '--c': t.colour, '--cf': textOn(t.colour), '--t': tint(t.colour, 0.82) } },
        h('span', { class: 'topic-tile__icon' }, propIcon(t.prop, 46)),
        h('b', null, t.name),
        h('span', null, `${n} questions${gen ? ' + endless new ones' : ''}`),
        a ? h('span', { class: 'topic-tile__acc' }, `${Math.round((a.right / a.total) * 100)}% right (${a.total} tried)`) : null));
    }
  };
  paint();

  const freeMocks = get().mocks.filter((m) => m.id.startsWith('free-')).length;
  root.append(
    h('div', { class: 'page-title' }, roo('tiles', 'wave'), h('div', null, h('h1', null, 'Practice gym'), h('p', null, 'Pick a topic and a points band. 7 questions each time.'))),
    h('div', { class: 'field' }, h('span', { class: 'label' }, 'Points band'), seg),
    grid,
    h('section', { class: 'sticker', style: { background: '#FFF4D1', marginTop: '30px' } },
      h('h2', null, 'Mock tests'),
      h('p', null, 'Real timer and real Kangaroo scoring: +3, +4 or +5 for a right answer, −1 for a wrong one, 0 for a blank.'),
      h('div', { class: 'btn-row' },
        h('a', { class: 'btn', href: `#/mock/free-mini-${freeMocks + 1}` }, icon('mock'), 'Mini mock: 15 questions, 35 min'),
        h('a', { class: 'btn btn--white', href: `#/mock/free-full-${freeMocks + 1}` }, icon('mock'), 'Full mock: 30 questions, 75 min'),
        h('a', { class: 'btn btn--white', href: '#/papers' }, icon('paper'), 'Past papers'),
        h('a', { class: 'btn btn--white', href: '#/errors' }, icon('errors'), 'Error Log'))));
}

export function freeSession(root: HTMLElement, p: string[]) {
  const topic = p[0] as TopicId | 'mixed';
  if (topic !== 'mixed' && !TOPIC[topic]) { location.replace('#/practice'); return; }
  const band = ((params().get('band') as Band | null) ?? 'mixed') as Band | 'mixed';
  const name = topic === 'mixed' ? 'Mixed bag' : TOPIC[topic].name;
  const key = `free/${topic}/${band}`;
  return runSession(root, {
    key, kind: 'free', title: `${name}${band === 'mixed' ? '' : ` · ${band === 'A' ? 3 : band === 'B' ? 4 : 5} points`}`,
    build: () => freePractice(get(), topic, band, `${key}/${today()}/${Date.now()}`),
    back: { href: '#/practice', label: 'Back to the gym' },
    next: { href: `#/practice/${topic}?band=${band}`, label: 'Another 7' },
  });
}
