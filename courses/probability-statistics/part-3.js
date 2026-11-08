import { clamp, fmt, rng, normalPdf, TAU } from '../../src/viz/mathutil.js';

// ---- lesson helpers ----------------------------------------------------------

// Standard normal CDF by Simpson's rule on the density.
const normCdf = (z) => {
  const a = -8;
  const b = clamp(z, -8, 8);
  const N = 400;
  const h = (b - a) / N;
  let sum = normalPdf(a) + normalPdf(b);
  for (let i = 1; i < N; i++) sum += normalPdf(a + i * h) * (i % 2 ? 4 : 2);
  return clamp((sum * h) / 3, 0, 1);
};

const llnReset = (s) => {
  s.key = s.p;
  s.n = 0;
  s.heads = 0;
  s.props = [];
  s.acc = 0;
};
const llnFlip = (s, count) => {
  if (s.key !== s.p) llnReset(s);
  for (let i = 0; i < count && s.n < 20000; i++) {
    s.n++;
    if (s.rand() < s.p) s.heads++;
    s.props.push(s.heads / s.n);
  }
};
const llnSync = (s) => { if (s.key !== s.p) { llnReset(s); llnFlip(s, 40); } };

const POPS = {};
const addPop = (id, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  const w = weights.map((v) => v / total);
  const cum = [];
  w.reduce((a, v, i) => { cum[i] = a + v; return cum[i]; }, 0);
  const mu = w.reduce((a, v, i) => a + v * (i + 0.5), 0);
  const mean2 = w.reduce((a, v, i) => a + v * (i + 0.5) ** 2, 0);
  POPS[id] = { w, cum, mu, sigma: Math.sqrt(mean2 - mu * mu + 1 / 12) };
};
addPop('uniform', [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
addPop('skewed', [10, 8, 6, 4.5, 3, 2, 1, 0.8, 0.5, 0.3]);
addPop('twopeak', [6, 8, 3, 1, 0.5, 0.5, 1, 3, 8, 6]);

const popDraw = (pop, rand) => {
  const u = rand();
  let i = 0;
  while (i < 9 && u > pop.cum[i]) i++;
  return i + rand();
};
const cltTake = (s, n, count) => {
  const pop = POPS[s.pop];
  for (let t = 0; t < count; t++) {
    let sum = 0;
    const draw = [];
    for (let i = 0; i < n; i++) {
      const v = popDraw(pop, s.rand);
      draw.push(v);
      sum += v;
    }
    s.last = draw;
    s.means.push(sum / n);
  }
  if (s.means.length > 6000) s.means.splice(0, s.means.length - 6000);
};
const cltSync = (s) => {
  const n = Math.round(s.n);
  const key = `${s.pop}|${n}`;
  if (s.key !== key) {
    s.key = key;
    s.means = [];
    cltTake(s, n, 300);
  }
  return n;
};

const sortedOf = (xs) => [...xs].sort((a, b) => a - b);
const medianOf = (xs) => {
  const v = sortedOf(xs);
  const m = v.length;
  return m % 2 ? v[(m - 1) / 2] : (v[m / 2 - 1] + v[m / 2]) / 2;
};

const MMM_VALUES = [2, 4, 4, 5, 5, 5, 7, 8, 12];
const MMM_KEYS = MMM_VALUES.map((_, i) => `P${i}`);
const mmmPoints = Object.fromEntries(MMM_KEYS.map((k, i) => [k, {
  x: MMM_VALUES[i], y: 0.5, color: 'blue', label: false, snap: 1, constrain: (p) => [clamp(Math.round(p.x), 0, 20), p.y],
}]));
const mmmRestack = (s) => {
  const seen = new Map();
  for (const k of MMM_KEYS) {
    const level = seen.get(s[k].x) ?? 0;
    seen.set(s[k].x, level + 1);
    s[k].y = 0.55 + level * 0.8;
  }
};
const mmmStats = (s) => {
  const xs = MMM_KEYS.map((k) => s[k].x);
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const med = medianOf(xs);
  const counts = new Map();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  const most = Math.max(...counts.values());
  const modes = most > 1 ? [...counts.entries()].filter(([, c]) => c === most).map(([x]) => x).sort((a, b) => a - b) : [];
  return { xs, mean, med, modes, most, counts };
};

const BOX_BASE = [2, 3, 3.5, 4, 5, 5.5, 6, 7, 7.5, 9];
const boxValues = (s) => [...BOX_BASE.map((b) => clamp(5 + s.stretch * (b - 5), 0, 20)), s.Z.x];
const boxStats = (xs) => {
  const v = sortedOf(xs);
  const m = v.length;
  const lower = v.slice(0, Math.floor(m / 2));
  const upper = v.slice(Math.ceil(m / 2));
  const Q1 = medianOf(lower);
  const med = medianOf(v);
  const Q3 = medianOf(upper);
  const iqr = Q3 - Q1;
  const fenceLo = Q1 - 1.5 * iqr;
  const fenceHi = Q3 + 1.5 * iqr;
  const inside = v.filter((x) => x >= fenceLo && x <= fenceHi);
  return { v, Q1, med, Q3, iqr, fenceLo, fenceHi, min: v[0], max: v[m - 1], whiskLo: inside[0] ?? Q1, whiskHi: inside[inside.length - 1] ?? Q3 };
};

const makeHistData = (rand) => {
  const data = [];
  for (let i = 0; i < 400; i++) {
    const r = Math.sqrt(-2 * Math.log(1 - rand()));
    const n = r * Math.cos(TAU * rand());
    const x = rand() < 0.6 ? 3.3 + 0.9 * n : 7 + 0.75 * n;
    data.push(clamp(x, 0.02, 9.98));
  }
  return data;
};

// ---- lessons -----------------------------------------------------------------

export default [
  {
    id: 'normal-distribution',
    title: 'The Normal Distribution',
    tutorial: `The **normal distribution** is the bell curve set by its mean $\\mu$ and standard deviation $\\sigma$. A **z-score** counts how many standard deviations a value lies from the mean: $$z = \\frac{x - \\mu}{\\sigma}$$ About 68 percent of values fall within one $\\sigma$, 95 percent within two, and 99.7 percent within three.`,
    tryIt: 'Drag the point X and watch z and the shaded area. Change the mean and standard deviation, and notice the area depends only on z.',
    viz: {
      view: { x: [-5, 105], y: [-0.016, 0.082], lockAspect: false },
      params: {
        mu: { label: '$\\mu$', min: 40, max: 70, step: 1, value: 60 },
        sigma: { label: '$\\sigma$', min: 6, max: 20, step: 0.5, value: 10 },
        bands: { label: 'Show 68-95-99.7', type: 'toggle', value: false },
      },
      points: {
        X: { x: 75, y: 0, color: 'red', labelDir: [8, -16], snap: 0.5, constrain: (p) => [clamp(p.x, 0, 100), 0] },
      },
      draw(g, s) {
        const f = (x) => normalPdf(x, s.mu, s.sigma);
        if (s.bands) {
          [3, 2, 1].forEach((k) => {
            const lo = Math.max(0, s.mu - k * s.sigma);
            const hi = Math.min(100, s.mu + k * s.sigma);
            g.fillBetween(f, null, lo, hi, { color: 'teal', alpha: 0.2 });
          });
          g.text([s.mu, f(s.mu) * 0.45], '68%', { color: 'ink', size: 13, align: 'center', baseline: 'middle' });
          if (s.mu + 1.5 * s.sigma < 100) g.text([s.mu + 1.5 * s.sigma, f(s.mu + 1.5 * s.sigma) * 0.4], '95%', { color: 'ink', size: 12, align: 'center', baseline: 'middle' });
          if (s.mu + 2.5 * s.sigma < 100) g.text([s.mu + 2.5 * s.sigma, f(s.mu + 2.5 * s.sigma) * 0.5 + 0.004], '99.7%', { color: 'ink', size: 12, align: 'center', baseline: 'middle' });
        } else {
          g.fillBetween(f, null, 0, s.X.x, { color: 'blue', alpha: 0.3 });
        }
        g.axes({ xStep: 10, yStep: 100 });
        g.plot(f, { from: 0, to: 100, color: 'blue', width: 2.5 });
        for (let k = -3; k <= 3; k++) {
          const x = s.mu + k * s.sigma;
          if (x < 0 || x > 100) continue;
          g.segment([x, 0], [x, -0.0015], { color: 'muted', width: 1 });
          g.text([x, 0], k === 0 ? 'μ' : `${k > 0 ? '+' : '−'}${Math.abs(k)}σ`, { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 26 });
        }
        g.segment([s.X.x, 0], [s.X.x, f(s.X.x)], { color: 'red', width: 2 });
      },
      readout(s) {
        const z = (s.X.x - s.mu) / s.sigma;
        return [`$z = \\frac{${fmt(s.X.x)} - ${s.mu}}{${fmt(s.sigma)}} = ${fmt(z)}$`, `$P(X < ${fmt(s.X.x)}) \\approx ${fmt(normCdf(z), 3)}$`];
      },
    },
    quiz: [
      { q: 'A test has mean 100 and standard deviation 15. What is the z-score of a score of 130?', options: ['$2$', '$30$', '$1.5$', '$0.5$'], answer: 0, explain: '$z = \\frac{130 - 100}{15} = 2$.' },
      { q: 'About what percentage of a normal distribution lies within two standard deviations of the mean?', options: ['95 percent', '68 percent', '99.7 percent', '50 percent'], answer: 0, explain: 'The 68-95-99.7 rule gives 95 percent within two standard deviations.' },
      { q: 'A value has $z = -1$. About what fraction of the distribution lies below it?', options: ['About 16 percent', 'About 34 percent', 'About 50 percent', 'About 5 percent'], answer: 0, explain: '68 percent lies within one $\\sigma$, leaving 32 percent in the two tails, so about 16 percent lies below $z = -1$.' },
    ],
  },
  {
    id: 'law-of-large-numbers',
    title: 'The Law of Large Numbers',
    tutorial: `The **law of large numbers** says the running proportion of heads approaches the true probability as flips accumulate. Nothing forces the next flip to compensate for the last, and the raw difference between heads and tails can keep growing. Only the proportion settles. The shaded funnel, which narrows like $\\frac{1}{\\sqrt{n}}$, shows where the proportion usually stays.`,
    tryIt: 'Press the flip buttons or turn on auto flip. Early values swing wildly, then the line is pinned inside the narrowing funnel.',
    viz: {
      view: { x: [-7, 105], y: [-0.12, 1.12], lockAspect: false },
      params: {
        p: { label: '$P(\\text{heads})$', min: 0.1, max: 0.9, step: 0.05, value: 0.5 },
        one: { label: 'Flip 1', type: 'button', onClick(s) { llnFlip(s, 1); } },
        ten: { label: 'Flip 10', type: 'button', onClick(s) { llnFlip(s, 10); } },
        hundred: { label: 'Flip 100', type: 'button', onClick(s) { llnFlip(s, 100); } },
        auto: { label: 'Auto flip', type: 'toggle', value: false },
      },
      init(s) {
        s.rand = rng(3);
        s.key = null;
        s.n = 0;
        s.heads = 0;
        s.props = [];
        s.acc = 0;
        llnReset(s);
        llnFlip(s, 40);
      },
      animate: (s) => s.auto,
      update(s, dt) {
        s.acc += dt * 50;
        const flips = Math.floor(s.acc);
        if (flips > 0) { s.acc -= flips; llnFlip(s, flips); }
      },
      draw(g, s) {
        llnSync(s);
        const nmax = Math.max(50, s.n);
        const toX = (n) => (n / nmax) * 100;
        const q = 1 - s.p;
        const band = (x) => 1.96 * Math.sqrt((s.p * q) / Math.max(1, (x / 100) * nmax));
        g.fillBetween((x) => clamp(s.p + band(x), 0, 1), (x) => clamp(s.p - band(x), 0, 1), 0, 100, { color: 'teal', alpha: 0.18 });
        g.axes({ xStep: 20, yStep: 0.25, formatX: (v) => fmt((v / 100) * nmax, 0), formatY: (v) => fmt(v) });
        g.segment([0, s.p], [100, s.p], { color: 'gold', width: 2, dash: true });
        const step = Math.max(1, Math.ceil(s.props.length / 700));
        const pts = [];
        for (let i = 0; i < s.props.length; i += step) pts.push([toX(i + 1), s.props[i]]);
        if (s.props.length) pts.push([toX(s.n), s.props[s.props.length - 1]]);
        g.polyline(pts, { color: 'blue', width: 2 });
        if (s.props.length) g.point([toX(s.n), s.props[s.props.length - 1]], { color: 'blue', size: 5 });
        g.text([100, 1.08], 'number of flips', { color: 'muted', size: 12, align: 'right', baseline: 'middle' });
        g.text([1, 1.08], 'proportion of heads', { color: 'muted', size: 12, baseline: 'middle' });
      },
      readout(s) {
        llnSync(s);
        const q = 1 - s.p;
        const prop = s.n ? s.heads / s.n : 0;
        return [
          `$n = ${s.n}$`,
          `Heads: $${s.heads}$`,
          `Proportion: $${fmt(prop, 3)}$`,
          `Expected spread: $${fmt(Math.sqrt((s.p * q) / Math.max(1, s.n)), 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What does the law of large numbers actually claim?', options: ['The proportion of successes approaches the true probability', 'After many heads a fair coin becomes more likely to land tails', 'The numbers of heads and tails become equal', 'Every 100 flips contain about 50 heads'], answer: 0, explain: 'Only the proportion settles. The next flip is unaffected by past flips, and the raw difference between heads and tails can keep growing.' },
      { q: 'For a fair coin, the standard deviation of the proportion of heads after $n$ flips is $\\frac{0.5}{\\sqrt{n}}$. How many flips bring it down to $0.01$?', options: ['2500', '50', '100', '5000'], answer: 0, explain: '$\\frac{0.5}{\\sqrt{n}} = 0.01$ gives $\\sqrt{n} = 50$, so $n = 2500$.' },
      { q: 'A fair coin has landed heads 10 times in a row. What is the probability the next flip is heads?', options: ['$\\frac{1}{2}$', 'Less than $\\frac{1}{2}$', 'More than $\\frac{1}{2}$', '$\\frac{1}{2^{11}}$'], answer: 0, explain: 'Flips are independent. The next flip is still 50 percent heads, whatever came before.' },
    ],
  },
  {
    id: 'central-limit-theorem',
    title: 'The Central Limit Theorem',
    tutorial: `Take the mean of $n$ independent draws, repeat many times, and plot those means. The **central limit theorem** says the shape approaches a normal curve as $n$ grows, even when the population is not normal. The means center on $\\mu$ and their spread shrinks: $$\\text{SD}(\\bar{X}) = \\frac{\\sigma}{\\sqrt{n}}$$`,
    tryIt: 'Start with n = 1 on the two-peaked population, then raise n. The histogram of means turns into a bell even though the population never changes.',
    viz: {
      view: { x: [-0.6, 10.6], y: [-1.4, 16.4], lockAspect: false },
      params: {
        pop: { label: 'Population', type: 'select', value: 'skewed', options: { uniform: 'Flat', skewed: 'Skewed', twopeak: 'Two peaks' } },
        n: { label: '$n$', min: 1, max: 40, step: 1, value: 5 },
        one: { label: 'Take 1 sample', type: 'button', onClick(s) { cltTake(s, cltSync(s), 1); } },
        hundred: { label: 'Take 100 samples', type: 'button', onClick(s) { cltTake(s, cltSync(s), 100); } },
      },
      init(s) {
        s.rand = rng(21);
        s.key = null;
        s.means = [];
        s.last = [];
      },
      draw(g, s) {
        const n = cltSync(s);
        const pop = POPS[s.pop];
        const se = pop.sigma / Math.sqrt(n);
        const bins = new Array(40).fill(0);
        for (const m of s.means) bins[clamp(Math.floor(m / 0.25), 0, 39)]++;
        const density = bins.map((c) => c / (s.means.length * 0.25));
        const peak = normalPdf(0, 0, se);
        const top = Math.max(peak, ...density, 0.01);
        const Y = (d) => (d / top) * 9.6;

        // Population.
        const wmax = Math.max(...pop.w);
        g.text([0, 15.9], 'Population', { color: 'muted', size: 13, baseline: 'middle' });
        pop.w.forEach((w, i) => {
          g.rect(i + 0.05, 11.4, 0.9, (w / wmax) * 3.6, { color: 'muted', fill: 'faint', fillAlpha: 0.55, width: 1 });
        });
        g.segment([0, 11.4], [10, 11.4], { color: 'axis', width: 1.2 });
        for (const v of s.last.slice(0, 80)) g.point([v, 10.9], { color: 'orange', size: 3.5 });
        g.text([10, 10.9], 'latest sample', { color: 'muted', size: 11, align: 'right', baseline: 'middle', dy: 14 });

        // Sample means.
        g.segment([0, 0], [10, 0], { color: 'axis', width: 1.5 });
        density.forEach((d, i) => {
          if (d > 0) g.rect(i * 0.25 + 0.012, 0, 0.226, Y(d), { color: 'blue', fill: 'blue', fillAlpha: 0.4, stroke: false });
        });
        g.plot((x) => Y(normalPdf(x, pop.mu, se)), { from: 0, to: 10, color: 'red', width: 2 });
        for (let v = 0; v <= 10; v += 2) g.text([v, -0.7], String(v), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        g.text([0, 9.9], 'Sample means', { color: 'muted', size: 13, baseline: 'middle' });
        g.segment([pop.mu, 0], [pop.mu, 15.4], { color: 'gold', width: 1.5, dash: true });
        g.text([pop.mu, 15.9], 'μ', { color: 'ink', size: 14, align: 'center', baseline: 'middle', bold: true });
      },
      readout(s) {
        const n = cltSync(s);
        const pop = POPS[s.pop];
        const count = s.means.length;
        const mean = s.means.reduce((a, b) => a + b, 0) / count;
        const sd = Math.sqrt(s.means.reduce((a, m) => a + (m - mean) ** 2, 0) / count);
        return [
          `Samples: $${count}$`,
          `Mean of means: $${fmt(mean)}$ vs $\\mu = ${fmt(pop.mu)}$`,
          `SD of means: $${fmt(sd)}$ vs $\\frac{\\sigma}{\\sqrt{n}} = ${fmt(pop.sigma / Math.sqrt(n))}$`,
        ];
      },
    },
    quiz: [
      { q: 'A population has standard deviation 12. What is the standard deviation of the sample mean for samples of size 36?', options: ['$2$', '$\\frac{1}{3}$', '$12$', '$6$'], answer: 0, explain: '$\\frac{\\sigma}{\\sqrt{n}} = \\frac{12}{\\sqrt{36}} = 2$.' },
      { q: 'What does the central limit theorem say?', options: ['The distribution of sample means becomes approximately normal as $n$ grows', 'Every population is normal', 'A single large sample looks normal', 'Larger samples make the population mean larger'], answer: 0, explain: 'The claim is about sample means, and it holds even when the population itself is not normal.' },
      { q: 'By what factor must the sample size grow to cut the standard deviation of the sample mean in half?', options: ['4', '2', '8', '16'], answer: 0, explain: 'Spread scales like $\\frac{1}{\\sqrt{n}}$, so halving it requires $\\sqrt{n}$ to double, meaning $n$ grows by a factor of 4.' },
    ],
  },
  {
    id: 'mean-median-mode',
    title: 'Mean, Median and Mode',
    tutorial: `The **mean** is the sum divided by the count. The **median** is the middle value of the sorted data. The **mode** is the most common value. An extreme value pulls the mean but barely moves the median, so the median often describes a typical value better when data are skewed.`,
    tryIt: 'Drag the rightmost point far to the right. The mean follows it, but the median stays put.',
    viz: {
      view: { x: [-1, 21], y: [-3.1, 8], lockAspect: false },
      points: mmmPoints,
      draw(g, s) {
        mmmRestack(s);
        const { mean, med, modes, most, counts } = mmmStats(s);
        g.axes({ xStep: 2, yStep: 100 });
        g.segment([mean, 0], [mean, -1.05], { color: 'red', width: 1.5, dash: true });
        g.polygon([[mean, -0.75], [mean - 0.16, -1.1], [mean + 0.16, -1.1]], { color: 'red', fill: 'red', fillAlpha: 1, stroke: false });
        g.text([mean + 0.3, -1.05], `mean ${fmt(mean)}`, { color: 'ink', size: 13, bold: true, baseline: 'middle' });
        g.segment([med, 0], [med, -2.05], { color: 'teal', width: 1.5, dash: true });
        g.polygon([[med, -1.75], [med - 0.16, -2.1], [med + 0.16, -2.1]], { color: 'teal', fill: 'teal', fillAlpha: 1, stroke: false });
        g.text([med + 0.3, -2.05], `median ${fmt(med)}`, { color: 'ink', size: 13, bold: true, baseline: 'middle' });
        if (modes.length) {
          modes.forEach((x) => {
            const c = counts.get(x);
            const ty = 0.55 + (c - 1) * 0.8 + 0.6;
            g.text([x, ty], 'mode', { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'middle' });
          });
        }
        if (most <= 1) g.text([20, 7.5], 'No mode: all values differ', { color: 'muted', size: 12, align: 'right', baseline: 'middle' });
      },
      readout(s) {
        mmmRestack(s);
        const { mean, med, modes } = mmmStats(s);
        return [`Mean: $${fmt(mean)}$`, `Median: $${fmt(med)}$`, `Mode: ${modes.length ? `$${modes.join(',\\ ')}$` : 'none'}`];
      },
    },
    quiz: [
      { q: 'What is the median of 2, 2, 3, 5, 8?', options: ['3', '4', '2', '5'], answer: 0, explain: 'Sorted, the middle value of five numbers is the third, which is 3.' },
      { q: 'The values 10, 10, 11, 12 and 100 are collected. Which summary is pulled most by the value 100?', options: ['The mean', 'The median', 'The mode', 'They are all equally affected'], answer: 0, explain: 'The mean is $\\frac{143}{5} = 28.6$, while the median stays 11 and the mode stays 10.' },
      { q: 'What is the mean of 1, 2, 3, 10, 4?', options: ['$4$', '$3$', '$5$', '$2$'], answer: 0, explain: '$\\frac{1 + 2 + 3 + 10 + 4}{5} = \\frac{20}{5} = 4$.' },
    ],
  },
  {
    id: 'spread-quartiles-box-plots',
    title: 'Spread, Quartiles and Box Plots',
    tutorial: `The **quartiles** $Q_1$ and $Q_3$ are the medians of the lower and upper halves of the data, leaving out the overall median when the count is odd. The **interquartile range** $Q_3 - Q_1$ spans the middle half. A **box plot** draws that box, with whiskers reaching the farthest values inside the fences at $1.5\\,\\text{IQR}$.`,
    tryIt: 'Drag Z to the right until it crosses the fence and becomes an outlier dot. Then stretch the data and watch the box grow.',
    viz: {
      view: { x: [-1, 21], y: [-1.3, 10.6], lockAspect: false },
      params: {
        stretch: { label: 'Stretch data', min: 0.4, max: 1.6, step: 0.05, value: 1 },
        fences: { label: 'Show fences', type: 'toggle', value: true },
      },
      points: {
        Z: { x: 12, y: 0.55, color: 'red', labelDir: [10, -14], snap: 0.5, constrain: (p) => [clamp(p.x, 0, 20), 0.55] },
      },
      draw(g, s) {
        const xs = boxValues(s);
        const stats = boxStats(xs);
        const { v, Q1, med, Q3, fenceLo, fenceHi, whiskLo, whiskHi } = stats;
        g.axes({ xStep: 2, yStep: 100 });
        const staircase = BOX_BASE.map((b) => clamp(5 + s.stretch * (b - 5), 0, 20));
        staircase.forEach((x, i) => g.point([x, 1.35 + i * 0.45], { color: 'blue', size: 4.5 }));
        [Q1, med, Q3].forEach((q) => g.segment([q, 0], [q, 7.2], { color: 'faint', width: 1, dash: true }));
        if (s.fences) {
          [fenceLo, fenceHi].forEach((f) => {
            if (f >= -0.9 && f <= 20.9) {
              g.segment([f, 0], [f, 8.8], { color: 'orange', width: 1.5, dash: [3, 4] });
              g.text([f, 9.1], 'fence', { color: 'ink', size: 11, align: 'center', baseline: 'middle' });
            }
          });
        }
        g.rect(Q1, 7.2, Q3 - Q1, 1.2, { color: 'blue', fill: 'blue', fillAlpha: 0.28, width: 2 });
        g.segment([med, 7.2], [med, 8.4], { color: 'ink', width: 3 });
        g.segment([whiskLo, 7.8], [Q1, 7.8], { color: 'ink', width: 2 });
        g.segment([Q3, 7.8], [whiskHi, 7.8], { color: 'ink', width: 2 });
        g.segment([whiskLo, 7.45], [whiskLo, 8.15], { color: 'ink', width: 2 });
        g.segment([whiskHi, 7.45], [whiskHi, 8.15], { color: 'ink', width: 2 });
        v.filter((x) => x < fenceLo || x > fenceHi).forEach((x) => g.point([x, 7.8], { color: 'red', size: 5 }));
        g.text([med, 9.9], `median ${fmt(med)}`, { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'middle' });
        g.text([Q1, 8.75], `Q1 ${fmt(Q1)}`, { color: 'ink', size: 13, align: 'right', baseline: 'middle', dx: -3 });
        g.text([Q3, 8.75], `Q3 ${fmt(Q3)}`, { color: 'ink', size: 13, baseline: 'middle', dx: 3 });
        const isOut = s.Z.x < fenceLo || s.Z.x > fenceHi;
        if (isOut) g.text([s.Z.x, 0.55], 'outlier', { color: 'red', size: 13, bold: true, baseline: 'middle', dx: 12, dy: 16 });
      },
      readout(s) {
        const { min, Q1, med, Q3, max, iqr, fenceHi } = boxStats(boxValues(s));
        return [
          `Min $${fmt(min)}$, $Q_1 = ${fmt(Q1)}$, median $${fmt(med)}$, $Q_3 = ${fmt(Q3)}$, max $${fmt(max)}$`,
          `$\\text{IQR} = ${fmt(iqr)}$`,
          `Upper fence: $${fmt(fenceHi)}$`,
        ];
      },
    },
    quiz: [
      { q: 'For the data 1, 3, 5, 7, 9, 11, 13, what is the interquartile range?', options: ['$8$', '$6$', '$12$', '$10$'], answer: 0, explain: 'The median is 7. The lower half 1, 3, 5 has median 3 and the upper half 9, 11, 13 has median 11. The IQR is $11 - 3 = 8$.' },
      { q: 'A data set has $Q_1 = 10$ and $Q_3 = 20$. Where is the upper outlier fence?', options: ['$35$', '$30$', '$25$', '$40$'], answer: 0, explain: 'The IQR is 10, and the upper fence is $Q_3 + 1.5 \\cdot \\text{IQR} = 20 + 15 = 35$.' },
      { q: 'About what share of the data lies inside the box of a box plot?', options: ['About 50 percent', 'About 25 percent', 'About 75 percent', 'All of it'], answer: 0, explain: 'The box runs from $Q_1$ to $Q_3$, which contains the middle half of the data.' },
    ],
  },
  {
    id: 'histograms-bin-width',
    title: 'Histograms and Bin Width',
    tutorial: `A **histogram** groups numbers into bins and draws a bar for each count. The **bin width** is a choice, and it changes the picture. Narrow bins turn random wobble into false detail, while wide bins can erase real features. Shifting where the bins start can reshape the bars too, without any change to the data.`,
    tryIt: 'Slide the bin width from smallest to largest. At very wide bins the two humps in the data merge into one.',
    viz: {
      view: { x: [-3, 13], y: [-2.8, 10.9], lockAspect: false },
      params: {
        w: { label: 'Bin width', min: 0.1, max: 2.5, step: 0.05, value: 0.5 },
        offset: { label: 'Shift bins', min: 0, max: 0.95, step: 0.05, value: 0 },
        fresh: { label: 'New data', type: 'button', onClick(s) { s.data = makeHistData(s.rand); } },
      },
      init(s) {
        s.rand = rng(14);
        s.data = makeHistData(s.rand);
      },
      draw(g, s) {
        const w = s.w;
        const start = s.offset * w - w;
        const counts = new Map();
        for (const x of s.data) {
          const i = Math.floor((x - start) / w);
          counts.set(i, (counts.get(i) ?? 0) + 1);
        }
        const tallest = Math.max(...counts.values(), 1);
        const Y = (c) => (c / tallest) * 9.4;
        counts.forEach((c, i) => {
          const x = start + i * w;
          g.rect(x + w * 0.04, 0, w * 0.92, Y(c), { color: 'blue', fill: 'blue', fillAlpha: 0.38, width: w > 0.2 ? 1 : 0.5 });
        });
        g.segment([-2.8, 0], [12.8, 0], { color: 'axis', width: 1.5 });
        for (let v = 0; v <= 10; v += 2) g.text([v, -0.55], String(v), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        for (const x of s.data) g.segment([x, -1.2], [x, -1.75], { color: 'blue', width: 1, alpha: 0.28 });
        g.text([-2.8, -1.5], 'data', { color: 'muted', size: 12, baseline: 'middle' });
        counts.forEach((c, i) => {
          if (c === tallest) g.text([start + (i + 0.5) * w, Y(c)], String(c), { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'bottom', dy: -3 });
        });
      },
      readout(s) {
        const w = s.w;
        const start = s.offset * w - w;
        const bins = new Set();
        let most = 0;
        const counts = new Map();
        for (const x of s.data) {
          const i = Math.floor((x - start) / w);
          bins.add(i);
          const c = (counts.get(i) ?? 0) + 1;
          counts.set(i, c);
          most = Math.max(most, c);
        }
        return [`Bin width: $${fmt(w)}$`, `Bins in use: $${bins.size}$`, `Tallest bar: $${most}$ of $${s.data.length}$ values`];
      },
    },
    quiz: [
      { q: 'A histogram of 200 values has a bar containing 30 values. What fraction of the data is in that bar?', options: ['$0.15$', '$30$', '$0.3$', '$0.06$'], answer: 0, explain: '$\\frac{30}{200} = 0.15$.' },
      { q: 'What can happen to two-peaked data when the bin width is made very wide?', options: ['The two peaks can merge into one', 'More peaks appear', 'The data values change', 'The total count changes'], answer: 0, explain: 'A wide bin can span both peaks, hiding the gap between them. The data itself is unchanged.' },
      { q: 'Data run from 0 to 60. With bin width 12, how many bins cover the range?', options: ['5', '6', '12', '72'], answer: 0, explain: '$\\frac{60}{12} = 5$ bins.' },
    ],
  },
];
