// Browser tests and screenshots, using the Edge (or Chrome) already installed
// on this computer: nothing to download.
//
//   node tests/e2e/run.mjs [stage]
//
// Opens the built single file (../Kangaroo-Coach.html) at tablet and laptop
// sizes, walks through the screens, fails on any console error, and saves
// screenshots to test-output/<stage>/.

import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appFile = resolve(here, '../../../Kangaroo-Coach.html');
const stage = process.argv[2] || 'latest';
const outDir = resolve(here, '../../test-output', stage);
mkdirSync(outDir, { recursive: true });

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const executablePath = BROWSERS.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Edge or Chrome found');

const VIEWPORTS = [
  { name: 'tablet-landscape', width: 1024, height: 768, touch: true },
  { name: 'tablet-portrait', width: 768, height: 1024, touch: true },
  { name: 'laptop', width: 1440, height: 900, touch: false },
];

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};

const url = pathToFileURL(appFile).href;
const browser = await chromium.launch({ executablePath, headless: true });

for (const vp of VIEWPORTS) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  // Start from a clean save, with "today" pinned to the plan's first day.
  await page.goto(url);
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('kangaroo-coach/v1', JSON.stringify({ v: 1, settings: { pretendToday: '2026-12-07' } }));
  });
  await page.goto(url + '#/');
  await page.reload();
  await page.waitForSelector('.ticket');
  await page.evaluate(() => document.fonts.ready);

  const fontsOk = await page.evaluate(() => document.fonts.check('600 30px Fredoka') && document.fonts.check('400 20px Nunito'));
  check(`[${vp.name}] Fredoka and Nunito fonts load offline`, fontsOk);

  const bodySize = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  check(`[${vp.name}] body text is at least 20px`, bodySize >= 20, `${bodySize}px`);

  const mission = await page.textContent('#mission-title');
  check(`[${vp.name}] home shows today's mission`, /Times-table turbo/.test(mission || ''), mission || '');
  const days = await page.textContent('.marquee__cell--days .marquee__num');
  check(`[${vp.name}] countdown shows days`, Number(days) > 0, `${days} days`);
  await page.screenshot({ path: `${outDir}/${vp.name}-01-home.png`, fullPage: true });

  // Overflow check: nothing wider than the screen.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`[${vp.name}] no sideways scrolling on home`, overflow <= 1, `${overflow}px extra`);

  await page.goto(url + '#/today');
  await page.waitForSelector('.rounds');
  const rounds = await page.$$eval('.round h3', (els) => els.map((e) => e.textContent));
  check(`[${vp.name}] today shows the five rounds`, rounds.length === 5, rounds.join(' | '));
  await page.screenshot({ path: `${outDir}/${vp.name}-02-today.png`, fullPage: true });

  await page.goto(url + '#/calendar');
  await page.waitForSelector('.cal');
  const cells = await page.$$eval('.cal__day:not(.cal__day--blank)', (els) => els.length);
  check(`[${vp.name}] calendar shows every day to the contest`, cells === 102, `${cells} days`);
  await page.screenshot({ path: `${outDir}/${vp.name}-03-calendar.png`, fullPage: false });

  await page.goto(url + '#/settings');
  await page.waitForSelector('#contest-date');
  await page.screenshot({ path: `${outDir}/${vp.name}-04-settings.png`, fullPage: true });

  // Sprint: start it, answer one right and one wrong.
  await page.goto(url + '#/sprint?for=speed-1');
  await page.click('#start-sprint');
  await page.waitForSelector('.sprint__expr');
  const expr = (await page.textContent('.sprint__expr')).replace('=', '').trim();
  const answer = await page.evaluate((e) => {
    const t = e.replace(/×/g, '*').replace(/−/g, '-').replace(/÷/g, '/');
    if (/^Double (\d+)$/.test(e)) return 2 * Number(e.split(' ')[1]);
    if (/^Half of/.test(e)) return Number(e.split(' ')[2]) / 2;
    // eslint-disable-next-line no-new-func
    return Function(`return (${t})`)();
  }, expr);
  for (const ch of String(answer)) await page.keyboard.press(ch);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.sprint__answer.ok');
  check(`[${vp.name}] sprint accepts a right answer (${expr} = ${answer})`, true);
  await page.waitForTimeout(600);
  await page.keyboard.press('9'); await page.keyboard.press('9'); await page.keyboard.press('9'); await page.keyboard.press('9');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.sprint__answer.no');
  const tip = await page.textContent('.sprint__feedback');
  check(`[${vp.name}] a wrong answer shows the answer and a tip, not just "wrong"`, /=/.test(tip || '') && (tip || '').length > 20, (tip || '').slice(0, 90));
  await page.screenshot({ path: `${outDir}/${vp.name}-05-sprint.png`, fullPage: false });

  // Keyboard focus is visible.
  await page.goto(url + '#/');
  await page.waitForSelector('.ticket');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  const focusRing = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check(`[${vp.name}] keyboard focus ring is visible`, focusRing !== 'none', focusRing);

  check(`[${vp.name}] no console errors`, errors.length === 0, errors.join(' / '));
  await ctx.close();
}

// Reduced motion: Roo stops animating.
{
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(url + '#/');
  await page.waitForSelector('.ticket');
  const anim = await page.evaluate(() => getComputedStyle(document.querySelector('.roo .roo-eyes')).animationName);
  const cls = await page.evaluate(() => document.documentElement.classList.contains('reduce-motion'));
  check('reduced-motion is respected (no Roo animation)', anim === 'none' && cls, `animation: ${anim}`);
  await ctx.close();
}

await browser.close();
writeFileSync(`${outDir}/results.json`, JSON.stringify(results, null, 2));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed. Screenshots in ${outDir}`);
process.exit(failed.length ? 1 : 0);
