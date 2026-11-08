#!/usr/bin/env node
// Clicks through the real user journey in headless Chrome: dragging a point, moving a
// slider, passing and failing an exercise, progress surviving a reload, course
// completion, the theme toggle and the mobile layout.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { COURSES } from '../courses/index.js';
import { serve } from './serve.mjs';

const server = await serve(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const course = COURSES[0];
const lessons = (await course.load()).default;
const go = async (lesson) => {
  await page.evaluate((h) => { location.hash = h; }, `#/${course.id}/${lesson.id}`);
  await page.waitForFunction((t) => document.querySelector('.lesson-title h1')?.textContent === t, lesson.title);
};
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('learn-math:v1')));

// Answers the open exercise, choosing right or wrong for each question.
async function answerQuiz(lesson, correctCount) {
  const key = new Map();
  for (const q of lesson.quiz) key.set(await rendered(q.q), await rendered(q.options[q.answer]));
  for (let i = 0; i < lesson.quiz.length; i++) {
    await page.waitForSelector('.q-option:not(:disabled)');
    const answer = key.get(await page.locator('.q-text').innerHTML());
    assert.ok(answer, 'the question on screen is one of the lesson questions');
    const options = page.locator('.q-option');
    const n = await options.count();
    let right = -1;
    for (let j = 0; j < n; j++) {
      if ((await options.nth(j).innerHTML()) === answer) right = j;
    }
    assert.notEqual(right, -1, `could not find the right option for ${lesson.id}`);
    const pick = i < correctCount ? right : (right + 1) % n;
    await options.nth(pick).click();
    await page.click('#q-next');
  }
}

// Goes through the DOM so the HTML is serialized the same way as what's on screen.
const rendered = (text) => page.evaluate(async (t) => {
  const { renderMath } = await import('/src/mathtext.js');
  const el = document.createElement('div');
  el.innerHTML = renderMath(t);
  return el.innerHTML;
}, text);

await page.goto(base);
await page.waitForSelector('#hero-canvas canvas');
assert.equal(await page.locator('.course-link').count(), COURSES.length, 'sidebar lists every course');

// Opening a course lands on its first unfinished lesson.
await page.click(`a.course-link[href="#/${course.id}"]`);
await page.waitForFunction((t) => document.querySelector('.lesson-title h1')?.textContent === t, lessons[0].title);
assert.equal(await page.locator('.lesson-link').count(), lessons.length, 'sidebar lists the lessons');
assert.ok(await page.locator('.tutorial p').count(), 'tutorial is rendered');

// The session fills the viewport: nothing scrolls the page.
const box = await page.evaluate(() => ({ main: document.querySelector('.lesson').getBoundingClientRect().height, stage: document.querySelector('.stage').getBoundingClientRect().height, h: innerHeight, sw: document.documentElement.scrollWidth, w: innerWidth }));
assert.equal(box.main, box.h, 'lesson is exactly viewport height');
assert.ok(box.stage > box.h * 0.5, `diagram gets most of the screen (${box.stage}px)`);
assert.ok(box.sw <= box.w, 'no horizontal scroll');

// Dragging a point changes the readout.
const dragLesson = lessons.find((l) => Object.keys(l.viz.points ?? {}).length && l.viz.readout);
await go(dragLesson);
await page.waitForTimeout(150);
const before = await page.locator('#readouts').innerText();
const key = Object.keys(dragLesson.viz.points)[0];
const canvas = await page.locator('.stage canvas').boundingBox();
const handle = await page.evaluate(async ({ key, def }) => {
  const c = document.querySelector('.stage canvas');
  return { w: c.clientWidth, h: c.clientHeight };
}, { key, def: null });
const { resolveView } = await import('../src/viz/state.js');
const v = resolveView(dragLesson.viz.view, handle.w, handle.h);
const p = dragLesson.viz.points[key];
const x = canvas.x + ((p.x - v.xmin) / (v.xmax - v.xmin)) * handle.w;
const y = canvas.y + handle.h - ((p.y - v.ymin) / (v.ymax - v.ymin)) * handle.h;
await page.mouse.move(x, y);
await page.mouse.down();
await page.mouse.move(x + 90, y + 40, { steps: 6 });
await page.mouse.up();
await page.waitForTimeout(100);
assert.notEqual(await page.locator('#readouts').innerText(), before, 'dragging a point changes the readout');

// Reset restores the starting state.
await page.click('.ctl-reset');
await page.waitForTimeout(100);
assert.equal(await page.locator('#readouts').innerText(), before, 'reset restores the readout');

// A slider changes the state and its label.
const sliderLesson = lessons.find((l) => Object.values(l.viz.params ?? {}).some((c) => !c.type));
if (sliderLesson) {
  await go(sliderLesson);
  await page.waitForTimeout(100);
  const out = page.locator('.ctl-slider output').first();
  const was = await out.innerText();
  await page.locator('.ctl-slider input').first().evaluate((el) => {
    el.value = el.value === el.max ? el.min : el.max;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(100);
  assert.notEqual(await out.innerText(), was, 'slider updates its value');
}

// Failing does not complete the lesson; passing does.
const first = lessons[0];
await go(first);
await page.click('#open-quiz');
await answerQuiz(first, 0);
await page.waitForSelector('.result');
assert.match(await page.locator('.result h3').innerText(), /Not yet/);
assert.ok(!(await stored()).lessons[`${course.id}/${first.id}`].passed, 'failed quiz is not a pass');
await page.click('#q-retry');
await answerQuiz(first, first.quiz.length);
await page.waitForSelector('.result');
assert.match(await page.locator('.result h3').innerText(), /Lesson complete/);
assert.ok((await stored()).lessons[`${course.id}/${first.id}`].passed, 'passed quiz is saved');
await page.keyboard.press('Escape');
assert.ok(await page.locator('#drawer').isHidden(), 'Escape closes the exercise');

// Progress survives a reload.
await page.reload();
await page.waitForSelector('.lesson-link .mark.passed');
assert.equal(await page.locator('.lesson-link .mark.passed').count(), 1);

// Passing every lesson completes the course.
for (const lesson of lessons.slice(1)) {
  await go(lesson);
  await page.click('#open-quiz');
  await answerQuiz(lesson, lesson.quiz.length);
  await page.waitForSelector('.result');
}
assert.match(await page.locator('.result h3').innerText(), /You finished/);
assert.equal(await page.locator('.course.open .course-count').innerText(), 'Complete');

// Theme toggle persists.
const theme = await page.evaluate(() => document.documentElement.dataset.theme);
await page.click('#theme-toggle');
assert.notEqual(await page.evaluate(() => document.documentElement.dataset.theme), theme);
await page.reload();
await page.waitForSelector('.lesson');
assert.notEqual(await page.evaluate(() => document.documentElement.dataset.theme), theme, 'theme survives a reload');

// Unknown routes fail gracefully.
await page.evaluate(() => { location.hash = '#/nope/nothing'; });
await page.waitForSelector('.notfound');

// Phone layout: no sideways scroll, sidebar opens as a drawer.
const phone = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true });
const mobile = await phone.newPage();
mobile.on('pageerror', (e) => errors.push(e.message));
await mobile.goto(`${base}#/${course.id}/${lessons[2].id}`);
await mobile.waitForSelector('.stage canvas');
await mobile.waitForTimeout(200);
const size = await mobile.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, stage: document.querySelector('.stage').getBoundingClientRect().height }));
assert.ok(size.sw <= size.w, `no sideways scroll on a phone (${size.sw} > ${size.w})`);
assert.ok(size.stage >= 200, `diagram is usable on a phone (${size.stage}px)`);
await mobile.click('#nav-toggle');
await mobile.waitForFunction(() => document.querySelector('#sidebar').getBoundingClientRect().left === 0);

await browser.close();
server.close();
assert.deepEqual(errors, [], 'no errors in the console');
console.log('OK: user journey passed.');
