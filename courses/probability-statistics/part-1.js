import { clamp, fmt, choose, factorial } from '../../src/viz/mathutil.js';

// ---- lesson helpers ----------------------------------------------------------

const inDiceEvent = (s, a, b) => {
  if (s.event === 'sum') return a + b === s.k;
  if (s.event === 'atleast') return a + b >= s.k;
  if (s.event === 'doubles') return a === b;
  if (s.event === 'even') return a % 2 === 0;
  return s.cells.has(`${a},${b}`);
};

// Area shared by two circles of radius r1 and r2 whose centers are d apart.
const lensArea = (r1, r2, d) => {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  const a = r1 * r1 * Math.acos(clamp((d * d + r1 * r1 - r2 * r2) / (2 * d * r1), -1, 1));
  const b = r2 * r2 * Math.acos(clamp((d * d + r2 * r2 - r1 * r1) / (2 * d * r2), -1, 1));
  const c = 0.5 * Math.sqrt(Math.max(0, (-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2)));
  return a + b - c;
};

// Outline of the overlap of two circles, as a convex polygon.
const lensOutline = (c1, r1, c2, r2) => {
  const pts = [];
  const N = 200;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const ax = c1.x + r1 * Math.cos(t);
    const ay = c1.y + r1 * Math.sin(t);
    if (Math.hypot(ax - c2.x, ay - c2.y) <= r2) pts.push([ax, ay]);
    const bx = c2.x + r2 * Math.cos(t);
    const by = c2.y + r2 * Math.sin(t);
    if (Math.hypot(bx - c1.x, by - c1.y) <= r1) pts.push([bx, by]);
  }
  if (pts.length < 3) return null;
  const cx = pts.reduce((v, p) => v + p[0], 0) / pts.length;
  const cy = pts.reduce((v, p) => v + p[1], 0) / pts.length;
  return pts.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
};

const fitCircles = (s) => {
  s.A.x = clamp(s.A.x, s.rA, 10 - s.rA);
  s.A.y = clamp(s.A.y, s.rA, 7 - s.rA);
  s.B.x = clamp(s.B.x, s.rB, 10 - s.rB);
  s.B.y = clamp(s.B.y, s.rB, 7 - s.rB);
};

const vennProbs = (s) => {
  const area = 70;
  const pA = (Math.PI * s.rA * s.rA) / area;
  const pB = (Math.PI * s.rB * s.rB) / area;
  const both = lensArea(s.rA, s.rB, Math.hypot(s.A.x - s.B.x, s.A.y - s.B.y)) / area;
  return { pA, pB, both, either: pA + pB - both };
};

const condParts = (s) => {
  const a = s.A.x;
  const x0 = s.P.x;
  const x1 = Math.min(s.Q.x, a);
  const w = Math.max(0, x1 - x0);
  const h = s.Q.y - s.P.y;
  return {
    pA: a / 10,
    pB: ((s.Q.x - s.P.x) * h) / 100,
    both: (w * h) / 100,
    x0: Math.min(x0, a),
    x1: Math.max(x1, Math.min(x0, a)),
    a,
  };
};

const indepParts = (s) => {
  const a = s.A.x;
  const u = s.U.y;
  const v = s.V.y;
  const atA = u + ((v - u) * a) / 10;
  const pA = a / 10;
  const pB = (u + v) / 20;
  const both = ((u + atA) / 2) * a / 100;
  return { a, u, v, atA, pA, pB, both, pBgivenA: both / pA };
};

const bayesParts = (s) => {
  const sick = s.prev;
  const tp = sick * s.sens;
  const fp = (1 - sick) * (1 - s.spec);
  return { sick, tp, fp, ppv: tp / (tp + fp) };
};

const LETTERS = 'ABCDE';
const combos = (n, r) => {
  const out = [];
  const rec = (start, cur) => {
    if (cur.length === r) { out.push(cur.slice()); return; }
    for (let i = start; i < n; i++) { cur.push(i); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
};
const perms = (arr) => (arr.length <= 1
  ? [arr]
  : arr.flatMap((v, i) => perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [v, ...p])));

// ---- lessons -----------------------------------------------------------------

export default [
  {
    id: 'sample-spaces-events',
    title: 'Sample Spaces and Events',
    tutorial: `A **sample space** is the set of all possible outcomes, and an **event** is any subset of it. When every outcome is equally likely, an event's probability is the share of outcomes it contains: $$P(A) = \\frac{|A|}{|S|}$$ Two dice give 36 equally likely ordered pairs.`,
    tryIt: 'Move the sum slider and count the highlighted cells. Then click cells to build your own event of probability exactly 1/4.',
    viz: {
      view: { x: [-1.5, 9.5], y: [-0.6, 8.2] },
      params: {
        event: { label: 'Event', type: 'select', value: 'sum', options: { sum: 'Sum is k', atleast: 'Sum at least k', doubles: 'Doubles', even: 'First die even', custom: 'Custom' } },
        k: { label: '$k$', min: 2, max: 12, step: 1, value: 7, visible: (s) => s.event === 'sum' || s.event === 'atleast' },
      },
      init(s) { s.cells = new Set(); },
      onClick(s, p) {
        const a = Math.floor(p.x);
        const b = Math.floor(p.y);
        if (a < 1 || a > 6 || b < 1 || b > 6) return;
        if (s.event !== 'custom') {
          const copy = new Set();
          for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (inDiceEvent(s, i, j)) copy.add(`${i},${j}`);
          s.cells = copy;
          s.event = 'custom';
        }
        const key = `${a},${b}`;
        if (s.cells.has(key)) s.cells.delete(key); else s.cells.add(key);
      },
      draw(g, s) {
        for (let a = 1; a <= 6; a++) {
          for (let b = 1; b <= 6; b++) {
            const on = inDiceEvent(s, a, b);
            g.rect(a, b, 1, 1, on ? { color: 'blue', fill: 'blue', fillAlpha: 0.32, width: 1.5 } : { color: 'faint', width: 1 });
            g.text([a + 0.5, b + 0.5], String(a + b), { color: on ? 'ink' : 'muted', size: 14, bold: on, align: 'center', baseline: 'middle', halo: false });
          }
          g.text([a + 0.5, 0.62], String(a), { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
          g.text([0.62, a + 0.5], String(a), { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
        }
        g.text([4, 0.1], 'First die', { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
        g.text([0.4, 7.45], 'Second die', { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        let n = 0;
        for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (inDiceEvent(s, a, b)) n++;
        return [`$|S| = 36$`, `$|A| = ${n}$`, `$P(A) = \\frac{${n}}{36} \\approx ${fmt(n / 36, 3)}$`];
      },
    },
    quiz: [
      { q: 'Two fair dice are rolled. How many outcomes give a sum of 8?', options: ['5', '6', '4', '7'], answer: 0, explain: 'The ordered pairs are (2,6), (3,5), (4,4), (5,3) and (6,2), which makes 5.' },
      { q: 'A coin is flipped 3 times. How many outcomes are in the sample space?', options: ['8', '6', '3', '9'], answer: 0, explain: 'Each flip has 2 results, so there are $2 \\cdot 2 \\cdot 2 = 8$ ordered outcomes.' },
      { q: 'Two fair dice are rolled. What is the probability that the sum is at least 11?', options: ['$\\frac{1}{12}$', '$\\frac{1}{18}$', '$\\frac{1}{6}$', '$\\frac{1}{36}$'], answer: 0, explain: 'Sum 11 has 2 outcomes and sum 12 has 1, so $\\frac{3}{36} = \\frac{1}{12}$.' },
    ],
  },
  {
    id: 'addition-rule',
    title: 'The Addition Rule',
    tutorial: `To find the chance of $A$ **or** $B$, add their probabilities, then remove the overlap, because adding counted it twice. $$P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$$ Here the rectangle is the whole sample space and each probability is an area. Events that cannot overlap simply add.`,
    tryIt: 'Drag the circles apart until the overlap is gone. The two bars become equal, and the rule loses its last term.',
    viz: {
      view: { x: [-1, 15.8], y: [-1.5, 8] },
      params: {
        rA: { label: 'Radius of $A$', min: 1, max: 3, step: 0.1, value: 2.3 },
        rB: { label: 'Radius of $B$', min: 1, max: 3, step: 0.1, value: 1.9 },
      },
      points: {
        A: { x: 3.5, y: 3.6, color: 'blue', labelDir: [-18, 0], constrain: (p, s) => [clamp(p.x, s.rA, 10 - s.rA), clamp(p.y, s.rA, 7 - s.rA)] },
        B: { x: 6.4, y: 3.6, color: 'red', labelDir: [18, 0], constrain: (p, s) => [clamp(p.x, s.rB, 10 - s.rB), clamp(p.y, s.rB, 7 - s.rB)] },
      },
      draw(g, s) {
        fitCircles(s);
        const { pA, pB, both, either } = vennProbs(s);
        g.rect(0, 0, 10, 7, { color: 'muted', width: 1.5 });
        g.text([0.2, 6.6], 'S', { color: 'muted', size: 16, baseline: 'middle', math: true });
        g.circle(s.A, s.rA, { color: 'blue', fill: 'blue', fillAlpha: 0.2 });
        g.circle(s.B, s.rB, { color: 'red', fill: 'red', fillAlpha: 0.2 });
        const lens = lensOutline(s.A, s.rA, s.B, s.rB);
        if (lens) g.polygon(lens, { color: 'purple', fill: 'purple', fillAlpha: 0.4, stroke: false });

        // Bars: the naive sum counts the overlap twice, the union does not.
        const H = 7;
        const bw = 1.2;
        const x1 = 11.4;
        const x2 = 13.6;
        g.segment([10.9, 0], [15.3, 0], { color: 'axis', width: 1.5 });
        g.rect(x1, 0, bw, pA * H, { color: 'blue', fill: 'blue', fillAlpha: 0.45, width: 1 });
        g.rect(x1, pA * H, bw, pB * H, { color: 'red', fill: 'red', fillAlpha: 0.45, width: 1 });
        if (both > 0.001) g.rect(x1, (pA + pB - both) * H, bw, both * H, { color: 'purple', fill: 'purple', fillAlpha: 0.7, width: 1 });
        g.rect(x2, 0, bw, either * H, { color: 'teal', fill: 'teal', fillAlpha: 0.45, width: 1 });
        g.text([x1 + bw / 2, (pA + pB) * H], fmt(pA + pB), { color: 'ink', size: 13, align: 'center', baseline: 'bottom', dy: -4 });
        g.text([x2 + bw / 2, either * H], fmt(either), { color: 'ink', size: 13, align: 'center', baseline: 'bottom', dy: -4 });
        g.text([x1 + bw / 2, -0.3], 'P(A)+P(B)', { color: 'muted', size: 12, align: 'center', baseline: 'top' });
        g.text([x2 + bw / 2, -0.3], 'P(A or B)', { color: 'muted', size: 12, align: 'center', baseline: 'top' });
        if (both > 0.015) g.text([x1 + bw / 2, (pA + pB - both / 2) * H], 'twice', { color: 'ink', size: 11, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        fitCircles(s);
        const { pA, pB, both, either } = vennProbs(s);
        return [
          `$P(A) = ${fmt(pA)},\\; P(B) = ${fmt(pB)}$`,
          `$P(A \\cap B) = ${fmt(both)}$`,
          `$P(A \\cup B) = ${fmt(pA)} + ${fmt(pB)} - ${fmt(both)} = ${fmt(either)}$`,
        ];
      },
    },
    quiz: [
      { q: 'If $P(A) = 0.5$, $P(B) = 0.4$ and $P(A \\cap B) = 0.2$, what is $P(A \\cup B)$?', options: ['$0.7$', '$0.9$', '$0.3$', '$0.2$'], answer: 0, explain: '$0.5 + 0.4 - 0.2 = 0.7$. Without subtracting, the overlap is counted twice.' },
      { q: 'One card is drawn from a standard 52-card deck. What is the probability it is a heart or a king?', options: ['$\\frac{4}{13}$', '$\\frac{17}{52}$', '$\\frac{1}{13}$', '$\\frac{1}{4}$'], answer: 0, explain: '$\\frac{13}{52} + \\frac{4}{52} - \\frac{1}{52} = \\frac{16}{52} = \\frac{4}{13}$. The king of hearts must be subtracted once.' },
      { q: 'Events $A$ and $B$ cannot happen together. $P(A) = 0.3$ and $P(B) = 0.5$. What is $P(A \\cup B)$?', options: ['$0.8$', '$0.15$', '$0.65$', '$0.3$'], answer: 0, explain: 'When the events cannot overlap, $P(A \\cap B) = 0$, so the probabilities simply add: $0.3 + 0.5 = 0.8$.' },
    ],
  },
  {
    id: 'conditional-probability',
    title: 'Conditional Probability',
    tutorial: `The probability of $B$ **given** $A$ asks how likely $B$ is once we know $A$ happened. Knowing $A$ throws away everything outside it, and $A$ becomes the new sample space: $$P(B \\mid A) = \\frac{P(A \\cap B)}{P(A)}$$ Only the part of $B$ inside $A$ survives, and it is rescaled by the size of $A$.`,
    tryIt: 'Drag the edge of A and the corners of B. Watch how P(B | A) on the right differs from P(B) on the left.',
    viz: {
      view: { x: [-1, 24], y: [-2.4, 12] },
      points: {
        A: { x: 6, y: 0, color: 'blue', labelDir: [10, 20], snap: 0.5, constrain: (p) => [clamp(p.x, 1, 10), 0] },
        P: { x: 3, y: 2.5, color: 'red', label: false, snap: 0.5, constrain: (p, s) => [clamp(p.x, 0, s.Q.x - 1), clamp(p.y, 0, s.Q.y - 1)] },
        Q: { x: 9, y: 8, color: 'red', label: false, snap: 0.5, constrain: (p, s) => [clamp(p.x, s.P.x + 1, 10), clamp(p.y, s.P.y + 1, 10)] },
      },
      draw(g, s) {
        const { pA, pB, both, x0, x1, a } = condParts(s);
        const py = s.P.y;
        const qy = s.Q.y;
        // Left panel: the full sample space.
        g.rect(0, 0, 10, 10, { color: 'muted', width: 1.5 });
        g.rect(0, 0, a, 10, { color: 'blue', fill: 'blue', fillAlpha: 0.14, stroke: false });
        g.segment([a, 0], [a, 10], { color: 'blue', width: 2, dash: true });
        g.rect(s.P.x, py, s.Q.x - s.P.x, qy - py, { color: 'red', fill: 'red', fillAlpha: 0.2 });
        if (x1 > x0) g.rect(x0, py, x1 - x0, qy - py, { color: 'purple', fill: 'purple', fillAlpha: 0.4, stroke: false });
        g.text([a / 2, 9.4], 'A', { color: 'blue', size: 18, math: true, align: 'center', baseline: 'middle' });
        g.text([s.Q.x - 0.5, qy - 0.5], 'B', { color: 'red', size: 18, math: true, align: 'center', baseline: 'middle' });
        g.text([5, 10.8], 'All outcomes', { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
        g.text([5, -1.4], `P(B) = ${fmt(pB)}`, { color: 'ink', size: 15, align: 'center', baseline: 'middle' });

        // Right panel: only A, stretched to fill the square.
        const left = 13;
        const scale = 10 / a;
        g.rect(left, 0, 10, 10, { color: 'blue', fill: 'blue', fillAlpha: 0.14, width: 1.5 });
        if (x1 > x0) {
          const w = (x1 - x0) * scale;
          g.rect(left + x0 * scale, py, w, qy - py, { color: 'purple', fill: 'purple', fillAlpha: 0.4, width: 1.5 });
        }
        g.text([left + 5, 10.8], 'Only A, stretched to fill', { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
        g.text([left + 5, -1.4], `P(B | A) = ${fmt(both / pA)}`, { color: 'ink', size: 15, align: 'center', baseline: 'middle' });
        g.arrow([10.6, 5], [12.4, 5], { color: 'muted', width: 2 });
      },
      readout(s) {
        const { pA, pB, both } = condParts(s);
        return [
          `$P(A) = ${fmt(pA)},\\; P(A \\cap B) = ${fmt(both)}$`,
          `$P(B \\mid A) = \\frac{${fmt(both)}}{${fmt(pA)}} = ${fmt(both / pA)}$`,
          `$P(B) = ${fmt(pB)}$`,
        ];
      },
    },
    quiz: [
      { q: 'If $P(A) = 0.5$ and $P(A \\cap B) = 0.2$, what is $P(B \\mid A)$?', options: ['$0.4$', '$0.1$', '$0.3$', '$0.7$'], answer: 0, explain: '$\\frac{0.2}{0.5} = 0.4$.' },
      { q: 'A fair die is rolled and you learn the result is even. What is the probability it is a 6?', options: ['$\\frac{1}{3}$', '$\\frac{1}{6}$', '$\\frac{1}{2}$', '$\\frac{2}{3}$'], answer: 0, explain: 'The new sample space is {2, 4, 6}, and only one of those three outcomes is 6.' },
      { q: 'A card is drawn from a standard deck, and you learn it is a face card (jack, queen or king). What is the probability it is a king?', options: ['$\\frac{1}{3}$', '$\\frac{1}{13}$', '$\\frac{1}{4}$', '$\\frac{3}{13}$'], answer: 0, explain: 'There are 12 face cards and 4 of them are kings, so $\\frac{4}{12} = \\frac{1}{3}$.' },
    ],
  },
  {
    id: 'independence',
    title: 'Independence',
    tutorial: `Events are **independent** if knowing one tells you nothing about the other, so $P(B \\mid A) = P(B)$. Equivalently, the probabilities multiply: $$P(A \\cap B) = P(A)\\,P(B)$$ In the picture, $B$ is the area under the line. It is independent of $A$ when the line is flat. Tilt the line and $A$ changes the odds of $B$.`,
    tryIt: 'Drag U and V to tilt the line, and move A. The two bars match only when the line is exactly level.',
    viz: {
      view: { x: [-1, 17], y: [-2.2, 11.2] },
      points: {
        A: { x: 5, y: 0, color: 'blue', labelDir: [10, 20], snap: 0.5, constrain: (p) => [clamp(p.x, 1, 9), 0] },
        U: { x: 0, y: 7, color: 'red', labelDir: [-16, 0], snap: 0.5, constrain: (p) => [0, clamp(p.y, 1, 9)] },
        V: { x: 10, y: 3, color: 'red', labelDir: [14, 0], snap: 0.5, constrain: (p) => [10, clamp(p.y, 1, 9)] },
      },
      draw(g, s) {
        const { a, u, v, atA, pA, pB, both, pBgivenA } = indepParts(s);
        g.rect(0, 0, 10, 10, { color: 'muted', width: 1.5 });
        g.rect(0, 0, a, 10, { color: 'blue', fill: 'blue', fillAlpha: 0.14, stroke: false });
        g.polygon([[0, 0], [10, 0], [10, v], [0, u]], { color: 'red', fill: 'red', fillAlpha: 0.18, stroke: false });
        g.polygon([[0, 0], [a, 0], [a, atA], [0, u]], { color: 'purple', fill: 'purple', fillAlpha: 0.38, stroke: false });
        g.segment([0, u], [10, v], { color: 'red', width: 2.5 });
        g.segment([a, 0], [a, 10], { color: 'blue', width: 2, dash: true });
        g.text([a / 2, 9.4], 'A', { color: 'blue', size: 18, math: true, align: 'center', baseline: 'middle' });
        g.text([(a + 10) / 2, Math.min(u, v) / 2 + 0.2], 'B', { color: 'red', size: 18, math: true, align: 'center', baseline: 'middle' });

        const H = 10;
        const bw = 1.4;
        const x1 = 12;
        const x2 = 14.6;
        g.segment([11.5, 0], [16.5, 0], { color: 'axis', width: 1.5 });
        g.rect(x1, 0, bw, pBgivenA * H, { color: 'purple', fill: 'purple', fillAlpha: 0.45, width: 1 });
        g.rect(x2, 0, bw, pB * H, { color: 'red', fill: 'red', fillAlpha: 0.45, width: 1 });
        g.text([x1 + bw / 2, pBgivenA * H], fmt(pBgivenA), { color: 'ink', size: 13, align: 'center', baseline: 'bottom', dy: -4 });
        g.text([x2 + bw / 2, pB * H], fmt(pB), { color: 'ink', size: 13, align: 'center', baseline: 'bottom', dy: -4 });
        g.text([x1 + bw / 2, -0.4], 'P(B | A)', { color: 'muted', size: 12, align: 'center', baseline: 'top' });
        g.text([x2 + bw / 2, -0.4], 'P(B)', { color: 'muted', size: 12, align: 'center', baseline: 'top' });
        const indep = Math.abs(both - pA * pB) < 1e-9;
        g.text([5, -1.5], indep ? 'Independent' : 'Dependent', { color: indep ? 'green' : 'ink', size: 15, bold: true, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const { pA, pB, both, pBgivenA } = indepParts(s);
        return [
          `$P(A) \\cdot P(B) = ${fmt(pA)} \\cdot ${fmt(pB)} = ${fmt(pA * pB, 3)}$`,
          `$P(A \\cap B) = ${fmt(both, 3)}$`,
          `$P(B \\mid A) = ${fmt(pBgivenA)},\\; P(B) = ${fmt(pB)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Events $A$ and $B$ are independent with $P(A) = 0.6$ and $P(B) = 0.5$. What is $P(A \\cap B)$?', options: ['$0.3$', '$1.1$', '$0.8$', '$0.1$'], answer: 0, explain: 'For independent events the probabilities multiply: $0.6 \\cdot 0.5 = 0.3$.' },
      { q: 'A fair coin is flipped 4 times. What is the probability of 4 heads?', options: ['$\\frac{1}{16}$', '$\\frac{1}{8}$', '$\\frac{1}{4}$', '$\\frac{1}{2}$'], answer: 0, explain: 'The flips are independent, so $\\left(\\frac{1}{2}\\right)^4 = \\frac{1}{16}$.' },
      { q: 'Suppose $P(A) = 0.3$, $P(B) = 0.4$ and $P(A \\cap B) = 0.2$. Are $A$ and $B$ independent?', options: ['No, since $0.3 \\cdot 0.4 = 0.12 \\ne 0.2$', 'Yes, since all the probabilities are positive', 'Yes, since $0.3 + 0.4 < 1$', 'No, since independent events never overlap'], answer: 0, explain: 'Independence requires $P(A \\cap B) = P(A)\\,P(B)$. Here $0.12 \\ne 0.2$. Independent events usually do overlap; it is disjoint events that never do.' },
    ],
  },
  {
    id: 'bayes-theorem',
    title: "Bayes' Theorem",
    tutorial: `**Bayes' theorem** turns $P(\\text{test}\\mid\\text{sick})$ into $P(\\text{sick}\\mid\\text{test})$. $$P(S \\mid +) = \\frac{P(+\\mid S)\\,P(S)}{P(+)}$$ Below, area is probability. Width is how common the disease is, and the two shaded tops are everyone who tests positive. Only the sick share of that total counts. A rare disease gives few true positives, so false alarms dominate.`,
    tryIt: 'Lower the prevalence and watch the sick share of positive tests collapse, even though the test itself did not change.',
    viz: {
      view: { x: [-1, 17], y: [-2, 11.5] },
      params: {
        prev: { label: 'Prevalence', min: 0.01, max: 0.5, step: 0.01, value: 0.1 },
        sens: { label: 'Sensitivity', min: 0.5, max: 1, step: 0.01, value: 0.9 },
        spec: { label: 'Specificity', min: 0.5, max: 1, step: 0.01, value: 0.9 },
      },
      draw(g, s) {
        const { sick, tp, fp, ppv } = bayesParts(s);
        const w = sick * 10;
        const h1 = s.sens * 10;
        const h2 = (1 - s.spec) * 10;
        g.rect(0, 0, 10, 10, { color: 'muted', width: 1.5 });
        // Positive tests sit at the top of each column.
        g.rect(0, 10 - h1, w, h1, { color: 'red', fill: 'red', fillAlpha: 0.55, width: 1 });
        g.rect(w, 10 - h2, 10 - w, h2, { color: 'orange', fill: 'orange', fillAlpha: 0.5, width: 1 });
        g.segment([w, 0], [w, 10], { color: 'ink', width: 2 });
        g.text([w / 2, 10.5], 'Sick', { color: 'ink', size: 13, align: 'center', baseline: 'middle' });
        g.text([w + (10 - w) / 2, 10.5], 'Healthy', { color: 'ink', size: 13, align: 'center', baseline: 'middle' });
        if (h1 > 1.5 && w > 1.2) g.text([w / 2, 10 - h1 / 2], 'true +', { color: 'ink', size: 12, align: 'center', baseline: 'middle' });
        if (h2 > 1 && 10 - w > 2) g.text([w + (10 - w) / 2, 10 - h2 / 2], 'false +', { color: 'ink', size: 12, align: 'center', baseline: 'middle' });
        g.text([w + (10 - w) / 2, (10 - h2) / 2], 'tested negative', { color: 'muted', size: 12, align: 'center', baseline: 'middle' });

        // All positives rescaled to a single bar: the share is the answer.
        const x = 12.4;
        const bw = 2.6;
        const split = ppv * 10;
        g.rect(x, 0, bw, split, { color: 'red', fill: 'red', fillAlpha: 0.55, width: 1 });
        g.rect(x, split, bw, 10 - split, { color: 'orange', fill: 'orange', fillAlpha: 0.5, width: 1 });
        g.text([x + bw / 2, 10.5], 'All positive tests', { color: 'ink', size: 13, align: 'center', baseline: 'middle' });
        if (split > 1.2) g.text([x + bw / 2, split / 2], 'sick', { color: 'ink', size: 12, align: 'center', baseline: 'middle' });
        if (10 - split > 1.2) g.text([x + bw / 2, split + (10 - split) / 2], 'healthy', { color: 'ink', size: 12, align: 'center', baseline: 'middle' });
        g.text([x + bw / 2, -0.75], `P(sick | +) = ${fmt(ppv * 100, 1)}%`, { color: 'ink', size: 14, bold: true, align: 'center', baseline: 'middle' });
        g.text([5, -0.75], `Of those tested, ${fmt((tp + fp) * 100, 1)}% test positive`, { color: 'muted', size: 13, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const { tp, fp, ppv } = bayesParts(s);
        const round1k = (v) => fmt(v * 1000, 1);
        return [
          `Per 1000 people: $${round1k(tp)}$ true $+$, $${round1k(fp)}$ false $+$`,
          `$P(S \\mid +) = \\frac{${fmt(tp, 4)}}{${fmt(tp + fp, 4)}} = ${fmt(ppv, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A disease affects 1 percent of people. A test catches 90 percent of the sick and wrongly flags 10 percent of the healthy. If you test positive, about how likely are you to be sick?', options: ['About 8 percent', 'About 90 percent', 'About 50 percent', 'About 1 percent'], answer: 0, explain: '$\\frac{0.01 \\cdot 0.9}{0.01 \\cdot 0.9 + 0.99 \\cdot 0.1} = \\frac{0.009}{0.108} \\approx 0.083$.' },
      { q: 'In a group of 1000 people, 100 have a disease. A test catches 90 percent of the sick and wrongly flags 10 percent of the healthy. Among those who test positive, what fraction are sick?', options: ['$\\frac{1}{2}$', '$\\frac{9}{10}$', '$\\frac{1}{10}$', '$\\frac{9}{100}$'], answer: 0, explain: 'True positives: $90$. False positives: $0.1 \\cdot 900 = 90$. So $\\frac{90}{90 + 90} = \\frac{1}{2}$.' },
      { q: 'Given $P(B \\mid A) = 0.5$, $P(A) = 0.2$ and $P(B) = 0.4$, what is $P(A \\mid B)$?', options: ['$0.25$', '$0.5$', '$0.04$', '$0.1$'], answer: 0, explain: '$\\frac{0.5 \\cdot 0.2}{0.4} = \\frac{0.1}{0.4} = 0.25$.' },
    ],
  },
  {
    id: 'permutations-combinations',
    title: 'Permutations and Combinations',
    tutorial: `A **permutation** is an ordered selection. A **combination** ignores order. Every group of $r$ items can be ordered in $r!$ ways, so combinations are permutations divided by $r!$: $$\\binom{n}{r} = \\frac{n!}{r!\\,(n-r)!}$$ Each row below is one combination, and its tiles are the permutations of it.`,
    tryIt: 'Change n and r, then tick "Ignore order". Each row collapses to a single tile, and the tile count falls by a factor of r!.',
    viz: {
      view: { x: [-2.5, 16], y: [-0.5, 11.4] },
      params: {
        n: { label: '$n$ items', min: 3, max: 5, step: 1, value: 4 },
        r: { label: '$r$ chosen', min: 1, max: 3, step: 1, value: 2 },
        merge: { label: 'Ignore order', type: 'toggle', value: false },
      },
      init(s) { s.pick = -1; },
      onClick(s, p) {
        const rows = combos(Math.round(s.n), Math.round(s.r)).length;
        const row = Math.floor(10.9 - p.y);
        s.pick = row >= 0 && row < rows ? row : -1;
      },
      draw(g, s) {
        const n = Math.round(s.n);
        const r = Math.round(s.r);
        const groups = combos(n, r);
        const cols = factorial(r);
        const tw = 2.1;
        const th = 0.82;
        const x0 = (13.5 - cols * tw) / 2;
        const picked = s.pick >= 0 && s.pick < groups.length ? s.pick : -1;
        groups.forEach((group, i) => {
          const y = 10.1 - i;
          const label = `{${group.map((v) => LETTERS[v]).join(', ')}}`;
          g.text([x0 - 0.25, y + th / 2], label, { color: 'muted', size: 13, align: 'right', baseline: 'middle' });
          perms(group).forEach((order, j) => {
            const x = x0 + j * tw;
            const keep = !s.merge || j === 0;
            const fill = picked === i ? 'gold' : keep ? 'blue' : 'faint';
            g.rect(x + 0.05, y, tw - 0.1, th, { color: fill, fill, fillAlpha: keep ? 0.32 : 0.12, width: 1 });
            g.text([x + tw / 2, y + th / 2], order.map((v) => LETTERS[v]).join(''), { color: keep ? 'ink' : 'faint', size: 14, bold: keep, align: 'center', baseline: 'middle', halo: false });
          });
        });
      },
      readout(s) {
        const n = Math.round(s.n);
        const r = Math.round(s.r);
        const P = factorial(n) / factorial(n - r);
        const C = choose(n, r);
        return [
          `$P(${n},${r}) = ${P}$ ordered`,
          `$\\binom{${n}}{${r}} = ${C}$ unordered`,
          `$${P} = ${C} \\cdot ${r}!$`,
        ];
      },
    },
    quiz: [
      { q: 'A club of 5 people chooses a president, a vice president and a treasurer. In how many ways can this be done?', options: ['60', '10', '125', '20'], answer: 0, explain: 'The roles differ, so order matters: $5 \\cdot 4 \\cdot 3 = 60$.' },
      { q: 'How many ways can a team of 2 be chosen from 6 people?', options: ['15', '30', '12', '36'], answer: 0, explain: '$\\binom{6}{2} = \\frac{6 \\cdot 5}{2} = 15$. Order does not matter for a team.' },
      { q: 'If $P(7,3) = 210$, what is $\\binom{7}{3}$?', options: ['35', '70', '210', '30'], answer: 0, explain: 'Each combination of 3 appears in $3! = 6$ orders, so $\\binom{7}{3} = \\frac{210}{6} = 35$.' },
    ],
  },
];
