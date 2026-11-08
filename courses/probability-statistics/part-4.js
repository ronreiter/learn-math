import { clamp, fmt, rng, choose, TAU } from '../../src/viz/mathutil.js';

// ---- lesson helpers ----------------------------------------------------------

const gaussian = (rand) => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(TAU * rand());

const CORR_START = [[1.5, 2], [2.5, 3.5], [3.5, 3], [4.5, 5], [5.5, 4.5], [6.5, 7], [7.5, 6.2], [8.5, 8]];
const CORR_KEYS = CORR_START.map((_, i) => `C${i}`);
const corrPoints = Object.fromEntries(CORR_KEYS.map((k, i) => [k, {
  x: CORR_START[i][0], y: CORR_START[i][1], color: 'blue', label: false, constrain: (p) => [clamp(p.x, 0.3, 9.7), clamp(p.y, 0.3, 9.7)],
}]));
const corrStats = (s) => {
  const pts = CORR_KEYS.map((k) => s[k]);
  const n = pts.length;
  const xbar = pts.reduce((a, p) => a + p.x, 0) / n;
  const ybar = pts.reduce((a, p) => a + p.y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const p of pts) {
    sxy += (p.x - xbar) * (p.y - ybar);
    sxx += (p.x - xbar) ** 2;
    syy += (p.y - ybar) ** 2;
  }
  const denom = Math.sqrt(sxx * syy);
  return { xbar, ybar, r: denom > 1e-9 ? clamp(sxy / denom, -1, 1) : 0 };
};
const corrSet = (s, f) => {
  CORR_KEYS.forEach((k, i) => {
    const x = 0.9 + (i * 8.2) / (CORR_KEYS.length - 1);
    s[k].x = clamp(x + (s.rand() - 0.5) * 0.5, 0.3, 9.7);
    s[k].y = clamp(f(s[k].x), 0.3, 9.7);
  });
};

const regData = (rand) => {
  const pts = [];
  for (let i = 0; i < 12; i++) {
    const x = clamp(1 + (i * 8) / 11 + (rand() - 0.5) * 0.4, 0.5, 9.5);
    pts.push({ x, y: clamp(1.4 + 0.72 * x + gaussian(rand) * 0.85, 0.3, 9.7) });
  }
  return pts;
};
const regBest = (pts) => {
  const n = pts.length;
  const xbar = pts.reduce((a, p) => a + p.x, 0) / n;
  const ybar = pts.reduce((a, p) => a + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of pts) {
    sxx += (p.x - xbar) ** 2;
    sxy += (p.x - xbar) * (p.y - ybar);
  }
  const b = sxx > 1e-9 ? sxy / sxx : 0;
  return { a: ybar - b * xbar, b };
};
const regLine = (s) => {
  const b = (s.R.y - s.L.y) / 8;
  return { b, a: s.L.y - b * 1, at: (x) => s.L.y + b * (x - 1) };
};
const sseOf = (pts, f) => pts.reduce((a, p) => a + (p.y - f(p.x)) ** 2, 0);

const POP_ROWS = 20;
const POP_COLS = 30;
const makePopulation = (rand) => {
  const yes = [];
  for (let r = 0; r < POP_ROWS; r++) {
    for (let c = 0; c < POP_COLS; c++) yes.push(rand() < 0.85 - (0.6 * c) / (POP_COLS - 1));
  }
  return yes;
};
const drawSample = (s, n, method) => {
  const keyed = s.yes.map((isYes, i) => {
    const r = Math.floor(i / POP_COLS);
    const c = i % POP_COLS;
    let key;
    if (method === 'convenience') key = Math.hypot(c + 0.5, r + 0.5) + s.rand() * 0.001;
    else if (method === 'volunteer') key = -Math.log(1 - s.rand()) / (isYes ? 3 : 1);
    else key = s.rand();
    return { i, key };
  });
  keyed.sort((a, b) => a.key - b.key);
  return keyed.slice(0, n).map((k) => k.i);
};
const estimateOf = (s, idx) => idx.reduce((a, i) => a + (s.yes[i] ? 1 : 0), 0) / idx.length;
const sampSync = (s) => {
  const n = Math.round(s.n);
  const key = `${s.method}|${n}`;
  if (s.key !== key) {
    s.key = key;
    s.est = [];
    for (let i = 0; i < 120; i++) s.est.push(estimateOf(s, drawSample(s, n, s.method)));
    s.last = drawSample(s, n, s.method);
    s.est.push(estimateOf(s, s.last));
  }
  return n;
};
const sampRun = (s, count) => {
  const n = sampSync(s);
  for (let i = 0; i < count; i++) {
    s.last = drawSample(s, n, s.method);
    s.est.push(estimateOf(s, s.last));
  }
};

const CONF_Z = { 90: 1.645, 95: 1.96, 99: 2.576 };

const htPval = (n, k, alt) => {
  const pmf = (i) => choose(n, i) * 0.5 ** n;
  let sum = 0;
  if (alt === 'one') {
    for (let i = k; i <= n; i++) sum += pmf(i);
  } else {
    const d = Math.abs(k - n / 2);
    for (let i = 0; i <= n; i++) if (Math.abs(i - n / 2) >= d - 1e-9) sum += pmf(i);
  }
  return Math.min(1, sum);
};
const htK = (s) => {
  const n = Math.round(s.n);
  const k = clamp(Math.round((s.K.x * n) / 40), 0, n);
  s.K.x = (k * 40) / n;
  return k;
};
const htSync = (s) => {
  const key = `${Math.round(s.n)}|${s.alt}|${s.alpha}`;
  if (s.key !== key) {
    s.key = key;
    s.sims = 0;
    s.rejects = 0;
  }
};
const htSimulate = (s, count) => {
  htSync(s);
  const n = Math.round(s.n);
  let k = 0;
  for (let t = 0; t < count; t++) {
    k = 0;
    for (let i = 0; i < n; i++) if (s.rand() < 0.5) k++;
    s.sims++;
    if (htPval(n, k, s.alt) <= +s.alpha) s.rejects++;
  }
  return k;
};

const mcThrow = (s, x, y) => {
  const inside = x * x + y * y <= 1;
  s.darts.push([x, y, inside]);
  if (s.darts.length > 4000) s.darts.splice(0, s.darts.length - 4000);
  s.total++;
  if (inside) s.inside++;
  if (s.total < 2000 || s.total % 25 === 0) s.path.push([s.total, (4 * s.inside) / s.total]);
};
const mcThrowMany = (s, count) => {
  for (let i = 0; i < count; i++) mcThrow(s, s.rand() * 2 - 1, s.rand() * 2 - 1);
};

// ---- lessons -----------------------------------------------------------------

export default [
  {
    id: 'correlation',
    title: 'Correlation',
    tutorial: `The **correlation coefficient** $r$ measures how well a straight line describes paired data, from $-1$ to $1$. Points in the upper right and lower left of the mean cross push $r$ up, and points in the other two regions pull it down. $$r = \\frac{\\sum (x_i - \\bar{x})(y_i - \\bar{y})}{\\sqrt{\\sum (x_i - \\bar{x})^2 \\sum (y_i - \\bar{y})^2}}$$`,
    tryIt: 'Drag one point into a red corner and watch r drop. One far point can change r a great deal.',
    viz: {
      view: { x: [-0.8, 10.6], y: [-0.8, 10.6], lockAspect: false },
      params: {
        quad: { label: 'Shade the mean quadrants', type: 'toggle', value: true },
        pos: { label: 'Strong positive', type: 'button', onClick(s) { corrSet(s, (x) => 1 + 0.85 * x + (s.rand() - 0.5) * 1.2); } },
        neg: { label: 'Strong negative', type: 'button', onClick(s) { corrSet(s, (x) => 9.2 - 0.85 * x + (s.rand() - 0.5) * 1.2); } },
        none: { label: 'No pattern', type: 'button', onClick(s) { corrSet(s, () => 1 + s.rand() * 8); } },
      },
      points: corrPoints,
      init(s) { s.rand = rng(31); },
      draw(g, s) {
        const { xbar, ybar, r } = corrStats(s);
        if (s.quad) {
          g.rect(xbar, ybar, 10 - xbar, 10 - ybar, { color: 'green', fill: 'green', fillAlpha: 0.14, stroke: false });
          g.rect(0, 0, xbar, ybar, { color: 'green', fill: 'green', fillAlpha: 0.14, stroke: false });
          g.rect(0, ybar, xbar, 10 - ybar, { color: 'red', fill: 'red', fillAlpha: 0.12, stroke: false });
          g.rect(xbar, 0, 10 - xbar, ybar, { color: 'red', fill: 'red', fillAlpha: 0.12, stroke: false });
          g.text([(xbar + 10) / 2, (ybar + 10) / 2], '+', { color: 'green', size: 22, align: 'center', baseline: 'middle' });
          g.text([xbar / 2, ybar / 2], '+', { color: 'green', size: 22, align: 'center', baseline: 'middle' });
          g.text([xbar / 2, (ybar + 10) / 2], '−', { color: 'red', size: 22, align: 'center', baseline: 'middle' });
          g.text([(xbar + 10) / 2, ybar / 2], '−', { color: 'red', size: 22, align: 'center', baseline: 'middle' });
        }
        g.axes({ xStep: 2, yStep: 2 });
        g.segment([xbar, 0], [xbar, 10], { color: 'gold', width: 1.5, dash: true });
        g.segment([0, ybar], [10, ybar], { color: 'gold', width: 1.5, dash: true });
        g.text([0.3, 10.2], `r = ${fmt(r)}`, { color: 'ink', size: 18, bold: true, baseline: 'middle' });
      },
      readout(s) {
        const { r } = corrStats(s);
        const size = Math.abs(r);
        const strength = size > 0.8 ? 'strong' : size > 0.4 ? 'moderate' : 'weak';
        return [`$r = ${fmt(r)}$`, `A ${strength}, ${r >= 0 ? 'positive' : 'negative'} association.`];
      },
    },
    quiz: [
      { q: 'A scatter plot has $r = -0.9$. What does it show?', options: ['A strong downward linear trend', 'A weak upward trend', 'No relationship', 'A strong upward linear trend'], answer: 0, explain: 'The size of $r$ gives the strength and its sign gives the direction, so $-0.9$ is strong and downward.' },
      { q: 'Points that lie on a perfect symmetric U-shaped curve, such as $y = x^2$ for $x$ from $-3$ to $3$, have $r$ close to 0. Why?', options: ['$r$ measures only straight-line association', 'The points are random', 'There are too few points', 'The mean of $y$ is zero'], answer: 0, explain: 'The positive and negative contributions cancel on a symmetric U, even though a clear curved pattern exists.' },
      { q: 'What is $r$ for the points $(1, 2)$, $(2, 4)$, $(3, 6)$?', options: ['$1$', '$2$', '$0.5$', '$0$'], answer: 0, explain: 'The points lie exactly on the rising line $y = 2x$, so $r = 1$.' },
    ],
  },
  {
    id: 'linear-regression',
    title: 'Linear Regression',
    tutorial: `A **regression line** predicts $y$ from $x$. **Least squares** chooses the line that makes the total of the squared vertical errors as small as possible, and it always passes through $(\\bar{x}, \\bar{y})$. Each square below is one residual squared, so the sum of their areas is what the fit minimizes.`,
    tryIt: 'Drag L and R to shrink the total area. Can you get close to the best-fit bar before snapping to it?',
    viz: {
      view: { x: [-1, 16.5], y: [-1.1, 10.4] },
      params: {
        squares: { label: 'Show squares', type: 'toggle', value: true },
        best: { label: 'Show best fit', type: 'toggle', value: false },
        snap: { label: 'Snap to best fit', type: 'button', onClick(s) { const { a, b } = regBest(s.pts); s.L.y = clamp(a + b, 0, 9.5); s.R.y = clamp(a + 9 * b, 0, 9.5); } },
        fresh: { label: 'New data', type: 'button', onClick(s) { s.pts = regData(s.rand); } },
      },
      points: {
        L: { x: 1, y: 3.6, color: 'red', labelDir: [-16, -14], snap: 0.1, constrain: (p) => [1, clamp(p.y, 0, 9.5)] },
        R: { x: 9, y: 6.2, color: 'red', labelDir: [16, -14], snap: 0.1, constrain: (p) => [9, clamp(p.y, 0, 9.5)] },
      },
      init(s) {
        s.rand = rng(19);
        s.pts = regData(s.rand);
      },
      draw(g, s) {
        const { at } = regLine(s);
        const { a, b } = regBest(s.pts);
        g.axes({ numbers: false });
        for (let v = 2; v <= 8; v += 2) {
          g.text([v, -0.5], String(v), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          g.text([-0.4, v], String(v), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        }
        s.pts.forEach((p) => {
          const fitted = at(p.x);
          const side = Math.abs(p.y - fitted);
          if (s.squares && side > 0.01) {
            const left = p.x <= 5 ? p.x : p.x - side;
            g.rect(left, Math.min(p.y, fitted), side, side, { color: 'orange', fill: 'orange', fillAlpha: 0.16, width: 1 });
          }
          g.segment([p.x, p.y], [p.x, fitted], { color: 'orange', width: 1.5 });
        });
        if (s.best) g.segment([0, a], [10, a + 10 * b], { color: 'green', width: 2.5, dash: true });
        g.segment([0.5, at(0.5)], [9.5, at(9.5)], { color: 'red', width: 3 });
        s.pts.forEach((p) => g.point([p.x, p.y], { color: 'blue', size: 5 }));

        const yours = sseOf(s.pts, at);
        const lowest = sseOf(s.pts, (x) => a + b * x);
        const top = Math.max(yours, lowest, 0.001);
        const H = 8;
        const x1 = 12;
        const x2 = 14.4;
        g.segment([11.4, 0], [16, 0], { color: 'axis', width: 1.5 });
        g.rect(x1, 0, 1.5, (yours / top) * H, { color: 'orange', fill: 'orange', fillAlpha: 0.45, width: 1 });
        g.rect(x2, 0, 1.5, (lowest / top) * H, { color: 'green', fill: 'green', fillAlpha: 0.45, width: 1 });
        g.text([x1 + 0.75, (yours / top) * H], fmt(yours, 1), { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'bottom', dy: -4 });
        g.text([x2 + 0.75, (lowest / top) * H], fmt(lowest, 1), { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'bottom', dy: -4 });
        g.text([x1 + 0.75, -0.5], 'your line', { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        g.text([x2 + 0.75, -0.5], 'best fit', { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const { a, b } = regLine(s);
        const best = regBest(s.pts);
        const sign = (v) => (v >= 0 ? '+' : '-');
        return [
          `Your line: $y = ${fmt(b)}x ${sign(a)} ${fmt(Math.abs(a))}$`,
          `Best fit: $y = ${fmt(best.b)}x ${sign(best.a)} ${fmt(Math.abs(best.a))}$`,
        ];
      },
    },
    quiz: [
      { q: 'A regression line is $y = 2x + 1$. What does it predict at $x = 3$?', options: ['$7$', '$6$', '$5$', '$8$'], answer: 0, explain: '$2 \\cdot 3 + 1 = 7$.' },
      { q: 'What does least squares minimize?', options: ['The sum of squared vertical residuals', 'The sum of the x values', 'The number of points off the line', 'The sum of squared distances from the origin'], answer: 0, explain: 'Least squares chooses the line that makes the total of the squared vertical errors as small as possible.' },
      { q: 'A regression has slope $b = 3$, and the data has $\\bar{x} = 2$ and $\\bar{y} = 5$. What is the intercept?', options: ['$-1$', '$5$', '$-3$', '$11$'], answer: 0, explain: 'The line passes through $(\\bar{x}, \\bar{y})$, so $a = \\bar{y} - b\\bar{x} = 5 - 3 \\cdot 2 = -1$.' },
    ],
  },
  {
    id: 'sampling-and-bias',
    title: 'Sampling and Bias',
    tutorial: `A **sample** is used to estimate a population. In a **simple random sample** every group of that size is equally likely. If some people are more likely to be picked, the estimate is **biased**. A bigger sample then makes it more precise, but it is still wrong on average. A random sample scatters around the truth.`,
    tryIt: 'Compare Random with Convenience and Volunteer. The histogram of estimates sits away from the gold line, and more data only narrows it.',
    viz: {
      view: { x: [-1, 57], y: [-3.3, 23.6], lockAspect: false },
      params: {
        method: { label: 'Method', type: 'select', value: 'random', options: { random: 'Random', convenience: 'Convenience', volunteer: 'Volunteer' } },
        n: { label: 'Sample size', min: 20, max: 200, step: 10, value: 60 },
        fresh: { label: 'New sample', type: 'button', onClick(s) { sampRun(s, 1); } },
        repeat: { label: 'Repeat 50 times', type: 'button', onClick(s) { sampRun(s, 50); } },
      },
      init(s) {
        s.rand = rng(11);
        s.yes = makePopulation(s.rand);
        s.key = null;
        s.est = [];
        s.last = [];
      },
      draw(g, s) {
        sampSync(s);
        const picked = new Set(s.last);
        s.yes.forEach((isYes, i) => {
          const r = Math.floor(i / POP_COLS);
          const c = i % POP_COLS;
          const sel = picked.has(i);
          if (sel) g.point([c + 0.5, r + 0.5], { color: 'ink', size: 6.5, alpha: 0.5 });
          g.point([c + 0.5, r + 0.5], { color: isYes ? 'blue' : 'faint', size: sel ? 4.5 : 3 });
        });
        g.text([0, 22.3], 'Blue says yes, dark rings are sampled', { color: 'muted', size: 12, baseline: 'middle' });

        const trueRate = s.yes.filter(Boolean).length / s.yes.length;
        const bins = new Array(20).fill(0);
        for (const e of s.est) bins[Math.min(19, Math.floor(e / 0.05))]++;
        const top = Math.max(...bins, 1);
        const x0 = 33;
        const span = 22;
        const toX = (p) => x0 + p * span;
        bins.forEach((c, i) => {
          if (c > 0) g.rect(toX(i * 0.05), 0, span * 0.05 * 0.92, (c / top) * 18, { color: 'blue', fill: 'blue', fillAlpha: 0.42, width: 1 });
        });
        g.segment([x0, 0], [x0 + span, 0], { color: 'axis', width: 1.5 });
        [0, 0.5, 1].forEach((v) => g.text([toX(v), -1.2], String(v), { color: 'muted', size: 12, align: 'center', baseline: 'middle' }));
        g.text([toX(0.5), 22.3], 'Estimates from repeated samples', { color: 'muted', size: 13, align: 'center', baseline: 'middle' });
        g.segment([toX(trueRate), 0], [toX(trueRate), 20], { color: 'gold', width: 2.5, dash: true });
        g.text([toX(trueRate), 20.7], `true rate ${fmt(trueRate)}`, { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        sampSync(s);
        const trueRate = s.yes.filter(Boolean).length / s.yes.length;
        const est = estimateOf(s, s.last);
        const avg = s.est.reduce((a, b) => a + b, 0) / s.est.length;
        return [`True rate: $${fmt(trueRate, 3)}$`, `This sample: $${fmt(est, 3)}$`, `Average of estimates: $${fmt(avg, 3)}$`];
      },
    },
    quiz: [
      { q: 'What makes a sample a simple random sample?', options: ['Every group of that size has the same chance of being chosen', 'The people are chosen by whoever is easiest to reach', 'The sample size is at least 100', 'Only people with strong opinions respond'], answer: 0, explain: 'Equal chance for every possible sample is what makes it random and unbiased.' },
      { q: 'A very large poll is collected from a biased source. What is the main effect of the extra responses?', options: ['More precise estimates that are still off on average', 'The bias disappears', 'The estimates become less precise', 'The population changes'], answer: 0, explain: 'A larger sample reduces random variation but does nothing about a systematic error in who gets sampled.' },
      { q: 'In a random sample with $n = 100$ and true proportion $p = 0.5$, what is the standard error of the sample proportion?', options: ['$0.05$', '$0.5$', '$0.25$', '$0.005$'], answer: 0, explain: '$\\sqrt{\\frac{p(1-p)}{n}} = \\sqrt{\\frac{0.25}{100}} = 0.05$.' },
    ],
  },
  {
    id: 'confidence-intervals',
    title: 'Confidence Intervals',
    tutorial: `A **confidence interval** is built from data so that the method captures the true mean a stated share of the time. With known $\\sigma$, a 95 percent interval is $$\\bar{x} \\pm 1.96\\,\\frac{\\sigma}{\\sqrt{n}}$$ Any single interval either contains $\\mu$ or does not. The 95 percent describes the procedure, not one interval.`,
    tryIt: 'Add intervals and count the red misses. Raising n narrows every interval, but the share of misses stays the same.',
    viz: {
      view: { x: [18, 82], y: [-4, 43], lockAspect: false },
      params: {
        conf: { label: 'Confidence', type: 'select', value: '95', options: { 90: '90%', 95: '95%', 99: '99%' } },
        n: { label: '$n$', min: 5, max: 100, step: 5, value: 25 },
        one: { label: 'Add 1', type: 'button', onClick(s) { s.zs.push(gaussian(s.rand)); } },
        twenty: { label: 'Add 20', type: 'button', onClick(s) { for (let i = 0; i < 20; i++) s.zs.push(gaussian(s.rand)); } },
      },
      init(s) {
        s.rand = rng(47);
        s.zs = [];
        for (let i = 0; i < 40; i++) s.zs.push(gaussian(s.rand));
      },
      draw(g, s) {
        const n = Math.round(s.n);
        const se = 10 / Math.sqrt(n);
        const zc = CONF_Z[s.conf];
        const half = zc * se;
        const shown = s.zs.slice(-40);
        shown.forEach((z, i) => {
          const center = 50 + z * se;
          const y = 1 + i;
          const hit = Math.abs(z) <= zc;
          g.segment([clamp(center - half, 18.5, 81.5), y], [clamp(center + half, 18.5, 81.5), y], { color: hit ? 'blue' : 'red', width: hit ? 2 : 3 });
          g.point([center, y], { color: hit ? 'blue' : 'red', size: 2.5 });
        });
        g.segment([50, 0], [50, 41.5], { color: 'gold', width: 2.5, dash: true });
        g.text([50, 42.5], 'μ = 50', { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'middle' });
        g.segment([20, 0], [80, 0], { color: 'axis', width: 1.5 });
        for (let v = 20; v <= 80; v += 10) {
          g.segment([v, 0], [v, -0.6], { color: 'axis', width: 1 });
          g.text([v, -2], String(v), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        }
      },
      readout(s) {
        const n = Math.round(s.n);
        const se = 10 / Math.sqrt(n);
        const zc = CONF_Z[s.conf];
        const hits = s.zs.filter((z) => Math.abs(z) <= zc).length;
        return [
          `Width: $\\pm ${fmt(zc * se)}$`,
          `Contained $\\mu$: $${hits}$ of $${s.zs.length}$`,
          `Coverage: $${fmt((hits / s.zs.length) * 100, 1)}$ percent`,
        ];
      },
    },
    quiz: [
      { q: 'What does a 95 percent confidence interval mean?', options: ['The procedure captures the true mean in about 95 percent of samples', 'There is a 95 percent chance the mean moves into this interval', '95 percent of the data lie in the interval', 'The sample mean is correct 95 percent of the time'], answer: 0, explain: 'The 95 percent is a property of the method over many samples, not of one particular interval.' },
      { q: 'A sample of 25 has mean 50, and $\\sigma = 10$ is known. What is the 95 percent confidence interval?', options: ['$50 \\pm 3.92$', '$50 \\pm 1.96$', '$50 \\pm 19.6$', '$50 \\pm 10$'], answer: 0, explain: '$1.96 \\cdot \\frac{10}{\\sqrt{25}} = 1.96 \\cdot 2 = 3.92$.' },
      { q: 'What happens to an interval when the confidence level rises from 90 percent to 99 percent?', options: ['It gets wider', 'It gets narrower', 'Its width stays the same', 'Its center moves toward zero'], answer: 0, explain: 'Greater confidence needs a larger multiplier, which makes the interval wider.' },
    ],
  },
  {
    id: 'hypothesis-tests',
    title: 'Hypothesis Tests and p-values',
    tutorial: `A **hypothesis test** asks whether data are surprising if the null hypothesis $H_0$ is true. The **p-value** is the probability, assuming $H_0$, of a result at least as extreme as the one seen. Below, $H_0$ says a coin is fair. A small p-value is evidence against $H_0$, but it is never the probability that $H_0$ is true.`,
    tryIt: 'Drag k away from the center and watch the tails grow in red. Then run fair experiments and compare how often a fair coin gets rejected.',
    viz: {
      view: { x: [-2, 42], y: [-2.6, 13.2], lockAspect: false },
      params: {
        n: { label: 'Flips $n$', min: 10, max: 40, step: 2, value: 20 },
        alt: { label: 'Test', type: 'select', value: 'two', options: { two: 'Two-sided', one: 'One-sided' } },
        alpha: { label: 'Level', type: 'select', value: '0.05', options: { 0.01: '0.01', 0.05: '0.05', 0.1: '0.10' } },
        sim: { label: 'Run fair experiment', type: 'button', onClick(s) {
          const k = htSimulate(s, 1);
          const n = Math.round(s.n);
          s.K.x = (k * 40) / n;
        } },
        many: { label: 'Run 200 fair', type: 'button', onClick(s) { htSimulate(s, 200); } },
      },
      points: {
        K: {
          x: 30, y: 0, color: 'red', label: 'k', labelDir: [10, 18],
          constrain: (p, s) => {
            const n = Math.round(s.n);
            const k = clamp(Math.round((p.x * n) / 40), 0, n);
            return [(k * 40) / n, 0];
          },
        },
      },
      init(s) {
        s.rand = rng(23);
        s.key = null;
        s.sims = 0;
        s.rejects = 0;
      },
      draw(g, s) {
        htSync(s);
        const k = htK(s);
        const n = Math.round(s.n);
        const X = (i) => (i * 40) / n;
        const pmf = [];
        for (let i = 0; i <= n; i++) pmf.push(choose(n, i) * 0.5 ** n);
        const top = Math.max(...pmf);
        const bw = (40 / n) * 0.82;
        const d = Math.abs(k - n / 2);
        const inTail = (i) => (s.alt === 'one' ? i >= k : Math.abs(i - n / 2) >= d - 1e-9);
        const every = n > 26 ? 5 : n > 14 ? 2 : 1;
        g.segment([-1.6, 0], [41.6, 0], { color: 'axis', width: 1.5 });
        for (let i = 0; i <= n; i++) {
          const y = (pmf[i] / top) * 10;
          const tail = inTail(i);
          g.rect(X(i) - bw / 2, 0, bw, y, { color: tail ? 'red' : 'blue', fill: tail ? 'red' : 'blue', fillAlpha: tail ? 0.6 : 0.3, width: 1 });
          if (i % every === 0) g.text([X(i), -1.25], String(i), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        }
        const p = htPval(n, k, s.alt);
        const reject = p <= +s.alpha;
        g.text([-1.6, 12.4], 'Null: heads count for a fair coin', { color: 'muted', size: 13, baseline: 'middle' });
        g.text([41.6, 12.4], `p = ${fmt(p, 4)}: ${reject ? 'reject' : 'keep'} the null`, { color: reject ? 'red' : 'ink', size: 14, bold: true, align: 'right', baseline: 'middle' });
      },
      readout(s) {
        htSync(s);
        const k = htK(s);
        const n = Math.round(s.n);
        const p = htPval(n, k, s.alt);
        const lines = [`$k = ${k}$ heads of $${n}$`, `$p = ${fmt(p, 4)}$ at level $${s.alpha}$`];
        if (s.sims) lines.push(`Fair coin rejected: $${s.rejects}$ of $${s.sims}$ runs ($${fmt((s.rejects / s.sims) * 100, 1)}$ percent)`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is a p-value?', options: ['The probability, assuming $H_0$, of a result at least as extreme as the one observed', 'The probability that $H_0$ is true', 'The probability the data contain a mistake', 'The size of the effect'], answer: 0, explain: 'It is computed under the null hypothesis, as the chance of data at least this extreme.' },
      { q: 'A coin gives 15 heads in 20 flips. The one-sided p-value is about 0.021. At level $0.05$, what is the conclusion?', options: ['Reject $H_0$', 'Prove that $H_0$ is true', 'Fail to reject $H_0$', 'Reject the data'], answer: 0, explain: 'Since $0.021 < 0.05$, the result is significant at this level, so $H_0$ is rejected.' },
      { q: 'A coin lands heads on all 10 flips. Under a fair coin, what is the one-sided p-value?', options: ['$\\frac{1}{1024}$', '$\\frac{1}{10}$', '$\\frac{1}{512}$', '$\\frac{1}{2}$'], answer: 0, explain: 'Only 10 heads is as extreme, so $p = \\left(\\frac{1}{2}\\right)^{10} = \\frac{1}{1024}$.' },
    ],
  },
  {
    id: 'monte-carlo-pi',
    title: 'Monte Carlo Estimation of Pi',
    tutorial: `**Monte Carlo** methods use randomness to estimate a number. Throw darts uniformly at a square of side 2 containing a circle of radius 1. The share landing inside approaches the area ratio, so $$\\pi \\approx 4 \\cdot \\frac{\\text{darts inside}}{\\text{total darts}}$$ Error shrinks like $\\frac{1}{\\sqrt{n}}$, so ten times the accuracy takes a hundred times the darts.`,
    tryIt: 'Press the throw buttons and watch the line settle toward π, or click inside the square to place your own darts.',
    viz: {
      view: { x: [-1.3, 5.4], y: [-1.45, 1.3] },
      params: {
        one: { label: 'Throw 1', type: 'button', onClick(s) { mcThrowMany(s, 1); } },
        ten: { label: 'Throw 10', type: 'button', onClick(s) { mcThrowMany(s, 10); } },
        hundred: { label: 'Throw 100', type: 'button', onClick(s) { mcThrowMany(s, 100); } },
        thousand: { label: 'Throw 1000', type: 'button', onClick(s) { mcThrowMany(s, 1000); } },
      },
      init(s) {
        s.rand = rng(8);
        s.darts = [];
        s.total = 0;
        s.inside = 0;
        s.path = [];
        mcThrowMany(s, 200);
      },
      onClick(s, p) {
        if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1) mcThrow(s, p.x, p.y);
      },
      draw(g, s) {
        g.rect(-1, -1, 2, 2, { color: 'muted', width: 1.5 });
        for (const [x, y, inside] of s.darts) g.point([x, y], { color: inside ? 'blue' : 'orange', size: 2 });
        g.circle([0, 0], 1, { color: 'ink', width: 2 });

        const left = 1.7;
        const width = 3.4;
        const maxN = Math.max(100, s.total);
        const lg = Math.log10(maxN);
        const toX = (n) => left + (Math.log10(Math.max(1, n)) / lg) * width;
        const toY = (e) => clamp(e, 2, 4) - 3;
        g.rect(left, -1, width, 2, { color: 'faint', width: 1 });
        for (let e = 2; e <= 4; e++) g.text([left - 0.08, e - 3], String(e), { color: 'muted', size: 12, align: 'right', baseline: 'middle' });
        g.segment([left, Math.PI - 3], [left + width, Math.PI - 3], { color: 'gold', width: 2, dash: true });
        g.text([left + width + 0.05, Math.PI - 3], 'π', { color: 'ink', size: 15, bold: true, baseline: 'middle' });
        for (let e = 0; e <= Math.floor(lg); e++) {
          const n = 10 ** e;
          g.text([toX(n), -1.17], String(n), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        }
        const step = Math.max(1, Math.ceil(s.path.length / 900));
        const pts = [];
        for (let i = 0; i < s.path.length; i += step) pts.push([toX(s.path[i][0]), toY(s.path[i][1])]);
        const last = s.path[s.path.length - 1];
        if (last) pts.push([toX(last[0]), toY(last[1])]);
        g.polyline(pts, { color: 'blue', width: 2 });
        g.text([left + width / 2, 1.16], 'Estimate of π against darts thrown (log scale)', { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const estimate = (4 * s.inside) / s.total;
        return [`Darts: $${s.total}$`, `Inside: $${s.inside}$`, `$\\pi \\approx ${fmt(estimate, 4)}$`, `Error: $${fmt(Math.abs(estimate - Math.PI), 4)}$`];
      },
    },
    quiz: [
      { q: 'A 2-by-2 square contains a circle of radius 1. What fraction of random points in the square fall in the circle?', options: ['$\\frac{\\pi}{4}$', '$\\frac{\\pi}{2}$', '$\\frac{1}{\\pi}$', '$\\frac{1}{4}$'], answer: 0, explain: 'The circle has area $\\pi$ and the square has area 4, so the ratio is $\\frac{\\pi}{4}$.' },
      { q: 'If 785 of 1000 darts land inside the circle, what is the estimate of $\\pi$?', options: ['$3.14$', '$0.785$', '$1.57$', '$7.85$'], answer: 0, explain: '$4 \\cdot \\frac{785}{1000} = 3.14$.' },
      { q: 'Monte Carlo error shrinks like $\\frac{1}{\\sqrt{n}}$. How many times more darts are needed for ten times the accuracy?', options: ['100', '10', '1000', '20'], answer: 0, explain: 'To divide the error by 10, $\\sqrt{n}$ must grow by 10, so $n$ grows by $10^2 = 100$.' },
    ],
  },
];
