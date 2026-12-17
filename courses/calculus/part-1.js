import { clamp, fmt } from '../../src/viz/mathutil.js';

const hole = (g, p, color = 'ink') => g.circle(p, 5 * g.pxUnit, { color, fill: 'bg', fillAlpha: 1, width: 2 });

const LIMITS = {
  square: { a: 1, L: 2, xMax: 4, tex: '\\frac{x^2-1}{x-1}', f: (x) => (Math.abs(x - 1) < 1e-6 ? NaN : (x * x - 1) / (x - 1)) },
  sine: { a: 0, L: 2, xMax: 4, tex: '\\frac{\\sin 2x}{x}', f: (x) => (Math.abs(x) < 1e-6 ? NaN : Math.sin(2 * x) / x) },
  cube: { a: 1, L: 3, xMax: 1.75, tex: '\\frac{x^3-1}{x-1}', f: (x) => (Math.abs(x - 1) < 1e-6 ? NaN : (x * x * x - 1) / (x - 1)) },
};

const curveS = (x) => 0.15 * x * x * x - 0.9 * x + 1;
const slopeS = (x) => 0.45 * x * x - 0.9;

const QUOTIENTS = {
  x2: { tex: 'x^2', f: (x) => x * x, d: (a) => 2 * a },
  x3: { tex: 'x^3', f: (x) => x * x * x, d: (a) => 3 * a * a },
  lin: { tex: '3x', f: (x) => 3 * x, d: () => 3 },
};

const LIVE = {
  parabola: { tex: '\\tfrac{x^2}{3} - \\tfrac{3}{2}', dtex: '\\tfrac{2x}{3}', f: (x) => x * x / 3 - 1.5, d: (x) => 2 * x / 3 },
  cubic: { tex: '\\tfrac{x^3}{8} - x', dtex: '\\tfrac{3x^2}{8} - 1', f: (x) => x * x * x / 8 - x, d: (x) => 3 * x * x / 8 - 1 },
  sine: { tex: '2\\sin x', dtex: '2\\cos x', f: (x) => 2 * Math.sin(x), d: (x) => 2 * Math.cos(x) },
};

const contBase = (x) => 0.4 * (x - 2) * (x - 2) - 0.6 * (x - 2) + 1.5;
const mark = (ok) => (ok ? '\\checkmark' : '\\times');

export default [
  {
    id: 'what-is-a-limit',
    title: 'What Is a Limit?',
    tutorial: `A **limit** asks what value $f(x)$ heads toward as $x$ gets close to $a$, not what happens at $a$ itself. The function can have a hole at $a$ and still have a limit. If the values settle on $L$ from both sides, we write $$\\lim_{x \\to a} f(x) = L$$`,
    tryIt: 'Drag X toward the hole from each side and watch the red gap shrink. Then turn on the redefined point: the limit does not move.',
    viz: {
      view: { x: [-2.5, 4.2], y: [-1.5, 6], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'square', options: { square: '(x²−1)/(x−1)', sine: 'sin(2x)/x', cube: '(x³−1)/(x−1)' } },
        moved: { label: 'Redefine f(a)', type: 'toggle', value: false },
      },
      points: {
        X: { x: 2.8, y: 0, color: 'red', labelDir: [8, 18], constrain: (p, s) => [clamp(p.x, -2, LIMITS[s.fn].xMax), 0] },
      },
      draw(g, s) {
        const c = LIMITS[s.fn];
        s.X.x = clamp(s.X.x, -2, c.xMax);
        const x = s.X.x;
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        g.segment([g.view.xmin, c.L], [g.view.xmax, c.L], { color: 'green', dash: true, width: 1.5 });
        g.plot(c.f, { color: 'blue' });
        hole(g, [c.a, c.L], 'blue');
        if (s.moved) g.point([c.a, c.L + 1.5], { color: 'purple', label: 'f(a)', labelDir: [10, -10] });
        if (Math.abs(x - c.a) > 1e-3) {
          const y = c.f(x);
          g.segment([x, 0], [x, y], { color: 'muted', dash: true, width: 1.5 });
          g.segment([x, y], [x, c.L], { color: 'red', width: 4, alpha: 0.7 });
          g.point([x, y], { color: 'red' });
        }
        // At the right end of the dashed line, where none of the curves pass near L.
        g.text([g.view.xmax, c.L], `L = ${c.L}`, { color: 'green', align: 'right', baseline: 'bottom', dx: -10, dy: -6, size: 15, bold: true });
      },
      readout(s) {
        const c = LIMITS[s.fn];
        const x = s.X.x;
        const lines = [`$f(x) = ${c.tex}$`, `$a = ${c.a}, \\quad L = ${c.L}$`];
        if (Math.abs(x - c.a) <= 1e-3) lines.push(`At $x = a$ the formula gives $\\tfrac{0}{0}$.`);
        else {
          const y = c.f(x);
          lines.push(`$x = ${fmt(x, 3)}$`, `$f(x) = ${fmt(y, 3)}$`, `Gap to $L$: $${fmt(Math.abs(y - c.L), 3)}$`);
        }
        lines.push(s.moved ? `$f(a) = ${c.L + 1.5}$, yet the limit is still $${c.L}$.` : `$f(a)$ has no value here.`);
        return lines;
      },
    },
    quiz: [
      { q: 'Find $\\lim_{x \\to 3} \\frac{x^2 - 9}{x - 3}$.', options: ['$6$', '$0$', '$3$', 'It does not exist'], answer: 0, explain: 'For $x \\ne 3$, $\\frac{x^2-9}{x-3} = x + 3$, which approaches $6$.' },
      { q: 'Near $x = 2$ the values of $f$ approach $3$, but $f(2) = 5$. What is $\\lim_{x \\to 2} f(x)$?', options: ['$3$', '$5$', '$4$', 'It does not exist'], answer: 0, explain: 'The limit depends only on values near $2$, not on the value at $2$.' },
      { q: 'Find $\\lim_{x \\to 0} \\frac{\\sin 2x}{x}$.', options: ['$2$', '$1$', '$0$', 'There is no limit because the formula fails at $0$'], answer: 0, explain: '$\\frac{\\sin 2x}{x} = 2 \\cdot \\frac{\\sin 2x}{2x}$, and $\\frac{\\sin u}{u} \\to 1$ as $u \\to 0$, so the limit is $2$.' },
    ],
  },
  {
    id: 'one-sided-limits',
    title: 'One-Sided Limits',
    tutorial: `A **one-sided limit** approaches $a$ from just one direction: $x \\to a^-$ comes from the left and $x \\to a^+$ from the right. A function with a jump can have different one-sided limits. The two-sided limit exists only when both one-sided limits exist and agree.`,
    tryIt: 'Walk L and R in toward x = 1, then set the jump to 0. The two sides meet, and the two-sided limit appears.',
    viz: {
      view: { x: [-3, 4.5], y: [-1.5, 6], lockAspect: false },
      params: {
        j: { label: 'Jump size', min: -2, max: 2, step: 0.5, value: 1.5 },
      },
      points: {
        L: { x: -1, y: 0, color: 'blue', labelDir: [-4, 20], constrain: (p) => [clamp(p.x, -2.5, 0.98), 0] },
        R: { x: 3, y: 0, color: 'red', labelDir: [4, 20], constrain: (p) => [clamp(p.x, 1.02, 4), 0] },
      },
      draw(g, s) {
        const left = (x) => 0.5 * x + 1;
        const right = (x) => 0.5 * x + 1 + s.j;
        const flat = Math.abs(s.j) < 1e-9;
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        g.segment([1, g.view.ymin], [1, g.view.ymax], { color: 'faint', dash: true, width: 1 });
        g.plot(left, { from: g.view.xmin, to: 1, color: 'blue' });
        g.plot(right, { from: 1, to: g.view.xmax, color: 'red' });
        if (!flat) hole(g, [1, 1.5], 'blue');
        g.point([1, 1.5 + s.j], { color: 'red' });
        const ly = left(s.L.x);
        const ry = right(s.R.x);
        g.segment([s.L.x, 0], [s.L.x, ly], { color: 'blue', dash: true, width: 1.5 });
        g.segment([s.R.x, 0], [s.R.x, ry], { color: 'red', dash: true, width: 1.5 });
        g.arrow([s.L.x, ly], [Math.max(s.L.x, 0.92), left(Math.max(s.L.x, 0.92))], { color: 'blue', width: 3, alpha: 0.55 });
        g.arrow([s.R.x, ry], [Math.min(s.R.x, 1.08), right(Math.min(s.R.x, 1.08))], { color: 'red', width: 3, alpha: 0.55 });
        g.point([s.L.x, ly], { color: 'blue', label: fmt(ly), labelDir: [-10, -14], math: false });
        g.point([s.R.x, ry], { color: 'red', label: fmt(ry), labelDir: [10, -14], math: false });
      },
      readout(s) {
        const l = 1.5;
        const r = 1.5 + s.j;
        const same = Math.abs(s.j) < 1e-9;
        return [
          `$\\lim_{x \\to 1^-} f(x) = ${fmt(l)}$`,
          `$\\lim_{x \\to 1^+} f(x) = ${fmt(r)}$`,
          same ? `Both sides agree, so $\\lim_{x \\to 1} f(x) = ${fmt(l)}$.` : `The sides disagree, so the two-sided limit **does not exist**.`,
        ];
      },
    },
    quiz: [
      { q: 'For $f(x) = \\frac{|x|}{x}$, what is $\\lim_{x \\to 0^+} f(x)$?', options: ['$1$', '$-1$', '$0$', 'It does not exist'], answer: 0, explain: 'For $x > 0$, $|x| = x$, so $f(x) = 1$ everywhere on the right.' },
      { q: 'Let $f(x) = x^2$ for $x < 2$ and $f(x) = x + 1$ for $x \\ge 2$. What are the one-sided limits at $2$?', options: ['Left $4$, right $3$', 'Left $3$, right $4$', 'Both $4$', 'Both $3$'], answer: 0, explain: 'From the left use $x^2 \\to 4$. From the right use $x + 1 \\to 3$.' },
      { q: 'At $a$, the left limit is $5$, the right limit is $5$, and $f(a) = 2$. What is $\\lim_{x \\to a} f(x)$?', options: ['$5$', '$2$', '$3.5$', 'It does not exist'], answer: 0, explain: 'Both one-sided limits equal $5$, so the limit is $5$. The value $f(a)$ plays no part.' },
    ],
  },
  {
    id: 'continuity',
    title: 'Continuity',
    tutorial: `A function is **continuous** at $a$ when three things hold: $f(a)$ exists, the limit at $a$ exists, and they are equal. A graph you can draw without lifting the pencil is continuous. Holes and jumps each break one of the three conditions.`,
    tryIt: 'Repair the graph at x = 2. Set the jump to 0, then drag the purple point onto the hole until all three checks pass.',
    viz: {
      view: { x: [-1, 5.5], y: [-1.5, 6], lockAspect: false },
      params: {
        j: { label: 'Jump size', min: -2, max: 2, step: 0.5, value: 1 },
        gone: { label: 'Remove the point', type: 'toggle', value: false },
      },
      points: {
        V: {
          x: 2, y: 3.75, color: 'purple', label: 'f(2)', labelDir: [12, -12],
          visible: (s) => !s.gone,
          constrain: (p, s) => {
            const y = clamp(p.y, -1, 5.5);
            return [2, Math.abs(s.j) < 1e-9 && Math.abs(y - 1.5) < 0.2 ? 1.5 : y];
          },
        },
      },
      draw(g, s) {
        const right = (x) => contBase(x) + s.j;
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        g.plot(contBase, { from: -0.5, to: 2, color: 'blue' });
        g.plot(right, { from: 2, to: 5.2, color: 'blue' });
        hole(g, [2, 1.5], 'blue');
        if (Math.abs(s.j) > 1e-9) hole(g, [2, 1.5 + s.j], 'blue');
      },
      readout(s) {
        const hasValue = !s.gone;
        const hasLimit = Math.abs(s.j) < 1e-9;
        const equal = hasValue && hasLimit && Math.abs(s.V.y - 1.5) < 1e-9;
        return [
          hasValue ? `$f(2) = ${fmt(s.V.y)}$` : `$f(2)$ has no value.`,
          hasLimit ? `$\\lim_{x \\to 2} f(x) = 1.5$` : `Left limit $1.5$, right limit $${fmt(1.5 + s.j)}$`,
          `$${mark(hasValue)}$ $f(2)$ exists`,
          `$${mark(hasLimit)}$ the limit exists`,
          `$${mark(equal)}$ they are equal`,
          equal ? `**Continuous at 2.**` : `**Not continuous at 2.**`,
        ];
      },
    },
    quiz: [
      { q: 'Let $f(x) = \\frac{x^2 - 4}{x - 2}$ for $x \\ne 2$. What value of $f(2)$ makes $f$ continuous at $2$?', options: ['$4$', '$2$', '$0$', 'No value works'], answer: 0, explain: 'For $x \\ne 2$, $f(x) = x + 2$, so the limit at $2$ is $4$. Defining $f(2) = 4$ fills the hole.' },
      { q: 'Let $f(x) = x + k$ for $x < 1$ and $f(x) = 2x$ for $x \\ge 1$. For which $k$ is $f$ continuous at $1$?', options: ['$k = 1$', '$k = 2$', '$k = 0$', '$k = -1$'], answer: 0, explain: 'The left limit is $1 + k$ and the right limit is $2$, so $1 + k = 2$.' },
      { q: 'At $a$, the left limit is $1$, the right limit is $3$, and $f(a) = 3$. Which condition for continuity fails?', options: ['The limit at $a$ does not exist', '$f(a)$ does not exist', 'Nothing fails, because $f(a)$ matches the right limit', 'The function is not a polynomial'], answer: 0, explain: 'The one-sided limits differ, so the two-sided limit does not exist. Matching only one side is not enough.' },
    ],
  },
  {
    id: 'secant-to-tangent',
    title: 'From Secant to Tangent',
    tutorial: `A **secant** line passes through two points on a curve, and its slope is $\\frac{\\Delta y}{\\Delta x}$. Slide the second point toward the first and the secant turns. In the limit it becomes the **tangent** line, which touches the curve at that point and shows its direction there.`,
    tryIt: 'Drag Q slowly toward P from the right, then from the left. Both ways, the secant slope closes in on the same number.',
    viz: {
      view: { x: [-4.5, 4.5], y: [-4, 6], lockAspect: false },
      params: {
        tangent: { label: 'Show tangent', type: 'toggle', value: true },
      },
      points: {
        P: { x: 1, y: curveS(1), color: 'blue', labelDir: [-16, -14], constrain: (p) => { const x = clamp(p.x, -3, 3); return [x, curveS(x)]; } },
        Q: { x: 3, y: curveS(3), color: 'red', labelDir: [12, -12], constrain: (p) => { const x = clamp(p.x, -3.5, 3.5); return [x, curveS(x)]; } },
      },
      draw(g, s) {
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        g.plot(curveS, { color: 'ink', width: 2.5 });
        const m = slopeS(s.P.x);
        if (s.tangent) g.line(s.P, [s.P.x + 1, s.P.y + m], { color: 'green', width: 2, dash: true });
        const dx = s.Q.x - s.P.x;
        if (Math.abs(dx) > 0.01) {
          g.line(s.P, s.Q, { color: 'purple', width: 2.5 });
          g.segment(s.P, [s.Q.x, s.P.y], { color: 'orange', width: 2.5 });
          g.segment([s.Q.x, s.P.y], s.Q, { color: 'orange', width: 2.5 });
          if (Math.abs(dx) > 0.7) g.text([(s.P.x + s.Q.x) / 2, s.P.y], `Δx = ${fmt(dx)}`, { color: 'orange', size: 13, align: 'center', dy: 16 });
          if (Math.abs(s.Q.y - s.P.y) > 0.8) g.text([s.Q.x, (s.P.y + s.Q.y) / 2], `Δy = ${fmt(s.Q.y - s.P.y)}`, { color: 'orange', size: 13, dx: dx > 0 ? 8 : -8, align: dx > 0 ? 'left' : 'right', baseline: 'middle' });
        }
      },
      readout(s) {
        const dx = s.Q.x - s.P.x;
        const lines = [];
        if (Math.abs(dx) > 0.01) lines.push(`Secant slope: $\\frac{${fmt(s.Q.y - s.P.y, 3)}}{${fmt(dx, 3)}} = ${fmt((s.Q.y - s.P.y) / dx, 3)}$`);
        else lines.push('The points coincide, so there is no secant.');
        lines.push(`Tangent slope at $P$: $${fmt(slopeS(s.P.x), 3)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is the slope of the secant to $y = x^2$ between $x = 1$ and $x = 3$?', options: ['$4$', '$2$', '$8$', '$6$'], answer: 0, explain: '$\\frac{9 - 1}{3 - 1} = \\frac{8}{2} = 4$.' },
      { q: 'What is the slope of the secant to $y = x^2$ between $x = 2$ and $x = 2.1$?', options: ['$4.1$', '$4$', '$0.41$', '$4.41$'], answer: 0, explain: '$\\frac{4.41 - 4}{0.1} = \\frac{0.41}{0.1} = 4.1$.' },
      { q: 'As $Q$ slides along a smooth curve toward $P$, the secant slope approaches what?', options: ['The slope of the tangent at $P$', 'Zero', 'The slope of the line from the origin to $P$', 'Infinity'], answer: 0, explain: 'The tangent slope is defined as this limit of secant slopes.' },
    ],
  },
  {
    id: 'derivative-as-a-limit',
    title: 'The Derivative as a Limit',
    tutorial: `The **derivative** of $f$ at $a$, its instantaneous rate of change, is the limit of the secant slope as the gap $h$ shrinks to zero: $$f'(a) = \\lim_{h \\to 0}\\frac{f(a+h)-f(a)}{h}$$ The quotient cannot be evaluated at $h = 0$, since that gives $0/0$, so the limit supplies the value.`,
    tryIt: 'This graph plots the secant slope against h. Drag h toward 0 from both sides and watch the height approach the hole. Try the straight line too.',
    viz: {
      view: { x: [-1.8, 1.8], y: [-5, 11], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'x2', options: { x2: 'x²', x3: 'x³', lin: '3x' } },
        a: { label: '$a$', min: -1, max: 1, step: 0.1, value: 0.5 },
      },
      points: {
        H: { x: 1, y: 0, color: 'red', label: 'h', labelDir: [10, 20], constrain: (p) => [clamp(p.x, -1.5, 1.5), 0] },
      },
      draw(g, s) {
        const c = QUOTIENTS[s.fn];
        const q = (h) => (Math.abs(h) < 1e-6 ? NaN : (c.f(s.a + h) - c.f(s.a)) / h);
        const target = c.d(s.a);
        g.grid({ xStep: 0.5, yStep: 2 });
        g.axes({ xStep: 0.5, yStep: 2, xLabel: 'h', yLabel: 'slope' });
        g.segment([g.view.xmin, target], [g.view.xmax, target], { color: 'green', dash: true, width: 1.5 });
        g.plot(q, { color: 'purple' });
        hole(g, [0, target], 'green');
        const h = s.H.x;
        if (Math.abs(h) > 1e-3) {
          const y = q(h);
          g.segment([h, 0], [h, y], { color: 'muted', dash: true, width: 1.5 });
          g.point([h, y], { color: 'red' });
        }
        g.text([0, target], `f′(a) = ${fmt(target)}`, { color: 'green', dx: 12, dy: -14, size: 15, bold: true });
      },
      readout(s) {
        const c = QUOTIENTS[s.fn];
        const a = s.a;
        const h = s.H.x;
        const lines = [`$f(x) = ${c.tex}$, $\\;a = ${fmt(a)}$`];
        if (Math.abs(h) > 1e-3) {
          const fa = c.f(a);
          const fh = c.f(a + h);
          lines.push(`$h = ${fmt(h, 3)}$`);
          lines.push(`$\\frac{${fmt(fh, 3)} - (${fmt(fa, 3)})}{${fmt(h, 3)}} = ${fmt((fh - fa) / h, 3)}$`);
        } else {
          lines.push('At $h = 0$ the quotient is $0/0$.');
        }
        lines.push(`$f'(${fmt(a)}) = ${fmt(c.d(a), 3)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is $\\lim_{h \\to 0}\\frac{(3+h)^2 - 9}{h}$?', options: ['$6$', '$9$', '$3$', '$6 + h$'], answer: 0, explain: '$\\frac{9 + 6h + h^2 - 9}{h} = 6 + h$, and this approaches $6$.' },
      { q: 'If $f(x) = 5x - 2$, what is $f\'(x)$?', options: ['$5$', '$-2$', '$5x$', '$0$'], answer: 0, explain: 'A straight line has the same slope everywhere: $\\frac{5(x+h) - 2 - (5x - 2)}{h} = 5$.' },
      { q: 'Why can you not just substitute $h = 0$ into the difference quotient?', options: ['It gives $0/0$, which has no value', 'It gives $\\infty$', 'The result is always $0$', 'Because $h$ must be negative'], answer: 0, explain: 'Both numerator and denominator become $0$. The limit is what gives a meaning to the value there.' },
    ],
  },
  {
    id: 'derivative-function-live',
    title: 'The Derivative Function, Drawn Live',
    tutorial: `The derivative is a new function: feed it $x$ and it returns the slope of $f$ at $x$. Walk along the curve and record each slope as a height in the lower panel. Where $f$ rises $f'$ is positive, where $f$ falls it is negative, and at a flat spot it is zero.`,
    tryIt: 'Press play on x and watch the lower graph being drawn. Compare the moment the tangent goes flat with where the lower trace crosses its zero line.',
    viz: {
      view: { x: [-3.4, 3.4], y: [-7.5, 7.5], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'cubic', options: { parabola: 'Parabola', cubic: 'Cubic', sine: 'Sine' } },
        x: { label: '$x$', min: -3, max: 3, step: 0.01, value: 1.2, play: { speed: 0.8, loop: true } },
        ghost: { label: "Show all of f′", type: 'toggle', value: false },
      },
      draw(g, s) {
        const c = LIVE[s.fn];
        const TOP = 4;
        const BOT = -4;
        const { xmin, xmax } = g.view;
        g.grid({ xStep: 1, yStep: 1, minor: false });
        g.segment([xmin, TOP], [xmax, TOP], { color: 'axis', width: 1.5 });
        g.segment([xmin, BOT], [xmax, BOT], { color: 'axis', width: 1.5 });
        for (let k = -3; k <= 3; k++) {
          g.segment([k, BOT - 0.12], [k, BOT + 0.12], { color: 'axis', width: 1.5 });
          g.text([k, BOT], String(k).replace('-', '−'), { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 6 });
        }
        g.textPx(10, 10, 'f(x)', { color: 'blue', size: 15, math: true, baseline: 'top' });
        g.textPx(10, g.height / 2 + 10, 'f′(x)', { color: 'red', size: 15, math: true, baseline: 'top' });
        g.plot((x) => TOP + c.f(x), { color: 'blue' });
        g.fillBetween((x) => BOT + Math.max(c.d(x), 0), () => BOT, xmin, s.x, { color: 'green', alpha: 0.25 });
        g.fillBetween((x) => BOT + Math.min(c.d(x), 0), () => BOT, xmin, s.x, { color: 'orange', alpha: 0.25 });
        if (s.ghost) g.plot((x) => BOT + c.d(x), { color: 'red', width: 1.5, dash: true, alpha: 0.5 });
        g.plot((x) => BOT + c.d(x), { from: xmin, to: s.x, color: 'red' });
        const y = c.f(s.x);
        const m = c.d(s.x);
        g.segment([s.x, g.view.ymin], [s.x, g.view.ymax], { color: 'faint', dash: true, width: 1 });
        g.segment([s.x - 0.8, TOP + y - m * 0.8], [s.x + 0.8, TOP + y + m * 0.8], { color: 'purple', width: 3 });
        g.point([s.x, TOP + y], { color: 'blue' });
        g.point([s.x, BOT + m], { color: 'red', size: 5.5 });
      },
      readout(s) {
        const c = LIVE[s.fn];
        const m = c.d(s.x);
        const trend = Math.abs(m) < 0.02 ? 'flat' : m > 0 ? 'rising' : 'falling';
        return [`$f(x) = ${c.tex}$`, `$f'(x) = ${c.dtex}$`, `$x = ${fmt(s.x)}$`, `$f(x) = ${fmt(c.f(s.x))}$`, `Slope: $f'(x) = ${fmt(m)}$`, `The curve is **${trend}** here.`];
      },
    },
    quiz: [
      { q: 'Where $f$ has a horizontal tangent, what does $f\'$ equal?', options: ['$0$', '$f(x)$', '$1$', 'It has no value'], answer: 0, explain: 'A horizontal tangent has slope $0$, and $f\'$ records the slope.' },
      { q: 'If $f$ is decreasing on an interval, what is the sign of $f\'$ there?', options: ['Negative', 'Positive', 'Zero', 'It can be either sign'], answer: 0, explain: 'A decreasing function has downhill tangents, so the slope is negative.' },
      { q: 'The derivative of $x^2$ is $2x$. At what $x$ is the tangent slope of $x^2$ equal to $6$?', options: ['$3$', '$6$', '$9$', '$12$'], answer: 0, explain: 'Solve $2x = 6$ to get $x = 3$.' },
    ],
  },
];
