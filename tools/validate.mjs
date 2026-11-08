#!/usr/bin/env node
// Checks every course without a browser. Runs each visualization against the real
// Graphics class on a fake canvas at many control and point settings, and fails on
// exceptions, NaN coordinates, unknown drawing calls, bad TeX and malformed quizzes.
// Usage: node tools/validate.mjs [course-id]
import katex from '../assets/vendor/katex/katex.mjs';
import { COURSES } from '../courses/index.js';
import { Graphics, PALETTES } from '../src/viz/graphics.js';
import { createState, resolveView, placePoint, isAnimated } from '../src/viz/state.js';
import { mathFragments } from '../src/mathtext.js';
import { rng } from '../src/viz/mathutil.js';

const MIN_LESSONS = 20;
const MAX_TUTORIAL_WORDS = 100;
const only = process.argv[2];
const errors = [];
let lessonCount = 0;
let quizCount = 0;

function fakeCanvas(onCall) {
  return new Proxy({}, {
    get(target, prop) {
      if (prop === 'measureText') return () => ({ width: 10 });
      if (prop in target) return target[prop];
      return (...args) => { onCall(String(prop), args); };
    },
    set(target, prop, value) { target[prop] = value; return true; },
  });
}

function checkTex(where, text, report) {
  for (const src of mathFragments(text)) {
    try {
      katex.renderToString(src, { throwOnError: true, strict: 'ignore' });
    } catch (e) {
      report(`${where}: bad TeX "${src}": ${e.message.split('\n')[0]}`);
    }
  }
  if ((String(text).replace(/\$\$[^$]+\$\$|\$[^$]+\$/g, '').match(/\$/g) ?? []).length) report(`${where}: unbalanced $ in "${text}"`);
}

function checkLesson(courseId, lesson, seenIds) {
  const tag = `${courseId}/${lesson.id ?? '?'}`;
  const seen = new Set();
  const report = (msg) => { if (!seen.has(msg)) { seen.add(msg); errors.push(`${tag}: ${msg}`); } };

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(lesson.id ?? '')) report('id must be kebab-case');
  if (seenIds.has(lesson.id)) report('duplicate id');
  seenIds.add(lesson.id);
  if (!lesson.title) report('missing title');
  if (!lesson.tutorial) report('missing tutorial');
  if (!lesson.tryIt) report('missing tryIt');
  checkTex('tutorial', lesson.tutorial, report);
  checkTex('tryIt', lesson.tryIt ?? '', report);
  const words = String(lesson.tutorial).replace(/\$\$[^$]+\$\$|\$[^$]+\$/g, 'X').split(/\s+/).length;
  if (words > MAX_TUTORIAL_WORDS) report(`tutorial is ${words} words; keep it under ${MAX_TUTORIAL_WORDS}`);

  // ---- quiz ----
  if (!Array.isArray(lesson.quiz) || lesson.quiz.length < 3) report('needs at least 3 quiz questions');
  (lesson.quiz ?? []).forEach((q, i) => {
    const where = `quiz[${i}]`;
    quizCount++;
    if (!q.q || !q.explain) report(`${where}: needs q and explain`);
    if (!Array.isArray(q.options) || q.options.length < 3 || q.options.length > 5) report(`${where}: needs 3 to 5 options`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options ?? []).length) report(`${where}: answer index out of range`);
    if (new Set(q.options).size !== (q.options ?? []).length) report(`${where}: duplicate options`);
    if ((q.options ?? []).some((o) => /\b(above|below)\b.*$/i.test(o) && /(all|none|both) (of )?(the )?(above|below)/i.test(o))) report(`${where}: options are shuffled, so "of the above" cannot work`);
    for (const t of [q.q, q.explain, ...(q.options ?? [])]) checkTex(where, t, report);
  });

  // ---- visualization ----
  const def = lesson.viz;
  if (!def || typeof def.draw !== 'function') { report('missing viz.draw'); return; }
  const params = Object.entries(def.params ?? {});
  const points = Object.entries(def.points ?? {});
  if (!params.length && !points.length && !def.onClick && !def.onDrag) report('viz has no interaction: add params, points, onClick or onDrag');

  let calls = 0;
  const ctx = fakeCanvas((name, args) => {
    calls++;
    if (args.some((a) => typeof a === 'number' && Number.isNaN(a))) report(`NaN passed to canvas ${name}()`);
  });
  const g = new Graphics(ctx, PALETTES.light);
  const view = resolveView(def.view, 900, 600);
  g.setView(view, 900, 600);

  const render = (s, label) => {
    try {
      calls = 0;
      def.draw(g, s);
      if (calls === 0) report(`draw() produced nothing (${label})`);
      for (const [key, p] of points) {
        if (p.visible) p.visible(s);
        if (!Number.isFinite(s[key].x) || !Number.isFinite(s[key].y)) report(`point ${key} is not finite (${label})`);
      }
      for (const [, p] of params) if (p.visible) p.visible(s);
      const lines = def.readout?.(s) ?? [];
      if (!Array.isArray(lines)) report('readout must return an array');
      for (const line of lines) {
        if (typeof line !== 'string') report(`readout line is not a string (${label})`);
        if (/NaN|undefined|null|\[object/.test(line)) report(`readout shows "${line}" (${label})`);
        checkTex('readout', line, report);
      }
    } catch (e) {
      report(`threw "${e.message}" (${label})`);
    }
  };

  const fresh = () => createState(def);
  const steps = (s) => {
    for (let i = 0; i < 30; i++) {
      s.time += 0.05;
      def.update?.(s, 0.05);
    }
  };

  try {
    const s0 = fresh();
    render(s0, 'default');
    if (def.animate || def.update) { isAnimated(def, s0); steps(s0); render(s0, 'after animating'); }

    const sliders = params.filter(([, p]) => !p.type || p.type === 'slider');
    for (const [key, p] of sliders) {
      if (p.value !== undefined && (p.value < p.min || p.value > p.max)) report(`slider ${key} starts outside its range`);
      for (const v of [p.min, p.max, (p.min + p.max) / 2]) {
        const s = fresh();
        s[key] = v;
        render(s, `${key}=${v}`);
        if (def.update) { steps(s); render(s, `${key}=${v} animated`); }
      }
    }
    for (const edge of ['min', 'max']) {
      const s = fresh();
      for (const [key, p] of sliders) s[key] = p[edge];
      render(s, `all sliders ${edge}`);
    }
    for (const [key, p] of params) {
      if (p.type === 'toggle') {
        const s = fresh();
        s[key] = !s[key];
        render(s, `${key} toggled`);
      } else if (p.type === 'select') {
        if (p.value !== undefined && !(p.value in p.options)) report(`select ${key} default is not an option`);
        for (const v of Object.keys(p.options)) {
          const s = fresh();
          s[key] = v;
          render(s, `${key}=${v}`);
          if (def.update) { steps(s); render(s, `${key}=${v} animated`); }
        }
      } else if (p.type === 'button') {
        const s = fresh();
        for (let i = 0; i < 6; i++) { p.onClick?.(s); render(s, `${key} clicked`); }
      }
    }

    const corners = [[view.xmin, view.ymin], [view.xmax, view.ymax], [view.xmin, view.ymax], [view.xmax, view.ymin], [0, 0]];
    for (const [key] of points) {
      for (const [x, y] of corners) {
        const s = fresh();
        placePoint(def, s, key, { x, y }, view);
        render(s, `${key} at ${x.toFixed(1)},${y.toFixed(1)}`);
      }
    }
    // Pile every point in one place, the classic divide-by-zero.
    if (points.length > 1) {
      const s = fresh();
      for (const [key] of points) placePoint(def, s, key, { x: 1, y: 1 }, view);
      render(s, 'all points together');
    }

    const rand = rng(42);
    for (let i = 0; i < 25; i++) {
      const s = fresh();
      for (const [key, p] of sliders) s[key] = p.min + rand() * (p.max - p.min);
      for (const [key, p] of params) {
        if (p.type === 'toggle') s[key] = rand() < 0.5;
        if (p.type === 'select') { const o = Object.keys(p.options); s[key] = o[Math.floor(rand() * o.length)]; }
      }
      for (const [key] of points) {
        placePoint(def, s, key, { x: view.xmin + rand() * (view.xmax - view.xmin), y: view.ymin + rand() * (view.ymax - view.ymin) }, view);
      }
      if (def.onClick) def.onClick(s, { x: rand() * 3, y: rand() * 3 });
      if (def.onDrag) {
        def.onDrag(s, { x: rand(), y: rand() }, 'start');
        def.onDrag(s, { x: rand() * 2, y: rand() * 2 }, 'move');
        def.onDrag(s, { x: rand() * 2, y: rand() * 2 }, 'end');
      }
      render(s, `random #${i}`);
    }
  } catch (e) {
    report(`threw "${e.message}" while exercising controls`);
  }
  lessonCount++;
}

const titles = new Set();
for (const course of COURSES) {
  if (only && course.id !== only) continue;
  let lessons;
  try {
    lessons = (await course.load()).default;
  } catch (e) {
    errors.push(`${course.id}: failed to load: ${e.message}`);
    continue;
  }
  if (lessons.length !== course.lessons) errors.push(`${course.id}: catalog says ${course.lessons} lessons, module has ${lessons.length}`);
  if (lessons.length < MIN_LESSONS) errors.push(`${course.id}: only ${lessons.length} lessons, needs ${MIN_LESSONS}`);
  const ids = new Set();
  for (const lesson of lessons) {
    if (titles.has(`${course.id}:${lesson.title}`)) errors.push(`${course.id}: duplicate title ${lesson.title}`);
    titles.add(`${course.id}:${lesson.title}`);
    checkLesson(course.id, lesson, ids);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problem(s) in ${lessonCount} lessons.`);
  process.exit(1);
}
console.log(`OK: ${lessonCount} lessons and ${quizCount} questions across ${only ? 1 : COURSES.length} course(s).`);
