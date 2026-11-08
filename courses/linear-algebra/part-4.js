import { clamp, cross, dot, fmt, DEG } from '../../src/viz/mathutil.js';
import { arr, ap, box, onCircle, fromCols, mix, mul, det, inv, eig, svd, rot, pm, pair, inView, IDENTITY } from './helpers.js';

const CIRCLE = (t) => [Math.cos(t), Math.sin(t)];

function svdStage(S, t) {
  if (t <= 1) return rot(-S.theta * t);
  const Vt = rot(-S.theta);
  const D = [S.s1, 0, 0, S.sign * S.s2];
  if (t <= 2) return mul(mix(IDENTITY, D, t - 1), Vt);
  return mul(rot(S.phi * (t - 2)), mul(D, Vt));
}

function fitLine(pts) {
  const n = pts.length;
  let sx = 0; let sy = 0; let sxx = 0; let sxy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
  const den = n * sxx - sx * sx;
  if (Math.abs(den) < 1e-9) return null;
  const m = (n * sxy - sx * sy) / den;
  return { m, c: (sy - m * sx) / n };
}
const sse = (pts, m, c) => pts.reduce((t, [x, y]) => t + (y - (m * x + c)) ** 2, 0);
const DATA_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5'];
const dataOf = (s) => DATA_KEYS.map((k) => arr(s[k]));

function markovStates(a0, p, q, N) {
  const out = [[a0, 1 - a0]];
  for (let k = 0; k < N; k++) {
    const [a, b] = out[k];
    out.push([a * (1 - p) + b * q, a * p + b * (1 - q)]);
  }
  return out;
}
const STATE_SCALE = 6;
const STEPS = 15;
const chartX = (n) => 9.5 + (n / STEPS) * 8.5;

export default [
  {
    id: 'characteristic-polynomial',
    title: 'Eigenvalues and the Characteristic Polynomial',
    tutorial: `To find eigenvalues, ask when $A - \\lambda I$ crushes some direction, which happens exactly when its determinant is zero. For a 2 by 2 matrix this is a quadratic: $$\\lambda^2 - (\\operatorname{tr} A)\\lambda + \\det A = 0$$ Its roots are the eigenvalues. No real roots means no real eigenvectors.`,
    tryIt: 'Change the entries and watch the parabola move. Then slide $\\lambda$ onto a root: $\\det(A - \\lambda I)$ reaches 0 exactly there.',
    viz: {
      view: { x: [-7, 7], y: [-10, 12], lockAspect: false },
      params: {
        a: { label: '$a$', min: -3, max: 3, step: 0.25, value: 2 },
        b: { label: '$b$', min: -3, max: 3, step: 0.25, value: 1 },
        c: { label: '$c$', min: -3, max: 3, step: 0.25, value: 1 },
        d: { label: '$d$', min: -3, max: 3, step: 0.25, value: 2 },
        lam: { label: '$\\lambda$', min: -6.5, max: 6.5, step: 0.05, value: 0 },
      },
      draw(g, s) {
        const tr = s.a + s.d;
        const dt = s.a * s.d - s.b * s.c;
        const p = (l) => l * l - tr * l + dt;
        g.grid({ xStep: 1, yStep: 2 });
        g.axes({ xStep: 1, yStep: 2, xLabel: 'λ', yLabel: 'p(λ)' });
        g.plot(p, { color: 'blue', width: 3 });
        const e = eig([s.a, s.b, s.c, s.d]);
        if (e.real) {
          g.point([e.l1, 0], { color: 'green', size: 6, label: 'λ₁', labelDir: [6, -18] });
          if (Math.abs(e.l1 - e.l2) > 1e-6) g.point([e.l2, 0], { color: 'green', size: 6, label: 'λ₂', labelDir: [-6, -18] });
        } else {
          g.textPx(g.width / 2, 22, 'The parabola misses the axis: no real eigenvalues', { color: 'red', size: 14, align: 'center' });
        }
        const y = p(s.lam);
        if (y >= g.view.ymin && y <= g.view.ymax) {
          g.segment([s.lam, 0], [s.lam, y], { color: 'orange', width: 2, dash: true });
          g.point([s.lam, y], { color: 'orange', size: 6 });
        }
      },
      readout(s) {
        const tr = s.a + s.d;
        const dt = s.a * s.d - s.b * s.c;
        const value = (s.a - s.lam) * (s.d - s.lam) - s.b * s.c;
        const e = eig([s.a, s.b, s.c, s.d]);
        const roots = e.real ? `$\\lambda = ${fmt(e.l1)},\\ ${fmt(e.l2)}$` : `$\\lambda = ${fmt(e.re)} \\pm ${fmt(e.im)}i$`;
        return [`$\\operatorname{tr} A = ${fmt(tr)},\\ \\det A = ${fmt(dt)}$`, `$\\det(A - \\lambda I) = ${fmt(value)}$`, roots];
      },
    },
    quiz: [
      { q: 'What are the eigenvalues of $\\begin{pmatrix}2 & 1\\\\ 1 & 2\\end{pmatrix}$?', options: ['$3$ and $1$', '$2$ and $2$', '$3$ and $-1$', '$4$ and $3$'], answer: 0, explain: 'The trace is $4$ and the determinant is $3$, so solve $\\lambda^2 - 4\\lambda + 3 = 0$, which factors as $(\\lambda - 3)(\\lambda - 1)$.' },
      { q: 'A 2 by 2 matrix has eigenvalues whose sum is $7$ and product is $10$. What are they?', options: ['$5$ and $2$', '$7$ and $10$', '$3$ and $4$', '$5$ and $-2$'], answer: 0, explain: 'The eigenvalues are the roots of $\\lambda^2 - 7\\lambda + 10 = (\\lambda - 5)(\\lambda - 2)$.' },
      { q: 'What is the characteristic polynomial of $\\begin{pmatrix}1 & 2\\\\ 3 & 4\\end{pmatrix}$?', options: ['$\\lambda^2 - 5\\lambda - 2$', '$\\lambda^2 - 5\\lambda + 2$', '$\\lambda^2 + 5\\lambda - 2$', '$\\lambda^2 - 4\\lambda - 2$'], answer: 0, explain: 'The trace is $1 + 4 = 5$ and the determinant is $4 - 6 = -2$, so it is $\\lambda^2 - 5\\lambda - 2$.' },
    ],
  },
  {
    id: 'diagonalization-matrix-powers',
    title: 'Diagonalization and Matrix Powers',
    tutorial: `If a matrix has two independent eigenvectors, put them in the columns of $P$ and write $$A = PDP^{-1}$$ with the eigenvalues on the diagonal of $D$. Powers become easy: $A^n = PD^nP^{-1}$, so only the eigenvalues are raised to the power. As $n$ grows, the eigenvalue of largest size takes over.`,
    tryIt: 'Raise $n$ one step at a time. The dots trace $x, Ax, A^2x, \\ldots$ and bend toward the line of the larger eigenvalue. Drag $p_1$, $p_2$ to change the eigenvectors.',
    viz: {
      view: { x: [-9, 9], y: [-6.5, 6.5] },
      params: {
        l1: { label: '$\\lambda_1$', min: 0.3, max: 1.3, step: 0.05, value: 1.2 },
        l2: { label: '$\\lambda_2$', min: 0.3, max: 1.3, step: 0.05, value: 0.7 },
        n: { label: '$n$', min: 0, max: 8, step: 1, value: 4, play: { speed: 1.5, loop: true } },
      },
      points: {
        p1: { x: 2 * Math.cos(20 * DEG), y: 2 * Math.sin(20 * DEG), color: 'blue', label: 'p₁', labelDir: [10, 20], constrain: onCircle(2, 5) },
        p2: { x: 2 * Math.cos(110 * DEG), y: 2 * Math.sin(110 * DEG), color: 'red', label: 'p₂', labelDir: [-14, -14], constrain: onCircle(2, 5) },
        X: { x: 2.5, y: 2.5, color: 'purple', label: 'x', snap: 0.25, labelDir: [12, 16], constrain: box(3, 2.5) },
      },
      draw(g, s) {
        const P = fromCols(s.p1, s.p2);
        const Pi = inv(P);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.line([0, 0], s.p1, { color: 'blue', width: 2, alpha: 0.55 });
        g.line([0, 0], s.p2, { color: 'red', width: 2, alpha: 0.55 });
        if (!Pi) {
          g.textPx(g.width / 2, 22, 'The eigenvectors are parallel, so there is no diagonal form here', { color: 'red', size: 14, align: 'center' });
          return;
        }
        const n = Math.round(s.n);
        const c = ap(Pi, s.X);
        const stateAt = (k) => ap(P, [c[0] * s.l1 ** k, c[1] * s.l2 ** k]);
        const orbit = [];
        for (let k = 0; k <= n; k++) {
          const p = stateAt(k);
          if (!inView(g, p)) break;
          orbit.push(p);
        }
        g.polyline(orbit, { color: 'purple', width: 2, dash: [3, 4] });
        orbit.forEach((p, k) => {
          g.point(p, { color: 'purple', size: 4.5 });
          if (k > 0 && (k === orbit.length - 1 || k % 2 === 0)) g.text(p, `${k}`, { color: 'muted', size: 12, dx: 6, dy: -6 });
        });
        const now = stateAt(n);
        if (inView(g, now)) {
          const u1 = [c[0] * s.l1 ** n * P[0], c[0] * s.l1 ** n * P[2]];
          const u2 = [c[1] * s.l2 ** n * P[1], c[1] * s.l2 ** n * P[3]];
          g.segment(u1, now, { color: 'red', width: 1.5, dash: [3, 4] });
          g.segment(u2, now, { color: 'blue', width: 1.5, dash: [3, 4] });
          g.arrow([0, 0], now, { color: 'green', width: 3 });
        } else {
          g.textPx(g.width / 2, 22, 'The orbit has left the diagram', { color: 'muted', size: 14, align: 'center' });
        }
      },
      readout(s) {
        const P = fromCols(s.p1, s.p2);
        const Pi = inv(P);
        if (!Pi) return ['Pick two different eigenvector directions.'];
        const n = Math.round(s.n);
        const A = mul(P, mul([s.l1, 0, 0, s.l2], Pi));
        const Dn = [s.l1 ** n, 0, 0, s.l2 ** n];
        const out = ap(mul(P, mul(Dn, Pi)), s.X);
        return [`$A = ${pm(A)}$`, `$D^{${n}} = ${pm(Dn)}$`, `$A^{${n}}x = ${pair(out)}$`];
      },
    },
    quiz: [
      { q: 'What is $\\begin{pmatrix}2 & 0\\\\ 0 & 3\\end{pmatrix}^4$?', options: ['$\\begin{pmatrix}16 & 0\\\\ 0 & 81\\end{pmatrix}$', '$\\begin{pmatrix}8 & 0\\\\ 0 & 12\\end{pmatrix}$', '$\\begin{pmatrix}6 & 0\\\\ 0 & 7\\end{pmatrix}$', '$\\begin{pmatrix}16 & 0\\\\ 0 & 12\\end{pmatrix}$'], answer: 0, explain: 'A diagonal matrix is powered entry by entry: $2^4 = 16$ and $3^4 = 81$.' },
      { q: 'A matrix has eigenvalues $1$ (eigenvector $u$) and $\\frac{1}{2}$ (eigenvector $w$). Write $x = c_1 u + c_2 w$. What does $A^n x$ approach for large $n$?', options: ['$c_1 u$', '$0$', '$c_2 w$', '$x$'], answer: 0, explain: '$A^n x = c_1 u + (\\frac{1}{2})^n c_2 w$, and the second term fades to zero.' },
      { q: 'If $A = PDP^{-1}$, what is $A^2$?', options: ['$PD^2P^{-1}$', '$P^2D^2P^{-2}$', '$PD^2P$', '$P^{-1}D^2P$'], answer: 0, explain: '$A^2 = PDP^{-1}PDP^{-1}$, and the inner $P^{-1}P$ cancels, leaving $PD^2P^{-1}$.' },
    ],
  },
  {
    id: 'symmetric-matrices',
    title: 'Symmetric Matrices',
    tutorial: `A matrix is **symmetric** when the entries across its diagonal match. Symmetric matrices always have real eigenvalues, and eigenvectors for different eigenvalues are **perpendicular**. So the action is a pure stretch along two perpendicular axes: the axes of the ellipse that the unit circle becomes.`,
    tryIt: 'With asymmetry at 0, change the entries: the eigenvector axes stay at exactly $90^\\circ$. Raise the asymmetry and they tilt toward each other.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        a: { label: '$a$', min: -2, max: 3, step: 0.25, value: 2.5 },
        b: { label: '$b$', min: -2, max: 2, step: 0.25, value: 1 },
        d: { label: '$d$', min: -2, max: 3, step: 0.25, value: 1 },
        asym: { label: 'Asymmetry', min: 0, max: 1.5, step: 0.05, value: 0 },
      },
      draw(g, s) {
        const A = [s.a, s.b, s.b + s.asym, s.d];
        const e = eig(A);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.circle([0, 0], 1, { color: 'muted', width: 1.5, dash: true });
        g.curve((t) => ap(A, CIRCLE(t)), 0, 2 * Math.PI, { color: 'teal', width: 2.5, fill: true, fillAlpha: 0.15 });
        if (e.real && e.v1 && e.v2) {
          g.line([0, 0], e.v1, { color: 'blue', width: 1.5, alpha: 0.55 });
          g.line([0, 0], e.v2, { color: 'red', width: 1.5, alpha: 0.55 });
          g.arrow([0, 0], [e.l1 * e.v1[0], e.l1 * e.v1[1]], { color: 'blue', width: 3 });
          g.arrow([0, 0], [e.l2 * e.v2[0], e.l2 * e.v2[1]], { color: 'red', width: 3 });
          if (Math.abs(dot(e.v1, e.v2)) < 1e-6) g.rightAngle(e.v1, [0, 0], e.v2, { color: 'green', size: 16 });
        } else if (e.real) {
          g.textPx(g.width / 2, 22, 'Every direction is an eigenvector here', { color: 'muted', size: 14, align: 'center' });
        } else {
          g.textPx(g.width / 2, 22, 'No real eigenvectors: too asymmetric', { color: 'red', size: 14, align: 'center' });
        }
      },
      readout(s) {
        const A = [s.a, s.b, s.b + s.asym, s.d];
        const e = eig(A);
        const out = [`$A = ${pm(A)}$`];
        if (e.real && e.v1 && e.v2) {
          const c = clamp(Math.abs(dot(e.v1, e.v2)), 0, 1);
          out.push(`$\\lambda = ${fmt(e.l1)},\\ ${fmt(e.l2)}$`, `$\\text{axes meet at } ${fmt(Math.acos(c) / DEG, 1)}^\\circ$`);
        } else if (e.real) {
          out.push(`$\\lambda = ${fmt(e.l1)}$, repeated`);
        } else {
          out.push(`$\\lambda = ${fmt(e.re)} \\pm ${fmt(e.im)}i$`);
        }
        return out;
      },
    },
    quiz: [
      { q: 'Which matrix is symmetric?', options: ['$\\begin{pmatrix}1 & 4\\\\ 4 & 2\\end{pmatrix}$', '$\\begin{pmatrix}1 & 4\\\\ -4 & 2\\end{pmatrix}$', '$\\begin{pmatrix}1 & 2\\\\ 3 & 4\\end{pmatrix}$', '$\\begin{pmatrix}0 & 1\\\\ 0 & 0\\end{pmatrix}$'], answer: 0, explain: 'Symmetric means the entries across the diagonal match: here both are $4$.' },
      { q: 'A symmetric matrix has distinct eigenvalues, and $(1, 2)$ is one eigenvector. Which direction must the other eigenvector have?', options: ['$(2, -1)$', '$(2, 1)$', '$(1, -2)$', '$(-1, -2)$'], answer: 0, explain: 'The eigenvectors must be perpendicular, and $(1, 2) \\cdot (2, -1) = 2 - 2 = 0$.' },
      { q: 'The eigenvalues of a real symmetric matrix are always what?', options: ['Real numbers', 'Positive numbers', 'Whole numbers', 'Complex with non-zero imaginary part'], answer: 0, explain: 'Real symmetric matrices have only real eigenvalues, though they may be negative or fractional.' },
    ],
  },
  {
    id: 'singular-value-decomposition',
    title: 'Singular Value Decomposition',
    tutorial: `Every matrix, symmetric or not, factors as $$A = U\\Sigma V^{T}$$ with $U$ and $V$ rotations or reflections and $\\Sigma$ diagonal. So any matrix is a rotation, then a stretch along perpendicular axes, then another rotation. The unit circle becomes an ellipse, and the **singular values** $\\sigma_1, \\sigma_2$ are its semi-axes.`,
    tryIt: 'Press play on the stage slider to watch the circle turn, stretch and turn. Drag $\\hat\\imath$ and $\\hat\\jmath$ to change the matrix, even onto the same line.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      params: {
        st: { label: 'Stage', min: 0, max: 3, step: 0.01, value: 3, play: { speed: 0.6, loop: true } },
      },
      points: {
        i: { x: 2, y: 0.5, color: 'red', label: 'î', snap: 0.25, constrain: box(3, 2.5) },
        j: { x: -1, y: 1.5, color: 'green', label: 'ĵ', snap: 0.25, labelDir: [-14, -14], constrain: box(3, 2.5) },
      },
      draw(g, s) {
        const M = fromCols(s.i, s.j);
        const S = svd(M);
        const m = svdStage(S, s.st);
        g.grid({ step: 1 });
        g.axes({ step: 1, numbers: false });
        g.circle([0, 0], 1, { color: 'muted', width: 1.5, dash: true });
        g.curve((t) => ap(m, CIRCLE(t)), 0, 2 * Math.PI, { color: 'teal', width: 2.5, fill: true, fillAlpha: 0.14 });
        g.arrow([0, 0], ap(m, S.v1), { color: 'blue', width: 3.5 });
        g.arrow([0, 0], ap(m, S.v2), { color: 'orange', width: 3.5 });
        g.point(ap(m, [1, 0]), { color: 'purple', size: 5 });
        const name = s.st < 1 ? 'Rotate by Vᵀ' : s.st < 2 ? 'Stretch by Σ' : s.st < 3 ? 'Rotate by U' : 'The full matrix A';
        g.textPx(14, 22, name, { color: 'muted', size: 15 });
      },
      readout(s) {
        const M = fromCols(s.i, s.j);
        const S = svd(M);
        return [`$A = ${pm(M)}$`, `$\\sigma_1 = ${fmt(S.s1)},\\ \\sigma_2 = ${fmt(S.s2)}$`, `$|\\det A| = \\sigma_1\\sigma_2 = ${fmt(Math.abs(det(M)))}$`];
      },
    },
    quiz: [
      { q: 'A 2 by 2 matrix has singular values $3$ and $1$. What does it do to the unit circle?', options: ['Makes an ellipse with semi-axes $3$ and $1$', 'Makes a circle of radius $3$', 'Makes an ellipse with semi-axes $9$ and $1$', 'Makes a rectangle $3$ by $1$'], answer: 0, explain: 'The singular values are the lengths of the semi-axes of the image ellipse.' },
      { q: 'What are the singular values of $\\begin{pmatrix}3 & 0\\\\ 0 & -2\\end{pmatrix}$?', options: ['$3$ and $2$', '$3$ and $-2$', '$9$ and $4$', '$6$ and $1$'], answer: 0, explain: 'Singular values are never negative: they are the square roots of the eigenvalues of $A^TA$, which are $9$ and $4$.' },
      { q: 'If $\\sigma_1 = 4$ and $\\sigma_2 = \\frac{1}{2}$, what is $|\\det A|$?', options: ['$2$', '$\\frac{9}{2}$', '$8$', '$\\frac{1}{2}$'], answer: 0, explain: 'The rotations keep area, so area scales by the product $4 \\times \\frac{1}{2} = 2$.' },
    ],
  },
  {
    id: 'least-squares',
    title: 'Least Squares',
    tutorial: `When a system $Ax = b$ has no solution, take the $x$ that makes the error $|Ax - b|$ smallest. At that $x$ the residual is perpendicular to the columns of $A$, which gives the **normal equations**: $$A^{T}Ax = A^{T}b$$ Fitting a line $y = mx + c$ through data is the classic example.`,
    tryIt: 'Adjust the line by hand and watch the squares shrink. Then switch on the best fit, and drag the data points to see it respond.',
    viz: {
      view: { x: [-8, 8], y: [-6.5, 6.5] },
      params: {
        m: { label: '$m$', min: -1, max: 1, step: 0.05, value: 0.2, visible: (s) => !s.best },
        c: { label: '$c$', min: -3, max: 3, step: 0.1, value: -1, visible: (s) => !s.best },
        best: { label: 'Best fit', type: 'toggle', value: false },
      },
      points: {
        p1: { x: -5, y: -3, color: 'blue', label: false, snap: 0.5, constrain: box(6, 5) },
        p2: { x: -2, y: -1.5, color: 'blue', label: false, snap: 0.5, constrain: box(6, 5) },
        p3: { x: 0, y: 0.5, color: 'blue', label: false, snap: 0.5, constrain: box(6, 5) },
        p4: { x: 2, y: 1.5, color: 'blue', label: false, snap: 0.5, constrain: box(6, 5) },
        p5: { x: 5, y: 3, color: 'blue', label: false, snap: 0.5, constrain: box(6, 5) },
      },
      draw(g, s) {
        const pts = dataOf(s);
        const fit = fitLine(pts);
        const line = s.best && fit ? fit : { m: s.m, c: s.c };
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        for (const [x, y] of pts) {
          const ly = line.m * x + line.c;
          const r = Math.abs(y - ly);
          if (r > 1e-6 && r <= 3.5) {
            const left = x >= 0 ? x - r : x;
            g.rect(left, Math.min(y, ly), r, r, { color: 'orange', fill: true, fillAlpha: 0.25, width: 1 });
          }
          g.segment([x, y], [x, ly], { color: 'red', width: 2 });
        }
        g.plot((x) => line.m * x + line.c, { color: s.best ? 'green' : 'purple', width: 3 });
      },
      readout(s) {
        const pts = dataOf(s);
        const fit = fitLine(pts);
        const line = s.best && fit ? fit : { m: s.m, c: s.c };
        const atr = pts.reduce((t, [x, y]) => { const r = y - (line.m * x + line.c); return [t[0] + x * r, t[1] + r]; }, [0, 0]);
        const out = [`$\\text{squared error} = ${fmt(sse(pts, line.m, line.c))}$`, `$A^{T}r = ${pair(atr)}$`];
        out.push(fit ? `$\\text{best: } y = ${fmt(fit.m)}x ${fit.c < 0 ? '-' : '+'} ${fmt(Math.abs(fit.c))},\\ \\text{error } ${fmt(sse(pts, fit.m, fit.c))}$` : 'No unique best fit: all $x$ equal');
        return out;
      },
    },
    quiz: [
      { q: 'At the least-squares solution, how does the residual $b - Ax$ relate to the columns of $A$?', options: ['It is perpendicular to every column', 'It is parallel to every column', 'It is always the zero vector', 'It equals the first column'], answer: 0, explain: 'The closest point in the column space is reached by a perpendicular, which is what $A^T(b - Ax) = 0$ says.' },
      { q: 'Fit $y = mx$ through $(1, 2)$ and $(2, 3)$. What is the least-squares $m$?', options: ['$1.6$', '$2.5$', '$\\frac{5}{8}$', '$1.5$'], answer: 0, explain: 'With $A = (1, 2)^T$ and $b = (2, 3)^T$: $A^TA = 5$ and $A^Tb = 8$, so $m = \\frac{8}{5} = 1.6$.' },
      { q: 'What does least squares give for $x$ in the inconsistent system $x = 1$, $x = 3$?', options: ['$x = 2$', '$x = 1$', '$x = 3$', '$x = 4$'], answer: 0, explain: 'Here $A^TA = 2$ and $A^Tb = 4$, so $x = 2$, the average of the two values.' },
    ],
  },
  {
    id: 'markov-chains-power-iteration',
    title: 'Markov Chains and Power Iteration',
    tutorial: `Multiply by a matrix over and over and the result lines up with the eigenvector of the largest eigenvalue. That is **power iteration**. For a **Markov chain**, the matrix moves probability between states, its columns sum to 1, and the eigenvector with $\\lambda = 1$ is the **steady state**: the long-run split between the states.`,
    tryIt: 'Press play on the step slider. Then drag the start point along the diagonal and see every start flow to the same steady state.',
    viz: {
      view: { x: [-1.5, 18.5], y: [-1.2, 7.6] },
      params: {
        p: { label: '$p$ (A to B)', min: 0, max: 1, step: 0.05, value: 0.3 },
        q: { label: '$q$ (B to A)', min: 0, max: 1, step: 0.05, value: 0.1 },
        n: { label: 'Step $n$', min: 0, max: STEPS, step: 1, value: 6, play: { speed: 3, loop: true } },
      },
      points: {
        start: {
          x: 5.4, y: 0.6, color: 'purple', label: 'x₀', labelDir: [10, -14],
          constrain: (pos) => {
            const a = clamp((pos.x - pos.y + STATE_SCALE) / (2 * STATE_SCALE), 0, 1);
            return [a * STATE_SCALE, (1 - a) * STATE_SCALE];
          },
        },
      },
      draw(g, s) {
        const a0 = s.start.x / STATE_SCALE;
        const states = markovStates(a0, s.p, s.q, STEPS);
        const n = Math.round(s.n);
        const toPlane = ([a, b]) => [a * STATE_SCALE, b * STATE_SCALE];
        const steady = s.p + s.q > 1e-9 ? [s.q / (s.p + s.q), s.p / (s.p + s.q)] : null;
        // State plane.
        g.segment([0, 0], [7.2, 0], { color: 'muted', width: 1.5 });
        g.segment([0, 0], [0, 7.2], { color: 'muted', width: 1.5 });
        g.text([7.2, 0], 'share of A', { color: 'muted', size: 13, align: 'right', dy: 18 });
        g.text([0, 7.2], 'share of B', { color: 'muted', size: 13, dx: 8 });
        g.segment([STATE_SCALE, 0], [0, STATE_SCALE], { color: 'ink', width: 2.5 });
        if (steady) {
          g.segment([0, 0], [steady[0] * 7, steady[1] * 7], { color: 'green', width: 1.5, dash: true });
          g.point(toPlane(steady), { color: 'green', size: 7, label: 'π', labelDir: [10, -12] });
        }
        const path = states.slice(0, n + 1).map(toPlane);
        g.polyline(path, { color: 'orange', width: 2 });
        path.forEach((p) => g.point(p, { color: 'orange', size: 3.5 }));
        g.arrow([0, 0], toPlane(states[n]), { color: 'blue', width: 3 });
        // Time chart.
        const yAt = (v) => v * STATE_SCALE;
        g.rect(chartX(0), 0, chartX(STEPS) - chartX(0), STATE_SCALE, { color: 'faint', width: 1 });
        for (const v of [0, 0.5, 1]) g.text([chartX(0), yAt(v)], String(v), { color: 'muted', size: 12, align: 'right', dx: -6, baseline: 'middle' });
        g.text([chartX(STEPS / 2), 0], 'step n', { color: 'muted', size: 13, align: 'center', dy: 18 });
        const series = (idx, color) => {
          g.polyline(states.map((st, k) => [chartX(k), yAt(st[idx])]), { color, width: 1.5, alpha: 0.35 });
          g.polyline(states.slice(0, n + 1).map((st, k) => [chartX(k), yAt(st[idx])]), { color, width: 3 });
          g.point([chartX(n), yAt(states[n][idx])], { color, size: 5 });
        };
        if (steady) {
          g.segment([chartX(0), yAt(steady[0])], [chartX(STEPS), yAt(steady[0])], { color: 'blue', width: 1, dash: true });
          g.segment([chartX(0), yAt(steady[1])], [chartX(STEPS), yAt(steady[1])], { color: 'red', width: 1, dash: true });
        }
        series(0, 'blue');
        series(1, 'red');
        g.text([chartX(STEPS), yAt(states[STEPS][0])], 'A', { color: 'blue', size: 14, dx: 8, baseline: 'middle', bold: true });
        g.text([chartX(STEPS), yAt(states[STEPS][1])], 'B', { color: 'red', size: 14, dx: 8, baseline: 'middle', bold: true });
      },
      readout(s) {
        const a0 = s.start.x / STATE_SCALE;
        const states = markovStates(a0, s.p, s.q, STEPS);
        const n = Math.round(s.n);
        const lambda2 = 1 - s.p - s.q;
        const steady = s.p + s.q > 1e-9 ? `$\\pi = ${pair([s.q / (s.p + s.q), s.p / (s.p + s.q)])}$` : 'Nothing moves: every state is steady.';
        return [`$x_{${n}} = ${pair(states[n])}$`, steady, `$\\lambda_2 = 1 - p - q = ${fmt(lambda2)}$`];
      },
    },
    quiz: [
      { q: 'A transition matrix is $\\begin{pmatrix}0.9 & 0.5\\\\ 0.1 & 0.5\\end{pmatrix}$ and the start is $(1, 0)$. What is the state after one step?', options: ['$(0.9, 0.1)$', '$(0.9, 0.5)$', '$(1, 0)$', '$(0.5, 0.5)$'], answer: 0, explain: 'Starting all in the first state, one step gives the first column, $(0.9, 0.1)$.' },
      { q: 'A two-state chain moves from A to B with probability $0.2$ and from B to A with probability $0.3$. What is the steady state $(A, B)$?', options: ['$(0.6, 0.4)$', '$(0.4, 0.6)$', '$(0.5, 0.5)$', '$(0.2, 0.3)$'], answer: 0, explain: 'The steady state is $(q, p)/(p + q) = (0.3, 0.2)/0.5 = (0.6, 0.4)$. Check: $0.6 \\cdot 0.8 + 0.4 \\cdot 0.3 = 0.6$.' },
      { q: 'A matrix has eigenvalues $5$ and $1$. Repeatedly applying it to a typical vector and normalizing converges toward what?', options: ['The eigenvector for eigenvalue $5$', 'The eigenvector for eigenvalue $1$', 'The zero vector', 'A vector that alternates between the two eigenvectors'], answer: 0, explain: 'Each step multiplies the first component by $5$ and the second by $1$, so the direction of the largest eigenvalue takes over.' },
    ],
  },
];
