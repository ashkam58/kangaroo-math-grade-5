// The question card: points badge, topic, the question, its figure and the
// five answer buttons. Used by practice, the brain twister, reviews and mocks.

import type { Question } from '../bank/types';
import { LETTERS } from '../bank/types';
import { BAND_POINTS } from '../core/scoring';
import { textOn, TOPIC } from '../core/topics';
import { labsForTopic } from '../labs/registry';
import { h } from './h';
import { propIcon } from './mascot';
import { rich, plain } from './rich';

export const BAND_COLOUR = { A: '#FFC93C', B: '#7CC4FA', C: '#FF8AC2' } as const;

export function bandBadge(band: 'A' | 'B' | 'C'): HTMLElement {
  return h('span', { class: 'band-badge', style: { '--c': BAND_COLOUR[band] } }, `${BAND_POINTS[band]} points`);
}

export function topicChip(topic: Question['topic']): HTMLElement {
  const t = TOPIC[topic];
  return h('span', { class: 'pill topic-chip', style: { background: t.colour, color: textOn(t.colour) } }, propIcon(t.prop, 24), t.short);
}

export function trickTag(trick: string): HTMLElement {
  return h('span', { class: 'trick-tag' }, h('small', null, 'Kangaroo trick'), trick);
}

/** The question itself: text and figure. */
export function questionBody(q: Question): HTMLElement {
  const body = h('div', { class: 'q-body' }, rich(q.text, 'q-text'));
  if (q.fig) body.append(h('div', { class: 'q-fig', html: q.fig }));
  return body;
}

export interface OptionsView {
  el: HTMLElement;
  buttons: HTMLButtonElement[];
  mark: (i: number, cls: 'right' | 'miss' | 'chosen' | 'answer') => void;
  clear: () => void;
}

/** The five answer buttons. Pictures get bigger tiles. */
export function optionButtons(q: Question, onPick: (i: number) => void): OptionsView {
  const pics = q.opts.some((o) => o.startsWith('<svg'));
  const buttons = q.opts.map((o, i) => {
    const content = o.startsWith('<svg') ? h('span', { class: 'opt__pic', html: o }) : rich(o, 'opt__text');
    const label = o.startsWith('<svg') ? `${LETTERS[i]}: picture ${LETTERS[i]}` : `${LETTERS[i]}: ${plain(o)}`;
    return h('button', { type: 'button', class: 'opt', 'aria-label': label, onclick: () => onPick(i) },
      h('span', { class: 'opt__letter', 'aria-hidden': 'true' }, LETTERS[i]), content) as HTMLButtonElement;
  });
  const el = h('div', { class: `opts ${pics ? 'opts--pics' : ''} ${q.opts.every((o) => o.length <= 9) ? 'opts--short' : ''}`, role: 'group', 'aria-label': 'Answers' }, buttons);
  return {
    el, buttons,
    mark: (i, cls) => buttons[i].classList.add(`opt--${cls}`),
    clear: () => buttons.forEach((b) => b.classList.remove('opt--right', 'opt--miss', 'opt--chosen', 'opt--answer')),
  };
}

/** The explanation, revealed one step at a time (or all at once). */
export function explanation(q: Question, stepwise: boolean): HTMLElement {
  const list = h('ol', { class: 'steps' });
  const box = h('div', { class: 'explain' }, h('h3', null, 'How to solve it'), list);
  let shown = 0;
  const more = h('button', { type: 'button', class: 'btn btn--small btn--white' }, 'Show the next step');
  const showNext = () => {
    if (shown >= q.steps.length) return;
    const li = h('li', { class: 'pop-in' }, rich(q.steps[shown]));
    list.append(li);
    shown++;
    if (shown >= q.steps.length) more.remove();
  };
  more.addEventListener('click', showNext);
  if (stepwise) {
    showNext();
    if (shown < q.steps.length) box.append(more);
  } else {
    while (shown < q.steps.length) showNext();
  }
  box.append(h('div', { class: 'explain__trick' }, trickTag(q.trick)));
  // Practice questions point to the lab where the idea can be played with.
  const lab = q.topic && !q.id?.startsWith('lab:') ? labsForTopic(q.topic)[0] : undefined;
  if (lab) box.append(h('p', { class: 'explain__lab' }, h('a', { href: `#/lab/${lab.id}` }, `Play with this idea in the ${lab.title} →`)));
  return box;
}
