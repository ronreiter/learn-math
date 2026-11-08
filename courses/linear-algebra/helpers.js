// Pure helpers for the linear algebra lessons. A matrix is a flat array [a, b, c, d]
// meaning the 2 by 2 matrix with rows (a, b) and (c, d). Vectors are [x, y] or {x, y}.
import { clamp, fmt } from '../../src/viz/mathutil.js';

export const arr = (p) => (Array.isArray(p) ? p : [p.x, p.y]);

export const IDENTITY = [1, 0, 0, 1];
export const fromCols = (u, v) => { const [a, c] = arr(u); const [b, d] = arr(v); return [a, b, c, d]; };
export const ap = (m, p) => { const [x, y] = arr(p); return [m[0] * x + m[1] * y, m[2] * x + m[3] * y]; };
export const mul = (A, B) => [
  A[0] * B[0] + A[1] * B[2], A[0] * B[1] + A[1] * B[3],
  A[2] * B[0] + A[3] * B[2], A[2] * B[1] + A[3] * B[3],
];
export const det = (m) => m[0] * m[3] - m[1] * m[2];
export const inv = (m) => {
  const d = det(m);
  if (Math.abs(d) < 1e-9) return null;
  return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d];
};
export const mix = (A, B, t) => A.map((v, i) => v + (B[i] - v) * t);
export const rot = (a) => [Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a)];

// ---- TeX ------------------------------------------------------------------
export const pm = (m, d = 2) => `\\begin{pmatrix}${fmt(m[0], d)} & ${fmt(m[1], d)} \\\\ ${fmt(m[2], d)} & ${fmt(m[3], d)}\\end{pmatrix}`;
// A number for use inside a sum: negatives get parentheses, so "+ (-1)" not "+ -1".
export const par = (v, d = 2) => (v < 0 && fmt(v, d) !== '0' ? `(${fmt(v, d)})` : fmt(v, d));
export const pair = (p, d = 2) => { const [x, y] = arr(p); return `(${fmt(x, d)},\\ ${fmt(y, d)})`; };

// ---- handle constraints ---------------------------------------------------
export const box = (X, Y = X) => (p) => [clamp(p.x, -X, X), clamp(p.y, -Y, Y)];
export const boxAt = (cx, cy, X, Y = X) => (p) => [clamp(p.x, cx - X, cx + X), clamp(p.y, cy - Y, cy + Y)];
// Wraps a constraint so that a handle cannot sit exactly on (cx, cy).
export const nonzero = (c, cx = 0, cy = 0, step = 0.5) => (p, s) => {
  const r = c(p, s);
  return Math.abs(r[0] - cx) < 1e-6 && Math.abs(r[1] - cy) < 1e-6 ? [cx + step, cy] : r;
};
export const onCircle = (r, stepDeg = 1) => (p) => {
  const a = Math.round(Math.atan2(p.y, p.x) / (stepDeg * Math.PI / 180)) * (stepDeg * Math.PI / 180);
  return [r * Math.cos(a), r * Math.sin(a)];
};

// ---- eigen and singular values --------------------------------------------
const normed = ([x, y]) => { const l = Math.hypot(x, y); return l < 1e-12 ? null : [x / l, y / l]; };

function eigenvector(m, l) {
  const [a, b, c, d] = m;
  const p = [b, l - a];
  const q = [l - d, c];
  return normed(Math.hypot(...p) >= Math.hypot(...q) ? p : q);
}

// Returns { real: false, re, im } or { real: true, l1, l2, v1, v2 } with l1 >= l2.
// v1 and v2 are unit vectors, or null when every direction is an eigenvector.
export function eig(m) {
  const tr = m[0] + m[3];
  const disc = tr * tr - 4 * det(m);
  if (disc < -1e-9) return { real: false, re: tr / 2, im: Math.sqrt(-disc) / 2 };
  const r = Math.sqrt(Math.max(0, disc));
  const l1 = (tr + r) / 2;
  const l2 = (tr - r) / 2;
  return { real: true, l1, l2, v1: eigenvector(m, l1), v2: eigenvector(m, l2) };
}

// A = R(phi) * diag(s1, sign * s2) * R(-theta), with s1 >= s2 >= 0.
export function svd(m) {
  const [a, b, c, d] = m;
  const p = a * a + c * c;
  const q = a * b + c * d;
  const r = b * b + d * d;
  const theta = 0.5 * Math.atan2(2 * q, p - r);
  const h = Math.hypot((p - r) / 2, q);
  const s1 = Math.sqrt(Math.max(0, (p + r) / 2 + h));
  const s2 = Math.sqrt(Math.max(0, (p + r) / 2 - h));
  const v1 = [Math.cos(theta), Math.sin(theta)];
  const v2 = [-Math.sin(theta), Math.cos(theta)];
  const image = ap(m, v1);
  const phi = s1 < 1e-9 ? 0 : Math.atan2(image[1], image[0]);
  return { s1, s2, theta, phi, sign: det(m) >= 0 ? 1 : -1, v1, v2 };
}

// ---- drawing --------------------------------------------------------------
const shift = (p, at) => [p[0] + at[0], p[1] + at[1]];

// Liang-Barsky clip of the segment pq to a rectangle; null when it misses.
export function clipSeg(p, q, { x0, x1, y0, y1 }) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  let t0 = 0;
  let t1 = 1;
  for (const [a, b] of [[-dx, p[0] - x0], [dx, x1 - p[0]], [-dy, p[1] - y0], [dy, y1 - p[1]]]) {
    if (Math.abs(a) < 1e-12) { if (b < 0) return null; continue; }
    const t = b / a;
    if (a < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  return [[p[0] + dx * t0, p[1] + dy * t0], [p[0] + dx * t1, p[1] + dy * t1]];
}

// The image of the integer grid under m, drawn around `at`, optionally clipped to a rectangle.
export function warpGrid(g, m, { n = 14, at = [0, 0], color = 'blue', width = 1, alpha = 0.45, clip } = {}) {
  const put = (p, q, w) => {
    let a = shift(ap(m, p), at);
    let b = shift(ap(m, q), at);
    if (clip) {
      const c = clipSeg(a, b, clip);
      if (!c) return;
      [a, b] = c;
    }
    g.segment(a, b, { color, width: w, alpha });
  };
  for (let i = -n; i <= n; i++) {
    const w = i === 0 ? width + 1 : width;
    put([i, -n], [i, n], w);
    put([-n, i], [n, i], w);
  }
}

// A polygon given in model space, pushed through m and placed at `at`.
export const warped = (g, pts, m, o, at = [0, 0]) => g.polygon(pts.map((p) => shift(ap(m, p), at)), o);

// Graph paper for one half of a two-panel diagram.
export function panel(g, c, hw, hh, title) {
  const [cx, cy] = c;
  for (let i = Math.ceil(-hw); i <= Math.floor(hw); i++) {
    if (i) g.segment([cx + i, cy - hh], [cx + i, cy + hh], { color: 'faint', width: 1, alpha: 0.35 });
  }
  for (let j = Math.ceil(-hh); j <= Math.floor(hh); j++) {
    if (j) g.segment([cx - hw, cy + j], [cx + hw, cy + j], { color: 'faint', width: 1, alpha: 0.35 });
  }
  g.segment([cx - hw, cy], [cx + hw, cy], { color: 'muted', width: 1.5 });
  g.segment([cx, cy - hh], [cx, cy + hh], { color: 'muted', width: 1.5 });
  g.rect(cx - hw, cy - hh, 2 * hw, 2 * hh, { color: 'faint', width: 1 });
  if (title) g.text([cx - hw, cy + hh], title, { color: 'muted', size: 14, dx: 8, dy: 8, baseline: 'top' });
}

export const panelRect = ([cx, cy], hw, hh) => ({ x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh });

// Tints the whole canvas.
export const tint = (g, color, alpha = 0.07) => {
  const v = g.view;
  g.rect(v.xmin, v.ymin, v.xmax - v.xmin, v.ymax - v.ymin, { color, fill: true, fillAlpha: alpha, stroke: false });
};

export const inView = (g, p, margin = 0) => {
  const [x, y] = arr(p);
  const v = g.view;
  return x >= v.xmin + margin && x <= v.xmax - margin && y >= v.ymin + margin && y <= v.ymax - margin;
};

// Letter F: asymmetric, so flips and turns are easy to see. Spans [0, 1] by [0, 1.4].
export const LETTER_F = [[0, 0], [0.3, 0], [0.3, 0.55], [0.8, 0.55], [0.8, 0.85], [0.3, 0.85], [0.3, 1.1], [1, 1.1], [1, 1.4], [0, 1.4]];
export const UNIT_SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
