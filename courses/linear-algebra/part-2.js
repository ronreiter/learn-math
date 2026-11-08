import { add, dist, dot, fmt, len, project, scale, sub, DEG, angleAt } from '../../src/viz/mathutil.js';
import {
  arr, ap, box, boxAt, nonzero, onCircle, fromCols, mix, mul, det, rot, pm, pair, par, warpGrid, warped, panel, panelRect, inView,
  IDENTITY, LETTER_F, UNIT_SQUARE,
} from './helpers.js';

const MOVES = {
  shear: { name: 'Shear', m: [1, 1, 0, 1] },
  rot90: { name: 'Rotate 90°', m: [0, -1, 1, 0] },
  rot45: { name: 'Rotate 45°', m: rot(Math.PI / 4) },
  flip: { name: 'Flip over x-axis', m: [1, 0, 0, -1] },
  stretch: { name: 'Stretch x by 1.5', m: [1.5, 0, 0, 1] },
  half: { name: 'Scale by ½', m: [0.5, 0, 0, 0.5] },
};
const MOVE_OPTIONS = Object.fromEntries(Object.entries(MOVES).map(([k, v]) => [k, v.name]));

const HOUSE = [[-1.5, 0], [1.5, 0], [1.5, 1.8], [0, 3], [-1.5, 1.8]];
const WINDOW = [[0.5, 0.6], [1.1, 0.6], [1.1, 1.2], [0.5, 1.2]];
const BIG_F = LETTER_F.map(([x, y]) => [x * 1.5, y * 1.5]);

export default [
  {
    id: 'dot-product',
    title: 'The Dot Product',
    tutorial: `The **dot product** turns two vectors into a number: $$u \\cdot v = u_x v_x + u_y v_y = |u|\\,|v|\\cos\\theta$$ It is positive when $u$ and $v$ point the same general way, zero when they are perpendicular, and negative when they oppose. Lines of equal dot product with $u$ run perpendicular to $u$.`,
    tryIt: 'Drag $v$ across the green and red regions. Every point on one contour line has the same dot product, and the dashed line through the origin is exactly zero.',
    viz: {
      view: { x: [-9, 9], y: [-6, 6] },
      points: {
        u: { x: 3, y: 1, color: 'blue', snap: 0.5, constrain: nonzero(box(4, 3)) },
        v: { x: 2, y: 3, color: 'red', snap: 0.5, constrain: box(8, 5.5) },
      },
      draw(g, s) {
        const u = arr(s.u);
        const v = arr(s.v);
        const lu = len(u);
        const n = [u[0] / lu, u[1] / lu];
        const t = [-n[1], n[0]];
        const B = 60;
        g.grid({ step: 1 });
        const side = (sgn, color) => g.polygon([
          [t[0] * B, t[1] * B], [t[0] * B + sgn * n[0] * B, t[1] * B + sgn * n[1] * B],
          [-t[0] * B + sgn * n[0] * B, -t[1] * B + sgn * n[1] * B], [-t[0] * B, -t[1] * B],
        ], { color, fill: true, fillAlpha: 0.1, stroke: false });
        side(1, 'green');
        side(-1, 'red');
        g.axes({ step: 1, numbers: false });
        for (let k = -60; k <= 60; k += 5) {
          const anchor = [n[0] * (k / lu), n[1] * (k / lu)];
          const other = [anchor[0] + t[0], anchor[1] + t[1]];
          g.line(anchor, other, { color: k === 0 ? 'ink' : 'muted', width: k === 0 ? 2 : 1, dash: k === 0 ? true : [2, 6], alpha: k === 0 ? 0.9 : 0.7 });
          const tag = [anchor[0] + t[0] * 3.3, anchor[1] + t[1] * 3.3];
          if (k !== 0 && inView(g, tag, 0.5)) g.text(tag, String(k), { color: 'muted', size: 12, dx: 6, dy: -6 });
        }
        g.arrow([0, 0], u, { color: 'blue', width: 3 });
        g.arrow([0, 0], v, { color: 'red', width: 3 });
        if (len(v) > 1e-9) {
          const deg = Math.round(angleAt(u, [0, 0], v) / DEG);
          if (deg === 90) g.rightAngle(u, [0, 0], v, { color: 'purple', size: 18 });
          else g.angle(u, [0, 0], v, { color: 'purple', radius: 34, label: `${deg}°`, size: 13 });
        }
      },
      readout(s) {
        const lu = len(s.u);
        const lv = len(s.v);
        const value = dot(s.u, s.v);
        return [
          `$u \\cdot v = ${par(s.u.x)} \\cdot ${par(s.v.x)} + ${par(s.u.y)} \\cdot ${par(s.v.y)} = ${fmt(value)}$`,
          lv < 1e-9 ? '$v$ is the zero vector' : `$|u||v|\\cos\\theta = ${fmt(lu)} \\cdot ${fmt(lv)} \\cdot ${fmt(value / (lu * lv))} = ${fmt(value)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is $(2, 3) \\cdot (4, -1)$?', options: ['$5$', '$11$', '$(8, -3)$', '$7$'], answer: 0, explain: '$2 \\cdot 4 + 3 \\cdot (-1) = 8 - 3 = 5$. The dot product is a number, not a vector.' },
      { q: 'For which value of $k$ are $(3, 4)$ and $(4, k)$ perpendicular?', options: ['$k = -3$', '$k = 3$', '$k = -4$', '$k = \\frac{4}{3}$'], answer: 0, explain: 'Set the dot product to zero: $12 + 4k = 0$, so $k = -3$.' },
      { q: 'If $u \\cdot v < 0$, what is the angle between $u$ and $v$?', options: ['Greater than $90^\\circ$', 'Less than $90^\\circ$', 'Exactly $90^\\circ$', 'Exactly $0^\\circ$'], answer: 0, explain: 'Since lengths are positive, the sign comes from $\\cos\\theta$, which is negative for angles above $90^\\circ$.' },
    ],
  },
  {
    id: 'projection',
    title: 'Projection onto a Line',
    tutorial: `The **projection** of $v$ onto the line along $d$ is the point on that line nearest to $v$. The leftover piece $v - \\text{proj}_d v$ is perpendicular to the line. You reach it by dropping a perpendicular from $v$ onto the line. That right angle is the whole idea: $$\\text{proj}_d v = \\frac{v \\cdot d}{d \\cdot d}\\, d$$`,
    tryIt: 'Slide $Q$ along the line and watch its distance to $v$. It is smallest exactly at the projection, where the orange segment meets the line at a right angle.',
    viz: {
      view: { x: [-9, 9], y: [-6, 6] },
      params: {
        t: { label: '$Q$ along the line', min: -6, max: 6, step: 0.05, value: 1.5 },
      },
      points: {
        d: { x: 4 * Math.cos(20 * DEG), y: 4 * Math.sin(20 * DEG), color: 'purple', constrain: onCircle(4, 1) },
        v: { x: 2.5, y: 4, color: 'blue', snap: 0.5, constrain: box(7, 5.5) },
      },
      draw(g, s) {
        const v = arr(s.v);
        const d = arr(s.d);
        const foot = arr(project(v, [0, 0], d));
        const hat = [d[0] / 4, d[1] / 4];
        const Q = [hat[0] * s.t, hat[1] * s.t];
        const at = dist(Q, foot) < 0.04;
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.line([0, 0], d, { color: 'purple', width: 2 });
        g.arrow([0, 0], v, { color: 'blue', width: 3 });
        g.segment(v, foot, { color: 'muted', width: 2, dash: true });
        g.arrow([0, 0], foot, { color: 'green', width: 3.5 });
        g.rightAngle(v, foot, [0, 0], { color: 'green', size: 16 });
        g.segment(v, Q, { color: at ? 'green' : 'orange', width: 2.5 });
        g.point(Q, { color: at ? 'green' : 'orange', label: 'Q', labelDir: [10, 16], size: 6 });
        g.text(foot, 'proj', { color: 'green', size: 14, dx: -6, dy: 22, align: 'right' });
      },
      readout(s) {
        const foot = project(s.v, [0, 0], s.d);
        const hat = [s.d.x / 4, s.d.y / 4];
        const Q = [hat[0] * s.t, hat[1] * s.t];
        return [
          `$\\text{proj}_d v = ${pair(foot)}$`,
          `$|v - Q| = ${fmt(dist(s.v, Q))}$`,
          `$\\text{minimum} = ${fmt(dist(s.v, foot))}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the projection of $(4, 3)$ onto the $x$-axis?', options: ['$(4, 0)$', '$(0, 3)$', '$(4, 3)$', '$(3, 0)$'], answer: 0, explain: 'Dropping straight down to the $x$-axis keeps the $x$ value and sets $y$ to $0$.' },
      { q: 'What is the projection of $v = (2, 3)$ onto $d = (1, 1)$?', options: ['$(2.5, 2.5)$', '$(5, 5)$', '$(2, 2)$', '$(1.5, 1.5)$'], answer: 0, explain: '$v \\cdot d = 5$ and $d \\cdot d = 2$, so the projection is $\\frac{5}{2}(1, 1) = (2.5, 2.5)$.' },
      { q: 'How does the residual $v - \\text{proj}_d v$ relate to the line along $d$?', options: ['It is perpendicular to the line', 'It is parallel to the line', 'It has the same length as $v$', 'It is always zero'], answer: 0, explain: 'The nearest point on a line is reached by moving perpendicular to the line.' },
    ],
  },
  {
    id: 'matrices-move-the-grid',
    title: 'A Matrix Moves the Grid',
    tutorial: `A **2 by 2 matrix** is a rule that moves every point of the plane. Its columns say where the basis vectors land: the first column is the new home of $\\hat\\imath = (1, 0)$, the second of $\\hat\\jmath = (0, 1)$. Grid lines stay straight, parallel and evenly spaced, and the origin stays put.`,
    tryIt: 'Drag the tips $\\hat\\imath$ and $\\hat\\jmath$ and watch the grid and the letter F follow. Use the morph slider to see the motion from the identity.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        t: { label: 'Morph', min: 0, max: 1, step: 0.01, value: 1, play: { speed: 0.4, loop: true } },
      },
      points: {
        i: { x: 2, y: 0.5, color: 'red', label: 'î', snap: 0.25, constrain: box(4, 3) },
        j: { x: -1, y: 1.5, color: 'green', label: 'ĵ', snap: 0.25, labelDir: [-14, -14], constrain: box(4, 3) },
      },
      draw(g, s) {
        const M = fromCols(s.i, s.j);
        const m = mix(IDENTITY, M, s.t);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        warpGrid(g, m, { color: 'blue', alpha: 0.5, n: 20 });
        warped(g, UNIT_SQUARE, m, { color: 'gold', fill: true, fillAlpha: 0.22, width: 1.5 });
        warped(g, LETTER_F, m, { color: 'purple', fill: true, fillAlpha: 0.5, width: 2 });
        g.arrow([0, 0], ap(m, [1, 0]), { color: 'red', width: 3 });
        g.arrow([0, 0], ap(m, [0, 1]), { color: 'green', width: 3 });
      },
      readout(s) {
        return [
          `$M = ${pm(fromCols(s.i, s.j))}$`,
          `$\\hat\\imath \\to ${pair(s.i)}$`,
          `$\\hat\\jmath \\to ${pair(s.j)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A matrix sends $\\hat\\imath$ to $(2, 1)$ and $\\hat\\jmath$ to $(-1, 3)$. Which matrix is it?', options: ['$\\begin{pmatrix}2 & -1\\\\ 1 & 3\\end{pmatrix}$', '$\\begin{pmatrix}2 & 1\\\\ -1 & 3\\end{pmatrix}$', '$\\begin{pmatrix}1 & 2\\\\ 3 & -1\\end{pmatrix}$', '$\\begin{pmatrix}-1 & 2\\\\ 3 & 1\\end{pmatrix}$'], answer: 0, explain: 'The images of the basis vectors are the columns, so column one is $(2, 1)$ and column two is $(-1, 3)$.' },
      { q: 'Which point stays fixed under every 2 by 2 matrix?', options: ['The origin', 'The point $(1, 0)$', 'Every point on the $x$-axis', 'The point $(1, 1)$'], answer: 0, explain: 'A matrix times the zero vector is the zero vector, whatever its entries are.' },
      { q: 'What does $\\begin{pmatrix}1 & 0\\\\ 0 & 1\\end{pmatrix}$ do to the plane?', options: ['Nothing: every point stays where it is', 'It flips the plane across the line $y = x$', 'It collapses the plane to a point', 'It rotates the plane by $90^\\circ$'], answer: 0, explain: 'Its columns are $\\hat\\imath$ and $\\hat\\jmath$, so the basis vectors do not move. This is the identity matrix.' },
    ],
  },
  {
    id: 'matrix-times-vector',
    title: 'Matrix Times Vector',
    tutorial: `To apply a matrix to a vector, use the entries of the vector as weights on the columns: $$\\begin{pmatrix}a & b\\\\ c & d\\end{pmatrix}\\begin{pmatrix}x_1\\\\ x_2\\end{pmatrix} = x_1\\begin{pmatrix}a\\\\ c\\end{pmatrix} + x_2\\begin{pmatrix}b\\\\ d\\end{pmatrix}$$ Each output entry is also a row of the matrix dotted with the vector. Both views give the same numbers, so use whichever is easier.`,
    tryIt: 'Drag $x$ in the left panel and the column tips $a_1$, $a_2$ on the right. The output is the two scaled columns laid end to end.',
    viz: {
      view: { x: [-13.5, 13.5], y: [-6.5, 6.5] },
      points: {
        X: { x: -5.5, y: 1, color: 'purple', label: 'x', snap: 0.5, constrain: boxAt(-7, 0, 2) },
        a1: { x: 8.5, y: 0.5, color: 'blue', label: 'a₁', snap: 0.5, labelDir: [10, 20], constrain: boxAt(7, 0, 1.5) },
        a2: { x: 6.5, y: 1.5, color: 'red', label: 'a₂', snap: 0.5, labelDir: [-14, -14], constrain: boxAt(7, 0, 1.5) },
      },
      draw(g, s) {
        const L = [-7, 0];
        const R = [7, 0];
        panel(g, L, 6.5, 6.5, 'input');
        panel(g, R, 6.5, 6.5, 'output');
        const x = arr(sub(s.X, L));
        const a1 = arr(sub(s.a1, R));
        const a2 = arr(sub(s.a2, R));
        const toL = (p) => [p[0] + L[0], p[1] + L[1]];
        const toR = (p) => [p[0] + R[0], p[1] + R[1]];
        g.segment(L, toL([x[0], 0]), { color: 'blue', width: 2, dash: true });
        g.segment(toL([x[0], 0]), toL(x), { color: 'red', width: 2, dash: true });
        g.arrow(L, toL(x), { color: 'purple', width: 3 });
        const first = arr(scale(a1, x[0]));
        const out = arr(add(first, scale(a2, x[1])));
        g.arrow(R, toR(a1), { color: 'blue', width: 2 });
        g.arrow(R, toR(a2), { color: 'red', width: 2 });
        g.arrow(R, toR(first), { color: 'blue', width: 3.5, alpha: 0.75 });
        g.arrow(toR(first), toR(out), { color: 'red', width: 3.5, alpha: 0.75 });
        g.arrow(R, toR(out), { color: 'green', width: 3 });
        g.point(toR(out), { color: 'green', label: 'Mx', labelDir: [10, 14] });
      },
      readout(s) {
        const x = sub(s.X, [-7, 0]);
        const a1 = sub(s.a1, [7, 0]);
        const a2 = sub(s.a2, [7, 0]);
        const M = fromCols(a1, a2);
        const out = ap(M, x);
        return [
          `$M = ${pm(M)}$`,
          `$Mx = ${fmt(x.x)}\\,a_1 + ${fmt(x.y)}\\,a_2 = ${pair(out)}$`,
          `$\\text{by rows: } ${par(M[0])} \\cdot ${par(x.x)} + ${par(M[1])} \\cdot ${par(x.y)} = ${fmt(out[0])}$`,
        ];
      },
    },
    quiz: [
      { q: 'Compute $\\begin{pmatrix}2 & 1\\\\ 0 & 3\\end{pmatrix}\\begin{pmatrix}4\\\\ -1\\end{pmatrix}$.', options: ['$(7, -3)$', '$(8, -3)$', '$(7, -1)$', '$(4, -3)$'], answer: 0, explain: '$4(2, 0) + (-1)(1, 3) = (8 - 1,\\ 0 - 3) = (7, -3)$.' },
      { q: 'What is $\\begin{pmatrix}1 & 2\\\\ 3 & 4\\end{pmatrix}\\begin{pmatrix}1\\\\ 0\\end{pmatrix}$?', options: ['$(1, 3)$', '$(1, 2)$', '$(2, 4)$', '$(3, 4)$'], answer: 0, explain: 'The weights $1, 0$ pick out exactly the first column, $(1, 3)$.' },
      { q: 'The product $Mx$ is always a combination of what?', options: ['The columns of $M$', 'The rows of $M$', 'The diagonal entries of $M$', 'Only the first column of $M$'], answer: 0, explain: 'The entries of $x$ are the weights on the columns of $M$.' },
    ],
  },
  {
    id: 'standard-transformations',
    title: 'Rotations, Reflections, Shears and Scales',
    tutorial: `Four basic moves have simple matrices. A **rotation** by $\\theta$ has columns $(\\cos\\theta, \\sin\\theta)$ and $(-\\sin\\theta, \\cos\\theta)$. A **reflection** flips across a line. A **shear** slides layers sideways. A **scale** stretches each axis on its own. Rotations and reflections keep lengths; shears and scales change them.`,
    tryIt: 'Pick a move and work its slider. Watch which points stay fixed, and whether the window of the house ends up on the other side.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        kind: { label: 'Move', type: 'select', value: 'rotate', options: { rotate: 'Rotation', reflect: 'Reflection', shear: 'Shear', scale: 'Scale' } },
        th: { label: '$\\theta$', min: -180, max: 180, step: 5, value: 40, format: (v) => `${v}°`, visible: (s) => s.kind === 'rotate' },
        ax: { label: 'Line angle', min: 0, max: 175, step: 5, value: 30, format: (v) => `${v}°`, visible: (s) => s.kind === 'reflect' },
        k: { label: '$k$', min: -2, max: 2, step: 0.1, value: 1, visible: (s) => s.kind === 'shear' },
        sx: { label: 'x scale', min: -2, max: 2, step: 0.25, value: 1.5, visible: (s) => s.kind === 'scale' },
        sy: { label: 'y scale', min: -2, max: 2, step: 0.25, value: 0.75, visible: (s) => s.kind === 'scale' },
      },
      draw(g, s) {
        const M = transformOf(s);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        if (s.kind === 'reflect') {
          const a = s.ax * DEG;
          g.line([0, 0], [Math.cos(a), Math.sin(a)], { color: 'orange', width: 2.5, dash: true });
        }
        warped(g, HOUSE, IDENTITY, { color: 'muted', width: 1.5, dash: true });
        warped(g, HOUSE, M, { color: 'blue', fill: true, width: 3 });
        warped(g, WINDOW, M, { color: 'gold', fill: 'gold', fillAlpha: 0.75, width: 2 });
        g.arrow([0, 0], ap(M, [1, 0]), { color: 'red', width: 3 });
        g.arrow([0, 0], ap(M, [0, 1]), { color: 'green', width: 3 });
        if (s.kind === 'rotate' && s.th !== 0) g.arc([0, 0], 1.3, 0, s.th * DEG, { color: 'purple', width: 2.5 });
      },
      readout(s) {
        const M = transformOf(s);
        const d = det(M);
        const kind = s.kind === 'rotate' || s.kind === 'reflect' ? 'Lengths are preserved.' : `Areas scale by $${fmt(Math.abs(d))}$.`;
        return [`$M = ${pm(M)}$`, `$\\det M = ${fmt(d)}$`, kind];
      },
    },
    quiz: [
      { q: 'Which matrix rotates the plane $90^\\circ$ counterclockwise?', options: ['$\\begin{pmatrix}0 & -1\\\\ 1 & 0\\end{pmatrix}$', '$\\begin{pmatrix}0 & 1\\\\ -1 & 0\\end{pmatrix}$', '$\\begin{pmatrix}1 & 0\\\\ 0 & -1\\end{pmatrix}$', '$\\begin{pmatrix}-1 & 0\\\\ 0 & -1\\end{pmatrix}$'], answer: 0, explain: 'It sends $\\hat\\imath$ to $(0, 1)$ and $\\hat\\jmath$ to $(-1, 0)$, which are the columns of the first matrix. The second is clockwise.' },
      { q: 'What is $\\begin{pmatrix}1 & 0\\\\ 0 & -1\\end{pmatrix}$ applied to $(3, 2)$?', options: ['$(3, -2)$', '$(-3, 2)$', '$(2, 3)$', '$(-3, -2)$'], answer: 0, explain: 'This matrix reflects across the $x$-axis: $x$ is unchanged and $y$ changes sign.' },
      { q: 'What does the shear $\\begin{pmatrix}1 & 2\\\\ 0 & 1\\end{pmatrix}$ do to $(1, 1)$?', options: ['$(3, 1)$', '$(1, 3)$', '$(3, 2)$', '$(2, 3)$'], answer: 0, explain: '$(1 + 2 \\cdot 1,\\ 0 + 1) = (3, 1)$. Points slide horizontally by twice their height.' },
    ],
  },
  {
    id: 'composition-matrix-multiplication',
    title: 'Composition and Matrix Multiplication',
    tutorial: `Doing one move after another is a single move, given by the **product** of their matrices. In $BA$, the matrix nearest the vector acts first, so $A$ happens before $B$. Order matters: a shear followed by a rotation is generally different from a rotation followed by a shear.`,
    tryIt: 'Choose two moves and press play on the step slider. Each panel applies them in the opposite order. Try a uniform scale: it commutes with anything.',
    viz: {
      view: { x: [-12.5, 12.5], y: [-5.5, 5.5] },
      params: {
        A: { label: 'A', type: 'select', value: 'shear', options: MOVE_OPTIONS },
        B: { label: 'B', type: 'select', value: 'rot90', options: MOVE_OPTIONS },
        t: { label: 'Step', min: 0, max: 2, step: 0.01, value: 2, play: { speed: 0.5, loop: true } },
      },
      draw(g, s) {
        const A = MOVES[s.A].m;
        const B = MOVES[s.B].m;
        const stage = (first, second) => (s.t <= 1 ? mix(IDENTITY, first, s.t) : mix(first, mul(second, first), s.t - 1));
        const panels = [
          { c: [-6.5, 0], title: 'A first, then B (BA)', m: stage(A, B), color: 'blue' },
          { c: [6.5, 0], title: 'B first, then A (AB)', m: stage(B, A), color: 'red' },
        ];
        for (const { c, title, m, color } of panels) {
          panel(g, c, 5.5, 5.5, title);
          warpGrid(g, m, { n: 8, at: c, color, alpha: 0.3, clip: panelRect(c, 5.5, 5.5) });
          warped(g, BIG_F, IDENTITY, { color: 'muted', width: 1.5, dash: true }, c);
          warped(g, BIG_F, m, { color, fill: true, fillAlpha: 0.45, width: 2.5 }, c);
        }
      },
      readout(s) {
        const A = MOVES[s.A].m;
        const B = MOVES[s.B].m;
        const BA = mul(B, A);
        const AB = mul(A, B);
        const same = BA.every((v, i) => Math.abs(v - AB[i]) < 1e-9);
        return [`$BA = ${pm(BA)}$`, `$AB = ${pm(AB)}$`, same ? 'Here they agree.' : 'Different results.'];
      },
    },
    quiz: [
      { q: 'For $A = \\begin{pmatrix}1 & 1\\\\ 0 & 1\\end{pmatrix}$ and $B = \\begin{pmatrix}0 & -1\\\\ 1 & 0\\end{pmatrix}$, what is $AB$?', options: ['$\\begin{pmatrix}1 & -1\\\\ 1 & 0\\end{pmatrix}$', '$\\begin{pmatrix}0 & -1\\\\ 1 & 1\\end{pmatrix}$', '$\\begin{pmatrix}0 & -1\\\\ 0 & 0\\end{pmatrix}$', '$\\begin{pmatrix}1 & 0\\\\ 1 & 1\\end{pmatrix}$'], answer: 0, explain: 'Rows of $A$ dotted with columns of $B$: $(1, 1) \\cdot (0, 1) = 1$, $(1, 1) \\cdot (-1, 0) = -1$, $(0, 1) \\cdot (0, 1) = 1$, $(0, 1) \\cdot (-1, 0) = 0$.' },
      { q: 'When the product $BA$ acts on a vector, which matrix acts first?', options: ['$A$', '$B$', 'Whichever has the larger determinant', 'They act at the same moment'], answer: 0, explain: '$(BA)x = B(Ax)$, so $A$ acts on $x$ first and $B$ acts on the result.' },
      { q: 'Rotate by $30^\\circ$, then by $60^\\circ$. What single move is that?', options: ['A rotation by $90^\\circ$', 'A rotation by $1800^\\circ$', 'A rotation by $30^\\circ$', 'A shear'], answer: 0, explain: 'Angles of rotations add, so the composition is a rotation by $30^\\circ + 60^\\circ = 90^\\circ$.' },
    ],
  },
];

function transformOf(s) {
  if (s.kind === 'rotate') return rot(s.th * DEG);
  if (s.kind === 'reflect') {
    const a = 2 * s.ax * DEG;
    return [Math.cos(a), Math.sin(a), Math.sin(a), -Math.cos(a)];
  }
  if (s.kind === 'shear') return [1, s.k, 0, 1];
  return [s.sx, 0, 0, s.sy];
}
