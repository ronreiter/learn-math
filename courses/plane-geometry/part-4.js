import { dist, angleAt, DEG, fmt, polar, clamp, mid, add, sub, scale, dot, cross, rotate, polygonArea, lerp, unit } from '../../src/viz/mathutil.js';

const box = (x0, x1, y0, y1) => (p) => [clamp(p.x, x0, x1), clamp(p.y, y0, y1)];

const PRESETS = [
  { name: 'Square', pts: [[-7, -2], [-3, -2], [-3, 2], [-7, 2]] },
  { name: 'Rectangle', pts: [[-8, -2], [-2, -2], [-2, 1.5], [-8, 1.5]] },
  { name: 'Rhombus', pts: [[-7, 0], [-4, -2], [-1, 0], [-4, 2]] },
  { name: 'Parallelogram', pts: [[-8, -2], [-3, -2], [-1.5, 2], [-6.5, 2]] },
  { name: 'Kite', pts: [[-4, -4], [-1.5, 0], [-4, 2], [-6.5, 0]] },
  { name: 'Trapezoid', pts: [[-8, -2], [-1, -2], [-3, 2], [-6.5, 2]] },
];

const NODES = {
  quad: { x: 5.2, y: 4.1, t: 'Quadrilateral' },
  kite: { x: 2.7, y: 2.3, t: 'Kite' },
  trap: { x: 7.7, y: 2.3, t: 'Trapezoid' },
  para: { x: 7.7, y: 0.5, t: 'Parallelogram' },
  rhom: { x: 4.2, y: -1.4, t: 'Rhombus' },
  rect: { x: 7.8, y: -1.4, t: 'Rectangle' },
  squa: { x: 6, y: -3.4, t: 'Square' },
};
const EDGES = [['quad', 'kite'], ['quad', 'trap'], ['trap', 'para'], ['para', 'rhom'], ['para', 'rect'], ['kite', 'rhom'], ['rhom', 'squa'], ['rect', 'squa']];

// Trims a line between two tree nodes so that it stops at the edges of their boxes.
function edgeEnds(p, q) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const t = Math.min(dx ? 1.2 / Math.abs(dx) : 1, dy ? 0.45 / Math.abs(dy) : 1);
  return [{ x: p.x + dx * t, y: p.y + dy * t }, { x: q.x - dx * t, y: q.y - dy * t }];
}

function analyze(pts) {
  const tol = 1e-6;
  const n = 4;
  const edge = (i) => sub(pts[(i + 1) % n], pts[i]);
  const crosses = [0, 1, 2, 3].map((i) => cross(edge(i), edge((i + 1) % n)));
  const convex = crosses.every((c) => c > tol) || crosses.every((c) => c < -tol);
  const len = [0, 1, 2, 3].map((i) => Math.hypot(edge(i).x, edge(i).y));
  const eq = (a, b) => Math.abs(a - b) < tol;
  const par = (i, j) => Math.abs(cross(edge(i), edge(j))) < tol;
  const pAB = par(0, 2);
  const pBC = par(1, 3);
  const parallelPairs = (pAB ? 1 : 0) + (pBC ? 1 : 0);
  const right = [0, 1, 2, 3].map((i) => Math.abs(dot(edge((i + 3) % n), edge(i))) < tol);
  const rightCount = right.filter(Boolean).length;
  const allEqual = eq(len[0], len[1]) && eq(len[1], len[2]) && eq(len[2], len[3]);
  const kite = (eq(len[0], len[1]) && eq(len[2], len[3])) || (eq(len[1], len[2]) && eq(len[3], len[0]));
  const d1 = sub(pts[2], pts[0]);
  const d2 = sub(pts[3], pts[1]);
  const perpDiag = Math.abs(dot(d1, d2)) < tol;
  const is = { quad: convex, kite: convex && kite, trap: convex && parallelPairs >= 1, para: convex && parallelPairs === 2, rhom: convex && allEqual, rect: convex && parallelPairs === 2 && rightCount === 4 };
  is.squa = is.rhom && is.rect;
  const name = !convex ? 'Not a convex quadrilateral' : is.squa ? 'Square' : is.rhom ? 'Rhombus' : is.rect ? 'Rectangle' : is.para ? 'Parallelogram' : is.kite ? 'Kite' : is.trap ? 'Trapezoid' : 'General quadrilateral';
  return { convex, len, parallelPairs, pAB, pBC, right, rightCount, perpDiag, is, name, allEqual };
}

function tickGroups(len) {
  const groups = [];
  return len.map((l) => {
    const found = groups.findIndex((g) => Math.abs(g - l) < 1e-6);
    if (found >= 0) return found + 1;
    groups.push(l);
    return groups.length;
  });
}

const R = 5;

// Vertex angles of the polygon on the circle, in degrees, after clamping the user's offsets.
function vertexAngles(s) {
  const n = Math.round(s.n);
  const step = 360 / n;
  const limit = step * 0.35;
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(90 + i * step + clamp(s.off[i] ?? 0, -limit, limit));
  }
  return out;
}

export default [
  {
    id: 'quadrilateral-family',
    title: 'The Quadrilateral Family',
    tutorial: `Four-sided shapes form a family. A **trapezoid** has at least one pair of parallel sides, and a **parallelogram** has two. A **rectangle** is a parallelogram with right angles, and a **rhombus** has four equal sides. A **square** is both of those at once. A **kite** has two pairs of equal adjacent sides.`,
    tryIt: 'Press the button to step through examples, then drag corners on the grid. Every name that lights up applies, so a square lights up every box.',
    viz: {
      view: { x: [-9.5, 9.5], y: [-5, 5] },
      params: {
        next: {
          label: 'Next example', type: 'button',
          onClick(s) {
            s.preset = (s.preset + 1) % PRESETS.length;
            const p = PRESETS[s.preset].pts;
            ['A', 'B', 'C', 'D'].forEach((k, i) => { s[k].x = p[i][0]; s[k].y = p[i][1]; });
          },
        },
      },
      init(s) { s.preset = 3; },
      points: {
        A: { x: -8, y: -2, color: 'blue', labelDir: [-16, 14], snap: 0.5, constrain: box(-9, 0, -4.5, 4.5) },
        B: { x: -3, y: -2, color: 'green', labelDir: [14, 14], snap: 0.5, constrain: box(-9, 0, -4.5, 4.5) },
        C: { x: -1.5, y: 2, color: 'red', labelDir: [14, -12], snap: 0.5, constrain: box(-9, 0, -4.5, 4.5) },
        D: { x: -6.5, y: 2, color: 'purple', labelDir: [-16, -12], snap: 0.5, constrain: box(-9, 0, -4.5, 4.5) },
      },
      draw(g, s) {
        const pts = [s.A, s.B, s.C, s.D];
        const a = analyze(pts);
        g.grid({ step: 1 });
        EDGES.forEach(([p, q]) => {
          const [from, to] = edgeEnds(NODES[p], NODES[q]);
          g.segment(from, to, { color: a.is[p] && a.is[q] ? 'green' : 'faint', width: a.is[p] && a.is[q] ? 2.5 : 1.2 });
        });
        Object.entries(NODES).forEach(([k, n]) => {
          const on = a.is[k];
          g.rect(n.x - 1.2, n.y - 0.45, 2.4, 0.9, { color: on ? 'green' : 'faint', width: on ? 2.5 : 1, fill: on ? 'green' : false, fillAlpha: 0.25 });
          g.text([n.x, n.y], n.t, { color: on ? 'ink' : 'muted', size: 12.5, bold: on, align: 'center', baseline: 'middle' });
        });
        g.polygon(pts, { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.2 });
        g.segment(s.A, s.C, { color: 'muted', width: 1.2, dash: true });
        g.segment(s.B, s.D, { color: 'muted', width: 1.2, dash: true });
        if (!a.convex) {
          g.text([-4.5, 4.4], 'Keep the corners in order and the shape convex.', { color: 'muted', size: 13, align: 'center' });
          return;
        }
        const groups = tickGroups(a.len);
        pts.forEach((p, i) => g.ticks(p, pts[(i + 1) % 4], Math.min(3, groups[i]), { color: 'purple' }));
        pts.forEach((p, i) => {
          if (a.right[i]) g.rightAngle(pts[(i + 3) % 4], p, pts[(i + 1) % 4], { color: 'teal', size: 12 });
        });
        const chevron = (p, q) => {
          const m = mid(p, q);
          const u = unit(sub(q, p));
          g.arrow(sub(m, scale(u, 0.28)), add(m, scale(u, 0.28)), { color: 'orange', width: 2.5 });
        };
        if (a.pAB) { chevron(s.A, s.B); chevron(s.D, s.C); }
        if (a.pBC) { chevron(s.B, s.C); chevron(s.A, s.D); }
      },
      readout(s) {
        const a = analyze([s.A, s.B, s.C, s.D]);
        if (!a.convex) return ['Keep the shape convex to classify it.'];
        return [`**${a.name}**`, `Parallel pairs: $${a.parallelPairs}$, right angles: $${a.rightCount}$`, `Diagonals perpendicular: **${a.perpDiag ? 'yes' : 'no'}**`];
      },
    },
    quiz: [
      { q: 'Which shape is always a parallelogram?', options: ['A rectangle', 'A kite', 'A trapezoid', 'Any quadrilateral'], answer: 0, explain: 'A rectangle has two pairs of parallel sides. Kites and trapezoids need not.' },
      { q: 'Which statement is true?', options: ['Every square is a rhombus', 'Every rhombus is a square', 'Every rectangle is a square', 'No square is a rectangle'], answer: 0, explain: 'A square has four equal sides, so it is a rhombus. A rhombus does not need right angles, so the reverse fails.' },
      { q: 'A rhombus has perimeter 36. How long is each side?', options: ['9', '18', '6', '36'], answer: 0, explain: 'All four sides are equal, so each is $36 \\div 4 = 9$.' },
    ],
  },
  {
    id: 'parallelogram-properties',
    title: 'Properties of Parallelograms',
    tutorial: `A parallelogram has a center $O$, and a half turn about $O$ maps it onto itself. That single symmetry gives every property: opposite sides are equal, opposite angles are equal, and the diagonals cut each other in half. Consecutive angles add to $180^\\circ$ because the sides are parallel.`,
    tryIt: 'Press play to rotate the copy half a turn about O. It lands exactly on the original. Then reshape the parallelogram and repeat.',
    viz: {
      view: { x: [-8.5, 9.5], y: [-7, 9] },
      params: {
        t: { label: 'Half turn about $O$', min: 0, max: 1, step: 0.01, value: 0.35, play: { speed: 0.35, loop: false } },
      },
      points: {
        A: { x: -5, y: -3, color: 'blue', labelDir: [-16, 14], constrain: box(-5.5, -3, -3.5, -1) },
        B: { x: 2.5, y: -3, color: 'green', labelDir: [14, 14], constrain: box(0, 3, -3.5, -1) },
        D: { x: -3, y: 2, color: 'red', labelDir: [-16, -12], constrain: box(-5, -2, 1, 3) },
      },
      draw(g, s) {
        const { A, B, D } = s;
        const C = { x: B.x + D.x - A.x, y: B.y + D.y - A.y };
        const O = mid(A, C);
        const phi = Math.PI * s.t;
        const copy = [A, B, C, D].map((p) => rotate(p, phi, O));
        g.polygon([A, B, C, D], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.2 });
        g.polygon(copy, { color: 'teal', width: 2.5, fill: true, fillAlpha: 0.15, dash: true });
        g.segment(A, C, { color: 'muted', width: 1.5 });
        g.segment(B, D, { color: 'muted', width: 1.5 });
        g.ticks(A, O, 1, { color: 'purple' });
        g.ticks(O, C, 1, { color: 'purple' });
        g.ticks(B, O, 2, { color: 'orange' });
        g.ticks(O, D, 2, { color: 'orange' });
        g.angle(D, A, B, { color: 'blue', radius: 30, fill: true });
        g.angle(B, C, D, { color: 'blue', radius: 30, fill: true });
        g.angle(A, B, C, { color: 'red', radius: 30, fill: true });
        g.angle(C, D, A, { color: 'red', radius: 30, fill: true });
        g.point(C, { color: 'muted', label: 'C', labelDir: [14, -12] });
        g.point(O, { color: 'ink', size: 5, label: 'O', labelDir: [10, -14] });
      },
      readout(s) {
        const { A, B, D } = s;
        const C = { x: B.x + D.x - A.x, y: B.y + D.y - A.y };
        const O = mid(A, C);
        const angA = angleAt(D, A, B) / DEG;
        const angB = angleAt(A, B, C) / DEG;
        return [
          `$AB = CD = ${fmt(dist(A, B))},\\ BC = DA = ${fmt(dist(B, C))}$`,
          `$\\angle A = \\angle C = ${fmt(angA, 1)}^\\circ,\\ \\angle B = \\angle D = ${fmt(angB, 1)}^\\circ$`,
          `$AO = OC = ${fmt(dist(A, O))},\\ BO = OD = ${fmt(dist(B, O))}$`,
        ];
      },
    },
    quiz: [
      { q: 'In parallelogram $ABCD$, $\\angle A = 110^\\circ$. What is $\\angle B$?', options: ['$70^\\circ$', '$110^\\circ$', '$250^\\circ$', '$90^\\circ$'], answer: 0, explain: 'Consecutive angles of a parallelogram add to $180^\\circ$, and $180^\\circ - 110^\\circ = 70^\\circ$.' },
      { q: 'The diagonals of parallelogram $ABCD$ meet at $O$, and $BD = 14$. How long is $BO$?', options: ['7', '14', '28', '3.5'], answer: 0, explain: 'The diagonals bisect each other, so $BO = 14 \\div 2 = 7$.' },
      { q: 'Opposite sides of a parallelogram measure $2x + 1$ and $x + 6$. What is the length of those sides?', options: ['11', '5', '6', '13'], answer: 0, explain: 'Opposite sides are equal: $2x + 1 = x + 6$, so $x = 5$ and the length is $5 + 6 = 11$.' },
    ],
  },
  {
    id: 'area-by-shearing',
    title: 'Areas by Shearing',
    tutorial: `Slide the top of a parallelogram sideways while keeping its base and height, and its area stays the same. Think of a stack of thin strips: each strip shifts, none changes size. So the area equals that of a rectangle, $\\text{base} \\times \\text{height}$. A triangle is exactly half of a parallelogram: $$A = \\tfrac{1}{2}bh$$`,
    tryIt: 'Drag T sideways and watch the strips slide while the area holds still. Switch to the triangle and compare it with the dashed parallelogram.',
    viz: {
      view: { x: [-10, 10], y: [-2, 7] },
      params: {
        kind: { label: 'Shape', type: 'select', value: 'para', options: { para: 'Parallelogram', tri: 'Triangle' } },
        b: { label: 'Base $b$', min: 1, max: 6, step: 0.5, value: 5 },
      },
      points: {
        T: { x: 2, y: 4, color: 'red', labelDir: [12, -14], constrain: box(-6, 6, 1, 6) },
      },
      draw(g, s) {
        const { b, kind, T } = s;
        const h = T.y;
        const L = { x: -b / 2, y: 0 };
        const Rt = { x: b / 2, y: 0 };
        const n = 10;
        const edges = (y) => {
          const u = y / h;
          if (kind === 'para') return [L.x + T.x * u, Rt.x + T.x * u];
          return [lerp(L.x, T.x, u), lerp(Rt.x, T.x, u)];
        };
        g.grid({ step: 1 });
        if (kind === 'para') {
          g.rect(L.x, 0, b, h, { color: 'muted', width: 1.5, dash: true });
        } else {
          g.polygon([L, Rt, { x: T.x + b, y: h }, T], { color: 'muted', width: 1.5, dash: true });
        }
        for (let j = 0; j < n; j++) {
          const y0 = (j / n) * h;
          const y1 = ((j + 1) / n) * h;
          const [a0, b0] = edges(y0);
          const [a1, b1] = edges(y1);
          g.polygon([[a0, y0], [b0, y0], [b1, y1], [a1, y1]], { color: j % 2 ? 'blue' : 'teal', fill: true, fillAlpha: 0.32, width: 0.8 });
        }
        const shape = kind === 'para'
          ? [L, Rt, { x: T.x + b / 2, y: h }, { x: T.x - b / 2, y: h }]
          : [L, Rt, T];
        g.polygon(shape, { color: 'ink', width: 3 });
        g.text([0, -0.7], `b = ${fmt(b)}`, { color: 'ink', size: 15, bold: true, align: 'center', baseline: 'middle' });
        g.segment([T.x, 0], [T.x, h], { color: 'red', width: 1.5, dash: true });
        g.text([T.x, h / 2], `h = ${fmt(h)}`, { color: 'red', size: 15, bold: true, align: 'left', baseline: 'middle', dx: 8 });
      },
      readout(s) {
        const { b, kind, T } = s;
        const h = T.y;
        if (kind === 'para') {
          const A = polygonArea([{ x: -b / 2, y: 0 }, { x: b / 2, y: 0 }, { x: T.x + b / 2, y: h }, { x: T.x - b / 2, y: h }]);
          return [`$A = bh = ${fmt(b)} \\times ${fmt(h)} = ${fmt(b * h)}$`, `Measured area: $${fmt(A)}$`];
        }
        const A = polygonArea([{ x: -b / 2, y: 0 }, { x: b / 2, y: 0 }, T]);
        return [`$A = \\tfrac{1}{2}bh = \\tfrac{1}{2} \\times ${fmt(b)} \\times ${fmt(h)} = ${fmt((b * h) / 2)}$`, `Measured area: $${fmt(A)}$`];
      },
    },
    quiz: [
      { q: 'A parallelogram has base 8 and height 5. What is its area?', options: ['40', '13', '20', '26'], answer: 0, explain: 'Area is base times height: $8 \\times 5 = 40$.' },
      { q: 'A triangle has base 6 and height 7. What is its area?', options: ['21', '42', '13', '10.5'], answer: 0, explain: '$A = \\tfrac{1}{2} \\times 6 \\times 7 = 21$.' },
      { q: 'A parallelogram has sides 10 and 6. The height to the side of length 10 is 4. What is its area?', options: ['40', '60', '24', '32'], answer: 0, explain: 'Use the height, not the slanted side: $10 \\times 4 = 40$.' },
    ],
  },
  {
    id: 'trapezoid-area',
    title: 'The Area of a Trapezoid',
    tutorial: `A trapezoid has two parallel sides $a$ and $b$ and a height $h$. Rotate a copy half a turn about the midpoint of one leg and the two pieces form a parallelogram with base $a + b$. The trapezoid is half of it: $$A = \\tfrac{1}{2}(a + b)h$$`,
    tryIt: 'Press play to rotate the copy. It docks along the slanted leg and completes a parallelogram. Then drag D to change the height and shape.',
    viz: {
      view: { x: [-6.5, 8], y: [-6.5, 8] },
      params: {
        a: { label: 'Bottom $a$', min: 2, max: 5, step: 0.5, value: 5 },
        b: { label: 'Top $b$', min: 1, max: 3, step: 0.5, value: 2.5 },
        t: { label: 'Rotate copy', min: 0, max: 1, step: 0.01, value: 0.6, play: { speed: 0.3, loop: false } },
      },
      points: {
        D: { x: -3.5, y: 2, color: 'red', labelDir: [-14, -14], constrain: box(-4.2, -1.5, 0, 4) },
      },
      draw(g, s) {
        const A = { x: -5, y: -1.5 };
        const D = s.D;
        const B = { x: A.x + s.a, y: A.y };
        const C = { x: D.x + s.b, y: D.y };
        const M = mid(B, C);
        const h = D.y - A.y;
        const pts = [A, B, C, D];
        const phi = Math.PI * s.t;
        const copy = pts.map((p) => rotate(p, phi, M));
        g.grid({ step: 1 });
        g.polygon(copy, { color: 'teal', width: 2.5, fill: true, fillAlpha: 0.22, dash: true });
        g.polygon(pts, { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.28 });
        g.ticks(B, M, 1, { color: 'purple' });
        g.ticks(M, C, 1, { color: 'purple' });
        g.point(M, { color: 'purple', size: 5, label: 'M', labelDir: [10, 14] });
        g.text(mid(A, B), `a = ${fmt(s.a)}`, { color: 'blue', size: 14, bold: true, align: 'center', dy: 18 });
        g.text(mid(D, C), `b = ${fmt(s.b)}`, { color: 'red', size: 14, bold: true, align: 'center', dy: -12 });
        g.segment([D.x, D.y], [D.x, A.y], { color: 'muted', width: 1.2, dash: true });
        g.text([D.x, A.y + h / 2], `h = ${fmt(h)}`, { color: 'muted', size: 14, bold: true, dx: -8, align: 'right', baseline: 'middle' });
        if (s.t > 0.98) g.text([0.5, -5.2], `Parallelogram with base a + b = ${fmt(s.a + s.b)}`, { color: 'teal', size: 14, bold: true, align: 'center' });
      },
      readout(s) {
        const A = { x: -5, y: -1.5 };
        const h = s.D.y - A.y;
        const measured = polygonArea([A, { x: A.x + s.a, y: A.y }, { x: s.D.x + s.b, y: s.D.y }, s.D]);
        return [
          `$A = \\tfrac{1}{2}(${fmt(s.a)} + ${fmt(s.b)}) \\times ${fmt(h)} = ${fmt(((s.a + s.b) * h) / 2)}$`,
          `Measured area: $${fmt(measured)}$`,
          `Whole parallelogram: $${fmt((s.a + s.b) * h)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A trapezoid has parallel sides 4 and 10 and height 6. What is its area?', options: ['42', '84', '60', '20'], answer: 0, explain: '$A = \\tfrac{1}{2}(4 + 10) \\times 6 = 7 \\times 6 = 42$.' },
      { q: 'A trapezoid has area 60, height 5 and one parallel side 9. What is the other parallel side?', options: ['15', '24', '3', '9'], answer: 0, explain: '$60 = \\tfrac{1}{2}(9 + x) \\times 5$ gives $9 + x = 24$, so $x = 15$.' },
      { q: 'The parallel sides of a trapezoid are 7 and 13. What is their average, the length of the segment joining the midpoints of the legs?', options: ['10', '20', '6', '3'], answer: 0, explain: 'That midline is the average of the bases: $(7 + 13) \\div 2 = 10$.' },
    ],
  },
  {
    id: 'polygon-angle-sum',
    title: 'The Polygon Angle Sum',
    tutorial: `Pick one vertex of a convex polygon with $n$ sides and draw every diagonal from it. This cuts the polygon into $n - 2$ triangles, each holding $180^\\circ$: $$S = (n - 2) \\times 180^\\circ$$ The sum depends only on the number of sides, not on the shape.`,
    tryIt: 'Add sides and step the triangle count up to fill the polygon. Then drag any vertex along the circle. The total does not change.',
    viz: {
      view: { x: [-7, 7], y: [-6, 6] },
      params: {
        n: { label: 'Sides $n$', min: 3, max: 10, step: 1, value: 6 },
        k: { label: 'Triangles', min: 0, max: 8, step: 1, value: 4 },
      },
      init(s) {
        s.off = new Array(10).fill(0);
        s.grab = -1;
      },
      onDrag(s, p, phase) {
        const angles = vertexAngles(s);
        if (phase === 'start') {
          s.grab = -1;
          let best = 1.1;
          angles.forEach((a, i) => {
            const d = dist(polar(R, a * DEG), p);
            if (d < best) { best = d; s.grab = i; }
          });
        } else if (phase === 'move' && s.grab >= 0 && s.grab < Math.round(s.n)) {
          const step = 360 / Math.round(s.n);
          const base = 90 + s.grab * step;
          let a = Math.atan2(p.y, p.x) / DEG;
          while (a - base > 180) a -= 360;
          while (a - base < -180) a += 360;
          s.off[s.grab] = clamp(a - base, -step * 0.35, step * 0.35);
        } else if (phase === 'end') {
          s.grab = -1;
        }
      },
      draw(g, s) {
        const n = Math.round(s.n);
        const k = Math.min(Math.round(s.k), n - 2);
        const angles = vertexAngles(s);
        const V = angles.map((a) => polar(R, a * DEG));
        g.circle([0, 0], R, { color: 'faint', width: 1, dash: true });
        const colors = ['blue', 'green', 'orange', 'purple', 'teal', 'pink', 'gold', 'red'];
        for (let i = 0; i < n - 2; i++) {
          const tri = [V[0], V[i + 1], V[i + 2]];
          if (i < k) g.polygon(tri, { color: colors[i % colors.length], fill: true, fillAlpha: 0.32, width: 1.2 });
          else g.polygon(tri, { color: 'faint', width: 1, dash: true });
        }
        g.polygon(V, { color: 'ink', width: 3 });
        V.forEach((v, i) => {
          const prev = V[(i + n - 1) % n];
          const next = V[(i + 1) % n];
          const deg = Math.round(angleAt(prev, v, next) / DEG);
          if (n <= 8) {
            const inward = unit({ x: -v.x, y: -v.y });
            g.text(add(v, scale(inward, 0.95)), `${deg}°`, { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          }
          g.point(v, { color: i === 0 ? 'red' : 'ink', size: i === 0 ? 7 : 5.5 });
        });
      },
      readout(s) {
        const n = Math.round(s.n);
        const k = Math.min(Math.round(s.k), n - 2);
        const angles = vertexAngles(s);
        const V = angles.map((a) => polar(R, a * DEG));
        let sum = 0;
        for (let i = 0; i < n; i++) sum += angleAt(V[(i + n - 1) % n], V[i], V[(i + 1) % n]);
        return [
          `$${k}$ of $${n - 2}$ triangles shaded: $${k} \\times 180^\\circ = ${k * 180}^\\circ$`,
          `Interior angles add to $${fmt(sum / DEG, 1)}^\\circ$`,
          `$(n - 2) \\times 180^\\circ = ${(n - 2) * 180}^\\circ$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the sum of the interior angles of a hexagon?', options: ['$720^\\circ$', '$1080^\\circ$', '$360^\\circ$', '$540^\\circ$'], answer: 0, explain: '$(6 - 2) \\times 180^\\circ = 720^\\circ$.' },
      { q: 'A quadrilateral has angles $80^\\circ$, $95^\\circ$ and $100^\\circ$. What is the fourth?', options: ['$85^\\circ$', '$95^\\circ$', '$265^\\circ$', '$180^\\circ$'], answer: 0, explain: 'The angles add to $360^\\circ$, so the fourth is $360^\\circ - 275^\\circ = 85^\\circ$.' },
      { q: 'A polygon has interior angles adding to $1440^\\circ$. How many sides does it have?', options: ['10', '8', '12', '9'], answer: 0, explain: '$(n - 2) \\times 180 = 1440$ gives $n - 2 = 8$, so $n = 10$.' },
    ],
  },
  {
    id: 'regular-polygons',
    title: 'Regular Polygons',
    tutorial: `A **regular polygon** has all sides and all angles equal. Walk around it and you turn the same amount at every corner. Those turns are the **exterior angles**, and one lap makes a full turn, so each is $360^\\circ \\div n$: $$\\text{interior} = 180^\\circ - \\frac{360^\\circ}{n}$$`,
    tryIt: 'Press play to walk the arrow around the polygon. The pie collects each turn, and after one lap it is full. Change n and repeat.',
    viz: {
      view: { x: [-9.5, 9.5], y: [-6.2, 6.2] },
      params: {
        n: { label: 'Sides $n$', min: 3, max: 12, step: 1, value: 5 },
        t: { label: 'Walk', min: 0, max: 1, step: 0.005, value: 0.45, play: { speed: 0.12, loop: true }, format: (v) => `${Math.round(v * 100)}%` },
      },
      draw(g, s) {
        const n = Math.round(s.n);
        const center = { x: -3, y: 0 };
        const R5 = 5.2;
        const step = (2 * Math.PI) / n;
        const start = -Math.PI / 2 - step / 2;
        const V = [];
        for (let i = 0; i <= n; i++) V.push(polar(R5, start + i * step, center));
        const p = Math.min(s.t * n, n);
        const i = Math.min(Math.floor(p + 1e-9), n - 1);
        const f = p - i;
        const pos = { x: lerp(V[i].x, V[i + 1].x, f), y: lerp(V[i].y, V[i + 1].y, f) };
        const turns = Math.min(n, Math.floor(p + 1e-9));
        g.polygon(V.slice(0, n), { color: 'ink', width: 2.5, fill: 'gold', fillAlpha: 0.15 });
        g.polyline([...V.slice(0, i + 1), pos], { color: 'orange', width: 4 });
        const ext = (2 * Math.PI) / n;
        // Exterior wedges at the corners already passed.
        for (let j = 1; j <= turns; j++) {
          const v = V[j % n];
          const inDir = Math.atan2(V[j].y - V[j - 1].y, V[j].x - V[j - 1].x);
          g.sector(v, 0.8, inDir, inDir + ext, { color: 'red', fill: true, fillAlpha: 0.45, stroke: false });
          g.segment(v, polar(1.1, inDir, v), { color: 'red', width: 1.5, dash: true });
        }
        const heading = Math.atan2(V[1].y - V[0].y, V[1].x - V[0].x) + turns * ext;
        g.arrow(pos, polar(1.3, heading, pos), { color: 'blue', width: 3.5 });
        g.point(pos, { color: 'blue', size: 5 });
        // Pie that collects the turns.
        const pieC = { x: 6.6, y: 0 };
        g.circle(pieC, 2.3, { color: 'faint', width: 1.5 });
        for (let j = 0; j < turns; j++) {
          g.sector(pieC, 2.3, j * ext, (j + 1) * ext, { color: j % 2 ? 'orange' : 'red', fill: true, fillAlpha: 0.55, stroke: true, width: 1 });
        }
        g.text([pieC.x, pieC.y + 3], 'Total turn', { color: 'muted', size: 13, align: 'center', baseline: 'middle' });
        g.text([pieC.x, pieC.y - 3], `${fmt((turns * 360) / n, 1)}°`, { color: 'red', size: 18, bold: true, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const n = Math.round(s.n);
        const ext = 360 / n;
        const turns = Math.min(n, Math.floor(s.t * n + 1e-9));
        return [
          `Exterior angle: $360^\\circ \\div ${n} = ${fmt(ext)}^\\circ$`,
          `Interior angle: $${fmt(180 - ext)}^\\circ$`,
          `Corners turned: $${turns}$, total turn $${fmt(turns * ext, 1)}^\\circ$`,
          `Interior sum: $${(n - 2) * 180}^\\circ$`,
        ];
      },
    },
    quiz: [
      { q: 'What is each interior angle of a regular hexagon?', options: ['$120^\\circ$', '$60^\\circ$', '$108^\\circ$', '$720^\\circ$'], answer: 0, explain: 'Each exterior angle is $360^\\circ \\div 6 = 60^\\circ$, so each interior angle is $180^\\circ - 60^\\circ = 120^\\circ$.' },
      { q: 'What is each exterior angle of a regular octagon?', options: ['$45^\\circ$', '$135^\\circ$', '$60^\\circ$', '$360^\\circ$'], answer: 0, explain: '$360^\\circ \\div 8 = 45^\\circ$.' },
      { q: 'Each interior angle of a regular polygon is $150^\\circ$. How many sides does it have?', options: ['12', '15', '10', '30'], answer: 0, explain: 'Each exterior angle is $180^\\circ - 150^\\circ = 30^\\circ$, and $360^\\circ \\div 30^\\circ = 12$.' },
    ],
  },
];
