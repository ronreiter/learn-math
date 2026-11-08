import { dist, mid, along, fmt, gcd, unit, perp, project, lineIntersect, rotate, add, sub, scale, dot, clamp, DEG } from '../../src/viz/mathutil.js';

// Keeps a handle inside a box, clear of the canvas edge.
const box = (xm, ym) => (p) => [clamp(p.x, -xm, xm), clamp(p.y, -ym, ym)];

// A number in parentheses when negative, for substituted formulas.
const par = (v) => (v < 0 ? `(${fmt(v)})` : fmt(v));

// ---- exact fractions, for handles that snap to integers ----
function reduce(n, d) {
  const k = gcd(Math.abs(n), Math.abs(d)) || 1;
  return d < 0 ? [-n / k, -d / k] : [n / k, d / k];
}
const fracTex = ([a, b]) => {
  if (b === 1) return String(a);
  return a < 0 ? `-\\frac{${-a}}{${b}}` : `\\frac{${a}}{${b}}`;
};
function coefTex(f, name) {
  if (f[0] === 0) return '';
  if (f[1] === 1 && f[0] === 1) return name;
  if (f[1] === 1 && f[0] === -1) return `-${name}`;
  return `${fracTex(f)}${name}`;
}
function signedTex(f) {
  if (f[0] === 0) return '';
  return f[0] < 0 ? ` - ${fracTex([-f[0], f[1]])}` : ` + ${fracTex(f)}`;
}

// Integer a, b, c with ax + by + c = 0 through two integer points, reduced, a positive.
function intLine(A, B) {
  const rise = B.y - A.y;
  const run = B.x - A.x;
  let a = rise;
  let b = -run;
  let c = run * A.y - rise * A.x;
  const k = gcd(Math.abs(a), gcd(Math.abs(b), Math.abs(c))) || 1;
  a /= k; b /= k; c /= k;
  if (a < 0 || (a === 0 && b < 0)) { a = -a; b = -b; c = -c; }
  return { a: a || 0, b: b || 0, c: c || 0 };
}
function generalTex({ a, b, c }) {
  let out = '';
  for (const [v, name] of [[a, 'x'], [b, 'y'], [c, '']]) {
    if (!v) continue;
    const sign = out ? (v < 0 ? ' - ' : ' + ') : (v < 0 ? '-' : '');
    const mag = name && Math.abs(v) === 1 ? '' : Math.abs(v);
    out += `${sign}${mag}${name}`;
  }
  return `${out || '0'} = 0`;
}

// Pixel offset for a label beside segment pq, on the side away from point c.
function awayFrom(p, q, c, px = 20) {
  const u = unit(sub(q, p));
  const n = perp(u);
  const side = dot(n, sub(c, p)) > 0 ? -1 : 1;
  return { dx: n.x * side * px, dy: -n.y * side * px };
}

const QUADRANTS = [
  { name: 'I', sx: 1, sy: 1 },
  { name: 'II', sx: -1, sy: 1 },
  { name: 'III', sx: -1, sy: -1 },
  { name: 'IV', sx: 1, sy: -1 },
];

export default [
  {
    id: 'the-coordinate-plane',
    title: 'The Coordinate Plane',
    tutorial: `Two perpendicular number lines, the **x-axis** and the **y-axis**, meet at the **origin**. Every point has an ordered pair $(x, y)$: walk $x$ units across, then $y$ units up. The axes cut the plane into four **quadrants**, numbered counterclockwise from the top right, and the signs of the coordinates tell you which one you are in.`,
    tryIt: 'Drag P through all four quadrants and watch the signs. Then choose a mirror and see which coordinate flips.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        mirror: { label: 'Mirror', type: 'select', value: 'none', options: { none: 'None', x: 'Across x-axis', y: 'Across y-axis', o: 'Through origin' } },
      },
      points: {
        P: { x: -4, y: 3, color: 'red', snap: 0.5, constrain: box(7, 5) },
      },
      draw(g, s) {
        const { x, y } = s.P;
        g.grid({ step: 1 });
        for (const q of QUADRANTS) {
          const active = x * q.sx > 0 && y * q.sy > 0;
          if (active) g.rect(q.sx > 0 ? 0 : g.view.xmin, q.sy > 0 ? 0 : g.view.ymin, q.sx > 0 ? g.view.xmax : -g.view.xmin, q.sy > 0 ? g.view.ymax : -g.view.ymin, { color: 'gold', fill: true, fillAlpha: 0.14, stroke: false });
          g.text([q.sx * 6.5, q.sy * 5], q.name, { color: active ? 'gold' : 'faint', size: 26, bold: true, align: 'center', baseline: 'middle' });
        }
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        g.arrow([0, 0], [x, 0], { color: 'blue', width: 3 });
        g.arrow([x, 0], [x, y], { color: 'green', width: 3 });
        if (x) g.text([x / 2, 0], `x = ${fmt(x)}`, { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'middle', dy: -16 });
        if (y) g.text([x, y / 2], `y = ${fmt(y)}`, { color: 'green', size: 14, bold: true, align: x >= 0 ? 'left' : 'right', baseline: 'middle', dx: x >= 0 ? 10 : -10 });
        if (s.mirror !== 'none') {
          const m = s.mirror === 'x' ? [x, -y] : s.mirror === 'y' ? [-x, y] : [-x, -y];
          g.segment([x, y], m, { color: 'purple', dash: true, width: 1.5 });
          g.point(m, { color: 'purple', size: 7, label: 'P′', labelDir: [12, -14] });
        }
      },
      readout(s) {
        const { x, y } = s.P;
        let where;
        if (x === 0 && y === 0) where = 'At the origin.';
        else if (x === 0) where = 'On the y-axis, so $x = 0$.';
        else if (y === 0) where = 'On the x-axis, so $y = 0$.';
        else where = `Quadrant **${QUADRANTS.find((q) => x * q.sx > 0 && y * q.sy > 0).name}**: $x ${x > 0 ? '> 0' : '< 0'}$ and $y ${y > 0 ? '> 0' : '< 0'}$.`;
        const lines = [`$P = (${fmt(x)}, ${fmt(y)})$`, where];
        if (s.mirror !== 'none') {
          const m = s.mirror === 'x' ? [x, -y] : s.mirror === 'y' ? [-x, y] : [-x, -y];
          lines.push(`$P' = (${fmt(m[0])}, ${fmt(m[1])})$`);
        }
        return lines;
      },
    },
    quiz: [
      { q: 'In which quadrant is the point $(-3, 5)$?', options: ['Quadrant II', 'Quadrant I', 'Quadrant III', 'Quadrant IV'], answer: 0, explain: 'Negative $x$ and positive $y$ put the point at the top left, which is Quadrant II.' },
      { q: 'What is the mirror image of $(2, -7)$ across the x-axis?', options: ['$(2, 7)$', '$(-2, -7)$', '$(-2, 7)$', '$(-7, 2)$'], answer: 0, explain: 'A reflection across the x-axis keeps $x$ and flips the sign of $y$.' },
      { q: 'Every point on the y-axis has what in common?', options: ['Its x-coordinate is 0', 'Its y-coordinate is 0', 'Its coordinates are equal', 'Both coordinates are positive'], answer: 0, explain: 'The y-axis is where you have walked no distance across, so $x = 0$.' },
    ],
  },
  {
    id: 'distance-formula',
    title: 'The Distance Formula',
    tutorial: `The horizontal and vertical gaps between two points are the legs of a right triangle, and the distance between the points is its hypotenuse: $$d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$$ The gaps can be negative, depending on which point you start from. Squaring removes the sign, so the order does not matter.`,
    tryIt: 'Press Swap A and B. Both gaps change sign, and the distance does not move. Then find two points exactly 5 apart.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        swap: { label: 'Swap A and B', type: 'button', onClick(s) { const t = s.A; s.A = s.B; s.B = t; } },
      },
      points: {
        A: { x: -4, y: -2, color: 'blue', snap: 0.5, constrain: box(7, 5), labelDir: [-14, 14] },
        B: { x: 4, y: 4, color: 'red', snap: 0.5, constrain: box(7, 5) },
      },
      draw(g, s) {
        const { A, B } = s;
        const C = { x: B.x, y: A.y };
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        g.polygon([A, C, B], { color: 'gold', fill: true, fillAlpha: 0.16, stroke: false });
        if (dx) g.arrow(A, C, { color: 'blue', width: 3 });
        if (dy) g.arrow(C, B, { color: 'green', width: 3 });
        g.segment(A, B, { color: 'purple', width: 3.5 });
        if (dx && dy) g.rightAngle(A, C, B, { color: 'ink' });
        if (dx) g.text([(A.x + C.x) / 2, A.y], `Δx = ${fmt(dx)}`, { color: 'blue', size: 15, bold: true, align: 'center', baseline: 'middle', dy: dy >= 0 ? 18 : -18 });
        if (dy) g.text([C.x, (A.y + B.y) / 2], `Δy = ${fmt(dy)}`, { color: 'green', size: 15, bold: true, baseline: 'middle', align: dx >= 0 ? 'left' : 'right', dx: dx >= 0 ? 12 : -12 });
        if (dx && dy) g.text(mid(A, B), `d = ${fmt(dist(A, B))}`, { color: 'purple', size: 16, bold: true, align: 'center', baseline: 'middle', ...awayFrom(A, B, C, 28) });
      },
      readout(s) {
        const dx = s.B.x - s.A.x;
        const dy = s.B.y - s.A.y;
        return [
          `$\\Delta x = ${fmt(dx)},\\ \\Delta y = ${fmt(dy)}$`,
          `$d^2 = ${par(dx)}^2 + ${par(dy)}^2 = ${fmt(dx * dx + dy * dy)}$`,
          `$d = ${fmt(Math.hypot(dx, dy))}$`,
        ];
      },
    },
    quiz: [
      { q: 'How far apart are $(1, 2)$ and $(4, 6)$?', options: ['5', '7', '25', '$\\sqrt{7}$'], answer: 0, explain: 'The gaps are 3 and 4, so $d = \\sqrt{9 + 16} = 5$.' },
      { q: 'How far apart are $(-2, 3)$ and $(4, -5)$?', options: ['10', '14', '2', '$2\\sqrt{7}$'], answer: 0, explain: 'The gaps are $6$ and $-8$, so $d = \\sqrt{36 + 64} = 10$.' },
      { q: 'Which point is exactly 13 units from the origin?', options: ['$(5, -12)$', '$(6, 7)$', '$(9, 4)$', '$(13, 13)$'], answer: 0, explain: '$\\sqrt{25 + 144} = \\sqrt{169} = 13$. The points $(6, 7)$ and $(9, 4)$ only have coordinates that add to 13.' },
    ],
  },
  {
    id: 'midpoint-and-section',
    title: 'Midpoint and Section Formula',
    tutorial: `The point $P$ that splits $AB$ in the ratio $m : n$ is a weighted average of the endpoints: $$P = \\left(\\frac{n x_1 + m x_2}{m + n},\\ \\frac{n y_1 + m y_2}{m + n}\\right)$$ The split happens separately on each axis, so each coordinate can be worked out alone. With $m = n$ this becomes the **midpoint**, the plain average of the coordinates.`,
    tryIt: 'Choose Section and set the ratio to 1 : 4. Notice P sits close to A, and each shadow on the axes splits in the same ratio.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        mode: { label: 'Point', type: 'select', value: 'section', options: { mid: 'Midpoint', section: 'Section' } },
        m: { label: '$m$', min: 1, max: 6, step: 1, value: 2, visible: (s) => s.mode === 'section' },
        n: { label: '$n$', min: 1, max: 6, step: 1, value: 3, visible: (s) => s.mode === 'section' },
      },
      points: {
        A: { x: -6, y: -3, color: 'blue', snap: 0.5, constrain: box(7, 5), labelDir: [-14, -14] },
        B: { x: 6, y: 4, color: 'red', snap: 0.5, constrain: box(7, 5) },
      },
      draw(g, s) {
        const { A, B } = s;
        const m = s.mode === 'mid' ? 1 : s.m;
        const n = s.mode === 'mid' ? 1 : s.n;
        const P = along(A, B, m / (m + n));
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        for (const q of [A, P, B]) {
          g.segment(q, [q.x, 0], { color: 'faint', dash: [3, 4], width: 1 });
          g.segment(q, [0, q.y], { color: 'faint', dash: [3, 4], width: 1 });
        }
        g.segment([A.x, 0], [P.x, 0], { color: 'blue', width: 6, alpha: 0.65 });
        g.segment([P.x, 0], [B.x, 0], { color: 'red', width: 6, alpha: 0.65 });
        g.segment([0, A.y], [0, P.y], { color: 'blue', width: 6, alpha: 0.65 });
        g.segment([0, P.y], [0, B.y], { color: 'red', width: 6, alpha: 0.65 });
        g.segment(A, P, { color: 'blue', width: 3.5 });
        g.segment(P, B, { color: 'red', width: 3.5 });
        for (let k = 1; k < m + n; k++) {
          if (k !== m) g.point(along(A, B, k / (m + n)), { color: 'muted', size: 3.5 });
        }
        g.point([P.x, 0], { color: 'purple', size: 4.5 });
        g.point([0, P.y], { color: 'purple', size: 4.5 });
        g.point(P, { color: 'purple', size: 7, label: 'P', labelDir: [12, 16] });
      },
      readout(s) {
        const m = s.mode === 'mid' ? 1 : s.m;
        const n = s.mode === 'mid' ? 1 : s.n;
        const P = along(s.A, s.B, m / (m + n));
        return [
          `$AP : PB = ${m} : ${n}$`,
          `$x_P = \\frac{${n}\\cdot${par(s.A.x)} + ${m}\\cdot${par(s.B.x)}}{${m + n}} = ${fmt(P.x)}$`,
          `$y_P = \\frac{${n}\\cdot${par(s.A.y)} + ${m}\\cdot${par(s.B.y)}}{${m + n}} = ${fmt(P.y)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the midpoint of $(2, -3)$ and $(6, 7)$?', options: ['$(4, 2)$', '$(8, 4)$', '$(2, 5)$', '$(4, 5)$'], answer: 0, explain: 'Average each coordinate: $\\frac{2 + 6}{2} = 4$ and $\\frac{-3 + 7}{2} = 2$.' },
      { q: 'The point $P$ divides the segment from $A(0, 0)$ to $B(10, 5)$ in the ratio $2 : 3$, measured from $A$. Where is $P$?', options: ['$(4, 2)$', '$(6, 3)$', '$(5, 2.5)$', '$(2, 3)$'], answer: 0, explain: '$P$ is $\\frac{2}{5}$ of the way from $A$ to $B$, so $P = (\\frac{2}{5} \\cdot 10, \\frac{2}{5} \\cdot 5) = (4, 2)$.' },
      { q: 'The midpoint of $AB$ is $M(1, 4)$ and $A = (-3, 2)$. What is $B$?', options: ['$(5, 6)$', '$(-1, 3)$', '$(-7, 0)$', '$(4, 2)$'], answer: 0, explain: 'Double the midpoint and subtract $A$: $B = (2 \\cdot 1 + 3,\\ 2 \\cdot 4 - 2) = (5, 6)$.' },
    ],
  },
  {
    id: 'slope',
    title: 'Slope',
    tutorial: `The **slope** of a line measures its steepness as rise over run: $$m = \\frac{y_2 - y_1}{x_2 - x_1}$$ A positive slope climbs to the right and a negative slope falls. A horizontal line has slope 0. A vertical line has run 0, so its slope is undefined. Any two points on a line give the same value.`,
    tryIt: 'Shrink the triangle with the slider. Rise and run both change, but their ratio does not. Then drag B straight above A.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        size: { label: 'Triangle size', min: 0.2, max: 1, step: 0.01, value: 1, format: (v) => `${Math.round(v * 100)}%` },
      },
      points: {
        A: { x: -4, y: -2, color: 'blue', snap: 0.5, constrain: box(7, 5), labelDir: [-14, -14] },
        B: { x: 4, y: 3, color: 'red', snap: 0.5, constrain: box(7, 5) },
      },
      draw(g, s) {
        const { A, B } = s;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        if (dist(A, B) < 1e-9) return;
        const run = B.x - A.x;
        const rise = B.y - A.y;
        const color = run === 0 ? 'orange' : rise === 0 ? 'muted' : rise * run > 0 ? 'green' : 'red';
        g.line(A, B, { color, width: 3 });
        const end = along(A, B, s.size);
        const C = { x: end.x, y: A.y };
        g.polygon([A, C, end], { color: 'gold', fill: true, fillAlpha: 0.2, stroke: false });
        if (run) g.segment(A, C, { color: 'blue', width: 3 });
        if (rise) g.segment(C, end, { color: 'purple', width: 3 });
        if (run && rise) g.rightAngle(A, C, end, { color: 'ink' });
        if (run) g.text(mid(A, C), `run ${fmt(end.x - A.x)}`, { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'middle', dy: rise >= 0 ? 16 : -16 });
        if (rise) g.text(mid(C, end), `rise ${fmt(end.y - A.y)}`, { color: 'purple', size: 14, bold: true, baseline: 'middle', align: run >= 0 ? 'left' : 'right', dx: run >= 0 ? 12 : -12 });
        g.point(end, { color: 'ink', size: 4.5 });
      },
      readout(s) {
        const run = s.B.x - s.A.x;
        const rise = s.B.y - s.A.y;
        if (run === 0 && rise === 0) return ['Move the points apart: one point does not fix a line.'];
        if (run === 0) return ['Run is 0, so the slope is **not defined**. This line is vertical.'];
        const m = rise / run;
        const shape = m > 0 ? 'rises to the right' : m < 0 ? 'falls to the right' : 'is horizontal';
        return [
          `$\\text{rise} = ${fmt(rise * s.size)},\\ \\text{run} = ${fmt(run * s.size)}$`,
          `$m = ${fracTex(reduce(2 * rise, 2 * run))} = ${fmt(m)}$`,
          `The line ${shape}.`,
        ];
      },
    },
    quiz: [
      { q: 'What is the slope of the line through $(1, 2)$ and $(5, 10)$?', options: ['2', '$\\frac{1}{2}$', '8', '$-2$'], answer: 0, explain: 'Rise is $10 - 2 = 8$ and run is $5 - 1 = 4$, so $m = \\frac{8}{4} = 2$.' },
      { q: 'What is the slope of the line through $(3, -1)$ and $(3, 4)$?', options: ['Undefined', '0', '5', '1'], answer: 0, explain: 'The run is $3 - 3 = 0$. The line is vertical, and division by 0 has no value.' },
      { q: 'A line drops 6 units for every 4 units you move to the right. What is its slope?', options: ['$-\\frac{3}{2}$', '$\\frac{3}{2}$', '$-\\frac{2}{3}$', '$\\frac{2}{3}$'], answer: 0, explain: 'Rise over run is $\\frac{-6}{4} = -\\frac{3}{2}$. The drop makes it negative.' },
    ],
  },
  {
    id: 'line-equations',
    title: 'Three Equations of a Line',
    tutorial: `The same line can be written three ways. **Slope-intercept** form $y = mx + b$ shows the slope and where the line meets the y-axis. **Point-slope** form $y - y_1 = m(x - x_1)$ is built from a known point. **General** form $ax + by + c = 0$ handles every line, including vertical ones, and $(a, b)$ points perpendicular to it.`,
    tryIt: 'Switch forms and see which features the diagram marks. Then drag B directly above A: only the general form survives.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        form: { label: 'Form', type: 'select', value: 'si', options: { si: 'Slope-intercept', ps: 'Point-slope', gen: 'General' } },
      },
      points: {
        A: { x: -4, y: -1, color: 'blue', snap: 1, constrain: box(7, 5), labelDir: [-14, -14] },
        B: { x: 2, y: 2, color: 'red', snap: 1, constrain: box(7, 5), labelDir: [14, 16] },
      },
      draw(g, s) {
        const { A, B } = s;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        if (dist(A, B) < 1e-9) return;
        const run = B.x - A.x;
        const rise = B.y - A.y;
        g.line(A, B, { color: 'ink', width: 3 });
        const visible = (p) => Math.abs(p[0]) < 7.5 && Math.abs(p[1]) < 5.8;
        if (s.form === 'si' && run !== 0) {
          const m = rise / run;
          const b = A.y - m * A.x;
          const Y = [0, b];
          if (visible(Y)) {
            g.point(Y, { color: 'green', size: 7 });
            g.text(Y, `b = ${fmt(b)}`, { color: 'green', size: 15, bold: true, dx: -12, dy: -14, align: 'right', baseline: 'middle' });
            const R = [1, b];
            const T = [1, b + m];
            if (visible(T)) {
              g.polygon([Y, R, T], { color: 'gold', fill: true, fillAlpha: 0.25, stroke: false });
              g.segment(Y, R, { color: 'blue', width: 2.5 });
              if (m) g.segment(R, T, { color: 'purple', width: 2.5 });
              if (m) g.text([1, b + m / 2], `m = ${fmt(m)}`, { color: 'purple', size: 15, bold: true, dx: 10, baseline: 'middle' });
            }
          }
        } else if (s.form === 'ps' && run !== 0) {
          const C = { x: B.x, y: A.y };
          g.polygon([A, C, B], { color: 'gold', fill: true, fillAlpha: 0.2, stroke: false });
          g.segment(A, C, { color: 'blue', width: 2.5 });
          if (rise) g.segment(C, B, { color: 'purple', width: 2.5 });
          g.text(mid(A, C), `x − x₁ = ${fmt(run)}`, { color: 'blue', size: 14, bold: true, align: 'center', baseline: 'middle', dy: rise >= 0 ? 16 : -16 });
          if (rise) g.text(mid(C, B), `y − y₁ = ${fmt(rise)}`, { color: 'purple', size: 14, bold: true, baseline: 'middle', align: run >= 0 ? 'left' : 'right', dx: run >= 0 ? 10 : -10 });
        } else if (s.form === 'gen') {
          const { a, b, c } = intLine(A, B);
          if (a !== 0 && visible([-c / a, 0])) g.point([-c / a, 0], { color: 'green', size: 6 });
          if (b !== 0 && visible([0, -c / b])) g.point([0, -c / b], { color: 'green', size: 6 });
          const M = mid(A, B);
          const u = unit({ x: a, y: b });
          const tip = add(M, scale(u, 2.2));
          g.arrow(M, tip, { color: 'purple', width: 3 });
          g.rightAngle(B, M, tip, { color: 'purple' });
          g.text(tip, `(${a}, ${b})`, { color: 'purple', size: 15, bold: true, dx: u.x >= 0 ? 8 : -8, dy: -8, align: u.x >= 0 ? 'left' : 'right' });
        }
      },
      readout(s) {
        const { A, B } = s;
        if (dist(A, B) < 1e-9) return ['Move the points apart: one point does not fix a line.'];
        const run = B.x - A.x;
        const rise = B.y - A.y;
        const general = generalTex(intLine(A, B));
        if (run === 0) {
          const note = s.form === 'gen' ? '' : ' A vertical line has no slope, so this form cannot describe it.';
          return [`$x = ${A.x}$`, `$${general}$${note}`];
        }
        const m = reduce(rise, run);
        const b = reduce(A.y * run - rise * A.x, run);
        const si = m[0] === 0 ? `y = ${fracTex(b)}` : `y = ${coefTex(m, 'x')}${signedTex(b)}`;
        const inner = `x${signedTex([-A.x, 1])}`;
        let right = '0';
        if (m[0] !== 0) {
          if (A.x === 0) right = coefTex(m, 'x');
          else if (m[0] === 1 && m[1] === 1) right = inner;
          else if (m[0] === -1 && m[1] === 1) right = `-(${inner})`;
          else right = `${fracTex(m)}(${inner})`;
        }
        const ps = `y${signedTex([-A.y, 1])} = ${right}`;
        const lines = { si: `$${si}$`, ps: `$${ps}$`, gen: `$${general}$` };
        const order = { si: ['si', 'ps', 'gen'], ps: ['ps', 'si', 'gen'], gen: ['gen', 'si', 'ps'] }[s.form];
        return order.map((k) => lines[k]);
      },
    },
    quiz: [
      { q: 'Which equation describes the line with slope $-2$ through $(0, 3)$?', options: ['$y = -2x + 3$', '$y = 3x - 2$', '$y = 2x + 3$', '$y = -2x - 3$'], answer: 0, explain: 'The point $(0, 3)$ is the y-intercept, so $b = 3$, and $m = -2$.' },
      { q: 'The line through $(2, 5)$ with slope 3 is $y - 5 = 3(x - 2)$. What is it in slope-intercept form?', options: ['$y = 3x - 1$', '$y = 3x + 11$', '$y = 3x + 5$', '$y = 3x - 6$'], answer: 0, explain: 'Expand: $y = 3x - 6 + 5 = 3x - 1$.' },
      { q: 'Where does the line $2x + 3y - 12 = 0$ cross the y-axis?', options: ['$(0, 4)$', '$(0, 6)$', '$(0, 12)$', '$(0, -4)$'], answer: 0, explain: 'Set $x = 0$: then $3y = 12$, so $y = 4$.' },
    ],
  },
  {
    id: 'parallel-and-perpendicular',
    title: 'Parallel and Perpendicular Lines',
    tutorial: `Parallel lines have equal slopes. To see the rule for perpendicular lines, rotate a slope triangle by a quarter turn: run and rise trade places and one changes sign. So a slope of $\\frac{a}{b}$ becomes $-\\frac{b}{a}$, and the slopes of perpendicular lines multiply to give $-1$, unless one line is vertical.`,
    tryIt: 'Press play to rotate the red triangle from 0° to 90°. Watch the legs trade places at the end, then drag A or B to test another line.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        turn: { label: 'Turn', min: 0, max: 90, step: 1, value: 90, format: (v) => `${Math.round(v)}°`, play: { speed: 30, loop: false } },
      },
      points: {
        A: { x: -6, y: -4, color: 'blue', snap: 0.5, constrain: box(7, 5), labelDir: [-14, -14] },
        B: { x: 6, y: 0, color: 'blue', snap: 0.5, constrain: box(7, 5) },
        P: { x: 1, y: 1.5, color: 'red', snap: 0.5, constrain: box(4, 2.5), labelDir: [-16, -14] },
      },
      draw(g, s) {
        const { A, B, P } = s;
        let d = dist(A, B) > 1e-9 ? unit(sub(B, A)) : { x: 1, y: 0 };
        if (d.x < 0 || (d.x === 0 && d.y < 0)) d = scale(d, -1);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        const L = 3;
        const T1 = add(P, { x: d.x * L, y: 0 });
        const T2 = add(P, { x: d.x * L, y: d.y * L });
        const R1 = rotate(T1, s.turn * DEG, P);
        const R2 = rotate(T2, s.turn * DEG, P);
        if (dist(A, B) > 1e-9) g.line(A, B, { color: 'blue', width: 3 });
        g.line(P, T2, { color: 'blue', width: 1.5, dash: true });
        g.line(P, R2, { color: 'red', width: 2.5 });
        g.polygon([P, T1, T2], { color: 'blue', fill: true, fillAlpha: 0.14, width: 1.5 });
        g.polygon([P, R1, R2], { color: 'red', fill: true, fillAlpha: 0.18, width: 2 });
        if (d.y !== 0 && d.x !== 0) {
          g.text(mid(P, T1), 'run', { color: 'blue', size: 13, align: 'center', baseline: 'middle', dy: d.y > 0 ? 14 : -14 });
          g.text(mid(T1, T2), 'rise', { color: 'blue', size: 13, baseline: 'middle', dx: 8 });
          g.text(mid(P, R1), 'run', { color: 'red', size: 13, align: 'center', baseline: 'middle', ...awayFrom(P, R1, R2, 14) });
          g.text(mid(R1, R2), 'rise', { color: 'red', size: 13, align: 'center', baseline: 'middle', ...awayFrom(R1, R2, P, 16) });
        }
        if (s.turn === 90) g.rightAngle(T2, P, R2, { color: 'ink' });
      },
      readout(s) {
        const { A, B, P } = s;
        if (dist(A, B) < 1e-9) return ['Move A and B apart to define the blue line.'];
        let d = unit(sub(B, A));
        if (d.x < 0 || (d.x === 0 && d.y < 0)) d = scale(d, -1);
        const R = rotate({ x: P.x + d.x, y: P.y + d.y }, s.turn * DEG, P);
        const rx = R.x - P.x;
        const ry = R.y - P.y;
        const blueVertical = Math.abs(d.x) < 1e-9;
        const redVertical = Math.abs(rx) < 1e-9;
        const shown = (vertical, v) => (vertical ? '\\text{not defined}' : fmt(v));
        const lines = [`$\\text{blue slope} = ${shown(blueVertical, d.y / d.x)}$`, `$\\text{red slope} = ${shown(redVertical, ry / rx)}$`];
        if (blueVertical || redVertical) lines.push('A vertical line has no slope, so the product rule does not apply.');
        else lines.push(`$\\text{product} = ${fmt((d.y / d.x) * (ry / rx))}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'A line has slope $\\frac{3}{4}$. What is the slope of a line perpendicular to it?', options: ['$-\\frac{4}{3}$', '$\\frac{4}{3}$', '$-\\frac{3}{4}$', '$\\frac{3}{4}$'], answer: 0, explain: 'Flip the fraction and change the sign: $\\frac{3}{4} \\cdot (-\\frac{4}{3}) = -1$.' },
      { q: 'Which line is parallel to $y = 2x - 5$ and passes through $(1, 7)$?', options: ['$y = 2x + 5$', '$y = 2x + 7$', '$y = -\\frac{1}{2}x + \\frac{15}{2}$', '$y = 7x$'], answer: 0, explain: 'A parallel line keeps slope 2. Then $7 = 2 \\cdot 1 + b$ gives $b = 5$.' },
      { q: 'Which line is perpendicular to $3x + y = 4$?', options: ['$x - 3y = 6$', '$3x + y = 9$', '$x + 3y = 6$', '$3x - y = 2$'], answer: 0, explain: 'The given line has slope $-3$, so a perpendicular has slope $\\frac{1}{3}$. The line $x - 3y = 6$ is $y = \\frac{1}{3}x - 2$.' },
    ],
  },
  {
    id: 'point-to-line-distance',
    title: 'Distance from a Point to a Line',
    tutorial: `The distance from a point to a line means the shortest distance, measured along the perpendicular. For the point $(x_0, y_0)$ and the line $ax + by + c = 0$: $$d = \\frac{|a x_0 + b y_0 + c|}{\\sqrt{a^2 + b^2}}$$ The numerator is zero exactly when the point lies on the line, and moving the point parallel to the line keeps $d$ the same.`,
    tryIt: 'Slide Q along the line. PQ is shortest when Q reaches the foot of the perpendicular. Then drag P onto the line.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        q: { label: 'Slide $Q$', min: -5, max: 5, step: 0.05, value: 3 },
      },
      points: {
        A: { x: -6, y: -3, color: 'blue', snap: 1, constrain: box(7, 5), labelDir: [-14, -14] },
        B: { x: 6, y: 3, color: 'blue', snap: 1, constrain: box(7, 5), labelDir: [-14, -14] },
        P: { x: -1, y: 3.5, color: 'red', snap: 0.5, constrain: box(7, 5) },
      },
      draw(g, s) {
        const { A, B, P } = s;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        if (dist(A, B) < 1e-9) return;
        const F = project(P, A, B);
        const u = unit(sub(B, A));
        const Q = add(F, scale(u, s.q));
        g.line(A, B, { color: 'ink', width: 3 });
        g.segment(P, Q, { color: 'orange', width: 2, dash: true });
        if (dist(P, F) > 1e-6) {
          g.segment(P, F, { color: 'red', width: 3.5 });
          g.rightAngle(P, F, B, { color: 'ink' });
          g.text(mid(P, F), `d = ${fmt(dist(P, F))}`, { color: 'red', size: 15, bold: true, align: 'center', baseline: 'middle', ...awayFrom(P, F, Q, 34) });
        }
        if (Math.abs(s.q) > 0.2) g.text(mid(P, Q), `PQ = ${fmt(dist(P, Q))}`, { color: 'orange', size: 14, bold: true, align: 'center', baseline: 'middle', ...awayFrom(P, Q, F, 32) });
        g.point(F, { color: 'red', size: 5, label: 'F', labelDir: [10, 16] });
        g.point(Q, { color: 'orange', size: 6, label: 'Q', labelDir: [10, 16] });
      },
      readout(s) {
        const { A, B, P } = s;
        if (dist(A, B) < 1e-9) return ['Move A and B apart to define a line.'];
        const { a, b, c } = intLine(A, B);
        const value = a * P.x + b * P.y + c;
        const F = project(P, A, B);
        return [
          `$${generalTex({ a, b, c })}$`,
          `$d = \\frac{|${fmt(value)}|}{\\sqrt{${a * a + b * b}}} = ${fmt(Math.abs(value) / Math.hypot(a, b))}$`,
          `$PF = ${fmt(dist(P, F))},\\ PQ = ${fmt(Math.hypot(dist(P, F), s.q))}$`,
        ];
      },
    },
    quiz: [
      { q: 'How far is the origin from the line $3x + 4y - 10 = 0$?', options: ['2', '10', '$\\frac{10}{7}$', '5'], answer: 0, explain: '$d = \\frac{|0 + 0 - 10|}{\\sqrt{9 + 16}} = \\frac{10}{5} = 2$.' },
      { q: 'How far is the point $(1, 2)$ from the vertical line $x = 5$?', options: ['4', '5', '6', '$\\sqrt{20}$'], answer: 0, explain: 'The perpendicular to a vertical line is horizontal, so the distance is $5 - 1 = 4$.' },
      { q: 'How far is $(2, 3)$ from the line $5x - 12y + 13 = 0$?', options: ['1', '$-1$', '$\\frac{59}{13}$', '13'], answer: 0, explain: 'The numerator is $|10 - 36 + 13| = |-13| = 13$ and the denominator is $\\sqrt{25 + 144} = 13$, so $d = 1$.' },
    ],
  },
  {
    id: 'intersecting-lines',
    title: 'Where Two Lines Meet',
    tutorial: `Solving two linear equations means finding where their lines cross. Adding any multiples of the two equations gives a new equation whose line passes through the same crossing. **Elimination** picks the multiples that remove one variable, turning the new line vertical or horizontal so you can read off a coordinate. Parallel lines have no solution.`,
    tryIt: 'Turn the mix slider and watch the purple line pivot about the crossing. Press Eliminate y and read off x. Then make the lines parallel.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        phi: { label: 'Mix', min: 0, max: 180, step: 1, value: 35, format: (v) => `${Math.round(v)}°` },
        ey: { label: 'Eliminate y', type: 'button', onClick(s) { s.phi = mixAngle(s, 'y'); } },
        ex: { label: 'Eliminate x', type: 'button', onClick(s) { s.phi = mixAngle(s, 'x'); } },
      },
      points: {
        A: { x: -5, y: -2, color: 'blue', snap: 1, constrain: box(7, 5), labelDir: [-14, -14] },
        B: { x: 3, y: 2, color: 'blue', snap: 1, constrain: box(7, 5) },
        C: { x: -3, y: 5, color: 'red', snap: 1, constrain: box(7, 5), labelDir: [14, 14] },
        D: { x: 3, y: -1, color: 'red', snap: 1, constrain: box(7, 5), labelDir: [14, 14] },
      },
      draw(g, s) {
        const { A, B, C, D } = s;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        if (dist(A, B) > 1e-9) g.line(A, B, { color: 'blue', width: 3 });
        if (dist(C, D) > 1e-9) g.line(C, D, { color: 'red', width: 3 });
        const mix = mixLine(s);
        if (mix) g.line(mix.base, add(mix.base, mix.dir), { color: 'purple', width: 2.5, dash: [8, 6] });
        const X = dist(A, B) > 1e-9 && dist(C, D) > 1e-9 ? lineIntersect(A, B, C, D) : null;
        if (X) g.point(X, { color: 'gold', size: 7, label: 'X', labelDir: [12, -14] });
      },
      readout(s) {
        const { A, B, C, D } = s;
        if (dist(A, B) < 1e-9 || dist(C, D) < 1e-9) return ['Each line needs two different points.'];
        const L1 = intLine(A, B);
        const L2 = intLine(C, D);
        const lines = [`$${generalTex(L1)}$`, `$${generalTex(L2)}$`];
        const X = lineIntersect(A, B, C, D);
        if (!X) {
          const same = L1.a === L2.a && L1.b === L2.b && L1.c === L2.c;
          lines.push(same ? 'Same line: **infinitely many** solutions.' : 'Parallel lines: **no solution**.');
          return lines;
        }
        lines.push(`$X = (${fmt(X.x)}, ${fmt(X.y)})$`);
        const mix = mixLine(s);
        if (mix && Math.abs(mix.dir.x) < 1e-6) lines.push(`Mix is vertical: $x = ${fmt(X.x)}$`);
        else if (mix && Math.abs(mix.dir.y) < 1e-6) lines.push(`Mix is horizontal: $y = ${fmt(X.y)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'Where do $y = 2x + 1$ and $y = -x + 7$ meet?', options: ['$(2, 5)$', '$(5, 2)$', '$(3, 7)$', '$(-2, -3)$'], answer: 0, explain: 'Set them equal: $2x + 1 = -x + 7$ gives $x = 2$, and then $y = 5$.' },
      { q: 'How many solutions does the system $2x + 4y = 6$, $x + 2y = 5$ have?', options: ['None', 'Exactly one', 'Infinitely many', 'Two'], answer: 0, explain: 'Halving the first gives $x + 2y = 3$, which cannot also equal 5. The lines are parallel.' },
      { q: 'Solve $3x + 2y = 12$ and $x - 2y = 4$.', options: ['$(4, 0)$', '$(2, 3)$', '$(0, 6)$', '$(8, 2)$'], answer: 0, explain: 'Adding removes $y$: $4x = 16$, so $x = 4$. Then $4 - 2y = 4$ gives $y = 0$.' },
    ],
  },
];

// Unit normal form n.x * x + n.y * y = c of the line through two points.
function normalForm(P, Q) {
  const d = sub(Q, P);
  const u = Math.hypot(d.x, d.y) > 1e-9 ? unit(d) : { x: 1, y: 0 };
  const n = { x: -u.y, y: u.x };
  return { n, c: dot(n, P) };
}

// Line given by cos(phi) * L1 + sin(phi) * L2, or null when the mix cancels completely.
function mixLine(s) {
  const L1 = normalForm(s.A, s.B);
  const L2 = normalForm(s.C, s.D);
  const co = Math.cos(s.phi * DEG);
  const si = Math.sin(s.phi * DEG);
  const n = { x: co * L1.n.x + si * L2.n.x, y: co * L1.n.y + si * L2.n.y };
  const nn = dot(n, n);
  if (nn < 1e-9) return null;
  const c = co * L1.c + si * L2.c;
  return { base: scale(n, c / nn), dir: { x: -n.y, y: n.x } };
}

// The mix angle in [0, 180) that cancels the x or y coefficient.
function mixAngle(s, variable) {
  const L1 = normalForm(s.A, s.B);
  const L2 = normalForm(s.C, s.D);
  const a = variable === 'y' ? L1.n.y : L1.n.x;
  const b = variable === 'y' ? L2.n.y : L2.n.x;
  let deg = Math.atan2(a, -b) / DEG;
  if (deg < 0) deg += 180;
  if (deg >= 180) deg -= 180;
  return deg;
}
