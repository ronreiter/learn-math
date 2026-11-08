import { clamp, fmt, choose, factorial, rng } from '../../src/viz/mathutil.js';

// ---- lesson helpers ----------------------------------------------------------

// Pascal's triangle layout: row n, entry k.
const cellX = (n, k) => (k - n / 2) * 1.1;
const cellY = (n) => -n * 0.9;
const PASCAL_ROWS = 10;

const OUTCOMES = ['HHH', 'HHT', 'HTH', 'HTT', 'THH', 'THT', 'TTH', 'TTT'];
const RV = {
  heads: { label: 'Number of heads', f: (o) => o.split('H').length - 1 },
  diff: { label: 'Heads minus tails', f: (o) => (o.split('H').length - 1) - (o.split('T').length - 1) },
  run: { label: 'Longest run of heads', f: (o) => Math.max(...o.split('T').map((x) => x.length)) },
  first: { label: 'First head position', f: (o) => o.indexOf('H') + 1 },
};
const rvValues = (id) => {
  const counts = new Map();
  for (const o of OUTCOMES) {
    const v = RV[id].f(o);
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[0] - a[0]).map(([value, count]) => ({ value, count }));
};

const evHeights = [1, 2, 4, 3, 1.5, 0.5];
const evPoints = Object.fromEntries(evHeights.map((h, i) => {
  const v = i + 1;
  return [`P${v}`, { x: v, y: h, color: 'blue', label: false, constrain: (p) => [v, clamp(p.y, 0.2, 5)] }];
}));
const evDist = (s) => {
  const heights = [1, 2, 3, 4, 5, 6].map((v) => s[`P${v}`].y);
  const total = heights.reduce((a, b) => a + b, 0);
  const probs = heights.map((h) => h / total);
  const mean = probs.reduce((a, p, i) => a + p * (i + 1), 0);
  return { heights, probs, mean };
};

const varKeys = ['P1', 'P2', 'P3', 'P4', 'P5'];
const varValues = [-3, -1, 0.5, 1.5, 2];
const varPoints = Object.fromEntries(varKeys.map((k, i) => [k, {
  x: varValues[i], y: 0, color: 'blue', label: false, snap: 0.5, constrain: (p) => [clamp(p.x, -4, 4), 0],
}]));
const varStats = (s) => {
  const xs = varKeys.map((k) => s[k].x);
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const devs = xs.map((x) => x - mean);
  const variance = devs.reduce((a, d) => a + d * d, 0) / xs.length;
  return { xs, mean, devs, variance, sd: Math.sqrt(variance) };
};

const binPmf = (n, k, p) => choose(n, k) * p ** k * (1 - p) ** (n - k);
const binSync = (s) => {
  const n = Math.round(s.n);
  const key = `${n},${s.p}`;
  if (s.key !== key) {
    s.key = key;
    s.tally = new Array(n + 1).fill(0);
    s.trials = 0;
  }
  return n;
};
const binRun = (s, count) => {
  const n = binSync(s);
  for (let t = 0; t < count; t++) {
    let k = 0;
    for (let i = 0; i < n; i++) if (s.rand() < s.p) k++;
    s.tally[k]++;
    s.trials++;
  }
};

const poisPmf = (lam, k) => (Math.exp(-lam) * lam ** k) / factorial(k);
const poisDraw = (rand, lam) => {
  const L = Math.exp(-lam);
  let k = 0;
  let p = 1;
  do { k++; p *= rand(); } while (p > L);
  return k - 1;
};
const poisRun = (s, count) => {
  for (let t = 0; t < count; t++) {
    const k = poisDraw(s.rand, s.lam);
    s.tally[Math.min(k, 40)]++;
    s.hours++;
    s.sum += k;
  }
};
const poisSync = (s) => {
  if (s.key === s.lam) return;
  s.key = s.lam;
  s.tally = new Array(41).fill(0);
  s.hours = 0;
  s.sum = 0;
  poisRun(s, 40);
  poisHour(s);
};
const poisHour = (s) => {
  const k = poisDraw(s.rand, s.lam);
  s.events = [];
  for (let i = 0; i < k; i++) s.events.push(s.rand());
  s.tally[Math.min(k, 40)]++;
  s.hours++;
  s.sum += k;
};

// ---- lessons -----------------------------------------------------------------

export default [
  {
    id: 'pascals-triangle',
    title: "Pascal's Triangle",
    tutorial: `Each entry of **Pascal's triangle** is the sum of the two above it. Entry $k$ of row $n$ is $\\binom{n}{k}$, and it counts the paths from the top to that cell, since each step goes left or right. The entries in row $n$ add up to $2^n$, one for each sequence of $n$ choices.`,
    tryIt: 'Click any number. The shaded cells are every cell a path can pass through, and the parents above add up to it. Then mark the odd entries.',
    viz: {
      view: { x: [-7.4, 7.4], y: [-9.9, 0.9] },
      params: {
        odd: { label: 'Mark odd entries', type: 'toggle', value: false },
      },
      init(s) { s.sel = { n: 6, k: 2 }; },
      onClick(s, p) {
        const n = Math.round(-p.y / 0.9);
        if (n < 0 || n > PASCAL_ROWS) return;
        const k = Math.round(p.x / 1.1 + n / 2);
        if (k < 0 || k > n) return;
        if (Math.hypot(p.x - cellX(n, k), p.y - cellY(n)) > 0.55) return;
        s.sel = { n, k };
      },
      draw(g, s) {
        const { n: sn, k: sk } = s.sel;
        for (let n = 0; n <= PASCAL_ROWS; n++) {
          g.text([-6.7, cellY(n)], String(n), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          g.text([6.7, cellY(n)], String(2 ** n), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          for (let k = 0; k <= n; k++) {
            const c = [cellX(n, k), cellY(n)];
            const v = choose(n, k);
            const sel = n === sn && k === sk;
            const parent = n === sn - 1 && (k === sk || k === sk - 1);
            const onPath = n <= sn && k <= sk && n - k <= sn - sk;
            const odd = s.odd && v % 2 === 1;
            let o = { color: 'faint', width: 1 };
            if (sel) o = { color: 'gold', fill: 'gold', fillAlpha: 0.6, width: 2 };
            else if (parent) o = { color: 'orange', fill: 'orange', fillAlpha: 0.4, width: 2 };
            else if (onPath) o = { color: 'blue', fill: 'blue', fillAlpha: 0.22, width: 1 };
            else if (odd) o = { color: 'purple', fill: 'purple', fillAlpha: 0.35, width: 1 };
            g.circle(c, 0.45, o);
            g.text(c, String(v), { color: sel || parent ? 'ink' : (onPath || odd ? 'ink' : 'muted'), size: v >= 100 ? 12 : 13, bold: sel, align: 'center', baseline: 'middle', halo: false });
          }
        }
        g.text([-6.7, 0.7], 'row', { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        g.text([6.7, 0.7], 'sum', { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const { n, k } = s.sel;
        const lines = [`$\\binom{${n}}{${k}} = ${choose(n, k)}$ paths`];
        if (n > 0 && k > 0 && k < n) lines.push(`$${choose(n - 1, k - 1)} + ${choose(n - 1, k)} = ${choose(n, k)}$`);
        lines.push(`Row sum: $2^{${n}} = ${2 ** n}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'In row 6 of Pascal\'s triangle (starting from row 0 and entry 0), what is entry 2?', options: ['15', '6', '20', '30'], answer: 0, explain: 'Entry 2 of row 6 is $\\binom{6}{2} = 15$.' },
      { q: 'What is the sum of the entries in row 8?', options: ['256', '64', '128', '16'], answer: 0, explain: 'Row $n$ sums to $2^n$, and $2^8 = 256$.' },
      { q: 'Row 8 contains the neighbors 28 and 56. Which number sits directly below them in row 9?', options: ['84', '56', '112', '1568'], answer: 0, explain: 'Each entry is the sum of the two above it: $28 + 56 = 84$. Indeed $\\binom{9}{3} = 84$.' },
    ],
  },
  {
    id: 'random-variables',
    title: 'Random Variables',
    tutorial: `A **random variable** $X$ assigns a number to every outcome. Different rules give different variables on the same outcomes. The **distribution** of $X$ lists each value together with its probability. Here three fair flips give 8 equally likely outcomes, and $P(X = v)$ is the share of outcomes that map to $v$.`,
    tryIt: 'Choose a variable and click an outcome to follow its arrow. The bars at the right are the distribution you get.',
    viz: {
      view: { x: [0, 15], y: [0.4, 9.6], lockAspect: false },
      params: {
        rv: { label: 'Variable', type: 'select', value: 'heads', options: { heads: RV.heads.label, diff: RV.diff.label, run: RV.run.label, first: RV.first.label } },
      },
      init(s) { s.pick = 2; },
      onClick(s, p) {
        if (p.x > 3 || p.y < 0.8 || p.y > 8.9) return;
        const i = Math.round(8.4 - p.y);
        if (i >= 0 && i < OUTCOMES.length) s.pick = i;
      },
      draw(g, s) {
        const values = rvValues(s.rv);
        const m = values.length;
        const valueY = (idx) => (m === 1 ? 4.9 : 8.4 - (idx * 7) / (m - 1));
        const yOf = new Map(values.map((v, idx) => [v.value, valueY(idx)]));
        g.text([1.6, 9.25], 'Outcomes', { color: 'muted', size: 13, align: 'center', baseline: 'middle' });
        g.text([6.5, 9.25], 'Value of X', { color: 'muted', size: 13, align: 'center', baseline: 'middle' });
        g.text([10.5, 9.25], 'Probability', { color: 'muted', size: 13, align: 'center', baseline: 'middle' });
        OUTCOMES.forEach((o, i) => {
          const y = 8.4 - i;
          const value = RV[s.rv].f(o);
          const active = i === s.pick;
          g.arrow([2.7, y], [6.05, yOf.get(value)], { color: active ? 'blue' : 'faint', width: active ? 3 : 1.25 });
          g.rect(0.6, y - 0.36, 2, 0.72, { color: active ? 'blue' : 'faint', fill: active ? 'blue' : false, fillAlpha: 0.25, width: active ? 2 : 1 });
          g.text([1.6, y], o, { color: 'ink', size: 15, bold: active, align: 'center', baseline: 'middle', halo: false });
        });
        const picked = RV[s.rv].f(OUTCOMES[s.pick]);
        values.forEach((v, idx) => {
          const y = valueY(idx);
          g.circle([6.5, y], 0.42, { color: 'ink', width: 1.5, fill: 'gold', fillAlpha: v.value === picked ? 0.5 : 0 });
          g.text([6.5, y], String(v.value).replace('-', '−'), { color: 'ink', size: 14, bold: true, align: 'center', baseline: 'middle', halo: false });
          const w = v.count * 1.5;
          g.rect(7.4, y - 0.3, w, 0.6, { color: 'blue', fill: 'blue', fillAlpha: v.value === picked ? 0.6 : 0.28, width: 1 });
          g.text([7.4 + w + 0.15, y], `${v.count}/8`, { color: 'ink', size: 13, baseline: 'middle' });
        });
      },
      readout(s) {
        const v = RV[s.rv].f(OUTCOMES[s.pick]);
        const count = rvValues(s.rv).find((x) => x.value === v).count;
        return [`Outcome **${OUTCOMES[s.pick]}**: $X = ${v}$`, `$P(X = ${v}) = \\frac{${count}}{8}$`];
      },
    },
    quiz: [
      { q: 'Three fair coins are flipped and $X$ counts the heads. What is $P(X = 2)$?', options: ['$\\frac{3}{8}$', '$\\frac{1}{4}$', '$\\frac{1}{2}$', '$\\frac{2}{3}$'], answer: 0, explain: 'HHT, HTH and THH are the 3 outcomes out of 8 with exactly 2 heads.' },
      { q: 'Which of these is a random variable?', options: ['The sum shown by two dice', 'The list of all outcomes of two dice', 'The outcome (3, 4)', 'The probability of rolling a 7'], answer: 0, explain: 'A random variable assigns a number to each outcome, as the sum does. The others are a set, one outcome, or a single fixed number.' },
      { q: 'Two dice are rolled and $X$ is their sum. How many different values can $X$ take?', options: ['11', '12', '36', '6'], answer: 0, explain: 'The sum runs through every whole number from 2 to 12, which is 11 values.' },
    ],
  },
  {
    id: 'expected-value',
    title: 'Expected Value',
    tutorial: `The **expected value** of $X$ is the probability-weighted average of its values: $$E[X] = \\sum_x x\\,P(X = x)$$ It is the long-run average over many trials and the balance point of the distribution. The value need not be possible on one trial, such as $3.5$ for a die.`,
    tryIt: 'Drag the tops of the bars. Pile weight on the right, and the balance point slides over to the right. Then make the die fair.',
    viz: {
      view: { x: [0, 7], y: [-1.6, 5.9], lockAspect: false },
      params: {
        fair: {
          label: 'Make it fair',
          type: 'button',
          onClick(s) { for (let v = 1; v <= 6; v++) s[`P${v}`].y = 2.4; },
        },
      },
      points: evPoints,
      draw(g, s) {
        const { heights, probs, mean } = evDist(s);
        g.segment([0.4, 0], [6.6, 0], { color: 'axis', width: 2 });
        heights.forEach((h, i) => {
          const x = i + 1;
          g.rect(x - 0.36, 0, 0.72, h, { color: 'blue', fill: 'blue', fillAlpha: 0.35, width: 1 });
          g.text([x, h + 0.42], fmt(probs[i]), { color: 'ink', size: 13, align: 'center', baseline: 'middle' });
          g.text([x, -0.3], String(x), { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
        });
        g.polygon([[mean, -0.06], [mean - 0.2, -0.95], [mean + 0.2, -0.95]], { color: 'gold', fill: 'gold', fillAlpha: 0.8, width: 1.5 });
        g.text([mean, -1.3], `E[X] = ${fmt(mean)}`, { color: 'ink', size: 15, bold: true, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const { probs, mean } = evDist(s);
        return [
          `$E[X] = ${probs.map((p, i) => `${i + 1}(${fmt(p)})`).join(' + ')}$`,
          `$= ${fmt(mean, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the expected value of one roll of a fair six-sided die?', options: ['$3.5$', '$3$', '$4$', '$6$'], answer: 0, explain: '$\\frac{1 + 2 + 3 + 4 + 5 + 6}{6} = \\frac{21}{6} = 3.5$.' },
      { q: 'A game costs 3 dollars to play and pays 10 dollars with probability 0.2, otherwise nothing. What is the expected net gain in dollars?', options: ['$-1$', '$2$', '$0$', '$7$'], answer: 0, explain: 'The expected payout is $0.2 \\cdot 10 = 2$ dollars. Subtracting the 3 dollar cost gives $-1$.' },
      { q: '$X$ takes the values 0, 1 and 2 with probabilities 0.5, 0.3 and 0.2. What is $E[X]$?', options: ['$0.7$', '$1$', '$1.5$', '$0.3$'], answer: 0, explain: '$0 \\cdot 0.5 + 1 \\cdot 0.3 + 2 \\cdot 0.2 = 0.3 + 0.4 = 0.7$.' },
    ],
  },
  {
    id: 'variance',
    title: 'Variance',
    tutorial: `**Variance** measures how far values typically fall from the mean, using squared distance: $$\\text{Var}(X) = E[(X - \\mu)^2]$$ Each value here is equally likely, so the variance is the average of the squares. The **standard deviation** $\\sigma$ is its square root, which puts spread back into the original units.`,
    tryIt: 'Drag the points. Each square is one squared deviation, and the gold square below has the average area. Pull one point far away.',
    viz: {
      view: { x: [-6, 6], y: [-5.6, 7.6] },
      points: varPoints,
      draw(g, s) {
        const { xs, mean, devs, sd } = varStats(s);
        xs.forEach((x, i) => {
          const d = Math.abs(devs[i]);
          if (d > 1e-6) g.rect(Math.min(x, mean), 0, d, d, { color: 'red', fill: 'red', fillAlpha: 0.14, width: 1 });
        });
        g.segment([-5, 0], [5, 0], { color: 'axis', width: 1.5 });
        for (let v = -4; v <= 4; v += 2) g.text([v, -0.5], String(v).replace('-', '−'), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        g.segment([mean, 0], [mean, 7], { color: 'green', width: 2, dash: true });
        g.text([mean, 7.3], `mean = ${fmt(mean)}`, { color: 'ink', size: 13, align: 'center', baseline: 'middle' });
        if (sd > 1e-6) g.rect(mean - sd / 2, -0.95 - sd, sd, sd, { color: 'gold', fill: 'gold', fillAlpha: 0.4, width: 1.5 });
        g.text([mean + sd / 2 + 0.2, -0.95 - sd / 2], `average area = ${fmt(sd * sd)}`, { color: 'ink', size: 13, baseline: 'middle' });
      },
      readout(s) {
        const { mean, variance, sd } = varStats(s);
        return [`$\\mu = ${fmt(mean)}$`, `$\\text{Var}(X) = ${fmt(variance)}$`, `$\\sigma = ${fmt(sd)}$`];
      },
    },
    quiz: [
      { q: 'The values 2, 4 and 6 are equally likely. What is the variance?', options: ['$\\frac{8}{3}$', '$2$', '$4$', '$8$'], answer: 0, explain: 'The mean is 4. The squared deviations are 4, 0 and 4, whose average is $\\frac{8}{3}$.' },
      { q: 'Every value of a data set is multiplied by 3. What happens to the variance?', options: ['It is multiplied by 9', 'It is multiplied by 3', 'It stays the same', 'It is multiplied by 27'], answer: 0, explain: 'Deviations triple, so squared deviations are multiplied by $3^2 = 9$.' },
      { q: 'Every value of a data set has 5 added to it. What happens to the variance?', options: ['It stays the same', 'It increases by 5', 'It increases by 25', 'It doubles'], answer: 0, explain: 'The mean also shifts by 5, so every deviation from the mean is unchanged.' },
    ],
  },
  {
    id: 'binomial-distribution',
    title: 'The Binomial Distribution',
    tutorial: `Run $n$ independent trials, each succeeding with probability $p$. The number of successes has a **binomial distribution**: $$P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}$$ Its mean is $np$ and its variance is $np(1-p)$. The bars are exact probabilities, and the dots are frequencies from simulated runs.`,
    tryIt: 'Click a bar to get its probability, then press the run buttons and watch the dots settle on the bars. Slide p away from 0.5 to skew the shape.',
    viz: {
      view: { x: [-1.5, 31.5], y: [-1.8, 12], lockAspect: false },
      params: {
        n: { label: '$n$', min: 1, max: 30, step: 1, value: 12 },
        p: { label: '$p$', min: 0.05, max: 0.95, step: 0.05, value: 0.5 },
        one: { label: 'Run 1', type: 'button', onClick(s) { binRun(s, 1); } },
        hundred: { label: 'Run 100', type: 'button', onClick(s) { binRun(s, 100); } },
      },
      init(s) {
        s.rand = rng(5);
        s.key = null;
        s.tally = [];
        s.trials = 0;
        s.pick = 6;
      },
      onClick(s, p) {
        const n = binSync(s);
        s.pick = clamp(Math.floor((p.x * (n + 1)) / 30), 0, n);
      },
      draw(g, s) {
        const n = binSync(s);
        const X = (k) => ((k + 0.5) * 30) / (n + 1);
        const bw = (0.8 * 30) / (n + 1);
        const pick = clamp(s.pick, 0, n);
        const pmf = [];
        for (let k = 0; k <= n; k++) pmf.push(binPmf(n, k, s.p));
        const freq = s.trials ? s.tally.map((c) => c / s.trials) : [];
        const top = Math.max(...pmf, ...freq, 0.01);
        const Y = (v) => (v / top) * 10;
        const mx = ((n * s.p + 0.5) * 30) / (n + 1);
        g.segment([mx, 0], [mx, 11], { color: 'green', width: 2, dash: true });
        g.text([mx, 11.45], `mean = ${fmt(n * s.p)}`, { color: 'ink', size: 13, align: 'center', baseline: 'middle' });
        g.segment([0, 0], [30, 0], { color: 'axis', width: 1.5 });
        const every = n > 20 ? 5 : n > 10 ? 2 : 1;
        for (let k = 0; k <= n; k++) {
          const on = k === pick;
          g.rect(X(k) - bw / 2, 0, bw, Y(pmf[k]), { color: on ? 'gold' : 'blue', fill: on ? 'gold' : 'blue', fillAlpha: on ? 0.7 : 0.35, width: 1 });
          if (k % every === 0) g.text([X(k), -0.55], String(k), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          if (freq.length) g.point([X(k), Y(freq[k])], { color: 'orange', size: 4 });
        }
        g.text([X(pick), Y(pmf[pick])], fmt(pmf[pick], 3), { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'bottom', dy: -5 });
        g.text([15, -1.35], 'Number of successes', { color: 'muted', size: 13, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const n = binSync(s);
        const k = clamp(s.pick, 0, n);
        const q = 1 - s.p;
        const lines = [
          `$P(X = ${k}) = \\binom{${n}}{${k}} (${fmt(s.p)})^{${k}} (${fmt(q)})^{${n - k}} = ${fmt(binPmf(n, k, s.p), 4)}$`,
          `$\\mu = ${fmt(n * s.p)},\\; \\sigma = ${fmt(Math.sqrt(n * s.p * q))}$`,
        ];
        lines.push(s.trials ? `Simulated runs: $${s.trials}$` : 'Press a run button to simulate.');
        return lines;
      },
    },
    quiz: [
      { q: 'A fair coin is flipped 4 times. What is the probability of exactly 2 heads?', options: ['$\\frac{3}{8}$', '$\\frac{1}{2}$', '$\\frac{1}{4}$', '$\\frac{1}{16}$'], answer: 0, explain: '$\\binom{4}{2}\\left(\\frac{1}{2}\\right)^4 = \\frac{6}{16} = \\frac{3}{8}$.' },
      { q: 'What is the mean of a binomial distribution with $n = 20$ and $p = 0.3$?', options: ['$6$', '$4.2$', '$14$', '$0.3$'], answer: 0, explain: 'The mean is $np = 20 \\cdot 0.3 = 6$. (The variance is $4.2$.)' },
      { q: 'A player makes 80 percent of free throws. What is the probability of exactly 2 makes in 3 shots?', options: ['$0.384$', '$0.64$', '$0.128$', '$0.512$'], answer: 0, explain: '$\\binom{3}{2}(0.8)^2(0.2) = 3 \\cdot 0.64 \\cdot 0.2 = 0.384$.' },
    ],
  },
  {
    id: 'poisson-distribution',
    title: 'The Poisson Distribution',
    tutorial: `The **Poisson distribution** counts independent events in a fixed span, such as calls per hour, when they arrive at an average rate $\\lambda$: $$P(X = k) = \\frac{e^{-\\lambda}\\lambda^k}{k!}$$ Both its mean and its variance equal $\\lambda$. Unlike a binomial count, there is no fixed number of trials.`,
    tryIt: 'Press New hour to scatter events along the strip and see the count land in the tally. Then raise the rate and watch the shape shift and widen.',
    viz: {
      view: { x: [-1, 21], y: [-1.7, 14.2], lockAspect: false },
      params: {
        lam: { label: '$\\lambda$', min: 1, max: 10, step: 0.5, value: 3 },
        hour: { label: 'New hour', type: 'button', onClick(s) { poisSync(s); poisHour(s); } },
        hundred: { label: 'Run 100 hours', type: 'button', onClick(s) { poisSync(s); poisRun(s, 100); } },
      },
      init(s) {
        s.rand = rng(9);
        s.key = null;
        s.tally = [];
        s.hours = 0;
        s.sum = 0;
        s.events = [];
      },
      draw(g, s) {
        poisSync(s);
        const pmf = [];
        for (let k = 0; k <= 20; k++) pmf.push(poisPmf(s.lam, k));
        const freq = s.tally.slice(0, 21).map((c) => c / s.hours);
        const top = Math.max(...pmf, ...freq, 0.01);
        const Y = (v) => (v / top) * 10;
        g.text([0, 13.5], 'One hour of events', { color: 'muted', size: 13, baseline: 'middle' });
        g.rect(0, 11.6, 20, 1.2, { color: 'faint', width: 1 });
        g.segment([0, 12.2], [20, 12.2], { color: 'faint', width: 1 });
        for (const t of s.events) g.point([t * 20, 12.2], { color: 'blue', size: 5 });
        g.text([20, 13.5], `${s.events.length} events`, { color: 'ink', size: 13, bold: true, align: 'right', baseline: 'middle' });
        g.segment([-0.6, 0], [20.6, 0], { color: 'axis', width: 1.5 });
        for (let k = 0; k <= 20; k++) {
          g.rect(k - 0.36, 0, 0.72, Y(pmf[k]), { color: 'blue', fill: 'blue', fillAlpha: 0.35, width: 1 });
          if (k % 2 === 0) g.text([k, -0.55], String(k), { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          if (pmf[k] >= 0.08) g.text([k, Y(pmf[k])], fmt(pmf[k]), { color: 'ink', size: 11, align: 'center', baseline: 'bottom', dy: -3 });
          g.point([k, Y(freq[k])], { color: 'orange', size: 3.5, alpha: 0.85 });
        }
        g.text([10, -1.35], 'Events in an hour', { color: 'muted', size: 13, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        poisSync(s);
        return [`$\\lambda = ${fmt(s.lam)}$`, `Hours: $${s.hours}$`, `Average count: $${fmt(s.sum / s.hours)}$`];
      },
    },
    quiz: [
      { q: 'A Poisson variable has $\\lambda = 3$. About how large is $P(X = 0)$?', options: ['About $0.05$', 'About $0.15$', 'About $0.37$', 'Exactly $0$'], answer: 0, explain: '$P(X = 0) = e^{-3} \\approx 0.05$.' },
      { q: 'What are the mean and variance of a Poisson distribution with rate $\\lambda$?', options: ['Both equal $\\lambda$', 'Mean $\\lambda$, variance $\\lambda^2$', 'Mean $\\lambda$, variance $\\sqrt{\\lambda}$', 'Both equal $1/\\lambda$'], answer: 0, explain: 'A defining property of the Poisson distribution is that mean and variance are both $\\lambda$.' },
      { q: 'A help desk receives an average of 2 calls per minute. What is the approximate probability of exactly 2 calls in a given minute?', options: ['$2e^{-2} \\approx 0.27$', '$e^{-2} \\approx 0.14$', '$2e^{-1} \\approx 0.74$', '$\\frac{1}{2}$'], answer: 0, explain: '$P(X = 2) = \\frac{e^{-2} 2^2}{2!} = 2e^{-2} \\approx 0.27$.' },
    ],
  },
];
