# Kangaroo Coach

An offline study app for the Canadian Math Kangaroo contest, Grade 5–6. It holds a
day-by-day plan up to contest day, practice questions with hints and step-by-step
explanations, an Error Log that brings missed questions back after 1, 3 and 7 days,
timed mock tests with Kangaroo scoring, a past-paper score tracker, and hands-on labs.

**Work in progress:** stages 1–3 of 6 are built. Still to come: the 3D labs, the lessons
and reference pages, and the full 200-question bank.

## Use it

Download `Kangaroo-Coach.html` and open it in any modern browser (Chrome, Edge, Safari),
on a tablet or a laptop. It is one file and works without the internet. Progress is
saved in the browser; use **Settings → Export** to keep a backup.

The past-paper PDFs are not in this repository. Put your own copies in the same folder
as `Kangaroo-Coach.html` so the **Open the PDF** buttons can find them. The expected names
are `2020-Grade 5 and 6.pdf` … `2023-Grade 5 and 6.pdf`, `2024_Sample.pdf` and `2025_Sample.pdf`.

## Build and test

The source is in `kangaroo-app/` (TypeScript and Vite, no framework). You need a recent Node.js (22 or newer).

```
cd kangaroo-app
npm install
npm run build          # makes ../Kangaroo-Coach.html
npx vitest run         # unit tests: every answer key re-solved by brute force
node tests/e2e/run.mjs     # browser checks (uses the installed Edge or Chrome)
node tests/e2e/stage2.mjs
node tests/e2e/stage3.mjs
```

All questions are original, written in the Kangaroo style; none are copied from contest papers.
