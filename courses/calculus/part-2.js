import { TAU, clamp, fmt } from '../../src/viz/mathutil.js';

const powerMaxX = (n) => (n > 0 ? Math.min(2.6, 7.5 ** (1 / n)) : 2.6);

const CHAINS = {
  a: { u: (x) => 2 * x, y: (u) => u * u, du: () => 2, dy: (u) => 2 * u, uTex: 'u = 2x', yTex: 'y = u^2', uR: [-6, 6], yR: [0, 36] },
  b: { u: (x) => x * x, y: (u) => 3 * u, du: (x) => 2 * x, dy: () => 3, uTex: 'u = x^2', yTex: 'y = 3u', uR: [0, 8], yR: [0, 24] },
  c: { u: (x) => x * x, y: Math.sin, du: (x) => 2 * x, dy: Math.cos, uTex: 'u = x^2', yTex: 'y = \\sin u', uR: [0, 8], yR: [-1.2, 1.2] },
};
const CHAIN_TOP = 3.2;
const CHAIN_MID = 0;
const CHAIN_BOT = -3.2;
const onLine = (v, [lo, hi]) => -6 + (12 * (v - lo)) / (hi - lo);

const sample = (fn, a, b, n) => Array.from({ length: n + 1 }, (_, i) => fn(a + ((b - a) * i) / n));
const IMPLICIT = {
  circle: {
    tex: 'x^2 + y^2 = 16', diff: "2x + 2y\\,y' = 0", slopeTex: '-\\frac{x}{y}', mirror: true,
    grad: (x, y) => [2 * x, 2 * y],
    branches: [sample((t) => [4 * Math.cos(t), 4 * Math.sin(t)], 0, TAU, 720)],
  },
  ellipse: {
    tex: '\\frac{x^2}{16} + \\frac{y^2}{4} = 1', diff: "\\frac{x}{8} + \\frac{y}{2}\\,y' = 0", slopeTex: '-\\frac{x}{4y}', mirror: true,
    grad: (x, y) => [x / 8, y / 2],
    branches: [sample((t) => [4 * Math.cos(t), 2 * Math.sin(t)], 0, TAU, 720)],
  },
  hyperbola: {
    tex: 'xy = 4', diff: "y + x\\,y' = 0", slopeTex: '-\\frac{y}{x}', mirror: false,
    grad: (x, y) => [y, x],
    branches: [sample((x) => [x, 4 / x], 0.8, 6.5, 400), sample((x) => [x, 4 / x], -6.5, -0.8, 400)],
  },
  folium: {
    tex: 'x^3 + y^3 = 6xy', diff: "3x^2 + 3y^2\\,y' = 6y + 6x\\,y'", slopeTex: '\\frac{2y - x^2}{y^2 - 2x}', mirror: false,
    grad: (x, y) => [3 * x * x - 6 * y, 3 * y * y - 6 * x],
    branches: [sample((u) => { const t = Math.tan(u); const d = 1 + t * t * t; return [(6 * t) / d, (6 * t * t) / d]; }, 0, Math.PI / 2 - 0.0005, 800)],
  },
};
const nearest = (c, p) => {
  let best = c.branches[0][0];
  let bd = Infinity;
  for (const b of c.branches) {
    for (const q of b) {
      const d = (q[0] - p.x) ** 2 + (q[1] - p.y) ** 2;
      if (d < bd) { bd = d; best = q; }
    }
  }
  return best;
};

export default [
  {
    id: 'power-rule',
    title: 'The Power Rule',
    tutorial: `For any constant power $n$, the derivative of $x^n$ follows one pattern: $$\\frac{d}{dx}x^n = n x^{n-1}$$ Bring the power down as a factor, then lower the power by one. It works for whole numbers, negative powers and roots, as long as $x > 0$ when the power is not a whole number.`,
    tryIt: 'Pick a power, then drag P along the curve. The slope measured from the tangent always matches the formula. Try n = 0.5 and n = -1.',
    viz: {
      view: { x: [-0.2, 3.3], y: [-0.8, 8], lockAspect: false },
      params: {
        n: { label: '$n$', min: -1, max: 4, step: 0.5, value: 2 },
      },
      points: {
        P: {
          x: 1.5, y: 2.25, color: 'blue', labelDir: [-16, -14],
          constrain: (p, s) => { const x = clamp(p.x, 0.3, powerMaxX(s.n)); return [x, x ** s.n]; },
        },
      },
      draw(g, s) {
        s.P.x = clamp(s.P.x, 0.3, powerMaxX(s.n));
        s.P.y = s.P.x ** s.n;
        const a = s.P.x;
        const y = s.P.y;
        const m = s.n * a ** (s.n - 1);
        g.grid({ xStep: 0.5, yStep: 1 });
        g.axes({ xStep: 0.5, yStep: 1, xLabel: 'x', yLabel: 'y' });
        g.plot((x) => (x > 0 ? x ** s.n : NaN), { from: 0.02, color: 'blue' });
        g.line(s.P, [a + 1, y + m], { color: 'green', width: 2 });
        const room = m >= 0 ? (7.7 - y) / (m + 1e-6) : (y + 0.6) / -m;
        const run = Math.min(0.6, room);
        const rise = m * run;
        g.segment(s.P, [a + run, y], { color: 'orange', width: 2.5 });
        g.segment([a + run, y], [a + run, y + rise], { color: 'orange', width: 2.5 });
        g.text([a + run / 2, y], `run ${fmt(run)}`, { color: 'orange', size: 13, align: 'center', dy: 16 });
        if (Math.abs(rise) > 0.5) g.text([a + run, y + rise / 2], `rise ${fmt(rise)}`, { color: 'orange', size: 13, dx: 8, baseline: 'middle' });
      },
      readout(s) {
        const a = s.P.x;
        const n = s.n;
        const h = 1e-4;
        const slope = ((a + h) ** n - (a - h) ** n) / (2 * h);
        return [
          `$f(x) = x^{${fmt(n)}}$`,
          `$f'(x) = ${fmt(n)}\\,x^{${fmt(n - 1)}}$`,
          `At $x = ${fmt(a)}$, the rule gives $${fmt(n * a ** (n - 1), 3)}$.`,
          `Measured slope: $\\approx ${fmt(slope, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the derivative of $x^5$?', options: ['$5x^4$', '$x^4$', '$5x^5$', '$4x^5$'], answer: 0, explain: 'Bring down the $5$ and lower the power to $4$.' },
      { q: 'What is the derivative of $\\sqrt{x}$?', options: ['$\\frac{1}{2\\sqrt{x}}$', '$2\\sqrt{x}$', '$\\frac{1}{\\sqrt{x}}$', '$\\frac{1}{2}\\sqrt{x}$'], answer: 0, explain: '$\\sqrt{x} = x^{1/2}$, so the derivative is $\\frac{1}{2}x^{-1/2} = \\frac{1}{2\\sqrt{x}}$.' },
      { q: 'If $f(x) = \\frac{1}{x^2}$, what is $f\'(2)$?', options: ['$-\\frac{1}{4}$', '$\\frac{1}{4}$', '$-\\frac{1}{2}$', '$-1$'], answer: 0, explain: '$f(x) = x^{-2}$, so $f\'(x) = -2x^{-3}$ and $f\'(2) = -\\frac{2}{8} = -\\frac{1}{4}$.' },
    ],
  },
  {
    id: 'product-rule',
    title: 'The Product Rule',
    tutorial: `To differentiate a product, think of $uv$ as the area of a rectangle with changing sides. When $u$ and $v$ grow a little, the area gains two strips and a tiny corner. The corner shrinks faster than the strips and vanishes in the limit, leaving $$(uv)' = u'v + uv'$$`,
    tryIt: 'Slide h down toward 0. The strips get thin, but the corner disappears much faster, and the rate of change settles on the product rule value.',
    viz: {
      view: { x: [-0.8, 7.2], y: [-0.8, 7.2] },
      params: {
        ur: { label: "$u'$", min: 0, max: 2, step: 0.1, value: 1.2 },
        vr: { label: "$v'$", min: 0, max: 2, step: 0.1, value: 1.5 },
        h: { label: '$h$', min: 0.02, max: 1, step: 0.02, value: 0.8, play: { speed: 0.2, loop: true } },
      },
      points: {
        U: { x: 3.5, y: 0, color: 'blue', label: 'u', labelDir: [6, 20], constrain: (p) => [clamp(p.x, 0.5, 4.5), 0] },
        V: { x: 0, y: 3, color: 'green', label: 'v', labelDir: [-18, -6], constrain: (p) => [0, clamp(p.y, 0.5, 4.5)] },
      },
      draw(g, s) {
        const u = s.U.x;
        const v = s.V.y;
        const du = s.ur * s.h;
        const dv = s.vr * s.h;
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.rect(0, 0, u, v, { color: 'ink', fill: 'faint', fillAlpha: 0.35, width: 2 });
        g.rect(u, 0, du, v, { color: 'blue', fill: true, fillAlpha: 0.4 });
        g.rect(0, v, u, dv, { color: 'green', fill: true, fillAlpha: 0.4 });
        g.rect(u, v, du, dv, { color: 'red', fill: true, fillAlpha: 0.55 });
        g.text([u / 2, v / 2], `uv = ${fmt(u * v)}`, { color: 'ink', size: 16, bold: true, align: 'center', baseline: 'middle' });
        if (du > 0.55) g.text([u + du / 2, v / 2], `v·Δu`, { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'middle' });
        if (dv > 0.3) g.text([u / 2, v + dv / 2], `u·Δv`, { color: 'green', size: 14, bold: true, align: 'center', baseline: 'middle' });
        if (du > 0.7 && dv > 0.4) g.text([u + du / 2, v + dv / 2], 'ΔuΔv', { color: 'red', size: 13, bold: true, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const u = s.U.x;
        const v = s.V.y;
        const du = s.ur * s.h;
        const dv = s.vr * s.h;
        const area = v * du + u * dv + du * dv;
        return [
          `$\\Delta u = ${fmt(du, 3)}$, $\\;\\Delta v = ${fmt(dv, 3)}$`,
          `Strips: $${fmt(v * du + u * dv, 3)}$, corner: $${fmt(du * dv, 3)}$`,
          `Rate: $\\frac{\\Delta(uv)}{h} = ${fmt(area / s.h, 3)}$`,
          `$u'v + uv' = ${fmt(s.ur * v + u * s.vr, 3)}$`,
          `Leftover $u'v'h = ${fmt(s.ur * s.vr * s.h, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'If $f(x) = x^2(3x + 1)$, what is $f\'(x)$?', options: ['$9x^2 + 2x$', '$6x$', '$3x^2 + 2x$', '$9x^2 + x$'], answer: 0, explain: '$f\'(x) = 2x(3x + 1) + x^2 \\cdot 3 = 6x^2 + 2x + 3x^2 = 9x^2 + 2x$. Multiplying the two derivatives gives the wrong answer $6x$.' },
      { q: 'At $x = 2$: $u = 3$, $u\' = 1$, $v = 4$, $v\' = 5$. What is $(uv)\'$ there?', options: ['$19$', '$5$', '$23$', '$12$'], answer: 0, explain: '$u\'v + uv\' = 1 \\cdot 4 + 3 \\cdot 5 = 19$.' },
      { q: 'Why does the corner $\\Delta u \\, \\Delta v$ drop out of the derivative?', options: ['It is proportional to $h^2$, so after dividing by $h$ it still goes to $0$', 'It is always exactly zero', 'It cancels against the two strips', 'It is already counted inside the strips'], answer: 0, explain: 'The corner is $u\'v\'h^2$. Dividing by $h$ leaves $u\'v\'h$, which goes to $0$.' },
    ],
  },
  {
    id: 'chain-rule',
    title: 'The Chain Rule',
    tutorial: `When $y$ depends on $u$ and $u$ depends on $x$, rates multiply. If $u$ moves twice as fast as $x$ and $y$ three times as fast as $u$, then $y$ moves six times as fast as $x$. This is the **chain rule**: $$\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx}$$`,
    tryIt: 'Drag x along the top line. The nudge is stretched on each link. Shrink the nudge and compare the two ratios with the exact rates.',
    viz: {
      view: { x: [-7, 7], y: [-4.6, 4.8], lockAspect: false },
      params: {
        fn: { label: 'Chain', type: 'select', value: 'c', options: { a: 'u = 2x, y = u²', b: 'u = x², y = 3u', c: 'u = x², y = sin u' } },
        h: { label: 'Nudge $\\Delta x$', min: 0.05, max: 0.8, step: 0.01, value: 0.4 },
      },
      points: {
        X: { x: 2, y: CHAIN_TOP, color: 'blue', label: 'x', labelDir: [10, -16], constrain: (p) => [clamp(p.x, -4, 4), CHAIN_TOP] },
      },
      draw(g, s) {
        const c = CHAINS[s.fn];
        const x = s.X.x / 2;
        const x1 = x + s.h;
        const u = c.u(x);
        const u1 = c.u(x1);
        const y = c.y(u);
        const y1 = c.y(u1);
        const xR = [-3, 3];
        const lines = [
          { Y: CHAIN_TOP, R: xR, name: 'x', v: x, v1: x1, color: 'blue' },
          { Y: CHAIN_MID, R: c.uR, name: 'u', v: u, v1: u1, color: 'purple' },
          { Y: CHAIN_BOT, R: c.yR, name: 'y', v: y, v1: y1, color: 'red' },
        ];
        g.segment([onLine(x, xR), CHAIN_TOP], [onLine(u, c.uR), CHAIN_MID], { color: 'faint', width: 1.5 });
        g.segment([onLine(u, c.uR), CHAIN_MID], [onLine(y, c.yR), CHAIN_BOT], { color: 'faint', width: 1.5 });
        g.segment([onLine(x1, xR), CHAIN_TOP], [onLine(u1, c.uR), CHAIN_MID], { color: 'faint', width: 1.5, dash: true });
        g.segment([onLine(u1, c.uR), CHAIN_MID], [onLine(y1, c.yR), CHAIN_BOT], { color: 'faint', width: 1.5, dash: true });
        for (const L of lines) {
          g.segment([-6.2, L.Y], [6.2, L.Y], { color: 'axis', width: 1.5 });
          for (let i = 0; i <= 4; i++) {
            const v = L.R[0] + ((L.R[1] - L.R[0]) * i) / 4;
            const wx = onLine(v, L.R);
            g.segment([wx, L.Y - 0.1], [wx, L.Y + 0.1], { color: 'axis', width: 1.5 });
            g.text([wx, L.Y], fmt(v, 1).replace('-', '−'), { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 8 });
          }
          g.text([-6.7, L.Y], L.name, { color: L.color, size: 18, math: true, align: 'center', baseline: 'middle' });
          const a = onLine(L.v, L.R);
          const b = onLine(L.v1, L.R);
          g.arrow([a, L.Y + 0.55], [b, L.Y + 0.55], { color: L.color, width: 3 });
          if (L.name !== 'x') g.point([a, L.Y], { color: L.color });
          g.point([b, L.Y], { color: L.color, size: 3.5 });
        }
      },
      readout(s) {
        const c = CHAINS[s.fn];
        const x = s.X.x / 2;
        const u = c.u(x);
        const du = c.u(x + s.h) - u;
        const dy = c.y(u + du) - c.y(u);
        const rateU = c.du(x);
        const rateY = c.dy(u);
        const lines = [`$${c.uTex}$, $\\;${c.yTex}$`, `$x = ${fmt(x)}$, $\\;u = ${fmt(u)}$, $\\;y = ${fmt(c.y(u))}$`];
        if (Math.abs(du) > 1e-9) lines.push(`$\\frac{\\Delta y}{\\Delta u} \\cdot \\frac{\\Delta u}{\\Delta x} = ${fmt(dy / du, 3)} \\cdot ${fmt(du / s.h, 3)} = ${fmt(dy / s.h, 3)}$`);
        else lines.push('$u$ does not change across this nudge.');
        lines.push(`Exact: $\\frac{dy}{du} \\cdot \\frac{du}{dx} = ${fmt(rateY, 3)} \\cdot ${fmt(rateU, 3)} = ${fmt(rateY * rateU, 3)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is the derivative of $(3x + 1)^5$?', options: ['$15(3x + 1)^4$', '$5(3x + 1)^4$', '$3(3x + 1)^4$', '$15(3x + 1)^5$'], answer: 0, explain: 'Outer derivative $5(3x+1)^4$ times inner derivative $3$.' },
      { q: 'Let $y = u^2$ and $u = x^3$. What is $\\frac{dy}{dx}$ at $x = 1$?', options: ['$6$', '$5$', '$3$', '$2$'], answer: 0, explain: '$\\frac{dy}{du} = 2u = 2$ and $\\frac{du}{dx} = 3x^2 = 3$, so the product is $6$. Check: $y = x^6$ has derivative $6x^5 = 6$.' },
      { q: 'If $\\frac{du}{dx} = 4$ and $\\frac{dy}{du} = -0.5$, what is $\\frac{dy}{dx}$?', options: ['$-2$', '$3.5$', '$-8$', '$0.5$'], answer: 0, explain: 'Rates multiply: $(-0.5)(4) = -2$.' },
    ],
  },
  {
    id: 'sin-cos-exp',
    title: 'Derivatives of Sine, Cosine and Exp',
    tutorial: `On the unit circle a point moving at unit speed has velocity $(-\\sin\\theta, \\cos\\theta)$, so the height $\\sin\\theta$ changes at rate $\\cos\\theta$. Likewise, $\\cos\\theta$ changes at rate $-\\sin\\theta$. The exponential is the one function, up to a constant factor, whose slope equals its own height: $$\\frac{d}{dx}e^x = e^x$$`,
    tryIt: 'Press play on the circle and compare the red vertical arrow with the cosine curve. Then switch to the exponential: the run is always exactly 1.',
    viz: {
      view: { x: [-8, 8], y: [-5, 5] },
      params: {
        mode: { label: 'Show', type: 'select', value: 'circle', options: { circle: 'Sine and cosine', exp: 'Exponential' } },
        th: { label: '$\\theta$', min: 0, max: 6.28, step: 0.01, value: 0.9, play: { speed: 0.7, loop: true }, visible: (s) => s.mode === 'circle' },
        xe: { label: '$x$', min: -4, max: 2.1, step: 0.01, value: 1, play: { speed: 0.6, loop: true }, visible: (s) => s.mode === 'exp' },
      },
      draw(g, s) {
        if (s.mode === 'circle') {
          const C = [-5, 0];
          const R = 2.6;
          const th = s.th;
          const P = [C[0] + R * Math.cos(th), C[1] + R * Math.sin(th)];
          const k = 2;
          g.segment([C[0] - 3, 0], [C[0] + 3, 0], { color: 'faint', width: 1 });
          g.segment([C[0], -3], [C[0], 3], { color: 'faint', width: 1 });
          g.circle(C, R, { color: 'ink', width: 2 });
          g.segment(C, P, { color: 'muted', width: 2 });
          g.segment([P[0], 0], P, { color: 'red', dash: true, width: 1.5 });
          g.arrow(P, [P[0] - k * Math.sin(th), P[1] + k * Math.cos(th)], { color: 'purple', width: 3 });
          g.arrow(P, [P[0], P[1] + k * Math.cos(th)], { color: 'red', width: 3 });
          g.arrow(P, [P[0] - k * Math.sin(th), P[1]], { color: 'blue', width: 3 });
          g.point(P, { color: 'ink' });
          const X0 = -1;
          const sx = 8.5 / TAU;
          const toX = (t) => X0 + t * sx;
          g.segment([X0, 0], [X0 + 8.5, 0], { color: 'axis', width: 1.5 });
          g.segment([toX(th), -2.9], [toX(th), 2.9], { color: 'faint', dash: true, width: 1 });
          g.curve((t) => [toX(t), R * Math.cos(t)], 0, TAU, { color: 'red', width: 2, dash: true });
          g.curve((t) => [toX(t), R * Math.sin(t)], 0, TAU, { color: 'blue', width: 2.5 });
          const mDraw = (R * Math.cos(th)) / sx;
          const w = 0.75;
          g.segment([toX(th) - w, R * Math.sin(th) - mDraw * w], [toX(th) + w, R * Math.sin(th) + mDraw * w], { color: 'purple', width: 2.5 });
          g.point([toX(th), R * Math.sin(th)], { color: 'blue', label: false });
          g.point([toX(th), R * Math.cos(th)], { color: 'red', label: false });
          g.text([X0 + 8.5, 0], 'θ', { color: 'axis', size: 15, math: true, dx: 6, baseline: 'middle' });
          g.text([toX(1.57), R], 'sin θ', { color: 'blue', size: 14, align: 'center', dy: -14, bold: true });
          g.text([toX(0), R], 'cos θ', { color: 'red', size: 14, align: 'left', dx: 6, dy: -14, bold: true });
          return;
        }
        const OY = -4.4;
        const x = s.xe;
        const h = Math.exp(x);
        const y = OY + h;
        g.segment([-8, OY], [8, OY], { color: 'axis', width: 1.5 });
        g.segment([0, -5], [0, 5], { color: 'axis', width: 1.5 });
        for (let k = -6; k <= 4; k++) {
          if (k === 0) continue;
          g.segment([k, OY - 0.12], [k, OY + 0.12], { color: 'axis', width: 1.5 });
          g.text([k, OY], String(k).replace('-', '−'), { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 8 });
        }
        g.plot((t) => OY + Math.exp(t), { color: 'blue' });
        g.polygon([[x - 1, OY], [x, OY], [x, y]], { color: 'orange', fill: true, fillAlpha: 0.25, width: 2 });
        g.line([x - 1, OY], [x, y], { color: 'green', width: 2 });
        g.point([x, y], { color: 'blue' });
        g.text([x - 0.5, OY], '1', { color: 'orange', size: 15, bold: true, align: 'center', dy: 24 });
        g.text([x, (y + OY) / 2], `height ${fmt(h)}`, { color: 'blue', size: 14, bold: true, dx: 8, baseline: 'middle' });
      },
      readout(s) {
        if (s.mode === 'circle') {
          return [
            `$\\theta = ${fmt(s.th)}$`,
            `$\\sin\\theta = ${fmt(Math.sin(s.th), 3)}$`,
            `Vertical rate $= \\cos\\theta = ${fmt(Math.cos(s.th), 3)}$`,
            `$\\cos\\theta = ${fmt(Math.cos(s.th), 3)}$`,
            `Horizontal rate $= -\\sin\\theta = ${fmt(-Math.sin(s.th), 3)}$`,
          ];
        }
        const h = Math.exp(s.xe);
        return [`$x = ${fmt(s.xe)}$`, `$e^x = ${fmt(h, 3)}$`, `Slope $= \\frac{\\text{rise}}{\\text{run}} = \\frac{${fmt(h, 3)}}{1} = ${fmt(h, 3)}$`];
      },
    },
    quiz: [
      { q: 'What is the slope of $y = \\sin x$ at $x = 0$?', options: ['$1$', '$0$', '$-1$', '$\\pi$'], answer: 0, explain: 'The derivative is $\\cos x$, and $\\cos 0 = 1$.' },
      { q: 'What is the derivative of $\\cos x$?', options: ['$-\\sin x$', '$\\sin x$', '$\\cos x$', '$-\\cos x$'], answer: 0, explain: 'The horizontal position on the circle changes at rate $-\\sin\\theta$.' },
      { q: 'What is the slope of $y = 3e^x$ at $x = 0$?', options: ['$3$', '$1$', '$e$', '$3e$'], answer: 0, explain: 'The derivative is $3e^x$, and $3e^0 = 3$.' },
    ],
  },
  {
    id: 'implicit-differentiation',
    title: 'Implicit Differentiation',
    tutorial: `Some curves, like a circle, are not a single function $y(x)$. **Implicit differentiation** skips solving for $y$: differentiate both sides, treating $y$ as a function of $x$, so $y^2$ becomes $2y\\,y'$. Then solve the result for $y'$. For $x^2 + y^2 = 16$ this gives $$y' = -\\frac{x}{y}$$`,
    tryIt: 'Drag P around the circle and find where the tangent is flat and where it is vertical. Then try the loop curve, which has no simple formula for y.',
    viz: {
      view: { x: [-7, 7], y: [-5.5, 5.5] },
      params: {
        curve: { label: 'Curve', type: 'select', value: 'circle', options: { circle: 'Circle', ellipse: 'Ellipse', hyperbola: 'xy = 4', folium: 'Loop curve' } },
        mirror: { label: 'Other point at this x', type: 'toggle', value: false, visible: (s) => IMPLICIT[s.curve].mirror },
      },
      points: {
        P: { x: 2.4, y: 3.2, color: 'red', labelDir: [12, -14], constrain: (p, s) => nearest(IMPLICIT[s.curve], p) },
      },
      draw(g, s) {
        const c = IMPLICIT[s.curve];
        const [nx, ny] = nearest(c, s.P);
        s.P.x = nx;
        s.P.y = ny;
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        for (const b of c.branches) g.polyline(b, { color: 'blue', width: 2.5 });
        const tangent = (x, y, color) => {
          const [fx, fy] = c.grad(x, y);
          if (Math.hypot(fx, fy) < 1e-6) return;
          g.line([x, y], [x + fy, y - fx], { color, width: 2 });
        };
        tangent(s.P.x, s.P.y, 'green');
        if (c.mirror && s.mirror) {
          tangent(s.P.x, -s.P.y, 'orange');
          g.segment([s.P.x, s.P.y], [s.P.x, -s.P.y], { color: 'faint', dash: true, width: 1 });
          g.point([s.P.x, -s.P.y], { color: 'orange' });
        }
      },
      readout(s) {
        const c = IMPLICIT[s.curve];
        const [fx, fy] = c.grad(s.P.x, s.P.y);
        const lines = [`$${c.tex}$`, `$${c.diff}$`, `$(x, y) = (${fmt(s.P.x)}, ${fmt(s.P.y)})$`];
        if (Math.hypot(fx, fy) < 1e-6) lines.push('The curve crosses itself here, so there is no single tangent.');
        else if (Math.abs(fy) < 1e-6) lines.push('The tangent is **vertical** here.');
        else lines.push(`$y' = ${c.slopeTex} = ${fmt(-fx / fy, 3)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'On the circle $x^2 + y^2 = 25$, what is the slope of the tangent at $(3, 4)$?', options: ['$-\\frac{3}{4}$', '$\\frac{3}{4}$', '$-\\frac{4}{3}$', '$\\frac{4}{3}$'], answer: 0, explain: '$y\' = -\\frac{x}{y} = -\\frac{3}{4}$.' },
      { q: 'Treating $y$ as a function of $x$, what is the derivative of $y^3$ with respect to $x$?', options: ['$3y^2\\,y\'$', '$3y^2$', '$(y\')^3$', '$3x^2$'], answer: 0, explain: 'The chain rule gives $3y^2$ times the inner derivative $y\'$.' },
      { q: 'On the curve $xy = 6$, what is the slope at $(2, 3)$?', options: ['$-\\frac{3}{2}$', '$-\\frac{2}{3}$', '$\\frac{3}{2}$', '$6$'], answer: 0, explain: 'Differentiate: $y + x\\,y\' = 0$, so $y\' = -\\frac{y}{x} = -\\frac{3}{2}$.' },
    ],
  },
  {
    id: 'related-rates',
    title: 'Related Rates',
    tutorial: `In a **related rates** problem, two quantities are tied by an equation, so their rates are tied too. Differentiate the equation with respect to time. A ladder of length $5$ satisfies $x^2 + y^2 = 25$, which gives $$x\\,x' + y\\,y' = 0$$ The top falls faster as the foot slides out.`,
    tryIt: 'Press play. The foot moves at a constant speed, but watch the arrow at the top of the ladder grow as the ladder flattens.',
    viz: {
      view: { x: [-2, 7], y: [-1, 6.5] },
      params: {
        x: { label: 'Foot $x$', min: 0.5, max: 4.8, step: 0.01, value: 2, play: { speed: 0.5, loop: true } },
        v: { label: "Speed $x'$", min: 0.2, max: 2, step: 0.1, value: 1 },
      },
      draw(g, s) {
        const x = s.x;
        const y = Math.sqrt(25 - x * x);
        const rate = (-x / y) * s.v;
        const k = 0.3;
        g.grid({ step: 1 });
        g.rect(-0.35, -1, 0.35, 7.5, { color: 'muted', fill: true, fillAlpha: 0.3, width: 1.5 });
        g.rect(-2, -0.35, 9, 0.35, { color: 'muted', fill: true, fillAlpha: 0.3, width: 1.5 });
        g.arc([0, 0], 5, 0, Math.PI / 2, { color: 'faint', dash: true, width: 1.5 });
        for (const fx of [1, 2, 3, 4]) {
          g.segment([fx, 0], [0, Math.sqrt(25 - fx * fx)], { color: 'faint', width: 1, alpha: 0.5 });
        }
        g.segment([x, 0], [0, y], { color: 'ink', width: 5 });
        g.rightAngle([1, 0], [0, 0], [0, 1], { color: 'muted', size: 14 });
        g.arrow([x, 0.12], [x + s.v * k, 0.12], { color: 'blue', width: 4 });
        g.arrow([-0.2, y], [-0.2, Math.max(-0.6, y + rate * k)], { color: 'red', width: 4 });
        g.point([x, 0], { color: 'blue', size: 6 });
        g.point([0, y], { color: 'red', size: 6 });
        g.text([x, 0], `x = ${fmt(x)}`, { color: 'blue', size: 14, bold: true, align: 'center', dy: 28 });
        g.text([0, y], `y = ${fmt(y)}`, { color: 'red', size: 14, bold: true, dx: 12, dy: -12 });
      },
      readout(s) {
        const x = s.x;
        const y = Math.sqrt(25 - x * x);
        return [
          `$x = ${fmt(x)}$, $\\;y = ${fmt(y)}$`,
          `$x' = ${fmt(s.v)}$`,
          `$y' = -\\frac{x}{y}\\,x' = ${fmt((-x / y) * s.v, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A 13 m ladder has its foot 5 m from the wall, sliding away at 2 m/s. How fast is the top falling?', options: ['$\\frac{5}{6}$ m/s', '$\\frac{5}{12}$ m/s', '$2$ m/s', '$\\frac{24}{5}$ m/s'], answer: 0, explain: 'The height is $12$. Then $y\' = -\\frac{x}{y}x\' = -\\frac{5}{12} \\cdot 2 = -\\frac{5}{6}$, so it falls at $\\frac{5}{6}$ m/s.' },
      { q: 'A circle\'s radius grows at $2$ cm/s. How fast is the area growing when $r = 3$ cm?', options: ['$12\\pi$ cm²/s', '$6\\pi$ cm²/s', '$4\\pi$ cm²/s', '$9\\pi$ cm²/s'], answer: 0, explain: '$A = \\pi r^2$, so $A\' = 2\\pi r \\, r\' = 2\\pi \\cdot 3 \\cdot 2 = 12\\pi$.' },
      { q: 'Differentiating $x^2 + y^2 = 25$ with respect to time $t$ gives what?', options: ["$2x\\,x' + 2y\\,y' = 0$", '$2x + 2y = 0$', "$2x\\,x' + 2y\\,y' = 25$", "$x' + y' = 0$"], answer: 0, explain: 'Each square gets the chain rule, and the derivative of the constant $25$ is $0$.' },
    ],
  },
];
