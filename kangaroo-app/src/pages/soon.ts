// Friendly placeholders for rooms that later build stages fill in.

import type { Prop } from '../core/topics';
import { h } from '../ui/h';
import { icon } from '../ui/icons';
import { roo } from '../ui/mascot';

export function soonPage(title: string, stage: string, prop: Prop, what: string[]) {
  return (root: HTMLElement) => {
    root.append(h('section', { class: 'sticker soon-room', style: { background: '#F1EEFF' } },
      roo(prop, 'think'),
      h('h1', null, title),
      h('p', { style: 'font-size:22px' }, `Roo is still building this room. It opens in ${stage}.`),
      h('ul', { style: 'text-align:left;max-width:640px;margin:0 auto 20px' }, what.map((w) => h('li', null, w))),
      h('a', { class: 'btn', href: '#/' }, icon('home'), 'Back home')));
  };
}

export function libraryPage(root: HTMLElement) {
  const tiles: [string, string, string, string, string | null][] = [
    ['#/vault', 'Formula Vault', 'Searchable facts and rules, plus flashcards.', '#FFC93C', 'Stage 5'],
    ['#/tables', 'Tables', 'Times-table heatmap, squares, cubes, primes, fractions.', '#2BA8F5', 'Stage 5'],
    ['#/priority', 'Priority Guide', 'What to master, memorise, or skip, with the paper chart.', '#2EBD6B', 'Stage 5'],
    ['#/papers', 'Past papers', 'Enter answers for 2020–2025 and see your Kangaroo score.', '#C5E063', null],
    ['#/errors', 'Error Log', 'Missed questions come back after 1, 3 and 7 days.', '#FF8A3D', null],
    ['#/practice', 'Practice gym', 'Any topic, any points band, and mock tests.', '#FF5A5F', null],
  ];
  root.append(
    h('div', { class: 'page-title' }, roo('tiles', 'idle'), h('div', null, h('h1', null, 'Library'), h('p', null, 'Facts to memorise and papers to try.'))),
    h('nav', { class: 'rooms', 'aria-label': 'Library rooms' },
      tiles.map(([href, t, line, c, st]) => h('a', { class: 'room', href, style: { '--c': c } },
        st ? h('span', { class: 'soon' }, `Opens in ${st}`) : null, h('b', null, t), h('span', null, line)))));
}
