import { COURSES } from '../courses/index.js';
import { store } from './store.js';
import { Viz } from './viz/engine.js';
import { renderBlock, renderMath } from './mathtext.js';
import { polar, fmt, TAU } from './viz/mathutil.js';

const PASS_RATIO = 2 / 3;
const REPO_URL = 'https://github.com/ronreiter/learn-math';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffled = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const sidebar = $('#sidebar');
const main = $('#main');
const courseCache = new Map();
let activeViz = null;
let current = { courseId: null, lessonId: null, lessons: [] };

// ---- routing --------------------------------------------------------------
async function loadLessons(courseId) {
  if (!courseCache.has(courseId)) {
    const meta = COURSES.find((c) => c.id === courseId);
    if (!meta) return null;
    courseCache.set(courseId, (await meta.load()).default);
  }
  return courseCache.get(courseId);
}

function parseHash() {
  const [courseId, lessonId] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { courseId, lessonId };
}

async function route() {
  const { courseId, lessonId } = parseHash();
  closeDrawer();
  activeViz?.destroy();
  activeViz = null;
  document.body.classList.remove('nav-open');

  if (!courseId) {
    current = { courseId: null, lessonId: null, lessons: [] };
    renderSidebar();
    renderHome();
    return;
  }

  const lessons = await loadLessons(courseId);
  if (!lessons) return renderNotFound();
  if (!lessonId) {
    const next = lessons.find((l) => !store.lesson(courseId, l.id)?.passed) ?? lessons[0];
    location.replace(`#/${courseId}/${next.id}`);
    return;
  }
  const lesson = lessons.find((l) => l.id === lessonId);
  if (!lesson) return renderNotFound();

  current = { courseId, lessonId, lessons };
  store.visit(courseId, lessonId);
  renderSidebar();
  renderLesson(COURSES.find((c) => c.id === courseId), lessons, lesson);
}

function renderNotFound() {
  current = { courseId: null, lessonId: null, lessons: [] };
  renderSidebar();
  document.title = 'Not found · Learn Math';
  main.innerHTML = `<section class="notfound"><h1>That lesson does not exist</h1><p><a href="#/">Back to all courses</a></p></section>`;
}

// ---- sidebar --------------------------------------------------------------
function statusMark(rec) {
  if (rec?.passed) return '<span class="mark passed" aria-label="Exercise passed">&#10003;</span>';
  if (rec?.visited) return '<span class="mark seen" aria-label="Visited"></span>';
  return '<span class="mark" aria-hidden="true"></span>';
}

function renderSidebar() {
  const groups = [...new Set(COURSES.map((c) => c.group))];
  const scrollTop = $('.nav', sidebar)?.scrollTop ?? 0;
  sidebar.innerHTML = `
    <a class="brand" href="#/"><span class="brand-mark" aria-hidden="true">&#8747;</span>Learn Math</a>
    <nav class="nav" aria-label="Courses">
      ${groups.map((group) => `
        <h2 class="nav-group">${esc(group)}</h2>
        <ul class="course-list">
          ${COURSES.filter((c) => c.group === group).map((c) => courseItem(c)).join('')}
        </ul>`).join('')}
    </nav>
    <footer class="side-foot">
      <button type="button" id="theme-toggle">${document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
      <a href="${REPO_URL}" rel="noopener">GitHub</a>
      <button type="button" id="reset-progress">Reset progress</button>
    </footer>`;
  $('.nav', sidebar).scrollTop = scrollTop;
  $('.lesson-link.current', sidebar)?.scrollIntoView({ block: 'nearest' });

  $('#theme-toggle').addEventListener('click', () => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    renderSidebar();
  });
  const resetBtn = $('#reset-progress');
  resetBtn.addEventListener('click', () => {
    if (resetBtn.dataset.armed) {
      store.reset();
      route();
      return;
    }
    resetBtn.dataset.armed = '1';
    resetBtn.textContent = 'Click again to erase';
    setTimeout(() => {
      delete resetBtn.dataset.armed;
      resetBtn.textContent = 'Reset progress';
    }, 3000);
  });
}

function courseItem(c) {
  const open = c.id === current.courseId;
  const passed = store.passedInCourse(c.id);
  const done = passed >= c.lessons;
  const lessons = open ? current.lessons : [];
  return `
    <li class="course ${open ? 'open' : ''}">
      <a class="course-link" href="#/${c.id}" ${open ? 'aria-current="true"' : ''}>
        <span class="course-name">${esc(c.title)}</span>
        <span class="course-count ${done ? 'done' : ''}">${done ? 'Complete' : `${passed}/${c.lessons}`}</span>
      </a>
      ${open ? `<ol class="lesson-list">
        ${lessons.map((l) => `
          <li><a class="lesson-link ${l.id === current.lessonId ? 'current' : ''}" href="#/${c.id}/${l.id}" ${l.id === current.lessonId ? 'aria-current="page"' : ''}>
            ${statusMark(store.lesson(c.id, l.id))}<span>${esc(l.title)}</span>
          </a></li>`).join('')}
      </ol>` : ''}
    </li>`;
}

// ---- home -----------------------------------------------------------------
const HERO_VIZ = {
  view: { x: [-1.7, 7.4], y: [-1.6, 1.6] },
  points: {
    P: {
      x: Math.cos(0.9), y: Math.sin(0.9), color: 'red', label: 'drag me', labelDir: [-16, -16],
      constrain: (p) => polar(1, Math.atan2(p.y, p.x)),
    },
  },
  draw(g, s) {
    g.grid({ step: 1, minor: false });
    let a = Math.atan2(s.P.y, s.P.x);
    if (a < 0) a += TAU;
    const O = [0, 0];
    const X0 = 1.8;
    g.circle(O, 1, { color: 'muted', width: 1.5 });
    g.segment(O, s.P, { color: 'ink', width: 2 });
    g.segment(s.P, [s.P.x, 0], { color: 'blue', width: 3 });
    g.segment([-1.2, 0], [X0 + TAU * 0.86, 0], { color: 'faint', width: 1 });
    const scale = 0.86;
    g.curve((t) => [X0 + t * scale, Math.sin(t)], 0, TAU, { color: 'faint', width: 2 });
    g.curve((t) => [X0 + t * scale, Math.sin(t)], 0, a, { color: 'blue', width: 3.5 });
    g.segment(s.P, [X0 + a * scale, s.P.y], { color: 'red', width: 1, dash: true });
    g.point([X0 + a * scale, s.P.y], { color: 'blue', size: 6 });
    g.text([X0 + a * scale, s.P.y + (s.P.y >= 0 ? 0.24 : -0.3)], `sin ${fmt(a, 2)} = ${fmt(s.P.y, 2)}`, { color: 'blue', size: 14, align: 'center', bold: true });
  },
};

function renderHome() {
  document.title = 'Learn Math: interactive courses you can touch';
  const lastKey = store.last;
  const [lastCourse, lastLesson] = lastKey ? lastKey.split('/') : [];
  const lastMeta = COURSES.find((c) => c.id === lastCourse);
  const total = COURSES.reduce((n, c) => n + c.lessons, 0);
  const groups = [...new Set(COURSES.map((c) => c.group))];
  main.innerHTML = `
    <div class="home">
      <header class="hero">
        <div class="hero-copy">
          <h1>Math is easier when you can move&nbsp;it.</h1>
          <p>${COURSES.length} free courses and ${total} lessons. Every lesson is a diagram you can drag, stretch and break until the idea makes sense.</p>
          ${lastMeta ? `<a class="cta" href="#/${lastCourse}/${lastLesson}">Continue ${esc(lastMeta.title)}</a>` : `<a class="cta" href="#/${COURSES[0].id}">Start with ${esc(COURSES[0].title)}</a>`}
        </div>
        <div class="hero-viz" id="hero-canvas"></div>
      </header>
      ${groups.map((group) => `
        <section class="home-group">
          <h2>${esc(group)}</h2>
          <ul class="home-courses">
            ${COURSES.filter((c) => c.group === group).map((c) => {
              const passed = store.passedInCourse(c.id);
              return `<li><a href="#/${c.id}">
                <span class="hc-title">${esc(c.title)}</span>
                <span class="hc-blurb">${esc(c.blurb)}</span>
                <span class="hc-meter" aria-label="${passed} of ${c.lessons} lessons passed"><i style="width:${(passed / c.lessons) * 100}%"></i></span>
                <span class="hc-count">${passed ? `${passed} of ${c.lessons}` : `${c.lessons} lessons`}</span>
              </a></li>`;
            }).join('')}
          </ul>
        </section>`).join('')}
      <p class="home-note">Your progress is saved in this browser only. There are no accounts. The whole site is <a href="${REPO_URL}" rel="noopener">open source</a>.</p>
    </div>`;
  activeViz = new Viz({ canvasHost: $('#hero-canvas'), def: HERO_VIZ, label: 'A point on a circle tracing out a sine wave' });
}

// ---- lesson ---------------------------------------------------------------
function renderLesson(course, lessons, lesson) {
  const index = lessons.indexOf(lesson);
  const prev = lessons[index - 1];
  const next = lessons[index + 1];
  const rec = store.lesson(course.id, lesson.id);
  document.title = `${lesson.title} · ${course.title} · Learn Math`;
  main.innerHTML = `
    <article class="lesson">
      <header class="lesson-head">
        <div class="lesson-title">
          <p class="crumb">${esc(course.title)} &middot; Lesson ${index + 1} of ${lessons.length}</p>
          <h1>${esc(lesson.title)}</h1>
        </div>
        <div class="tutorial">
          ${renderBlock(lesson.tutorial)}
          ${lesson.tryIt ? `<p class="try"><b>Try it</b> ${renderMath(lesson.tryIt)}</p>` : ''}
        </div>
        <div class="lesson-actions">
          <button type="button" class="cta" id="open-quiz">${rec?.passed ? 'Retake exercise' : 'Take the exercise'}</button>
          <div class="pager">
            ${prev ? `<a href="#/${course.id}/${prev.id}" aria-label="Previous lesson: ${esc(prev.title)}">&larr; Prev</a>` : '<span></span>'}
            ${next ? `<a href="#/${course.id}/${next.id}" aria-label="Next lesson: ${esc(next.title)}">Next &rarr;</a>` : '<span></span>'}
          </div>
        </div>
      </header>
      <div class="stage" id="stage"></div>
      <div class="bar">
        <div class="controls" id="controls"></div>
        <div class="readouts" id="readouts" aria-live="polite"></div>
      </div>
      <aside class="drawer" id="drawer" aria-label="Exercise" hidden></aside>
    </article>`;
  activeViz = new Viz({
    canvasHost: $('#stage'), controls: $('#controls'), readouts: $('#readouts'), def: lesson.viz, label: lesson.title,
  });
  $('#open-quiz').addEventListener('click', () => openQuiz(course, lessons, lesson));
  if (window.innerWidth < 900) main.scrollTop = 0;
}

// ---- exercise -------------------------------------------------------------
function closeDrawer() {
  const d = $('#drawer');
  if (d) d.hidden = true;
  document.removeEventListener('keydown', onDrawerKey);
}

function onDrawerKey(e) {
  if (e.key === 'Escape') {
    closeDrawer();
    $('#open-quiz')?.focus();
  }
}

function openQuiz(course, lessons, lesson) {
  const drawer = $('#drawer');
  const questions = shuffled(lesson.quiz).map((q) => ({
    ...q,
    choices: shuffled(q.options.map((text, i) => ({ text, correct: i === q.answer }))),
  }));
  let step = 0;
  let score = 0;
  drawer.hidden = false;
  document.addEventListener('keydown', onDrawerKey);

  const shell = (body) => {
    drawer.innerHTML = `
      <header class="drawer-head">
        <h2>Exercise</h2>
        <button type="button" class="drawer-close" aria-label="Close exercise">&times;</button>
      </header>
      <div class="drawer-body">${body}</div>`;
    $('.drawer-close', drawer).addEventListener('click', () => {
      closeDrawer();
      $('#open-quiz')?.focus();
    });
  };

  function showQuestion() {
    const q = questions[step];
    shell(`
      <p class="q-count">Question ${step + 1} of ${questions.length}</p>
      <div class="q-text">${renderMath(q.q)}</div>
      <div class="q-options">
        ${q.choices.map((c, i) => `<button type="button" class="q-option" data-i="${i}">${renderMath(c.text)}</button>`).join('')}
      </div>
      <div class="q-feedback" aria-live="polite"></div>`);
    const buttons = [...drawer.querySelectorAll('.q-option')];
    buttons[0].focus();
    buttons.forEach((b) => b.addEventListener('click', () => {
      const choice = q.choices[+b.dataset.i];
      buttons.forEach((other, i) => {
        other.disabled = true;
        if (q.choices[i].correct) other.classList.add('right');
      });
      if (choice.correct) score++;
      else b.classList.add('wrong');
      const last = step === questions.length - 1;
      $('.q-feedback', drawer).innerHTML = `
        <p class="q-verdict ${choice.correct ? 'ok' : 'no'}">${choice.correct ? 'Correct.' : 'Not quite.'}</p>
        <div class="q-explain">${renderMath(q.explain)}</div>
        <button type="button" class="cta" id="q-next">${last ? 'See result' : 'Next question'}</button>`;
      const nextBtn = $('#q-next', drawer);
      nextBtn.focus();
      nextBtn.addEventListener('click', () => {
        step++;
        if (step < questions.length) showQuestion();
        else showResult();
      });
    }));
  }

  function showResult() {
    const total = questions.length;
    const needed = Math.ceil(total * PASS_RATIO);
    const passed = score >= needed;
    store.recordQuiz(course.id, lesson.id, score, total, passed);
    renderSidebar();
    const idx = lessons.indexOf(lesson);
    const next = lessons[idx + 1];
    const passedAll = lessons.every((l) => store.lesson(course.id, l.id)?.passed);
    const openBtn = $('#open-quiz');
    if (openBtn && store.lesson(course.id, lesson.id)?.passed) openBtn.textContent = 'Retake exercise';
    shell(`
      <div class="result">
        <p class="score">${score}<span>/${total}</span></p>
        ${passedAll ? `<h3>You finished ${esc(course.title)}.</h3><p>Every exercise in this course is passed. That is all ${lessons.length} lessons.</p>`
          : passed ? `<h3>Lesson complete.</h3><p>${store.passedInCourse(course.id)} of ${lessons.length} lessons passed in this course.</p>`
          : `<h3>Not yet.</h3><p>You need ${needed} of ${total} to complete this lesson. Play with the diagram again, then retry.</p>`}
        <div class="result-actions">
          <button type="button" class="ghost" id="q-retry">Try again</button>
          ${next && passed ? `<a class="cta" href="#/${course.id}/${next.id}">Next lesson</a>` : ''}
          ${passedAll ? '<a class="cta" href="#/">All courses</a>' : ''}
        </div>
      </div>`);
    $('#q-retry', drawer).addEventListener('click', () => openQuiz(course, lessons, lesson));
  }

  showQuestion();
}

// ---- boot -----------------------------------------------------------------
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  store.theme = theme;
  window.dispatchEvent(new Event('themechange'));
}

$('#nav-toggle').addEventListener('click', () => document.body.classList.toggle('nav-open'));
$('#nav-scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
window.addEventListener('hashchange', route);
route();
