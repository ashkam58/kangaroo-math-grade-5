// Stage 2 browser tests: practice, brain twister, Error Log re-tests, a mini
// mock scored by Kangaroo rules, and the Past-Paper Tracker with the real keys.
//
//   node tests/e2e/stage2.mjs [stage]

import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appFile = resolve(here, '../../../Kangaroo-Coach.html');
const stage = process.argv[2] || 'stage2';
const outDir = resolve(here, '../../test-output', stage);
mkdirSync(outDir, { recursive: true });
const executablePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => existsSync(p));
const url = pathToFileURL(appFile).href;
const KEY = 'kangaroo-coach/v1';

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

const browser = await chromium.launch({ executablePath, headless: true });

async function fresh(vp, state) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: !!vp.touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  await page.evaluate(([k, st]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(st)); }, [KEY, state]);
  await page.reload();
  return { ctx, page, errors };
}
const go = async (page, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(120); };
const store = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const setPretend = async (page, d) => { await page.evaluate(([k, d]) => { const s = JSON.parse(localStorage.getItem(k)); s.settings.pretendToday = d; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, d]); await page.reload(); };

/** Click answers from A onward until the question is finished. */
async function answerOne(page, prefer = 0) {
  for (let t = 0; t < 6; t++) {
    const open = await page.$$('.q-card .opt:not([disabled])');
    if (!open.length) break;
    await open[Math.min(prefer, open.length - 1)].click();
    await page.waitForTimeout(60);
    if (await page.$('.next-btn:not([hidden])')) return true;
  }
  return !!(await page.$('.next-btn:not([hidden])'));
}

const VPS = [
  { name: 'tablet-landscape', width: 1024, height: 768, touch: true },
  { name: 'tablet-portrait', width: 768, height: 1024, touch: true },
  { name: 'laptop', width: 1440, height: 900 },
];

// ---------- 1. practice, hints, twister, error log (tablet landscape) ----------
{
  const vp = VPS[0];
  const { ctx, page, errors } = await fresh(vp, { v: 1, settings: { pretendToday: '2026-12-07' }, stars: 3 });
  await go(page, '#/lesson/speed-1/practice');
  await page.waitForSelector('[data-start]');
  await page.screenshot({ path: `${outDir}/${vp.name}-01-practice-intro.png` });
  await page.click('[data-start]');
  await page.waitForSelector('.q-card .opt');
  const qSize = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.q-text')).fontSize));
  check('question text is at least 26px', qSize >= 26, `${qSize}px`);
  const tap = await page.evaluate(() => document.querySelector('.q-card .opt').getBoundingClientRect().height);
  check('answer buttons are big tap targets (≥ 64px)', tap >= 64, `${Math.round(tap)}px`);
  check('7 practice questions in the set', (await page.$$('.qdot')).length === 7);
  check('"Next" stays hidden until the question is answered', !(await page.isVisible('.next-btn')) && await page.isVisible('.q-actions button:has-text("Show me how")'));
  await page.screenshot({ path: `${outDir}/${vp.name}-02-question.png` });

  // A hint costs one star.
  const starsBefore = (await store(page)).stars;
  await page.click('.q-actions button:has-text("Hint")');
  await page.waitForSelector('.hint-bubble:not([hidden])');
  check('a hint costs one star', (await store(page)).stars === starsBefore - 1, `${starsBefore} → ${(await store(page)).stars}`);

  // Pick a wrong answer on purpose if possible: the tip bubble must appear (not just "wrong").
  let sawTip = false, sawSteps = false;
  for (let i = 0; i < 7; i++) {
    await page.waitForSelector('.q-card .opt');
    // Try option E first (often wrong), so we see the tip and retry path.
    const opts = await page.$$('.q-card .opt:not([disabled])');
    await opts[opts.length - 1].click();
    await page.waitForTimeout(80);
    if (await page.$('.tip-bubble')) {
      sawTip = sawTip || /Not this one|answer is/.test(await page.textContent('.tip-bubble'));
      if (i === 0) await page.screenshot({ path: `${outDir}/${vp.name}-03-tip.png` });
    }
    await answerOne(page, 0);
    if (await page.$('.explain')) sawSteps = true;
    if (i === 0) check('after answering, "Next" shows and the hint buttons go away', await page.isVisible('.next-btn') && !(await page.isVisible('.q-actions button:has-text("Show me how")')));
    if (i === 1) await page.screenshot({ path: `${outDir}/${vp.name}-04-explained.png`, fullPage: true });
    await page.click('.next-btn');
    await page.waitForTimeout(80);
  }
  check('a wrong answer shows a tip and a second go', sawTip);
  check('explanations appear step by step', sawSteps);
  await page.waitForSelector('.result-dots');
  await page.screenshot({ path: `${outDir}/${vp.name}-05-practice-done.png`, fullPage: true });
  let st = await store(page);
  check('practice marks the lesson done for the calendar', !!st.lessons['speed-1']?.doneOn, st.lessons['speed-1']?.doneOn);
  const missed = Object.keys(st.errorLog).length;
  check('missed questions go to the Error Log', missed > 0, `${missed} entries`);
  check('every Error-Log entry is due 1 day later', Object.values(st.errorLog).every((e) => e.due === '2026-12-08'));

  // Brain twister: one 5-pointer.
  await go(page, '#/lesson/speed-1/twister');
  await page.click('[data-start]');
  await page.waitForSelector('.band-badge');
  check('the brain twister is a 5-point question', (await page.textContent('.band-badge')).includes('5'));
  await answerOne(page, 0);
  await page.click('.next-btn');
  await page.waitForSelector('.result-dots');
  st = await store(page);
  check('twister step is saved', !!st.lessons['speed-1']?.steps?.twister);

  await go(page, '#/today');
  await page.waitForSelector('.rounds');
  const doneRounds = await page.$$eval('.round--done h3', (els) => els.map((e) => e.textContent));
  check('today shows Practice and Brain twister as done', doneRounds.some((t) => t.includes('Practice')) && doneRounds.some((t) => t.includes('twister')), doneRounds.join(', '));

  // Error Log: nothing due today, due tomorrow.
  await go(page, '#/errors');
  await page.waitForSelector('.stat');
  await page.screenshot({ path: `${outDir}/${vp.name}-06-errorlog-today.png`, fullPage: true });
  await setPretend(page, '2026-12-08');
  await go(page, '#/errors');
  await page.waitForSelector('a[href^="#/errors/review"]');
  await page.screenshot({ path: `${outDir}/${vp.name}-07-errorlog-due.png`, fullPage: true });
  await page.click('a[href^="#/errors/review"]');
  const due = (await page.$$('.qdot')).length;
  for (let i = 0; i < due; i++) {
    await page.waitForSelector('.q-card .opt');
    await answerOne(page, 0);
    await page.click('.next-btn');
    await page.waitForTimeout(60);
  }
  await page.waitForSelector('.result-dots');
  st = await store(page);
  const stages = Object.values(st.errorLog).map((e) => `${e.stage}:${e.due}`);
  const ok = Object.values(st.errorLog).every((e) => (e.stage === 1 && e.due === '2026-12-11') || (e.stage === 0 && e.due === '2026-12-09'));
  check('a right re-test moves on to the 3-day re-test; a miss starts again at 1 day', ok, stages.join(' '));
  check(`[${vp.name}] no console errors in practice and review`, errors.length === 0, errors.join(' / '));
  await ctx.close();
}

// ---------- 2. a mini mock, scored by Kangaroo rules ----------
{
  const vp = VPS[2];
  const { ctx, page, errors } = await fresh(vp, { v: 1, settings: { pretendToday: '2026-12-12' } });
  await go(page, '#/today');
  await page.waitForSelector('.rounds');
  const href = await page.getAttribute('.round a.btn', 'href');
  check('Saturday links to mini mock #1', /#\/mock\/mock-mini-1/.test(href || ''), href);
  await go(page, '#/mock/mock-mini-1?for=day-2026-12-12');
  await page.waitForSelector('#start-mock');
  await page.screenshot({ path: `${outDir}/${vp.name}-10-mock-intro.png`, fullPage: true });
  await page.click('#start-mock');
  await page.waitForSelector('.mock-bar .timer');
  check('mock timer starts at 35 minutes', /^3[45]:/.test(await page.textContent('.mock-bar .timer')), await page.textContent('.mock-bar .timer'));
  check('mini mock has 15 questions', (await page.$$('.mnav')).length === 15);
  let st = await store(page);
  const bands = st.activeMock.qids.length;
  check('the mock is saved while it runs (reload-safe)', bands === 15);
  // Answer: A for odd questions, leave even ones blank, flag question 2.
  for (let i = 0; i < 15; i++) {
    if (i % 2 === 0) await page.click('.q-card .opt >> nth=0');
    if (i === 1) await page.click('.q-actions button:has-text("Flag")');
    if (i === 4) await page.screenshot({ path: `${outDir}/${vp.name}-11-mock-running.png` });
    if (i < 14) await page.click('.q-actions .btn--good');
    await page.waitForTimeout(40);
  }
  // Reload in the middle of the last question: the mock must still be there.
  await page.reload();
  await page.waitForSelector('.mock-bar');
  check('a reload keeps the mock and its answers', (await store(page)).activeMock.answers.filter(Boolean).length === 8);
  await page.click('.mock-bar button:has-text("Finish")');
  await page.waitForSelector('#confirm-finish');
  await page.screenshot({ path: `${outDir}/${vp.name}-12-mock-finish.png` });
  await page.click('#confirm-finish');
  await page.waitForSelector('.score-hero__big b');
  st = await store(page);
  const r = st.mocks[st.mocks.length - 1];
  // Independent re-score.
  let score = r.questions.length, max = r.questions.length;
  for (const q of r.questions) { const pts = { A: 3, B: 4, C: 5 }[q.band]; max += pts; if (!q.answer) continue; score += q.answer === q.correct ? pts : -1; }
  const shown = Number(await page.textContent('.score-hero__big b'));
  check('mock score follows Kangaroo rules (start 15, +3/4/5, −1, blank 0)', shown === score && r.score === score && r.max === 75 && max === 75, `shown ${shown}, recomputed ${score}/${max}`);
  check('mock bands: 5 × 3-pt, 5 × 4-pt, 5 × 5-pt', ['A', 'B', 'C'].every((b) => r.questions.filter((q) => q.band === b).length === 5));
  check('time per question is recorded', r.questions.some((q) => q.ms > 0));
  check('"should I have guessed?" panel is there', (await page.textContent('body')).includes('Should I have guessed?'));
  await page.screenshot({ path: `${outDir}/${vp.name}-13-mock-review.png`, fullPage: true });
  await page.click('.qr >> nth=0');
  await page.waitForSelector('.qr-body .opt');
  check('review shows each question with the answer marked', !!(await page.$('.qr-body .opt--answer')));
  await page.click('button:has-text("I\'ve reviewed it")');
  await page.waitForSelector('.rounds');
  const done = await page.$$eval('.round--done h3', (els) => els.map((e) => e.textContent));
  check('Saturday shows the mock and its review as done', done.length === 2, done.join(', '));
  await go(page, '#/calendar');
  await page.waitForSelector('.cal');
  const satDone = await page.$eval('.cal__day--today', (el) => !!el.querySelector('.cal__done'));
  check('calendar ticks off the mock day', satDone);
  check(`[${vp.name}] no console errors in the mock`, errors.length === 0, errors.join(' / '));
  await ctx.close();
}

// ---------- 3. past papers with the real keys ----------
{
  const vp = VPS[1];
  const { ctx, page, errors } = await fresh(vp, { v: 1, settings: { pretendToday: '2027-02-13' } });
  const keys = { 2020: 'EEDCEBAEEBADCCBADBBBDEADADDAEB', 2021: 'BEAEDBBAADADBBCECBECBBADACBABA', 2022: 'EEBDBACCCCCBDDAEEBACDCDCCDBBBD', 2023: 'CDABBBCDCCBCDECDBDEBBDCCCBCCEC' };
  await go(page, '#/papers');
  await page.waitForSelector('.paper-card');
  check('six papers are listed', (await page.$$('.paper-card')).length === 6);
  await page.screenshot({ path: `${outDir}/${vp.name}-20-papers.png`, fullPage: true });
  const scoreWith = async (year, text) => {
    await go(page, `#/papers/${year}`);
    await page.waitForSelector('#typed-answers');
    await page.fill('#typed-answers', text);
    await page.click('button:has-text("Fill in")');
    await page.click('#score-paper');
    await page.waitForSelector('.score-hero__big b');
    return Number(await page.textContent('.score-hero__big b'));
  };
  for (const [y, k] of Object.entries(keys)) {
    const s = await scoreWith(y, k);
    check(`${y} official key scores 150`, s === 150, String(s));
  }
  check('all blank scores 30', (await scoreWith(2022, '-'.repeat(30))) === 30);
  const shift = (k) => k.split('').map((c) => 'BCDEA'['ABCDE'.indexOf(c)]).join('');
  check('all wrong scores 0', (await scoreWith(2021, shift(keys[2021]))) === 0);
  // A realistic mix: first 10 right, next 10 blank, last 10 wrong: 30 + 30 - 10 = 50.
  const mix = keys[2020].slice(0, 10) + '-'.repeat(10) + shift(keys[2020]).slice(20);
  check('10 right + 10 blank + 10 wrong = 50', (await scoreWith(2020, mix)) === 50);
  await page.screenshot({ path: `${outDir}/${vp.name}-21-paper-scored.png`, fullPage: true });
  const st = await store(page);
  check('paper mistakes go to the Error Log as paper questions', Object.keys(st.errorLog).some((q) => q.startsWith('paper:2020:')));
  // A pasted key overrides the PDF key.
  await go(page, '#/papers/2023');
  await page.waitForSelector('summary:has-text("different answer key")');
  await page.click('summary:has-text("different answer key")');
  await page.fill('#key-override', 'A'.repeat(30));
  await page.click('#save-key');
  check('a pasted key overrides the PDF key', (await scoreWith(2023, 'A'.repeat(30))) === 150);
  check(`[${vp.name}] no sideways scrolling on the paper page`, (await overflow(page)) <= 1);
  check(`[${vp.name}] no console errors on papers`, errors.length === 0, errors.join(' / '));
  await ctx.close();
}

// ---------- 4. every new screen at every size ----------
for (const vp of VPS) {
  const { ctx, page, errors } = await fresh(vp, { v: 1, settings: { pretendToday: '2026-12-09' }, stars: 5 });
  for (const [hash, sel, name] of [
    ['#/practice', '.topic-tile', 'gym'],
    ['#/practice/fractions?band=B', '.q-card .opt', 'free-practice'],
    ['#/lesson/nets-1/practice', '[data-start]', 'spatial-intro'],
    ['#/errors', '.stat', 'errors-empty'],
    ['#/papers/2024', '.ans-grid', 'paper-entry'],
    ['#/library', '.room', 'library'],
    ['#/', '.ticket', 'home'],
  ]) {
    await go(page, hash);
    await page.waitForSelector(sel);
    const ov = await overflow(page);
    check(`[${vp.name}] ${name}: no sideways scrolling`, ov <= 1, `${ov}px`);
    await page.screenshot({ path: `${outDir}/${vp.name}-30-${name}.png`, fullPage: name !== 'home' });
  }
  // A picture question (nets) renders its options as pictures.
  await go(page, '#/practice/nets?band=A');
  await page.waitForSelector('.q-card');
  await page.screenshot({ path: `${outDir}/${vp.name}-31-picture-question.png`, fullPage: true });
  // Keyboard: A to E answer the question.
  await go(page, '#/practice/digits?band=A');
  await page.waitForSelector('.q-card .opt');
  await page.keyboard.press('b');
  await page.waitForTimeout(80);
  check(`[${vp.name}] keyboard letters answer questions`, (await page.$$('.q-card .opt--miss, .q-card .opt--right')).length > 0);
  check(`[${vp.name}] no console errors on the new screens`, errors.length === 0, errors.join(' / '));
  await ctx.close();
}

await browser.close();
writeFileSync(`${outDir}/results.json`, JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed. Screenshots in ${outDir}`);
process.exit(failed.length ? 1 : 0);
