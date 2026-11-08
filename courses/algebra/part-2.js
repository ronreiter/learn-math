import { clamp, fmt, gcd } from '../../src/viz/mathutil.js';

const minus = (v) => fmt(v).replace('-', '−');

// ---- inequalities --------------------------------------------------------
const REL_TEXT = { lt: '<', le: '≤', gt: '>', ge: '≥' };
const REL_TEX = { lt: '<', le: '\\le', gt: '>', ge: '\\ge' };
const FLIP = { lt: 'gt', le: 'ge', gt: 'lt', ge: 'le' };
const holds = (v, rel, b) => (rel === 'lt' ? v < b : rel === 'le' ? v <= b : rel === 'gt' ? v > b : v >= b);

function solveIneq(s) {
  const a = Math.round(s.a);
  const b = s.b;
  if (a === 0) return { a, b, rel: s.rel, zero: true, ok: holds(0, s.rel, b) };
  const flip = a < 0;
  return { a, b, rel: s.rel, flip, bnd: clamp(b / a, -10.8, 10.8), exact: b / a, solRel: flip ? FLIP[s.rel] : s.rel };
}

const axTex = (a) => (a === 1 ? 'x' : a === -1 ? '-x' : `${a}x`);
const axText = (a) => axTex(a).replace('-', '−');

// ---- y = mx + b formatting ------------------------------------------------
function fracTexSigned(top, bottom) {
  const g = gcd(Math.abs(top), Math.abs(bottom)) || 1;
  const n = top / g;
  const d = bottom / g;
  return d === 1 ? `${n}` : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`;
}

function lineStr(m, b) {
  let t = 'y = ';
  if (m === 0) t += fmt(b);
  else {
    t += m === 1 ? 'x' : m === -1 ? '-x' : `${fmt(m)}x`;
    if (b > 0) t += ` + ${fmt(b)}`;
    else if (b < 0) t += ` - ${fmt(-b)}`;
  }
  return t;
}

function eqStr(a, b, c) {
  const term = (co, v, first) => {
    if (Math.abs(co) < 1e-9) return '';
    const abs = Math.abs(co);
    const num = abs === 1 ? '' : fmt(abs);
    const sign = co < 0 ? (first ? '-' : ' - ') : first ? '' : ' + ';
    return `${sign}${num}${v}`;
  };
  const left = term(a, 'x', true) + term(b, 'y', Math.abs(a) < 1e-9);
  return `${left || '0'} = ${fmt(c)}`;
}

function drawGeneralLine(g, a, b, c, o) {
  if (Math.abs(b) > Math.abs(a)) g.line([0, c / b], [1, (c - a) / b], o);
  else if (Math.abs(a) > 1e-9) g.line([c / a, 0], [(c - b) / a, 1], o);
}

// ---- exponent chips --------------------------------------------------------
const SUPERS = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((c) => SUPERS[c]).join('');

function chip(g, x, y, label, color, crossed) {
  g.circle([x, y], 0.38, { color, fill: true, fillAlpha: crossed ? 0.08 : 0.25, width: 2, alpha: crossed ? 0.45 : 1 });
  g.text([x, y], label, { color, size: 15, align: 'center', baseline: 'middle', bold: true, halo: false, alpha: crossed ? 0.45 : 1 });
  if (crossed) g.segment([x - 0.3, y - 0.3], [x + 0.3, y + 0.3], { color: 'red', width: 2 });
}

// ---- system data ------------------------------------------------------------
const SYSTEMS = {
  A: { a1: 1, b1: 1, c1: 5, a2: 1, b2: -1, c2: 1, sx: 3, sy: 2 },
  B: { a1: 2, b1: 1, c1: 7, a2: 1, b2: -3, c2: -7, sx: 2, sy: 3 },
  C: { a1: 3, b1: 2, c1: 12, a2: 1, b2: -1, c2: -1, sx: 2, sy: 3 },
};

export default [
  {
    id: 'inequalities',
    title: 'Inequalities on the Number Line',
    tutorial: `An inequality has a whole region of answers, drawn as a ray on the number line. An open dot leaves the boundary out and a filled dot includes it. You solve it like an equation, with one catch: multiplying or dividing by a negative number reverses the direction of the inequality.`,
    tryIt: 'Set $a$ to a negative value and watch the shaded ray jump to the other side. Drag the test point across the boundary to check it.',
    viz: {
      view: { x: [-11.5, 11.5], y: [-3, 5.2] },
      params: {
        a: { label: '$a$', min: -3, max: 3, step: 1, value: 2 },
        rel: { label: 'Relation', type: 'select', value: 'lt', options: { lt: '<', le: '≤', gt: '>', ge: '≥' } },
        b: { label: '$b$', min: -10, max: 10, step: 1, value: 6 },
      },
      points: {
        T: { x: -4, y: 0, color: 'orange', label: false, snap: 0.5, constrain: (p) => [clamp(p.x, -10.5, 10.5), 0] },
      },
      draw(g, s) {
        const eq = solveIneq(s);
        g.segment([-11, 0], [11, 0], { color: 'ink', width: 2 });
        for (let i = -10; i <= 10; i++) {
          g.segment([i, -0.15], [i, 0.15], { color: 'muted', width: 1 });
          if (i % 2 === 0) g.text([i, -0.45], minus(i), { color: 'muted', size: 12, align: 'center', baseline: 'top' });
        }
        if (eq.zero) {
          if (eq.ok) g.segment([-11, 0], [11, 0], { color: 'blue', width: 6 });
          g.text([0, 3.2], eq.ok ? 'Every x works' : 'No x works', { color: eq.ok ? 'green' : 'red', size: 20, align: 'center', baseline: 'middle', bold: true });
        } else {
          const left = eq.solRel === 'lt' || eq.solRel === 'le';
          const end = left ? -11 : 11;
          g.arrow([eq.bnd, 0], [end, 0], { color: 'blue', width: 6, head: 16 });
          const closed = eq.solRel === 'le' || eq.solRel === 'ge';
          g.circle([eq.bnd, 0], 0.2, { color: 'blue', fill: closed ? 'blue' : 'bg', fillAlpha: 1, width: 3 });
        }
        const t = s.T.x;
        const value = eq.a * t;
        const ok = eq.zero ? eq.ok : holds(value, s.rel, eq.b);
        g.text([t, 1], ok ? 'test: true' : 'test: false', { color: ok ? 'green' : 'red', size: 14, align: 'center', baseline: 'middle', bold: true });
        g.text([0, 4.6], `${axText(eq.a)} ${REL_TEXT[s.rel]} ${minus(eq.b)}`, { color: 'ink', size: 22, align: 'center', baseline: 'middle', bold: true });
        if (!eq.zero) {
          g.text([0, 3.8], `x ${REL_TEXT[eq.solRel]} ${minus(eq.exact)}`, { color: 'blue', size: 20, align: 'center', baseline: 'middle', bold: true });
          if (eq.flip) g.text([0, 3], `Dividing by ${minus(eq.a)} flips the sign`, { color: 'red', size: 14, align: 'center', baseline: 'middle' });
        }
      },
      readout(s) {
        const eq = solveIneq(s);
        const t = s.T.x;
        const lhs = fmt(eq.a * t);
        if (eq.zero) return [`$0 ${REL_TEX[s.rel]} ${fmt(eq.b)}$`, eq.ok ? 'True for every $x$.' : 'True for no $x$.'];
        const ok = holds(eq.a * t, s.rel, eq.b);
        return [
          `$${axTex(eq.a)} ${REL_TEX[s.rel]} ${fmt(eq.b)} \\Rightarrow x ${REL_TEX[eq.solRel]} ${fmt(eq.exact)}$`,
          `Test $x = ${fmt(t)}$: $${lhs} ${REL_TEX[s.rel]} ${fmt(eq.b)}$ is **${ok ? 'true' : 'false'}**.`,
        ];
      },
    },
    quiz: [
      { q: 'Solve $x + 3 > 7$.', options: ['$x > 4$', '$x > 10$', '$x < 4$', '$x \\ge 4$'], answer: 0, explain: 'Subtract 3 from both sides: $x > 4$. The strict sign stays strict.' },
      { q: 'Solve $-2x < 6$.', options: ['$x > -3$', '$x < -3$', '$x > 3$', '$x < 3$'], answer: 0, explain: 'Divide by $-2$ and flip the sign: $x > -3$.' },
      { q: 'A number line shows an open dot at 2 with a ray to the left. Which inequality is this?', options: ['$x < 2$', '$x \\le 2$', '$x > 2$', '$x \\ge 2$'], answer: 0, explain: 'The open dot excludes 2, and the ray to the left means smaller values, so $x < 2$.' },
    ],
  },
  {
    id: 'slope-intercept',
    title: 'Linear Functions and Slope',
    tutorial: `The equation $y = mx + b$ describes every non-vertical line. The **intercept** $b$ is where the line meets the $y$ axis. The **slope** $m$ is rise over run: how many units the line climbs for each step to the right. Slope can be negative, zero, or a fraction.`,
    tryIt: 'Drag P to change the rise and the run. Drag the point on the axis to slide the whole line up and down without changing its slope.',
    viz: {
      view: { x: [-10, 10], y: [-7, 7] },
      points: {
        B: { x: 0, y: 1, color: 'green', label: 'b', labelDir: [10, -12], snap: 1, constrain: (p) => [0, clamp(p.y, -6, 6)] },
        P: { x: 3, y: 4, color: 'red', snap: 1, constrain: (p) => [clamp(p.x, 1, 9), clamp(p.y, -7, 7)] },
      },
      draw(g, s) {
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        const b = s.B.y;
        const run = s.P.x;
        const rise = s.P.y - b;
        const m = rise / run;
        for (let i = 0; i < run; i++) {
          const y0 = b + m * i;
          g.polyline([[i, y0], [i + 1, y0], [i + 1, y0 + m]], { color: 'faint', width: 1.5 });
        }
        g.line([0, b], [run, s.P.y], { color: 'blue', width: 3 });
        if (rise !== 0) g.segment([run, b], s.P, { color: 'red', width: 3 });
        g.segment([0, b], [run, b], { color: 'teal', width: 3 });
        g.text([run / 2, b], `run ${run}`, { color: 'teal', size: 14, align: 'center', dy: 18, bold: true });
        if (rise !== 0) g.text([run, (b + s.P.y) / 2], `rise ${minus(rise)}`, { color: 'red', size: 14, dx: 8, baseline: 'middle', bold: true });
      },
      readout(s) {
        const b = s.B.y;
        const run = s.P.x;
        const rise = s.P.y - b;
        const m = rise / run;
        const mt = fracTexSigned(rise, run);
        const term = m === 0 ? '' : mt === '1' ? 'x' : mt === '-1' ? '-x' : `${mt}x`;
        const eq = term ? `${term}${b > 0 ? ` + ${b}` : b < 0 ? ` - ${-b}` : ''}` : `${b}`;
        return [
          `$y = ${eq}$`,
          `Slope $m = \\frac{${rise}}{${run}} = ${mt}$`,
          `Intercept $b = ${b}$`,
          m > 0 ? 'The line rises to the right.' : m < 0 ? 'The line falls to the right.' : 'The line is flat.',
        ];
      },
    },
    quiz: [
      { q: 'What is the slope of the line through $(0, 1)$ and $(2, 7)$?', options: ['$3$', '$\\frac{1}{3}$', '$\\frac{7}{2}$', '$4$'], answer: 0, explain: '$m = \\frac{7 - 1}{2 - 0} = \\frac{6}{2} = 3$.' },
      { q: 'What is the $y$-intercept of $y = -2x + 5$?', options: ['$5$', '$-2$', '$\\frac{5}{2}$', '$-5$'], answer: 0, explain: 'The intercept is the constant term $b$, which is $5$.' },
      { q: 'A line has slope $\\frac{1}{2}$ and passes through $(0, -1)$. What is $y$ when $x = 6$?', options: ['$2$', '$3$', '$-4$', '$5$'], answer: 0, explain: '$y = \\frac{1}{2}(6) - 1 = 3 - 1 = 2$.' },
    ],
  },
  {
    id: 'systems-by-graph',
    title: 'Systems of Equations by Graph',
    tutorial: `A **system** is two equations that must both be true. Each line is the set of points that satisfy one equation, so a solution must lie on both lines, which is their crossing point. Lines usually cross once, but parallel lines never meet, and two copies of one line share every point.`,
    tryIt: 'Drag T until both lines light up. Then make the slopes equal and see the crossing vanish.',
    viz: {
      view: { x: [-8, 8], y: [-7, 7] },
      params: {
        m1: { label: '$m_1$', min: -3, max: 3, step: 0.5, value: 1 },
        b1: { label: '$b_1$', min: -6, max: 6, step: 0.5, value: 1 },
        m2: { label: '$m_2$', min: -3, max: 3, step: 0.5, value: -1 },
        b2: { label: '$b_2$', min: -6, max: 6, step: 0.5, value: 5 },
      },
      points: {
        T: { x: -3, y: -2, color: 'orange', snap: 0.5, constrain: (p) => [clamp(p.x, -7.5, 7.5), clamp(p.y, -6.5, 6.5)] },
      },
      draw(g, s) {
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        const on1 = Math.abs(s.T.y - (s.m1 * s.T.x + s.b1)) < 0.01;
        const on2 = Math.abs(s.T.y - (s.m2 * s.T.x + s.b2)) < 0.01;
        g.line([0, s.b1], [1, s.b1 + s.m1], { color: 'blue', width: on1 ? 5 : 2.5 });
        g.line([0, s.b2], [1, s.b2 + s.m2], { color: 'red', width: on2 ? 5 : 2.5 });
        if (Math.abs(s.m1 - s.m2) > 1e-9) {
          const x = (s.b2 - s.b1) / (s.m1 - s.m2);
          const y = s.m1 * x + s.b1;
          if (Math.abs(x) <= 8 && Math.abs(y) <= 7) g.point([x, y], { color: 'green', size: 6 });
        }
        g.text([-7.7, 6.5], lineStr(s.m1, s.b1), { color: 'blue', size: 16, baseline: 'middle', bold: true });
        g.text([-7.7, 5.8], lineStr(s.m2, s.b2), { color: 'red', size: 16, baseline: 'middle', bold: true });
        g.text([s.T.x, s.T.y], on1 && on2 ? 'on both' : on1 ? 'on blue only' : on2 ? 'on red only' : 'on neither', { color: on1 && on2 ? 'green' : 'muted', size: 13, dy: 22, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const y1 = s.m1 * s.T.x + s.b1;
        const y2 = s.m2 * s.T.x + s.b2;
        const lines = [`$T = (${fmt(s.T.x)}, ${fmt(s.T.y)})$`];
        if (Math.abs(s.m1 - s.m2) < 1e-9) {
          lines.push(Math.abs(s.b1 - s.b2) < 1e-9 ? 'Same line: infinitely many solutions.' : 'Parallel lines: no solution.');
        } else {
          const x = (s.b2 - s.b1) / (s.m1 - s.m2);
          lines.push(`Solution: $(${fmt(x)}, ${fmt(s.m1 * x + s.b1)})$`);
        }
        lines.push(`Blue at $T$: $y = ${fmt(y1)}$, red at $T$: $y = ${fmt(y2)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'Where do $y = x + 1$ and $y = -x + 5$ intersect?', options: ['$(2, 3)$', '$(3, 2)$', '$(1, 2)$', '$(0, 1)$'], answer: 0, explain: 'Set $x + 1 = -x + 5$, so $2x = 4$ and $x = 2$. Then $y = 3$.' },
      { q: 'Two lines have the same slope and different intercepts. How many solutions does the system have?', options: ['None', 'One', 'Two', 'Infinitely many'], answer: 0, explain: 'They are parallel, so they never meet.' },
      { q: 'Is $(1, 4)$ a solution of the system $y = 2x + 2$ and $y = x + 3$?', options: ['Yes, it lies on both lines', 'No, it lies only on the first line', 'No, it lies only on the second line', 'No, it lies on neither line'], answer: 0, explain: '$2(1) + 2 = 4$ and $1 + 3 = 4$, so the point satisfies both equations.' },
    ],
  },
  {
    id: 'elimination-substitution',
    title: 'Elimination and Substitution',
    tutorial: `Two algebra methods find the crossing without a graph. **Elimination** adds a multiple of one equation to the other, choosing the multiple so a variable cancels. **Substitution** rewrites one equation for $y$ and puts it into the other. Any combination of the equations still passes through the solution, so the combined line pivots around that point.`,
    tryIt: 'In Elimination, slide $k$ and watch the purple line swing through the solution. Find a value of $k$ that makes it perfectly vertical or horizontal.',
    viz: {
      view: { x: [-4, 8], y: [-4, 8] },
      params: {
        sys: {
          label: 'System', type: 'select', value: 'A',
          options: { A: 'x+y=5, x−y=1', B: '2x+y=7, x−3y=−7', C: '3x+2y=12, x−y=−1' },
        },
        mode: { label: 'Method', type: 'select', value: 'elim', options: { elim: 'Elimination', sub: 'Substitution' } },
        k: { label: '$k$', min: -3, max: 3, step: 0.5, value: 0.5, visible: (s) => s.mode === 'elim' },
        x0: { label: '$x$', min: -2, max: 6, step: 0.25, value: 0, visible: (s) => s.mode === 'sub' },
      },
      draw(g, s) {
        const c = SYSTEMS[s.sys];
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        drawGeneralLine(g, c.a1, c.b1, c.c1, { color: 'blue', width: 2.5 });
        drawGeneralLine(g, c.a2, c.b2, c.c2, { color: 'red', width: 2.5 });
        g.text([-3.8, 7.5], eqStr(c.a1, c.b1, c.c1), { color: 'blue', size: 15, baseline: 'middle', bold: true });
        g.text([-3.8, 6.8], eqStr(c.a2, c.b2, c.c2), { color: 'red', size: 15, baseline: 'middle', bold: true });
        if (s.mode === 'elim') {
          const A = c.a1 + s.k * c.a2;
          const B = c.b1 + s.k * c.b2;
          const C = c.c1 + s.k * c.c2;
          if (Math.abs(s.k) > 1e-6) {
            const cancel = Math.abs(A) < 1e-6 || Math.abs(B) < 1e-6;
            drawGeneralLine(g, A, B, C, { color: cancel ? 'green' : 'purple', width: 4 });
            g.text([-3.8, 6.1], eqStr(A, B, C), { color: cancel ? 'green' : 'purple', size: 15, baseline: 'middle', bold: true });
          }
          g.point([c.sx, c.sy], { color: 'gold', size: 7 });
          return;
        }
        const y0 = (c.c1 - c.a1 * s.x0) / c.b1;
        const lhs = c.a2 * s.x0 + c.b2 * y0;
        const hit = Math.abs(lhs - c.c2) < 1e-6;
        g.segment([s.x0, 0], [s.x0, y0], { color: 'faint', dash: true, width: 1.5 });
        g.point([s.x0, y0], { color: hit ? 'green' : 'orange', size: 7 });
      },
      readout(s) {
        const c = SYSTEMS[s.sys];
        if (s.mode === 'elim') {
          const A = c.a1 + s.k * c.a2;
          const B = c.b1 + s.k * c.b2;
          const C = c.c1 + s.k * c.c2;
          const lines = [`Eq 1 $+ (${fmt(s.k)})\\cdot$ Eq 2: $${eqStr(A, B, C)}$`];
          if (Math.abs(B) < 1e-6) lines.push(`$y$ cancels, so $x = ${fmt(C / A)}$.`);
          else if (Math.abs(A) < 1e-6) lines.push(`$x$ cancels, so $y = ${fmt(C / B)}$.`);
          lines.push(`Solution stays at $(${c.sx}, ${c.sy})$.`);
          return lines;
        }
        const y0 = (c.c1 - c.a1 * s.x0) / c.b1;
        const lhs = c.a2 * s.x0 + c.b2 * y0;
        const hit = Math.abs(lhs - c.c2) < 1e-6;
        return [
          `$y = ${fmt(c.c1 / c.b1)} ${c.a1 / c.b1 >= 0 ? '-' : '+'} ${Math.abs(c.a1 / c.b1) === 1 ? '' : fmt(Math.abs(c.a1 / c.b1))}x$ from the first equation`,
          `At $x = ${fmt(s.x0)}$: $y = ${fmt(y0)}$`,
          `Second equation gives $${fmt(lhs)}$, needs $${fmt(c.c2)}$.`,
          hit ? 'This $x$ solves the system.' : 'Not the solution yet.',
        ];
      },
    },
    quiz: [
      { q: 'Add the equations $x + y = 10$ and $x - y = 4$. What is $x$?', options: ['$7$', '$3$', '$14$', '$6$'], answer: 0, explain: 'Adding gives $2x = 14$, so $x = 7$.' },
      { q: 'Substitute $y = 2x$ into $x + y = 12$. What is $x$?', options: ['$4$', '$6$', '$8$', '$12$'], answer: 0, explain: '$x + 2x = 12$ gives $3x = 12$, so $x = 4$.' },
      { q: 'Solve $2x + y = 8$ and $3x - y = 7$. What is $y$?', options: ['$2$', '$3$', '$5$', '$1$'], answer: 0, explain: 'Adding gives $5x = 15$, so $x = 3$. Then $y = 8 - 6 = 2$.' },
    ],
  },
  {
    id: 'exponent-laws',
    title: 'Exponent Laws',
    tutorial: `An exponent counts repeated factors: $a^3 = a \\cdot a \\cdot a$. Multiplying powers of the same base joins the rows, so **exponents add**. Dividing cancels matching factors, so **exponents subtract**, and a negative result means factors remain below the bar. A power of a power makes rows of rows, so **exponents multiply**.`,
    tryIt: 'In Quotient, set the bottom exponent larger than the top one and see which chips are left over.',
    viz: {
      view: { x: [-1, 12], y: [-1, 7] },
      params: {
        mode: { label: 'Law', type: 'select', value: 'product', options: { product: 'Product', quotient: 'Quotient', power: 'Power' } },
        a: { label: 'Base $a$', min: 2, max: 5, step: 1, value: 2 },
        m: { label: '$m$', min: 1, max: 6, step: 1, value: 3 },
        n: { label: '$n$', min: 1, max: 5, step: 1, value: 2 },
      },
      draw(g, s) {
        const a = Math.round(s.a);
        const m = Math.round(s.m);
        const n = Math.round(s.n);
        const sp = 0.88;
        if (s.mode === 'product') {
          for (let i = 0; i < m; i++) chip(g, 0.5 + i * sp, 3.5, a, 'blue', false);
          for (let i = 0; i < n; i++) chip(g, 0.5 + (m + i) * sp, 3.5, a, 'red', false);
          g.text([0.5 + ((m - 1) * sp) / 2, 2.6], `${m} factors`, { color: 'blue', size: 14, align: 'center', baseline: 'middle' });
          g.text([0.5 + (m + (n - 1) / 2) * sp, 2.6], `${n} factors`, { color: 'red', size: 14, align: 'center', baseline: 'middle' });
          g.text([5, 5.6], `${a}${sup(m)} × ${a}${sup(n)} = ${a}${sup(m + n)}`, { color: 'ink', size: 24, align: 'center', baseline: 'middle', bold: true });
        } else if (s.mode === 'quotient') {
          const cancels = Math.min(m, n);
          for (let i = 0; i < m; i++) chip(g, 2 + i * sp, 4.2, a, 'blue', i < cancels);
          for (let i = 0; i < n; i++) chip(g, 2 + i * sp, 2, a, 'red', i < cancels);
          g.segment([1.2, 3.1], [Math.max(m, n) * sp + 2.2, 3.1], { color: 'ink', width: 2 });
          const left = m - n;
          g.text([5, 5.6], `${a}${sup(m)} ÷ ${a}${sup(n)} = ${a}${sup(left)}`, { color: 'ink', size: 24, align: 'center', baseline: 'middle', bold: true });
          const count = Math.abs(left);
          const word = count === 1 ? 'factor' : 'factors';
          g.text([5, 0.7], left === 0 ? 'Everything cancels, leaving 1' : left > 0 ? `${count} ${word} left on top` : `${count} ${word} left below the bar`, { color: 'muted', size: 15, align: 'center', baseline: 'middle' });
        } else {
          for (let r = 0; r < n; r++) {
            for (let i = 0; i < m; i++) chip(g, 2 + i * sp, 4.9 - r * sp, a, r % 2 ? 'teal' : 'purple', false);
          }
          g.text([9.2, 3.5], `${n} rows of ${m}`, { color: 'muted', size: 15, align: 'center', baseline: 'middle' });
          g.text([5, 6.2], `(${a}${sup(m)})${sup(n)} = ${a}${sup(m * n)}`, { color: 'ink', size: 24, align: 'center', baseline: 'middle', bold: true });
        }
      },
      readout(s) {
        const a = Math.round(s.a);
        const m = Math.round(s.m);
        const n = Math.round(s.n);
        const value = (e) => (a ** e <= 1e6 ? ` = ${a ** e}` : '');
        if (s.mode === 'product') return [`$${a}^{${m}} \\cdot ${a}^{${n}} = ${a}^{${m + n}}${value(m + n)}$`];
        if (s.mode === 'power') return [`$(${a}^{${m}})^{${n}} = ${a}^{${m * n}}${value(m * n)}$`];
        const d = m - n;
        const after = d >= 0 ? value(d) : a ** -d <= 1e6 ? ` = \\frac{1}{${a ** -d}}` : '';
        return [`$\\frac{${a}^{${m}}}{${a}^{${n}}} = ${a}^{${d}}${after}$`];
      },
    },
    quiz: [
      { q: 'Simplify $x^3 \\cdot x^4$.', options: ['$x^7$', '$x^{12}$', '$2x^7$', '$x^{34}$'], answer: 0, explain: 'Same base, so add the exponents: $3 + 4 = 7$.' },
      { q: 'What is $(2^3)^2$?', options: ['$64$', '$32$', '$12$', '$36$'], answer: 0, explain: 'Multiply exponents: $2^6 = 64$.' },
      { q: 'What is $\\frac{5^2}{5^4}$?', options: ['$\\frac{1}{25}$', '$25$', '$-25$', '$\\frac{1}{5}$'], answer: 0, explain: 'Subtract exponents: $5^{-2} = \\frac{1}{25}$.' },
    ],
  },
  {
    id: 'square-roots',
    title: 'Square Roots',
    tutorial: `The **square root** of $N$ is the side of a square with area $N$. Perfect squares like 16 and 25 have whole-number sides. A number between them has a side between those whole numbers, so $\\sqrt{20}$ is a little under $4.5$. Squaring and taking the root undo each other for positive numbers.`,
    tryIt: 'Slide $N$ and watch the red side land between two whole numbers. It lines up exactly when $N$ is a perfect square.',
    viz: {
      view: { x: [-1.5, 12.5], y: [-2.5, 9] },
      params: {
        N: { label: '$N$', min: 1, max: 60, step: 1, value: 20 },
      },
      draw(g, s) {
        const N = Math.round(s.N);
        const r = Math.sqrt(N);
        const fl = Math.floor(r);
        const ce = Math.ceil(r);
        const perfect = fl === ce;
        for (let i = 0; i < fl; i++) for (let j = 0; j < fl; j++) g.rect(i, j, 1, 1, { color: 'blue', fill: true, fillAlpha: 0.2, width: 1 });
        if (!perfect) g.rect(0, 0, ce, ce, { color: 'muted', width: 1.5, dash: true });
        g.rect(0, 0, r, r, { color: 'red', fill: 'red', fillAlpha: 0.14, width: 3 });

        g.segment([0, -1], [8.5, -1], { color: 'ink', width: 2 });
        for (let i = 0; i <= 8; i++) {
          g.segment([i, -1.15], [i, -0.85], { color: 'muted', width: 1 });
          g.text([i, -1.45], `${i}`, { color: 'muted', size: 13, align: 'center', baseline: 'top' });
        }
        if (!perfect) g.segment([fl, -1], [ce, -1], { color: 'green', width: 5 });
        g.segment([r, -1], [r, 0], { color: 'red', width: 1.5, dash: true });
        g.point([r, -1], { color: 'red', size: 6 });
        const tx = 8.9;
        g.text([tx, 6.6], `Area = ${N}`, { color: 'ink', size: 18, baseline: 'middle', bold: true });
        g.text([tx, 5.6], `Side ≈ ${fmt(r)}`, { color: 'red', size: 18, baseline: 'middle', bold: true });
        g.text([tx, 4.6], perfect ? `√${N} = ${r} exactly` : `√${N} is between`, { color: perfect ? 'green' : 'muted', size: 14, baseline: 'middle' });
        if (!perfect) g.text([tx, 3.9], `${fl} and ${ce}`, { color: 'muted', size: 14, baseline: 'middle' });
      },
      readout(s) {
        const N = Math.round(s.N);
        const r = Math.sqrt(N);
        const fl = Math.floor(r);
        const ce = Math.ceil(r);
        return [
          `$\\sqrt{${N}} \\approx ${fmt(r)}$`,
          fl === ce ? `Perfect square: $${fl}^2 = ${N}$` : `$${fl}^2 = ${fl * fl} < ${N} < ${ce * ce} = ${ce}^2$`,
        ];
      },
    },
    quiz: [
      { q: 'What is $\\sqrt{49}$?', options: ['$7$', '$24.5$', '$49$', '$14$'], answer: 0, explain: '$7 \\times 7 = 49$.' },
      { q: 'Between which two whole numbers is $\\sqrt{30}$?', options: ['$5$ and $6$', '$4$ and $5$', '$15$ and $16$', '$29$ and $31$'], answer: 0, explain: '$5^2 = 25$ and $6^2 = 36$, and $30$ is between them.' },
      { q: 'Simplify $\\sqrt{50}$.', options: ['$5\\sqrt{2}$', '$25\\sqrt{2}$', '$2\\sqrt{5}$', '$10\\sqrt{5}$'], answer: 0, explain: '$\\sqrt{50} = \\sqrt{25 \\cdot 2} = 5\\sqrt{2}$.' },
    ],
  },
];
