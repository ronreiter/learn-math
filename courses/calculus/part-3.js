import { clamp, fmt } from '../../src/viz/mathutil.js';

const coef = (c, sym) => (Math.abs(c) < 1e-9 ? '' : `${c < 0 ? '+' : '-'} ${fmt(Math.abs(c))}${sym}`);

const FAMILIES = {
  cubic: {
    f: (x, b) => (x * x * x - 3 * b * x) / 2,
    d: (x, b) => (3 * x * x - 3 * b) / 2,
    crit: (b) => (b > 1e-9 ? [-Math.sqrt(b), Math.sqrt(b)] : Math.abs(b) <= 1e-9 ? [0] : []),
    tex: (b) => `\\tfrac{1}{2}x^3 ${coef(1.5 * b, 'x')}`,
    dtex: (b) => `\\tfrac{3}{2}x^2 ${coef(1.5 * b, '')}`,
  },
  quartic: {
    f: (x, b) => x ** 4 / 4 - b * x * x,
    d: (x, b) => x * x * x - 2 * b * x,
    crit: (b) => (b > 1e-9 ? [-Math.sqrt(2 * b), 0, Math.sqrt(2 * b)] : [0]),
    tex: (b) => `\\tfrac{1}{4}x^4 ${coef(b, 'x^2')}`,
    dtex: (b) => `x^3 ${coef(2 * b, 'x')}`,
  },
  abs: {
    f: (x, b) => 1.5 * Math.abs(x) - b,
    d: (x) => 1.5 * Math.sign(x),
    crit: () => [0],
    tex: (b) => `1.5|x| ${coef(b, '')}`,
    dtex: () => '\\pm 1.5',
  },
};
const critType = (fam, c, b) => {
  const l = fam.d(c - 1e-3, b);
  const r = fam.d(c + 1e-3, b);
  if (l > 0 && r < 0) return 'max';
  if (l < 0 && r > 0) return 'min';
  return 'flat';
};

const CONCAVE = {
  cubic: { tex: '\\tfrac{x^3}{6} - x', f: (x) => x * x * x / 6 - x, d: (x) => x * x / 2 - 1, dd: (x) => x, inflect: [0] },
  sine: { tex: '2\\sin x', f: (x) => 2 * Math.sin(x), d: (x) => 2 * Math.cos(x), dd: (x) => -2 * Math.sin(x), inflect: [-Math.PI, 0, Math.PI] },
  quartic: { tex: '\\tfrac{x^4}{12} - \\tfrac{x^2}{2}', f: (x) => x ** 4 / 12 - x * x / 2, d: (x) => x * x * x / 3 - x, dd: (x) => x * x - 1, inflect: [-1, 1] },
};

const boxV = (x, W, H) => x * (W - 2 * x) * (H - 2 * x);
const boxDV = (x, W, H) => 12 * x * x - 4 * (W + H) * x + W * H;
const boxBest = (W, H) => ((W + H) - Math.sqrt((W + H) ** 2 - 3 * W * H)) / 6;
const SHEET_H = 8;
const GX = 16.5;
const VS = 0.08;

const MVT = {
  smooth: { f: (x) => Math.sin(x) + 0.3 * x, d: (x) => Math.cos(x) + 0.3 },
  corner: { f: (x) => Math.abs(x - 4) + 0.5, d: (x) => Math.sign(x - 4) },
};
const mvtRoots = (d, a, b, m) => {
  const roots = [];
  const N = 400;
  const g = (x) => d(x) - m;
  let px = a + 1e-6;
  let pv = g(px);
  for (let i = 1; i <= N; i++) {
    const x = a + ((b - a) * i) / N - (i === N ? 1e-6 : 0);
    const v = g(x);
    if (pv === 0 || pv * v < 0) {
      let lo = px;
      let hi = x;
      for (let k = 0; k < 50; k++) {
        const c = (lo + hi) / 2;
        if (g(lo) * g(c) <= 0) hi = c; else lo = c;
      }
      roots.push((lo + hi) / 2);
    }
    px = x;
    pv = v;
  }
  return roots;
};

const HOPITAL = {
  sin: { a: 0, tex: '\\frac{\\sin x}{x}', f: Math.sin, g: (x) => x, df: 1, dg: 1 },
  exp: { a: 0, tex: '\\frac{e^x - 1}{2x}', f: (x) => Math.exp(x) - 1, g: (x) => 2 * x, df: 1, dg: 2 },
  quad: { a: 1, tex: '\\frac{x^2 - 1}{x - 1}', f: (x) => x * x - 1, g: (x) => x - 1, df: 2, dg: 1 },
  log: { a: 1, tex: '\\frac{\\ln x}{x^2 - 1}', f: (x) => (x > 0 ? Math.log(x) : NaN), g: (x) => x * x - 1, df: 1, dg: 2 },
};

const LINEARS = {
  sqrt: { tex: '\\sqrt{x}', dom: [0.25, 6], f: Math.sqrt, d: (x) => 1 / (2 * Math.sqrt(x)), dd: (x) => -1 / (4 * x ** 1.5) },
  recip: { tex: '\\frac{1}{x}', dom: [0.3, 6], f: (x) => 1 / x, d: (x) => -1 / (x * x), dd: (x) => 2 / (x * x * x) },
  exp: { tex: 'e^x', dom: [-1.2, 1.7], f: Math.exp, d: Math.exp, dd: Math.exp },
  sin: { tex: '\\sin x', dom: [-1.2, 6], f: Math.sin, d: Math.cos, dd: (x) => -Math.sin(x) },
};

export default [
  {
    id: 'critical-points',
    title: 'Critical Points',
    tutorial: `A **critical point** of $f$ is an $x$ where $f'(x) = 0$ or $f'$ does not exist. Local maxima and minima can only occur there. Check the sign of $f'$ on each side: plus to minus means a maximum, minus to plus means a minimum, and no change means neither.`,
    tryIt: 'Slide b slowly down through 0 on the cubic: the maximum and minimum collide, then vanish. Then try the corner, where the slope never equals 0.',
    viz: {
      view: { x: [-2.6, 2.6], y: [-6.6, 6.5], lockAspect: false },
      params: {
        fam: { label: 'Family', type: 'select', value: 'cubic', options: { cubic: 'Cubic', quartic: 'Quartic', abs: 'Corner' } },
        b: { label: '$b$', min: -0.5, max: 2, step: 0.05, value: 1 },
      },
      points: {
        P: { x: 1.8, y: FAMILIES.cubic.f(1.8, 1), color: 'purple', labelDir: [12, -14], constrain: (p, s) => { const x = clamp(p.x, -2, 2); return [x, FAMILIES[s.fam].f(x, s.b)]; } },
      },
      draw(g, s) {
        const fam = FAMILIES[s.fam];
        s.P.y = fam.f(s.P.x, s.b);
        g.grid({ xStep: 0.5, yStep: 1 });
        g.axes({ xStep: 0.5, yStep: 2, xLabel: 'x', yLabel: 'y' });
        const crits = fam.crit(s.b);
        const { xmin, xmax, ymin } = g.view;
        const stops = [xmin, ...crits, xmax];
        for (let i = 0; i + 1 < stops.length; i++) {
          const m = (stops[i] + stops[i + 1]) / 2;
          const v = fam.d(m, s.b);
          g.rect(stops[i], ymin + 0.05, stops[i + 1] - stops[i], 0.55, { color: v > 0 ? 'green' : 'red', fill: true, fillAlpha: 0.45, stroke: false });
          if (stops[i + 1] - stops[i] > 0.35) g.text([m, ymin + 0.32], v > 0 ? "f′ > 0" : "f′ < 0", { color: v > 0 ? 'green' : 'red', size: 13, bold: true, align: 'center', baseline: 'middle' });
        }
        g.plot((x) => fam.f(x, s.b), { color: 'blue' });
        const label = { max: 'max', min: 'min', flat: 'flat' };
        const col = { max: 'orange', min: 'teal', flat: 'muted' };
        for (const c of crits) {
          const t = critType(fam, c, s.b);
          const y = fam.f(c, s.b);
          g.point([c, y], { color: col[t], size: 6 });
          g.text([c, y], label[t], { color: col[t], size: 14, bold: true, align: 'center', dy: t === 'min' ? 22 : -14 });
        }
        const x = s.P.x;
        if (s.fam !== 'abs' || Math.abs(x) > 1e-3) {
          const m = fam.d(x, s.b);
          g.segment([x - 0.4, s.P.y - 0.4 * m], [x + 0.4, s.P.y + 0.4 * m], { color: 'purple', width: 3 });
        }
      },
      readout(s) {
        const fam = FAMILIES[s.fam];
        const b = s.b;
        const x = s.P.x;
        const lines = [`$f(x) = ${fam.tex(b)}$`, `$f'(x) = ${fam.dtex(b)}$`];
        if (s.fam === 'abs' && Math.abs(x) < 1e-3) lines.push(`At $x = ${fmt(x)}$, $f'$ does not exist.`);
        else lines.push(`At $x = ${fmt(x)}$: $f' = ${fmt(fam.d(x, b), 3)}$`);
        const crits = fam.crit(b);
        if (!crits.length) lines.push('No critical points.');
        for (const c of crits) lines.push(`$x = ${fmt(c)}$: ${{ max: 'local max', min: 'local min', flat: 'neither' }[critType(fam, c, b)]}`);
        return lines;
      },
    },
    quiz: [
      { q: 'What are the critical points of $f(x) = x^3 - 12x$?', options: ['$x = \\pm 2$', '$x = 0$', '$x = \\pm 4$', '$x = \\pm\\sqrt{12}$'], answer: 0, explain: '$f\'(x) = 3x^2 - 12 = 0$ gives $x^2 = 4$.' },
      { q: 'At $c$, $f\'$ changes from negative to positive. What does $f$ have at $c$?', options: ['A local minimum', 'A local maximum', 'An inflection point only', 'Nothing special'], answer: 0, explain: 'The function falls and then rises, so $c$ is the bottom of a valley.' },
      { q: 'For $f(x) = x^3$, $f\'(0) = 0$. What happens at $x = 0$?', options: ['Neither a maximum nor a minimum', 'A local maximum', 'A local minimum', 'It is not a critical point'], answer: 0, explain: '$f\'(x) = 3x^2 \\ge 0$ on both sides, so there is no sign change and $f$ keeps rising.' },
    ],
  },
  {
    id: 'concavity',
    title: 'Concavity and the Second Derivative',
    tutorial: `The **second derivative** $f''$ measures how the slope changes. Where $f'' > 0$ the graph is **concave up** and bends like a cup, and where $f'' < 0$ it is **concave down** and bends like a cap. An **inflection point** is where the bending switches. At a critical point, $f'' < 0$ signals a maximum.`,
    tryIt: 'Drag P across the curve. The purple circle hugs the curve on its inner side, then flips over as P crosses an inflection point.',
    viz: {
      view: { x: [-4, 4], y: [-3.4, 3.4] },
      params: {
        fn: { label: 'Function', type: 'select', value: 'cubic', options: { cubic: 'Cubic', sine: 'Sine', quartic: 'Quartic' } },
      },
      points: {
        P: { x: -2, y: CONCAVE.cubic.f(-2), color: 'blue', labelDir: [12, -14], constrain: (p, s) => { const x = clamp(p.x, -3, 3); return [x, CONCAVE[s.fn].f(x)]; } },
      },
      draw(g, s) {
        const c = CONCAVE[s.fn];
        s.P.y = c.f(s.P.x);
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        const { xmin, xmax } = g.view;
        const stops = [xmin, ...c.inflect.filter((x) => x > xmin && x < xmax), xmax];
        for (let i = 0; i + 1 < stops.length; i++) {
          const up = c.dd((stops[i] + stops[i + 1]) / 2) > 0;
          g.plot(c.f, { from: stops[i], to: stops[i + 1], color: up ? 'green' : 'orange', width: 3.5 });
        }
        for (const x of c.inflect) if (x > xmin && x < xmax) g.point([x, c.f(x)], { color: 'ink', size: 5 });
        const x = s.P.x;
        const y = s.P.y;
        const m = c.d(x);
        const k = c.dd(x);
        g.line([x, y], [x + 1, y + m], { color: 'muted', width: 1.5, dash: true });
        if (Math.abs(k) > 1e-6) {
          const R = (1 + m * m) ** 1.5 / Math.abs(k);
          if (R <= 3.2) {
            const nl = Math.sqrt(1 + m * m);
            const dir = k > 0 ? 1 : -1;
            g.circle([x - (dir * R * m) / nl, y + (dir * R) / nl], R, { color: 'purple', width: 2, alpha: 0.7 });
          }
        }
      },
      readout(s) {
        const c = CONCAVE[s.fn];
        const x = s.P.x;
        const k = c.dd(x);
        const verdict = Math.abs(k) < 1e-3 ? 'an **inflection point**' : k > 0 ? '**concave up**' : '**concave down**';
        return [`$f(x) = ${c.tex}$`, `$x = ${fmt(x)}$`, `$f'(x) = ${fmt(c.d(x), 3)}$`, `$f''(x) = ${fmt(k, 3)}$`, `The curve is ${verdict} here.`];
      },
    },
    quiz: [
      { q: 'Where is $f(x) = x^3 - 3x$ concave up?', options: ['$x > 0$', '$x < 0$', '$|x| > 1$', '$x > 1$'], answer: 0, explain: '$f\'\'(x) = 6x$, which is positive exactly when $x > 0$.' },
      { q: 'Where are the inflection points of $f(x) = x^4 - 4x^3$?', options: ['$x = 0$ and $x = 2$', '$x = 0$ and $x = 3$', '$x = 2$ only', '$x = 0$ only'], answer: 0, explain: '$f\'\'(x) = 12x^2 - 24x = 12x(x - 2)$, and its sign changes at both $0$ and $2$. Note that $x = 3$ is a critical point, not an inflection point.' },
      { q: 'At $c$, $f\'(c) = 0$ and $f\'\'(c) = 4$. What does $f$ have at $c$?', options: ['A local minimum', 'A local maximum', 'An inflection point', 'The test gives no information'], answer: 0, explain: 'The graph is flat and concave up there, so it is the bottom of a cup.' },
    ],
  },
  {
    id: 'optimization',
    title: 'Optimization',
    tutorial: `To **optimize**, write the quantity as a function of one variable, find where its derivative is zero, and compare that point with the ends of the allowed range. Cut squares of side $x$ from a sheet and fold up the sides to get a box with volume $$V(x) = x(W-2x)(H-2x)$$`,
    tryIt: 'Drag the handle to change the cut. The box volume rises and then falls. Find the top of the curve, where the slope is 0, then change the sheet width.',
    viz: {
      view: { x: [-1, 27.5], y: [-1.8, 10] },
      params: {
        W: { label: 'Sheet width $W$', min: 8, max: 14, step: 0.5, value: 12 },
      },
      points: {
        C: {
          x: 3, y: SHEET_H - 3, color: 'red', label: 'x', labelDir: [14, 14],
          constrain: (p) => { const x = clamp((p.x + SHEET_H - p.y) / 2, 0.1, 3.9); return [x, SHEET_H - x]; },
        },
      },
      draw(g, s) {
        const x = s.C.x;
        const W = s.W;
        const H = SHEET_H;
        g.rect(0, 0, W, H, { color: 'muted', width: 1.5, dash: true });
        for (const [cx, cy] of [[0, 0], [W - x, 0], [0, H - x], [W - x, H - x]]) g.rect(cx, cy, x, x, { color: 'red', fill: true, fillAlpha: 0.2, width: 1 });
        g.rect(x, x, W - 2 * x, H - 2 * x, { color: 'blue', fill: true, width: 2 });
        g.rect(x, 0, W - 2 * x, x, { color: 'teal', fill: true, fillAlpha: 0.12, width: 1 });
        g.rect(x, H - x, W - 2 * x, x, { color: 'teal', fill: true, fillAlpha: 0.12, width: 1 });
        g.rect(0, x, x, H - 2 * x, { color: 'teal', fill: true, fillAlpha: 0.12, width: 1 });
        g.rect(W - x, x, x, H - 2 * x, { color: 'teal', fill: true, fillAlpha: 0.12, width: 1 });
        g.text([W / 2, H / 2], 'base', { color: 'blue', size: 15, bold: true, align: 'center', baseline: 'middle' });
        g.text([W / 2, -0.55], `W = ${fmt(W)}`, { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
        const best = boxBest(W, H);
        const px = (t) => GX + 2.5 * t;
        const py = (v) => v * VS;
        g.segment([GX, 0], [GX + 10.5, 0], { color: 'axis', width: 1.5 });
        g.segment([GX, 0], [GX, 8.6], { color: 'axis', width: 1.5 });
        for (let t = 1; t <= 4; t++) {
          g.segment([px(t), -0.1], [px(t), 0.1], { color: 'axis', width: 1.5 });
          g.text([px(t), 0], String(t), { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 6 });
        }
        for (let v = 20; v <= 100; v += 20) {
          g.segment([GX - 0.1, py(v)], [GX + 0.1, py(v)], { color: 'axis', width: 1.5 });
          g.text([GX, py(v)], String(v), { color: 'muted', size: 12, align: 'right', baseline: 'middle', dx: -6 });
        }
        g.text([GX + 10.5, 0], 'x', { color: 'axis', size: 15, math: true, dy: -8 });
        g.text([GX, 8.6], 'V', { color: 'axis', size: 15, math: true, dx: 8, dy: 4 });
        g.curve((t) => [px(t), py(boxV(t, W, H))], 0, 4, { color: 'blue' });
        const yBest = boxV(best, W, H);
        g.segment([px(best), 0], [px(best), py(yBest)], { color: 'green', dash: true, width: 1.5 });
        g.point([px(best), py(yBest)], { color: 'green', size: 5 });
        g.text([px(best), py(yBest)], 'max', { color: 'green', size: 13, bold: true, align: 'center', dy: -12 });
        const v = boxV(x, W, H);
        const slope = (boxDV(x, W, H) * VS) / 2.5;
        g.segment([px(x) - 0.9, py(v) - 0.9 * slope], [px(x) + 0.9, py(v) + 0.9 * slope], { color: 'purple', width: 2.5 });
        g.point([px(x), py(v)], { color: 'red', size: 5.5 });
      },
      readout(s) {
        const x = s.C.x;
        const W = s.W;
        const best = boxBest(W, SHEET_H);
        return [
          `Base: $${fmt(W - 2 * x)} \\times ${fmt(SHEET_H - 2 * x)}$, height $${fmt(x)}$`,
          `$V = ${fmt(boxV(x, W, SHEET_H), 1)}$`,
          `$V'(x) = ${fmt(boxDV(x, W, SHEET_H), 1)}$`,
          `Best cut: $x \\approx ${fmt(best, 3)}$, $\\;V \\approx ${fmt(boxV(best, W, SHEET_H), 1)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Two positive numbers add to $20$. What is the largest possible value of their product?', options: ['$100$', '$75$', '$96$', '$20$'], answer: 0, explain: 'Maximize $P = x(20 - x)$. Then $P\' = 20 - 2x = 0$ gives $x = 10$, so $P = 100$.' },
      { q: 'From a $12$ by $12$ sheet, cut squares of side $x$ and fold a box. Which $x$ gives the largest volume?', options: ['$2$', '$3$', '$4$', '$6$'], answer: 0, explain: '$V = x(12 - 2x)^2$, so $V\' = (12 - 2x)(12 - 6x)$. The zeros are $x = 6$, which gives no box, and $x = 2$.' },
      { q: 'With $100$ m of fence you enclose a rectangle against a straight river, fencing only three sides. What is the largest area?', options: ['$1250$ m²', '$625$ m²', '$2500$ m²', '$1000$ m²'], answer: 0, explain: 'Let the sides from the river be $x$. Then $A = x(100 - 2x)$, $A\' = 100 - 4x = 0$ gives $x = 25$, and $A = 25 \\cdot 50 = 1250$.' },
    ],
  },
  {
    id: 'mean-value-theorem',
    title: 'The Mean Value Theorem',
    tutorial: `The **mean value theorem**: if $f$ is continuous on $[a, b]$ and differentiable inside, then at some $c$ between them the tangent is parallel to the chord: $$f'(c) = \\frac{f(b) - f(a)}{b - a}$$ If your average speed on a trip is 60, then at some instant your speed was exactly 60.`,
    tryIt: 'Drag A and B and watch the green tangents stay parallel to the chord. Then switch to the corner: with the kink inside the interval, no parallel tangent exists.',
    viz: {
      view: { x: [0, 8.4], y: [-1, 5], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'smooth', options: { smooth: 'Smooth', corner: 'With a corner' } },
      },
      points: {
        A: { x: 1, y: MVT.smooth.f(1), color: 'blue', labelDir: [-14, -14], constrain: (p, s) => { const x = clamp(p.x, 0.3, Math.max(0.3, s.B.x - 0.4)); return [x, MVT[s.fn].f(x)]; } },
        B: { x: 6.5, y: MVT.smooth.f(6.5), color: 'blue', labelDir: [10, -14], constrain: (p, s) => { const x = clamp(p.x, Math.min(8, s.A.x + 0.4), 8); return [x, MVT[s.fn].f(x)]; } },
      },
      draw(g, s) {
        const c = MVT[s.fn];
        s.A.y = c.f(s.A.x);
        s.B.y = c.f(s.B.x);
        const a = s.A.x;
        const b = s.B.x;
        const m = (s.B.y - s.A.y) / (b - a);
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        g.plot(c.f, { from: 0.1, to: 8.3, color: 'ink' });
        g.line(s.A, s.B, { color: 'purple', width: 2 });
        if (s.fn === 'smooth') {
          for (const r of mvtRoots(c.d, a, b, m)) {
            g.line([r, c.f(r)], [r + 1, c.f(r) + m], { color: 'green', width: 2 });
            g.point([r, c.f(r)], { color: 'green', size: 5 });
          }
        } else if (a >= 4 || b <= 4) {
          g.segment(s.A, s.B, { color: 'green', width: 4, alpha: 0.5 });
        } else {
          g.point([4, 0.5], { color: 'red', size: 6 });
          g.text([4, 0.5], 'corner', { color: 'red', size: 14, bold: true, align: 'center', dy: 22 });
        }
      },
      readout(s) {
        const c = MVT[s.fn];
        const a = s.A.x;
        const b = s.B.x;
        const m = (s.B.y - s.A.y) / (b - a);
        const lines = [`Chord slope: $${fmt(m, 3)}$`];
        if (s.fn === 'smooth') {
          const roots = mvtRoots(c.d, a, b, m);
          lines.push(roots.length ? `$c \\approx ${roots.map((r) => fmt(r, 3)).join(',\\; ')}$` : 'No tangent found in this interval.');
          for (const r of roots.slice(0, 1)) lines.push(`$f'(c) \\approx ${fmt(c.d(r), 3)}$`);
        } else if (a >= 4 || b <= 4) {
          lines.push('Both points are on one straight side, so every $c$ between them works.');
        } else {
          lines.push('$f\'$ is only ever $-1$ or $1$, so no tangent matches this chord.', '$f$ is not differentiable at $x = 4$.');
        }
        return lines;
      },
    },
    quiz: [
      { q: 'For $f(x) = x^2$ on $[1, 3]$, which $c$ satisfies the mean value theorem?', options: ['$2$', '$1$', '$3$', '$4$'], answer: 0, explain: 'The chord slope is $\\frac{9 - 1}{2} = 4$. Then $2c = 4$ gives $c = 2$.' },
      { q: 'For $f(x) = x^3$ on $[0, 3]$, which $c$ satisfies the mean value theorem?', options: ['$\\sqrt{3}$', '$1.5$', '$3$', '$\\sqrt{2}$'], answer: 0, explain: 'The chord slope is $\\frac{27}{3} = 9$. Then $3c^2 = 9$ gives $c = \\sqrt{3}$.' },
      { q: 'Why can the mean value theorem fail for $f(x) = |x|$ on $[-1, 2]$?', options: ['$f$ is not differentiable at $x = 0$', '$f$ is not continuous on the interval', 'The interval is too long', 'The chord is horizontal'], answer: 0, explain: 'The chord slope is $\\frac{1}{3}$, but $f\'$ is only $\\pm 1$ where it exists. The hypothesis fails at the corner.' },
    ],
  },
  {
    id: 'lhopital-rule',
    title: "L'Hopital's Rule",
    tutorial: `**L'Hopital's rule**: if $f$ and $g$ are differentiable near $a$ and both approach 0 there, then $$\\lim_{x \\to a}\\frac{f(x)}{g(x)} = \\lim_{x \\to a}\\frac{f'(x)}{g'(x)}$$ when the right side exists. Zoom in far enough and both curves look like straight lines through the same point, so their ratio is just the ratio of their slopes. It also covers the form $\\infty/\\infty$.`,
    tryIt: 'Push the zoom up. Both curves straighten onto the dashed lines, and the ratio at x approaches the ratio of the slopes.',
    viz: {
      view: { x: [-4, 4], y: [-3, 3] },
      params: {
        fn: { label: 'Limit', type: 'select', value: 'exp', options: { exp: '(eˣ−1)/(2x)', sin: 'sin(x)/x', quad: '(x²−1)/(x−1)', log: 'ln(x)/(x²−1)' } },
        z: { label: 'Zoom', min: 0, max: 2, step: 0.02, value: 0.3, play: { speed: 0.4, loop: true } },
      },
      points: {
        P: { x: 1, y: 0, color: 'purple', label: 'x', labelDir: [10, 20], constrain: (p) => [clamp(p.x, -3.5, 3.5), 0] },
      },
      draw(g, s) {
        const c = HOPITAL[s.fn];
        const k = 3 / (2 * 10 ** -s.z);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.line([0, 0], [1, c.df], { color: 'blue', dash: true, width: 1.5, alpha: 0.6 });
        g.line([0, 0], [1, c.dg], { color: 'red', dash: true, width: 1.5, alpha: 0.6 });
        g.plot((X) => c.f(c.a + X / k) * k, { color: 'blue' });
        g.plot((X) => c.g(c.a + X / k) * k, { color: 'red' });
        const X = s.P.x;
        const x = c.a + X / k;
        const F = c.f(x);
        const G = c.g(x);
        if (Number.isFinite(F) && Number.isFinite(G) && Math.abs(X) > 1e-3) {
          const { ymin, ymax } = g.view;
          const fy = F * k;
          const gy = G * k;
          g.segment([X, 0], [X, clamp(fy, ymin, ymax)], { color: 'blue', width: 3, alpha: 0.6 });
          g.segment([X, 0], [X, clamp(gy, ymin, ymax)], { color: 'red', width: 3, alpha: 0.4 });
          if (fy >= ymin && fy <= ymax) g.point([X, fy], { color: 'blue', label: 'f', labelDir: [10, -10] });
          if (gy >= ymin && gy <= ymax) g.point([X, gy], { color: 'red', label: 'g', labelDir: [10, 14] });
        }
        g.textPx(10, 10, `window: x within ${fmt(2 * 10 ** -s.z, 3)} of ${c.a}`, { color: 'muted', size: 13, baseline: 'top' });
      },
      readout(s) {
        const c = HOPITAL[s.fn];
        const k = 3 / (2 * 10 ** -s.z);
        const X = s.P.x;
        const x = c.a + X / k;
        const F = c.f(x);
        const G = c.g(x);
        const lines = [`$${c.tex}$ at $x \\to ${c.a}$`];
        if (Math.abs(X) < 1e-3) lines.push('At $x = a$ both are $0$: the form $\\frac{0}{0}$.');
        else if (!Number.isFinite(F) || !Number.isFinite(G)) lines.push('$x$ is outside the domain here.');
        else lines.push(`$x = ${fmt(x, 4)}$`, `$f = ${fmt(F, 4)}$, $\\;g = ${fmt(G, 4)}$`, `$\\frac{f}{g} \\approx ${fmt(F / G, 4)}$`);
        lines.push(`$\\frac{f'(a)}{g'(a)} = \\frac{${c.df}}{${c.dg}} = ${fmt(c.df / c.dg, 3)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'Find $\\lim_{x \\to 0}\\frac{\\sin 3x}{x}$.', options: ['$3$', '$1$', '$0$', '$\\frac{1}{3}$'], answer: 0, explain: 'L\'Hopital gives $\\frac{3\\cos 3x}{1} \\to 3$.' },
      { q: 'Find $\\lim_{x \\to 0}\\frac{e^x - 1 - x}{x^2}$.', options: ['$\\frac{1}{2}$', '$1$', '$0$', '$2$'], answer: 0, explain: 'Apply the rule twice: $\\frac{e^x - 1}{2x}$ is still $\\frac{0}{0}$, then $\\frac{e^x}{2} \\to \\frac{1}{2}$.' },
      { q: 'Can L\'Hopital be applied directly to $\\lim_{x \\to 1}\\frac{x^2 + 1}{x - 1}$?', options: ['No, the numerator is $2$, so it is not $\\frac{0}{0}$', 'Yes, and the limit is $2$', 'Yes, and the limit is $0$', 'Yes, and the limit is $1$'], answer: 0, explain: 'At $x = 1$ the numerator is $2$ and the denominator is $0$. Differentiating here gives a wrong answer.' },
    ],
  },
  {
    id: 'linear-approximation',
    title: 'Linear Approximation',
    tutorial: `Near $x = a$ a smooth curve is almost its tangent line, so $$f(x) \\approx f(a) + f'(a)(x - a)$$ This **linear approximation** replaces a hard value by an easy one. The error grows roughly like $(x - a)^2$, so halving the distance cuts the error by about a factor of four.`,
    tryIt: 'Drag X toward A. Halve the distance and the red error falls to about a quarter, while the ratio in the readout barely moves.',
    viz: {
      view: { x: [-1.4, 6.4], y: [-1.5, 5.5], lockAspect: false },
      params: {
        fn: { label: 'Function', type: 'select', value: 'sqrt', options: { sqrt: '√x', recip: '1/x', exp: 'eˣ', sin: 'sin x' } },
      },
      points: {
        A: { x: 4, y: 2, color: 'blue', label: 'A', labelDir: [10, -14], constrain: (p, s) => { const c = LINEARS[s.fn]; const x = clamp(p.x, c.dom[0], c.dom[1]); return [x, c.f(x)]; } },
        X: { x: 1, y: 0, color: 'red', labelDir: [8, 18], constrain: (p, s) => { const c = LINEARS[s.fn]; return [clamp(p.x, c.dom[0], c.dom[1]), 0]; } },
      },
      draw(g, s) {
        const c = LINEARS[s.fn];
        s.A.x = clamp(s.A.x, c.dom[0], c.dom[1]);
        s.X.x = clamp(s.X.x, c.dom[0], c.dom[1]);
        s.A.y = c.f(s.A.x);
        const a = s.A.x;
        const x = s.X.x;
        const m = c.d(a);
        const L = (t) => s.A.y + m * (t - a);
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        g.plot(c.f, { from: c.dom[0], to: c.dom[1], color: 'blue' });
        g.plot(L, { color: 'green', width: 2 });
        const fx = c.f(x);
        const lx = L(x);
        g.segment([x, 0], [x, Math.max(fx, lx, 0)], { color: 'muted', dash: true, width: 1.5 });
        g.segment([x, fx], [x, lx], { color: 'red', width: 5, alpha: 0.7 });
        g.point([x, fx], { color: 'blue', size: 4 });
        g.point([x, lx], { color: 'green', size: 4 });
      },
      readout(s) {
        const c = LINEARS[s.fn];
        const a = s.A.x;
        const x = s.X.x;
        const fx = c.f(x);
        const lx = s.A.y + c.d(a) * (x - a);
        const err = Math.abs(fx - lx);
        const lines = [`$f(x) = ${c.tex}$, $\\;a = ${fmt(a)}$`, `$f(x) = ${fmt(fx, 4)}$`, `$L(x) = ${fmt(lx, 4)}$`, `Error: $${fmt(err, 4)}$`];
        if (Math.abs(x - a) > 0.02) lines.push(`$\\frac{\\text{error}}{(x-a)^2} \\approx ${fmt(err / (x - a) ** 2, 3)}$`, `Near $a$ this tends to $\\frac{|f''(a)|}{2} = ${fmt(Math.abs(c.dd(a)) / 2, 3)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'Use the tangent at $x = 4$ to estimate $\\sqrt{4.1}$.', options: ['$2.025$', '$2.05$', '$2.1$', '$2.25$'], answer: 0, explain: '$L(x) = 2 + \\frac{1}{4}(x - 4)$, so $L(4.1) = 2 + 0.025 = 2.025$.' },
      { q: 'What is the linear approximation of $\\sin x$ near $x = 0$?', options: ['$x$', '$1$', '$0$', '$1 + x$'], answer: 0, explain: '$\\sin 0 = 0$ and $\\cos 0 = 1$, so $L(x) = 0 + 1 \\cdot x = x$.' },
      { q: 'What is the linear approximation of $(1 + x)^5$ near $x = 0$?', options: ['$1 + 5x$', '$1 + x$', '$5x$', '$1 + x^5$'], answer: 0, explain: '$f(0) = 1$ and $f\'(0) = 5$, so $L(x) = 1 + 5x$.' },
    ],
  },
];
