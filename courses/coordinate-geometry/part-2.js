import { dist, mid, fmt, clamp, polar, unit, perp, add, sub, scale, dot, angleAt, DEG, TAU } from '../../src/viz/mathutil.js';

const box = (xm, ym) => (p) => [clamp(p.x, -xm, xm), clamp(p.y, -ym, ym)];

// Pixel offset for a label beside segment pq, on the side away from point c.
function awayFrom(p, q, c, px = 20) {
  const u = unit(sub(q, p));
  const n = perp(u);
  const side = dot(n, sub(c, p)) > 0 ? -1 : 1;
  return { dx: n.x * side * px, dy: -n.y * side * px };
}

// " + 2" or " - 2", or nothing for zero.
const plus = (v) => (Math.abs(v) < 1e-9 ? '' : ` ${v > 0 ? '+' : '-'} ${fmt(Math.abs(v))}`);
// "(x - 2)^2", with the sign flipped the way the equation reads.
const sq = (v, name) => (Math.abs(v) < 1e-9 ? `${name}^2` : `(${name} ${v > 0 ? '-' : '+'} ${fmt(Math.abs(v))})^2`);
// A polynomial term with its coefficient, leaving out a coefficient of 1.
const term = (v, name) => `${Math.abs(v) === 1 ? (v < 0 ? '-' : '') : fmt(v)}${name}`;
const shiftedX = (h) => (Math.abs(h) < 1e-9 ? 'x' : `x ${h > 0 ? '-' : '+'} ${fmt(Math.abs(h))}`);

// ---- shoelace ----
function shoelaceTerms(pts) {
  return pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    return p.x * q.y - q.x * p.y;
  });
}
const orderedVertices = (s) => (s.rev ? [s.D, s.C, s.B, s.A] : [s.A, s.B, s.C, s.D]);

// ---- parabola from focus and directrix ----
const parab = (s) => ({ h: s.F.x, k: (s.F.y + s.d) / 2, q: (s.F.y - s.d) / 2 });
function addDot(s, x, y) {
  if (s.trail.length < 120 && !s.trail.some((t) => Math.hypot(t.x - x, t.y - y) < 0.3)) s.trail.push({ x, y });
}

export default [
  {
    id: 'shoelace-area',
    title: 'The Shoelace Area Formula',
    tutorial: `The **shoelace formula** finds a polygon's area from its vertices. Each edge makes a signed triangle with the origin, positive or negative depending on which way the edge turns. The parts outside the polygon cancel, and the total is $$A = \\frac{1}{2}\\left|\\sum (x_i y_{i+1} - x_{i+1} y_i)\\right|$$`,
    tryIt: 'Step Edges from 0 to 4 and watch the signed triangles add up. Then reverse the order: every term changes sign but the area stays.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        k: { label: 'Edges', min: 0, max: 4, step: 1, value: 4, play: { speed: 1, loop: true }, format: (v) => String(Math.floor(v)) },
        rev: { label: 'Reverse the order', type: 'toggle', value: false },
      },
      points: {
        A: { x: 2, y: -1, color: 'blue', snap: 1, constrain: box(7, 5), labelDir: [10, 16] },
        B: { x: 7, y: 1, color: 'blue', snap: 1, constrain: box(7, 5) },
        C: { x: 5, y: 5, color: 'blue', snap: 1, constrain: box(7, 5) },
        D: { x: 1, y: 3, color: 'blue', snap: 1, constrain: box(7, 5), labelDir: [-14, -14] },
      },
      draw(g, s) {
        const pts = orderedVertices(s);
        const terms = shoelaceTerms(pts);
        const k = Math.floor(s.k);
        const O = { x: 0, y: 0 };
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        for (let i = 0; i < k; i++) {
          const p = pts[i];
          const q = pts[(i + 1) % 4];
          const t = terms[i];
          g.polygon([O, p, q], { color: t >= 0 ? 'blue' : 'red', fill: true, fillAlpha: 0.2, width: 1.5, alpha: 0.75 });
          g.text([(p.x + q.x) / 3, (p.y + q.y) / 3], `${t > 0 ? '+' : ''}${fmt(t)}`, { color: t >= 0 ? 'blue' : 'red', size: 15, bold: true, align: 'center', baseline: 'middle' });
        }
        g.polygon(pts, { color: 'ink', width: 2.5, fill: 'gold', fillAlpha: 0.12 });
        g.point(O, { color: 'ink', label: 'O', labelDir: [-14, 16], size: 4 });
      },
      readout(s) {
        const terms = shoelaceTerms(orderedVertices(s));
        const k = Math.floor(s.k);
        if (k === 0) return ['Add edges to build the sum.'];
        const used = terms.slice(0, k);
        const sum = used.reduce((a, b) => a + b, 0);
        const text = used.map((t, i) => (i === 0 ? fmt(t) : `${t < 0 ? '-' : '+'} ${fmt(Math.abs(t))}`)).join(' ');
        const lines = [`$S = ${text} = ${fmt(sum)}$`];
        if (k === 4) lines.push(`$\\text{Area} = \\frac{|S|}{2} = ${fmt(Math.abs(sum) / 2)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is the area of the triangle with vertices $(0, 0)$, $(4, 0)$, $(0, 3)$?', options: ['6', '12', '7', '3'], answer: 0, explain: 'The terms are $0$, $4 \\cdot 3 - 0 = 12$, and $0$. So $A = \\frac{12}{2} = 6$.' },
      { q: 'What is the area of the triangle with vertices $(1, 1)$, $(5, 2)$, $(3, 6)$?', options: ['9', '18', '12', '6'], answer: 0, explain: 'The terms are $1 \\cdot 2 - 5 \\cdot 1 = -3$, then $5 \\cdot 6 - 3 \\cdot 2 = 24$, then $3 \\cdot 1 - 1 \\cdot 6 = -3$. The sum is 18, so $A = 9$.' },
      { q: 'You list a polygon\'s vertices clockwise instead of counterclockwise. What happens to the shoelace sum?', options: ['It changes sign, and its absolute value stays the same', 'It stays exactly the same', 'It doubles', 'It becomes zero'], answer: 0, explain: 'Reversing the order flips the sign of every term. The absolute value in the formula removes that sign.' },
    ],
  },
  {
    id: 'equation-of-a-circle',
    title: 'The Equation of a Circle',
    tutorial: `A circle is every point at distance $r$ from a center $(h, k)$. Write that condition with the distance formula and square both sides: $$(x - h)^2 + (y - k)^2 = r^2$$ A point inside makes the left side smaller than $r^2$, and a point outside makes it larger. The equation is a test for membership.`,
    tryIt: 'Drag P until the left side equals exactly the right side. The circle turns gold when P lands on it.',
    viz: {
      view: { x: [-9, 9], y: [-7, 7] },
      params: {
        r: { label: '$r$', min: 1, max: 4, step: 0.5, value: 2.5 },
      },
      points: {
        C: { x: -1, y: -1, color: 'purple', snap: 0.5, constrain: box(3, 3), labelDir: [-14, -14] },
        P: { x: 2, y: 2, color: 'red', snap: 0.5, constrain: box(8, 6) },
      },
      draw(g, s) {
        const { C, P, r } = s;
        const dx = P.x - C.x;
        const dy = P.y - C.y;
        const lhs = dx * dx + dy * dy;
        const on = Math.abs(lhs - r * r) < 1e-9;
        const inside = lhs < r * r && !on;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        g.circle(C, r, { color: on ? 'gold' : inside ? 'green' : 'blue', width: 3, fill: true, fillAlpha: 0.12 });
        const K = { x: P.x, y: C.y };
        if (dx) g.segment(C, K, { color: 'blue', width: 3 });
        if (dy) g.segment(K, P, { color: 'green', width: 3 });
        if (dx && dy) {
          g.polygon([C, K, P], { color: 'gold', fill: true, fillAlpha: 0.12, stroke: false });
          g.rightAngle(C, K, P, { color: 'ink' });
        }
        g.segment(C, P, { color: 'purple', width: 2, dash: true });
        if (dx) g.text(mid(C, K), `x − h = ${fmt(dx)}`, { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'middle', dy: dy >= 0 ? 16 : -16 });
        if (dy) g.text(mid(K, P), `y − k = ${fmt(dy)}`, { color: 'green', size: 14, bold: true, baseline: 'middle', align: dx >= 0 ? 'left' : 'right', dx: dx >= 0 ? 10 : -10 });
      },
      readout(s) {
        const { C, P, r } = s;
        const dx = P.x - C.x;
        const dy = P.y - C.y;
        const lhs = dx * dx + dy * dy;
        const status = Math.abs(lhs - r * r) < 1e-9 ? 'on the circle' : lhs < r * r ? 'inside' : 'outside';
        return [
          `$${sq(C.x, 'x')} + ${sq(C.y, 'y')} = ${fmt(r * r)}$`,
          `$(${fmt(dx)})^2 + (${fmt(dy)})^2 = ${fmt(lhs)}$`,
          `$P$ is **${status}**.`,
        ];
      },
    },
    quiz: [
      { q: 'What are the center and radius of $(x - 3)^2 + (y + 2)^2 = 25$?', options: ['Center $(3, -2)$, radius 5', 'Center $(-3, 2)$, radius 5', 'Center $(3, -2)$, radius 25', 'Center $(3, 2)$, radius 5'], answer: 0, explain: 'Read $h = 3$ and $k = -2$ from the signs inside the squares, and $r = \\sqrt{25} = 5$.' },
      { q: 'Where is the point $(4, 5)$ relative to the circle $x^2 + y^2 = 36$?', options: ['Outside', 'Inside', 'On the circle'], answer: 0, explain: '$4^2 + 5^2 = 41$, which is larger than 36.' },
      { q: 'Complete the square in $x^2 + y^2 - 6x + 4y - 3 = 0$. What are the center and radius?', options: ['Center $(3, -2)$, radius 4', 'Center $(-3, 2)$, radius 4', 'Center $(3, -2)$, radius 16', 'Center $(3, -2)$, radius $\\sqrt{10}$'], answer: 0, explain: 'The equation becomes $(x - 3)^2 + (y + 2)^2 = 3 + 9 + 4 = 16$, so $r = 4$.' },
    ],
  },
  {
    id: 'line-meets-circle',
    title: 'Where a Line Meets a Circle',
    tutorial: `Substitute $y = mx + b$ into $x^2 + y^2 = r^2$ and you get a quadratic in $x$. Its discriminant decides everything: positive means two crossings, zero means the line just touches, and negative means they miss. The same answer comes from comparing the distance $d$ from the center to the line against $r$.`,
    tryIt: 'Raise b until the two crossings merge into one. Watch d reach r, the discriminant reach 0, and the dashed parabola touch the x-axis, all together.',
    viz: {
      view: { x: [-9, 9], y: [-6.5, 6.5] },
      params: {
        m: { label: '$m$', min: -3, max: 3, step: 0.05, value: 0.5 },
        b: { label: '$b$', min: -8, max: 8, step: 0.05, value: 1.5 },
        r: { label: '$r$', min: 1, max: 5, step: 0.5, value: 4 },
        quad: { label: 'Show the quadratic', type: 'toggle', value: true },
      },
      draw(g, s) {
        const { m, b, r } = s;
        const w = 1 + m * m;
        const disc = r * r * w - b * b;
        const d = Math.abs(b) / Math.sqrt(w);
        const touching = Math.abs(d - r) < 0.02;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        g.circle([0, 0], r, { color: 'blue', width: 3, fill: true, fillAlpha: 0.08 });
        g.plot((x) => m * x + b, { color: 'ink', width: 3 });
        const F = [-m * b / w, b / w];
        if (d > 1e-6) {
          g.segment([0, 0], F, { color: 'orange', width: 2.5 });
          g.text([F[0] / 2, F[1] / 2], `d = ${fmt(d)}`, { color: 'orange', size: 14, bold: true, baseline: 'middle', dx: 10, dy: 12 });
        }
        if (s.quad) {
          // The quadratic divided by its leading coefficient, then scaled to fit.
          g.plot((x) => (x * x + (2 * m * b * x + b * b - r * r) / w) / 4, { color: 'purple', width: 1.5, dash: true });
        }
        if (disc >= 0 || touching) {
          const root = Math.sqrt(Math.max(disc, 0));
          const xs = touching ? [-m * b / w] : [(-m * b + root) / w, (-m * b - root) / w];
          for (const x of xs) {
            const y = m * x + b;
            if (s.quad) g.segment([x, y], [x, 0], { color: 'purple', width: 1, dash: [3, 4] });
            g.point([x, y], { color: 'red', size: 7 });
            if (s.quad) g.point([x, 0], { color: 'purple', size: 5 });
          }
        }
      },
      readout(s) {
        const { m, b, r } = s;
        const w = 1 + m * m;
        const disc = 4 * (r * r * w - b * b);
        const d = Math.abs(b) / Math.sqrt(w);
        const touching = Math.abs(d - r) < 0.02;
        const count = touching ? 'one point (tangent)' : disc > 0 ? 'two points' : 'no points';
        return [
          `$${fmt(w)}x^2${Math.abs(m * b) < 1e-9 ? '' : `${plus(2 * m * b)}x`}${plus(b * b - r * r)} = 0$`,
          `$\\Delta = ${fmt(disc)},\\ d = ${fmt(d)},\\ r = ${fmt(r)}$`,
          `The line meets the circle in **${count}**.`,
        ];
      },
    },
    quiz: [
      { q: 'Where does the line $y = x + 1$ meet the circle $x^2 + y^2 = 25$?', options: ['$(3, 4)$ and $(-4, -3)$', '$(4, 3)$ and $(-3, -4)$', '$(3, 4)$ only', 'They do not meet'], answer: 0, explain: 'Substituting gives $2x^2 + 2x - 24 = 0$, or $(x + 4)(x - 3) = 0$. So $x = 3$ or $x = -4$, and $y = x + 1$.' },
      { q: 'A circle has radius 5 and a line is at distance 7 from its center. How many points do they share?', options: ['0', '1', '2', 'It depends on the slope'], answer: 0, explain: 'Since $d > r$, the whole line stays outside the circle.' },
      { q: 'For which values of $b$ is the line $y = b$ tangent to $x^2 + y^2 = 9$?', options: ['$b = \\pm 3$', '$b = \\pm 9$', '$b = 0$', '$b = \\pm\\sqrt{3}$'], answer: 0, explain: 'The line must be at distance $r = 3$ from the origin, so $|b| = 3$.' },
    ],
  },
  {
    id: 'tangent-from-a-point',
    title: 'Tangents from an Outside Point',
    tutorial: `A tangent touches the circle at a point $T$ where the radius meets it at a right angle, so $\\vec{TC} \\cdot \\vec{TP} = 0$. From an outside point $P$ at distance $d$ there are two such lines. The right triangle $CTP$ gives the tangent length: $$L = \\sqrt{d^2 - r^2}$$ From a point inside the circle there are none.`,
    tryIt: 'Drag Q around the circle until the angle at Q is 90°. That is when the dot product hits 0 and Q is a tangent point. Then drag P inside.',
    viz: {
      view: { x: [-9, 9], y: [-6.5, 6.5] },
      params: {
        r: { label: '$r$', min: 1.5, max: 4, step: 0.5, value: 3 },
        show: { label: 'Show the tangents', type: 'toggle', value: true },
      },
      points: {
        P: { x: 6, y: 2, color: 'red', constrain: box(8, 6) },
        Q: { x: 3 * Math.cos(15 * DEG), y: 3 * Math.sin(15 * DEG), color: 'orange', constrain: (p, s) => polar(s.r, Math.atan2(p.y, p.x)) },
      },
      draw(g, s) {
        const { P, r } = s;
        // Q lives on the circle, so it follows when the radius changes.
        const qa = Math.atan2(s.Q.y, s.Q.x);
        s.Q.x = r * Math.cos(qa);
        s.Q.y = r * Math.sin(qa);
        const Q = s.Q;
        const C = { x: 0, y: 0 };
        const d = dist(C, P);
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        g.circle(C, r, { color: 'blue', width: 3, fill: true, fillAlpha: 0.08 });
        g.point(C, { color: 'ink', label: 'C', labelDir: [-12, -14] });
        if (s.show && d > r + 0.02) {
          const L = Math.sqrt(d * d - r * r);
          const al = r * r / (d * d);
          const be = r * L / (d * d);
          const pp = perp(P);
          for (const sign of [1, -1]) {
            const T = add(scale(P, al), scale(pp, sign * be));
            g.line(P, T, { color: 'green', width: 2.5 });
            g.segment(C, T, { color: 'blue', width: 2 });
            g.rightAngle(C, T, P, { color: 'ink' });
            g.point(T, { color: 'green', size: 6 });
          }
        }
        g.segment(C, Q, { color: 'orange', width: 1.5, dash: true });
        if (dist(P, Q) > 1e-6) g.segment(Q, P, { color: 'orange', width: 2 });
        const ang = angleAt(C, Q, P) / DEG;
        if (Math.abs(ang - 90) < 1) g.rightAngle(C, Q, P, { color: 'red', size: 18 });
        else g.angle(C, Q, P, { color: 'orange', radius: 22 });
      },
      readout(s) {
        const { P, Q, r } = s;
        const C = { x: 0, y: 0 };
        const d = dist(C, P);
        const lines = [`$\\angle CQP = ${fmt(angleAt(C, Q, P) / DEG, 1)}^\\circ$`, `$\\vec{QC} \\cdot \\vec{QP} = ${fmt(dot(sub(C, Q), sub(P, Q)))}$`];
        if (Math.abs(d - r) < 0.02) lines.push('$P$ is on the circle: there is one tangent.');
        else if (d < r) lines.push('$P$ is inside: **no tangent lines** exist.');
        else {
          const L = Math.sqrt(d * d - r * r);
          const be = r * L / (d * d);
          const T = add(scale(P, r * r / (d * d)), scale(perp(P), be));
          lines.push(`$d = ${fmt(d)},\\ L = \\sqrt{${fmt(d * d)} - ${fmt(r * r)}} = ${fmt(L)}$`);
          lines.push(`$${fmt(T.x)}x${Math.abs(T.y) < 1e-9 ? '' : `${plus(T.y)}y`} = ${fmt(r * r)}$`);
        }
        return lines;
      },
    },
    quiz: [
      { q: 'A point is 13 units from the center of a circle of radius 5. How long is a tangent from the point to the circle?', options: ['12', '8', '18', '$\\sqrt{194}$'], answer: 0, explain: '$L = \\sqrt{13^2 - 5^2} = \\sqrt{144} = 12$.' },
      { q: 'What is the tangent to $x^2 + y^2 = 25$ at the point $(3, 4)$?', options: ['$3x + 4y = 25$', '$4x + 3y = 25$', '$3x + 4y = 5$', '$y = \\frac{4}{3}x$'], answer: 0, explain: 'The tangent at $(x_T, y_T)$ on $x^2 + y^2 = r^2$ is $x_T x + y_T y = r^2$, which is perpendicular to the radius.' },
      { q: 'How many tangent lines can be drawn to a circle from a point inside it?', options: ['0', '1', '2', 'Infinitely many'], answer: 0, explain: 'Every line through an inside point crosses the circle twice, so none can just touch it.' },
    ],
  },
  {
    id: 'parabola-focus-directrix',
    title: 'The Parabola from Focus and Directrix',
    tutorial: `A **parabola** is the set of points equally far from a fixed point, the **focus**, and a fixed line, the **directrix**. The vertex sits halfway between them, a distance $p$ from each. If the focus is $(h, k + p)$ and the directrix is $y = k - p$, then $$y = \\frac{(x - h)^2}{4p} + k$$`,
    tryIt: 'Drag P until its two distances match and the circle around P just touches the directrix. Each match leaves a dot. Trace the curve, then show it.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        d: { label: 'Directrix $y$', min: -5, max: -1, step: 0.5, value: -2 },
        curve: { label: 'Show the parabola', type: 'toggle', value: false },
        clear: { label: 'Clear dots', type: 'button', onClick(s) { s.trail = []; } },
      },
      points: {
        F: { x: 0, y: 1, color: 'gold', snap: 0.5, constrain: (p) => [clamp(p.x, -4, 4), clamp(p.y, -0.5, 4)], labelDir: [14, -14] },
        P: {
          x: 3, y: 3, color: 'red',
          constrain: (p, s) => {
            const { h, k, q } = parab(s);
            const x = clamp(p.x, -7.5, 7.5);
            const yc = (x - h) ** 2 / (4 * q) + k;
            if (Math.abs(p.y - yc) < 0.25) { addDot(s, x, yc); return [x, yc]; }
            return [x, clamp(p.y, -5.5, 5.5)];
          },
        },
      },
      init(s) {
        s.trail = [];
        for (let x = -3; x <= 3; x++) if (x !== 0) s.trail.push({ x, y: (x * x) / 6 - 0.5 });
        s.trail.push({ x: 0, y: -0.5 });
      },
      draw(g, s) {
        const { F, P, d } = s;
        const { h, k, q } = parab(s);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.line([-1, d], [1, d], { color: 'red', width: 3 });
        g.text([g.view.xmax - 0.2, d], 'directrix', { color: 'red', size: 14, align: 'right', baseline: 'bottom', dy: -6 });
        if (s.curve) g.plot((x) => (x - h) ** 2 / (4 * q) + k, { color: 'purple', width: 3 });
        const onCurve = (t) => Math.abs(Math.hypot(t.x - F.x, t.y - F.y) - Math.abs(t.y - d)) < 0.05;
        for (const t of s.trail) if (onCurve(t)) g.point(t, { color: 'purple', size: 4 });
        const PF = dist(P, F);
        const PD = Math.abs(P.y - d);
        const equal = Math.abs(PF - PD) < 1e-6;
        const foot = [P.x, d];
        g.circle(P, PF, { color: equal ? 'green' : 'faint', width: 1.5, dash: equal ? false : [4, 5] });
        g.segment(P, F, { color: 'blue', width: 3 });
        g.segment(P, foot, { color: 'orange', width: 3 });
        g.point(foot, { color: 'orange', size: 5, label: 'D', labelDir: [-16, 16] });
        if (equal) {
          g.ticks(P, F, 1, { color: 'green' });
          g.ticks(P, foot, 1, { color: 'green' });
        }
        if (PF > 0.5) g.text(mid(P, F), `PF = ${fmt(PF)}`, { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'middle', ...awayFrom(P, F, foot, 30) });
        if (PD > 0.5) g.text(mid(P, foot), `PD = ${fmt(PD)}`, { color: 'orange', size: 14, bold: true, baseline: 'middle', align: F.x >= P.x ? 'right' : 'left', dx: F.x >= P.x ? -10 : 10 });
      },
      readout(s) {
        const { F, P, d } = s;
        const { h, k, q } = parab(s);
        const PF = dist(P, F);
        const PD = Math.abs(P.y - d);
        return [
          `$PF = ${fmt(PF)},\\ PD = ${fmt(PD)}$`,
          Math.abs(PF - PD) < 1e-6 ? '$P$ is **on the parabola**.' : `$PF - PD = ${fmt(PF - PD)}$`,
          `$y = \\frac{${sq(h, 'x')}}{${fmt(4 * q)}}${plus(k)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A parabola has focus $(0, 2)$ and directrix $y = -2$. What is its equation?', options: ['$x^2 = 8y$', '$x^2 = 4y$', '$x^2 = 2y$', '$y^2 = 8x$'], answer: 0, explain: 'The vertex is the origin and $p = 2$, so $x^2 = 4py = 8y$.' },
      { q: 'A parabola has focus $(0, 3)$ and directrix $y = 1$. Where is its vertex?', options: ['$(0, 2)$', '$(0, 3)$', '$(0, 1)$', '$(0, 4)$'], answer: 0, explain: 'The vertex is halfway between the focus and the directrix, at height $\\frac{3 + 1}{2} = 2$.' },
      { q: 'A point on a parabola is 7 units from the focus. How far is it from the directrix?', options: ['7', '3.5', '14', 'It depends on the parabola'], answer: 0, explain: 'By definition, every point on a parabola is equally far from the focus and the directrix.' },
    ],
  },
  {
    id: 'vertex-form',
    title: 'Vertex Form',
    tutorial: `Any parabola opening up or down can be written in **vertex form**: $$y = a(x - h)^2 + k$$ The vertex is $(h, k)$. The number $a$ sets the shape: one step sideways from the vertex changes the height by $a$, two steps by $4a$. The focus sits at distance $p = \\frac{1}{4a}$ from the vertex.`,
    tryIt: 'Drag the vertex and compare to the faint $y = x^2$. Change $a$ and watch the stair steps of 1 and 4. Try a negative $a$.',
    viz: {
      view: { x: [-9, 9], y: [-7, 7] },
      params: {
        a: { label: '$a$', min: -3, max: 3, step: 0.25, value: 1 },
        focus: { label: 'Show focus and directrix', type: 'toggle', value: false },
      },
      points: {
        V: { x: 1, y: -2, color: 'red', snap: 0.5, constrain: box(6, 5), labelDir: [-16, 16] },
      },
      draw(g, s) {
        const { V, a } = s;
        const { x: h, y: k } = V;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        g.plot((x) => x * x, { color: 'faint', width: 2 });
        if (h || k) g.arrow([0, 0], V, { color: 'muted', width: 1.5, dash: true });
        g.segment([h, g.view.ymin], [h, g.view.ymax], { color: 'muted', dash: [3, 5], width: 1 });
        g.plot((x) => a * (x - h) ** 2 + k, { color: 'blue', width: 3 });
        if (a !== 0) {
          const onScreen = (y) => y > g.view.ymin + 0.4 && y < g.view.ymax - 0.4;
          for (const dir of [1, -1]) {
            let prev = { x: h, y: k };
            for (const step of [1, 2]) {
              const next = { x: h + dir * step, y: k + a * step * step };
              if (!onScreen(next.y)) break;
              const corner = { x: next.x, y: prev.y };
              g.segment(prev, corner, { color: 'green', width: 2 });
              g.segment(corner, next, { color: 'purple', width: 2 });
              g.point(next, { color: 'blue', size: 5 });
              prev = next;
            }
          }
          if (s.focus) {
            const p = 1 / (4 * a);
            g.line([-1, k - p], [1, k - p], { color: 'red', width: 2, dash: true });
            g.point([h, k + p], { color: 'gold', size: 7, label: 'F', labelDir: [12, -12] });
          }
        }
      },
      readout(s) {
        const { V, a } = s;
        const { x: h, y: k } = V;
        if (a === 0) return [`$y = ${fmt(k)}$`, 'With $a = 0$ the curve is a straight line, not a parabola.'];
        const b = -2 * a * h;
        const c = a * h * h + k;
        const coef = a === 1 ? '' : a === -1 ? '-' : fmt(a);
        const lines = [
          `$y = ${coef}${sq(h, 'x')}${plus(k)}$`,
          `$y = ${term(a, 'x^2')}${plus(b)}${Math.abs(b) < 1e-9 ? '' : 'x'}${plus(c)}$`,
        ];
        if (s.focus) lines.push(`$p = \\frac{1}{4a} = ${fmt(1 / (4 * a))}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is the vertex of $y = 2(x - 3)^2 + 5$?', options: ['$(3, 5)$', '$(-3, 5)$', '$(3, -5)$', '$(2, 5)$'], answer: 0, explain: 'Compare with $y = a(x - h)^2 + k$: here $h = 3$ and $k = 5$.' },
      { q: 'Which is $y = x^2 - 6x + 11$ in vertex form?', options: ['$y = (x - 3)^2 + 2$', '$y = (x + 3)^2 + 2$', '$y = (x - 3)^2 + 11$', '$y = (x - 6)^2 - 25$'], answer: 0, explain: 'Complete the square: $x^2 - 6x + 9 + 2 = (x - 3)^2 + 2$.' },
      { q: 'Where is the focus of $y = \\frac{1}{4}x^2$?', options: ['$(0, 1)$', '$(0, 4)$', '$(0, \\frac{1}{4})$', '$(1, 0)$'], answer: 0, explain: 'Here $a = \\frac{1}{4}$, so $p = \\frac{1}{4a} = 1$, and the focus is 1 above the vertex at the origin.' },
    ],
  },
  {
    id: 'reflective-property',
    title: 'The Reflective Property',
    tutorial: `Light reflects off a curve as if off its tangent, with equal angles to the normal. A parabola has a special property: every ray arriving parallel to its axis reflects through the focus. This is why satellite dishes and headlamp mirrors are parabolic. Run the path backward and light from the focus leaves as a parallel beam.`,
    tryIt: 'Drag P along the mirror and check that the two angles stay equal. Then tilt the incoming rays by a few degrees and watch them miss the focus.',
    viz: {
      view: { x: [-8, 8], y: [-1.5, 8.5] },
      params: {
        p: { label: '$p$', min: 1, max: 3, step: 0.1, value: 2 },
        tilt: { label: 'Tilt', min: -20, max: 20, step: 1, value: 0, format: (v) => `${Math.round(v)}°` },
      },
      points: {
        P: {
          x: 3, y: 9 / 8, color: 'red', labelDir: [14, 16],
          constrain: (q, s) => {
            const x = clamp(q.x, -4.5, 4.5);
            return [x, x * x / (4 * s.p)];
          },
        },
      },
      draw(g, s) {
        const { p } = s;
        // P lives on the mirror, so it follows when p changes.
        s.P.y = s.P.x * s.P.x / (4 * p);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        const tau = s.tilt * DEG;
        const d = { x: Math.sin(tau), y: -Math.cos(tau) };
        const trace = (x0, colorIn, colorOut, width) => {
          const y0 = x0 * x0 / (4 * p);
          const n = unit({ x: -x0 / (2 * p), y: 1 });
          const r = sub(d, scale(n, 2 * dot(d, n)));
          const top = g.view.ymax + 1;
          const t = (top - y0) / Math.cos(tau);
          g.segment([x0 - t * d.x, y0 - t * d.y], [x0, y0], { color: colorIn, width });
          let len = 40;
          if (Math.abs(r.x) > 1e-9) {
            const hit = (r.y - x0 * r.x / (2 * p)) * 4 * p / (r.x * r.x);
            if (hit > 1e-6 && hit < len) len = hit;
          }
          g.segment([x0, y0], [x0 + len * r.x, y0 + len * r.y], { color: colorOut, width });
          return { n, r, y0 };
        };
        for (let x = -4; x <= 4; x++) trace(x, 'gold', 'gold', 1.5);
        g.plot((x) => x * x / (4 * p), { color: 'ink', width: 4 });
        const hot = trace(s.P.x, 'red', 'green', 3);
        const Pt = { x: s.P.x, y: hot.y0 };
        g.line(Pt, add(Pt, perp(hot.n)), { color: 'muted', width: 1.5, dash: true });
        const nTip = add(Pt, scale(hot.n, 2));
        g.segment(Pt, nTip, { color: 'purple', width: 2 });
        g.angle(sub(Pt, d), Pt, nTip, { color: 'red', radius: 42 });
        g.angle(add(Pt, hot.r), Pt, nTip, { color: 'green', radius: 54 });
        g.point([0, p], { color: 'gold', size: 7, label: 'F', labelDir: [12, -12] });
      },
      readout(s) {
        const { p } = s;
        const x0 = s.P.x;
        const tau = s.tilt * DEG;
        const d = { x: Math.sin(tau), y: -Math.cos(tau) };
        const reflect = (x) => {
          const n = unit({ x: -x / (2 * p), y: 1 });
          return { n, r: sub(d, scale(n, 2 * dot(d, n))) };
        };
        const { n, r } = reflect(x0);
        const inAngle = Math.acos(clamp(dot(scale(d, -1), n), -1, 1)) / DEG;
        const outAngle = Math.acos(clamp(dot(r, n), -1, 1)) / DEG;
        const crossings = [];
        for (let x = -4; x <= 4; x++) {
          if (x === 0) continue;
          const b = reflect(x).r;
          if (Math.abs(b.x) > 1e-6) crossings.push(x * x / (4 * p) - (x / b.x) * b.y);
        }
        const low = Math.min(...crossings);
        const high = Math.max(...crossings);
        return [
          `$\\text{in} = ${fmt(inAngle, 1)}^\\circ,\\ \\text{out} = ${fmt(outAngle, 1)}^\\circ$`,
          `$F = (0, ${fmt(p)})$`,
          high - low < 0.01 ? 'All rays cross the axis at $F$.' : `Rays cross the axis between $y = ${fmt(low)}$ and $y = ${fmt(high)}$.`,
        ];
      },
    },
    quiz: [
      { q: 'Rays parallel to the axis of a parabolic mirror all reflect through which point?', options: ['The focus', 'The vertex', 'The midpoint of the axis', 'A point on the directrix'], answer: 0, explain: 'This is the reflective property, and it is exactly what the focus is named for.' },
      { q: 'A dish has the shape $y = \\frac{x^2}{16}$. Where should the receiver go?', options: ['$(0, 4)$', '$(0, 16)$', '$(0, 8)$', '$(0, \\frac{1}{16})$'], answer: 0, explain: 'Write $y = \\frac{x^2}{4p}$ with $4p = 16$, so $p = 4$. The focus is $(0, 4)$.' },
      { q: 'A vertical ray falling straight down hits $y = \\frac{x^2}{8}$ at $(4, 2)$. In what direction does it leave?', options: ['Horizontally, toward the focus at $(0, 2)$', 'Straight back up', 'Along the tangent line', 'Down through the vertex'], answer: 0, explain: 'Here $4p = 8$, so the focus is $(0, 2)$. The reflected ray goes from $(4, 2)$ to $(0, 2)$, which is horizontal.' },
    ],
  },
  {
    id: 'ellipse-from-two-foci',
    title: 'The Ellipse from Two Foci',
    tutorial: `Pin both ends of a string at two points, the **foci**, pull it tight with a pencil, and draw. The pencil traces an **ellipse**: the set of points whose distances to the two foci add to a constant, $2a$. The bar under the diagram is the string. Its split moves as the pencil travels, and its total length never changes.`,
    tryIt: 'Press play and watch the blue and red parts of the bar trade length. Move the foci together until the ellipse is nearly a circle.',
    viz: {
      view: { x: [-9, 9], y: [-7.8, 6.5] },
      params: {
        L: { label: 'String $2a$', min: 3, max: 12, step: 0.2, value: 9 },
        th: { label: 'Pencil', min: 0, max: 360, step: 1, value: 70, play: { speed: 40, loop: true }, format: (v) => `${Math.round(v)}°` },
      },
      points: {
        F1: { x: -3, y: 0, color: 'blue', snap: 0.25, label: 'F₁', labelDir: [-10, -16], constrain: (p) => [clamp(p.x, -5, -0.5), 0] },
        F2: { x: 3, y: 0, color: 'red', snap: 0.25, label: 'F₂', labelDir: [-10, -16], constrain: (p) => [clamp(p.x, 0.5, 5), 0] },
      },
      draw(g, s) {
        const a = s.L / 2;
        const c = (s.F2.x - s.F1.x) / 2;
        const cx = (s.F1.x + s.F2.x) / 2;
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        if (a <= c + 1e-6) {
          g.segment(s.F1, s.F2, { color: 'orange', width: 3, dash: true });
          return;
        }
        const b = Math.sqrt(a * a - c * c);
        const at = (t) => [cx + a * Math.cos(t), b * Math.sin(t)];
        const th = s.th * DEG;
        g.curve(at, 0, TAU, { color: 'faint', width: 1.5, dash: true });
        if (th > 0) g.curve(at, 0, th, { color: 'gold', width: 4 });
        const P = at(th);
        const d1 = dist(P, s.F1);
        const d2 = dist(P, s.F2);
        g.segment(s.F1, P, { color: 'blue', width: 3 });
        g.segment(s.F2, P, { color: 'red', width: 3 });
        g.point(P, { color: 'ink', size: 7, label: 'P', labelDir: [10, -14] });
        const y = -7.2;
        const x0 = -a;
        g.segment([x0, y], [x0 + d1, y], { color: 'blue', width: 8 });
        g.segment([x0 + d1, y], [a, y], { color: 'red', width: 8 });
        g.text([x0 + d1 / 2, y], fmt(d1), { color: 'blue', size: 13, bold: true, align: 'center', baseline: 'bottom', dy: -7 });
        g.text([x0 + d1 + d2 / 2, y], fmt(d2), { color: 'red', size: 13, bold: true, align: 'center', baseline: 'bottom', dy: -7 });
      },
      readout(s) {
        const a = s.L / 2;
        const c = (s.F2.x - s.F1.x) / 2;
        if (a <= c + 1e-6) return ['The string is too short to reach both foci and a pencil.', `$2a = ${fmt(s.L)} \\le 2c = ${fmt(2 * c)}$`];
        const cx = (s.F1.x + s.F2.x) / 2;
        const b = Math.sqrt(a * a - c * c);
        const th = s.th * DEG;
        const P = [cx + a * Math.cos(th), b * Math.sin(th)];
        const d1 = dist(P, s.F1);
        const d2 = dist(P, s.F2);
        return [
          `$PF_1 + PF_2 = ${fmt(d1)} + ${fmt(d2)} = ${fmt(d1 + d2)}$`,
          `$2a = ${fmt(s.L)},\\ 2c = ${fmt(2 * c)}$`,
          `$b = \\sqrt{a^2 - c^2} = ${fmt(b)}$`,
        ];
      },
    },
    quiz: [
      { q: 'An ellipse has foci $(\\pm 4, 0)$, and the distances from any point on it to the two foci add to 10. How far does it extend above the center?', options: ['3', '5', '4', '6'], answer: 0, explain: 'Here $a = 5$ and $c = 4$, so $b = \\sqrt{25 - 16} = 3$.' },
      { q: 'A point on an ellipse has $PF_1 + PF_2 = 12$ and $PF_1 = 7.5$. What is $PF_2$?', options: ['4.5', '7.5', '6', '19.5'], answer: 0, explain: 'The distances must total 12, so $PF_2 = 12 - 7.5 = 4.5$.' },
      { q: 'What shape do you get if the two foci are the same point?', options: ['A circle', 'A line segment', 'A parabola', 'A hyperbola'], answer: 0, explain: 'Every point then has the same distance $a$ from the single focus, which is a circle.' },
    ],
  },
];
