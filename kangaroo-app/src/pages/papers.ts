// Past-Paper Tracker: the real 2020-2023 papers and the 2024-2025 samples.
// Type in the answers, score them by Kangaroo rules, and see the misses by topic.
// The PDFs sit next to this file, so "Open the PDF" works offline.

import { PAPERS, PAPER_BY_YEAR, type Paper } from '../data/papers';
import { get, today, update, type MockResult } from '../core/store';
import { award, markStep } from '../core/progress';
import { bandOf, kangarooScore, BAND_POINTS } from '../core/scoring';
import { logMistake } from '../core/errorlog';
import { shortDate } from '../core/dates';
import { sfx } from '../core/audio';
import { TOPIC, textOn, type TopicId } from '../core/topics';
import { lessonQueue } from '../plan/lessons';
import { maybeDayBonus } from '../plan/bonus';
import { celebrate, toast } from '../ui/fx';
import { h, clear, append } from '../ui/h';
import { icon } from '../ui/icons';
import { roo, propIcon } from '../ui/mascot';
import { topicChip } from '../ui/qcard';
import { guessPanel } from './mock';

function params(): URLSearchParams { return new URLSearchParams(location.hash.split('?')[1] ?? ''); }
const pdfHref = (p: Paper) => encodeURI(p.file);

/** Turn typed text into 30 answers: letters A-E, and - . _ or space-free x for a blank. */
export function parseAnswers(text: string): string | null {
  const t = text.toUpperCase().replace(/\b\d{1,2}\s*[.):]\s*/g, '').replace(/[\s,;]/g, '').replace(/[._X]/g, '-');
  return /^[A-E-]{30}$/.test(t) ? t : null;
}
export function parseKey(text: string): string | null {
  const t = text.toUpperCase().replace(/\b\d{1,2}\s*[.):]\s*/g, '').replace(/[^A-E]/g, '');
  return t.length === 30 ? t : null;
}

export function papersList(root: HTMLElement) {
  const s = get();
  root.append(
    h('div', { class: 'page-title' }, roo('trophy', 'wave'), h('div', null, h('h1', null, 'Past papers'), h('p', null, 'Do a paper on paper with a 75-minute timer, then type your answers here to score it.'))),
    h('div', { class: 'paper-grid' }, PAPERS.map((p) => {
      const res = s.mocks.filter((m) => m.id === `paper-${p.year}`);
      const last = res[res.length - 1];
      return h('section', { class: 'paper-card', style: { '--c': p.sample ? '#C5E063' : '#FFC93C' } },
        h('div', { class: 'paper-card__year' }, String(p.year)),
        h('h2', null, p.title),
        h('p', null, last ? h('span', null, 'Last score: ', h('b', null, `${last.score} / 150`), ` on ${shortDate(last.date)}`) : 'Not tried yet.'),
        p.sample ? h('p', { class: 'help' }, `A mixed-grade sample: ${p.beyond.length} questions are beyond Grade 5–6 and fine to skip.`) : null,
        h('div', { class: 'btn-row' },
          h('a', { class: 'btn btn--small', href: `#/papers/${p.year}` }, icon('paper'), last ? 'See or redo' : 'Enter answers'),
          h('a', { class: 'btn btn--small btn--white', href: pdfHref(p), target: '_blank', rel: 'noopener' }, 'Open the PDF')));
    })),
    h('p', { class: 'help', style: { marginTop: '20px' } }, 'The answer keys for 2020–2023 were read from the last page of each PDF and double-checked. Topic tags are Roo\'s best judgement. "Open the PDF" works when this app is in the same folder as the papers.'));
}

export function paperPage(root: HTMLElement, prm: string[]) {
  const year = Number(prm[0]);
  const paper = PAPER_BY_YEAR[year];
  if (!paper) { location.replace('#/papers'); return; }
  const forKey = params().get('for') ?? '';
  const entry = get().papers[String(year)];
  const answers: (string | null)[] = (entry?.answers ?? '-'.repeat(30)).split('').map((c) => (c === '-' ? null : c));
  let timerIv = 0;

  const keyOf = () => get().papers[String(year)]?.keyOverride || paper.key;
  const grid = h('div', { class: 'ans-grid' });
  const results = h('div', { id: 'paper-results' });
  const typed = h('input', { class: 'input', id: 'typed-answers', type: 'text', autocomplete: 'off', spellcheck: 'false', placeholder: 'e.g. EBDCA-BAE…', 'aria-describedby': 'typed-help', style: { maxWidth: '520px', letterSpacing: '2px' } }) as HTMLInputElement;

  const paintGrid = () => {
    clear(grid);
    for (const part of [0, 1, 2]) {
      const col = h('div', { class: 'ans-col' }, h('h3', null, `Part ${'ABC'[part]}: ${BAND_POINTS[(['A', 'B', 'C'] as const)[part]]} points`));
      for (let n = part * 10 + 1; n <= part * 10 + 10; n++) {
        const beyond = paper.beyond.includes(n);
        col.append(h('div', { class: `ans-row ${beyond ? 'ans-row--beyond' : ''}`, role: 'group', 'aria-label': `Question ${n}` },
          h('span', { class: 'ans-row__n' }, String(n)),
          'ABCDE'.split('').map((L) => h('button', {
            type: 'button', class: `ans-btn ${answers[n - 1] === L ? 'on' : ''}`, 'aria-pressed': String(answers[n - 1] === L), 'aria-label': `Question ${n}: ${L}`,
            onclick: () => { answers[n - 1] = answers[n - 1] === L ? null : L; sfx.tap(); saveDraft(); paintGrid(); },
          }, L)),
          beyond ? h('span', { class: 'beyond', title: 'Beyond Grade 5–6: fine to skip' }, '★') : null));
      }
      grid.append(col);
    }
  };

  const saveDraft = () => {
    update((s) => {
      const e = (s.papers[String(year)] ??= { answers: '-'.repeat(30) });
      e.answers = answers.map((a) => a ?? '-').join('');
    });
  };

  const timerEl = h('span', { class: 'timer' }, '75:00');
  const timerBtn = h('button', { type: 'button', class: 'btn btn--small btn--white' }, icon('play'), 'Start a 75-minute timer') as HTMLButtonElement;
  timerBtn.addEventListener('click', () => {
    if (timerIv) { clearInterval(timerIv); timerIv = 0; timerBtn.lastChild!.textContent = 'Start a 75-minute timer'; timerEl.textContent = '75:00'; return; }
    const end = Date.now() + 75 * 60000;
    timerBtn.lastChild!.textContent = 'Stop the timer';
    const tick = () => {
      const left = Math.max(0, end - Date.now());
      const sec = Math.ceil(left / 1000);
      timerEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
      timerEl.classList.toggle('timer--low', sec <= 300);
      if (!left) { clearInterval(timerIv); timerIv = 0; sfx.fanfare(); toast("Time's up! Pencils down.", 'info', 5000); }
    };
    tick();
    timerIv = window.setInterval(tick, 500);
  });

  const keyArea = h('textarea', { class: 'input', id: 'key-override', rows: '2', style: { maxWidth: '520px' }, placeholder: '30 letters, e.g. EEDCEBAEEB…' }) as HTMLTextAreaElement;
  const keyMsg = h('p', { class: 'help', 'aria-live': 'polite' });
  const paintKeyMsg = () => {
    const o = get().papers[String(year)]?.keyOverride;
    keyMsg.textContent = o ? `Using your own key: ${o}` : `Using the key from the PDF: ${paper.key}`;
  };
  paintKeyMsg();

  root.append(
    h('div', { class: 'page-title' }, roo('trophy', 'idle'), h('div', null, h('h1', null, `Past paper: ${paper.title}`), h('p', null, 'Tap your answers, or type them all at once. Leave a question blank if you left it blank.'))),
    h('section', { class: 'sticker', style: { background: '#FFF4D1', marginBottom: '22px' } },
      h('div', { class: 'btn-row' },
        h('a', { class: 'btn', href: pdfHref(paper), target: '_blank', rel: 'noopener' }, icon('paper'), 'Open the PDF'),
        timerBtn, timerEl),
      paper.sample ? h('p', { style: { marginTop: '12px' } }, '★ marks questions from older grades. They are scored like the others, but they are fine to skip and do not count in your topic list.') : null),
    h('div', { class: 'field' },
      h('label', { for: 'typed-answers' }, 'Type all 30 answers'),
      h('span', { class: 'help', id: 'typed-help' }, 'Letters A to E in order, with - for a blank. Spaces and question numbers are fine.'),
      h('div', { class: 'btn-row' }, typed,
        h('button', { type: 'button', class: 'btn btn--small', onclick: () => {
          const a = parseAnswers(typed.value);
          if (!a) { toast('That needs exactly 30 answers (A–E or -).', 'tip'); return; }
          a.split('').forEach((c, i) => { answers[i] = c === '-' ? null : c; });
          saveDraft(); paintGrid(); toast('Answers filled in.', 'good');
        } }, 'Fill in'))),
    grid,
    h('div', { class: 'btn-row', style: 'margin:24px 0' },
      h('button', { type: 'button', class: 'btn btn--big btn--good', id: 'score-paper', onclick: () => score() }, icon('check'), 'Score it'),
      h('button', { type: 'button', class: 'btn btn--white', onclick: () => { answers.fill(null); saveDraft(); paintGrid(); clear(results); } }, 'Clear all')),
    results,
    h('details', { class: 'sticker why', style: { marginTop: '26px' } },
      h('summary', null, 'Use a different answer key'),
      h('p', null, 'If you have a newer key from mathkangaroo.ca, paste the 30 letters here.'),
      keyArea,
      h('div', { class: 'btn-row', style: 'margin-top:10px' },
        h('button', { type: 'button', class: 'btn btn--small', id: 'save-key', onclick: () => {
          const k = parseKey(keyArea.value);
          if (!k) { toast('A key needs exactly 30 letters from A to E.', 'tip'); return; }
          update((s) => { (s.papers[String(year)] ??= { answers: '-'.repeat(30) }).keyOverride = k; });
          paintKeyMsg(); toast('Key saved.', 'good');
        } }, 'Use this key'),
        h('button', { type: 'button', class: 'btn btn--small btn--white', onclick: () => { update((s) => { const e = s.papers[String(year)]; if (e) delete e.keyOverride; }); paintKeyMsg(); toast('Back to the key from the PDF.', 'info'); } }, 'Use the PDF key')),
      keyMsg));
  paintGrid();

  const last = get().mocks.filter((m) => m.id === `paper-${year}`).pop();
  if (last && entry?.scoredOn) showResults(last, false);

  function score() {
    const key = keyOf();
    const d = today();
    const qs = answers.map((a, i) => ({
      qid: `paper:${year}:${i + 1}`, band: bandOf(i + 1), topic: paper.topics[i], answer: a, correct: key[i], ms: 0,
    }));
    const sc = kangarooScore(qs.map((q) => ({ band: q.band, answer: q.answer, correct: q.correct })));
    const result: MockResult = { id: `paper-${year}`, kind: 'paper', paperYear: year, date: d, score: sc.score, max: sc.max, questions: qs, label: paper.title, minutes: 75 };
    update((s) => {
      s.mocks.push(result);
      const e = (s.papers[String(year)] ??= { answers: '-'.repeat(30) });
      e.scoredOn = d;
      qs.forEach((q, i) => {
        if (q.answer && q.answer !== q.correct && !paper.beyond.includes(i + 1)) logMistake(s, q.qid, q.topic, d);
      });
    });
    if (forKey) { markStep(forKey, 'practice'); markStep(forKey, 'recap'); }
    const lesson = lessonQueue(get().settings.pastPaperMocks).find((l) => l.mock?.id === `paper-${year}`);
    if (lesson) markStep(lesson.id, 'practice');
    award(sc.right * 6 + 30, Math.round(sc.right / 2));
    if (maybeDayBonus()) toast('Every round done today!', 'good');
    if (sc.right >= 18) celebrate(true);
    sfx.fanfare();
    showResults(result, true);
  }

  function showResults(r: MockResult, scroll: boolean) {
    clear(results);
    const sc = kangarooScore(r.questions.map((q) => ({ band: q.band, answer: q.answer, correct: q.correct })));
    const counted = r.questions.map((q, i) => ({ ...q, n: i + 1 })).filter((q) => !paper.beyond.includes(q.n));
    const byTopic = new Map<TopicId, { right: number; total: number; missed: number[] }>();
    for (const q of counted) {
      const t = byTopic.get(q.topic) ?? { right: 0, total: 0, missed: [] };
      t.total++;
      if (q.answer === q.correct) t.right++; else t.missed.push(q.n);
      byTopic.set(q.topic, t);
    }
    const topics = [...byTopic.entries()].sort((a, b) => b[1].missed.length - a[1].missed.length || a[0].localeCompare(b[0]));
    const wrongList = r.questions.map((q, i) => ({ ...q, n: i + 1 })).filter((q) => q.answer !== q.correct);
    append(results, [
      h('section', { class: 'score-hero' },
        h('div', { class: 'score-hero__big' }, h('b', null, String(sc.score)), h('span', null, 'out of 150')),
        h('div', { class: 'score-hero__parts' },
          h('span', { class: 'pill', style: { background: '#D6F5E2' } }, `✓ ${sc.right} right`),
          h('span', { class: 'pill', style: { background: '#FFE6D3' } }, `✗ ${sc.wrong} wrong`),
          h('span', { class: 'pill' }, `– ${sc.blank} blank`),
          ...(['A', 'B', 'C'] as const).map((b) => {
            const qs = r.questions.filter((q) => q.band === b);
            return h('span', { class: 'pill' }, `Part ${b}: ${qs.filter((q) => q.answer === q.correct).length}/10`);
          })),
        h('p', null, `Scored ${shortDate(r.date)} with ${keyOf() === paper.key ? 'the key from the PDF' : 'your own key'}. Wrong answers went to the Error Log.`)),
      h('section', { class: 'sticker', style: { marginBottom: '24px' } },
        h('h2', null, 'Your misses by topic'),
        h('ul', { class: 'topic-bars' }, topics.map(([t, v]) => h('li', null,
          topicChip(t),
          h('span', { class: 'topic-bars__bar' }, h('i', { style: { width: `${(v.right / v.total) * 100}%`, background: TOPIC[t].colour } })),
          h('b', null, `${v.right}/${v.total}`),
          v.missed.length ? h('span', { class: 'topic-bars__missed' }, `missed Q${v.missed.join(', Q')}`) : h('span', { class: 'topic-bars__missed' }, 'all right!'),
          v.missed.length ? h('a', { class: 'btn btn--small btn--white', href: `#/practice/${t}` }, 'Practise') : null)))),
      wrongList.length ? h('section', { class: 'sticker', style: { marginBottom: '24px' } },
        h('h2', null, 'Question by question'),
        h('ul', { class: 'paper-misses' }, wrongList.map((q) => h('li', null,
          h('b', null, `Q${q.n}`), h('span', { class: 'pill' }, `${BAND_POINTS[q.band]} pts`),
          h('span', { class: 'pill', style: { background: TOPIC[q.topic].colour, color: textOn(TOPIC[q.topic].colour) } }, propIcon(TOPIC[q.topic].prop, 22), TOPIC[q.topic].short),
          h('span', null, q.answer ? `you put ${q.answer}, the answer is ${q.correct}` : `blank, the answer is ${q.correct}`),
          paper.beyond.includes(q.n) ? h('span', { class: 'beyond-note' }, 'beyond Grade 5–6') : null)))) : null,
      guessPanel(r)]);
    if (scroll) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return () => { if (timerIv) clearInterval(timerIv); };
}
