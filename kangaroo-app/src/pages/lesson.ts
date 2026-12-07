// A lesson's rounds: Practice and the Brain twister (Learn and Recap arrive in Stage 5).

import { getQuestion } from '../bank';
import { practiceFor, twisterFor, weakestTopics, pickSet, PRACTICE_BANDS } from '../bank/select';
import { get, today } from '../core/store';
import { markStep } from '../core/progress';
import { dueOn, isActive, paperRef } from '../core/errorlog';
import { textOn, tint, TOPIC } from '../core/topics';
import { BONUS_LESSONS, lessonQueue, type LessonDef } from '../plan/lessons';
import { labsForTopic } from '../labs/registry';
import { h } from '../ui/h';
import { icon } from '../ui/icons';
import { roo, propIcon } from '../ui/mascot';
import { runSession } from './session';

export function findLesson(id: string): LessonDef | undefined {
  const all = [...lessonQueue(get().settings.pastPaperMocks), ...BONUS_LESSONS];
  const l = all.find((x) => x.id === id);
  if (l) return l;
  if (/^flex-\d+$/.test(id)) return { id, topic: 'strategy', kind: 'weak', phase: 4, title: 'Weak-topic boost', keep: 0 };
  return undefined;
}

export function lessonPage(root: HTMLElement, params: string[]) {
  const [id, step] = params;
  const lesson = findLesson(id);
  if (!lesson) return notALesson(root, id, step);

  if (lesson.kind === 'mockday' && lesson.mock) {
    location.replace(lesson.mock.kind === 'paper' ? `#/papers/${lesson.mock.paperYear}?for=${id}` : `#/mock/${lesson.mock.id}?for=${id}`);
    return;
  }
  if (step === 'practice') return practice(root, lesson);
  if (step === 'twister') return twister(root, lesson);
  return comingLater(root, lesson, step);
}

function practice(root: HTMLElement, l: LessonDef) {
  const key = `${l.id}/practice`;
  return runSession(root, {
    key, kind: 'practice', title: `Practice: ${l.title}`,
    build: () => {
      const s = get();
      if (l.kind === 'blitz') {
        // Error-Log blitz: everything still on the log (due first), topped up with weak topics.
        const log = Object.values(s.errorLog).filter(isActive).sort((a, b) => a.due.localeCompare(b.due)).map((e) => e.qid).filter((q) => !paperRef(q));
        const ids = log.slice(0, 8);
        if (ids.length < 7) ids.push(...pickSet(s, weakestTopics(s, 3), PRACTICE_BANDS.slice(0, 7 - ids.length), `${key}/${today()}`, { exclude: new Set(ids) }));
        return ids;
      }
      return practiceFor(s, l, `${key}/${today()}`);
    },
    onDone: () => markStep(l.id, 'practice'),
    back: { href: '#/today', label: 'Back to today' },
    next: { href: `#/lesson/${l.id}/twister`, label: 'Next: brain twister' },
    intro: introCard(l, 'Practice', l.kind === 'blitz'
      ? 'Questions from your Error Log, plus a few from your weakest topics.'
      : '7 questions worth 3, 4 and 5 points. Get it right first time for XP and stars. A hint costs 1 star. Miss one and you get a tip and another go.'),
  });
}

function twister(root: HTMLElement, l: LessonDef) {
  const key = `${l.id}/twister`;
  return runSession(root, {
    key, kind: 'twister', title: `Brain twister: ${TOPIC[l.topic].name}`,
    build: () => {
      const s = get();
      const used = s.attempts.filter((a) => a.date === today()).map((a) => a.qid);
      return [twisterFor(s, l, `${key}/${today()}`, used)];
    },
    onDone: () => markStep(l.id, 'twister'),
    back: { href: '#/today', label: 'Back to today' },
    next: { href: '#/today', label: 'Back to today' },
    intro: introCard(l, 'Brain twister', 'One 5-point question. Real contest 5-pointers need patience: read it twice, draw a picture, and try small cases first.'),
  });
}

function introCard(l: LessonDef, round: string, what: string): HTMLElement {
  const t = TOPIC[l.topic];
  return h('div', null,
    h('section', { class: 'today-head', style: { '--c': t.colour, '--t': tint(t.colour, 0.78) } },
      roo(t.prop, 'hop'),
      h('div', null,
        h('p', { class: 'ticket__kicker' }, h('span', null, round), h('span', { class: 'pill', style: { background: t.colour, color: textOn(t.colour) } }, propIcon(t.prop, 24), t.name)),
        h('h1', null, l.title),
        h('p', { style: 'font-size:22px;margin:0 0 16px' }, what),
        h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn btn--big', 'data-start': '', style: { '--c': t.colour, '--cf': textOn(t.colour) } }, icon('play'), "Let's go"),
          h('a', { class: 'btn btn--white', href: '#/today' }, icon('back'), 'Back to today'),
          ...labsForTopic(l.topic).map((lab) => h('a', { class: 'btn btn--white', href: `#/lab/${lab.id}` }, icon('labs'), lab.title))))));
}

function comingLater(root: HTMLElement, l: LessonDef, step: string) {
  const t = TOPIC[l.topic];
  root.append(h('section', { class: 'sticker soon-room', style: { background: tint(t.colour, 0.85) } },
    roo(t.prop, 'think'),
    h('h1', null, step === 'recap' ? 'Recap cards' : `Learn: ${l.title}`),
    h('p', { style: 'font-size:22px' }, step === 'recap'
      ? 'Flashcards that come back just before you forget them arrive in Stage 5.'
      : 'The picture-first lessons arrive in Stage 5. For now, jump straight into the practice: every question has a hint and a step-by-step explanation.'),
    h('div', { class: 'btn-row', style: 'justify-content:center' },
      h('a', { class: 'btn btn--big', href: `#/lesson/${l.id}/practice`, style: { '--c': t.colour, '--cf': textOn(t.colour) } }, icon('play'), 'Go to Practice'),
      h('a', { class: 'btn btn--white', href: '#/today' }, icon('back'), 'Back to today'))));
}

function notALesson(root: HTMLElement, id: string, step: string) {
  // Light days ("day-2026-12-24") have recap cards only.
  root.append(h('section', { class: 'sticker soon-room', style: { background: '#F1EEFF' } },
    roo('beads', 'think'),
    h('h1', null, step === 'recap' ? 'Recap cards' : 'Lesson'),
    h('p', { style: 'font-size:22px' }, step === 'recap' ? 'Recap cards arrive in Stage 5.' : `There is no lesson called "${id}".`),
    h('a', { class: 'btn', href: '#/today' }, icon('back'), 'Back to today')));
}

export { getQuestion, dueOn };
