import { dist, mid, fmt, clamp, polar, DEG, TAU } from '../../src/viz/mathutil.js';

const round15 = (a) => Math.round(a / (15 * DEG)) * (15 * DEG);
const normDeg = (d) => ((Math.round(d) % 360) + 360) % 360;

// Mean anomaly to eccentric anomaly, by Newton's method.
function keplerE(M, e) {
  let E = M + e * Math.sin(M);
  for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}

// The conic r = e d / (1 - e cos theta), with a focus at the origin and directrix x = -d.
function conicAt(e, d, th) {
  const den = 1 - e * Math.cos(th);
  if (Math.abs(den) < 1e-3) return [NaN, NaN];
  const r = e * d / den;
  if (Math.abs(r) > 60) return [NaN, NaN];
  return [r * Math.cos(th), r * Math.sin(th)];
}

// Polar curve table: r(theta), sweep length, formula text.
const POLAR = {
  rose: { r: (s, t) => 2 * s.a * Math.cos(s.k * t), T: TAU, tex: (s) => `r = ${fmt(2 * s.a)}\\cos(${s.k}\\theta)` },
  cardioid: { r: (s, t) => s.a * (1 + Math.cos(t)), T: TAU, tex: (s) => `r = ${fmt(s.a)}(1 + \\cos\\theta)` },
  limacon: { r: (s, t) => s.a * (0.5 + Math.cos(t)), T: TAU, tex: (s) => `r = ${fmt(s.a)}(\\frac{1}{2} + \\cos\\theta)` },
  spiral: { r: (s, t) => s.a * t / TAU, T: 2 * TAU, tex: (s) => `r = \\frac{${fmt(s.a)}\\,\\theta}{2\\pi}` },
};

// Parametric curves: position, parameter range, arrow scale, formulas.
const R = 1.2;
const PARAM = {
  line: { f: (s, t) => [-6 + 6 * t, -4 + 4 * t], t0: 0, t1: 2, v: 0.3, x: () => '-6 + 6t', y: () => '-4 + 4t' },
  circle: { f: (s, t) => [5 * Math.cos(t), 5 * Math.sin(t)], t0: 0, t1: TAU, v: 0.5, x: () => '5\\cos t', y: () => '5\\sin t' },
  parabola: { f: (s, t) => [t, t * t / 6 - 4], t0: -6, t1: 6, v: 0.8, x: () => 't', y: () => '\\frac{t^2}{6} - 4' },
  lissajous: {
    f: (s, t) => [6 * Math.sin(s.p * t + s.ph * DEG), 5 * Math.sin(s.q * t)], t0: 0, t1: TAU, v: 0.08,
    x: (s) => `6\\sin(${s.p}t + ${fmt(s.ph)}^\\circ)`, y: (s) => `5\\sin(${s.q}t)`,
  },
  cycloid: { f: (s, t) => [R * (t - Math.sin(t)) - R * Math.PI * 2, R * (1 - Math.cos(t))], t0: 0, t1: 2 * TAU, v: 0.9, x: () => '1.2(t - \\sin t) - 2.4\\pi', y: () => '1.2(1 - \\cos t)' },
};

export default [
  {
    id: 'ellipse-standard-form',
    title: 'The Ellipse in Standard Form',
    tutorial: `Centered at the origin, an ellipse with semi-axes $a$ and $b$ has the equation $$\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1$$ It is a circle of radius $a$ squashed vertically to height $b$. The point $(a\\cos\\theta,\\ b\\sin\\theta)$ always satisfies it, because $\\cos^2\\theta + \\sin^2\\theta = 1$. The foci sit on the longer axis.`,
    tryIt: 'Press play and follow the dashed drop to the ellipse. Then make $b$ larger than $a$ and watch the foci.',
    viz: {
      view: { x: [-8, 8], y: [-7, 7] },
      params: {
        a: { label: '$a$', min: 1, max: 6, step: 0.25, value: 5 },
        b: { label: '$b$', min: 1, max: 6, step: 0.25, value: 3 },
        th: { label: '$\\theta$', min: 0, max: 360, step: 1, value: 50, play: { speed: 40, loop: true }, format: (v) => `${Math.round(v)}°` },
      },
      draw(g, s) {
        const { a, b } = s;
        const th = s.th * DEG;
        const Q = [a * Math.cos(th), a * Math.sin(th)];
        const P = [a * Math.cos(th), b * Math.sin(th)];
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        g.circle([0, 0], a, { color: 'faint', width: 1.5, dash: true });
        g.ellipse([0, 0], a, b, { color: 'blue', width: 3, fill: true, fillAlpha: 0.1 });
        g.segment([0, 0], [a, 0], { color: 'red', width: 3 });
        g.segment([0, 0], [0, b], { color: 'green', width: 3 });
        g.text([a / 2, 0], 'a', { color: 'red', size: 17, math: true, align: 'center', baseline: 'top', dy: 6 });
        g.text([0, b / 2], 'b', { color: 'green', size: 17, math: true, baseline: 'middle', dx: 8 });
        const c = Math.sqrt(Math.abs(a * a - b * b));
        if (c > 1e-6) {
          for (const sign of [1, -1]) {
            g.point(a > b ? [sign * c, 0] : [0, sign * c], { color: 'gold', size: 6 });
          }
        }
        g.segment(Q, P, { color: 'purple', dash: [4, 4], width: 2 });
        g.segment([0, 0], Q, { color: 'faint', width: 1 });
        g.point(Q, { color: 'purple', size: 5, label: 'Q', labelDir: [10, -12] });
        g.point(P, { color: 'ink', size: 7, label: 'P', labelDir: [10, 14] });
      },
      readout(s) {
        const { a, b } = s;
        const th = s.th * DEG;
        const x = a * Math.cos(th);
        const y = b * Math.sin(th);
        const u = (x * x) / (a * a);
        const v = (y * y) / (b * b);
        const c = Math.sqrt(Math.abs(a * a - b * b));
        return [
          `$\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = ${fmt(u)} + ${fmt(v)} = ${fmt(u + v)}$`,
          `$c = \\sqrt{|a^2 - b^2|} = ${fmt(c)}$`,
          `$\\text{Area} = \\pi ab = ${fmt(Math.PI * a * b)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Where are the foci of $\\frac{x^2}{25} + \\frac{y^2}{9} = 1$?', options: ['$(\\pm 4, 0)$', '$(\\pm 5, 0)$', '$(0, \\pm 4)$', '$(\\pm 3, 0)$'], answer: 0, explain: 'Here $a = 5$ and $b = 3$, so $c = \\sqrt{25 - 9} = 4$, on the longer, horizontal axis.' },
      { q: 'What is the length of the major axis of $\\frac{x^2}{16} + \\frac{y^2}{36} = 1$?', options: ['12', '6', '8', '36'], answer: 0, explain: 'The larger denominator is 36, so the semi-major axis is 6 and the full axis is $2 \\cdot 6 = 12$.' },
      { q: 'What is the area of the ellipse $\\frac{x^2}{25} + \\frac{y^2}{9} = 1$?', options: ['$15\\pi$', '$25\\pi$', '$8\\pi$', '$34\\pi$'], answer: 0, explain: 'The area is $\\pi a b = \\pi \\cdot 5 \\cdot 3 = 15\\pi$.' },
    ],
  },
  {
    id: 'eccentricity',
    title: 'Eccentricity',
    tutorial: `**Eccentricity** measures how far an ellipse is from a circle: $$e = \\frac{c}{a}$$ It is the distance from the center to a focus, as a fraction of the semi-major axis. At $e = 0$ the foci meet and you get a circle. As $e$ nears 1 the ellipse stretches thin. Planets orbit with one focus at the Sun.`,
    tryIt: 'Try the Earth and Halley buttons. Watch how much closer and faster the body gets near the Sun when $e$ is large.',
    viz: {
      view: { x: [-8, 8], y: [-7, 7] },
      params: {
        e: { label: '$e$', min: 0, max: 0.98, step: 0.01, value: 0.6 },
        earth: { label: 'Earth', type: 'button', onClick(s) { s.e = 0.0167; } },
        mercury: { label: 'Mercury', type: 'button', onClick(s) { s.e = 0.2056; } },
        halley: { label: 'Halley', type: 'button', onClick(s) { s.e = 0.967; } },
      },
      animate: true,
      init(s) { s.M = 2; },
      update(s, dt) { s.M = (s.M + dt * 0.9) % TAU; },
      draw(g, s) {
        const a = 6;
        const { e } = s;
        const c = a * e;
        const b = a * Math.sqrt(1 - e * e);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.circle([0, 0], a, { color: 'faint', width: 1, dash: true });
        g.ellipse([0, 0], a, b, { color: 'blue', width: 3, fill: true, fillAlpha: 0.08 });
        const E = keplerE(s.M, e);
        const X = [a * Math.cos(E), b * Math.sin(E)];
        g.segment([c, 0], X, { color: 'muted', width: 1.5, dash: true });
        g.segment([0, 0], [c, 0], { color: 'orange', width: 4 });
        g.segment([c, 0], [a, 0], { color: 'blue', width: 2, alpha: 0.5 });
        if (e > 0.08) g.text([c / 2, 0], `c = ${fmt(c)}`, { color: 'orange', size: 14, bold: true, align: 'center', baseline: 'top', dy: 8 });
        g.text([0, b], `b = ${fmt(b)}`, { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'bottom', dy: -6 });
        g.point([c, 0], { color: 'gold', size: 9, label: 'Sun', labelDir: [10, -16] });
        if (e > 0.03) g.point([-c, 0], { color: 'faint', size: 5 });
        g.point(X, { color: 'blue', size: 6 });
      },
      readout(s) {
        const a = 6;
        const { e } = s;
        return [
          `$e = \\frac{c}{a} = ${fmt(e, 3)},\\ \\frac{b}{a} = ${fmt(Math.sqrt(1 - e * e), 3)}$`,
          `$\\text{nearest} = a(1 - e) = ${fmt(a * (1 - e))}$`,
          `$\\text{farthest} = a(1 + e) = ${fmt(a * (1 + e))}$`,
        ];
      },
    },
    quiz: [
      { q: 'An ellipse has semi-major axis 10 and its foci are 6 from the center. What is its eccentricity?', options: ['0.6', '0.8', '1.67', '0.4'], answer: 0, explain: '$e = \\frac{c}{a} = \\frac{6}{10} = 0.6$. The value 0.8 is $\\frac{b}{a}$, a different ratio.' },
      { q: 'What shape has eccentricity 0?', options: ['A circle', 'A long thin ellipse', 'A parabola', 'A straight line'], answer: 0, explain: 'If $e = 0$ then $c = 0$, so both foci are at the center and the curve is a circle.' },
      { q: 'An orbit has $a = 10$ and $e = 0.5$. How close does the body get to the focus?', options: ['5', '15', '10', '7.5'], answer: 0, explain: 'The nearest distance is $a(1 - e) = 10 \\cdot 0.5 = 5$. The value 15 is the farthest distance.' },
    ],
  },
  {
    id: 'hyperbola-from-foci',
    title: 'The Hyperbola from Foci',
    tutorial: `A **hyperbola** is the set of points whose distances to two foci **differ** by a constant $2a$. Where an ellipse fixes the sum, a hyperbola fixes the difference, which gives two separate branches. With foci at $(\\pm c, 0)$ and $b^2 = c^2 - a^2$: $$\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1$$`,
    tryIt: 'Slide P along the branch. Both distances grow, but the gold difference at the bottom stays fixed. Then set $2a$ larger than $2c$.',
    viz: {
      view: { x: [-10, 10], y: [-8.2, 7.5] },
      params: {
        L: { label: '$2a$', min: 1, max: 12, step: 0.2, value: 4 },
        u: { label: 'Slide $P$', min: -1, max: 1, step: 0.01, value: 0.55, play: { speed: 0.3, loop: true } },
        side: { label: 'Branch', type: 'select', value: 'right', options: { right: 'Right', left: 'Left' } },
      },
      points: {
        F: { x: 5, y: 0, color: 'red', label: 'F₂', labelDir: [10, -14], constrain: (p) => [clamp(p.x, 1, 8), 0] },
      },
      draw(g, s) {
        const a = s.L / 2;
        const c = s.F.x;
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        const F1 = [-c, 0];
        g.point(F1, { color: 'blue', size: 6, label: 'F₁', labelDir: [-10, -14] });
        if (a >= c - 1e-6) return;
        const b = Math.sqrt(c * c - a * a);
        const tc = Math.min(Math.acosh(Math.max(1.0001, 14 / a)), Math.asinh(6 / b));
        const sign = s.side === 'right' ? 1 : -1;
        const curve = (sg) => (t) => [sg * a * Math.cosh(t), b * Math.sinh(t)];
        g.curve(curve(1), -tc, tc, { color: sign === 1 ? 'purple' : 'faint', width: sign === 1 ? 3 : 2 });
        g.curve(curve(-1), -tc, tc, { color: sign === -1 ? 'purple' : 'faint', width: sign === -1 ? 3 : 2 });
        const tp = Math.min(Math.acosh(Math.max(1.0001, 9.2 / a)), Math.asinh(5.6 / b));
        const t = s.u * tp;
        const P = curve(sign)(t);
        const d1 = dist(P, F1);
        const d2 = dist(P, s.F);
        g.segment(F1, P, { color: 'blue', width: 3 });
        g.segment(s.F, P, { color: 'red', width: 3 });
        g.point(P, { color: 'ink', size: 7, label: 'P', labelDir: [10, -14] });
        const y1 = -6.8;
        const y2 = -7.5;
        const x0 = -9.5;
        const k = 0.5;
        g.segment([x0, y1], [x0 + k * d1, y1], { color: 'blue', width: 7 });
        g.segment([x0, y2], [x0 + k * d2, y2], { color: 'red', width: 7 });
        const lo = Math.min(d1, d2);
        const hi = Math.max(d1, d2);
        g.segment([x0 + k * lo, d1 < d2 ? y1 : y2], [x0 + k * hi, d1 < d2 ? y1 : y2], { color: 'gold', width: 5 });
        g.text([x0 + k * hi, (y1 + y2) / 2], `difference ${fmt(hi - lo)}`, { color: 'gold', size: 14, bold: true, dx: 10, baseline: 'middle' });
      },
      readout(s) {
        const a = s.L / 2;
        const c = s.F.x;
        if (a >= c - 1e-6) return ['$2a$ must be smaller than $2c$, or no point can have that difference.', `$2a = ${fmt(s.L)},\\ 2c = ${fmt(2 * c)}$`];
        const b = Math.sqrt(c * c - a * a);
        const tp = Math.min(Math.acosh(Math.max(1.0001, 9.2 / a)), Math.asinh(5.6 / b));
        const sign = s.side === 'right' ? 1 : -1;
        const P = [sign * a * Math.cosh(s.u * tp), b * Math.sinh(s.u * tp)];
        const d1 = dist(P, [-c, 0]);
        const d2 = dist(P, s.F);
        return [
          `$PF_1 = ${fmt(d1)},\\ PF_2 = ${fmt(d2)}$`,
          `$|PF_1 - PF_2| = ${fmt(Math.abs(d1 - d2))} = 2a$`,
          `$b^2 = c^2 - a^2 = ${fmt(b * b)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A hyperbola has foci $(\\pm 5, 0)$ and $2a = 6$. What is its equation?', options: ['$\\frac{x^2}{9} - \\frac{y^2}{16} = 1$', '$\\frac{x^2}{9} + \\frac{y^2}{16} = 1$', '$\\frac{x^2}{25} - \\frac{y^2}{9} = 1$', '$\\frac{x^2}{16} - \\frac{y^2}{9} = 1$'], answer: 0, explain: 'Here $a = 3$ and $c = 5$, so $b^2 = 25 - 9 = 16$.' },
      { q: 'What stays constant as a point moves along a hyperbola?', options: ['$|PF_1 - PF_2|$', '$PF_1 + PF_2$', '$PF_1 \\cdot PF_2$', '$PF_1 / PF_2$'], answer: 0, explain: 'A hyperbola fixes the difference of the distances. The ellipse is the one that fixes the sum.' },
      { q: 'On a hyperbola with $2a = 8$, a point is 3 units from the nearer focus. How far is it from the other focus?', options: ['11', '5', '8', '24'], answer: 0, explain: 'The farther distance exceeds the nearer one by $2a$, so it is $3 + 8 = 11$.' },
    ],
  },
  {
    id: 'asymptotes',
    title: 'Asymptotes',
    tutorial: `A hyperbola approaches two straight lines but never reaches them: $$y = \\pm\\frac{b}{a}x$$ These **asymptotes** are the diagonals of the box with half-width $a$ and half-height $b$. Far from the center, the $1$ in the standard equation hardly matters, so the curve nearly follows the lines.`,
    tryIt: 'Zoom out with the slider. The curve and its asymptotes merge. Then push P outward and watch the red gap shrink, though it never reaches zero.',
    viz: {
      view: { x: [-9, 9], y: [-6.5, 6.5] },
      params: {
        a: { label: '$a$', min: 1, max: 6, step: 0.25, value: 3 },
        b: { label: '$b$', min: 1, max: 5, step: 0.25, value: 2 },
        z: { label: 'Zoom out', min: 1, max: 20, step: 0.5, value: 1, format: (v) => `${v}×` },
        u: { label: 'Slide $P$', min: 0, max: 1, step: 0.005, value: 0.5, play: { speed: 0.15, loop: true } },
      },
      draw(g, s) {
        const { a, b, z } = s;
        const toView = (x, y) => [x / z, y / z];
        g.grid({ step: 1 });
        g.axes({ step: 2, formatX: (x) => fmt(x * z), formatY: (y) => fmt(y * z) });
        g.polygon([toView(a, b), toView(-a, b), toView(-a, -b), toView(a, -b)], { color: 'green', width: 2, fill: true, fillAlpha: 0.08 });
        g.line(toView(-a, -b), toView(a, b), { color: 'orange', width: 2 });
        g.line(toView(-a, b), toView(a, -b), { color: 'orange', width: 2 });
        const tmax = Math.min(Math.acosh(Math.max(1.0001, 10 * z / a)), Math.asinh(7 * z / b));
        const curve = (sg) => (t) => toView(sg * a * Math.cosh(t), b * Math.sinh(t));
        g.curve(curve(1), -tmax, tmax, { color: 'blue', width: 3 });
        g.curve(curve(-1), -tmax, tmax, { color: 'blue', width: 3 });
        const xmax = Math.min(8 * z, 5.5 * z * a / b);
        const x = a + (xmax - a) * s.u;
        const y = (b / a) * Math.sqrt(Math.max(0, x * x - a * a));
        const yA = (b / a) * x;
        g.segment(toView(x, y), toView(x, yA), { color: 'red', width: 3 });
        g.point(toView(x, y), { color: 'red', size: 7, label: 'P', labelDir: [12, 16] });
        g.point(toView(x, yA), { color: 'orange', size: 4 });
      },
      readout(s) {
        const { a, b, z } = s;
        const xmax = Math.min(8 * z, 5.5 * z * a / b);
        const x = a + (xmax - a) * s.u;
        const y = (b / a) * Math.sqrt(Math.max(0, x * x - a * a));
        const gap = (b / a) * x - y;
        return [
          `$y = \\pm\\frac{${fmt(b)}}{${fmt(a)}}x$`,
          `$P = (${fmt(x)}, ${fmt(y)})$`,
          `$\\text{gap} = ${fmt(gap, 3)},\\ \\frac{y}{x} = ${fmt(y / x, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What are the asymptotes of $\\frac{x^2}{16} - \\frac{y^2}{9} = 1$?', options: ['$y = \\pm\\frac{3}{4}x$', '$y = \\pm\\frac{4}{3}x$', '$y = \\pm\\frac{9}{16}x$', '$y = \\pm\\frac{16}{9}x$'], answer: 0, explain: 'Here $a = 4$ and $b = 3$, so the slopes are $\\pm\\frac{b}{a} = \\pm\\frac{3}{4}$.' },
      { q: 'What are the asymptotes of $x^2 - y^2 = 4$?', options: ['$y = \\pm x$', '$y = \\pm 2x$', '$y = \\pm\\frac{1}{2}x$', '$y = \\pm 4x$'], answer: 0, explain: 'Dividing by 4 gives $\\frac{x^2}{4} - \\frac{y^2}{4} = 1$, so $a = b = 2$ and the slopes are $\\pm 1$.' },
      { q: 'For a point far out on the right branch of $x^2 - y^2 = 1$ with $y > 0$, how does $y$ compare with $x$?', options: ['$y$ is slightly less than $x$', '$y$ is exactly $x$', '$y$ is slightly more than $x$', '$y$ is about half of $x$'], answer: 0, explain: 'Since $y^2 = x^2 - 1$, we have $y = \\sqrt{x^2 - 1}$, which is just below $x$ and never equal to it.' },
    ],
  },
  {
    id: 'one-eccentricity',
    title: 'One Eccentricity for All Conics',
    tutorial: `A single rule produces every conic. Fix a focus $F$, a directrix, and a ratio $e$, then take all points with $$PF = e \\cdot PD$$ When $e < 1$ the curve is an ellipse, when $e = 1$ a parabola, and when $e > 1$ a hyperbola. As $e$ shrinks toward 0 the ellipse approaches a circle.`,
    tryIt: 'Sweep $e$ slowly from 0.2 up past 1 and on to 2.5, and watch the ellipse open up into a parabola and then split. PF over PD always stays equal to e.',
    viz: {
      view: { x: [-9, 9], y: [-6, 6] },
      params: {
        e: { label: '$e$', min: 0.2, max: 2.5, step: 0.05, value: 0.7 },
        d: { label: 'Directrix gap', min: 1, max: 4, step: 0.25, value: 3 },
        u: { label: 'Slide $P$', min: 0, max: 1, step: 0.005, value: 0.3 },
      },
      draw(g, s) {
        const { e, d } = s;
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.line([-d, -1], [-d, 1], { color: 'red', width: 3 });
        g.text([-d, g.view.ymax - 0.4], 'directrix', { color: 'red', size: 14, align: 'right', baseline: 'middle', dx: -6 });
        g.curve((t) => conicAt(e, d, t), 0, TAU, { color: 'purple', width: 3, samples: 1600 });
        g.point([0, 0], { color: 'gold', size: 7, label: 'F', labelDir: [12, -12] });
        const th = conicPoint(s);
        const P = conicAt(e, d, th);
        if (Number.isFinite(P[0])) {
          const foot = [-d, P[1]];
          g.segment([0, 0], P, { color: 'blue', width: 3 });
          g.segment(P, foot, { color: 'orange', width: 3 });
          g.point(foot, { color: 'orange', size: 5 });
          g.point(P, { color: 'ink', size: 7, label: 'P', labelDir: [10, -14] });
        }
      },
      readout(s) {
        const { e, d } = s;
        const name = Math.abs(e - 1) < 1e-3 ? 'parabola' : e < 1 ? 'ellipse' : 'hyperbola';
        const P = conicAt(e, d, conicPoint(s));
        const lines = [`$e = ${fmt(e)}$: **${name}**`];
        if (Number.isFinite(P[0])) {
          const PF = Math.hypot(P[0], P[1]);
          const PD = Math.abs(P[0] + d);
          lines.push(`$PF = ${fmt(PF)},\\ PD = ${fmt(PD)}$`);
          lines.push(`$\\frac{PF}{PD} = ${fmt(PF / PD)}$`);
        }
        return lines;
      },
    },
    quiz: [
      { q: 'A conic has eccentricity $e = 1.5$. What kind of curve is it?', options: ['A hyperbola', 'An ellipse', 'A parabola', 'A circle'], answer: 0, explain: 'Any eccentricity greater than 1 gives a hyperbola.' },
      { q: 'A conic has $e = 0.5$. A point on it is 6 units from the directrix. How far is it from the focus?', options: ['3', '12', '6', '0.5'], answer: 0, explain: '$PF = e \\cdot PD = 0.5 \\cdot 6 = 3$.' },
      { q: 'Which eccentricity makes every point equally far from the focus and the directrix?', options: ['$e = 1$', '$e = 0$', '$e = 2$', '$e = \\frac{1}{2}$'], answer: 0, explain: 'With $PF = e \\cdot PD$, equal distances mean $e = 1$, which is the parabola.' },
    ],
  },
  {
    id: 'polar-coordinates',
    title: 'Polar Coordinates',
    tutorial: `Polar coordinates describe a point by how far out it is and at what angle: $(r, \\theta)$. To go from polar to Cartesian, use $x = r\\cos\\theta$ and $y = r\\sin\\theta$. In reverse, $r = \\sqrt{x^2 + y^2}$. A negative $r$ means walking backward along the ray, so one point has many polar names.`,
    tryIt: 'Drag P and read both coordinate pairs. Press play on Walk to watch how polar directions work: turn first, then step out.',
    viz: {
      view: { x: [-9, 9], y: [-8, 8] },
      params: {
        walk: { label: 'Walk', min: 0, max: 1, step: 0.01, value: 1, play: { speed: 0.3, loop: false } },
        xy: { label: 'Show x and y', type: 'toggle', value: true },
      },
      points: {
        P: {
          x: 5 * Math.cos(60 * DEG), y: 5 * Math.sin(60 * DEG), color: 'red',
          constrain: (p) => {
            const r = clamp(Math.round(Math.hypot(p.x, p.y) * 2) / 2, 0, 6.5);
            return polar(r, round15(Math.atan2(p.y, p.x)));
          },
        },
      },
      draw(g, s) {
        const { P } = s;
        for (let r = 1; r <= 7; r++) g.circle([0, 0], r, { color: 'faint', width: 1 });
        for (let d = 0; d < 360; d += 30) {
          const out = polar(7, d * DEG);
          g.segment([0, 0], out, { color: 'faint', width: 1 });
          g.text(polar(7.45, d * DEG), `${d}°`, { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        }
        g.axes({ step: 1, numbers: false });
        const r = Math.hypot(P.x, P.y);
        const theta = r < 1e-9 ? 0 : (Math.atan2(P.y, P.x) + TAU) % TAU;
        const turned = theta * Math.min(1, s.walk * 2);
        const stepped = r * Math.max(0, 2 * s.walk - 1);
        if (turned > 1e-6) {
          g.sector([0, 0], 1.2, 0, turned, { color: 'blue', fill: true, fillAlpha: 0.2 });
          g.text(polar(1.7, turned / 2), `${Math.round(turned / DEG)}°`, { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'middle' });
        }
        g.ray([0, 0], polar(1, turned), { color: 'muted', width: 1.5, dash: true });
        g.segment([0, 0], polar(stepped, turned), { color: 'red', width: 3.5 });
        if (s.xy && r > 1e-6) {
          g.segment([0, 0], [P.x, 0], { color: 'blue', width: 2.5 });
          g.segment([P.x, 0], P, { color: 'green', width: 2.5 });
          if (Math.abs(P.x) > 0.8) g.text([P.x / 2, 0], 'r cos θ', { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'middle', dy: P.y >= 0 ? 15 : -15 });
          if (Math.abs(P.y) > 0.8) g.text([P.x, P.y / 2], 'r sin θ', { color: 'green', size: 14, bold: true, baseline: 'middle', align: P.x >= 0 ? 'left' : 'right', dx: P.x >= 0 ? 10 : -10 });
        }
        g.point(polar(stepped, turned), { color: 'red', size: 5 });
      },
      readout(s) {
        const { P } = s;
        const r = Math.hypot(P.x, P.y);
        const deg = r < 1e-9 ? 0 : normDeg(Math.atan2(P.y, P.x) / DEG);
        return [
          `$(r, \\theta) = (${fmt(r)}, ${deg}^\\circ)$`,
          `$(x, y) = (${fmt(P.x)}, ${fmt(P.y)})$`,
          `$\\text{Same point: } (${fmt(-r)}, ${(deg + 180) % 360}^\\circ)$`,
        ];
      },
    },
    quiz: [
      { q: 'Convert the polar point $(2, 60^\\circ)$ to Cartesian.', options: ['$(1, \\sqrt{3})$', '$(\\sqrt{3}, 1)$', '$(-1, \\sqrt{3})$', '$(2, 60)$'], answer: 0, explain: '$x = 2\\cos 60^\\circ = 1$ and $y = 2\\sin 60^\\circ = \\sqrt{3}$.' },
      { q: 'What are the polar coordinates of $(0, -5)$, using $r > 0$ and $0^\\circ \\le \\theta < 360^\\circ$?', options: ['$(5, 270^\\circ)$', '$(5, 90^\\circ)$', '$(-5, 270^\\circ)$', '$(5, 180^\\circ)$'], answer: 0, explain: 'The point is 5 from the origin, straight down the negative y-axis, at $270^\\circ$.' },
      { q: 'Which polar pair names the same point as $(3, 40^\\circ)$?', options: ['$(-3, 220^\\circ)$', '$(-3, 40^\\circ)$', '$(3, 220^\\circ)$', '$(3, -40^\\circ)$'], answer: 0, explain: 'Turning a further $180^\\circ$ and walking backward returns to the same place.' },
    ],
  },
  {
    id: 'polar-curves',
    title: 'Polar Curves',
    tutorial: `A polar curve gives the distance as a function of the angle: $r = f(\\theta)$. Sweep the angle and plot the point at distance $r$. Rose curves $r = a\\cos(k\\theta)$ have $k$ petals when $k$ is odd and $2k$ when even, because negative $r$ retraces the same spot. Cardioids and spirals come from equally simple rules.`,
    tryIt: 'Sweep the angle and compare the curve with the unrolled graph of r on the right. Note where r goes negative: the point jumps across the center.',
    viz: {
      view: { x: [-8.5, 14], y: [-6.5, 6.5] },
      params: {
        kind: { label: 'Curve', type: 'select', value: 'rose', options: { rose: 'Rose', cardioid: 'Cardioid', limacon: 'Limaçon', spiral: 'Spiral' } },
        a: { label: '$a$', min: 1, max: 3, step: 0.25, value: 2.5 },
        k: { label: '$k$', min: 1, max: 7, step: 1, value: 3, visible: (s) => s.kind === 'rose' },
        u: { label: 'Sweep', min: 0, max: 1, step: 0.002, value: 0.62, play: { speed: 0.15, loop: true }, format: (v) => `${Math.round(v * 100)}%` },
      },
      draw(g, s) {
        const curve = POLAR[s.kind];
        const O = [-2, 0];
        const th = s.u * curve.T;
        const at = (t) => { const r = curve.r(s, t); return [O[0] + r * Math.cos(t), r * Math.sin(t)]; };
        g.grid({ step: 1, minor: false });
        for (let r = 2; r <= 6; r += 2) g.circle(O, r, { color: 'faint', width: 1 });
        for (let d = 0; d < 180; d += 45) {
          g.line(O, polar(1, d * DEG, O), { color: 'faint', width: 1 });
        }
        g.curve(at, 0, curve.T, { color: 'faint', width: 2, samples: 900 });
        if (th > 0) g.curve(at, 0, th, { color: 'blue', width: 3, samples: 900 });
        const r = curve.r(s, th);
        const P = at(th);
        g.segment(O, polar(6.3, th, O), { color: 'muted', width: 1.5, dash: true });
        g.segment(O, P, { color: r < 0 ? 'red' : 'purple', width: 3 });
        g.point(O, { color: 'ink', size: 4 });
        g.point(P, { color: r < 0 ? 'red' : 'purple', size: 7 });
        // The unrolled graph of r against theta.
        const x0 = 6;
        const W = 7.5;
        const X = (t) => x0 + (t / curve.T) * W;
        g.segment([x0, 0], [x0 + W + 0.4, 0], { color: 'axis', width: 1.5 });
        g.segment([x0, -6], [x0, 6], { color: 'axis', width: 1.5 });
        g.text([x0 + W + 0.5, 0], 'θ', { color: 'muted', size: 15, math: true, baseline: 'middle', dx: 2 });
        g.text([x0, 6.1], 'r', { color: 'muted', size: 15, math: true, baseline: 'bottom', align: 'right', dx: -4 });
        const half = curve.T === TAU ? 'π' : '2π';
        const full = curve.T === TAU ? '2π' : '4π';
        g.text([X(curve.T / 2), 0], half, { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 6 });
        g.text([X(curve.T), 0], full, { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 6 });
        g.curve((t) => [X(t), curve.r(s, t)], 0, curve.T, { color: 'faint', width: 2, samples: 600 });
        if (th > 0) g.curve((t) => [X(t), curve.r(s, t)], 0, th, { color: 'blue', width: 3, samples: 600 });
        g.segment([X(th), 0], [X(th), r], { color: r < 0 ? 'red' : 'purple', width: 2.5 });
        g.point([X(th), r], { color: r < 0 ? 'red' : 'purple', size: 6 });
      },
      readout(s) {
        const curve = POLAR[s.kind];
        const th = s.u * curve.T;
        const r = curve.r(s, th);
        const lines = [`$${curve.tex(s)}$`, `$\\theta = ${Math.round(th / DEG)}^\\circ,\\ r = ${fmt(r)}$`];
        if (s.kind === 'rose') lines.push(`$${s.k}$ is ${s.k % 2 ? 'odd' : 'even'}: **${s.k % 2 ? s.k : 2 * s.k} petals**`);
        return lines;
      },
    },
    quiz: [
      { q: 'What does the polar equation $r = 3$ draw?', options: ['A circle of radius 3 centered at the origin', 'A vertical line', 'A ray at angle 3', 'A spiral'], answer: 0, explain: 'Every angle gets the same distance 3 from the origin.' },
      { q: 'How many petals does $r = 4\\cos(3\\theta)$ have?', options: ['3', '6', '4', '12'], answer: 0, explain: 'For odd $k$ the number of petals is $k$, so 3.' },
      { q: 'How many petals does $r = 2\\cos(4\\theta)$ have?', options: ['8', '4', '2', '16'], answer: 0, explain: 'For even $k$ the number of petals is $2k$, so 8.' },
    ],
  },
  {
    id: 'parametric-curves',
    title: 'Parametric Curves',
    tutorial: `A **parametric curve** gives $x$ and $y$ separately as functions of a third variable $t$, often thought of as time. The pair $(x(t), y(t))$ traces a path, and the speed along it is part of the description. Each coordinate follows its own simple rule, and the curve is what those two motions draw together.`,
    tryIt: 'Press play on t and watch the blue and green shadows on the axes. Each one just moves back and forth. Then try Lissajous with p = 3 and q = 2.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        kind: { label: 'Curve', type: 'select', value: 'lissajous', options: { line: 'Line', circle: 'Circle', parabola: 'Parabola', lissajous: 'Lissajous', cycloid: 'Cycloid' } },
        u: { label: '$t$', min: 0, max: 1, step: 0.002, value: 0.35, play: { speed: 0.12, loop: true }, format: (v) => `${Math.round(v * 100)}%` },
        p: { label: '$p$', min: 1, max: 5, step: 1, value: 3, visible: (s) => s.kind === 'lissajous' },
        q: { label: '$q$', min: 1, max: 5, step: 1, value: 2, visible: (s) => s.kind === 'lissajous' },
        ph: { label: 'Phase', min: 0, max: 180, step: 5, value: 90, visible: (s) => s.kind === 'lissajous', format: (v) => `${v}°` },
        vel: { label: 'Show velocity', type: 'toggle', value: true },
      },
      draw(g, s) {
        const c = PARAM[s.kind];
        const t = c.t0 + s.u * (c.t1 - c.t0);
        const at = (tt) => c.f(s, tt);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.curve(at, c.t0, c.t1, { color: 'faint', width: 2, samples: 900 });
        if (s.u > 0) g.curve(at, c.t0, t, { color: 'gold', width: 3.5, samples: 900 });
        const [x, y] = at(t);
        if (s.kind === 'cycloid') {
          const center = [R * t - R * Math.PI * 2, R];
          g.circle(center, R, { color: 'blue', width: 2 });
          g.segment(center, [x, y], { color: 'blue', width: 2 });
          g.segment([g.view.xmin, 0], [g.view.xmax, 0], { color: 'ink', width: 2 });
        } else {
          g.segment([x, y], [x, 0], { color: 'blue', width: 1, dash: [3, 4] });
          g.segment([x, y], [0, y], { color: 'green', width: 1, dash: [3, 4] });
        }
        g.point([x, 0], { color: 'blue', size: 7 });
        g.point([0, y], { color: 'green', size: 7 });
        if (s.vel) {
          const eps = 1e-4;
          const [x2, y2] = at(t + eps);
          const vx = (x2 - x) / eps;
          const vy = (y2 - y) / eps;
          g.arrow([x, y], [x + vx * c.v, y + vy * c.v], { color: 'red', width: 2.5 });
        }
        g.point([x, y], { color: 'ink', size: 7, label: 'P', labelDir: [10, -14] });
      },
      readout(s) {
        const c = PARAM[s.kind];
        const t = c.t0 + s.u * (c.t1 - c.t0);
        const [x, y] = c.f(s, t);
        return [
          `$t = ${fmt(t)}$`,
          `$x(t) = ${c.x(s)} = ${fmt(x)}$`,
          `$y(t) = ${c.y(s)} = ${fmt(y)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Eliminate $t$ from $x = 2t$, $y = t + 1$. What is the curve?', options: ['$y = \\frac{x}{2} + 1$', '$y = 2x + 1$', '$y = \\frac{x}{2} + 2$', '$y = 2x + 2$'], answer: 0, explain: 'From $x = 2t$ we get $t = \\frac{x}{2}$, so $y = \\frac{x}{2} + 1$.' },
      { q: 'What curve do $x = 3\\cos t$, $y = 3\\sin t$ trace?', options: ['A circle of radius 3', 'An ellipse with semi-axes 3 and 9', 'A line segment', 'A parabola'], answer: 0, explain: '$x^2 + y^2 = 9(\\cos^2 t + \\sin^2 t) = 9$, which is a circle of radius 3.' },
      { q: 'For $x = t^2$, $y = t$, where is the point at $t = -2$?', options: ['$(4, -2)$', '$(-4, -2)$', '$(4, 2)$', '$(-2, 4)$'], answer: 0, explain: '$x = (-2)^2 = 4$ and $y = -2$.' },
    ],
  },
];

// The angle that places P on the part of the conic inside the view.
function conicPoint(s) {
  const { e, d, u } = s;
  const lim = clamp((1 - (e * d) / 10) / e, -1, 1);
  const thMin = Math.acos(lim);
  return thMin + u * (TAU - 2 * thMin);
}
