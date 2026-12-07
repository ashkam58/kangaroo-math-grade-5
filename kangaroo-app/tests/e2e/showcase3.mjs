// Clean screenshots of Stage 3 for the parent: test-output/stage3/showcase/.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(resolve(here, '../../../Kangaroo-Coach.html')).href;
const out = resolve(here, '../../test-output/stage3/showcase');
mkdirSync(out, { recursive: true });
const executablePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath, headless: true });
const KEY = 'kangaroo-coach/v1';

async function open(vp) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 1100, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.evaluate(([k]) => { localStorage.setItem(k, JSON.stringify({ v: 1, xp: 640, stars: 23, settings: { pretendToday: '2026-12-07', motion: 'reduce', muted: true }, labs: { mirror: { visits: 3, rounds: 2, best: 4 }, gears: { visits: 2, rounds: 1, best: 5 }, magic: { visits: 1, rounds: 1, best: 3 } } })); }, [KEY]);
  await page.reload();
  return { ctx, page };
}
const go = async (page, h) => { await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(250); };
const scrollTo = (page, sel, off = 110) => page.evaluate(([s, o]) => { const el = document.querySelector(s); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - o); }, [sel, off]);
const TL = { width: 1024, height: 768 }, TP = { width: 768, height: 1024 }, LP = { width: 1440, height: 900 };

{ const { ctx, page } = await open(TL); await go(page, '#/labs'); await page.screenshot({ path: `${out}/1-labs-room-tablet.png` }); await ctx.close(); }
{ const { ctx, page } = await open(TL); await go(page, '#/lab/foldcut');
  await page.click('[data-fold="L"]'); await page.click('[data-fold="U"]'); await page.click('.cellgrid--paper [data-i="1"][data-j="2"]'); await page.click('[data-unfold]'); await page.waitForTimeout(200);
  await scrollTo(page, '.lab-row'); await page.screenshot({ path: `${out}/2-fold-and-cut-unfolded-tablet.png` }); await ctx.close(); }
{ const { ctx, page } = await open(LP); await go(page, '#/lab/gears'); await page.screenshot({ path: `${out}/3-gears-laptop.png` }); await ctx.close(); }
{ const { ctx, page } = await open(TP); await go(page, '#/lab/counting');
  await page.click('.corner[aria-label^="crossing row 2, column 3"]'); await page.click('[data-fill]'); await page.waitForTimeout(200);
  await scrollTo(page, '.lab-play .stepper', 90); await page.screenshot({ path: `${out}/4-counting-paths-portrait.png` }); await ctx.close(); }
{ const { ctx, page } = await open(TL); await go(page, '#/lab/magic'); await page.click('button:has-text("Show me one")');
  await scrollTo(page, '.lab-play .btn-row', 100); await page.screenshot({ path: `${out}/5-magic-triangle-tablet.png` }); await ctx.close(); }
{ const { ctx, page } = await open(LP); await go(page, '#/lab/mirror?mode=challenge'); await page.waitForSelector('.lab-card .opt');
  await page.click('.lab-card button:has-text("Show me how")'); await page.waitForTimeout(150);
  await scrollTo(page, '.lab-ch-head', 100); await page.screenshot({ path: `${out}/6-mirror-challenge-laptop.png` }); await ctx.close(); }
{ const { ctx, page } = await open(TL); await go(page, '#/lab/game');
  for (let t = 0; t < 10; t++) { const left = await page.$$eval('.pile .counter', (c) => c.length); if (!left) break; await page.click(`[data-take="${left % 4 || 1}"]`); await page.waitForTimeout(400); }
  await page.click('button:has-text("Play again")'); await page.click('[data-take="3"]'); await page.waitForTimeout(400); await page.click('button:has-text("Show the secret")'); await scrollTo(page, '.game-controls', 100); await page.screenshot({ path: `${out}/7-game-beat-roo-tablet.png` }); await ctx.close(); }
await browser.close();
console.log('showcase saved to', out);
