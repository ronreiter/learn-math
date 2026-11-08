import { add, cross, dot, fmt, len, polar, scale, sub, unit, DEG } from '../../src/viz/mathutil.js';
import {
  arr, ap, box, boxAt, nonzero, fromCols, mix, mul, det, inv, eig, pm, pair, par, warpGrid, warped, panel, clipSeg,
  IDENTITY, LETTER_F,
} from './helpers.js';

const toAt = (p, at) => [p[0] + at[0], p[1] + at[1]];

// Draws the line a x + b y = e inside a panel centered at `at`.
function rowLine(g, a, b, e, at, hw, hh, style) {
  const n2 = a * a + b * b;
  if (n2 < 1e-9) return;
  const base = [(a * e) / n2, (b * e) / n2];
  const l = Math.sqrt(n2);
  const dir = [(b / l) * 40, (-a / l) * 40];
  const c = clipSeg([base[0] - dir[0], base[1] - dir[1]], [base[0] + dir[0], base[1] + dir[1]], { x0: -hw, x1: hw, y0: -hh, y1: hh });
  if (c) g.segment(toAt(c[0], at), toAt(c[1], at), style);
}

// Status of a singular 2 by 2 system with columns a1, a2 and target t.
function singularKind(a1, a2, t) {
  if (len(a1) < 1e-9 && len(a2) < 1e-9) return len(t) < 1e-9 ? 'many' : 'none';
  return Math.abs(cross(a1, t)) < 1e-9 && Math.abs(cross(a2, t)) < 1e-9 ? 'many' : 'none';
}

function rankOf(M) {
  if (Math.abs(det(M)) > 1e-9) return 2;
  return M.some((v) => Math.abs(v) > 1e-9) ? 1 : 0;
}

const CHANGE_OPS = {
  reflect: { name: 'Reflect across y = x', m: [0, 1, 1, 0] },
  shear: { name: 'Shear', m: [1, 1, 0, 1] },
  stretch: { name: 'Stretch x by 2', m: [2, 0, 0, 1] },
  rotate: { name: 'Rotate 90°', m: [0, -1, 1, 0] },
};
const CHANGE_OPTIONS = Object.fromEntries(Object.entries(CHANGE_OPS).map(([k, v]) => [k, v.name]));

const EIGEN_PRESETS = {
  sym: { name: 'Symmetric', m: [2, 1, 1, 2] },
  upper: { name: 'Triangular', m: [1, 1, 0, 2] },
  shear: { name: 'Shear', m: [1, 1, 0, 1] },
  rot90: { name: 'Rotation', m: [0, -1, 1, 0] },
  uniform: { name: 'Uniform scale', m: [2, 0, 0, 2] },
};
const EIGEN_OPTIONS = Object.fromEntries(Object.entries(EIGEN_PRESETS).map(([k, v]) => [k, v.name]));
const V_RADIUS = 2;

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d);
}

function snapToEigen(p, s) {
  const e = eig(EIGEN_PRESETS[s.preset].m);
  let a = Math.atan2(p.y, p.x);
  let snapped = false;
  if (e.real) {
    for (const v of [e.v1, e.v2]) {
      if (!v) continue;
      for (const sign of [1, -1]) {
        const dir = Math.atan2(sign * v[1], sign * v[0]);
        if (angleDiff(a, dir) < 3 * DEG) { a = dir; snapped = true; }
      }
    }
  }
  if (!snapped) a = Math.round(a / DEG) * DEG;
  return polar(V_RADIUS, a);
}

export default [
  {
    id: 'determinant-signed-area',
    title: 'The Determinant as Signed Area',
    tutorial: `The **determinant** measures how a matrix scales area: $$\\det\\begin{pmatrix}a & b\\\\ c & d\\end{pmatrix} = ad - bc$$ The unit square becomes a parallelogram of area $|\\det|$, and every other region scales by the same factor. A negative determinant means the plane was flipped. Zero means it was crushed flat.`,
    tryIt: 'Drag $\\hat\\jmath$ across $\\hat\\imath$ and watch the sign flip. Then move the test square with $Q$: its image always has the same area, $|\\det|$.',
    viz: {
      view: { x: [-9, 9], y: [-6.5, 6.5] },
      points: {
        i: { x: 2, y: 0.5, color: 'red', label: 'î', snap: 0.5, constrain: box(2, 1.5) },
        j: { x: 0.5, y: 1.5, color: 'green', label: 'ĵ', snap: 0.5, labelDir: [-14, -14], constrain: box(2, 1.5) },
        Q: { x: 1, y: -1, color: 'orange', snap: 0.25, labelDir: [12, 16], constrain: box(1, 1) },
      },
      draw(g, s) {
        const M = fromCols(s.i, s.j);
        const d = det(M);
        const Q = arr(s.Q);
        const square = [Q, [Q[0] + 1, Q[1]], [Q[0] + 1, Q[1] + 1], [Q[0], Q[1] + 1]];
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        warpGrid(g, M, { color: 'blue', alpha: 0.28, n: 14 });
        const corners = [[0, 0], arr(s.i), arr(add(s.i, s.j)), arr(s.j)];
        const color = Math.abs(d) < 1e-9 ? 'muted' : d > 0 ? 'green' : 'red';
        g.polygon(corners, { color, fill: true, fillAlpha: 0.32, width: 2.5 });
        g.polygon(square, { color: 'muted', width: 1.5, dash: true });
        g.polygon(square.map((p) => ap(M, p)), { color: 'orange', fill: true, width: 2 });
        g.arrow([0, 0], s.i, { color: 'red', width: 3 });
        g.arrow([0, 0], s.j, { color: 'green', width: 3 });
        const c = [(s.i.x + s.j.x) / 2, (s.i.y + s.j.y) / 2];
        g.text(c, fmt(d), { color, size: 16, bold: true, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const M = fromCols(s.i, s.j);
        const d = det(M);
        const status = Math.abs(d) < 1e-9 ? 'Crushed to a line' : d > 0 ? 'Orientation kept' : 'Orientation flipped';
        return [`$\\det M = ${par(M[0])}\\cdot${par(M[3])} - ${par(M[1])}\\cdot${par(M[2])} = ${fmt(d)}$`, `$\\text{test square area: } 1 \\to ${fmt(Math.abs(d))}$`, status];
      },
    },
    quiz: [
      { q: 'What is the determinant of $\\begin{pmatrix}3 & 1\\\\ 2 & 4\\end{pmatrix}$?', options: ['$10$', '$14$', '$7$', '$-10$'], answer: 0, explain: '$3 \\cdot 4 - 1 \\cdot 2 = 12 - 2 = 10$.' },
      { q: 'A matrix has determinant $-3$. What happens to a region of area $5$?', options: ['Its area becomes $15$ and its orientation flips', 'Its area becomes $-15$', 'Its area becomes $15$ and its orientation is kept', 'Its area becomes $\\frac{5}{3}$ and its orientation flips'], answer: 0, explain: 'Area is multiplied by $|\\det| = 3$, giving $15$. The negative sign means the orientation is reversed.' },
      { q: 'What can you say about $\\begin{pmatrix}2 & 4\\\\ 1 & 2\\end{pmatrix}$, whose determinant is $4 - 4 = 0$?', options: ['Its columns are parallel and it flattens the plane onto a line', 'It is the identity', 'It is a rotation', 'It flips the plane but keeps areas'], answer: 0, explain: 'The second column is twice the first, so both basis vectors land on one line and area becomes $0$.' },
    ],
  },
  {
    id: 'inverse-matrices',
    title: 'Inverse Matrices',
    tutorial: `The **inverse** $A^{-1}$ undoes $A$, so $A^{-1}A = I$. For 2 by 2 matrices there is a formula: $$A^{-1} = \\frac{1}{ad - bc}\\begin{pmatrix}d & -b\\\\ -c & a\\end{pmatrix}$$ It exists only when $\\det A \\neq 0$. A matrix that flattens the plane has no inverse, because many points land on the same spot and cannot be sent back.`,
    tryIt: 'Drag $y$ and watch $x = A^{-1}y$ chase it. Then drag $\\hat\\jmath$ toward $\\hat\\imath$: as the determinant shrinks, $x$ flies away.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        t: { label: 'Round trip', min: 0, max: 2, step: 0.01, value: 1, play: { speed: 0.5, loop: true } },
      },
      points: {
        i: { x: 1.5, y: 0.5, color: 'red', label: 'î', snap: 0.5, constrain: box(3, 2.5) },
        j: { x: -0.5, y: 1, color: 'green', label: 'ĵ', snap: 0.5, labelDir: [-14, -14], constrain: box(3, 2.5) },
        y: { x: 2, y: 2.5, color: 'orange', snap: 0.25, labelDir: [14, -14], constrain: box(6, 4.5) },
      },
      draw(g, s) {
        const A = fromCols(s.i, s.j);
        const Ai = inv(A);
        const m = s.t <= 1 ? mix(IDENTITY, A, s.t) : (Ai ? mix(A, IDENTITY, s.t - 1) : A);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        warpGrid(g, m, { color: 'blue', alpha: 0.4, n: 18 });
        warped(g, LETTER_F, m, { color: 'purple', fill: true, fillAlpha: 0.45, width: 2 });
        g.arrow([0, 0], s.y, { color: 'orange', width: 3 });
        if (Ai) {
          const x = ap(Ai, s.y);
          const far = len(x) > 9;
          const drawn = far ? arr(scale(unit(x), 9)) : x;
          g.segment(drawn, s.y, { color: 'muted', width: 1.5, dash: [3, 5] });
          g.arrow([0, 0], drawn, { color: 'purple', width: 3, dash: far ? [8, 5] : undefined });
          g.point(drawn, { color: 'purple', label: far ? 'x (far off)' : 'x', labelDir: [10, 14], size: 5, math: !far });
        }
      },
      readout(s) {
        const A = fromCols(s.i, s.j);
        const Ai = inv(A);
        if (!Ai) return ['$\\det A = 0$', 'No inverse: $A$ flattens the plane.'];
        return [`$A^{-1} = ${pm(Ai)}$`, `$x = A^{-1}y = ${pair(ap(Ai, s.y))}$`, `$\\det A = ${fmt(det(A))}$`];
      },
    },
    quiz: [
      { q: 'What is the inverse of $\\begin{pmatrix}2 & 0\\\\ 0 & 4\\end{pmatrix}$?', options: ['$\\begin{pmatrix}\\frac{1}{2} & 0\\\\ 0 & \\frac{1}{4}\\end{pmatrix}$', '$\\begin{pmatrix}-2 & 0\\\\ 0 & -4\\end{pmatrix}$', '$\\begin{pmatrix}4 & 0\\\\ 0 & 2\\end{pmatrix}$', '$\\begin{pmatrix}\\frac{1}{2} & 0\\\\ 0 & 4\\end{pmatrix}$'], answer: 0, explain: 'To undo stretching $x$ by 2 and $y$ by 4, shrink $x$ by 2 and $y$ by 4.' },
      { q: 'What is the inverse of $\\begin{pmatrix}1 & 2\\\\ 3 & 4\\end{pmatrix}$?', options: ['$\\begin{pmatrix}-2 & 1\\\\ 1.5 & -0.5\\end{pmatrix}$', '$\\begin{pmatrix}4 & -2\\\\ -3 & 1\\end{pmatrix}$', '$\\begin{pmatrix}2 & -1\\\\ -1.5 & 0.5\\end{pmatrix}$', '$\\begin{pmatrix}-2 & -1\\\\ -1.5 & -0.5\\end{pmatrix}$'], answer: 0, explain: '$\\det = 4 - 6 = -2$, so the inverse is $-\\frac{1}{2}\\begin{pmatrix}4 & -2\\\\ -3 & 1\\end{pmatrix}$.' },
      { q: 'Which matrix has no inverse?', options: ['$\\begin{pmatrix}2 & 6\\\\ 1 & 3\\end{pmatrix}$', '$\\begin{pmatrix}1 & 0\\\\ 0 & -1\\end{pmatrix}$', '$\\begin{pmatrix}0 & 1\\\\ 1 & 0\\end{pmatrix}$', '$\\begin{pmatrix}1 & 1\\\\ 0 & 1\\end{pmatrix}$'], answer: 0, explain: 'Its determinant is $2 \\cdot 3 - 6 \\cdot 1 = 0$. The other three have determinants $-1$, $-1$ and $1$.' },
    ],
  },
  {
    id: 'solving-systems',
    title: 'Row Picture and Column Picture',
    tutorial: `A system $ax + by = e$, $cx + dy = f$ has two pictures. In the **row picture**, each equation is a line and the solution is where they cross. In the **column picture**, the solution is the weights that combine the columns to reach $(e, f)$. Same numbers, two ways of seeing them.`,
    tryIt: 'Drag the target $T$ on the right and watch the crossing point move on the left. Then use the sliders to make the columns parallel: the lines become parallel too.',
    viz: {
      view: { x: [-13.5, 13.5], y: [-6.5, 6.5] },
      params: {
        a: { label: '$a$', min: -3, max: 3, step: 0.5, value: 2 },
        b: { label: '$b$', min: -3, max: 3, step: 0.5, value: 1 },
        c: { label: '$c$', min: -3, max: 3, step: 0.5, value: 1 },
        d: { label: '$d$', min: -3, max: 3, step: 0.5, value: 2 },
      },
      points: {
        T: { x: 11, y: 5, color: 'gold', snap: 0.5, constrain: boxAt(7, 0, 5.5) },
      },
      draw(g, s) {
        const L = [-7, 0];
        const R = [7, 0];
        const hw = 6.5;
        panel(g, L, hw, hw, 'row picture');
        panel(g, R, hw, hw, 'column picture');
        const t = [s.T.x - R[0], s.T.y];
        rowLine(g, s.a, s.b, t[0], L, hw, hw, { color: 'blue', width: 3 });
        rowLine(g, s.c, s.d, t[1], L, hw, hw, { color: 'red', width: 3 });
        const a1 = [s.a, s.c];
        const a2 = [s.b, s.d];
        g.arrow(R, toAt(a1, R), { color: 'blue', width: 2.5 });
        g.arrow(R, toAt(a2, R), { color: 'red', width: 2.5 });
        const D = cross(a1, a2);
        if (Math.abs(D) > 1e-9) {
          const x = cross(t, a2) / D;
          const y = cross(a1, t) / D;
          const sol = [x, y];
          if (Math.max(Math.abs(x), Math.abs(y)) <= hw) {
            g.point(toAt(sol, L), { color: 'green', size: 6, label: `(${fmt(x)}, ${fmt(y)})`, labelDir: [10, -12], math: false, labelSize: 13 });
          }
          const tip1 = arr(scale(a1, x));
          if (Math.max(Math.abs(tip1[0]), Math.abs(tip1[1])) <= hw) {
            g.arrow(R, toAt(tip1, R), { color: 'blue', width: 3.5, alpha: 0.6 });
            g.arrow(toAt(tip1, R), toAt(t, R), { color: 'red', width: 3.5, alpha: 0.6 });
          }
        }
      },
      readout(s) {
        const t = [s.T.x - 7, s.T.y];
        const a1 = [s.a, s.c];
        const a2 = [s.b, s.d];
        const D = cross(a1, a2);
        const lead = `$T = (e, f) = ${pair(t)}$`;
        if (Math.abs(D) > 1e-9) {
          return [lead, `$x = ${fmt(cross(t, a2) / D)},\\ y = ${fmt(cross(a1, t) / D)}$`];
        }
        return [lead, singularKind(a1, a2, t) === 'many' ? 'Same line: infinitely many solutions' : 'Parallel lines: no solution'];
      },
    },
    quiz: [
      { q: 'Solve $x + y = 5$ and $x - y = 1$.', options: ['$x = 3,\\ y = 2$', '$x = 2,\\ y = 3$', '$x = 4,\\ y = 1$', '$x = 5,\\ y = 0$'], answer: 0, explain: 'Adding the equations gives $2x = 6$, so $x = 3$ and then $y = 2$.' },
      { q: 'In the row picture, what does a system with no solution look like?', options: ['Two parallel lines that never meet', 'Two lines crossing at the origin', 'Two lines meeting at a right angle', 'One line drawn twice'], answer: 0, explain: 'A solution is a point on both lines. Distinct parallel lines share no points.' },
      { q: 'The system has columns $(1, 0)$ and $(0, 2)$ and target $(3, 4)$. Which weights reach the target?', options: ['$x = 3,\\ y = 2$', '$x = 3,\\ y = 4$', '$x = 1.5,\\ y = 4$', '$x = 4,\\ y = 3$'], answer: 0, explain: '$x(1, 0) + y(0, 2) = (x, 2y)$, so $x = 3$ and $2y = 4$, meaning $y = 2$.' },
    ],
  },
  {
    id: 'rank-null-space',
    title: 'Rank and Null Space',
    tutorial: `The **rank** of a matrix is the dimension of its output: 2 for the whole plane, 1 for a line, 0 for a single point. The **null space** is everything sent to zero. In 2D, rank and null space dimension always add to 2: whatever directions the matrix crushes, it no longer outputs.`,
    tryIt: 'At rank 1, drag $x$ along the dashed line: the output does not move. Drag it across the dashed line and the output slides along the green line.',
    viz: {
      view: { x: [-13.5, 13.5], y: [-6.5, 6.5] },
      params: {
        mode: { label: 'Matrix', type: 'select', value: 'one', options: { two: 'Rank 2', one: 'Rank 1', zero: 'Rank 0' } },
        k: { label: '$k$ ($a_2 = k a_1$)', min: -1, max: 1, step: 0.25, value: 0.5, visible: (s) => s.mode === 'one' },
      },
      points: {
        X: { x: -5.5, y: 0.5, color: 'purple', label: 'x', snap: 0.5, constrain: boxAt(-7, 0, 2) },
        a1: { x: 8, y: 1, color: 'blue', label: 'a₁', snap: 0.5, labelDir: [14, 14], visible: (s) => s.mode !== 'zero', constrain: nonzero(boxAt(7, 0, 1.5), 7, 0) },
        a2: { x: 6, y: 1.5, color: 'red', label: 'a₂', snap: 0.5, labelDir: [-14, -14], visible: (s) => s.mode === 'two', constrain: boxAt(7, 0, 1.5) },
      },
      draw(g, s) {
        const L = [-7, 0];
        const R = [7, 0];
        const hw = 6.5;
        const M = rankMatrix(s);
        const r = rankOf(M);
        const x = [s.X.x - L[0], s.X.y];
        const out = ap(M, x);
        panel(g, L, hw, hw, 'input');
        panel(g, R, hw, hw, 'output');
        if (r === 0) g.rect(L[0] - hw, -hw, 2 * hw, 2 * hw, { color: 'purple', fill: true, fillAlpha: 0.2, stroke: false });
        if (r === 2) g.rect(R[0] - hw, -hw, 2 * hw, 2 * hw, { color: 'green', fill: true, fillAlpha: 0.12, stroke: false });
        const rect = { x0: -hw, x1: hw, y0: -hw, y1: hw };
        if (r === 1) {
          const n = Math.hypot(M[0], M[1]) >= Math.hypot(M[2], M[3]) ? [M[1], -M[0]] : [M[3], -M[2]];
          const nd = arr(unit(n));
          const far = [nd[0] * 40, nd[1] * 40];
          const main = clipSeg([-far[0], -far[1]], far, rect);
          if (main) g.segment(toAt(main[0], L), toAt(main[1], L), { color: 'purple', width: 4 });
          const through = clipSeg([x[0] - far[0], x[1] - far[1]], [x[0] + far[0], x[1] + far[1]], rect);
          if (through) g.segment(toAt(through[0], L), toAt(through[1], L), { color: 'muted', width: 2, dash: true });
          const col = Math.hypot(M[0], M[2]) >= Math.hypot(M[1], M[3]) ? [M[0], M[2]] : [M[1], M[3]];
          const cd = arr(unit(col));
          const span = clipSeg([-cd[0] * 40, -cd[1] * 40], [cd[0] * 40, cd[1] * 40], rect);
          if (span) g.segment(toAt(span[0], R), toAt(span[1], R), { color: 'green', width: 4, alpha: 0.6 });
        }
        if (r === 2) g.point(L, { color: 'purple', size: 6, label: 'only 0', labelDir: [10, -12], math: false, labelSize: 13 });
        g.arrow(L, toAt(x, L), { color: 'purple', width: 3 });
        if (s.mode !== 'zero') g.arrow(R, toAt([M[0], M[2]], R), { color: 'blue', width: 2.5 });
        if (s.mode === 'two' || (s.mode === 'one' && s.k !== 0)) g.arrow(R, toAt([M[1], M[3]], R), { color: 'red', width: 2.5 });
        g.arrow(R, toAt(out, R), { color: 'green', width: 3 });
        g.point(toAt(out, R), { color: 'green', size: 6, label: 'Mx', labelDir: [10, 16] });
      },
      readout(s) {
        const M = rankMatrix(s);
        const r = rankOf(M);
        return [
          `$M = ${pm(M)}$`,
          `$\\text{rank} = ${r},\\ \\dim \\mathrm{Null}(M) = ${2 - r}$`,
          `$Mx = ${pair(ap(M, [s.X.x + 7, s.X.y]))}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the rank of $\\begin{pmatrix}1 & 2\\\\ 2 & 4\\end{pmatrix}$?', options: ['$1$', '$2$', '$0$', '$4$'], answer: 0, explain: 'The second column is twice the first, so the output is a single line, which has dimension 1.' },
      { q: 'Which vector is in the null space of $\\begin{pmatrix}1 & 2\\\\ 2 & 4\\end{pmatrix}$?', options: ['$(2, -1)$', '$(1, 2)$', '$(2, 1)$', '$(1, 1)$'], answer: 0, explain: '$(2, -1)$ gives $(2 - 2,\\ 4 - 4) = (0, 0)$. The others give non-zero output.' },
      { q: 'A 2 by 2 matrix has rank 2. What is its null space?', options: ['Only the zero vector', 'A line through the origin', 'The whole plane', 'It is empty, without even the zero vector'], answer: 0, explain: 'Rank 2 plus null space dimension must equal 2, so the null space has dimension 0, which is just the origin.' },
    ],
  },
  {
    id: 'change-of-basis',
    title: 'Change of Basis',
    tutorial: `The same move has different matrices in different bases. If the columns of $P$ are the new basis, the move $A$ looks like $$C = P^{-1}AP$$ in the new coordinates. Read it right to left: convert to standard coordinates, apply $A$, convert back. A well-chosen basis can make a complicated matrix diagonal.`,
    tryIt: 'With the reflection selected, drag $b_1$ onto the line $y = x$ and $b_2$ onto $y = -x$. The matrix $C$ in the readout turns diagonal.',
    viz: {
      view: { x: [-9, 9], y: [-6.5, 6.5] },
      params: {
        op: { label: 'Move', type: 'select', value: 'reflect', options: CHANGE_OPTIONS },
      },
      points: {
        b1: { x: 2, y: 0.5, color: 'blue', label: 'b₁', snap: 0.5, constrain: box(4, 3) },
        b2: { x: -0.5, y: 2, color: 'red', label: 'b₂', snap: 0.5, labelDir: [-14, -14], constrain: box(4, 3) },
        v: { x: 2, y: 1.5, color: 'purple', snap: 0.5, labelDir: [12, 16], constrain: box(4, 3) },
      },
      draw(g, s) {
        const A = CHANGE_OPS[s.op].m;
        const P = fromCols(s.b1, s.b2);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        if (Math.abs(det(P)) > 1e-9) warpGrid(g, P, { color: 'purple', alpha: 0.3, n: 20 });
        g.arrow([0, 0], s.b1, { color: 'blue', width: 3 });
        g.arrow([0, 0], s.b2, { color: 'red', width: 3 });
        g.arrow([0, 0], ap(A, s.b1), { color: 'blue', width: 2, dash: [4, 4] });
        g.arrow([0, 0], ap(A, s.b2), { color: 'red', width: 2, dash: [4, 4] });
        const Av = ap(A, s.v);
        g.arrow([0, 0], s.v, { color: 'purple', width: 3 });
        g.arrow([0, 0], Av, { color: 'green', width: 3 });
        g.point(Av, { color: 'green', label: 'Av', labelDir: [10, -12] });
      },
      readout(s) {
        const A = CHANGE_OPS[s.op].m;
        const P = fromCols(s.b1, s.b2);
        const Pi = inv(P);
        if (!Pi) return ['$b_1$ and $b_2$ are parallel: not a basis.'];
        const C = mul(Pi, mul(A, P));
        return [`$C = P^{-1}AP = ${pm(C)}$`, `$[v]_B = ${pair(ap(Pi, s.v))} \\to [Av]_B = ${pair(ap(C, ap(Pi, s.v)))}$`];
      },
    },
    quiz: [
      { q: 'The new basis is $(1, 1)$ and $(-1, 1)$. What are the new coordinates of the point $(2, 0)$?', options: ['$(1, -1)$', '$(2, 0)$', '$(-1, 1)$', '$(1, 1)$'], answer: 0, explain: 'Solve $c_1(1, 1) + c_2(-1, 1) = (2, 0)$: $c_1 - c_2 = 2$ and $c_1 + c_2 = 0$, so $c_1 = 1$ and $c_2 = -1$.' },
      { q: 'In $C = P^{-1}AP$ applied to a coordinate vector, what happens first?', options: ['$P$ converts it to standard coordinates', '$A$ acts on it', '$P^{-1}$ converts it to standard coordinates', '$C$ is inverted'], answer: 0, explain: 'The rightmost matrix acts first. $P$ takes new-basis coordinates to standard coordinates, then $A$ acts, then $P^{-1}$ converts back.' },
      { q: 'If $A = 2I$ and $P$ is any invertible matrix, what is $P^{-1}AP$?', options: ['$2I$', '$2P$', '$P^2$', 'It depends on $P$'], answer: 0, explain: '$P^{-1}(2I)P = 2P^{-1}P = 2I$. Scaling everything by 2 looks the same in every basis.' },
    ],
  },
  {
    id: 'eigenvectors',
    title: 'Eigenvectors',
    tutorial: `Most vectors get knocked off their own direction by a matrix. An **eigenvector** is one that stays on its line: $$Av = \\lambda v$$ The number $\\lambda$ is its **eigenvalue**: length scales by $|\\lambda|$, and a negative $\\lambda$ flips the arrow. Eigenvectors are the directions a matrix treats most simply, so finding them tells you what the matrix really does.`,
    tryIt: 'Drag $v$ around the circle. When $v$ and $Av$ line up, the arrow turns green: you have found an eigenvector. The small needles show which way each direction is pushed. Try the rotation, which has none.',
    viz: {
      view: { x: [-8, 8], y: [-6.5, 6.5] },
      params: {
        preset: { label: 'Matrix', type: 'select', value: 'sym', options: EIGEN_OPTIONS },
      },
      points: {
        v: { x: V_RADIUS * Math.cos(25 * DEG), y: V_RADIUS * Math.sin(25 * DEG), color: 'blue', labelDir: [-14, -14], constrain: snapToEigen },
      },
      draw(g, s) {
        const A = EIGEN_PRESETS[s.preset].m;
        const v = arr(s.v);
        const Av = ap(A, v);
        const aligned = Math.abs(cross(v, Av)) < 1e-6 * (1 + len(Av));
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.circle([0, 0], V_RADIUS, { color: 'faint', width: 1.5 });
        g.curve((t) => ap(A, [V_RADIUS * Math.cos(t), V_RADIUS * Math.sin(t)]), 0, 2 * Math.PI, { color: 'teal', width: 1.5, dash: [4, 4] });
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * 2 * Math.PI;
          const u = [Math.cos(a), Math.sin(a)];
          const base = arr(scale(u, V_RADIUS));
          const img = ap(A, u);
          const l = len(img);
          if (l > 1e-9) g.arrow(base, add(base, scale(img, 0.75 / l)), { color: 'muted', width: 1.2, head: 6 });
        }
        if (aligned && len(Av) > 1e-9) g.line([0, 0], v, { color: 'green', width: 2, alpha: 0.5 });
        g.arrow([0, 0], Av, { color: aligned ? 'green' : 'red', width: 3.5 });
        g.arrow([0, 0], v, { color: 'blue', width: 3 });
        g.point(Av, { color: aligned ? 'green' : 'red', label: 'Av', labelDir: [10, -12] });
      },
      readout(s) {
        const A = EIGEN_PRESETS[s.preset].m;
        const v = arr(s.v);
        const Av = ap(A, v);
        const dotv = dot(v, Av);
        const crossv = cross(v, Av);
        const aligned = Math.abs(crossv) < 1e-6 * (1 + len(Av));
        const out = [`$A = ${pm(A)}$`, `$Av = ${pair(Av)}$`];
        if (aligned) out.push(`Eigenvector, $\\lambda = ${fmt(dotv / dot(v, v))}$`);
        else out.push(`Off by $${fmt(Math.abs(Math.atan2(crossv, dotv)) / DEG, 0)}^\\circ$`);
        return out;
      },
    },
    quiz: [
      { q: 'For $A = \\begin{pmatrix}3 & 0\\\\ 0 & 2\\end{pmatrix}$, which vector is an eigenvector with eigenvalue $3$?', options: ['$(1, 0)$', '$(0, 1)$', '$(1, 1)$', '$(3, 2)$'], answer: 0, explain: '$A(1, 0) = (3, 0) = 3(1, 0)$. Note that $(0, 1)$ has eigenvalue $2$, and $(1, 1)$ goes to $(3, 2)$, which is off its line.' },
      { q: 'For $A = \\begin{pmatrix}2 & 1\\\\ 1 & 2\\end{pmatrix}$, what is the eigenvalue of the eigenvector $(1, 1)$?', options: ['$3$', '$2$', '$1$', '$(1, 1)$ is not an eigenvector'], answer: 0, explain: '$A(1, 1) = (3, 3) = 3(1, 1)$.' },
      { q: 'How many real eigenvector directions does a $90^\\circ$ rotation of the plane have?', options: ['None', 'One', 'Two', 'Every direction is one'], answer: 0, explain: 'Every non-zero vector is turned by $90^\\circ$, so none stays on its own line.' },
    ],
  },
];

function rankMatrix(s) {
  if (s.mode === 'zero') return [0, 0, 0, 0];
  const a1 = sub(s.a1, [7, 0]);
  if (s.mode === 'one') return [a1.x, s.k * a1.x, a1.y, s.k * a1.y];
  const a2 = sub(s.a2, [7, 0]);
  return [a1.x, a2.x, a1.y, a2.y];
}
