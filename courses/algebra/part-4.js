import { clamp, fmt } from '../../src/viz/mathutil.js';

const minus = (v) => fmt(v).replace('-', '−');
const paren = (v) => (v < 0 ? `(${fmt(v)})` : fmt(v));
const shiftTex = (v) => (Math.abs(v) < 1e-9 ? 'x' : v > 0 ? `x - ${fmt(v)}` : `x + ${fmt(-v)}`);

const RULE_X0 = -1.5;
const RULE_SCALE = 5;
const rulePos = (v) => RULE_X0 + RULE_SCALE * Math.log10(v);

export default [
  {
    id: 'discriminant',
    title: 'The Discriminant',
    tutorial: `The quantity $b^2 - 4ac$ sits under the square root in the quadratic formula, so it is called the **discriminant**. If it is positive there are two real roots. If it is zero, the parabola just touches the axis and there is one root. If it is negative, the parabola misses the axis and there are no real roots.`,
    tryIt: 'Drag the point on the $y$ axis up slowly. Watch the gauge cross zero at the exact moment the two roots merge and vanish.',
    viz: {
      view: { x: [-10, 10], y: [-10, 12], lockAspect: false },
      params: {
        a: { label: '$a$', min: 0.75, max: 2, step: 0.25, value: 1 },
        b: { label: '$b$', min: -3, max: 3, step: 0.5, value: 2 },
      },
      points: {
        C: { x: 0, y: -3, color: 'red', label: 'c', labelDir: [10, -12], snap: 0.5, constrain: (p) => [0, clamp(p.y, -6, 8)] },
      },
      draw(g, s) {
        const a = s.a;
        const b = s.b;
        const c = s.C.y;
        const D = b * b - 4 * a * c;
        g.grid({ step: 2 });
        g.axes({ xStep: 2, yStep: 2, xLabel: 'x', yLabel: 'y' });
        g.rect(7.4, -9.8, 2.5, 21.6, { fill: 'bg', fillAlpha: 1, stroke: false });
        g.plot((x) => a * x * x + b * x + c, { color: 'blue', width: 3, to: 7.2 });
        if (D > 1e-9) {
          const root = Math.sqrt(D);
          g.point([(-b - root) / (2 * a), 0], { color: 'green', size: 6 });
          g.point([(-b + root) / (2 * a), 0], { color: 'green', size: 6 });
        } else if (Math.abs(D) <= 1e-9) {
          g.point([-b / (2 * a), 0], { color: 'gold', size: 7 });
        }
        const yOf = (d) => 1 + (clamp(d, -64, 64) * 9) / 64;
        g.rect(8, 1, 1.4, 9, { color: 'green', fill: true, stroke: false, fillAlpha: 0.25 });
        g.rect(8, -8, 1.4, 9, { color: 'red', fill: true, stroke: false, fillAlpha: 0.25 });
        g.rect(8, -8, 1.4, 18, { color: 'ink', width: 1.5 });
        g.segment([7.9, 1], [9.5, 1], { color: 'gold', width: 3 });
        g.text([8.7, 10.6], 'D', { color: 'ink', size: 16, align: 'center', baseline: 'middle', bold: true, math: true });
        g.text([8.7, 8.8], '2 roots', { color: 'green', size: 12, align: 'center', baseline: 'middle', bold: true });
        g.text([8.7, -6.8], 'none', { color: 'red', size: 12, align: 'center', baseline: 'middle', bold: true });
        g.text([8.7, 1.8], '1 root', { color: 'gold', size: 12, align: 'center', baseline: 'middle', bold: true });
        const my = yOf(D);
        g.arrow([7.3, my], [8, my], { color: 'ink', width: 3 });
        g.text([7.2, my], fmt(D), { color: 'ink', size: 14, align: 'right', baseline: 'middle', bold: true });
      },
      readout(s) {
        const a = s.a;
        const b = s.b;
        const c = s.C.y;
        const D = b * b - 4 * a * c;
        const lines = [`$b^2 - 4ac = ${paren(b)}^2 - 4(${fmt(a)})(${fmt(c)}) = ${fmt(D)}$`];
        if (D > 1e-9) {
          const root = Math.sqrt(D);
          lines.push(`Two real roots: $x = ${fmt((-b - root) / (2 * a))}$ and $x = ${fmt((-b + root) / (2 * a))}$`);
        } else if (Math.abs(D) <= 1e-9) {
          lines.push(`One real root: $x = ${fmt(-b / (2 * a))}$`);
        } else {
          lines.push('No real roots.');
        }
        return lines;
      },
    },
    quiz: [
      { q: 'How many real solutions does $x^2 - 6x + 9 = 0$ have?', options: ['Exactly one', 'Two', 'None'], answer: 0, explain: '$(-6)^2 - 4(1)(9) = 36 - 36 = 0$, so there is one repeated root.' },
      { q: 'How many real solutions does $2x^2 + x + 3 = 0$ have?', options: ['None', 'One', 'Two'], answer: 0, explain: '$1 - 24 = -23$, which is negative, so there are no real roots.' },
      { q: 'For which $k$ does $x^2 + 4x + k = 0$ have exactly one solution?', options: ['$k = 4$', '$k = 16$', '$k = 2$', '$k = -4$'], answer: 0, explain: 'Set $b^2 - 4ac = 16 - 4k = 0$, so $k = 4$.' },
    ],
  },
  {
    id: 'absolute-value',
    title: 'Absolute Value',
    tutorial: `The **absolute value** $|x - c|$ is the distance between $x$ and $c$ on the number line, so it is never negative. Its graph is a V with the tip at $c$, and the height above any $x$ equals that distance. Distance is the same in both directions, so each positive distance comes from two values of $x$.`,
    tryIt: 'Drag $x$ past $c$ and back. Then turn on the inequality and watch the V cut out an interval on the axis.',
    viz: {
      view: { x: [-12, 12], y: [-2.5, 10] },
      params: {
        show: { label: 'Show the inequality', type: 'toggle', value: false },
        r: { label: '$r$', min: 0, max: 6, step: 0.5, value: 3, visible: (s) => s.show },
      },
      points: {
        C: { x: -1, y: 0, color: 'blue', label: 'c', labelDir: [10, 24], snap: 0.5, constrain: (p) => [clamp(p.x, -5, 5), 0] },
        X: { x: 4, y: 0, color: 'red', label: 'x', labelDir: [10, 24], snap: 0.5, constrain: (p) => [clamp(p.x, -11, 11), 0] },
      },
      draw(g, s) {
        const c = s.C.x;
        s.X.x = clamp(s.X.x, Math.max(-11, c - 9), Math.min(11, c + 9));
        const x = s.X.x;
        const d = Math.abs(x - c);
        g.grid({ step: 1 });
        g.axes({ step: 2, xLabel: 'x', yLabel: 'y' });
        if (s.show) {
          g.line([-12, s.r], [12, s.r], { color: 'teal', width: 2, dash: true });
          g.segment([c - s.r, 0], [c + s.r, 0], { color: 'green', width: 6 });
          g.point([c - s.r, 0], { color: 'green', size: 5 });
          g.point([c + s.r, 0], { color: 'green', size: 5 });
        }
        g.plot((t) => Math.abs(t - c), { color: 'blue', width: 3 });
        g.segment([c, 0], [x, 0], { color: 'orange', width: 4 });
        g.segment([x, 0], [x, d], { color: 'red', width: 3, dash: true });
        g.text([x, d], `distance ${fmt(d)}`, { color: 'red', size: 14, dx: 8, baseline: 'middle', bold: true });
      },
      readout(s) {
        const c = s.C.x;
        const x = s.X.x;
        const lines = [`$|x - c| = |${fmt(x)} - ${paren(c)}| = ${fmt(Math.abs(x - c))}$`];
        if (s.show) {
          lines.push(`$|x - ${paren(c)}| \\le ${fmt(s.r)}$ means $${fmt(c - s.r)} \\le x \\le ${fmt(c + s.r)}$`);
        }
        return lines;
      },
    },
    quiz: [
      { q: 'What is $|-7|$?', options: ['$7$', '$-7$', '$0$', '$\\frac{1}{7}$'], answer: 0, explain: 'The distance from $-7$ to $0$ is $7$.' },
      { q: 'Solve $|x - 2| = 5$.', options: ['$x = 7$ or $x = -3$', '$x = 7$ only', '$x = 3$ or $x = -7$', '$x = -3$ only'], answer: 0, explain: 'Numbers 5 away from 2 are $2 + 5 = 7$ and $2 - 5 = -3$.' },
      { q: 'Solve $|x - 1| < 3$.', options: ['$-2 < x < 4$', '$x < 4$', '$-4 < x < 2$', '$x < -2$ or $x > 4$'], answer: 0, explain: 'Numbers within 3 of 1 lie between $1 - 3 = -2$ and $1 + 3 = 4$.' },
    ],
  },
  {
    id: 'rational-functions',
    title: 'Rational Functions',
    tutorial: `A **rational function** is a fraction of polynomials, such as $y = \\frac{x - z}{x - p}$. Where the top is zero, the graph crosses the axis. Where the bottom is zero, the values blow up and the graph has a vertical **asymptote**. When both are zero at the same point, the factors cancel and only a **hole** remains.`,
    tryIt: 'Drag the zero and the pole onto the same spot to see the hole. Drag T toward the pole and watch $y$ grow.',
    viz: {
      view: { x: [-10, 10], y: [-8, 8], lockAspect: false },
      points: {
        Z: { x: 3, y: 0, color: 'green', label: 'zero', labelDir: [8, 22], snap: 0.5, constrain: (p) => [clamp(p.x, -8, 8), 0] },
        P: { x: -2, y: 0, color: 'red', label: 'pole', labelDir: [8, 22], snap: 0.5, constrain: (p) => [clamp(p.x, -8, 8), 0] },
        T: {
          x: 6, y: 1, color: 'orange', labelDir: [12, -12],
          constrain: (p, s) => {
            const pole = s.P.x;
            let x = clamp(p.x, -9.5, 9.5);
            if (Math.abs(x - pole) < 0.2) x = pole + (x >= pole ? 0.2 : -0.2);
            const y = (x - s.Z.x) / (x - pole);
            return [x, clamp(y, -7.5, 7.5)];
          },
        },
      },
      draw(g, s) {
        const z = s.Z.x;
        const p = s.P.x;
        const f = (x) => (x - z) / (x - p);
        if (Math.abs(s.T.x - p) < 0.2) s.T.x = p + (s.T.x >= p ? 0.2 : -0.2);
        s.T.y = clamp(f(s.T.x), -7.5, 7.5);
        g.grid({ step: 2 });
        g.axes({ step: 2, xLabel: 'x', yLabel: 'y' });
        const same = Math.abs(z - p) < 1e-9;
        g.line([-10, 1], [10, 1], { color: 'faint', width: 1.5, dash: true });
        if (!same) g.line([p, -8], [p, 8], { color: 'red', width: 2, dash: true });
        g.plot(f, { color: 'blue', width: 3, to: p - 0.02 });
        g.plot(f, { color: 'blue', width: 3, from: p + 0.02 });
        if (same) g.circle([p, 1], 0.14, { color: 'red', fill: 'bg', fillAlpha: 1, width: 2 });
      },
      readout(s) {
        const z = s.Z.x;
        const p = s.P.x;
        const f = (x) => (x - z) / (x - p);
        const same = Math.abs(z - p) < 1e-9;
        const lines = [`$y = \\frac{${shiftTex(z)}}{${shiftTex(p)}}$`];
        lines.push(same ? `The factors cancel: hole at $x = ${fmt(p)}$.` : `Zero at $x = ${fmt(z)}$, asymptote at $x = ${fmt(p)}$.`);
        lines.push(`At $x = ${fmt(s.T.x)}$: $y = ${same ? '1' : fmt(f(s.T.x))}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is the vertical asymptote of $y = \\frac{x - 1}{x + 3}$?', options: ['$x = -3$', '$x = 3$', '$x = 1$', '$y = 1$'], answer: 0, explain: 'The denominator is zero when $x = -3$.' },
      { q: 'Where does $y = \\frac{x - 2}{x + 5}$ cross the $x$ axis?', options: ['$x = 2$', '$x = -5$', '$x = -2$', '$x = 5$'], answer: 0, explain: 'The numerator is zero when $x = 2$.' },
      { q: 'What happens at $x = 4$ for $y = \\frac{(x - 4)(x + 1)}{x - 4}$?', options: ['A hole', 'A vertical asymptote', 'A zero of the function', 'A horizontal asymptote'], answer: 0, explain: 'The factor $x - 4$ cancels, leaving $y = x + 1$ with a missing point at $x = 4$.' },
    ],
  },
  {
    id: 'exponential-growth',
    title: 'Exponential Growth',
    tutorial: `**Exponential growth** multiplies by the same factor each step: $y = a \\cdot r^n$, where $a$ is the start and $r$ the multiplier. Linear growth adds the same amount each step. At first they look alike, but each exponential step is a fixed multiple of an ever larger amount, so it pulls far ahead.`,
    tryIt: 'Raise $n$ and watch the solid bars pull away from the dashed linear outlines.',
    viz: {
      view: { x: [-1, 11.2], y: [-1.4, 11.8], lockAspect: false },
      params: {
        a: { label: 'Start $a$', min: 1, max: 5, step: 1, value: 1 },
        r: { label: 'Multiplier $r$', min: 1.25, max: 2.5, step: 0.25, value: 2 },
        n: { label: 'Steps $n$', min: 1, max: 8, step: 1, value: 5, play: { speed: 1, loop: true } },
        compare: { label: 'Show linear', type: 'toggle', value: true },
      },
      draw(g, s) {
        const a = s.a;
        const r = s.r;
        const n = clamp(Math.round(s.n), 1, 8);
        const maxV = a * r ** n;
        const yOf = (v) => (v / maxV) * 9.4;
        const xOf = (k) => 0.6 + k * 1.2;
        g.segment([-0.3, 0], [11, 0], { color: 'ink', width: 2 });
        for (let k = 0; k <= n; k++) {
          const v = a * r ** k;
          const x = xOf(k);
          g.rect(x - 0.42, 0, 0.84, yOf(v), { color: 'orange', fill: true, width: 2 });
          if (s.compare) {
            const lin = a + k * a * (r - 1);
            g.rect(x - 0.42, 0, 0.84, yOf(lin), { color: 'blue', width: 2, dash: true });
          }
          g.text([x, yOf(v)], fmt(v, 1), { color: 'orange', size: 12, align: 'center', dy: -12, baseline: 'middle', bold: true });
          g.text([x, -0.4], `${k}`, { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          if (k < n) g.text([x + 0.6, -0.95], `×${fmt(r)}`, { color: 'teal', size: 12, align: 'center', baseline: 'middle', bold: true });
        }
        g.text([-0.3, 11.3], 'Exponential: multiply each step', { color: 'orange', size: 14, baseline: 'middle', bold: true });
        if (s.compare) g.text([-0.3, 10.7], `Linear: add ${fmt(a * (r - 1))} each step`, { color: 'blue', size: 14, baseline: 'middle', bold: true });
      },
      readout(s) {
        const a = s.a;
        const r = s.r;
        const n = clamp(Math.round(s.n), 1, 8);
        return [
          `$y = ${a} \\cdot ${fmt(r)}^{${n}} = ${fmt(a * r ** n)}$`,
          `Ratio of consecutive bars: $${fmt(r)}$`,
          `Linear at step $${n}$: $${a} + ${n}(${fmt(a * (r - 1))}) = ${fmt(a + n * a * (r - 1))}$`,
        ];
      },
    },
    quiz: [
      { q: 'A colony of 100 cells doubles every hour. How many cells after 4 hours?', options: ['$1600$', '$800$', '$400$', '$6400$'], answer: 0, explain: '$100 \\cdot 2^4 = 100 \\cdot 16 = 1600$.' },
      { q: 'Which function grows by a constant multiplier each step?', options: ['$y = 3 \\cdot 2^x$', '$y = 3x + 2$', '$y = x^2$', '$y = 2x$'], answer: 0, explain: 'Each increase of $x$ by 1 multiplies $3 \\cdot 2^x$ by 2.' },
      { q: 'A car worth 20000 dollars loses 10 percent of its value each year. What is it worth after 2 years?', options: ['16200 dollars', '16000 dollars', '18000 dollars', '14000 dollars'], answer: 0, explain: '$20000 \\cdot 0.9^2 = 20000 \\cdot 0.81 = 16200$.' },
    ],
  },
  {
    id: 'logarithms',
    title: 'Logarithms',
    tutorial: `A **logarithm** answers: what power of $b$ gives $y$? So $\\log_b y = x$ means $b^x = y$. The graph of a logarithm is the exponential graph reflected across the line $y = x$. Logarithms also turn multiplication into addition, which is how a slide rule multiplies by adding lengths.`,
    tryIt: 'In Mirror, drag T along the blue curve and watch its reflection. In Slide rule, read the answer above the second number on the sliding rule.',
    viz: {
      view: { x: [-2, 10], y: [-2, 9] },
      params: {
        mode: { label: 'Show', type: 'select', value: 'mirror', options: { mirror: 'Mirror', ruler: 'Slide rule' } },
        base: { label: 'Base $b$', min: 1.5, max: 4, step: 0.25, value: 2, visible: (s) => s.mode === 'mirror' },
        u: { label: 'First number', min: 1, max: 10, step: 0.1, value: 2, visible: (s) => s.mode === 'ruler' },
        v: { label: 'Second number', min: 1, max: 10, step: 0.1, value: 3, visible: (s) => s.mode === 'ruler' },
      },
      points: {
        T: {
          x: 2, y: 4, color: 'blue', visible: (s) => s.mode === 'mirror', labelDir: [12, -12],
          constrain: (p, s) => {
            const lim = Math.log(8) / Math.log(s.base);
            const x = clamp(p.x, -1.5, lim);
            return [x, s.base ** x];
          },
        },
      },
      draw(g, s) {
        if (s.mode === 'mirror') {
          const b = s.base;
          const lim = Math.log(8) / Math.log(b);
          s.T.x = clamp(s.T.x, -1.5, lim);
          s.T.y = b ** s.T.x;
          g.grid({ step: 1 });
          g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
          g.line([-2, -2], [9, 9], { color: 'faint', width: 1.5, dash: true });
          g.plot((x) => b ** x, { color: 'blue', width: 3, to: Math.log(9) / Math.log(b) });
          g.plot((x) => Math.log(x) / Math.log(b), { color: 'red', width: 3, from: 0.02, to: 9 });
          const M = [s.T.y, s.T.x];
          g.segment(s.T, M, { color: 'faint', width: 1.5, dash: true });
          g.point(M, { color: 'red', size: 6, label: 'mirror', labelDir: [10, 18] });
          g.text([-1.8, 8.5], `y = ${fmt(b)}^x`, { color: 'blue', size: 15, baseline: 'middle', bold: true });
          g.text([-1.8, 7.8], `y = log base ${fmt(b)} of x`, { color: 'red', size: 15, baseline: 'middle', bold: true });
          return;
        }
        const a = s.u;
        const b = s.v;
        const yTop = 5;
        const yBot = 3;
        const shift = RULE_SCALE * Math.log10(a);
        g.rect(RULE_X0, yTop, 10, 0.8, { color: 'ink', fill: 'blue', fillAlpha: 0.12, width: 2 });
        g.rect(RULE_X0 + shift, yBot, 5, 0.8, { color: 'ink', fill: 'orange', fillAlpha: 0.16, width: 2 });
        for (const v of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]) {
          const x = rulePos(v);
          g.segment([x, yTop], [x, yTop + 0.25], { color: 'muted', width: 1 });
          if ([1, 2, 3, 4, 5, 10, 20, 30, 50, 100].includes(v)) g.text([x, yTop + 0.45], `${v}`, { color: 'ink', size: 13, align: 'center', baseline: 'bottom' });
        }
        for (const v of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
          const x = rulePos(v) + shift;
          g.segment([x, yBot + 0.8], [x, yBot + 0.55], { color: 'muted', width: 1 });
          if ([1, 2, 3, 4, 5, 10].includes(v)) g.text([x, yBot + 0.35], `${v}`, { color: 'ink', size: 13, align: 'center', baseline: 'top' });
        }
        const ax = rulePos(a);
        const px = rulePos(a) + RULE_SCALE * Math.log10(b);
        g.segment([ax, yBot - 0.3], [ax, yTop + 0.95], { color: 'teal', width: 2 });
        g.segment([px, yBot - 0.3], [px, yTop + 0.95], { color: 'red', width: 2 });
        g.text([ax, yBot - 0.65], `${fmt(a, 1)}`, { color: 'teal', size: 14, align: 'center', baseline: 'middle', bold: true });
        g.text([px, yTop + 1.3], `${fmt(a * b, 1)}`, { color: 'red', size: 14, align: 'center', baseline: 'middle', bold: true });
        g.text([4, 7.9], `${fmt(a, 1)} × ${fmt(b, 1)} = ${fmt(a * b, 1)}`, { color: 'ink', size: 22, align: 'center', baseline: 'middle', bold: true });
      },
      readout(s) {
        if (s.mode === 'mirror') {
          const b = s.base;
          const x = s.T.x;
          const y = s.T.y;
          return [`$${fmt(b)}^{${fmt(x)}} = ${fmt(y)}$`, `$\\log_{${fmt(b)}} ${fmt(y)} = ${fmt(x)}$`];
        }
        const a = s.u;
        const b = s.v;
        return [
          `$\\log_{10} ${fmt(a, 1)} + \\log_{10} ${fmt(b, 1)} = ${fmt(Math.log10(a))} + ${fmt(Math.log10(b))} = ${fmt(Math.log10(a * b))}$`,
          `$${fmt(a, 1)} \\times ${fmt(b, 1)} = ${fmt(a * b, 1)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is $\\log_2 32$?', options: ['$5$', '$16$', '$6$', '$2$'], answer: 0, explain: '$2^5 = 32$, so the logarithm is 5.' },
      { q: 'What is $\\log_{10}(100 \\cdot 1000)$?', options: ['$5$', '$6$', '$3$', '$2$'], answer: 0, explain: 'Logs add: $\\log_{10} 100 + \\log_{10} 1000 = 2 + 3 = 5$.' },
      { q: 'If $\\log_3 x = 4$, what is $x$?', options: ['$81$', '$12$', '$64$', '$\\frac{4}{3}$'], answer: 0, explain: 'Convert: $x = 3^4 = 81$.' },
    ],
  },
  {
    id: 'sequences',
    title: 'Arithmetic and Geometric Sequences',
    tutorial: `An **arithmetic** sequence adds the same difference $d$ each step, so $a_n = a + (n-1)d$. A **geometric** sequence multiplies by the same ratio $r$, so $a_n = a\\,r^{n-1}$. Stacked in columns, the new blocks at each step stay the same size for the first kind and keep growing for the second.`,
    tryIt: 'Switch between Arithmetic and Geometric with the same start, and compare how much is added at each step.',
    viz: {
      view: { x: [-0.5, 11.5], y: [-1.4, 11], lockAspect: false },
      params: {
        kind: { label: 'Sequence', type: 'select', value: 'arith', options: { arith: 'Arithmetic', geom: 'Geometric' } },
        a: { label: 'First term $a$', min: 1, max: 6, step: 1, value: 2 },
        d: { label: 'Difference $d$', min: 0, max: 5, step: 1, value: 3, visible: (s) => s.kind === 'arith' },
        r: { label: 'Ratio $r$', min: 2, max: 3, step: 1, value: 2, visible: (s) => s.kind === 'geom' },
        n: { label: 'Terms', min: 2, max: 8, step: 1, value: 6 },
      },
      draw(g, s) {
        const n = clamp(Math.round(s.n), 2, 8);
        const a = s.a;
        const geo = s.kind === 'geom';
        const r = Math.round(s.r);
        const d = Math.round(s.d);
        const term = (k) => (geo ? a * r ** (k - 1) : a + (k - 1) * d);
        const maxV = Math.max(...Array.from({ length: n }, (_, i) => term(i + 1)));
        const h = (v) => (v / maxV) * 9;
        const xOf = (k) => 0.9 + (k - 1) * 1.3;
        const cell = h(1) * g.unitPy;
        g.segment([-0.3, 0], [11.3, 0], { color: 'ink', width: 2 });
        for (let k = 1; k <= n; k++) {
          const t = term(k);
          const prev = k > 1 ? term(k - 1) : 0;
          const x = xOf(k);
          const w = 0.48;
          g.rect(x - w, 0, 2 * w, h(prev), { color: 'muted', fill: true, stroke: false, fillAlpha: 0.3 });
          g.rect(x - w, h(prev), 2 * w, h(t) - h(prev), { color: geo ? 'orange' : 'green', fill: true, fillAlpha: 0.45, stroke: false });
          if (cell >= 8) {
            for (let i = 1; i < t; i++) g.segment([x - w, h(i)], [x + w, h(i)], { color: 'faint', width: 1 });
          }
          g.rect(x - w, 0, 2 * w, h(t), { color: 'ink', width: 1.5 });
          g.text([x, h(t)], minus(t), { color: 'ink', size: 13, align: 'center', dy: -12, baseline: 'middle', bold: true });
          g.text([x, -0.45], `n=${k}`, { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          if (k < n) g.text([x + 0.65, -1], geo ? `×${r}` : `+${d}`, { color: geo ? 'orange' : 'green', size: 12, align: 'center', baseline: 'middle', bold: true });
        }
      },
      readout(s) {
        const n = clamp(Math.round(s.n), 2, 8);
        const a = s.a;
        const geo = s.kind === 'geom';
        const r = Math.round(s.r);
        const d = Math.round(s.d);
        if (geo) return [`$a_n = ${a} \\cdot ${r}^{n-1}$`, `$a_${n} = ${a} \\cdot ${r}^{${n - 1}} = ${a * r ** (n - 1)}$`, `Each step multiplies by $${r}$.`];
        return [`$a_n = ${a} + (n-1)\\cdot ${d}$`, `$a_${n} = ${a} + ${n - 1} \\cdot ${d} = ${a + (n - 1) * d}$`, `Each step adds $${d}$.`];
      },
    },
    quiz: [
      { q: 'The sequence $3, 7, 11, 15, \\ldots$ has what 10th term?', options: ['$39$', '$43$', '$40$', '$30$'], answer: 0, explain: '$3 + 9 \\cdot 4 = 39$.' },
      { q: 'What comes next in $2, 6, 18, 54, \\ldots$?', options: ['$162$', '$108$', '$72$', '$58$'], answer: 0, explain: 'Each term is multiplied by 3: $54 \\cdot 3 = 162$.' },
      { q: 'A geometric sequence starts at 5 with ratio 2. What is its 6th term?', options: ['$160$', '$320$', '$60$', '$15$'], answer: 0, explain: '$5 \\cdot 2^{5} = 5 \\cdot 32 = 160$.' },
    ],
  },
];
