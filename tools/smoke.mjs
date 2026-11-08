#!/usr/bin/env node
// Opens every lesson in headless Chrome. Fails on console errors, exceptions or a
// blank canvas. With --shots DIR it also saves one PNG per lesson plus contact sheets.
// Usage: node tools/smoke.mjs [--course id] [--shots dir]
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { COURSES } from '../courses/index.js';
import { serve } from './serve.mjs';

const arg = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
const onlyCourse = arg('--course');
const shotsDir = arg('--shots');
const SHEET_COLS = 2;
const SHEET_ROWS = 3;

const server = await serve(0); // 0 picks a free port, so parallel runs don't collide
const PORT = server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const problems = [];
let where = 'boot';
page.on('pageerror', (e) => problems.push(`${where}: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') problems.push(`${where}: console: ${m.text()}`); });
page.on('requestfailed', (r) => problems.push(`${where}: request failed: ${r.url()}`));
page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) problems.push(`${where}: HTTP ${r.status()} ${r.url()}`); });

const painted = () => page.evaluate(() => {
  const c = document.querySelector('.stage canvas');
  if (!c || c.width < 10) return 0;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const seen = new Set();
  for (let i = 0; i < d.length; i += 4 * 97) seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
  return seen.size;
});

await page.goto(`http://127.0.0.1:${PORT}/`);
await page.waitForSelector('.hero canvas, #hero-canvas canvas');
if (shotsDir) {
  await mkdir(shotsDir, { recursive: true });
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(shotsDir, '_home.png') });
}

let count = 0;
const saved = [];
for (const course of COURSES) {
  if (onlyCourse && course.id !== onlyCourse) continue;
  const lessons = (await course.load()).default;
  for (const lesson of lessons) {
    where = `${course.id}/${lesson.id}`;
    await page.evaluate((h) => { location.hash = h; }, `#/${course.id}/${lesson.id}`);
    await page.waitForFunction((t) => document.querySelector('.lesson-title h1')?.textContent === t, lesson.title);
    await page.waitForTimeout(90);
    if ((await painted()) < 2) problems.push(`${where}: canvas looks blank`);
    // The tutorial should not need scrolling on a normal laptop screen.
    const overflow = await page.evaluate(() => { const h = document.querySelector('.lesson-head'); return h.scrollHeight - h.clientHeight; });
    if (overflow > 4) problems.push(`${where}: tutorial header overflows by ${overflow}px`);
    if (shotsDir) {
      const file = join(shotsDir, `${course.id}--${String(count).padStart(3, '0')}-${lesson.id}.png`);
      await page.screenshot({ path: file });
      saved.push(file);
    }
    count++;
  }
}

if (shotsDir) {
  const perSheet = SHEET_COLS * SHEET_ROWS;
  const sheetPage = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  for (let i = 0; i * perSheet < saved.length; i++) {
    const batch = saved.slice(i * perSheet, (i + 1) * perSheet);
    const imgs = await Promise.all(batch.map(async (f) => `<img src="data:image/png;base64,${(await readFile(f)).toString('base64')}">`));
    await sheetPage.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${SHEET_COLS},1fr);gap:4px;background:#333}img{width:100%;display:block}</style>${imgs.join('')}`);
    await sheetPage.waitForTimeout(150);
    await sheetPage.screenshot({ path: join(shotsDir, `_sheet-${String(i).padStart(2, '0')}.png`), fullPage: true });
  }
}

await browser.close();
server.close();
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  console.error(`\n${problems.length} problem(s) across ${count} lessons.`);
  process.exit(1);
}
console.log(`OK: ${count} lessons rendered without errors.`);
