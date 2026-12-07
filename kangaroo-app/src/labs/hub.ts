// The Labs room: every lab, grouped by family, with its best challenge score.

import { get } from '../core/store';
import { TOPIC, textOn, tint } from '../core/topics';
import { h } from '../ui/h';
import { icon } from '../ui/icons';
import { roo, propIcon } from '../ui/mascot';
import { FAMILY_NAMES, LABS, labLive, type LabDef } from './registry';

export function labsHub(root: HTMLElement) {
  const s = get();
  const live = LABS.filter((l) => labLive(l.id)).length;
  root.append(h('div', { class: 'page-title' }, roo('gear', 'wave'),
    h('div', null, h('h1', null, 'Labs'), h('p', null, `${live} labs open: play first, then try the 5-puzzle challenge.`))));

  for (const fam of ['spatial', 'number', 'logic'] as const) {
    const list = LABS.filter((l) => l.family === fam);
    root.append(h('div', { class: 'section-h' }, h('h2', null, FAMILY_NAMES[fam])),
      h('nav', { class: 'lab-grid', 'aria-label': FAMILY_NAMES[fam] }, list.map((l) => labCard(l, s.labs[l.id]?.best, s.labs[l.id]?.rounds))));
  }
}

function labCard(l: LabDef, best?: number, rounds?: number): HTMLElement {
  const t = TOPIC[l.topic];
  const live = labLive(l.id);
  return h('a', { class: `lab-card-link ${live ? '' : 'lab-card-link--soon'}`, href: `#/lab/${l.id}`, style: { '--c': t.colour, '--cf': textOn(t.colour), '--t': tint(t.colour, 0.84) }, 'data-lab': l.id },
    live ? null : h('span', { class: 'soon' }, `Opens in Stage ${l.stage}`),
    h('span', { class: 'lab-card-link__icon' }, propIcon(t.prop, 50)),
    h('b', null, l.title),
    h('span', null, l.line),
    h('span', { class: 'lab-card-link__meta' },
      live ? (rounds ? [icon('star'), ` Best ${best ?? 0}/5 · ${rounds} challenge${rounds === 1 ? '' : 's'}`] : 'New: try it!') : '3D, coming soon'));
}
