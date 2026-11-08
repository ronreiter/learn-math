import { DEG, TAU, clamp, fmt, lerp, polar } from '../../src/viz/mathutil.js';

const norm = (a) => ((a % TAU) + TAU) % TAU;
const PI = Math.PI;

// Portion of the line through P with direction d that lies inside a box.
const clipSeg = (P, d, xlo, xhi, ylo, yhi) => {
  let t0 = -1e9;
  let t1 = 1e9;
  const axis = (p, v, lo, hi) => {
    if (Math.abs(v) < 1e-9) return;
    const a = (lo - p) / v;
    const b = (hi - p) / v;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  };
  axis(P.x, d.x, xlo, xhi);
  axis(P.y, d.y, ylo, yhi);
  return [[P.x + d.x * t0, P.y + d.y * t0], [P.x + d.x * t1, P.y + d.y * t1]];
};

const piTicks = (g) => {
  for (const [x, lab] of [[PI / 2, 'π/2'], [PI, 'π'], [3 * PI / 2, '3π/2'], [TAU, '2π']]) {
    g.segment([x, -0.06], [x, 0.06], { color: 'axis', width: 1.5 });
    g.text([x, 0], lab, { color: 'muted', size: 13, align: 'center', baseline: 'top', dy: 7 });
  }
};

const yTicks = (g, values) => {
  for (const v of values) {
    g.segment([-0.07, v], [0.07, v], { color: 'axis', width: 1.5 });
    g.text([0, v], `${v}`.replace('-', '−'), { color: 'muted', size: 13, align: 'right', baseline: 'middle', dx: -8 });
  }
};

const signedTerm = (v) => (v < 0 ? `+ ${fmt(-v)}` : `- ${fmt(v)}`);

export default [
  {
    id: 'cosine-graph',
    title: 'The Cosine Graph',
    tutorial: `The **cosine curve** plots the horizontal coordinate of $P$ against $\\theta$. It starts at its maximum, 1, and has the same shape as sine, moved left by a quarter turn: $$\\cos\\theta = \\sin\\left(\\theta + \\frac{\\pi}{2}\\right).$$ Rotating $P$ by $90^\\circ$ turns its $x$-coordinate into a height, so the two curves are one wave.`,
    tryIt: 'Raise the offset until the red curve lands on the blue one. It happens at exactly a quarter turn, about 1.57.',
    viz: {
      view: { x: [-4, 7.4], y: [-1.75, 1.75] },
      params: {
        theta: { label: '$\\theta$', min: 0, max: TAU, step: 0.01, value: 1, play: { speed: 0.9, loop: true }, format: (v) => `${fmt(v)} rad` },
        delta: { label: 'Offset $\\delta$', min: 0, max: PI, step: 0.01, value: 0.6 },
      },
      points: {
        P: {
          x: -2.6 + Math.cos(1), y: Math.sin(1), color: 'blue', labelDir: [10, -16],
          constrain: (p, s) => {
            s.theta = norm(Math.atan2(p.y, p.x + 2.6));
            return polar(1, s.theta, [-2.6, 0]);
          },
        },
      },
      draw(g, s) {
        const C = [-2.6, 0];
        const P = polar(1, s.theta, C);
        s.P.x = P.x; s.P.y = P.y;
        const Q = polar(1, s.theta + s.delta, C);
        const c = Math.cos(s.theta);
        const r = Math.sin(s.theta + s.delta);

        g.segment([-0.15, 0], [7.2, 0], { color: 'axis', width: 1.5 });
        g.segment([0, -1.45], [0, 1.45], { color: 'axis', width: 1.5 });
        piTicks(g);
        yTicks(g, [-1, 1]);
        g.plot(Math.cos, { from: 0, to: TAU, color: 'blue', width: 3 });
        g.plot((x) => Math.sin(x + s.delta), { from: 0, to: TAU, color: 'red', width: 2.5, dash: [8, 5] });

        g.segment([C[0] - 1.25, 0], [C[0] + 1.25, 0], { color: 'axis', width: 1.5 });
        g.segment([C[0], -1.25], [C[0], 1.25], { color: 'axis', width: 1.5 });
        g.circle(C, 1, { color: 'muted', width: 1.5 });
        g.segment(C, P, { color: 'blue', width: 2 });
        g.segment(C, Q, { color: 'red', width: 2 });
        g.segment(C, [P.x, C[1]], { color: 'blue', width: 5 });
        g.segment([Q.x, C[1]], Q, { color: 'red', width: 5 });
        if (s.delta > 0.01) g.arc(C, 0.42, s.theta, s.theta + s.delta, { color: 'green', width: 2 });
        g.point(Q, { color: 'red', size: 6, label: 'Q', labelDir: [-18, -12] });

        g.segment([s.theta, 0], [s.theta, c], { color: 'blue', width: 4 });
        g.segment([s.theta, 0], [s.theta, r], { color: 'red', width: 2 });
        g.point([s.theta, c], { color: 'blue', size: 6 });
        g.point([s.theta, r], { color: 'red', size: 5 });
      },
      readout(s) {
        const matched = Math.abs(s.delta - PI / 2) < 0.02;
        return [
          `$\\cos\\theta = ${fmt(Math.cos(s.theta))}$`,
          `$\\sin(\\theta + \\delta) = ${fmt(Math.sin(s.theta + s.delta))}$`,
          matched ? '**The curves coincide.**' : `$\\delta = ${fmt(s.delta)},\\ \\frac{\\pi}{2} \\approx 1.57$`,
        ];
      },
    },
    quiz: [
      { q: 'Where on $[0, 2\\pi]$ does $\\cos\\theta$ reach its minimum?', options: ['$\\pi$', '$\\frac{3\\pi}{2}$', '$\\frac{\\pi}{2}$', '$0$'], answer: 0, explain: 'The leftmost point of the unit circle is at $\\pi$, where $\\cos\\theta = -1$.' },
      { q: 'Which identity is true for every $x$?', options: ['$\\cos x = \\sin\\left(x + \\frac{\\pi}{2}\\right)$', '$\\cos x = \\sin\\left(x - \\frac{\\pi}{2}\\right)$', '$\\cos x = \\sin x + \\frac{\\pi}{2}$', '$\\cos x = \\sin(2x)$'], answer: 0, explain: 'Sine moved left by a quarter turn is cosine. The version with $x - \\frac{\\pi}{2}$ gives $-\\cos x$.' },
      { q: 'What is $\\cos\\frac{2\\pi}{3}$?', options: ['$-\\frac{1}{2}$', '$\\frac{1}{2}$', '$-\\frac{\\sqrt{3}}{2}$', '$\\frac{\\sqrt{3}}{2}$'], answer: 0, explain: '$\\frac{2\\pi}{3}$ is $120^\\circ$, in quadrant II where cosine is negative, with reference angle $60^\\circ$. So the value is $-\\cos 60^\\circ = -\\frac{1}{2}$.' },
    ],
  },
  {
    id: 'amplitude-and-period',
    title: 'Amplitude and Period',
    tutorial: `In $y = A\\sin(Bx)$, the number $A$ is the **amplitude**, the height of the peak. The number $B$ squeezes the wave sideways, so one cycle takes $$\\text{period} = \\frac{2\\pi}{B}.$$ A larger $B$ fits more waves into the same space. A negative $A$ flips the wave upside down.`,
    tryIt: 'Drag the peak Q around. Up and down sets the amplitude. Left and right sets the period, and the bracket follows.',
    viz: {
      view: { x: [-0.8, 13.6], y: [-4.2, 4.2], lockAspect: false },
      params: {
        A: { label: '$A$', min: -3, max: 3, step: 0.05, value: 2 },
        B: { label: '$B$', min: 0.5, max: 4, step: 0.05, value: 1 },
      },
      points: {
        Q: {
          x: PI / 2, y: 2, color: 'purple', labelDir: [12, -14],
          constrain: (p, s) => {
            s.A = clamp(p.y, -3, 3);
            s.B = PI / 2 / clamp(p.x, PI / 8, PI);
            return [PI / (2 * s.B), s.A];
          },
        },
      },
      draw(g, s) {
        s.Q.x = PI / (2 * s.B);
        s.Q.y = s.A;
        g.grid({ xStep: PI, yStep: 1, minor: false });
        g.axes({ piX: true, xStep: PI, yStep: 1 });
        g.plot(Math.sin, { color: 'faint', width: 1.5, dash: [5, 5] });
        g.plot((x) => s.A * Math.sin(s.B * x), { color: 'red', width: 3 });
        g.segment([s.Q.x, 0], [s.Q.x, s.A], { color: 'orange', width: 3 });
        if (Math.abs(s.A) > 0.4) g.text([s.Q.x, s.A / 2], `A = ${fmt(s.A)}`, { color: 'orange', size: 14, dx: 10, baseline: 'middle', bold: true });
        const T = TAU / s.B;
        const by = -3.65;
        g.segment([0, by], [T, by], { color: 'blue', width: 3 });
        g.segment([0, by - 0.15], [0, by + 0.15], { color: 'blue', width: 2 });
        g.segment([T, by - 0.15], [T, by + 0.15], { color: 'blue', width: 2 });
        const labelX = Math.max(T / 2, 1.3);
        g.text([labelX, by], `period ${fmt(T)}`, { color: 'blue', size: 14, align: 'center', baseline: 'bottom', dy: -6, bold: true });
      },
      readout(s) {
        return [
          `$y = ${fmt(s.A)}\\sin(${fmt(s.B)}x)$`,
          `$\\text{amplitude} = |A| = ${fmt(Math.abs(s.A))}$`,
          `$\\text{period} = \\frac{2\\pi}{${fmt(s.B)}} = ${fmt(TAU / s.B)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the amplitude of $y = 3\\sin(2x)$?', options: ['3', '2', '6', '$\\pi$'], answer: 0, explain: 'The amplitude is the coefficient in front of the sine, which is 3.' },
      { q: 'What is the period of $y = \\sin(4x)$?', options: ['$\\frac{\\pi}{2}$', '$8\\pi$', '$4\\pi$', '$\\frac{\\pi}{4}$'], answer: 0, explain: '$\\frac{2\\pi}{4} = \\frac{\\pi}{2}$.' },
      { q: 'What is the period of $y = 2\\sin\\left(\\frac{x}{2}\\right)$?', options: ['$4\\pi$', '$\\pi$', '$2\\pi$', '$\\frac{\\pi}{2}$'], answer: 0, explain: 'Here $B = \\frac{1}{2}$, so the period is $\\frac{2\\pi}{1/2} = 4\\pi$.' },
    ],
  },
  {
    id: 'phase-shift',
    title: 'Phase Shift',
    tutorial: `Replacing $x$ by $x - h$ slides a graph right by $h$. For $y = \\sin(Bx - C)$, factor out $B$: $$y = \\sin\\left(B\\left(x - \\frac{C}{B}\\right)\\right).$$ The **phase shift** is $\\frac{C}{B}$, not $C$. The cycle begins at $x = \\frac{C}{B}$, to the right when $C$ is positive and to the left when it is negative.`,
    tryIt: 'Set $C$ to 3, then raise $B$. The wave slides back toward zero even though $C$ never changes.',
    viz: {
      view: { x: [-4.7, 7.9], y: [-2, 2], lockAspect: false },
      params: {
        C: { label: '$C$', min: -PI, max: PI, step: 0.01, value: 1.5 },
        B: { label: '$B$', min: 1, max: 3, step: 0.05, value: 1 },
      },
      points: {
        S: {
          x: 1.5, y: 0, color: 'purple', labelDir: [10, -18],
          constrain: (p, s) => {
            s.C = clamp(p.x * s.B, -PI, PI);
            return [s.C / s.B, 0];
          },
        },
      },
      draw(g, s) {
        const shift = s.C / s.B;
        s.S.x = shift;
        s.S.y = 0;
        g.grid({ xStep: PI / 2, yStep: 1, minor: false });
        g.axes({ piX: true, yStep: 1 });
        g.plot((x) => Math.sin(s.B * x), { color: 'faint', width: 2, dash: [6, 5] });
        g.plot((x) => Math.sin(s.B * x - s.C), { color: 'blue', width: 3 });
        if (Math.abs(shift) > 0.05) {
          g.arrow([0, 1.45], [shift, 1.45], { color: 'orange', width: 3 });
          g.text([shift / 2, 1.45], `shift ${fmt(shift)}`, { color: 'orange', size: 14, align: 'center', baseline: 'bottom', dy: -8, bold: true });
        }
        const peak = (PI / 2 + s.C) / s.B;
        g.point([PI / (2 * s.B), 1], { color: 'muted', size: 5 });
        g.point([peak, 1], { color: 'blue', size: 6 });
      },
      readout(s) {
        const shift = s.C / s.B;
        const side = shift > 0.004 ? 'right' : shift < -0.004 ? 'left' : 'not shifted';
        return [
          `$y = \\sin(${fmt(s.B)}x ${signedTerm(s.C)})$`,
          `$\\text{shift} = \\frac{C}{B} = \\frac{${fmt(s.C)}}{${fmt(s.B)}} = ${fmt(shift)}$`,
          `Direction: **${side}**`,
        ];
      },
    },
    quiz: [
      { q: 'What is the phase shift of $y = \\sin(2x - \\pi)$?', options: ['$\\frac{\\pi}{2}$ to the right', '$\\pi$ to the right', '$\\frac{\\pi}{2}$ to the left', '$\\pi$ to the left'], answer: 0, explain: '$\\sin(2x - \\pi) = \\sin\\left(2\\left(x - \\frac{\\pi}{2}\\right)\\right)$, so the shift is $\\frac{\\pi}{2}$ to the right.' },
      { q: 'Compared with $y = \\sin x$, how is $y = \\sin\\left(x + \\frac{\\pi}{4}\\right)$ moved?', options: ['Left by $\\frac{\\pi}{4}$', 'Right by $\\frac{\\pi}{4}$', 'Up by $\\frac{\\pi}{4}$', 'Down by $\\frac{\\pi}{4}$'], answer: 0, explain: 'Writing $x + \\frac{\\pi}{4} = x - \\left(-\\frac{\\pi}{4}\\right)$ shows a shift of $-\\frac{\\pi}{4}$, which is to the left.' },
      { q: 'Where is the first peak after $x = 0$ of $y = \\sin\\left(x - \\frac{\\pi}{3}\\right)$?', options: ['$\\frac{5\\pi}{6}$', '$\\frac{\\pi}{2}$', '$\\frac{\\pi}{6}$', '$\\frac{\\pi}{3}$'], answer: 0, explain: 'The peak of sine is at $\\frac{\\pi}{2}$. Shifted right by $\\frac{\\pi}{3}$ it is at $\\frac{\\pi}{2} + \\frac{\\pi}{3} = \\frac{5\\pi}{6}$.' },
    ],
  },
  {
    id: 'tangent-function',
    title: 'The Tangent Function',
    tutorial: `**Tangent** is $\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta}$, the slope of the radius through $P$. Extend that radius until it meets the vertical line $x = 1$: the height of the meeting point is $\\tan\\theta$. At $\\theta = \\frac{\\pi}{2}$ the radius is parallel to that line, there is no meeting point, and the graph shoots off to infinity.`,
    tryIt: 'Drag P toward the top of the circle and watch T climb the tangent line. Past the top, T reappears from below.',
    viz: {
      view: { x: [-5.6, 7.4], y: [-3.4, 3.4] },
      params: {
        theta: { label: '$\\theta$', min: 0, max: TAU, step: 0.01, value: 0.9, play: { speed: 0.5, loop: true }, format: (v) => `${fmt(v)} rad` },
      },
      points: {
        P: {
          x: -3.4 + Math.cos(0.9), y: Math.sin(0.9), color: 'purple', labelDir: [-20, -14],
          constrain: (p, s) => {
            s.theta = norm(Math.atan2(p.y, p.x + 3.4));
            return polar(1, s.theta, [-3.4, 0]);
          },
        },
      },
      draw(g, s) {
        const C = { x: -3.4, y: 0 };
        const P = polar(1, s.theta, C);
        s.P.x = P.x; s.P.y = P.y;
        const t = Math.tan(s.theta);
        const lineX = C.x + 1;
        const visible = Math.abs(t) < 3.3;
        const c = Math.cos(s.theta);

        g.segment([0, -3.3], [0, 3.3], { color: 'axis', width: 1.5 });
        g.segment([-0.15, 0], [7.2, 0], { color: 'axis', width: 1.5 });
        piTicks(g);
        yTicks(g, [-3, -2, -1, 1, 2, 3]);
        for (const x of [PI / 2, 3 * PI / 2]) g.segment([x, -3.3], [x, 3.3], { color: 'muted', dash: [3, 6], width: 1 });
        g.plot(Math.tan, { from: 0, to: TAU, color: 'faint', width: 1.5 });
        const first = Math.min(s.theta, PI / 2 - 1e-3);
        if (s.theta > 0) g.plot(Math.tan, { from: 0, to: first, color: 'red', width: 3 });
        if (s.theta > PI / 2) g.plot(Math.tan, { from: PI / 2 + 1e-3, to: Math.min(s.theta, 3 * PI / 2 - 1e-3), color: 'red', width: 3 });
        if (s.theta > 3 * PI / 2) g.plot(Math.tan, { from: 3 * PI / 2 + 1e-3, to: s.theta, color: 'red', width: 3 });

        g.segment([C.x - 1.4, 0], [C.x + 1.4, 0], { color: 'axis', width: 1.5 });
        g.segment([C.x, -1.6], [C.x, 1.6], { color: 'axis', width: 1.5 });
        g.circle(C, 1, { color: 'muted', width: 1.5 });
        g.segment([lineX, -3.3], [lineX, 3.3], { color: 'green', width: 2 });
        g.text([lineX, 3.3], 'x = 1', { color: 'green', size: 13, align: 'center', baseline: 'top', dy: 4, math: true });
        const [a, b] = clipSeg(C, { x: Math.cos(s.theta), y: Math.sin(s.theta) }, C.x - 1.6, lineX + 0.5, -3.3, 3.3);
        g.segment(a, b, { color: 'ink', width: 1.5, alpha: 0.6 });
        g.segment(C, P, { color: 'ink', width: 3 });

        if (visible && Math.abs(c) > 1e-3) {
          g.segment([lineX, 0], [lineX, t], { color: 'red', width: 5 });
          g.segment([lineX, t], [s.theta, t], { color: 'red', dash: [4, 5], width: 1.5 });
          g.segment([s.theta, 0], [s.theta, t], { color: 'red', width: 4 });
          g.point([lineX, t], { color: 'red', size: 6, label: 'T', labelDir: [10, -10] });
          g.point([s.theta, t], { color: 'red', size: 6 });
        }
      },
      readout(s) {
        const c = Math.cos(s.theta);
        const sn = Math.sin(s.theta);
        return [
          `$\\sin\\theta = ${fmt(sn)},\\ \\cos\\theta = ${fmt(c)}$`,
          Math.abs(c) < 0.005 ? '$\\tan\\theta \\text{ has no value here}$' : `$\\tan\\theta = ${fmt(sn)} / ${fmt(c)} = ${fmt(sn / c)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the period of $\\tan x$?', options: ['$\\pi$', '$2\\pi$', '$\\frac{\\pi}{2}$', '$4\\pi$'], answer: 0, explain: 'Adding $\\pi$ negates both sine and cosine, so their ratio repeats. The period is $\\pi$.' },
      { q: 'Where does $\\tan x$ have vertical asymptotes?', options: ['$x = \\frac{\\pi}{2} + k\\pi$', '$x = k\\pi$', '$x = 2k\\pi$', '$x = \\frac{\\pi}{4} + k\\pi$'], answer: 0, explain: 'Tangent is $\\frac{\\sin x}{\\cos x}$, and $\\cos x = 0$ exactly at $x = \\frac{\\pi}{2} + k\\pi$.' },
      { q: 'If $\\sin\\theta = \\frac{3}{5}$ and $\\cos\\theta = -\\frac{4}{5}$, what is $\\tan\\theta$?', options: ['$-\\frac{3}{4}$', '$\\frac{3}{4}$', '$-\\frac{4}{3}$', '$\\frac{4}{3}$'], answer: 0, explain: '$\\tan\\theta = \\frac{\\sin\\theta}{\\cos\\theta} = \\frac{3/5}{-4/5} = -\\frac{3}{4}$.' },
    ],
  },
  {
    id: 'reciprocal-functions',
    title: 'Reciprocal Functions',
    tutorial: `The **reciprocal functions** flip each ratio: $\\csc\\theta = \\frac{1}{\\sin\\theta}$, $\\sec\\theta = \\frac{1}{\\cos\\theta}$, $\\cot\\theta = \\frac{1}{\\tan\\theta}$. Where a function is near zero its reciprocal is huge, so zeros become vertical asymptotes. All of them show up on one picture: the tangent line at $P$ meets the $x$-axis at $\\sec\\theta$ and the $y$-axis at $\\csc\\theta$.`,
    tryIt: 'Pick a pair, then drag P toward an axis. Watch the reciprocal blow up exactly when the original reaches zero.',
    viz: {
      view: { x: [-7.1, 7.3], y: [-3.7, 3.7] },
      params: {
        fn: { label: 'Pair', type: 'select', value: 'sin', options: { sin: 'sin, csc', cos: 'cos, sec', tan: 'tan, cot' } },
        theta: { label: '$\\theta$', min: 0, max: TAU, step: 0.01, value: 0.8, play: { speed: 0.5, loop: true }, format: (v) => `${fmt(v)} rad` },
      },
      points: {
        P: {
          x: -3.8 + Math.cos(0.8), y: Math.sin(0.8), color: 'purple', labelDir: [10, -14],
          constrain: (p, s) => {
            s.theta = norm(Math.atan2(p.y, p.x + 3.8));
            return polar(1, s.theta, [-3.8, 0]);
          },
        },
      },
      draw(g, s) {
        const C = { x: -3.8, y: 0 };
        const P = polar(1, s.theta, C);
        s.P.x = P.x; s.P.y = P.y;
        const sn = Math.sin(s.theta);
        const c = Math.cos(s.theta);
        const lim = 3.3;
        const sec = 1 / c;
        const csc = 1 / sn;
        const hasSec = Math.abs(c) > 1e-3 && Math.abs(sec) < 3;
        const hasCsc = Math.abs(sn) > 1e-3 && Math.abs(csc) < lim;

        g.segment([C.x - 3.2, 0], [C.x + 3.2, 0], { color: 'axis', width: 1.5 });
        g.segment([C.x, -lim], [C.x, lim], { color: 'axis', width: 1.5 });
        g.circle(C, 1, { color: 'muted', width: 1.5 });
        const [a, b] = clipSeg(P, { x: -sn, y: c }, C.x - 3.2, C.x + 3.2, -lim, lim);
        g.segment(a, b, { color: 'green', width: 2 });
        g.segment(C, P, { color: 'ink', width: 2 });
        const S = [C.x + sec, 0];
        const T = [C.x, csc];
        if (s.fn === 'sin') {
          g.segment([P.x, 0], P, { color: 'red', width: 5 });
          if (hasCsc) g.segment([C.x, 0], T, { color: 'pink', width: 5 });
        } else if (s.fn === 'cos') {
          g.segment([C.x, 0], [P.x, 0], { color: 'blue', width: 5 });
          if (hasSec) g.segment([C.x, 0], S, { color: 'teal', width: 3 });
        } else {
          if (hasSec) g.segment(P, S, { color: 'orange', width: 5 });
          if (hasCsc) g.segment(P, T, { color: 'purple', width: 5 });
        }
        if (hasSec) g.point(S, { color: 'teal', size: 5.5, label: 'sec', labelDir: [-8, 16], math: false, labelSize: 13 });
        if (hasCsc) g.point(T, { color: 'pink', size: 5.5, label: 'csc', labelDir: [9, -4], math: false, labelSize: 13 });

        g.segment([0, -lim], [0, lim], { color: 'axis', width: 1.5 });
        g.segment([-0.15, 0], [7.1, 0], { color: 'axis', width: 1.5 });
        piTicks(g);
        yTicks(g, [-3, -2, -1, 1, 2, 3]);
        const fns = {
          sin: { f: Math.sin, r: (x) => 1 / Math.sin(x), colors: ['red', 'pink'], zeros: [PI, TAU] },
          cos: { f: Math.cos, r: (x) => 1 / Math.cos(x), colors: ['blue', 'teal'], zeros: [PI / 2, 3 * PI / 2] },
          tan: { f: Math.tan, r: (x) => 1 / Math.tan(x), colors: ['orange', 'purple'], zeros: [PI / 2, PI, 3 * PI / 2, TAU] },
        };
        const cur = fns[s.fn];
        for (const x of cur.zeros) g.segment([x, -lim], [x, lim], { color: 'muted', dash: [3, 6], width: 1 });
        const fine = (fn) => (x) => (Math.abs(fn(x)) > 40 ? NaN : fn(x));
        g.plot(fine(cur.f), { from: 0.005, to: 7.1, color: cur.colors[0], width: 2.5 });
        g.plot(fine(cur.r), { from: 0.005, to: 7.1, color: cur.colors[1], width: 3 });
        const yf = cur.f(s.theta);
        const yr = cur.r(s.theta);
        if (Math.abs(yf) < lim) g.point([s.theta, yf], { color: cur.colors[0], size: 5.5 });
        if (Math.abs(yr) < lim) g.point([s.theta, yr], { color: cur.colors[1], size: 6 });
      },
      readout(s) {
        const sn = Math.sin(s.theta);
        const c = Math.cos(s.theta);
        const show = (v) => (Number.isFinite(v) && Math.abs(v) < 1e3 ? fmt(v) : '\\text{no value}');
        if (s.fn === 'sin') return [`$\\sin\\theta = ${fmt(sn)}$`, `$\\csc\\theta = 1/\\sin\\theta = ${show(Math.abs(sn) < 0.003 ? Infinity : 1 / sn)}$`];
        if (s.fn === 'cos') return [`$\\cos\\theta = ${fmt(c)}$`, `$\\sec\\theta = 1/\\cos\\theta = ${show(Math.abs(c) < 0.003 ? Infinity : 1 / c)}$`];
        const tangent = Math.abs(c) < 0.003 ? Infinity : sn / c;
        const cotangent = Math.abs(sn) < 0.003 ? Infinity : c / sn;
        return [`$\\tan\\theta = ${show(tangent)}$`, `$\\cot\\theta = 1/\\tan\\theta = ${show(cotangent)}$`];
      },
    },
    quiz: [
      { q: 'Which function is the reciprocal of cosine?', options: ['$\\sec\\theta$', '$\\csc\\theta$', '$\\cot\\theta$', '$\\arccos\\theta$'], answer: 0, explain: '$\\sec\\theta = \\frac{1}{\\cos\\theta}$. The inverse function $\\arccos$ is a different thing from the reciprocal.' },
      { q: 'What is $\\csc 30^\\circ$?', options: ['2', '$\\frac{1}{2}$', '$\\frac{2}{\\sqrt{3}}$', '$\\sqrt{3}$'], answer: 0, explain: '$\\sin 30^\\circ = \\frac{1}{2}$, so its reciprocal is 2.' },
      { q: 'What is $\\cot\\frac{\\pi}{2}$?', options: ['0', '1', 'It has no value', '$\\frac{\\pi}{2}$'], answer: 0, explain: '$\\cot\\theta = \\frac{\\cos\\theta}{\\sin\\theta}$, and at $\\frac{\\pi}{2}$ this is $\\frac{0}{1} = 0$. Writing it as $\\frac{1}{\\tan\\theta}$ only hides this, since tangent has no value there.' },
    ],
  },
  {
    id: 'inverse-trig-functions',
    title: 'Inverse Trig Functions',
    tutorial: `An **inverse** trig function answers: which angle has this ratio? Sine repeats, so we first restrict it to $[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$, where every value occurs once. Reflecting that piece across $y = x$ gives **arcsin**: $\\arcsin v$ is the angle in that range whose sine is $v$. Arccos uses $[0, \\pi]$, and arctan uses $(-\\frac{\\pi}{2}, \\frac{\\pi}{2})$.`,
    tryIt: 'Slide the reflection from 0 to 1 to fold the curve across the line. Then drag V along the $x$-axis and read off the angle.',
    viz: {
      view: { x: [-3.7, 4], y: [-3.4, 3.7] },
      params: {
        fn: { label: 'Function', type: 'select', value: 'sin', options: { sin: 'sine', cos: 'cosine', tan: 'tangent' } },
        t: { label: 'Reflect', min: 0, max: 1, step: 0.01, value: 1, play: { speed: 0.35, loop: true } },
      },
      points: {
        V: {
          x: 0.5, y: 0, color: 'purple', labelDir: [8, 16],
          constrain: (p, s) => {
            const hi = s.fn === 'tan' ? 3 : 1;
            return [clamp(p.x, -hi, hi), 0];
          },
        },
      },
      draw(g, s) {
        const table = {
          sin: { f: Math.sin, inv: Math.asin, a: -PI / 2, b: PI / 2, hi: 1 },
          cos: { f: Math.cos, inv: Math.acos, a: 0, b: PI, hi: 1 },
          tan: { f: Math.tan, inv: Math.atan, a: -1.25, b: 1.25, hi: 3 },
        }[s.fn];
        s.V.x = clamp(s.V.x, -table.hi, table.hi);
        s.V.y = 0;
        g.grid({ step: 1, minor: false });
        g.axes({ step: 1 });
        g.line([-1, -1], [1, 1], { color: 'purple', dash: [6, 6], width: 1.5 });
        g.text([3.3, 3.3], 'y = x', { color: 'purple', size: 14, math: true, align: 'right', dx: -6 });
        g.plot((x) => {
          const y = table.f(x);
          return Math.abs(y) > 3.3 ? NaN : y;
        }, { color: 'faint', width: 1.5, dash: [5, 5] });
        g.curve((u) => [u, table.f(u)], table.a, table.b, { color: 'blue', width: 2.5, alpha: 0.6 });
        g.curve((u) => {
          const y = table.f(u);
          return [lerp(u, y, s.t), lerp(y, u, s.t)];
        }, table.a, table.b, { color: 'red', width: 3.5 });
        if (s.t > 0.99) {
          const ang = table.inv(s.V.x);
          g.arrow([s.V.x, 0], [s.V.x, ang], { color: 'orange', width: 2 });
          g.arrow([s.V.x, ang], [0, ang], { color: 'orange', width: 2 });
          g.point([s.V.x, ang], { color: 'red', size: 6 });
        }
      },
      readout(s) {
        const names = { sin: ['\\arcsin', '\\sin', Math.asin], cos: ['\\arccos', '\\cos', Math.acos], tan: ['\\arctan', '\\tan', Math.atan] };
        const [name, base, inv] = names[s.fn];
        const v = s.V.x;
        const ang = inv(v);
        return [
          `$${name}(${fmt(v)}) = ${fmt(ang)} \\text{ rad} = ${fmt(ang / DEG, 1)}^\\circ$`,
          `$\\text{Check: } ${base}(${fmt(ang)}) = ${fmt(v)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is $\\arcsin\\frac{1}{2}$?', options: ['$\\frac{\\pi}{6}$', '$\\frac{5\\pi}{6}$', '$\\frac{\\pi}{3}$', '$\\frac{1}{\\sin(1/2)}$'], answer: 0, explain: 'The angle in $[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$ with sine $\\frac{1}{2}$ is $\\frac{\\pi}{6}$. $\\frac{5\\pi}{6}$ also has that sine, but it lies outside the range.' },
      { q: 'What is the range of $\\arccos$?', options: ['$[0, \\pi]$', '$[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$', '$[0, 2\\pi]$', '$[-1, 1]$'], answer: 0, explain: 'Cosine is restricted to $[0, \\pi]$ so that every value occurs once, and that interval becomes the range of the inverse.' },
      { q: 'What is $\\arctan(-1)$?', options: ['$-\\frac{\\pi}{4}$', '$\\frac{3\\pi}{4}$', '$\\frac{\\pi}{4}$', '$-\\frac{\\pi}{2}$'], answer: 0, explain: 'The angle in $(-\\frac{\\pi}{2}, \\frac{\\pi}{2})$ with tangent $-1$ is $-\\frac{\\pi}{4}$.' },
    ],
  },
];
