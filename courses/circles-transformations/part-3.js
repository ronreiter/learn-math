import { dist, angleAt, DEG, TAU, fmt, polar, clamp, rotate, unit, dot, add, sub, scale, cross, len, lerp, polygonArea } from '../../src/viz/mathutil.js';

const P2 = (p) => (Array.isArray(p) ? { x: p[0], y: p[1] } : p);
const mod = (a, m = TAU) => ((a % m) + m) % m;
const angOf = (p, c = [0, 0]) => {
  const q = P2(p);
  const o = P2(c);
  return Math.atan2(q.y - o.y, q.x - o.x);
};
const inBox = (p, bx, by) => Math.abs(p.x) <= bx && Math.abs(p.y) <= by;
// Mirror of P across the line through Q with unit direction u.
const reflect = (P, Q, u) => {
  const d = sub(P, Q);
  const m = add(Q, scale(u, dot(d, u)));
  return sub(scale(m, 2), P);
};
// A handle refuses to move when the configuration would stop being valid.
const keepAll = (ok, keys) => (key) => (p, s) => {
  const t = {};
  for (const k of keys) t[k] = s[k];
  t[key] = p;
  return ok(t) ? [p.x, p.y] : [s[key].x, s[key].y];
};

const ROT_SHAPE = [[0.8, -0.8], [3.2, -0.8], [3.4, 1], [1.6, 1.6]].map(P2);
const LSHAPE = [[-6, -3],[-2.5, -3], [-2.5, -1.5], [-4.5, -1.5], [-4.5, 0.5], [-6, 0.5]].map(P2);

const fitMirror = (t) => {
  if (dist(t.M, t.N) < 1.5) return false;
  if (polygonArea([t.A, t.B, t.C]) < 1) return false;
  const u = unit(sub(t.N, t.M));
  return [t.A, t.B, t.C].every((P) => inBox(reflect(P, t.M, u), 10, 6.6));
};
const mirrorKeep = keepAll(fitMirror, ['M', 'N', 'A', 'B', 'C']);

const fitDilate = (t) => {
  if (polygonArea([t.A, t.B, t.C]) < 0.5) return false;
  return [t.A, t.B, t.C].every((V) => {
    const v = sub(V, t.O);
    return [3, -1.5].every((k) => inBox(add(t.O, scale(v, k)), 11.2, 7.3));
  });
};
const dilateKeep = keepAll(fitDilate, ['O', 'A', 'B', 'C']);

const FIGURE_NAMES = { equi: 'Equilateral triangle', iso: 'Isosceles triangle', square: 'Square', rect: 'Rectangle', para: 'Parallelogram', penta: 'Regular pentagon', hexa: 'Regular hexagon' };
const regular = (n, r, a0 = 90) => Array.from({ length: n }, (_, i) => polar(r, (a0 + (360 * i) / n) * DEG));
const FIGURES = {
  equi: { pts: regular(3, 3.2), lines: 3, order: 3 },
  iso: { pts: [[-2.5, -2], [2.5, -2], [0, 3.5]].map(P2), lines: 1, order: 1 },
  square: { pts: [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]].map(P2), lines: 4, order: 4 },
  rect: { pts: [[-3.2, -1.7], [3.2, -1.7], [3.2, 1.7], [-3.2, 1.7]].map(P2), lines: 2, order: 2 },
  para: { pts: [[-3, -1.5], [1.5, -1.5], [3, 1.5], [-1.5, 1.5]].map(P2), lines: 0, order: 2 },
  penta: { pts: regular(5, 3.2), lines: 5, order: 5 },
  hexa: { pts: regular(6, 3.2), lines: 6, order: 6 },
};
const matchesFigure = (pts, base) => pts.every((p) => base.some((q) => dist(p, q) < 0.02));
const mirrorOf = (s, pts) => {
  const a = angOf(s.M);
  return pts.map((p) => reflect(p, [0, 0], polar(1, a)));
};
const rotOf = (s, pts) => pts.map((p) => rotate(p, s.turn * DEG));
// Tests the current mirror or rotation and records any match that is found.
const testSym = (s) => {
  const fig = FIGURES[s.figure];
  const copy = s.tool === 'mirror' ? mirrorOf(s, fig.pts) : rotOf(s, fig.pts);
  const hit = matchesFigure(copy, fig.pts);
  const found = s.found[s.figure] ?? (s.found[s.figure] = { lines: {}, turns: {} });
  if (hit && s.tool === 'mirror') found.lines[Math.round(mod(angOf(s.M), Math.PI) / DEG) % 180] = true;
  if (hit && s.tool === 'turn' && mod(s.turn, 360) > 0.5) found.turns[Math.round(mod(s.turn, 360)) % 360] = true;
  return { fig, copy, hit, found };
};

const tileColors = ['red', 'green', 'purple', 'gold'];
function buildTiles(s, view) {
  const tiles = [];
  const inViewEnough = (pts) => pts.some((p) => p.x > view.xmin - 1 && p.x < view.xmax + 1 && p.y > view.ymin - 1 && p.y < view.ymax + 1);
  const A = s.tile === 'tri' ? s.tA : s.qA;
  const B = s.tile === 'tri' ? s.tB : s.qB;
  const C = s.tile === 'tri' ? s.tC : s.qC;
  const D = s.tile === 'tri' ? null : s.qD;
  const base = D ? [A, B, C, D] : [A, B, C];
  const rotated = base.map((p) => sub(add(B, C), p));
  const u = D ? sub(C, A) : sub(B, A);
  const v = D ? sub(D, B) : sub(C, A);
  for (let i = -14; i <= 14; i++) {
    for (let j = -14; j <= 14; j++) {
      const off = add(scale(u, i), scale(v, j));
      const t1 = base.map((p) => add(p, off));
      const t2 = rotated.map((p) => add(p, off));
      if (inViewEnough(t1)) tiles.push({ pts: t1, color: 'blue', own: i === 0 && j === 0 });
      if (inViewEnough(t2)) tiles.push({ pts: t2, color: 'orange', own: false });
    }
  }
  return { tiles, base };
}

export default [
  {
    id: 'translations',
    title: 'Translations',
    tutorial: `A **translation** slides every point by the same vector $(a, b)$, so $(x, y)$ moves to $(x + a, y + b)$. Nothing turns or flips. Lengths and angles are kept, so the image is congruent, and every line in the shape keeps its direction. Unless the vector is zero, no point stays fixed.`,
    tryIt: "Drag A' anywhere. Every arrow stays parallel and equal in length, because every point receives the same slide.",
    viz: {
      view: { x: [-11, 11], y: [-7, 7] },
      params: {
        t: { label: 'Slide', min: 0, max: 1, step: 0.01, value: 1, play: { speed: 0.5, loop: true } },
      },
      points: {
        Ap: { x: 1, y: 0, color: 'red', label: "A'", snap: 0.5, constrain: (p) => [clamp(p.x, -10, 7), clamp(p.y, -6.5, 3.2)] },
      },
      draw(g, s) {
        g.grid({ step: 1 });
        const A = LSHAPE[0];
        const v = sub(s.Ap, A);
        g.polygon(LSHAPE, { color: 'blue', width: 2.5, fill: true, fillAlpha: 0.25 });
        const image = LSHAPE.map((p) => add(p, v));
        g.polygon(image, { color: 'faint', width: 1.5, dash: true });
        const now = LSHAPE.map((p) => add(p, scale(v, s.t)));
        g.polygon(now, { color: 'orange', width: 2.5, fill: true, fillAlpha: 0.3 });
        for (const i of [0, 1, 4]) {
          g.arrow(LSHAPE[i], add(LSHAPE[i], scale(v, s.t)), { color: 'teal', width: 2 });
        }
        g.point(A, { color: 'blue', label: 'A', labelDir: [-14, 14] });
      },
      readout(s) {
        const v = sub(s.Ap, LSHAPE[0]);
        const l = len(v);
        return [
          `Vector $(${fmt(v.x)}, ${fmt(v.y)})$`,
          `Every arrow has length $${fmt(l)}$`,
          `$(x, y) \\to (x + ${fmt(v.x)},\\, y + ${fmt(v.y)})$`,
        ];
      },
    },
    quiz: [
      { q: 'Translate $(2, 5)$ by the vector $(3, -1)$. Where does it land?', options: ['$(5, 4)$', '$(-1, 6)$', '$(6, -5)$', '$(5, 6)$'], answer: 0, explain: '$(2 + 3, 5 - 1) = (5, 4)$.' },
      { q: 'What does a translation keep unchanged?', options: ['Size, shape and facing direction', 'Size only', 'Shape only, but not size', 'Neither size nor shape'], answer: 0, explain: 'A translation is a pure slide: lengths, angles and directions all stay the same.' },
      { q: 'A translation sends $(1, 2)$ to $(4, 6)$. How long is the translation vector?', options: ['5', '7', '25', '$\\sqrt{7}$'], answer: 0, explain: 'The vector is $(3, 4)$, and its length is $\\sqrt{9 + 16} = 5$.' },
    ],
  },
  {
    id: 'reflections',
    title: 'Reflections',
    tutorial: `A **reflection** flips the plane across a mirror line. Each point goes straight across and lands the same distance on the other side, so the mirror is the perpendicular bisector of $PP'$. Lengths and angles are kept, but the **orientation** reverses: counterclockwise labels become clockwise.`,
    tryIt: 'Slide the fold from 1 down to 0 and back, then drag the mirror line. The image always reverses the direction of A, B, C.',
    viz: {
      view: { x: [-11, 11], y: [-7, 7] },
      params: {
        t: { label: 'Fold', min: 0, max: 1, step: 0.01, value: 1, play: { speed: 0.5, loop: true } },
      },
      points: {
        M: { x: -0.5, y: -4.5, color: 'ink', constrain: mirrorKeep('M') },
        N: { x: 1, y: 4.5, color: 'ink', constrain: mirrorKeep('N') },
        A: { x: 3, y: 0.5, color: 'blue', constrain: mirrorKeep('A') },
        B: { x: 6.5, y: 1.2, color: 'blue', constrain: mirrorKeep('B') },
        C: { x: 4, y: 3.8, color: 'blue', constrain: mirrorKeep('C') },
      },
      draw(g, s) {
        const u = unit(sub(s.N, s.M));
        g.line(s.M, s.N, { color: 'ink', width: 3 });
        const pts = [s.A, s.B, s.C];
        const images = pts.map((P) => reflect(P, s.M, u));
        const now = pts.map((P, i) => ({ x: lerp(P.x, images[i].x, s.t), y: lerp(P.y, images[i].y, s.t) }));
        g.polygon(pts, { color: 'blue', width: 2.5, fill: true, fillAlpha: 0.22 });
        g.polygon(now, { color: 'orange', width: 2.5, fill: true, fillAlpha: 0.28 });
        pts.forEach((P, i) => {
          const m = { x: (P.x + images[i].x) / 2, y: (P.y + images[i].y) / 2 };
          g.segment(P, images[i], { color: 'muted', width: 1.2, dash: true });
          g.ticks(P, m, 1, { color: 'muted' });
          g.ticks(m, images[i], 1, { color: 'muted' });
          g.point(m, { color: 'muted', size: 3 });
        });
        ['A', 'B', 'C'].forEach((n, i) => {
          if (s.t > 0.02) g.point(now[i], { color: 'orange', label: `${n}'`, labelDir: [10, -12] });
        });
      },
      readout(s) {
        const u = unit(sub(s.N, s.M));
        const dA = Math.abs(cross(sub(s.A, s.M), u));
        const A2 = reflect(s.A, s.M, u);
        const dA2 = Math.abs(cross(sub(A2, s.M), u));
        const orient = (p, q, r) => cross(sub(q, p), sub(r, p)) > 0 ? 'counterclockwise' : 'clockwise';
        const B2 = reflect(s.B, s.M, u);
        const C2 = reflect(s.C, s.M, u);
        return [
          `$A$ is $${fmt(dA)}$ from the mirror, $A'$ is $${fmt(dA2)}$ from the mirror`,
          `$A \\to B \\to C$ runs ${orient(s.A, s.B, s.C)}`,
          `$A' \\to B' \\to C'$ runs ${orient(A2, B2, C2)}`,
        ];
      },
    },
    quiz: [
      { q: 'Reflect $(3, 2)$ across the $x$-axis. Where does it land?', options: ['$(3, -2)$', '$(-3, 2)$', '$(-3, -2)$', '$(2, 3)$'], answer: 0, explain: 'Reflecting across the $x$-axis keeps $x$ and negates $y$.' },
      { q: 'Reflect $(1, 4)$ across the line $y = x$. Where does it land?', options: ['$(4, 1)$', '$(-1, -4)$', '$(1, -4)$', '$(-4, -1)$'], answer: 0, explain: 'Reflection across $y = x$ swaps the coordinates.' },
      { q: 'If $P\'$ is the reflection of $P$, how is the mirror line related to segment $PP\'$?', options: ['It is the perpendicular bisector of $PP\'$', 'It is parallel to $PP\'$', 'It passes through $P$', 'It meets $PP\'$ at $45^\\circ$'], answer: 0, explain: 'Each point moves straight across the mirror and lands equally far on the other side, so the mirror is perpendicular to $PP\'$ and cuts it in half.' },
    ],
  },
  {
    id: 'rotations',
    title: 'Rotations',
    tutorial: `A **rotation** turns every point by the same angle about a fixed **center**. Each point travels on a circle around the center and keeps its distance from it. Positive angles turn counterclockwise. A rotation keeps lengths, angles and orientation, and only the center stays put.`,
    tryIt: 'Drag C and watch every vertex follow its own circle. Set the angle to 180° and see each point land directly across C.',
    viz: {
      view: { x: [-9, 9], y: [-6.6, 6.6] },
      params: {
        theta: { label: 'Angle', min: -180, max: 180, step: 1, value: 75, format: (v) => `${v}°` },
      },
      points: {
        C: {
          x: -1, y: -1, color: 'red', label: 'C', labelDir: [-16, 16],
          constrain: (p, s) => {
            const q = { x: clamp(p.x, -1.5, 1.5), y: clamp(p.y, -1.5, 1.5) };
            const reach = len(q) + Math.max(...ROT_SHAPE.map((V) => dist(q, V)));
            return reach <= 6.3 ? [q.x, q.y] : [s.C.x, s.C.y];
          },
        },
      },
      draw(g, s) {
        const th = s.theta * DEG;
        const shape = ROT_SHAPE;
        const image = shape.map((p) => rotate(p, th, s.C));
        g.polygon(shape, { color: 'blue', width: 2.5, fill: true, fillAlpha: 0.24 });
        g.polygon(image, { color: 'orange', width: 2.5, fill: true, fillAlpha: 0.3 });
        shape.forEach((P, i) => {
          const r = dist(P, s.C);
          if (r < 1e-6) return;
          const a = angOf(P, s.C);
          g.arc(s.C, r, a, a + th, { color: 'muted', width: 1.5, dash: [4, 5] });
          if (i === 0) {
            g.segment(s.C, P, { color: 'muted', width: 1 });
            g.segment(s.C, image[i], { color: 'muted', width: 1 });
          }
        });
        g.angle(shape[0], s.C, image[0], { color: 'red', radius: 30, fill: true });
        g.point(shape[0], { color: 'blue', label: 'A', labelDir: [-14, 14] });
        g.point(image[0], { color: 'orange', label: "A'", labelDir: [10, -12] });
      },
      readout(s) {
        const A = ROT_SHAPE[0];
        const Ap = rotate(A, s.theta * DEG, s.C);
        return [
          `$CA = ${fmt(dist(s.C, A))}$, $CA' = ${fmt(dist(s.C, Ap))}$`,
          `$\\angle ACA' = ${fmt(angleAt(A, s.C, Ap) / DEG, 1)}^\\circ$`,
          `Rotation $= ${fmt(s.theta, 0)}^\\circ$`,
        ];
      },
    },
    quiz: [
      { q: 'Rotate $(3, 1)$ by $90^\\circ$ counterclockwise about the origin. Where does it land?', options: ['$(-1, 3)$', '$(1, -3)$', '$(-3, -1)$', '$(3, -1)$'], answer: 0, explain: 'A $90^\\circ$ counterclockwise turn about the origin sends $(x, y)$ to $(-y, x)$, so $(3, 1) \\to (-1, 3)$.' },
      { q: 'Rotate $(2, -5)$ by $180^\\circ$ about the origin. Where does it land?', options: ['$(-2, 5)$', '$(2, 5)$', '$(-5, 2)$', '$(5, -2)$'], answer: 0, explain: 'A half turn negates both coordinates.' },
      { q: 'A clockwise rotation of $90^\\circ$ is the same as a counterclockwise rotation of what?', options: ['$270^\\circ$', '$90^\\circ$', '$180^\\circ$', '$-270^\\circ$'], answer: 0, explain: '$-90^\\circ + 360^\\circ = 270^\\circ$.' },
    ],
  },
  {
    id: 'composing-reflections',
    title: 'Composing Reflections',
    tutorial: `Reflect a shape in one mirror, then a second. Two flips restore the orientation, so the result is a rotation or a translation. If the mirrors meet at angle $\\theta$, the shape rotates by $2\\theta$ about their crossing. If they are parallel and $d$ apart, it translates by $2d$.`,
    tryIt: 'Change the angle between the mirrors and compare the measured turn with twice the angle. Then try parallel mirrors, and swap the order.',
    viz: {
      view: { x: [-11.5, 11.5], y: [-7, 7] },
      params: {
        mode: { label: 'Mirrors', type: 'select', value: 'meet', options: { meet: 'Meeting', parallel: 'Parallel' } },
        theta: { label: 'Angle between mirrors', min: 5, max: 75, step: 1, value: 35, visible: (s) => s.mode === 'meet', format: (v) => `${v}°` },
        d: { label: 'Gap between mirrors', min: 0.5, max: 2.5, step: 0.25, value: 1.5, visible: (s) => s.mode === 'parallel' },
        swap: { label: 'Swap the order', type: 'toggle', value: false },
      },
      points: {
        P: {
          x: 2.8, y: -1.6, color: 'blue', label: 'P', labelDir: [-14, 16],
          constrain: (p) => {
            const l = Math.hypot(p.x, p.y);
            if (l <= 4.3) return [p.x, p.y];
            return [(p.x * 4.3) / l, (p.y * 4.3) / l];
          },
        },
      },
      draw(g, s) {
        const shapeAt = (P) => [[0, 0], [1.6, 0], [1.6, 0.8], [0.7, 0.8], [0.7, 1.8], [0, 1.8]].map(([x, y]) => add(P, { x, y }));
        const meet = s.mode === 'meet';
        const m1 = { Q: [0, 0], u: polar(1, 90 * DEG) };
        const m2 = meet ? { Q: [0, 0], u: polar(1, (90 + s.theta) * DEG) } : { Q: [s.d, 0], u: { x: 0, y: 1 } };
        const first = s.swap ? m2 : m1;
        const second = s.swap ? m1 : m2;
        const P0 = shapeAt(s.P);
        const P1 = P0.map((p) => reflect(p, first.Q, first.u));
        const P2i = P1.map((p) => reflect(p, second.Q, second.u));
        g.line(m1.Q, add(m1.Q, m1.u), { color: 'ink', width: 2.5 });
        g.line(m2.Q, add(m2.Q, m2.u), { color: 'teal', width: 2.5 });
        g.text(add(m1.Q, scale(m1.u, 6.3)), 'm₁', { color: 'ink', size: 15, dx: 8, bold: true });
        g.text(add(m2.Q, scale(m2.u, 6.3)), 'm₂', { color: 'teal', size: 15, dx: 8, bold: true });
        g.polygon(P0, { color: 'blue', width: 2.5, fill: true, fillAlpha: 0.25 });
        g.polygon(P1, { color: 'muted', width: 1.5, dash: true, fill: true, fillAlpha: 0.1 });
        g.polygon(P2i, { color: 'orange', width: 2.5, fill: true, fillAlpha: 0.3 });
        const Pfinal = reflect(reflect(s.P, first.Q, first.u), second.Q, second.u);
        if (meet) {
          const r = len(s.P);
          const dir = s.swap ? -1 : 1;
          if (r > 1e-6) {
            const a0 = angOf(s.P);
            g.arc([0, 0], r, a0, a0 + dir * 2 * s.theta * DEG, { color: 'red', width: 2, dash: [5, 5] });
            g.angleLabel([0, 0], r, a0, dir * 2 * s.theta * DEG, { color: 'red', size: 14 });
          }
          g.angle(add(m1.Q, m1.u), [0, 0], add(m2.Q, m2.u), { color: 'teal', radius: 46, label: 'θ' });
          g.point([0, 0], { color: 'ink', size: 3.5 });
        } else {
          g.arrow(s.P, Pfinal, { color: 'red', width: 2.5 });
        }
      },
      readout(s) {
        const meet = s.mode === 'meet';
        if (meet) {
          const r = len(s.P);
          const m1u = polar(1, 90 * DEG);
          const m2u = polar(1, (90 + s.theta) * DEG);
          const P1 = reflect(s.P, [0, 0], s.swap ? m2u : m1u);
          const P2f = reflect(P1, [0, 0], s.swap ? m1u : m2u);
          const measured = r > 1e-6 ? angleAt(s.P, [0, 0], P2f) / DEG : 2 * s.theta;
          return [`Mirrors meet at $${fmt(s.theta, 0)}^\\circ$`, `Net rotation: $${s.swap ? '-' : ''}${fmt(2 * s.theta, 0)}^\\circ$ about the crossing`, `Measured turn of $P$: $${fmt(measured, 1)}^\\circ$`];
        }
        const v = 2 * s.d;
        return [`Mirrors are $${fmt(s.d)}$ apart`, `Net translation: $${fmt(v)}$ ${s.swap ? 'to the left' : 'to the right'}`];
      },
    },
    quiz: [
      { q: 'Two mirrors meet at $35^\\circ$. Reflecting in one then the other is a rotation by what angle?', options: ['$70^\\circ$', '$35^\\circ$', '$17.5^\\circ$', '$145^\\circ$'], answer: 0, explain: 'The composite is a rotation by twice the angle between the mirrors: $2 \\cdot 35^\\circ = 70^\\circ$.' },
      { q: 'Two parallel mirrors are 4 apart. Reflecting in one then the other is a translation by what distance?', options: ['8', '4', '2', '16'], answer: 0, explain: 'The composite is a translation by twice the gap: $2 \\cdot 4 = 8$.' },
      { q: 'What is the result of reflecting a shape twice across the same line?', options: ['Every point returns to its start', 'A rotation by $180^\\circ$', 'A translation', 'A reflection across a different line'], answer: 0, explain: 'The second reflection undoes the first, so the two together change nothing.' },
    ],
  },
  {
    id: 'glide-reflections',
    title: 'Glide Reflections',
    tutorial: `A **glide reflection** combines a translation along a line with a reflection across that same line, like footprints in sand. The two steps can happen in either order. The reflection flips orientation and the translation keeps it, so the whole move flips orientation, and the midpoint between any point and its image always lies on the axis.`,
    tryIt: 'Add more steps and watch the footprints alternate. Set the glide to 0 for a plain reflection, and show the two pieces of one step.',
    viz: {
      view: { x: [-11, 12], y: [-7, 7] },
      params: {
        glide: { label: 'Glide', min: 0, max: 3, step: 0.1, value: 2.7 },
        n: { label: 'Steps', min: 1, max: 5, step: 1, value: 4 },
        parts: { label: 'Show the two pieces', type: 'toggle', value: false },
      },
      points: {
        P: { x: -7, y: 1.5, color: 'blue', label: 'P', labelDir: [-12, 18], constrain: (p) => [clamp(p.x, -8.5, -5), clamp(p.y, -2.5, 2.5)] },
        M: {
          x: 9, y: 0, color: 'ink', label: false,
          constrain: (p) => polar(9, clamp(Math.atan2(p.y, Math.max(p.x, 0.2)), -15 * DEG, 15 * DEG)),
        },
      },
      draw(g, s) {
        const a = angOf(s.M);
        const u = polar(1, a);
        const Q = [0, 0];
        const foot = [[-1, -0.5], [0.9, -0.5], [1.1, -0.1], [-0.1, 0.7], [-1, 0.7]];
        const F0 = foot.map(([x, y]) => add(s.P, { x, y }));
        const G = (p) => reflect(add(p, scale(u, s.glide)), Q, u);
        const n = Math.round(s.n);
        g.line(Q, u, { color: 'ink', width: 2.5, dash: [8, 6] });
        let cur = F0;
        let prev = s.P;
        for (let k = 0; k <= n; k++) {
          const color = k % 2 ? 'orange' : 'blue';
          g.polygon(cur, { color, width: 2, fill: true, fillAlpha: 0.3 });
          if (k < n) {
            const nextPoint = G(prev);
            g.segment(prev, nextPoint, { color: 'muted', width: 1, dash: true });
            g.point({ x: (prev.x + nextPoint.x) / 2, y: (prev.y + nextPoint.y) / 2 }, { color: 'red', size: 4 });
            prev = nextPoint;
            cur = cur.map(G);
          }
        }
        if (s.parts) {
          const T = F0.map((p) => add(p, scale(u, s.glide)));
          const R = F0.map((p) => reflect(p, Q, u));
          g.polygon(T, { color: 'green', width: 1.5, dash: true });
          g.polygon(R, { color: 'purple', width: 1.5, dash: true });
        }
      },
      readout(s) {
        const a = angOf(s.M);
        const u = polar(1, a);
        const Q = [0, 0];
        const G = (p) => reflect(add(p, scale(u, s.glide)), Q, u);
        const P1 = G(s.P);
        const m = { x: (s.P.x + P1.x) / 2, y: (s.P.y + P1.y) / 2 };
        const off = Math.abs(cross(sub(m, Q), u));
        const n = Math.round(s.n);
        return [
          `Midpoint of $PP'$ to the axis: $${fmt(off)}$`,
          n % 2 === 0 ? `After $${n}$ steps: orientation restored, moved $${fmt(n * s.glide)}$` : `After $${n}$ steps: orientation reversed`,
        ];
      },
    },
    quiz: [
      { q: 'A glide reflection sends $(x, y)$ to $(x + 3, -y)$. Where does $(1, 2)$ land?', options: ['$(4, -2)$', '$(4, 2)$', '$(-2, -2)$', '$(1, -2)$'], answer: 0, explain: 'Add 3 to $x$ and negate $y$: $(1 + 3, -2) = (4, -2)$.' },
      { q: 'A glide reflection has glide distance 3. What is applying it twice?', options: ['A translation by 6', 'The identity', 'A glide reflection by 3', 'A translation by 3'], answer: 0, explain: 'The two reflections cancel and the two glides add, leaving a translation by $2 \\cdot 3 = 6$ along the axis.' },
      { q: 'Under a glide reflection, where is the midpoint of a point and its image?', options: ['On the axis', 'At the origin', 'At the start of the glide vector', 'On a line perpendicular to the axis'], answer: 0, explain: 'The reflection sends the point to the opposite side of the axis at equal distance, and sliding along the axis does not change that, so the midpoint is on the axis.' },
    ],
  },
  {
    id: 'dilations',
    title: 'Dilations',
    tutorial: `A **dilation** with center $O$ and factor $k$ moves each point along the ray from $O$, multiplying its distance from $O$ by $k$. Angles are kept and each side stays parallel to its image. Lengths scale by $|k|$ and areas by $k^2$. Negative $k$ sends points through the center.`,
    tryIt: 'Slide k through 1, 0 and into negative values. Drag O and the vertices to see the rays and the area ratio update.',
    viz: {
      view: { x: [-11.6, 11.6], y: [-7.6, 7.6] },
      params: {
        k: { label: 'Scale factor $k$', min: -1.5, max: 3, step: 0.1, value: 2 },
      },
      points: {
        O: { x: -5.5, y: -2.5, color: 'red', label: 'O', labelDir: [-14, 14], constrain: dilateKeep('O') },
        A: { x: -4, y: -1.5, color: 'blue', labelDir: [-4, 18], constrain: dilateKeep('A') },
        B: { x: -2, y: -1.5, color: 'blue', labelDir: [8, 16], constrain: dilateKeep('B') },
        C: { x: -3.5, y: 0, color: 'blue', labelDir: [-14, -8], constrain: dilateKeep('C') },
      },
      draw(g, s) {
        const pts = [s.A, s.B, s.C];
        const images = pts.map((V) => add(s.O, scale(sub(V, s.O), s.k)));
        for (const V of pts) {
          const to = len(sub(V, s.O)) > 1e-6 ? V : add(V, { x: 1, y: 0 });
          g.line(s.O, to, { color: 'faint', width: 1 });
        }
        g.polygon(pts, { color: 'blue', width: 2.5, fill: true, fillAlpha: 0.28 });
        g.polygon(images, { color: 'orange', width: 2.5, fill: true, fillAlpha: 0.3 });
        ['A', 'B', 'C'].forEach((n, i) => g.point(images[i], { color: 'orange', label: `${n}'`, labelDir: [10, -12] }));
      },
      readout(s) {
        const ap = add(s.O, scale(sub(s.A, s.O), s.k));
        const bp = add(s.O, scale(sub(s.B, s.O), s.k));
        const oa = dist(s.O, s.A);
        const ab = dist(s.A, s.B);
        return [
          `$k = ${fmt(s.k, 1)}$`,
          oa > 1e-6 ? `$OA' \\div OA = ${fmt(dist(s.O, ap) / oa)}$` : 'Move $A$ away from $O$',
          ab > 1e-6 ? `$A'B' \\div AB = ${fmt(dist(ap, bp) / ab)}$` : 'Move $A$ away from $B$',
          `Area ratio $k^2 = ${fmt(s.k * s.k)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Dilate $(2, 3)$ about the origin with factor 3. Where does it land?', options: ['$(6, 9)$', '$(5, 6)$', '$(2/3, 1)$', '$(6, 3)$'], answer: 0, explain: 'Multiply both coordinates by 3: $(6, 9)$.' },
      { q: 'A shape has area 5. What is its area after a dilation with factor 4?', options: ['80', '20', '9', '25'], answer: 0, explain: 'Areas scale by $k^2 = 16$, so $5 \\cdot 16 = 80$.' },
      { q: 'A triangle has perimeter 12. What is its perimeter after a dilation with factor $\\frac12$?', options: ['6', '3', '12', '24'], answer: 0, explain: 'Lengths scale by $|k| = \\frac12$, so the perimeter is 6.' },
    ],
  },
  {
    id: 'symmetry-of-figures',
    title: 'Symmetry of Figures',
    tutorial: `A figure has a **symmetry** when a reflection or rotation lands it exactly on itself. Its **lines of symmetry** are the mirrors that do this. Its **rotational order** counts how many turns up to $360^\\circ$ bring it back, so a regular $n$-gon has $n$ of each.`,
    tryIt: 'Hunt for every mirror line or rotation. The copy turns green when it lands exactly on the figure, and the found count rises.',
    viz: {
      view: { x: [-8.6, 8.6], y: [-6.6, 6.6] },
      params: {
        figure: { label: 'Figure', type: 'select', value: 'equi', options: FIGURE_NAMES },
        tool: { label: 'Tool', type: 'select', value: 'mirror', options: { mirror: 'Mirror', turn: 'Rotation' } },
        turn: { label: 'Rotate by', min: 0, max: 360, step: 3, value: 30, visible: (s) => s.tool === 'turn', format: (v) => `${v}°` },
        reveal: { label: 'Reveal answers', type: 'toggle', value: false },
      },
      points: {
        M: {
          ...polar(6, 63 * DEG), color: 'red', label: false,
          visible: (s) => s.tool === 'mirror',
          constrain: (p) => polar(6, Math.round(Math.atan2(p.y, p.x) / (3 * DEG)) * 3 * DEG),
        },
      },
      init(s) { s.found = {}; },
      draw(g, s) {
        const { fig, copy, hit } = testSym(s);
        g.polygon(fig.pts, { color: 'blue', width: 3, fill: true, fillAlpha: 0.2 });
        if (s.reveal) {
          for (let a = 0; a < 180; a += 3) {
            const u = polar(1, a * DEG);
            if (matchesFigure(fig.pts.map((p) => reflect(p, [0, 0], u)), fig.pts)) g.line([0, 0], u, { color: 'muted', width: 1.2, dash: true });
          }
        }
        if (s.tool === 'mirror') {
          g.line([0, 0], s.M, { color: 'red', width: 2 });
          g.text(s.M, `${fmt(mod(angOf(s.M), Math.PI) / DEG, 0)}°`, { color: 'red', size: 14, bold: true, dx: 14, dy: -14 });
        } else {
          g.arc([0, 0], 4.3, 0, s.turn * DEG, { color: 'red', width: 3 });
          g.angleLabel([0, 0], 4.3, 0, s.turn * DEG, { color: 'red', size: 14 });
        }
        g.polygon(copy, { color: hit ? 'green' : 'orange', width: 2.5, dash: hit ? false : [6, 5], fill: hit, fillAlpha: 0.25 });
        g.point(fig.pts[0], { color: 'blue', label: '1', math: false, labelDir: [10, -10] });
        g.point(copy[0], { color: hit ? 'green' : 'orange', label: '1′', math: false, labelDir: [10, 14] });
      },
      readout(s) {
        const { fig, hit, found } = testSym(s);
        const nLines = Object.keys(found.lines).length;
        const nTurns = Object.keys(found.turns).length;
        const here = s.tool === 'mirror'
          ? `Mirror at $${fmt(mod(angOf(s.M), Math.PI) / DEG, 0)}^\\circ$`
          : `Rotation by $${fmt(mod(s.turn, 360), 0)}^\\circ$`;
        const lines = [`${here}: ${hit ? '**match**' : 'no match'}`];
        lines.push(`Lines found: $${nLines}$ of $${fig.lines}$`);
        lines.push(`Turns found: $${nTurns}$ of $${fig.order - 1}$ (not counting $0^\\circ$)`);
        if (s.reveal) lines.push(`Rotational order: $${fig.order}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'How many lines of symmetry does a regular hexagon have?', options: ['6', '3', '12', '4'], answer: 0, explain: 'A regular $n$-gon has $n$ lines of symmetry: three through opposite vertices and three through opposite side midpoints.' },
      { q: 'What is the smallest positive rotation that maps a regular pentagon onto itself?', options: ['$72^\\circ$', '$108^\\circ$', '$36^\\circ$', '$60^\\circ$'], answer: 0, explain: 'A regular pentagon has order 5, so the smallest turn is $360^\\circ \\div 5 = 72^\\circ$.' },
      { q: 'A parallelogram that is neither a rectangle nor a rhombus has which symmetry?', options: ['No lines and rotational order 2', 'Two lines and rotational order 2', 'Four lines and rotational order 4', 'No lines and rotational order 1'], answer: 0, explain: 'A half turn about its center maps it onto itself, but no reflection does.' },
    ],
  },
  {
    id: 'tessellations',
    title: 'Tessellations',
    tutorial: `A **tessellation** covers the plane with copies of a tile, with no gaps or overlaps. The corners meeting at any point must add to exactly $360^\\circ$. Any triangle or quadrilateral tiles the plane using half turns about its side midpoints. Regular hexagons also tile, but regular pentagons do not.`,
    tryIt: 'Drag the corners of the triangle or quadrilateral and watch the tiling keep up. Then pick the pentagon and see the gap.',
    viz: {
      view: { x: [-9, 9], y: [-6.5, 6.5] },
      params: {
        tile: { label: 'Tile', type: 'select', value: 'tri', options: { tri: 'Any triangle', quad: 'Any quadrilateral', hexa: 'Regular hexagon', penta: 'Regular pentagon' } },
        side: { label: 'Side', min: 1, max: 2.2, step: 0.1, value: 1.7, visible: (s) => s.tile === 'hexa' || s.tile === 'penta' },
      },
      points: {
        tA: { x: -2, y: -1.5, color: 'red', label: 'A', labelDir: [-14, 14], visible: (s) => s.tile === 'tri', constrain: (p, s) => triKeep('tA', p, s) },
        tB: { x: 2.5, y: -1, color: 'red', label: 'B', labelDir: [12, 14], visible: (s) => s.tile === 'tri', constrain: (p, s) => triKeep('tB', p, s) },
        tC: { x: 0, y: 2, color: 'red', label: 'C', labelDir: [10, -14], visible: (s) => s.tile === 'tri', constrain: (p, s) => triKeep('tC', p, s) },
        qA: { x: -2.5, y: -1.5, color: 'red', label: 'A', labelDir: [-14, 14], visible: (s) => s.tile === 'quad', constrain: (p, s) => quadKeep('qA', p, s) },
        qB: { x: 2, y: -2, color: 'red', label: 'B', labelDir: [12, 14], visible: (s) => s.tile === 'quad', constrain: (p, s) => quadKeep('qB', p, s) },
        qC: { x: 3, y: 1.5, color: 'red', label: 'C', labelDir: [10, -14], visible: (s) => s.tile === 'quad', constrain: (p, s) => quadKeep('qC', p, s) },
        qD: { x: -1, y: 2, color: 'red', label: 'D', labelDir: [-14, -12], visible: (s) => s.tile === 'quad', constrain: (p, s) => quadKeep('qD', p, s) },
      },
      draw(g, s) {
        if (s.tile === 'tri' || s.tile === 'quad') {
          const { tiles, base } = buildTiles(s, g.view);
          for (const t of tiles) g.polygon(t.pts, { color: t.color, width: t.own ? 3 : 1.2, fill: true, fillAlpha: t.own ? 0.5 : 0.22 });
          const A = base[0];
          // Each corner angle appears more than once around A; label it only once.
          const labelled = new Set();
          for (const t of tiles) {
            const n = t.pts.length;
            t.pts.forEach((p, i) => {
              if (dist(p, A) < 1e-6) {
                const label = labelled.has(i) ? false : undefined;
                labelled.add(i);
                g.angle(t.pts[(i + 1) % n], p, t.pts[(i + n - 1) % n], { color: tileColors[i], radius: 30, fill: true, label });
              }
            });
          }
          return;
        }
        if (s.tile === 'hexa') {
          const a = s.side;
          const u = { x: 1.5 * a, y: (Math.sqrt(3) * a) / 2 };
          const v = { x: 0, y: Math.sqrt(3) * a };
          const shades = ['blue', 'orange', 'green'];
          const v0 = g.view;
          for (let i = -14; i <= 14; i++) {
            for (let j = -14; j <= 14; j++) {
              const c = add(scale(u, i), scale(v, j));
              if (c.x < v0.xmin - 3 || c.x > v0.xmax + 3 || c.y < v0.ymin - 3 || c.y > v0.ymax + 3) continue;
              const pts = Array.from({ length: 6 }, (_, k) => polar(a, (60 * k) * DEG, c));
              g.polygon(pts, { color: shades[mod(i - j, 3)], width: 1.5, fill: true, fillAlpha: 0.25 });
            }
          }
          const V = { x: a, y: 0 };
          g.point(V, { color: 'red', size: 5, label: '3 × 120° = 360°', math: false, labelDir: [12, -14] });
          return;
        }
        const a = s.side;
        const V = [0, -a * 0.9];
        const pent = (start) => {
          let p = { x: V[0], y: V[1] };
          const pts = [p];
          for (let k = 0; k < 4; k++) {
            p = add(p, polar(a, start + 72 * k * DEG));
            pts.push(p);
          }
          return pts;
        };
        const shades = ['blue', 'orange', 'green'];
        const base = -18 * DEG;
        [0, 1, 2].forEach((k) => g.polygon(pent(base + k * 108 * DEG), { color: shades[k], width: 2, fill: true, fillAlpha: 0.32 }));
        const gapStart = base + 324 * DEG;
        const reach = a * 1.05;
        g.sector(V, reach, gapStart, gapStart + 36 * DEG, { color: 'red', width: 1.5, fill: true, fillAlpha: 0.4 });
        g.text(polar(reach + 0.55, gapStart + 18 * DEG, V), '36° gap', { color: 'red', align: 'center', baseline: 'middle', size: 15, bold: true });
        g.point(V, { color: 'red', size: 5 });
      },
      readout(s) {
        if (s.tile === 'tri') {
          const [a, b, c] = [angleAt(s.tB, s.tA, s.tC), angleAt(s.tA, s.tB, s.tC), angleAt(s.tA, s.tC, s.tB)].map((x) => x / DEG);
          return [`$${fmt(a, 0)}^\\circ + ${fmt(b, 0)}^\\circ + ${fmt(c, 0)}^\\circ = 180^\\circ$`, 'Each corner appears twice at a vertex: $2 \\cdot 180^\\circ = 360^\\circ$.'];
        }
        if (s.tile === 'quad') {
          const P = [s.qA, s.qB, s.qC, s.qD];
          const ang = P.map((v, i) => angleAt(P[(i + 3) % 4], v, P[(i + 1) % 4]) / DEG);
          return [`${ang.map((x) => `$${fmt(x, 0)}^\\circ$`).join(' + ')} $= 360^\\circ$`, 'All four corners meet at each vertex.'];
        }
        if (s.tile === 'hexa') return ['Interior angle: $120^\\circ$', '$3 \\cdot 120^\\circ = 360^\\circ$, so it tiles.'];
        return ['Interior angle: $108^\\circ$', '$3 \\cdot 108^\\circ = 324^\\circ$, leaving a $36^\\circ$ gap.', 'Four would need $432^\\circ$, too much.'];
      },
    },
    quiz: [
      { q: 'How many regular hexagons meet at each vertex of the hexagon tiling?', options: ['3', '4', '6', '2'], answer: 0, explain: 'Each interior angle is $120^\\circ$, and $360^\\circ \\div 120^\\circ = 3$.' },
      { q: 'Why can regular pentagons not tile the plane on their own?', options: ['$108^\\circ$ does not divide $360^\\circ$', 'They have an odd number of sides', 'Their sides are too short', 'Their area is too small'], answer: 0, explain: 'Three corners make $324^\\circ$ and four make $432^\\circ$, so no whole number of corners totals $360^\\circ$.' },
      { q: 'Which regular polygon can tile the plane by itself?', options: ['A hexagon', 'A pentagon', 'An octagon', 'A heptagon'], answer: 0, explain: 'Only polygons with interior angle dividing $360^\\circ$ can: triangles, squares and hexagons.' },
    ],
  },
];

function triValid(A, B, C) {
  return polygonArea([A, B, C]) >= 3 && dist(A, B) >= 1.5 && dist(B, C) >= 1.5 && dist(C, A) >= 1.5;
}
function triKeep(key, p, s) {
  const t = { tA: s.tA, tB: s.tB, tC: s.tC, [key]: p };
  const bound = (q) => Math.abs(q.x) <= 6 && Math.abs(q.y) <= 4.5;
  return bound(p) && triValid(t.tA, t.tB, t.tC) ? [p.x, p.y] : [s[key].x, s[key].y];
}
function quadConvex(A, B, C, D) {
  const pts = [A, B, C, D];
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % 4];
    const r = pts[(i + 2) % 4];
    const cr = cross(sub(q, p), sub(r, q));
    if (Math.abs(cr) < 1e-6) return false;
    const sg = cr > 0 ? 1 : -1;
    if (sign && sg !== sign) return false;
    sign = sg;
  }
  return true;
}
function quadKeep(key, p, s) {
  const t = { qA: s.qA, qB: s.qB, qC: s.qC, qD: s.qD, [key]: p };
  const ok = Math.abs(p.x) <= 6 && Math.abs(p.y) <= 4.5 && quadConvex(t.qA, t.qB, t.qC, t.qD)
    && polygonArea([t.qA, t.qB, t.qC, t.qD]) >= 4
    && dist(t.qA, t.qB) >= 1.2 && dist(t.qB, t.qC) >= 1.2 && dist(t.qC, t.qD) >= 1.2 && dist(t.qD, t.qA) >= 1.2;
  return ok ? [p.x, p.y] : [s[key].x, s[key].y];
}
