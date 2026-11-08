import { clamp, fmt, factorial } from '../../src/viz/mathutil.js';

const NEWTON = {
  sqrt2: { tex: 'x^2 - 2', k: 0.6, root: Math.SQRT2, f: (x) => x * x - 2, d: (x) => 2 * x },
  cubic: { tex: 'x^3 - 2x - 5', k: 0.25, root: 2.0945514815, f: (x) => x * x * x - 2 * x - 5, d: (x) => 3 * x * x - 2 },
  cos: { tex: '\\cos x - x', k: 1.5, root: 0.7390851332, f: (x) => Math.cos(x) - x, d: (x) => -Math.sin(x) - 1 },
};
const iterate = (c, x0, n) => {
  const xs = [x0];
  let stop = '';
  for (let i = 0; i < n; i++) {
    const x = xs[i];
    const d = c.d(x);
    if (Math.abs(d) < 1e-9) { stop = 'flat'; break; }
    const next = x - c.f(x) / d;
    if (!Number.isFinite(next) || next < -3.2 || next > 4.2) { stop = 'escaped'; break; }
    xs.push(next);
  }
  return { xs, stop };
};

const RIEMANN = {
  parabola: { tex: '\\tfrac{x^2}{4} + \\tfrac{1}{2}', f: (x) => x * x / 4 + 0.5, F: (x) => x * x * x / 12 + 0.5 * x },
  sine: { tex: '\\sin x + \\tfrac{3}{2}', f: (x) => Math.sin(x) + 1.5, F: (x) => -Math.cos(x) + 1.5 * x },
  line: { tex: '0.6x + 0.5', f: (x) => 0.6 * x + 0.5, F: (x) => 0.3 * x * x + 0.5 * x },
};

const SIGNED = {
  cubic: { tex: '\\tfrac{x^3 - 4x}{6}', f: (x) => (x * x * x - 4 * x) / 6, F: (x) => x ** 4 / 24 - x * x / 3, roots: [-2, 0, 2] },
  sine: { tex: '2\\sin x', f: (x) => 2 * Math.sin(x), F: (x) => -2 * Math.cos(x), roots: [-Math.PI, 0, Math.PI] },
  line: { tex: '\\tfrac{x - 1}{2}', f: (x) => (x - 1) / 2, F: (x) => x * x / 4 - x / 2, roots: [1] },
};

const TANK_SCALE = 0.5;
const FTC = {
  wave: { tex: '\\tfrac{3}{2} + \\sin x', Ftex: '\\tfrac{3}{2}x - \\cos x', f: (x) => 1.5 + Math.sin(x), F: (x) => 1.5 * x - Math.cos(x) },
  line: { tex: '2 - \\tfrac{x}{2}', Ftex: '2x - \\tfrac{x^2}{4}', f: (x) => 2 - 0.5 * x, F: (x) => 2 * x - 0.25 * x * x },
};

const PROFILES = {
  sqrt: { tex: 'y = \\sqrt{x}', a: 0, lo: 0.5, hi: 6, f: (x) => Math.sqrt(Math.max(0, x)), V: (b) => Math.PI * b * b / 2, exact: (b) => `\\tfrac{\\pi b^2}{2}` },
  cone: { tex: 'y = \\tfrac{x}{2}', a: 0, lo: 0.5, hi: 6, f: (x) => x / 2, V: (b) => Math.PI * b * b * b / 12, exact: (b) => `\\tfrac{\\pi b^3}{12}` },
  sphere: { tex: 'y = \\sqrt{9 - x^2}', a: -3, lo: -2.5, hi: 3, f: (x) => Math.sqrt(Math.max(0, 9 - x * x)), V: (b) => Math.PI * (9 * b - b * b * b / 3 + 18), exact: () => `\\pi(9b - \\tfrac{b^3}{3} + 18)` },
};

const TAYLOR = {
  exp: { tex: 'e^x', f: Math.exp, c: (k, a) => Math.exp(a) / factorial(k) },
  sin: { tex: '\\sin x', f: Math.sin, c: (k, a) => [Math.sin(a), Math.cos(a), -Math.sin(a), -Math.cos(a)][k % 4] / factorial(k) },
  cos: { tex: '\\cos x', f: Math.cos, c: (k, a) => [Math.cos(a), -Math.sin(a), -Math.cos(a), Math.sin(a)][k % 4] / factorial(k) },
  log: { tex: '\\ln(1+x)', f: (x) => (x > -1 ? Math.log(1 + x) : NaN), c: (k) => (k === 0 ? 0 : (k % 2 === 1 ? 1 : -1) / k) },
};

export default [
  {
    id: 'newtons-method',
    title: "Newton's Method",
    tutorial: `**Newton's method** finds a root by following tangents. From a guess $x_n$, slide down the tangent to where it meets the axis, and use that as the next guess: $$x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}$$ When it works, the number of correct digits roughly doubles with each step.`,
    tryIt: 'Press Next step and watch the guesses close in on the root. Then drag the start near a flat spot and see the method fail.',
    viz: {
      view: { x: [-3.2, 4.2], y: [-8, 10], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'sqrt2', options: { sqrt2: 'x² − 2', cubic: 'x³ − 2x − 5', cos: 'cos x − x' } },
        next: { label: 'Next step', type: 'button', onClick(s) { s.n = Math.min(s.n + 1, 6); } },
      },
      points: {
        X0: { x: 3.5, y: 0, color: 'red', label: 'x₀', labelDir: [8, 20], constrain: (p) => [clamp(p.x, -3, 4), 0] },
      },
      init(s) { s.n = 1; },
      draw(g, s) {
        const c = NEWTON[s.fn];
        const { xs } = iterate(c, s.X0.x, s.n);
        g.grid({ xStep: 1, yStep: 2 });
        g.axes({ xStep: 1, yStep: 2, formatY: () => '', xLabel: 'x' });
        g.plot((x) => c.k * c.f(x), { color: 'blue' });
        g.point([c.root, 0], { color: 'green', size: 5 });
        for (let i = 0; i + 1 < xs.length; i++) {
          const x = xs[i];
          const y = c.k * c.f(x);
          const a = 0.35 + 0.65 * ((i + 1) / (xs.length - 1));
          g.segment([x, 0], [x, y], { color: 'muted', dash: true, width: 1.5, alpha: a });
          g.segment([x, y], [xs[i + 1], 0], { color: 'orange', width: 2.5, alpha: a });
          g.point([x, y], { color: 'orange', size: 3.5, alpha: a });
          g.point([xs[i + 1], 0], { color: 'purple', size: 4, alpha: a });
          if (i === 0 || Math.abs(xs[i + 1] - xs[i]) > 0.25) g.text([xs[i + 1], 0], `x${'₀₁₂₃₄₅₆'[i + 1]}`, { color: 'purple', size: 14, math: true, align: 'center', dy: -12 });
        }
      },
      readout(s) {
        const c = NEWTON[s.fn];
        const { xs, stop } = iterate(c, s.X0.x, s.n);
        const lines = [`$f(x) = ${c.tex}$`];
        const from = Math.max(0, xs.length - 4);
        for (let i = from; i < xs.length; i++) lines.push(`$x_${i} = ${fmt(xs[i], 6)}$`);
        lines.push(`$f(x_${xs.length - 1}) = ${fmt(c.f(xs[xs.length - 1]), 6)}$`);
        if (stop === 'flat') lines.push('The tangent is flat, so it never meets the axis.');
        if (stop === 'escaped') lines.push('The next guess jumped out of the window.');
        return lines;
      },
    },
    quiz: [
      { q: 'For $f(x) = x^2 - 2$ starting at $x_0 = 1$, what is $x_1$?', options: ['$1.5$', '$2$', '$1$', '$1.25$'], answer: 0, explain: '$x_1 = 1 - \\frac{-1}{2} = 1.5$.' },
      { q: 'For $f(x) = x^3 - 2x - 5$ starting at $x_0 = 2$, what is $x_1$?', options: ['$2.1$', '$1.9$', '$2.2$', '$2.5$'], answer: 0, explain: '$f(2) = -1$ and $f\'(2) = 10$, so $x_1 = 2 - \\frac{-1}{10} = 2.1$.' },
      { q: 'What goes wrong when $f\'(x_n) = 0$?', options: ['The tangent is horizontal and never meets the axis', 'The method has found the root', 'The next guess equals the last guess', 'Nothing, the method still continues'], answer: 0, explain: 'The formula would divide by zero, because a horizontal tangent has no $x$-intercept.' },
    ],
  },
  {
    id: 'riemann-sums',
    title: 'Riemann Sums',
    tutorial: `A **Riemann sum** approximates the area under a curve by $n$ rectangles of width $\\Delta x$, with heights read from the curve. More rectangles fit more tightly. Compare left, right and midpoint heights to see which settles fastest. The limit as $n$ grows is the **definite integral**: $$\\int_a^b f(x)\\,dx = \\lim_{n\\to\\infty}\\sum_{i=1}^{n} f(x_i)\\,\\Delta x$$`,
    tryIt: 'Raise n and watch the error shrink. Then switch rule. On the line, try the trapezoid rule, which is exact for any n.',
    viz: {
      view: { x: [-0.5, 5.6], y: [-0.7, 7.5], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'parabola', options: { parabola: 'Parabola', sine: 'Sine', line: 'Line' } },
        rule: { label: 'Rule', type: 'select', value: 'left', options: { left: 'Left', right: 'Right', mid: 'Midpoint', trap: 'Trapezoid' } },
        n: { label: '$n$', min: 1, max: 60, step: 1, value: 6 },
      },
      points: {
        A: { x: 0.5, y: 0, color: 'blue', label: 'a', labelDir: [-4, 20], constrain: (p, s) => [clamp(p.x, 0, Math.max(0, s.B.x - 0.3)), 0] },
        B: { x: 4.5, y: 0, color: 'blue', label: 'b', labelDir: [-4, 20], constrain: (p, s) => [clamp(p.x, Math.min(5, s.A.x + 0.3), 5), 0] },
      },
      draw(g, s) {
        const c = RIEMANN[s.fn];
        const a = s.A.x;
        const b = s.B.x;
        const n = Math.max(1, Math.round(s.n));
        const dx = (b - a) / n;
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        for (let i = 0; i < n; i++) {
          const x = a + i * dx;
          if (s.rule === 'trap') {
            g.polygon([[x, 0], [x + dx, 0], [x + dx, c.f(x + dx)], [x, c.f(x)]], { color: 'orange', fill: true, fillAlpha: 0.3, width: n > 30 ? 0.5 : 1.2 });
          } else {
            const px = s.rule === 'left' ? x : s.rule === 'right' ? x + dx : x + dx / 2;
            g.rect(x, 0, dx, c.f(px), { color: 'orange', fill: true, fillAlpha: 0.3, width: n > 30 ? 0.5 : 1.2 });
          }
        }
        g.plot(c.f, { color: 'blue', width: 3 });
      },
      readout(s) {
        const c = RIEMANN[s.fn];
        const a = s.A.x;
        const b = s.B.x;
        const n = Math.max(1, Math.round(s.n));
        const dx = (b - a) / n;
        let sum = 0;
        for (let i = 0; i < n; i++) {
          const x = a + i * dx;
          if (s.rule === 'trap') sum += ((c.f(x) + c.f(x + dx)) / 2) * dx;
          else sum += c.f(s.rule === 'left' ? x : s.rule === 'right' ? x + dx : x + dx / 2) * dx;
        }
        const exact = c.F(b) - c.F(a);
        return [`$f(x) = ${c.tex}$`, `$\\Delta x = ${fmt(dx, 3)}$`, `Sum: $${fmt(sum, 4)}$`, `Integral: $${fmt(exact, 4)}$`, `Error: $${fmt(Math.abs(sum - exact), 4)}$`];
      },
    },
    quiz: [
      { q: 'Use a left Riemann sum with $n = 2$ for $f(x) = x^2$ on $[0, 2]$.', options: ['$1$', '$5$', '$2.5$', '$\\frac{8}{3}$'], answer: 0, explain: '$\\Delta x = 1$, and the left heights are $f(0) = 0$ and $f(1) = 1$, so the sum is $1$.' },
      { q: 'Use a midpoint sum with $n = 2$ for $f(x) = x^2$ on $[0, 2]$.', options: ['$2.5$', '$1$', '$5$', '$\\frac{8}{3}$'], answer: 0, explain: 'The midpoints are $0.5$ and $1.5$, with heights $0.25$ and $2.25$, so the sum is $2.5$.' },
      { q: 'For a positive increasing function, how does a left Riemann sum compare with the true area?', options: ['It underestimates the area', 'It overestimates the area', 'It equals the area exactly', 'It can do either, depending on $n$'], answer: 0, explain: 'Each rectangle takes the lowest height of its interval, so it sits under the curve.' },
    ],
  },
  {
    id: 'definite-integral',
    title: 'The Definite Integral and Signed Area',
    tutorial: `The **definite integral** adds up *signed* area: regions above the axis count as positive and regions below count as negative, so they can cancel. Swapping the limits flips the sign: $$\\int_b^a f\\,dx = -\\int_a^b f\\,dx$$ An integral of zero does not mean there is no area.`,
    tryIt: 'Drag a and b so the blue and red areas balance and the integral reads 0. Then drag a past b and watch the sign flip.',
    viz: {
      view: { x: [-4.2, 4.2], y: [-3.5, 3.5], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'cubic', options: { cubic: 'Cubic', sine: 'Sine', line: 'Line' } },
      },
      points: {
        A: { x: -1, y: 0, color: 'blue', label: 'a', labelDir: [-4, 20], constrain: (p) => [clamp(p.x, -3, 3), 0] },
        B: { x: 2.8, y: 0, color: 'red', label: 'b', labelDir: [-4, 20], constrain: (p) => [clamp(p.x, -3, 3), 0] },
      },
      draw(g, s) {
        const c = SIGNED[s.fn];
        const l = Math.min(s.A.x, s.B.x);
        const r = Math.max(s.A.x, s.B.x);
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        if (r - l > 1e-6) {
          g.fillBetween((x) => Math.max(c.f(x), 0), null, l, r, { color: 'blue', alpha: 0.3 });
          g.fillBetween((x) => Math.min(c.f(x), 0), null, l, r, { color: 'red', alpha: 0.3 });
          for (const [p, q] of pieces(c, l, r)) {
            const m = (p + q) / 2;
            if (q - p > 0.5) g.text([m, c.f(m) / 2], c.f(m) > 0 ? '+' : '−', { color: c.f(m) > 0 ? 'blue' : 'red', size: 22, bold: true, align: 'center', baseline: 'middle' });
          }
          g.arrow([s.A.x, -0.6], [s.B.x, -0.6], { color: 'orange', width: 2.5 });
          g.text([(s.A.x + s.B.x) / 2, -0.6], 'a to b', { color: 'orange', size: 13, align: 'center', dy: 18 });
        }
        g.plot(c.f, { color: 'ink' });
      },
      readout(s) {
        const c = SIGNED[s.fn];
        const l = Math.min(s.A.x, s.B.x);
        const r = Math.max(s.A.x, s.B.x);
        let above = 0;
        let below = 0;
        for (const [p, q] of pieces(c, l, r)) {
          const v = c.F(q) - c.F(p);
          if (v >= 0) above += v; else below -= v;
        }
        const value = c.F(s.B.x) - c.F(s.A.x);
        return [`$f(x) = ${c.tex}$`, `Area above: $${fmt(above, 3)}$`, `Area below: $${fmt(below, 3)}$`, `$\\int_a^b f\\,dx = ${fmt(value, 3)}$`, s.A.x > s.B.x ? 'Here $a > b$, so the sign is flipped.' : 'Above minus below.'];
      },
    },
    quiz: [
      { q: 'What is $\\int_{-2}^{2} x^3\\,dx$?', options: ['$0$', '$4$', '$8$', '$16$'], answer: 0, explain: 'The areas on the left and right of $0$ cancel exactly, because $x^3$ is odd.' },
      { q: 'What is $\\int_0^{\\pi} \\sin x\\,dx$?', options: ['$2$', '$0$', '$1$', '$\\pi$'], answer: 0, explain: '$[-\\cos x]_0^{\\pi} = 1 - (-1) = 2$.' },
      { q: 'What is $\\int_3^1 x\\,dx$?', options: ['$-4$', '$4$', '$2$', '$-2$'], answer: 0, explain: '$\\int_1^3 x\\,dx = \\frac{9 - 1}{2} = 4$, and swapping the limits flips the sign.' },
    ],
  },
  {
    id: 'fundamental-theorem',
    title: 'The Fundamental Theorem of Calculus',
    tutorial: `Let $f$ be continuous and let $A(x)$ be the accumulated area under $f$ from $a$ to $x$. A thin strip of width $h$ adds about $f(x)\\,h$, so the area grows at rate $f(x)$. That is the **fundamental theorem**: $A'(x) = f(x)$, and therefore $$\\int_a^b f(x)\\,dx = F(b) - F(a)$$ for any antiderivative $F$.`,
    tryIt: 'Drag x and watch the tank fill at a rate set by the height of the curve. Shrink h and compare the strip rate with f(x).',
    viz: {
      view: { x: [-0.8, 10.4], y: [-2.2, 5.6], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'wave', options: { wave: 'Wave', line: 'Line' } },
        h: { label: '$h$', min: 0.05, max: 1, step: 0.05, value: 0.6 },
      },
      points: {
        X: { x: 2.5, y: 0, color: 'red', label: 'x', labelDir: [8, 20], constrain: (p) => [clamp(p.x, 0.2, 5), 0] },
      },
      draw(g, s) {
        const c = FTC[s.fn];
        const x = s.X.x;
        const h = s.h;
        g.segment([0, 0], [6.4, 0], { color: 'axis', width: 1.5 });
        g.segment([0, -1.8], [0, 3.6], { color: 'axis', width: 1.5 });
        for (let k = 1; k <= 6; k++) {
          g.segment([k, -0.08], [k, 0.08], { color: 'axis', width: 1.5 });
          g.text([k, 0], String(k), { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 8 });
        }
        for (const k of [-1, 1, 2, 3]) {
          g.segment([-0.08, k], [0.08, k], { color: 'axis', width: 1.5 });
          g.text([0, k], String(k).replace('-', '−'), { color: 'muted', size: 12, align: 'right', baseline: 'middle', dx: -8 });
        }
        g.fillBetween(c.f, null, 0, x, { color: 'blue', alpha: 0.28 });
        g.fillBetween(c.f, null, x, x + h, { color: 'orange', alpha: 0.5 });
        g.plot(c.f, { from: 0, to: 6.2, color: 'blue' });
        const area = c.F(x) - c.F(0);
        const strip = c.F(x + h) - c.F(x);
        const TX = 7.8;
        const TW = 1.8;
        const top = 9 * TANK_SCALE;
        g.rect(TX, 0, TW, area * TANK_SCALE, { color: 'blue', fill: true, fillAlpha: 0.35, stroke: false });
        g.rect(TX, area * TANK_SCALE, TW, strip * TANK_SCALE, { color: 'orange', fill: true, fillAlpha: 0.65, stroke: false });
        g.polyline([[TX, top], [TX, 0], [TX + TW, 0], [TX + TW, top]], { color: 'ink', width: 2.5 });
        for (let v = 0; v <= 8; v += 2) {
          g.segment([TX - 0.08, v * TANK_SCALE], [TX + 0.08, v * TANK_SCALE], { color: 'axis', width: 1.5 });
          g.text([TX, v * TANK_SCALE], String(v), { color: 'muted', size: 12, align: 'right', baseline: 'middle', dx: -10 });
        }
        g.text([TX + TW / 2, top], 'A(x)', { color: 'ink', size: 16, math: true, align: 'center', dy: -12 });
      },
      readout(s) {
        const c = FTC[s.fn];
        const x = s.X.x;
        const strip = c.F(x + s.h) - c.F(x);
        return [
          `$f(x) = ${c.tex}$`,
          `$A(x) = F(x) - F(0) = ${fmt(c.F(x) - c.F(0), 3)}$`,
          `Strip rate: $\\frac{A(x+h) - A(x)}{h} = ${fmt(strip / s.h, 3)}$`,
          `$f(x) = ${fmt(c.f(x), 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is $\\int_0^2 3x^2\\,dx$?', options: ['$8$', '$12$', '$6$', '$4$'], answer: 0, explain: 'An antiderivative is $x^3$, so the integral is $8 - 0 = 8$.' },
      { q: 'If $A(x) = \\int_1^x t^2\\,dt$, what is $A\'(3)$?', options: ['$9$', '$\\frac{26}{3}$', '$6$', '$3$'], answer: 0, explain: 'By the fundamental theorem, $A\'(x) = x^2$, so $A\'(3) = 9$. The value $\\frac{26}{3}$ is $A(3)$.' },
      { q: 'What is $\\int_0^{\\pi} \\cos x\\,dx$?', options: ['$0$', '$2$', '$1$', '$-2$'], answer: 0, explain: '$[\\sin x]_0^{\\pi} = 0 - 0 = 0$.' },
    ],
  },
  {
    id: 'volumes-of-revolution',
    title: 'Volumes of Revolution',
    tutorial: `Spin a curve $y = f(x)$ around the $x$-axis and the solid is a stack of thin discs. Each disc at $x$ has radius $f(x)$ and thickness $\\Delta x$, so its volume is $\\pi f(x)^2 \\Delta x$. Adding them gives $$V = \\pi \\int_a^b f(x)^2\\,dx$$ For a cone or sphere this gives the familiar volume formula.`,
    tryIt: 'Raise n to turn the blocky stack into a smooth solid. Drag S to inspect one disc, and drag b to grow the solid.',
    viz: {
      view: { x: [-4, 7.2], y: [-4.2, 4.2] },
      params: {
        shape: { label: 'Profile', type: 'select', value: 'cone', options: { cone: 'Cone', sqrt: '√x', sphere: 'Sphere' } },
        n: { label: 'Discs $n$', min: 1, max: 60, step: 1, value: 8 },
      },
      points: {
        B: { x: 6, y: 0, color: 'blue', label: 'b', labelDir: [10, 22], constrain: (p, s) => { const c = PROFILES[s.shape]; return [clamp(p.x, c.lo, c.hi), 0]; } },
        S: { x: 3, y: 0, color: 'red', label: 'S', labelDir: [-4, 22], constrain: (p, s) => { const c = PROFILES[s.shape]; return [clamp(p.x, c.a, s.B.x), 0]; } },
      },
      draw(g, s) {
        const c = PROFILES[s.shape];
        s.B.x = clamp(s.B.x, c.lo, c.hi);
        s.S.x = clamp(s.S.x, c.a, s.B.x);
        const b = s.B.x;
        const n = Math.max(1, Math.round(s.n));
        const dx = (b - c.a) / n;
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x' });
        for (let i = 0; i < n; i++) {
          const x = c.a + i * dx;
          const r = c.f(x + dx / 2);
          g.rect(x, -r, dx, 2 * r, { color: 'blue', fill: true, fillAlpha: 0.22, width: n > 30 ? 0.4 : 1 });
        }
        g.plot(c.f, { from: c.a, to: b, color: 'ink', width: 2.5 });
        g.plot((x) => -c.f(x), { from: c.a, to: b, color: 'ink', width: 2.5, dash: true });
        const i = clamp(Math.floor((s.S.x - c.a) / dx), 0, n - 1);
        const x = c.a + i * dx;
        const r = c.f(x + dx / 2);
        g.rect(x, -r, dx, 2 * r, { color: 'red', fill: true, fillAlpha: 0.4, width: 1.5 });
        g.ellipse([x + dx / 2, 0], Math.max(0.05, r * 0.28), r, { color: 'red', width: 2 });
        const rEnd = c.f(b);
        if (rEnd > 0.05) g.ellipse([b, 0], rEnd * 0.28, rEnd, { color: 'blue', width: 2, fill: true, fillAlpha: 0.15 });
      },
      readout(s) {
        const c = PROFILES[s.shape];
        const b = s.B.x;
        const n = Math.max(1, Math.round(s.n));
        const dx = (b - c.a) / n;
        let total = 0;
        for (let i = 0; i < n; i++) {
          const r = c.f(c.a + (i + 0.5) * dx);
          total += Math.PI * r * r * dx;
        }
        const i = clamp(Math.floor((s.S.x - c.a) / dx), 0, n - 1);
        const r = c.f(c.a + (i + 0.5) * dx);
        const exact = c.V(b);
        return [
          `$${c.tex}$, $\\;\\Delta x = ${fmt(dx, 3)}$`,
          `Disc: $\\pi (${fmt(r, 3)})^2 (${fmt(dx, 3)}) = ${fmt(Math.PI * r * r * dx, 3)}$`,
          `Sum of discs: $${fmt(total, 3)}$`,
          `Exact: $${c.exact(b)} = ${fmt(exact, 3)}$`,
          `Error: $${fmt(Math.abs(total - exact), 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Rotate $y = \\sqrt{x}$ on $[0, 4]$ about the $x$-axis. What is the volume?', options: ['$8\\pi$', '$4\\pi$', '$16\\pi$', '$2\\pi$'], answer: 0, explain: '$\\pi \\int_0^4 x\\,dx = \\pi \\cdot \\frac{16}{2} = 8\\pi$.' },
      { q: 'Rotate $y = x$ on $[0, 3]$ about the $x$-axis. What is the volume?', options: ['$9\\pi$', '$27\\pi$', '$3\\pi$', '$18\\pi$'], answer: 0, explain: '$\\pi \\int_0^3 x^2\\,dx = \\pi \\cdot 9 = 9\\pi$, matching a cone of radius $3$ and height $3$.' },
      { q: 'Why is a thin disc\'s volume $\\pi r^2 \\Delta x$?', options: ['$\\pi r^2$ is the area of its circular face and $\\Delta x$ is its thickness', '$2\\pi r$ is the area of its face', 'The disc is hollow', '$\\pi r^2$ is its circumference'], answer: 0, explain: 'A disc is a short cylinder, so its volume is face area times thickness.' },
    ],
  },
  {
    id: 'taylor-polynomials',
    title: 'Taylor Polynomials',
    tutorial: `A **Taylor polynomial** matches $f$ at $x = a$ in value, slope, bending and so on, using one term per derivative: $$T_n(x) = \\sum_{k=0}^{n} \\frac{f^{(k)}(a)}{k!}(x-a)^k$$ Each added term corrects the error left by the last. More terms fit the curve farther from $a$, though $\\ln(1+x)$ fits only for $-1 < x \\le 1$.`,
    tryIt: 'Raise the degree and watch the polynomial hug the curve farther out. On ln(1+x), see the fit break down past the dashed lines.',
    viz: {
      view: { x: [-6, 6], y: [-4, 8], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'sin', options: { sin: 'sin x', cos: 'cos x', exp: 'eˣ', log: 'ln(1+x)' } },
        n: { label: 'Degree $n$', min: 0, max: 10, step: 1, value: 3 },
        a: { label: 'Center $a$', min: -1.5, max: 1.5, step: 0.1, value: 0, visible: (s) => s.fn !== 'log' },
      },
      points: {
        X: { x: 2, y: 0, color: 'purple', label: 'x', labelDir: [8, 20], constrain: (p) => [clamp(p.x, -5.5, 5.5), 0] },
      },
      draw(g, s) {
        const c = TAYLOR[s.fn];
        const a = s.fn === 'log' ? 0 : s.a;
        const n = Math.max(0, Math.round(s.n));
        const T = taylorAt(c, a, n);
        const { ymin, ymax } = g.view;
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        if (s.fn === 'log') {
          g.segment([-1, ymin], [-1, ymax], { color: 'faint', dash: true, width: 1.5 });
          g.segment([1, ymin], [1, ymax], { color: 'faint', dash: true, width: 1.5 });
        }
        g.plot(c.f, { color: 'blue', width: 3 });
        g.plot(T, { color: 'red', width: 2.5 });
        const fa = c.f(a);
        if (Number.isFinite(fa) && fa >= ymin && fa <= ymax) g.point([a, fa], { color: 'ink', label: 'a', labelDir: [-14, -14] });
        const x = s.X.x;
        const fx = c.f(x);
        const tx = T(x);
        if (Number.isFinite(fx) && Number.isFinite(tx)) {
          g.segment([x, clamp(fx, ymin, ymax)], [x, clamp(tx, ymin, ymax)], { color: 'purple', width: 5, alpha: 0.55 });
        }
      },
      readout(s) {
        const c = TAYLOR[s.fn];
        const a = s.fn === 'log' ? 0 : s.a;
        const n = Math.max(0, Math.round(s.n));
        const T = taylorAt(c, a, n);
        const x = s.X.x;
        const fx = c.f(x);
        const tx = T(x);
        const lines = [`$T_{${n}}(x) = ${taylorTex(c, a, n)}$`, `$x = ${fmt(x)}$`, `$T_{${n}}(x) = ${fmt(tx, 4)}$`];
        if (Number.isFinite(fx)) lines.push(`$f(x) = ${fmt(fx, 4)}$`, `Error: $${fmt(Math.abs(fx - tx), 4)}$`);
        else lines.push('$f(x)$ is not defined here.');
        return lines;
      },
    },
    quiz: [
      { q: 'What is the degree 2 Taylor polynomial of $e^x$ at $0$?', options: ['$1 + x + \\frac{x^2}{2}$', '$1 + x + x^2$', '$1 + x$', '$x + \\frac{x^2}{2}$'], answer: 0, explain: 'All derivatives at $0$ equal $1$, so the coefficients are $\\frac{1}{0!}, \\frac{1}{1!}, \\frac{1}{2!}$.' },
      { q: 'What is the coefficient of $x^3$ in the Taylor series of $\\sin x$ at $0$?', options: ['$-\\frac{1}{6}$', '$\\frac{1}{6}$', '$-\\frac{1}{3}$', '$0$'], answer: 0, explain: 'The third derivative of $\\sin$ at $0$ is $-1$, and $-\\frac{1}{3!} = -\\frac{1}{6}$.' },
      { q: 'Use the degree 2 Taylor polynomial of $\\cos x$ at $0$ to estimate $\\cos 0.1$.', options: ['$0.995$', '$0.9$', '$1$', '$0.99$'], answer: 0, explain: '$1 - \\frac{0.1^2}{2} = 1 - 0.005 = 0.995$.' },
    ],
  },
];

function pieces(c, l, r) {
  const stops = [l, ...c.roots.filter((x) => x > l && x < r), r];
  const out = [];
  for (let i = 0; i + 1 < stops.length; i++) out.push([stops[i], stops[i + 1]]);
  return out;
}

function taylorAt(c, a, n) {
  const coefs = [];
  for (let k = 0; k <= n; k++) coefs.push(c.c(k, a));
  return (x) => {
    let sum = 0;
    for (let k = n; k >= 0; k--) sum = sum * (x - a) + coefs[k];
    return sum;
  };
}

function taylorTex(c, a, n) {
  const base = Math.abs(a) < 1e-9 ? 'x' : `(x ${a > 0 ? '-' : '+'} ${fmt(Math.abs(a))})`;
  const parts = [];
  for (let k = 0; k <= Math.min(n, 3); k++) {
    const v = c.c(k, a);
    if (Math.abs(v) < 1e-9) continue;
    const sign = parts.length ? (v < 0 ? ' - ' : ' + ') : v < 0 ? '-' : '';
    const mag = fmt(Math.abs(v), 3);
    const shown = k > 0 && mag === '1' ? '' : mag;
    parts.push(`${sign}${shown}${k === 0 ? '' : k === 1 ? base : `${base}^{${k}}`}`);
  }
  let tex = parts.join('') || '0';
  if (n > 3) tex += ' + \\dots';
  return tex;
}
