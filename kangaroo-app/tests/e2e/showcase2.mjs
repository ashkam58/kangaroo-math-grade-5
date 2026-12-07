// Clean showcase screenshots for Stage 2 (no test toasts in the way).
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(resolve(here, '../../../Kangaroo-Coach.html')).href;
const out = resolve(here, '../../test-output/stage2/showcase');
mkdirSync(out, { recursive: true });
const executablePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath, headless: true });
const KEY = 'kangaroo-coach/v1';

async function open(w, h, state) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 1100 });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.evaluate(([k, s]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, state]);
  await page.reload();
  return { ctx, page };
}
const go = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(150); };
const quiet = (p) => p.evaluate(() => document.querySelectorAll('.toast-host, canvas').forEach((e) => { e.style.display = 'none'; }));

// 1. A scored 2021 paper with a realistic spread of answers (tablet portrait).
{
  const { ctx, page } = await open(768, 1024, { v: 1, settings: { pretendToday: '2027-02-27' } });
  const key = 'BEAEDBBAADADBBCECBECBBADACBABA'.split('');
  const mine = key.map((c, i) => (i === 4 || i === 13 || i === 22 ? 'A' : i === 18 || i === 26 || i === 28 ? '-' : i === 24 ? 'C' : c)).join('');
  await go(page, '#/papers/2021');
  await page.fill('#typed-answers', mine);
  await page.click('button:has-text("Fill in")');
  await page.click('#score-paper');
  await page.waitForSelector('.score-hero__big b');
  await page.waitForTimeout(1500);
  await quiet(page);
  await page.$eval('#paper-results', (el) => el.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => window.scrollBy(0, -90));
  await page.screenshot({ path: `${out}/tablet-portrait-paper-2021-scored.png` });
  await ctx.close();
}

// 2. Mock review, top half (tablet landscape).
{
  const { ctx, page } = await open(1024, 768, { v: 1, settings: { pretendToday: '2026-12-12' } });
  await go(page, '#/mock/mock-mini-1?for=day-2026-12-12');
  await page.click('#start-mock');
  await page.waitForSelector('.mock-bar');
  for (let i = 0; i < 15; i++) {
    if (i % 3 !== 2) await page.click(`.q-card .opt >> nth=${(i * 2) % 5}`);
    if (i < 14) await page.click('.q-actions .btn--good');
  }
  await page.click('.mock-bar button:has-text("Finish")');
  await page.click('#confirm-finish');
  await page.waitForSelector('.score-hero');
  await page.waitForTimeout(1800);
  await quiet(page);
  await page.screenshot({ path: `${out}/tablet-landscape-mock-review.png` });
  await ctx.close();
}
await browser.close();
console.log('ok');
