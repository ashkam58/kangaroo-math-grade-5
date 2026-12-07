// Screen-sized screenshots for showing progress (not a test).
//   node tests/e2e/showcase.mjs <stage>
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(resolve(here, '../../../Kangaroo-Coach.html')).href;
const stage = process.argv[2] || 'latest';
const out = resolve(here, '../../test-output', stage, 'showcase');
mkdirSync(out, { recursive: true });
const executablePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const browser = await chromium.launch({ executablePath, headless: true });

// A student four days in, who missed Tue 8 and Wed 9 Dec, so catch-up is on.
const midway = {
  v: 1,
  xp: 640, stars: 23,
  settings: { pretendToday: '2026-12-10' },
  activity: { '2026-12-07': { xp: 320, minutes: 50, steps: 5 }, '2026-12-10': { xp: 40, minutes: 8, steps: 1 } },
  lessons: {
    'speed-1': { steps: { warmup: '2026-12-07', learn: '2026-12-07', practice: '2026-12-07', twister: '2026-12-07', recap: '2026-12-07' }, doneOn: '2026-12-07' },
    'digits-1': { steps: { warmup: '2026-12-10' } },
  },
};

const shots = [
  { vp: { width: 1024, height: 768 }, name: 'tablet-landscape-home', hash: '#/', state: { v: 1, settings: { pretendToday: '2026-12-07' } } },
  { vp: { width: 768, height: 1024 }, name: 'tablet-portrait-home', hash: '#/', state: { v: 1, settings: { pretendToday: '2026-12-07' } } },
  { vp: { width: 1440, height: 900 }, name: 'laptop-home-catchup', hash: '#/', state: midway },
  { vp: { width: 1440, height: 900 }, name: 'laptop-today-catchup', hash: '#/today', state: midway },
  { vp: { width: 1024, height: 768 }, name: 'tablet-landscape-calendar-catchup', hash: '#/calendar', state: midway, scrollTo: '.month' },
  { vp: { width: 768, height: 1024 }, name: 'tablet-portrait-sprint', hash: '#/sprint?for=speed-1', state: midway, click: '#start-sprint' },
];

for (const s of shots) {
  const ctx = await browser.newContext({ viewport: s.vp, hasTouch: s.vp.width < 1100 });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.evaluate((st) => { localStorage.clear(); localStorage.setItem('kangaroo-coach/v1', JSON.stringify(st)); }, s.state);
  await page.goto(url + s.hash);
  await page.reload();
  await page.waitForTimeout(400);
  if (s.click) { await page.click(s.click); await page.waitForTimeout(300); }
  if (s.scrollTo) await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView(), s.scrollTo);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/${s.name}.png` });
  console.log('saved', s.name);
  await ctx.close();
}
await browser.close();
