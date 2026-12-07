// Stage 3 browser tests: the Labs room and all 15 2D labs, in play mode and
// challenge mode, at tablet and laptop sizes. Each lab gets at least one real
// interaction whose result is checked (not just "the page opened").
//
//   node tests/e2e/stage3.mjs [stage]

import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appFile = resolve(here, '../../../Kangaroo-Coach.html');
const stage = process.argv[2] || 'stage3';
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
const go = async (page, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(150); };
const store = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const say = (page) => page.$$eval('.lab-say', (els) => els.map((e) => e.textContent).join(' | '));

const VPS = [
  { name: 'tablet-landscape', width: 1024, height: 768, touch: true },
  { name: 'tablet-portrait', width: 768, height: 1024, touch: true },
  { name: 'laptop', width: 1440, height: 900 },
];
const LABS = ['mirror', 'foldcut', 'gears', 'logic', 'counting', 'magic', 'bar', 'fraction', 'area', 'pattern', 'clock', 'digit', 'graph', 'game', 'probability'];
const BASE = { v: 1, settings: { pretendToday: '2026-12-07', motion: 'reduce' } };

/** Finish a 5-puzzle challenge with "Show me how", and return the score text. */
async function runChallenge(page) {
  await page.click('[data-mode="challenge"]');
  for (let i = 0; i < 5; i++) {
    await page.waitForSelector('.lab-card');
    await page.click('.lab-card button:has-text("Show me how")');
    await page.waitForSelector('.next-btn:not([hidden])');
    await page.click('.next-btn');
  }
  await page.waitForSelector('.lab-end');
  return page.textContent('.lab-end .big-num');
}

// ---------- 1. the Labs room ----------
{
  const vp = VPS[0];
  const { ctx, page, errors } = await fresh(vp, BASE);
  await go(page, '#/labs');
  await page.waitForSelector('.lab-card-link');
  const cards = await page.$$('.lab-card-link');
  const soon = await page.$$('.lab-card-link--soon');
  check('the Labs room lists all 17 labs', cards.length === 17, String(cards.length));
  check('15 labs are open; the 2 3D labs say "Opens in Stage 4"', soon.length === 2 && (await page.$$eval('.lab-card-link--soon .soon', (e) => e.map((x) => x.textContent))).every((t) => t.includes('Stage 4')));
  await page.screenshot({ path: `${outDir}/${vp.name}-00-labs-room.png`, fullPage: true });
  await go(page, '#/lab/nets');
  await page.waitForSelector('.soon-room');
  check('the 3D Net Folder shows a friendly "Stage 4" page, not an error', (await page.textContent('.soon-room')).includes('Stage 4'));
  await go(page, '#/');
  check('the Labs room on Home no longer says "Opens in Stage 3"', !(await page.textContent('.rooms')).includes('Stage 3'));
  check('no console errors in the Labs room', errors.length === 0, errors.join(' / '));
  await ctx.close();
}

// ---------- 2. every lab: play, challenge, no overflow, at all three sizes ----------
for (const vp of VPS) {
  const { ctx, page, errors } = await fresh(vp, BASE);
  let allOverflowOk = true, allChallenges = true;
  for (const id of LABS) {
    await go(page, `#/lab/${id}`);
    await page.waitForSelector('.lab-play');
    let ov = await overflow(page);
    if (ov > 1) { allOverflowOk = false; console.log(`   overflow ${vp.name} ${id} play: ${ov}px`); }
    if (vp.name !== 'tablet-portrait' || ['mirror', 'foldcut', 'gears', 'magic', 'area', 'graph'].includes(id)) await page.screenshot({ path: `${outDir}/${vp.name}-${id}-play.png`, fullPage: true });
    const score = await runChallenge(page);
    if (!/^\d\/5$/.test(score.trim())) allChallenges = false;
    ov = await overflow(page);
    if (ov > 1) { allOverflowOk = false; console.log(`   overflow ${vp.name} ${id} challenge: ${ov}px`); }
  }
  check(`[${vp.name}] all 15 labs open with no sideways scrolling`, allOverflowOk);
  check(`[${vp.name}] all 15 challenges run 5 puzzles to a score`, allChallenges);
  const st = await store(page);
  check(`[${vp.name}] every lab saved a finished challenge`, LABS.every((id) => st.labs[id]?.rounds >= 1), LABS.filter((id) => !(st.labs[id]?.rounds >= 1)).join(', '));
  check(`[${vp.name}] no console errors across all labs`, errors.length === 0, errors.slice(0, 3).join(' / '));
  await ctx.close();
}

// ---------- 3. real interactions, one or more per lab ----------
{
  const vp = VPS[0];
  const { ctx, page, errors } = await fresh(vp, BASE);
  const sh = (n) => page.screenshot({ path: `${outDir}/${vp.name}-play-${n}.png`, fullPage: true });

  // Mirror: two mirror flips land back at the start; ↔ then ↕ is a half turn.
  await go(page, '#/lab/mirror');
  await page.click('[data-move="h"]'); await page.click('[data-move="h"]');
  check('Mirror: ↔ twice is back to the start', (await say(page)).includes('Back to the start'), await say(page));
  await page.click('button:has-text("Clear moves")');
  await page.click('[data-move="h"]'); await page.click('[data-move="v"]');
  check('Mirror: ↔ then ↕ is "a half turn"', (await say(page)).includes('half turn'), await say(page));
  await sh('mirror');
  // Symmetry painter: painting one square paints its mirror twin.
  await page.click('.lab-tabs button:has-text("Symmetry painter")');
  await page.click('.cellgrid--sym [data-i="1"][data-j="0"]');
  const twin = await page.$eval('.cellgrid--sym [data-i="1"][data-j="5"]', (b) => b.style.background);
  check('Symmetry painter: the mirror square is painted too', twin && twin !== 'rgb(255, 255, 255)' && twin !== '#FFFFFF', twin);
  await page.click('.lab-tabs button:has-text("Mirror clocks")');
  check('Mirror clocks: 12:51 looks the same in a mirror', (await say(page)).includes('exactly the same'), await say(page));

  // Fold-and-cut: fold twice (4 layers), punch once, unfold → 4 holes.
  await go(page, '#/lab/foldcut');
  await page.click('[data-fold="L"]'); await page.click('[data-fold="U"]');
  check('Fold-and-cut: two folds make 4 layers', (await page.textContent('.lab-big')).includes('4 layers'));
  await page.click('.cellgrid--paper [data-i="1"][data-j="1"]');
  await page.click('[data-unfold]');
  await page.waitForTimeout(300);
  const holes = await page.$$eval('.paper--hole', (e) => e.length);
  check('Fold-and-cut: one punch through 4 layers opens to 4 holes', holes === 4, `${holes} holes`);
  const holeCells = await page.$$eval('.paper--hole', (e) => e.map((b) => `${b.dataset.i},${b.dataset.j}`).sort().join(' '));
  check('Fold-and-cut: the holes are mirror images across both creases', holeCells === '1,1 1,6 6,1 6,6', holeCells);
  await sh('foldcut');

  // Gears: 24-tooth A turns 12-tooth B twice; neighbours swap direction.
  await go(page, '#/lab/gears');
  const rowB = await page.$$eval('.lab-table tbody tr', (rows) => rows.map((r) => r.textContent));
  check('Gears: B (12 teeth) turns 2 times while A (24) turns once, the other way', rowB[1].includes('12') && rowB[1].includes('2') && rowB[1].includes('anticlockwise'), rowB[1]);
  await page.click('[data-turn]');
  await page.waitForTimeout(100);
  check('Gears: turning A finishes (instantly with reduced motion)', (await say(page)).includes('turned once'), await say(page));
  await page.click('.lab-tabs button:has-text("A ring of gears")');
  await page.click('[data-ring-turn]');
  check('Gears: a ring of 5 gears jams', (await say(page)).includes('Jammed'), await say(page));
  await page.click('.stepper__b[aria-label="Gears in the ring: more"]');
  await page.click('[data-ring-turn]');
  check('Gears: a ring of 6 gears turns', (await say(page)).includes('It turns'), await say(page));

  // Logic: checking every possibility finds exactly one way that fits.
  await go(page, '#/lab/logic');
  await page.click('button:has-text("Show every possibility")');
  const okRows = await page.$$eval('.lab-table tr.ok', (r) => r.length);
  check('Logic: Hop Island has exactly one possibility that fits', okRows === 1, `${okRows}`);
  await sh('logic');
  await page.click('.lab-tabs button:has-text("Cross-out grid")');
  await page.click('button:has-text("Show answer")');
  await page.click('button:has-text("Check")');
  check('Logic: the cross-out grid answer passes its own check', (await say(page)).includes('All correct'), await say(page));

  // Counting: 4 × 3 streets = 35 routes; closing a corner changes it.
  await go(page, '#/lab/counting');
  await page.click('[data-fill]');
  await page.waitForTimeout(150);
  check('Counting: 4 × 3 streets have 35 routes (7 choose 3)', (await say(page)).includes('35 different routes'), await say(page));
  await page.click('.corner[aria-label^="crossing row 2, column 3"]');
  await page.click('[data-fill]');
  await page.waitForTimeout(150);
  check('Counting: closing the crossing at row 2, column 3 leaves 17 routes', (await say(page)).includes('17 different routes'), await say(page));
  await sh('counting');

  // Magic sums: "Show me one" makes every side equal.
  await go(page, '#/lab/magic');
  await page.click('button:has-text("Show me one")');
  check('Magic sums: a shown solution makes every side the same', (await say(page)).includes('Magic!'), await say(page));
  const chips = await page.$$eval('.sum-chip', (c) => c.map((x) => x.textContent));
  check('Magic sums: all three sides add up to 11', chips.length === 3 && chips.every((t) => t.includes('= 11')), chips.join(' / '));
  await sh('magic');

  // Bar model: "times as many", 24 together, 3 times → 1 box = 6.
  await go(page, '#/lab/bar');
  for (let i = 0; i < 3; i++) await page.click('[data-step]');
  const steps = await page.$$eval('.lab-play .steps li', (l) => l.map((x) => x.textContent));
  check('Bar model: 3 steps, finding 1 box = 24 ÷ 4 = 6', steps.length === 3 && steps[1].includes('24 ÷ 4 = 6'), steps.join(' / '));
  await page.click('.lab-tabs button:has-text("Balance scale")');
  await page.click('[data-weight="10"]');
  check('Balance: adding a weight updates the scale', (await say(page)).length > 10, await say(page));

  // Fractions: 1/2 and 2/4 line up as equal.
  await go(page, '#/lab/fraction');
  await page.click('.fwall__row:nth-child(2) .fwall__part:nth-child(1)');
  await page.click('.fwall__row:nth-child(4) .fwall__part:nth-child(2)');
  check('Fraction wall: shading 1/2 and 2/4 shows they are equal', (await say(page)).includes('1/2 = 2/4'), await say(page));
  await sh('fraction');

  // Area: 6 squares in a row: area 6, perimeter 14; as a 2 × 3 block: perimeter 10.
  await go(page, '#/lab/area');
  for (let j = 0; j < 6; j++) await page.click(`.cellgrid--area [data-i="2"][data-j="${j}"]`);
  let nums = await page.$$eval('.stat .big-num', (e) => e.map((x) => x.textContent));
  check('Area: 6 squares in a line have area 6 and perimeter 14', nums[0] === '6' && nums[1] === '14', nums.join(', '));
  await page.click('button:has-text("Clear")');
  for (const [i, j] of [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]]) await page.click(`.cellgrid--area [data-i="${i}"][data-j="${j}"]`);
  nums = await page.$$eval('.stat .big-num', (e) => e.map((x) => x.textContent));
  check('Area: the same 6 squares as a 2 × 3 block have perimeter 10', nums[0] === '6' && nums[1] === '10', nums.join(', '));
  await sh('area');

  // Pattern: red, yellow, blue repeating: bead 100 is red.
  await go(page, '#/lab/pattern');
  check('Pattern: in a red-yellow-blue cycle, bead 100 is red', (await page.textContent('.bead-calc')).includes('Bead 100 is red'));
  await page.click('.lab-tabs button:has-text("Matchsticks")');
  check('Pattern: 3 squares in a row need 10 matchsticks', (await page.textContent('.lab-play .lab-big')).includes('10 matchsticks'));

  // Clock: 09:40 → 13:15 is 3 h 35 min; Monday + 100 days is Wednesday.
  await go(page, '#/lab/clock');
  check('Clock: 09:40 to 13:15 is 3 h 35 min', (await page.textContent('.lab-play .lab-big')).includes('3 h 35 min'));
  await page.click('.lab-tabs button:has-text("Day jumper")');
  await page.click('[data-jump]');
  await page.waitForTimeout(100);
  check('Day jumper: 100 days after Monday is a Wednesday', (await say(page)).includes('Wednesday'), await say(page));
  await page.click('.lab-tabs button:has-text("Month maker")');
  check('Month maker: a 31-day month starting Friday has 5 Fridays, Saturdays and Sundays', (await page.$$eval('.sum-chip--ok', (c) => c.map((x) => x.textContent))).join(' ').match(/Friday|Saturday|Sunday/g)?.length === 3);

  // Digits: biggest and smallest from 3, 0, 7, 5.
  await go(page, '#/lab/digit');
  await page.click('button:has-text("Biggest")');
  let slots = await page.$$eval('.digit-slot', (s) => s.map((x) => x.textContent).join(''));
  check('Digit cards: biggest from 3, 0, 7, 5 is 7530', slots === '7530', slots);
  await page.click('button:has-text("Smallest")');
  slots = await page.$$eval('.digit-slot', (s) => s.map((x) => x.textContent).join(''));
  check('Digit cards: smallest is 3057 (0 cannot go first)', slots === '3057', slots);
  await page.click('.lab-tabs button:has-text("Divisibility checker")');
  const div = await page.$$eval('.div-cell', (c) => c.map((x) => `${x.querySelector('b').textContent}:${x.classList.contains('div-cell--ok') ? 'y' : 'n'}`).join(' '));
  check('Divisibility: 2024 is divisible by 2, 4, 8 and 11 but not 3, 5, 9', div === '÷ 2:y ÷ 3:n ÷ 4:y ÷ 5:n ÷ 6:n ÷ 8:y ÷ 9:n ÷ 10:n ÷ 11:y', div);

  // Graph: trace the house with a cross in one go.
  await go(page, '#/lab/graph');
  for (const d of [0, 1, 2, 3, 0, 2, 4, 3, 1]) await page.click(`[data-dot="${d}"]`);
  check('Graph: the house with a cross can be traced in one go', (await say(page)).includes('Done in one go'), await say(page));
  await sh('graph');
  await page.click('.lab-tabs button:has-text("Map colouring")');
  await page.click('button:has-text("How many colours")');
  check('Map colouring: the ring map needs 4 colours', (await say(page)).includes('needs 4'), await say(page));

  // Game: from 15 counters, always leave a multiple of 4, and beat smart Roo.
  await go(page, '#/lab/game');
  for (let t = 0; t < 10; t++) {
    const left = await page.$$eval('.pile .counter', (c) => c.length);
    if (!left) break;
    const take = left % 4 || 1;
    await page.click(`[data-take="${take}"]`);
    await page.waitForTimeout(400);
  }
  check('Game: leaving multiples of 4 beats smart Roo', (await say(page)).includes('You win'), await say(page));
  await sh('game');

  // Chance: 100 spins are counted.
  await go(page, '#/lab/probability');
  await page.click('[data-spin100]');
  check('Chance: "Spin 100" records 100 spins', (await page.textContent('.tally')).includes('100 spins'));
  await page.click('.lab-tabs button:has-text("Two dice")');
  check('Two dice: a total of 7 has 6 ways out of 36', (await say(page)).includes('6 ways out of 36'), await say(page));

  // Keyboard answers a lab challenge question.
  await go(page, '#/lab/gears?mode=challenge');
  await page.waitForSelector('.lab-card .opt');
  await page.keyboard.press('c');
  await page.waitForTimeout(80);
  check('Keyboard: A–E answer lab challenge questions', (await page.$$('.lab-card .opt--miss, .lab-card .opt--right')).length > 0);

  check('no console errors during the lab interactions', errors.length === 0, errors.slice(0, 3).join(' / '));
  await ctx.close();
}

// ---------- 4. a build puzzle can be solved by hand, and scores ----------
{
  const vp = VPS[2];
  const { ctx, page, errors } = await fresh(vp, BASE);
  await go(page, '#/lab/digit?mode=challenge');
  await page.waitForSelector('.lab-card .tile');
  // Read the cards and the goal, work out the answer here, and place the cards.
  const text = await page.textContent('.lab-card .q-text');
  const cards = /cards (\d(?:, \d)+)/.exec(text)[1].split(', ').map(Number);
  const big = text.includes('biggest');
  const want = cards.slice().sort((a, b) => (big ? b - a : a - b));
  if (!big && want[0] === 0) { const k = want.findIndex((d) => d !== 0); [want[0], want[k]] = [want[k], want[0]]; }
  for (let i = 0; i < want.length; i++) {
    await page.click(`.lab-card .tile[data-tile="${want[i]}"]`);
    await page.click(`.lab-card .digit-slot >> nth=${i}`);
  }
  await page.click('.check-btn');
  await page.waitForTimeout(100);
  check('Build puzzle: arranging the cards right counts as right first time', (await page.$$('.lab-card .win-bubble')).length === 1);
  check('Build puzzle: "Next" appears after a right answer', await page.isVisible('.next-btn'));
  await page.screenshot({ path: `${outDir}/${vp.name}-build-puzzle-right.png`, fullPage: true });
  const xpBefore = (await store(page)).xp;
  for (let i = 0; i < 4; i++) {
    await page.click('.next-btn');
    await page.waitForSelector('.lab-card');
    await page.click('.lab-card button:has-text("Show me how")');
    await page.waitForSelector('.next-btn:not([hidden])');
  }
  await page.click('.next-btn');
  await page.waitForSelector('.lab-end');
  const st = await store(page);
  check('Challenge end: 1 right first time gives 1/5, +15 XP and a star', (await page.textContent('.lab-end .big-num')).trim() === '1/5' && st.xp - xpBefore >= 15 && st.labs.digit.best === 1, `xp +${st.xp - xpBefore}, best ${st.labs.digit.best}`);
  await page.screenshot({ path: `${outDir}/${vp.name}-challenge-end.png`, fullPage: true });
  check('no console errors in the build puzzle', errors.length === 0, errors.join(' / '));
  await ctx.close();
}

// ---------- 5. labs on the plan: Friday snacks, lesson links, explanations ----------
{
  const vp = VPS[0];
  // Friday 11 Dec: the snack would be the 3D Net Folder (Stage 4), so the warm-up stays a sprint.
  const { ctx, page, errors } = await fresh(vp, { v: 1, settings: { pretendToday: '2026-12-11', motion: 'reduce' } });
  await go(page, '#/today');
  await page.waitForSelector('.round');
  const first = await page.textContent('.round h3');
  check('Friday 11 Dec: the 3D snack is not built yet, so the warm-up is the sprint', first.includes('Warm-up sprint'), first);
  // Friday 18 Dec: the Mirror & Turn Lab snack.
  await page.evaluate(([k]) => { const s = JSON.parse(localStorage.getItem(k)); s.settings.pretendToday = '2026-12-18'; localStorage.setItem(k, JSON.stringify(s)); }, [KEY]);
  await page.reload();
  await go(page, '#/today');
  await page.waitForSelector('.round');
  const snack = await page.$eval('.round', (r) => ({ name: r.querySelector('h3').textContent, href: r.querySelector('a')?.getAttribute('href') }));
  check('Friday 18 Dec: the warm-up is a spatial snack in a lab', snack.name.includes('Spatial snack') && /#\/lab\/\w+\?for=/.test(snack.href), JSON.stringify(snack));
  await page.screenshot({ path: `${outDir}/${vp.name}-friday-snack.png`, fullPage: true });
  await go(page, snack.href);
  await page.waitForSelector('.banner');
  check('The lab shows the Friday-snack banner', (await page.textContent('.banner')).includes('Friday spatial snack'));
  await page.screenshot({ path: `${outDir}/${vp.name}-snack-lab.png` });
  const forKey = new URLSearchParams(snack.href.split('?')[1]).get('for');
  await runChallenge(page);
  let st = await store(page);
  check('Finishing the snack lab challenge ticks off the warm-up', !!st.lessons[forKey]?.steps?.warmup, forKey);
  await go(page, '#/today');
  await page.waitForSelector('.round');
  check('Today shows the snack round as done', (await page.$$('.round--done')).length >= 1);

  // A lesson day shows a Lab corner, and the lesson intro links to the lab.
  await page.evaluate(([k]) => { const s = JSON.parse(localStorage.getItem(k)); s.settings.pretendToday = '2026-12-08'; localStorage.setItem(k, JSON.stringify(s)); }, [KEY]);
  await page.reload();
  await go(page, '#/today');
  await page.waitForSelector('.rounds');
  check('Today (digits lesson) has a Lab corner linking to the Digit Lab', !!(await page.$('.lab-corner a[href="#/lab/digit"]')));
  await go(page, '#/lesson/digits-1/practice');
  await page.waitForSelector('[data-start]');
  check('The practice intro has a button to the Digit Lab', !!(await page.$('a[href="#/lab/digit"]')));
  await page.click('[data-start]');
  await page.waitForSelector('.q-card .opt');
  await page.click('.q-actions button:has-text("Show me how")');
  await page.waitForSelector('.explain');
  check('Practice explanations link to the lab for that topic', !!(await page.$('.explain__lab a[href="#/lab/digit"]')));
  await page.screenshot({ path: `${outDir}/${vp.name}-explain-lab-link.png`, fullPage: true });
  check('no console errors on the plan pages', errors.length === 0, errors.join(' / '));
  await ctx.close();
}

await browser.close();
writeFileSync(`${outDir}/results.json`, JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed. Screenshots in ${outDir}`);
process.exit(failed.length ? 1 : 0);
