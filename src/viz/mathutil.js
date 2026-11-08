// Pure geometry and math helpers for lessons. Points are {x, y} or [x, y].
const xy = (p) => (Array.isArray(p) ? p : [p.x, p.y]);

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const round = (v, d = 2) => {
  const r = +(+v).toFixed(d);
  return Object.is(r, -0) ? 0 : r;
};
// Formats a number for a readout, dropping trailing zeros.
export const fmt = (v, d = 2) => String(round(v, d));

export const dist = (p, q) => { const [a, b] = xy(p); const [c, d] = xy(q); return Math.hypot(c - a, d - b); };
export const mid = (p, q) => { const [a, b] = xy(p); const [c, d] = xy(q); return { x: (a + c) / 2, y: (b + d) / 2 }; };
export const along = (p, q, t) => { const [a, b] = xy(p); const [c, d] = xy(q); return { x: lerp(a, c, t), y: lerp(b, d, t) }; };
export const add = (p, q) => { const [a, b] = xy(p); const [c, d] = xy(q); return { x: a + c, y: b + d }; };
export const sub = (p, q) => { const [a, b] = xy(p); const [c, d] = xy(q); return { x: a - c, y: b - d }; };
export const scale = (p, k) => { const [a, b] = xy(p); return { x: a * k, y: b * k }; };
export const dot = (p, q) => { const [a, b] = xy(p); const [c, d] = xy(q); return a * c + b * d; };
export const cross = (p, q) => { const [a, b] = xy(p); const [c, d] = xy(q); return a * d - b * c; };
export const len = (p) => { const [a, b] = xy(p); return Math.hypot(a, b); };
export const unit = (p) => { const [a, b] = xy(p); const l = Math.hypot(a, b) || 1; return { x: a / l, y: b / l }; };
export const perp = (p) => { const [a, b] = xy(p); return { x: -b, y: a }; };
export const rotate = (p, angle, about = [0, 0]) => {
  const [a, b] = xy(p);
  const [c, d] = xy(about);
  const cs = Math.cos(angle);
  const sn = Math.sin(angle);
  return { x: c + (a - c) * cs - (b - d) * sn, y: d + (a - c) * sn + (b - d) * cs };
};
export const polar = (r, a, c = [0, 0]) => { const [x, y] = xy(c); return { x: x + r * Math.cos(a), y: y + r * Math.sin(a) }; };

// Angle at vertex between the rays to p and q, in radians within [0, PI].
export const angleAt = (p, vertex, q) => {
  const u = sub(p, vertex);
  const v = sub(q, vertex);
  return Math.atan2(Math.abs(cross(u, v)), dot(u, v));
};

export const polygonArea = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) a += cross(pts[i], pts[(i + 1) % pts.length]);
  return Math.abs(a) / 2;
};

// Intersection of the infinite lines p1p2 and p3p4; null when parallel.
export const lineIntersect = (p1, p2, p3, p4) => {
  const d1 = sub(p2, p1);
  const d2 = sub(p4, p3);
  const c = cross(d1, d2);
  if (Math.abs(c) < 1e-9) return null;
  return add(p1, scale(d1, cross(sub(p3, p1), d2) / c));
};

// Foot of the perpendicular from p to the line ab.
export const project = (p, a, b) => {
  const d = sub(b, a);
  const l = dot(d, d) || 1;
  return add(a, scale(d, dot(sub(p, a), d) / l));
};

// Circumcenter of a triangle; null when the points are collinear.
export const circumcenter = (A, B, C) => {
  const [ax, ay] = xy(A);
  const [bx, by] = xy(B);
  const [cx, cy] = xy(C);
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-9) return null;
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  return { x: (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, y: (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d };
};

export const factorial = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
export const choose = (n, k) => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) r = (r * (n - i + 1)) / i;
  return Math.round(r);
};
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const normalPdf = (x, mu = 0, sigma = 1) => Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(TAU));

// Small seedable generator, so "New sample" buttons stay reproducible.
export const rng = (seed = 1) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
