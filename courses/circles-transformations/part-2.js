import { dist, mid, along, angleAt, DEG, TAU, fmt, polar, clamp, unit, perp, dot, add, sub, scale, polygonArea, project, circumcenter } from '../../src/viz/mathutil.js';

const mod = (a, m = TAU) => ((a % m) + m) % m;
const angOf = (p, c = [0, 0]) => {
  const q = Array.isArray(p) ? { x: p[0], y: p[1] } : p;
  const [cx, cy] = Array.isArray(c) ? c : [c.x, c.y];
  return Math.atan2(q.y - cy, q.x - cx);
};
const onCircle = (r, c = [0, 0]) => (p) => polar(r, Math.round(angOf(p, c) / DEG) * DEG, c);

// A handle that refuses to move when the triangle would stop being valid.
const keepTri = (ok) => (key) => (p, s) => {
  const t = { A: s.A, B: s.B, C: s.C, [key]: p };
  return ok(t) ? [p.x, p.y] : [s[key].x, s[key].y];
};

const triAngles = (A, B, C) => [angleAt(B, A, C), angleAt(A, B, C), angleAt(A, C, B)];
const orthocenter = (A, B, C, O) => ({ x: A.x + B.x + C.x - 2 * O.x, y: A.y + B.y + C.y - 2 * O.y });

// Intersections of two circles, or null when they do not meet.
function meetCircles(c1, r1, c2, r2) {
  const d = dist(c1, c2);
  if (d < 1e-9 || d > r1 + r2 || d < Math.abs(r1 - r2)) return null;
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const u = unit(sub(c2, c1));
  const m = add(c1, scale(u, a));
  const n = perp(u);
  return [add(m, scale(n, h)), add(m, scale(n, -h))];
}

const circFits = (t, bx, by) => {
  if (polygonArea([t.A, t.B, t.C]) < 1) return false;
  const O = circumcenter(t.A, t.B, t.C);
  if (!O) return false;
  const R = dist(O, t.A);
  return Math.abs(O.x) + R <= bx && Math.abs(O.y) + R <= by;
};

const centersFit = (t, bx, by) => {
  if (polygonArea([t.A, t.B, t.C]) < 1.5) return false;
  const O = circumcenter(t.A, t.B, t.C);
  if (!O) return false;
  const H = orthocenter(t.A, t.B, t.C, O);
  return Math.abs(O.x) <= bx && Math.abs(O.y) <= by && Math.abs(H.x) <= bx && Math.abs(H.y) <= by;
};

const circleKeep = keepTri((t) => circFits(t, 9.6, 6.4));
const inKeep = keepTri((t) => polygonArea([t.A, t.B, t.C]) >= 1);
const eulerKeep = keepTri((t) => centersFit(t, 9.5, 6.2));
const nineKeep = keepTri((t) => circFits(t, 10.5, 6.9) && centersFit(t, 10.5, 6.9));

export default [
  {
    id: 'tangent-tangent-lengths',
    title: 'Two Tangents from One Point',
    tutorial: `From an outside point $P$ you can draw exactly two tangents to a circle, and they have equal length. Join $O$ to $P$ and to the touching points. Two right triangles appear with the same hypotenuse and equal radii, so they are congruent and the tangents match.`,
    tryIt: 'Drag P around and change the radius. The two tangent lengths stay equal, and the angles at O and P always add to 180°.',
    viz: {
      view: { x: [-8, 8.4], y: [-5.4, 5.4] },
      params: {
        r: { label: 'Radius $r$', min: 1.5, max: 3, step: 0.1, value: 2.8 },
        show: { label: 'Shade the congruent triangles', type: 'toggle', value: false },
      },
      points: {
        P: {
          x: 5.2, y: 1.8, color: 'red', labelDir: [12, -12],
          constrain: (p) => {
            const c = [-2.6, 0];
            if (dist(p, c) < 3.6) return polar(3.6, angOf(p, c), c);
            return [clamp(p.x, -8, 8), clamp(p.y, -5, 5)];
          },
        },
      },
      draw(g, s) {
        const c = [-2.6, 0];
        const r = s.r;
        const d = dist(c, s.P);
        const phi = angOf(s.P, c);
        const half = Math.acos(r / d);
        const A = polar(r, phi + half, c);
        const B = polar(r, phi - half, c);
        g.circle(c, r, { color: 'muted', width: 2 });
        if (s.show) {
          g.polygon([c, A, s.P], { color: 'blue', fill: true, stroke: false, fillAlpha: 0.22 });
          g.polygon([c, B, s.P], { color: 'orange', fill: true, stroke: false, fillAlpha: 0.22 });
          g.segment(c, s.P, { color: 'ink', width: 2, dash: true });
        }
        g.segment(s.P, A, { color: 'blue', width: 3 });
        g.segment(s.P, B, { color: 'blue', width: 3 });
        g.ticks(s.P, A, 2, { color: 'blue' });
        g.ticks(s.P, B, 2, { color: 'blue' });
        g.segment(c, A, { color: 'ink', width: 2.5 });
        g.segment(c, B, { color: 'ink', width: 2.5 });
        g.ticks(c, A, 1, { color: 'ink' });
        g.ticks(c, B, 1, { color: 'ink' });
        g.rightAngle(c, A, s.P, { color: 'green', size: 13 });
        g.rightAngle(c, B, s.P, { color: 'green', size: 13 });
        g.point(c, { label: 'O', labelDir: [-16, 12] });
        g.point(A, { color: 'blue', label: 'A', labelDir: [-4, -14] });
        g.point(B, { color: 'blue', label: 'B', labelDir: [-4, 18] });
      },
      readout(s) {
        const c = [-2.6, 0];
        const r = s.r;
        const d = dist(c, s.P);
        const atP = (2 * Math.asin(r / d)) / DEG;
        const atO = (2 * Math.acos(r / d)) / DEG;
        const t = Math.sqrt(d * d - r * r);
        return [
          `$PA = PB = ${fmt(t)}$`,
          `$\\sqrt{OP^2 - r^2} = ${fmt(t)}$`,
          `$\\angle AOB + \\angle APB = ${fmt(atO, 1)}^\\circ + ${fmt(atP, 1)}^\\circ = 180^\\circ$`,
        ];
      },
    },
    quiz: [
      { q: 'Tangents from $P$ touch a circle at $A$ and $B$, with $PA = 9$. What is $PB$?', options: ['9', '18', '4.5', '81'], answer: 0, explain: 'Two tangents from the same point are equal, so $PB = 9$.' },
      { q: 'A circle has radius 5 and $P$ is 13 from the center. How long is each tangent from $P$?', options: ['12', '8', '18', '$\\sqrt{194}$'], answer: 0, explain: '$\\sqrt{13^2 - 5^2} = \\sqrt{144} = 12$.' },
      { q: 'Tangents from $P$ touch the circle at $A$ and $B$, with $\\angle APB = 50^\\circ$. What is $\\angle AOB$?', options: ['$130^\\circ$', '$50^\\circ$', '$100^\\circ$', '$25^\\circ$'], answer: 0, explain: 'Quadrilateral $OAPB$ has two right angles, so $\\angle AOB = 360^\\circ - 90^\\circ - 90^\\circ - 50^\\circ = 130^\\circ$.' },
    ],
  },
  {
    id: 'chord-properties',
    title: 'Chord Properties',
    tutorial: `The perpendicular from the center to a chord cuts the chord in half, because it splits the isosceles triangle $OAB$ into two mirror images. Chords of equal length sit at equal distance from the center. With half-chord $h$ and distance $d$: $$h^2 + d^2 = r^2$$`,
    tryIt: 'Drag A and B and watch the perpendicular land on the midpoint. Rotate the copy: same length, same distance from O.',
    viz: {
      view: { x: [-7, 7], y: [-5.4, 5.4] },
      params: {
        rot: { label: 'Rotate copy', min: 0, max: 359, step: 1, value: 145, format: (v) => `${v}°` },
      },
      points: {
        A: { ...polar(4, 18 * DEG), color: 'blue', constrain: onCircle(4) },
        B: { ...polar(4, 78 * DEG), color: 'blue', constrain: onCircle(4) },
      },
      draw(g, s) {
        const O = [0, 0];
        const M = mid(s.A, s.B);
        const ab = sub(s.B, s.A);
        const rot = s.rot * DEG;
        const A2 = polar(4, angOf(s.A) + rot);
        const B2 = polar(4, angOf(s.B) + rot);
        const M2 = mid(A2, B2);
        g.circle(O, 4, { color: 'muted', width: 2 });
        g.line(M, add(M, perp(ab)), { color: 'green', width: 1.5, dash: true, alpha: 0.7 });
        g.segment(s.A, s.B, { color: 'blue', width: 3 });
        g.segment(O, s.A, { color: 'ink', width: 2 });
        g.segment(O, M, { color: 'red', width: 3 });
        g.ticks(s.A, M, 2, { color: 'blue' });
        g.ticks(M, s.B, 2, { color: 'blue' });
        g.rightAngle(O, M, s.A, { color: 'red', size: 12 });
        g.point(M, { color: 'red', label: 'M', labelDir: [10, 16] });
        g.segment(A2, B2, { color: 'teal', width: 3 });
        g.segment(O, M2, { color: 'teal', width: 2, dash: true });
        g.rightAngle(O, M2, A2, { color: 'teal', size: 10 });
        g.point(M2, { color: 'teal' });
        g.point(O, { label: 'O', labelDir: [-16, 14] });
      },
      readout(s) {
        const M = mid(s.A, s.B);
        const d = dist([0, 0], M);
        const h = dist(s.A, M);
        return [
          `$AM = MB = ${fmt(h)}$`,
          `$OM = ${fmt(d)}$, and the copy is also $${fmt(d)}$ from $O$`,
          `$h^2 + d^2 = ${fmt(h * h + d * d, 1)} = r^2$`,
        ];
      },
    },
    quiz: [
      { q: 'A circle has radius 13 and a chord of length 24. How far is the chord from the center?', options: ['5', '11', '12', '$\\sqrt{313}$'], answer: 0, explain: 'The half-chord is 12, so $d = \\sqrt{13^2 - 12^2} = \\sqrt{25} = 5$.' },
      { q: 'A chord lies 6 from the center of a circle of radius 10. How long is the chord?', options: ['16', '8', '12', '$2\\sqrt{136}$'], answer: 0, explain: 'The half-chord is $\\sqrt{100 - 36} = 8$, so the whole chord is 16.' },
      { q: 'The perpendicular bisector of a chord always passes through which point?', options: ['The center of the circle', 'The endpoint of the chord', 'The midpoint of the arc only when the chord is a diameter', 'No fixed point'], answer: 0, explain: 'The center is equally far from both endpoints, so it lies on the perpendicular bisector of the chord.' },
    ],
  },
  {
    id: 'power-of-a-point',
    title: 'Intersecting Chords and Power of a Point',
    tutorial: `Through a point $P$, draw any line that meets a circle at $A$ and $B$. The product $PA \\cdot PB$ stays the same for every line through $P$. That constant is the **power of the point**, and it depends only on how far $P$ is from the center: $$PA \\cdot PB = |OP^2 - r^2|$$`,
    tryIt: 'Drag A and C to swing the two lines: the rectangles change shape but keep the same area. Then drag P outside the circle.',
    viz: {
      view: { x: [-8.6, 10], y: [-5.6, 5.6] },
      params: {
        tan: { label: 'Show tangent', type: 'toggle', value: false, visible: (s) => dist(s.P, [-3, 0]) > 3.4 + 1e-6 },
      },
      points: {
        P: { x: -1.6, y: 0.8, color: 'red', constrain: (p) => [clamp(p.x, -8, 3.8), clamp(p.y, -5, 5)] },
        A: { ...polar(3.4, 25 * DEG, [-3, 0]), color: 'blue', constrain: onCircle(3.4, [-3, 0]) },
        C: { ...polar(3.4, 125 * DEG, [-3, 0]), color: 'green', constrain: onCircle(3.4, [-3, 0]) },
      },
      draw(g, s) {
        const c = [-3, 0];
        const r = 3.4;
        const second = (H) => {
          const u = unit(sub(s.P, H));
          return add(H, scale(u, -2 * dot(sub(H, c), u)));
        };
        const B = second(s.A);
        const D = second(s.C);
        g.circle(c, r, { color: 'muted', width: 2 });
        g.segment(s.P, s.A, { color: 'blue', width: 2.5 });
        g.segment(s.P, B, { color: 'blue', width: 2.5 });
        g.segment(s.A, B, { color: 'blue', width: 2.5 });
        g.segment(s.P, s.C, { color: 'green', width: 2.5 });
        g.segment(s.P, D, { color: 'green', width: 2.5 });
        g.segment(s.C, D, { color: 'green', width: 2.5 });
        g.point(B, { color: 'blue', label: 'B' });
        g.point(D, { color: 'green', label: 'D' });
        g.point(c, { label: 'O', color: 'muted', labelDir: [-16, 14] });
        const outside = dist(s.P, c) > r + 1e-6;
        if (outside && s.tan) {
          const d = dist(s.P, c);
          const T = polar(r, angOf(s.P, c) + Math.acos(r / d), c);
          g.segment(s.P, T, { color: 'orange', width: 3 });
          g.rightAngle(c, T, s.P, { color: 'orange', size: 12 });
          g.point(T, { color: 'orange', label: 'T' });
        }
        const longest = Math.max(dist(s.P, s.A), dist(s.P, B), dist(s.P, s.C), dist(s.P, D), 1);
        const k = Math.min(0.75, 3.6 / longest);
        const w1 = dist(s.P, s.A) * k;
        const h1 = dist(s.P, B) * k;
        const w2 = dist(s.P, s.C) * k;
        const h2 = dist(s.P, D) * k;
        g.rect(5.6, 0.8, w1, h1, { color: 'blue', fill: true, fillAlpha: 0.3, width: 2 });
        g.rect(5.6, -0.8 - h2, w2, h2, { color: 'green', fill: true, fillAlpha: 0.3, width: 2 });
        g.text([5.6, 0.4], `PA·PB = ${fmt(dist(s.P, s.A) * dist(s.P, B))}`, { color: 'blue', size: 14, bold: true, baseline: 'middle' });
        g.text([5.6, -0.4], `PC·PD = ${fmt(dist(s.P, s.C) * dist(s.P, D))}`, { color: 'green', size: 14, bold: true, baseline: 'middle' });
      },
      readout(s) {
        const c = [-3, 0];
        const r = 3.4;
        const second = (H) => {
          const u = unit(sub(s.P, H));
          return add(H, scale(u, -2 * dot(sub(H, c), u)));
        };
        const op = dist(s.P, c);
        const pa = dist(s.P, s.A) * dist(s.P, second(s.A));
        const pc = dist(s.P, s.C) * dist(s.P, second(s.C));
        const pw = Math.abs(op * op - r * r);
        const lines = [
          `$PA \\cdot PB = ${fmt(pa)}$`,
          `$PC \\cdot PD = ${fmt(pc)}$`,
          `$|OP^2 - r^2| = ${fmt(pw)}$`,
        ];
        if (op > r + 1e-6 && s.tan) lines.push(`$PT^2 = ${fmt(pw)}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'Two chords cross at $P$. On one, $PA = 3$ and $PB = 8$. On the other, $PC = 4$. What is $PD$?', options: ['6', '7', '$\\frac{3}{2}$', '11'], answer: 0, explain: '$PA \\cdot PB = PC \\cdot PD$ gives $24 = 4 \\cdot PD$, so $PD = 6$.' },
      { q: 'From outside point $P$, a secant meets a circle at distances 4 and 9 from $P$. How long is a tangent from $P$?', options: ['6', '13', '$\\frac{13}{2}$', '5'], answer: 0, explain: 'The tangent satisfies $PT^2 = 4 \\cdot 9 = 36$, so $PT = 6$.' },
      { q: 'A point is 10 from the center of a circle of radius 6. What is its power?', options: ['64', '4', '16', '136'], answer: 0, explain: 'The power is $OP^2 - r^2 = 100 - 36 = 64$.' },
    ],
  },
  {
    id: 'circumcircle',
    title: 'The Circumcircle',
    tutorial: `Every point on the perpendicular bisector of $AB$ is equally far from $A$ and $B$. Two bisectors meet at a point $O$ equally far from all three vertices, so the third bisector passes through $O$ too. The circle centered at $O$ through the vertices is the **circumcircle**.`,
    tryIt: 'Step from one bisector to all three. Then drag C until the triangle is obtuse and watch O leave the triangle.',
    viz: {
      view: { x: [-10, 10], y: [-6.6, 6.6] },
      params: {
        stage: { label: 'Build', type: 'select', value: 'three', options: { one: 'One bisector', two: 'Two bisectors', three: 'All three and circle' } },
      },
      points: {
        A: { x: -4, y: -2.5, color: 'blue', labelDir: [-14, 14], snap: 0.5, constrain: circleKeep('A') },
        B: { x: 4, y: -2.5, color: 'blue', labelDir: [12, 14], snap: 0.5, constrain: circleKeep('B') },
        C: { x: 1, y: 3, color: 'blue', labelDir: [10, -14], snap: 0.5, constrain: circleKeep('C') },
      },
      draw(g, s) {
        const O = circumcenter(s.A, s.B, s.C);
        g.polygon([s.A, s.B, s.C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.12 });
        const bis = (P, Q, color) => {
          const M = mid(P, Q);
          g.line(M, add(M, perp(sub(Q, P))), { color, width: 2 });
          g.rightAngle(P, M, O ?? add(M, perp(sub(Q, P))), { color, size: 10 });
          g.point(M, { color, size: 3.5 });
        };
        bis(s.A, s.B, 'red');
        if (s.stage !== 'one') bis(s.B, s.C, 'green');
        if (s.stage === 'three') bis(s.A, s.C, 'purple');
        if (!O) return;
        if (s.stage === 'one') {
          g.segment(O, s.A, { color: 'red', width: 1.5, dash: true });
          g.segment(O, s.B, { color: 'red', width: 1.5, dash: true });
          g.ticks(O, s.A, 1, { color: 'red' });
          g.ticks(O, s.B, 1, { color: 'red' });
        } else {
          g.segment(O, s.A, { color: 'teal', width: 1.5 });
          g.segment(O, s.B, { color: 'teal', width: 1.5 });
          g.segment(O, s.C, { color: 'teal', width: 1.5 });
          g.ticks(O, s.A, 1, { color: 'teal' });
          g.ticks(O, s.B, 1, { color: 'teal' });
          g.ticks(O, s.C, 1, { color: 'teal' });
        }
        if (s.stage === 'three') g.circle(O, dist(O, s.A), { color: 'teal', width: 2.5 });
        g.point(O, { color: 'teal', label: 'O', labelDir: [10, 18] });
      },
      readout(s) {
        const O = circumcenter(s.A, s.B, s.C);
        if (!O) return ['The points are in a line.'];
        const lines = [`$OA = ${fmt(dist(O, s.A))}$, $OB = ${fmt(dist(O, s.B))}$`];
        if (s.stage !== 'one') lines.push(`$OC = ${fmt(dist(O, s.C))}$, so $R = ${fmt(dist(O, s.A))}$`);
        const biggest = Math.max(...triAngles(s.A, s.B, s.C)) / DEG;
        const kind = Math.abs(biggest - 90) < 0.5 ? 'Right triangle: $O$ is on the hypotenuse.' : biggest > 90 ? 'Obtuse triangle: $O$ is outside.' : 'Acute triangle: $O$ is inside.';
        lines.push(kind);
        return lines;
      },
    },
    quiz: [
      { q: 'The circumcenter of a triangle is where which lines meet?', options: ['The perpendicular bisectors of the sides', 'The angle bisectors', 'The medians', 'The altitudes'], answer: 0, explain: 'Each perpendicular bisector holds the points equally far from two vertices, so their meeting point is equally far from all three.' },
      { q: 'A right triangle has hypotenuse 26. What is the radius of its circumcircle?', options: ['13', '26', '$\\frac{13}{2}$', '10'], answer: 0, explain: 'The hypotenuse of a right triangle is a diameter of the circumcircle, so $R = 26 \\div 2 = 13$.' },
      { q: 'Where is the circumcenter of an obtuse triangle?', options: ['Outside the triangle', 'Inside the triangle', 'On the longest side', 'At the obtuse vertex'], answer: 0, explain: 'Only a right triangle has it on a side, on the hypotenuse. An acute triangle has it inside, and an obtuse triangle has it outside.' },
    ],
  },
  {
    id: 'incircle',
    title: 'The Incircle',
    tutorial: `Points on an angle bisector are equally far from the two sides of the angle. The three bisectors meet at the **incenter** $I$, which is equally far from all three sides. The circle centered at $I$ touching every side is the **incircle**, and with semiperimeter $s$ its radius satisfies: $$\\text{Area} = r \\cdot s$$`,
    tryIt: 'Drag the vertices and switch the view. In the split view, three triangles with height r add up to the whole area.',
    viz: {
      view: { x: [-8, 8], y: [-5.4, 5.4] },
      params: {
        mode: { label: 'View', type: 'select', value: 'bis', options: { bis: 'Angle bisectors', split: 'Split into three triangles', tan: 'Equal tangents' } },
      },
      points: {
        A: { x: -5, y: -3, color: 'blue', labelDir: [-14, 14], snap: 0.5, constrain: inKeep('A') },
        B: { x: 5, y: -3, color: 'blue', labelDir: [12, 14], snap: 0.5, constrain: inKeep('B') },
        C: { x: 0.5, y: 3.5, color: 'blue', labelDir: [10, -14], snap: 0.5, constrain: inKeep('C') },
      },
      draw(g, s) {
        const a = dist(s.B, s.C);
        const b = dist(s.A, s.C);
        const c = dist(s.A, s.B);
        const p = a + b + c || 1;
        const I = { x: (a * s.A.x + b * s.B.x + c * s.C.x) / p, y: (a * s.A.y + b * s.B.y + c * s.C.y) / p };
        const area = polygonArea([s.A, s.B, s.C]);
        const r = (2 * area) / p;
        const D = project(I, s.B, s.C);
        const E = project(I, s.C, s.A);
        const F = project(I, s.A, s.B);
        if (s.mode === 'split') {
          g.polygon([I, s.A, s.B], { color: 'blue', fill: true, stroke: false, fillAlpha: 0.28 });
          g.polygon([I, s.B, s.C], { color: 'orange', fill: true, stroke: false, fillAlpha: 0.28 });
          g.polygon([I, s.C, s.A], { color: 'purple', fill: true, stroke: false, fillAlpha: 0.28 });
        }
        g.polygon([s.A, s.B, s.C], { color: 'ink', width: 3 });
        if (s.mode === 'bis') {
          g.segment(s.A, I, { color: 'red', width: 1.8 });
          g.segment(s.B, I, { color: 'red', width: 1.8 });
          g.segment(s.C, I, { color: 'red', width: 1.8 });
        }
        if (s.mode === 'tan') {
          g.segment(s.A, E, { color: 'blue', width: 4 });
          g.segment(s.A, F, { color: 'blue', width: 4 });
          g.segment(s.B, F, { color: 'orange', width: 4 });
          g.segment(s.B, D, { color: 'orange', width: 4 });
          g.segment(s.C, D, { color: 'green', width: 4 });
          g.segment(s.C, E, { color: 'green', width: 4 });
          g.text(mid(s.A, F), fmt((b + c - a) / 2), { color: 'blue', dy: 16, align: 'center', size: 14, bold: true });
          g.text(mid(s.B, F), fmt((a + c - b) / 2), { color: 'orange', dy: 16, align: 'center', size: 14, bold: true });
          g.text(mid(s.C, D), fmt((a + b - c) / 2), { color: 'green', dx: 22, align: 'center', size: 14, bold: true });
        }
        g.circle(I, r, { color: 'teal', width: 2.5 });
        g.segment(I, D, { color: 'teal', width: 1.6, dash: true });
        g.segment(I, E, { color: 'teal', width: 1.6, dash: true });
        g.segment(I, F, { color: 'teal', width: 1.6, dash: true });
        g.rightAngle(I, F, s.A, { color: 'teal', size: 10 });
        g.point(D, { color: 'teal', size: 3.5 });
        g.point(E, { color: 'teal', size: 3.5 });
        g.point(F, { color: 'teal', size: 3.5 });
        g.point(I, { color: 'teal', label: 'I', labelDir: [10, -10] });
      },
      readout(s) {
        const a = dist(s.B, s.C);
        const b = dist(s.A, s.C);
        const c = dist(s.A, s.B);
        const p = (a + b + c) / 2 || 1;
        const area = polygonArea([s.A, s.B, s.C]);
        const r = area / p;
        if (s.mode === 'tan') return [`$r = ${fmt(r)}$`, `Tangent pieces from each vertex: $${fmt(p - a)}$, $${fmt(p - b)}$, $${fmt(p - c)}$`];
        if (s.mode === 'split') return [`$r = ${fmt(r)}$, $s = ${fmt(p)}$`, `$\\tfrac12 r(a + b + c) = ${fmt(r * p)}$`, `Area $= ${fmt(area)}$`];
        return [`$r = ${fmt(r)}$`, `Area $= ${fmt(area)}$, $s = ${fmt(p)}$`, `$r \\cdot s = ${fmt(r * p)}$`];
      },
    },
    quiz: [
      { q: 'The incenter of a triangle is where which lines meet?', options: ['The angle bisectors', 'The perpendicular bisectors of the sides', 'The medians', 'The altitudes'], answer: 0, explain: 'Each angle bisector holds the points equally far from two sides, so their meeting point is equally far from all three.' },
      { q: 'A right triangle has sides 3, 4, 5. What is the radius of its incircle?', options: ['1', '2', '$\\frac{5}{2}$', '$\\frac{1}{2}$'], answer: 0, explain: 'Area is $6$ and $s = 6$, so $r = \\text{Area}/s = 6/6 = 1$.' },
      { q: 'A triangle has area 30 and perimeter 30. What is its inradius?', options: ['2', '1', '30', '4'], answer: 0, explain: 'The semiperimeter is $s = 15$, so $r = 30/15 = 2$.' },
    ],
  },
  {
    id: 'euler-line',
    title: 'The Euler Line',
    tutorial: `Every triangle has three classic centers: the circumcenter $O$, the centroid $G$ and the orthocenter $H$. Euler found that they always lie on one straight line, and that $G$ always cuts $OH$ in the same ratio: $$HG = 2 \\cdot GO$$ The incenter generally does not lie on this line.`,
    tryIt: 'Pick which family of lines to show, then drag the vertices. The ratio stays 2 no matter how you distort the triangle.',
    viz: {
      view: { x: [-10, 10], y: [-6.6, 6.6] },
      params: {
        show: { label: 'Show', type: 'select', value: 'all', options: { all: 'Euler line only', O: 'Perpendicular bisectors', G: 'Medians', H: 'Altitudes' } },
      },
      points: {
        A: { x: -5, y: -3, color: 'blue', labelDir: [-14, 14], snap: 0.5, constrain: eulerKeep('A') },
        B: { x: 5, y: -3, color: 'blue', labelDir: [12, 14], snap: 0.5, constrain: eulerKeep('B') },
        C: { x: -1.5, y: 3.5, color: 'blue', labelDir: [10, -14], snap: 0.5, constrain: eulerKeep('C') },
      },
      draw(g, s) {
        const O = circumcenter(s.A, s.B, s.C) ?? mid(s.A, s.B);
        const H = orthocenter(s.A, s.B, s.C, O);
        const G = { x: (s.A.x + s.B.x + s.C.x) / 3, y: (s.A.y + s.B.y + s.C.y) / 3 };
        g.polygon([s.A, s.B, s.C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.1 });
        if (s.show === 'O') {
          for (const [P, Q] of [[s.A, s.B], [s.B, s.C], [s.A, s.C]]) {
            const M = mid(P, Q);
            g.line(M, add(M, perp(sub(Q, P))), { color: 'teal', width: 1.5 });
          }
        }
        if (s.show === 'G') {
          for (const [V, P, Q] of [[s.A, s.B, s.C], [s.B, s.A, s.C], [s.C, s.A, s.B]]) g.segment(V, mid(P, Q), { color: 'orange', width: 1.6 });
        }
        if (s.show === 'H') {
          for (const [V, P, Q] of [[s.A, s.B, s.C], [s.B, s.A, s.C], [s.C, s.A, s.B]]) {
            g.line(V, project(V, P, Q), { color: 'red', width: 1.5 });
            g.rightAngle(V, project(V, P, Q), P, { color: 'red', size: 9 });
          }
        }
        if (dist(O, H) > 1e-6) g.line(O, H, { color: 'purple', width: 3 });
        g.point(O, { color: 'teal', size: 6.5, label: 'O', labelDir: [10, -14] });
        g.point(G, { color: 'orange', size: 6.5, label: 'G', labelDir: [10, -14] });
        g.point(H, { color: 'red', size: 6.5, label: 'H', labelDir: [10, -14] });
      },
      readout(s) {
        const O = circumcenter(s.A, s.B, s.C);
        if (!O) return ['The points are in a line.'];
        const H = orthocenter(s.A, s.B, s.C, O);
        const G = { x: (s.A.x + s.B.x + s.C.x) / 3, y: (s.A.y + s.B.y + s.C.y) / 3 };
        const og = dist(O, G);
        const gh = dist(G, H);
        return [
          `$OG = ${fmt(og)}$, $GH = ${fmt(gh)}$`,
          og < 1e-6 ? 'Equilateral: the three centers coincide.' : `$GH \\div OG = ${fmt(gh / og)}$`,
        ];
      },
    },
    quiz: [
      { q: 'On the Euler line, $OG = 3$. How long is $GH$?', options: ['6', '$\\frac32$', '3', '9'], answer: 0, explain: 'The centroid divides $OH$ so that $GH = 2 \\cdot OG = 6$.' },
      { q: 'Which center does not in general lie on the Euler line?', options: ['The incenter', 'The centroid', 'The circumcenter', 'The orthocenter'], answer: 0, explain: 'The circumcenter, centroid and orthocenter are collinear, but the incenter usually is off that line.' },
      { q: 'In an equilateral triangle, what happens to $O$, $G$ and $H$?', options: ['They are all the same point', 'They form an equilateral triangle', 'They are at the three vertices', 'They lie on a side'], answer: 0, explain: 'By symmetry each center must sit at the middle of the triangle, so they coincide.' },
    ],
  },
  {
    id: 'nine-point-circle',
    title: 'The Nine-Point Circle',
    tutorial: `Take the three side midpoints, the three feet of the altitudes, and the three midpoints between the orthocenter $H$ and the vertices. These nine points always lie on one circle. Its center $N$ is the midpoint of $OH$, and its radius is half the circumradius $R$.`,
    tryIt: 'Turn the three groups of points on and off, then drag a vertex. All nine stay on the circle for every triangle.',
    viz: {
      view: { x: [-11, 11], y: [-7, 7] },
      params: {
        mids: { label: 'Midpoints', type: 'toggle', value: true },
        feet: { label: 'Altitude feet', type: 'toggle', value: true },
        half: { label: 'Vertex-to-H midpoints', type: 'toggle', value: true },
        circ: { label: 'Circumcircle', type: 'toggle', value: false },
      },
      points: {
        A: { x: -5, y: -2.5, color: 'blue', labelDir: [-14, 14], snap: 0.5, constrain: nineKeep('A') },
        B: { x: 4.5, y: -3, color: 'blue', labelDir: [12, 14], snap: 0.5, constrain: nineKeep('B') },
        C: { x: 0.5, y: 3.5, color: 'blue', labelDir: [10, -14], snap: 0.5, constrain: nineKeep('C') },
      },
      draw(g, s) {
        const O = circumcenter(s.A, s.B, s.C) ?? mid(s.A, s.B);
        const H = orthocenter(s.A, s.B, s.C, O);
        const N = mid(O, H);
        const R = dist(O, s.A);
        const rho = R / 2;
        g.polygon([s.A, s.B, s.C], { color: 'ink', width: 2.5, fill: 'gold', fillAlpha: 0.08 });
        if (s.circ) g.circle(O, R, { color: 'faint', width: 1.5, dash: true });
        g.circle(N, rho, { color: 'teal', width: 3 });
        g.segment(O, H, { color: 'purple', width: 1.8, dash: true });
        const vs = [s.A, s.B, s.C];
        const opp = [[s.B, s.C], [s.A, s.C], [s.A, s.B]];
        if (s.mids) opp.forEach(([P, Q]) => g.point(mid(P, Q), { color: 'blue', size: 6 }));
        if (s.feet) vs.forEach((V, i) => g.point(project(V, opp[i][0], opp[i][1]), { color: 'red', size: 6 }));
        if (s.half) vs.forEach((V) => { g.segment(H, V, { color: 'orange', width: 1, dash: true }); g.point(mid(H, V), { color: 'orange', size: 6 }); });
        g.point(O, { color: 'purple', label: 'O', labelDir: [10, -14] });
        g.point(H, { color: 'ink', label: 'H', labelDir: [10, -14] });
        g.point(N, { color: 'teal', label: 'N', labelDir: [10, 16] });
      },
      readout(s) {
        const O = circumcenter(s.A, s.B, s.C);
        if (!O) return ['The points are in a line.'];
        const H = orthocenter(s.A, s.B, s.C, O);
        const N = mid(O, H);
        const R = dist(O, s.A);
        const foot = project(s.A, s.B, s.C);
        return [
          `$R = ${fmt(R)}$, nine-point radius $= ${fmt(R / 2)}$`,
          `$N$ to midpoint $= ${fmt(dist(N, mid(s.B, s.C)))}$`,
          `$N$ to foot $= ${fmt(dist(N, foot))}$`,
          `$N$ to mid $HA$ $= ${fmt(dist(N, mid(H, s.A)))}$`,
        ];
      },
    },
    quiz: [
      { q: 'A triangle has circumradius 10. What is the radius of its nine-point circle?', options: ['5', '10', '20', '$\\frac{10}{3}$'], answer: 0, explain: 'The nine-point radius is always half the circumradius.' },
      { q: 'Which of these points is generally not one of the nine points?', options: ['The centroid', 'A midpoint of a side', 'A foot of an altitude', 'The midpoint from $H$ to a vertex'], answer: 0, explain: 'The nine points are the three side midpoints, the three altitude feet, and the three midpoints from $H$ to the vertices.' },
      { q: 'Where is the center of the nine-point circle?', options: ['At the midpoint of $OH$', 'At the centroid', 'At the circumcenter', 'At the orthocenter'], answer: 0, explain: 'The nine-point center $N$ sits on the Euler line, halfway between $O$ and $H$.' },
    ],
  },
  {
    id: 'compass-constructions',
    title: 'Straightedge and Compass Constructions',
    tutorial: `Classical geometry uses only two tools: a straightedge, which draws lines, and a compass, which draws circles. No ruler markings and no protractor. Every point you build is where a line or circle crosses another, so the result is exact by reasoning rather than by measurement.`,
    tryIt: 'Pick a construction and step from 0 to 4. Then drag the points and notice the construction rebuilds itself.',
    viz: {
      view: { x: [-11, 11], y: [-6.6, 8] },
      params: {
        mode: { label: 'Construct', type: 'select', value: 'perp', options: { perp: 'Perpendicular bisector', angle: 'Angle bisector', equi: 'Equilateral triangle' } },
        step: { label: 'Step', min: 0, max: 4, step: 1, value: 4 },
      },
      points: {
        A: {
          x: -3, y: -2.5, color: 'blue', labelDir: [-14, 14],
          constrain: (p, s) => {
            const q = [clamp(p.x, -5, 5), clamp(p.y, -4, 1)];
            const d = dist(q, s.B);
            return d >= 2 && d <= 7.5 ? q : [s.A.x, s.A.y];
          },
        },
        B: {
          x: 3, y: -2.5, color: 'blue', labelDir: [12, 14],
          constrain: (p, s) => {
            const q = [clamp(p.x, -5, 5), clamp(p.y, -4, 1)];
            const d = dist(q, s.A);
            return d >= 2 && d <= 7.5 ? q : [s.B.x, s.B.y];
          },
        },
        V: { x: 0, y: -5.5, color: 'red', labelDir: [12, 8], visible: (s) => s.mode === 'angle', constrain: (p) => [clamp(p.x, -5, 5), clamp(p.y, -6, 1)] },
      },
      draw(g, s) {
        const step = Math.round(s.step);
        const arc = (c, r, target, span, color) => {
          const a = angOf(target, c);
          g.arc(c, r, a - span, a + span, { color, width: 2 });
        };
        if (s.mode === 'perp') {
          const r = dist(s.A, s.B) * 0.7;
          g.segment(s.A, s.B, { color: 'ink', width: 3 });
          const pts = meetCircles(s.A, r, s.B, r);
          if (!pts) return;
          const [P, Q] = pts;
          if (step >= 1) { arc(s.A, r, P, 0.45, 'green'); arc(s.A, r, Q, 0.45, 'green'); }
          if (step >= 2) { arc(s.B, r, P, 0.45, 'orange'); arc(s.B, r, Q, 0.45, 'orange'); }
          if (step >= 3) { g.point(P, { color: 'red', label: 'P', labelDir: [10, -12] }); g.point(Q, { color: 'red', label: 'Q', labelDir: [10, 16] }); }
          if (step >= 4) {
            const M = mid(P, Q);
            g.line(P, Q, { color: 'red', width: 2.5 });
            g.rightAngle(s.B, M, P, { color: 'red', size: 13 });
            g.ticks(s.A, M, 1, { color: 'ink' });
            g.ticks(M, s.B, 1, { color: 'ink' });
            g.point(M, { color: 'red', label: 'M', labelDir: [10, 16] });
          }
        } else if (s.mode === 'angle') {
          const va = dist(s.V, s.A);
          const vb = dist(s.V, s.B);
          g.ray(s.V, s.A, { color: 'ink', width: 3 });
          g.ray(s.V, s.B, { color: 'ink', width: 3 });
          const theta = angleAt(s.A, s.V, s.B);
          if (va < 1.5 || vb < 1.5 || theta < 12 * DEG || theta > 172 * DEG) {
            g.text([0, 7], 'Open the angle wider to construct its bisector', { color: 'muted', align: 'center', size: 15 });
            return;
          }
          const rho = Math.min(va, vb) * 0.6;
          const uA = unit(sub(s.A, s.V));
          const uB = unit(sub(s.B, s.V));
          const D = add(s.V, scale(uA, rho));
          const E = add(s.V, scale(uB, rho));
          const open = Math.max(rho, dist(D, E) * 0.75);
          const pts = meetCircles(D, open, E, open);
          if (!pts) return;
          const dir = add(uA, uB);
          const F = dot(sub(pts[0], s.V), dir) > dot(sub(pts[1], s.V), dir) ? pts[0] : pts[1];
          if (step >= 1) {
            g.arc(s.V, rho, angOf(D, s.V), angOf(D, s.V) + ((mod(angOf(E, s.V) - angOf(D, s.V) + Math.PI) - Math.PI)), { color: 'green', width: 2 });
            g.point(D, { color: 'green', label: 'D', labelDir: [-14, -10] });
            g.point(E, { color: 'green', label: 'E', labelDir: [10, -10] });
          }
          if (step >= 2) arc(D, open, F, 0.5, 'orange');
          if (step >= 3) { arc(E, open, F, 0.5, 'purple'); g.point(F, { color: 'red', label: 'F', labelDir: [10, -10] }); }
          if (step >= 4) {
            g.ray(s.V, F, { color: 'red', width: 2.5 });
            g.angle(s.A, s.V, F, { color: 'red', radius: 42 });
            g.angle(F, s.V, s.B, { color: 'red', radius: 50 });
          }
        } else {
          const r = dist(s.A, s.B);
          g.segment(s.A, s.B, { color: 'ink', width: 3 });
          const pts = meetCircles(s.A, r, s.B, r);
          if (!pts) return;
          const C = pts[0].y >= pts[1].y ? pts[0] : pts[1];
          if (step >= 1) arc(s.A, r, C, 0.55, 'green');
          if (step >= 2) arc(s.B, r, C, 0.55, 'orange');
          if (step >= 3) g.point(C, { color: 'red', label: 'C', labelDir: [10, -12] });
          if (step >= 4) {
            g.polygon([s.A, s.B, C], { color: 'red', width: 2.5, fill: true, fillAlpha: 0.12 });
            g.ticks(s.A, s.B, 1, { color: 'ink' });
            g.ticks(s.B, C, 1, { color: 'ink' });
            g.ticks(C, s.A, 1, { color: 'ink' });
          }
        }
      },
      readout(s) {
        const step = Math.round(s.step);
        const texts = {
          perp: [
            'Start with segment $AB$.',
            'With the compass at $A$, open it past half of $AB$ and draw arcs above and below.',
            'Keep the same opening, move to $B$, and draw arcs crossing the first ones.',
            'Mark the crossings $P$ and $Q$. Each is the same distance from $A$ and $B$.',
            'Draw line $PQ$. It is the perpendicular bisector, and $M$ is the midpoint.',
          ],
          angle: [
            'Start with the angle at $V$.',
            'With the compass at $V$, draw an arc crossing both rays at $D$ and $E$.',
            'From $D$, draw an arc in the interior of the angle.',
            'With the same opening, draw an arc from $E$. They cross at $F$.',
            'Draw ray $VF$. It splits the angle into two equal parts.',
          ],
          equi: [
            'Start with segment $AB$.',
            'Set the compass to length $AB$ and draw an arc centered at $A$.',
            'With the same opening, draw an arc centered at $B$.',
            'Mark the crossing $C$. It is distance $AB$ from both ends.',
            'Join the points: all three sides equal $AB$, so the triangle is equilateral.',
          ],
        };
        const lines = [`**Step ${step} of 4.** ${texts[s.mode][step]}`];
        if (s.mode === 'perp') lines.push(`$AB = ${fmt(dist(s.A, s.B))}$`);
        if (s.mode === 'angle') {
          const theta = angleAt(s.A, s.V, s.B) / DEG;
          lines.push(`$\\angle AVB = ${fmt(theta, 1)}^\\circ$, each half $= ${fmt(theta / 2, 1)}^\\circ$`);
        }
        if (s.mode === 'equi') lines.push(`Each side $= ${fmt(dist(s.A, s.B))}$`);
        return lines;
      },
    },
    quiz: [
      { q: 'To construct the perpendicular bisector of $AB$, what must be true of the compass opening?', options: ['It stays the same at $A$ and $B$ and exceeds half of $AB$', 'It must equal $AB$ exactly', 'It must be less than half of $AB$', 'It can differ between $A$ and $B$'], answer: 0, explain: 'Equal openings make each crossing equally far from $A$ and $B$, and an opening past half of $AB$ is needed for the arcs to meet.' },
      { q: 'Why does the crossing point $P$ of the two arcs lie on the perpendicular bisector of $AB$?', options: ['Because $PA = PB$', 'Because $P$ is above $AB$', 'Because the arcs are curved', 'Because $PA + PB = AB$'], answer: 0, explain: 'Both arcs have the same radius, so $PA = PB$, and the perpendicular bisector is exactly the set of points equally far from $A$ and $B$.' },
      { q: 'You construct an equilateral triangle on a segment of length 5. What is its perimeter?', options: ['15', '10', '5', '$\\frac{15}{2}$'], answer: 0, explain: 'All three sides equal 5, since the compass opening never changes, so the perimeter is $3 \\cdot 5 = 15$.' },
    ],
  },
];
