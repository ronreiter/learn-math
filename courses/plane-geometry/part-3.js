import { dist, angleAt, DEG, fmt, mid, along, add, sub, scale, unit, perp, project, lineIntersect, polygonArea, dot, clamp } from '../../src/viz/mathutil.js';

const box = (x0, x1, y0, y1) => (p) => [clamp(p.x, x0, x1), clamp(p.y, y0, y1)];
const collapsed = (A, B, C) => polygonArea([A, B, C]) < 0.4;
const FLAT = 'Too flat to be a triangle. Pull the points apart.';

function altitudeFacts(A, B, C) {
  const D = project(A, B, C);
  const E = project(B, A, C);
  const F = project(C, A, B);
  const H = lineIntersect(A, add(A, perp(sub(C, B))), B, add(B, perp(sub(A, C))));
  const degs = [angleAt(B, A, C), angleAt(A, B, C), angleAt(A, C, B)].map((a) => a / DEG);
  const big = Math.max(...degs);
  const kind = big > 90.7 ? 'obtuse' : big >= 89.3 ? 'right' : 'acute';
  return { D, E, F, H, kind, big };
}

export default [
  {
    id: 'medians-centroid',
    title: 'Medians and the Centroid',
    tutorial: `A **median** joins a vertex to the midpoint of the opposite side. The three medians meet at one point, the **centroid** $G$, which divides each median in the ratio $2:1$ measured from the vertex. The medians also cut the triangle into six pieces of equal area, so the triangle balances on a pin at $G$.`,
    tryIt: 'Drag the pivot until it sits on G and the arrow vanishes. Then reshape the triangle and watch the six colored areas stay equal.',
    viz: {
      view: { x: [-9, 9], y: [-6, 6.5] },
      points: {
        A: { x: -6.5, y: -3.5, color: 'blue', labelDir: [-16, 12], constrain: box(-8.5, 8.5, -5, 5.5) },
        B: { x: 6, y: -4, color: 'green', labelDir: [14, 14], constrain: box(-8.5, 8.5, -5, 5.5) },
        C: { x: 1.5, y: 5, color: 'red', labelDir: [14, -14], constrain: box(-8.5, 8.5, -5, 5.5) },
        P: {
          x: -3.5, y: 2.5, color: 'purple', label: 'pin', labelDir: [10, -14],
          constrain: (p, s) => {
            const G = { x: (s.A.x + s.B.x + s.C.x) / 3, y: (s.A.y + s.B.y + s.C.y) / 3 };
            return dist(p, G) < 0.3 ? [G.x, G.y] : [clamp(p.x, -8.5, 8.5), clamp(p.y, -5, 5.5)];
          },
        },
      },
      draw(g, s) {
        const { A, B, C, P } = s;
        g.polygon([A, B, C], { color: 'ink', width: 3 });
        if (collapsed(A, B, C)) {
          g.text([0, 5.9], FLAT, { color: 'muted', align: 'center', size: 15 });
          return;
        }
        const G = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
        const Mab = mid(A, B);
        const Mbc = mid(B, C);
        const Mca = mid(C, A);
        const pieces = [[A, Mab], [Mab, B], [B, Mbc], [Mbc, C], [C, Mca], [Mca, A]];
        const colors = ['blue', 'teal', 'green', 'gold', 'orange', 'pink'];
        pieces.forEach(([p, q], i) => g.polygon([G, p, q], { color: colors[i], fill: true, fillAlpha: 0.35, stroke: false }));
        g.segment(A, Mbc, { color: 'ink', width: 2 });
        g.segment(B, Mca, { color: 'ink', width: 2 });
        g.segment(C, Mab, { color: 'ink', width: 2 });
        g.ticks(A, Mab, 1, { color: 'ink' });
        g.ticks(Mab, B, 1, { color: 'ink' });
        g.ticks(B, Mbc, 2, { color: 'ink' });
        g.ticks(Mbc, C, 2, { color: 'ink' });
        g.ticks(C, Mca, 3, { color: 'ink' });
        g.ticks(Mca, A, 3, { color: 'ink' });
        g.point(G, { color: 'ink', size: 6, label: 'G', labelDir: [10, 16] });
        const gap = dist(P, G);
        if (gap > 0.05) g.arrow(P, G, { color: 'purple', width: 3 });
      },
      readout(s) {
        if (collapsed(s.A, s.B, s.C)) return ['A flat triangle has no centroid to find.'];
        const G = { x: (s.A.x + s.B.x + s.C.x) / 3, y: (s.A.y + s.B.y + s.C.y) / 3 };
        const Mbc = mid(s.B, s.C);
        const piece = polygonArea([G, s.A, mid(s.A, s.B)]);
        const total = polygonArea([s.A, s.B, s.C]);
        const gap = dist(s.P, G);
        return [
          `$AG : GM = ${fmt(dist(s.A, G) / dist(G, Mbc))} : 1$`,
          `Each small piece: $${fmt(piece)}$, total $\\div\\, 6 = ${fmt(total / 6)}$`,
          gap < 0.05 ? 'Pin at $G$: the triangle balances.' : `Pin is $${fmt(gap)}$ from $G$: it tips along the arrow.`,
        ];
      },
    },
    quiz: [
      { q: 'A median from vertex $A$ is 12 long. How far is the centroid from $A$?', options: ['8', '6', '4', '12'], answer: 0, explain: 'The centroid divides a median $2:1$ from the vertex, so the vertex part is $\\tfrac{2}{3} \\times 12 = 8$.' },
      { q: 'What does a median connect?', options: ['A vertex and the midpoint of the opposite side', 'A vertex and the foot of a perpendicular', 'The midpoints of two sides', 'Two vertices'], answer: 0, explain: 'A median runs from a vertex to the midpoint of the side opposite. A perpendicular from a vertex is an altitude.' },
      { q: 'A triangle has area 42. What is the area of one of the six small triangles made by the three medians?', options: ['7', '14', '21', '6'], answer: 0, explain: 'The medians split the triangle into six pieces of equal area, so each is $42 \\div 6 = 7$.' },
    ],
  },
  {
    id: 'altitudes-orthocenter',
    title: 'Altitudes and the Orthocenter',
    tutorial: `An **altitude** is the perpendicular from a vertex to the line through the opposite side. The three altitudes meet at the **orthocenter** $H$. Its position depends on the triangle: inside for an acute triangle, exactly at the right-angle vertex for a right triangle, and outside for an obtuse triangle.`,
    tryIt: 'Drag C upward and sideways until an angle passes 90°. Follow H as it moves from inside the triangle, onto a vertex, and out past a side.',
    viz: {
      view: { x: [-10, 10], y: [-7, 7] },
      points: {
        A: { x: -5, y: -3, color: 'blue', labelDir: [-16, 12], constrain: box(-8, 8, -5.5, 5.5) },
        B: { x: 5, y: -3, color: 'green', labelDir: [14, 12], constrain: box(-8, 8, -5.5, 5.5) },
        C: { x: 1, y: 4, color: 'red', labelDir: [12, -14], constrain: box(-8, 8, -5.5, 5.5) },
      },
      draw(g, s) {
        const { A, B, C } = s;
        g.grid({ step: 1 });
        if (collapsed(A, B, C)) {
          g.polygon([A, B, C], { color: 'ink', width: 3 });
          g.text([0, 6.4], FLAT, { color: 'muted', align: 'center', size: 15 });
          return;
        }
        const f = altitudeFacts(A, B, C);
        g.line(B, C, { color: 'faint', width: 1, dash: true });
        g.line(A, C, { color: 'faint', width: 1, dash: true });
        g.line(A, B, { color: 'faint', width: 1, dash: true });
        g.polygon([A, B, C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.15 });
        // Interior angles, so the largest one (which decides where H lands) is visible.
        g.angle(B, A, C, { color: 'blue', radius: 24 });
        g.angle(C, B, A, { color: 'green', radius: 24 });
        g.angle(A, C, B, { color: 'red', radius: 24 });
        const drawAlt = (V, foot, base1, color) => {
          g.segment(V, foot, { color, width: 2.5 });
          g.rightAngle(V, foot, base1, { color, size: 11 });
          g.point(foot, { color, size: 3.5 });
        };
        drawAlt(A, f.D, B, 'blue');
        drawAlt(B, f.E, C, 'green');
        drawAlt(C, f.F, A, 'red');
        if (f.H && Math.abs(f.H.x) < 11 && Math.abs(f.H.y) < 8) {
          g.line(A, f.H, { color: 'blue', width: 1, dash: [3, 4] });
          g.line(B, f.H, { color: 'green', width: 1, dash: [3, 4] });
          g.line(C, f.H, { color: 'red', width: 1, dash: [3, 4] });
          g.point(f.H, { color: 'purple', size: 6.5, label: 'H', labelDir: [10, -14] });
        }
      },
      readout(s) {
        if (collapsed(s.A, s.B, s.C)) return ['A flat triangle has no altitudes to speak of.'];
        const f = altitudeFacts(s.A, s.B, s.C);
        const where = { acute: 'inside the triangle', right: 'at the right-angle vertex', obtuse: 'outside the triangle' }[f.kind];
        return [`Largest angle: $${fmt(f.big, 1)}^\\circ$ (**${f.kind}**)`, `$H$ is ${where}.`];
      },
    },
    quiz: [
      { q: 'Where is the orthocenter of an obtuse triangle?', options: ['Outside the triangle', 'Inside the triangle', 'At the midpoint of the longest side', 'At the obtuse angle'], answer: 0, explain: 'Altitudes from the two acute vertices drop outside the triangle, so they meet outside.' },
      { q: 'Where is the orthocenter of a right triangle?', options: ['At the vertex with the right angle', 'At the midpoint of the hypotenuse', 'Inside the triangle', 'Outside the triangle'], answer: 0, explain: 'The two legs are perpendicular, so they are altitudes themselves and they meet at the right-angle vertex.' },
      { q: 'A triangle has base 10 and area 30. How long is the altitude to that base?', options: ['6', '3', '60', '12'], answer: 0, explain: 'Area $= \\tfrac{1}{2} \\times$ base $\\times$ height, so $30 = 5h$ and $h = 6$.' },
    ],
  },
  {
    id: 'midsegment-theorem',
    title: 'The Midsegment Theorem',
    tutorial: `A **midsegment** joins the midpoints of two sides of a triangle. It is parallel to the third side and exactly half as long: $$MN = \\tfrac{1}{2}\\,BC$$ Any line cutting two sides at the same fraction is parallel to the third side, and the midsegment is the case where that fraction is one half.`,
    tryIt: 'Move the slider away from 0.5. The cut stays parallel but no longer fits twice along BC. Return to exactly 0.5 and turn on the copies.',
    viz: {
      view: { x: [-9, 9], y: [-6, 6.5] },
      params: {
        t: { label: 'Fraction from $A$', min: 0.1, max: 0.9, step: 0.05, value: 0.5, format: (v) => v.toFixed(2) },
        copies: { label: 'Lay copies along BC', type: 'toggle', value: true },
      },
      points: {
        A: { x: 0, y: 5, color: 'blue', labelDir: [12, -12], constrain: box(-7.5, 7.5, -3.5, 5.8) },
        B: { x: -6.5, y: -3, color: 'green', labelDir: [-16, 14], constrain: box(-7.5, 7.5, -3.5, 5.8) },
        C: { x: 6, y: -2, color: 'red', labelDir: [14, 14], constrain: box(-7.5, 7.5, -3.5, 5.8) },
      },
      draw(g, s) {
        const { A, B, C } = s;
        g.polygon([A, B, C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.15 });
        if (collapsed(A, B, C)) {
          g.text([0, 6], FLAT, { color: 'muted', align: 'center', size: 15 });
          return;
        }
        const M = along(A, B, s.t);
        const N = along(A, C, s.t);
        const isMid = Math.abs(s.t - 0.5) < 1e-6;
        g.segment(M, N, { color: 'purple', width: 4 });
        if (isMid) {
          g.ticks(A, M, 1, { color: 'ink' });
          g.ticks(M, B, 1, { color: 'ink' });
          g.ticks(A, N, 2, { color: 'ink' });
          g.ticks(N, C, 2, { color: 'ink' });
        }
        const u = unit(sub(C, B));
        const midMN = mid(M, N);
        g.arrow(add(midMN, scale(u, -0.25)), add(midMN, scale(u, 0.25)), { color: 'purple', width: 3 });
        const midBC = mid(B, C);
        g.arrow(add(midBC, scale(u, -0.25)), add(midBC, scale(u, 0.25)), { color: 'ink', width: 3 });
        g.point(M, { color: 'purple', size: 5, label: 'M', labelDir: [-16, -10] });
        g.point(N, { color: 'purple', size: 5, label: 'N', labelDir: [10, -12] });
        if (s.copies) {
          let n = perp(u);
          if (dot(n, sub(A, B)) > 0) n = scale(n, -1);
          const off = scale(n, 0.45);
          const v = sub(N, M);
          const p0 = add(B, off);
          const p1 = add(p0, v);
          const p2 = add(p1, v);
          g.segment(p0, p1, { color: 'orange', width: 4 });
          g.segment(p1, p2, { color: 'teal', width: 4 });
          g.point(p1, { color: 'ink', size: 3 });
        }
      },
      readout(s) {
        if (collapsed(s.A, s.B, s.C)) return ['A flat triangle has no midsegment.'];
        const bc = dist(s.B, s.C);
        const mn = bc * s.t;
        const out = [`$MN = ${fmt(mn)},\\ BC = ${fmt(bc)}$`, `$MN \\div BC = ${fmt(s.t)}$`];
        out.push(Math.abs(s.t - 0.5) < 1e-6 ? 'Two copies of $MN$ cover $BC$ exactly.' : `Two copies of $MN$ cover ${fmt(2 * s.t * 100, 0)}% of $BC$.`);
        return out;
      },
    },
    quiz: [
      { q: 'A midsegment of a triangle is parallel to a side of length 18. How long is the midsegment?', options: ['9', '18', '36', '6'], answer: 0, explain: 'A midsegment is half the side it is parallel to: $18 \\div 2 = 9$.' },
      { q: 'A midsegment measures 7.5. How long is the side parallel to it?', options: ['15', '7.5', '3.75', '22.5'], answer: 0, explain: 'The side is twice the midsegment: $2 \\times 7.5 = 15$.' },
      { q: 'A triangle has sides 8, 10 and 14. What is the perimeter of the triangle formed by its three midsegments?', options: ['16', '32', '8', '64'], answer: 0, explain: 'Each midsegment is half of a side, so the perimeter is $4 + 5 + 7 = 16$, half of the original perimeter.' },
    ],
  },
  {
    id: 'similar-triangles',
    title: 'Similar Triangles',
    tutorial: `**Similar** triangles have the same angles, and corresponding sides in one ratio $k$. Scaling a triangle from a center point keeps every angle and multiplies every length by $k$. Areas grow faster, by $k^2$. Two equal angles are enough to guarantee similarity, a test called **AA**.`,
    tryIt: 'Change k and watch the angles stay fixed while the side ratios all track k. Compare the area ratio with k squared. Then drag the center O.',
    viz: {
      view: { x: [-9, 9.5], y: [-5.8, 8.4] },
      params: {
        k: { label: 'Scale $k$', min: 0.5, max: 2, step: 0.05, value: 1.8, format: (v) => v.toFixed(2) },
      },
      points: {
        A: { x: -3, y: -2.5, color: 'blue', labelDir: [-16, 12], constrain: box(-4.5, 0.5, -3.5, 1.5) },
        B: { x: 0, y: -2, color: 'green', labelDir: [14, 14], constrain: box(-4.5, 0.5, -3.5, 1.5) },
        C: { x: -1.5, y: 1, color: 'red', labelDir: [-14, -12], constrain: box(-4.5, 0.5, -3.5, 1.5) },
        O: { x: -7, y: -4.5, color: 'purple', labelDir: [-14, -12], constrain: box(-8, -5.5, -5, -3) },
      },
      draw(g, s) {
        const { A, B, C, O, k } = s;
        const image = (p) => add(O, scale(sub(p, O), k));
        const A2 = image(A);
        const B2 = image(B);
        const C2 = image(C);
        [A, B, C].forEach((p) => {
          const far = dist(O, image(p)) > dist(O, p) ? image(p) : p;
          g.segment(O, far, { color: 'faint', width: 1.2, dash: true });
        });
        g.polygon([A2, B2, C2], { color: 'teal', width: 3, fill: true, fillAlpha: 0.14 });
        g.polygon([A, B, C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.2 });
        if (collapsed(A, B, C)) {
          g.text([0, 7.8], FLAT, { color: 'muted', align: 'center', size: 15 });
          return;
        }
        g.angle(B, A, C, { color: 'blue', radius: 18, fill: true });
        g.angle(B2, A2, C2, { color: 'blue', radius: 18, fill: true });
        g.point(A2, { color: 'blue', size: 4, label: 'A′', labelDir: [-18, -8], math: false });
        g.point(B2, { color: 'green', size: 4, label: 'B′', labelDir: [14, 14], math: false });
        g.point(C2, { color: 'red', size: 4, label: 'C′', labelDir: [12, -14], math: false });
      },
      readout(s) {
        const { A, B, C, O, k } = s;
        if (collapsed(A, B, C)) return ['A flat triangle has no shape to scale.'];
        const image = (p) => add(O, scale(sub(p, O), k));
        const A2 = image(A);
        const B2 = image(B);
        const C2 = image(C);
        const area = polygonArea([A, B, C]);
        const area2 = polygonArea([A2, B2, C2]);
        return [
          `$A'B' \\div AB = ${fmt(dist(A2, B2) / dist(A, B))}$, $B'C' \\div BC = ${fmt(dist(B2, C2) / dist(B, C))}$`,
          `$\\angle A = ${fmt(angleAt(B, A, C) / DEG, 1)}^\\circ$, $\\angle A' = ${fmt(angleAt(B2, A2, C2) / DEG, 1)}^\\circ$`,
          `Area ratio $= ${fmt(area2 / area)}$, $k^2 = ${fmt(k * k)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Two triangles are similar with scale factor 3. A side of the smaller one is 4. How long is the matching side of the larger?', options: ['12', '7', '4', '36'], answer: 0, explain: 'Matching sides scale by $k$: $4 \\times 3 = 12$.' },
      { q: 'Two similar triangles have scale factor 2. The smaller has area 5. What is the area of the larger?', options: ['20', '10', '25', '7'], answer: 0, explain: 'Areas scale by $k^2 = 4$, so $5 \\times 4 = 20$.' },
      { q: 'At the same moment, a 2 m pole casts a 3 m shadow and a tree casts a 15 m shadow. How tall is the tree?', options: ['10 m', '30 m', '14 m', '22.5 m'], answer: 0, explain: 'The sun makes the triangles similar, so $\\tfrac{h}{15} = \\tfrac{2}{3}$ and $h = 10$.' },
    ],
  },
  {
    id: 'pythagorean-theorem',
    title: 'The Pythagorean Theorem',
    tutorial: `In a right triangle with legs $a$, $b$ and hypotenuse $c$, the squares on the sides balance: $$a^2 + b^2 = c^2$$ The hypotenuse is always the side opposite the right angle, and it is always the longest side. The theorem is about area: the two smaller squares together hold exactly as much as the large one.`,
    tryIt: 'Drag A and B along the axes. The blue and red areas always add up to the purple one.',
    viz: {
      view: { x: [-6, 11], y: [-6, 11] },
      points: {
        A: { x: 3, y: 0, color: 'blue', labelDir: [6, 20], snap: 0.5, constrain: (p) => [Math.max(0.5, Math.min(5, p.x)), 0] },
        B: { x: 0, y: 4, color: 'red', labelDir: [-20, -6], snap: 0.5, constrain: (p) => [0, Math.max(0.5, Math.min(5, p.y))] },
      },
      draw(g, s) {
        const a = s.A.x;
        const b = s.B.y;
        const O = [0, 0];
        g.grid({ step: 1 });
        g.polygon([[0, 0], [0, -a], [a, -a], [a, 0]], { color: 'blue', fill: true });
        g.polygon([[0, 0], [-b, 0], [-b, b], [0, b]], { color: 'red', fill: true });
        g.polygon([[a, 0], [a + b, a], [b, a + b], [0, b]], { color: 'purple', fill: true });
        g.polygon([O, [a, 0], [0, b]], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.35 });
        g.rightAngle([a, 0], O, [0, b], { color: 'ink' });
        g.text([a / 2, -a / 2], `a² = ${fmt(a * a)}`, { color: 'blue', align: 'center', baseline: 'middle', size: 16, bold: true });
        g.text([-b / 2, b / 2], `b² = ${fmt(b * b)}`, { color: 'red', align: 'center', baseline: 'middle', size: 16, bold: true });
        g.text([(a + b) / 2, (a + b) / 2], `c² = ${fmt(a * a + b * b)}`, { color: 'purple', align: 'center', baseline: 'middle', size: 16, bold: true });
      },
      readout(s) {
        const a = s.A.x;
        const b = s.B.y;
        return [`$${fmt(a)}^2 + ${fmt(b)}^2 = ${fmt(a * a + b * b)}$`, `$c = \\sqrt{${fmt(a * a + b * b)}} \\approx ${fmt(Math.hypot(a, b))}$`];
      },
    },
    quiz: [
      { q: 'The legs of a right triangle are 6 and 8. How long is the hypotenuse?', options: ['10', '14', '12', '$\\sqrt{14}$'], answer: 0, explain: '$\\sqrt{6^2 + 8^2} = \\sqrt{100} = 10$.' },
      { q: 'A right triangle has hypotenuse 13 and one leg 5. What is the other leg?', options: ['12', '8', '$\\sqrt{194}$', '18'], answer: 0, explain: '$\\sqrt{13^2 - 5^2} = \\sqrt{144} = 12$.' },
      { q: 'Which side of a right triangle is always the longest?', options: ['The hypotenuse', 'The shorter leg', 'The longer leg', 'It depends on the triangle'], answer: 0, explain: 'The hypotenuse faces the largest angle, so it is the longest side.' },
    ],
  },
  {
    id: 'special-right-triangles',
    title: 'Special Right Triangles',
    tutorial: `Two right triangles appear constantly. A **45-45-90** triangle is half a square, so its sides are in the ratio $1 : 1 : \\sqrt{2}$. A **30-60-90** triangle is half an equilateral triangle, so its sides are in the ratio $1 : \\sqrt{3} : 2$. The full shape explains each ratio.`,
    tryIt: 'Press play on Unfold to see the whole shape each triangle comes from. Change the leg and check the exact side lengths in the readout.',
    viz: {
      view: { x: [-6.5, 7.5], y: [-1.5, 8.2] },
      params: {
        kind: { label: 'Triangle', type: 'select', value: 't45', options: { t45: '45-45-90', t30: '30-60-90' } },
        a: { label: 'Short leg $a$', min: 1, max: 4, step: 0.5, value: 3 },
        t: { label: 'Unfold', min: 0, max: 1, step: 0.01, value: 0, play: { speed: 0.4, loop: false } },
      },
      draw(g, s) {
        const { a, kind, t } = s;
        g.grid({ step: 1 });
        const O = { x: 0, y: 0 };
        if (kind === 't45') {
          const X = { x: a, y: 0 };
          const Y = { x: 0, y: a };
          const foot = mid(X, Y);
          const flip = (p) => add(p, scale(sub(foot, p), 2 * t));
          const copy = flip(O);
          g.polygon([X, Y, copy], { color: 'teal', width: 2, fill: true, fillAlpha: 0.2, dash: true });
          g.polygon([O, X, Y], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.3 });
          g.rightAngle(X, O, Y, { color: 'ink' });
          g.angle(O, X, Y, { color: 'blue', radius: 30, label: '45°', size: 14 });
          g.angle(O, Y, X, { color: 'blue', radius: 30, label: '45°', size: 14 });
          g.text({ x: a / 2, y: 0 }, `a = ${fmt(a)}`, { color: 'blue', size: 15, bold: true, align: 'center', dy: 18 });
          g.text({ x: 0, y: a / 2 }, `a = ${fmt(a)}`, { color: 'blue', size: 15, bold: true, align: 'right', dx: -10, baseline: 'middle' });
          g.text(foot, `a√2 ≈ ${fmt(a * Math.SQRT2)}`, { color: 'purple', size: 15, bold: true, dx: 16, dy: -10 });
        } else {
          const X = { x: a, y: 0 };
          const Y = { x: 0, y: a * Math.sqrt(3) };
          const copy = { x: a * (1 - 2 * t), y: 0 };
          g.polygon([O, Y, copy], { color: 'teal', width: 2, fill: true, fillAlpha: 0.2, dash: true });
          g.polygon([O, X, Y], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.3 });
          g.rightAngle(X, O, Y, { color: 'ink' });
          g.angle(O, X, Y, { color: 'blue', radius: 30, label: '60°', size: 14 });
          g.angle(O, Y, X, { color: 'red', radius: 34, label: '30°', size: 14 });
          g.text({ x: a / 2, y: 0 }, `a = ${fmt(a)}`, { color: 'blue', size: 15, bold: true, align: 'center', dy: 18 });
          g.text({ x: 0, y: (a * Math.sqrt(3)) / 2 }, `a√3 ≈ ${fmt(a * Math.sqrt(3))}`, { color: 'green', size: 15, bold: true, align: 'right', dx: -10, baseline: 'middle' });
          g.text(mid(X, Y), `2a = ${fmt(2 * a)}`, { color: 'purple', size: 15, bold: true, dx: 16, dy: -8 });
        }
      },
      readout(s) {
        const { a, kind } = s;
        if (kind === 't45') return [`$a = ${fmt(a)}$`, `$c = a\\sqrt{2} = ${fmt(a)}\\sqrt{2} \\approx ${fmt(a * Math.SQRT2)}$`];
        return [`$a = ${fmt(a)},\\ c = 2a = ${fmt(2 * a)}$`, `$b = a\\sqrt{3} = ${fmt(a)}\\sqrt{3} \\approx ${fmt(a * Math.sqrt(3))}$`];
      },
    },
    quiz: [
      { q: 'A 45-45-90 triangle has legs of length 7. How long is the hypotenuse?', options: ['$7\\sqrt{2}$', '$14$', '$7\\sqrt{3}$', '$\\sqrt{7}$'], answer: 0, explain: 'The sides are in the ratio $1 : 1 : \\sqrt{2}$, so the hypotenuse is $7\\sqrt{2}$.' },
      { q: 'A 30-60-90 triangle has short leg 5. How long is the long leg?', options: ['$5\\sqrt{3}$', '$10$', '$5\\sqrt{2}$', '$\\tfrac{5}{\\sqrt{3}}$'], answer: 0, explain: 'The long leg is $\\sqrt{3}$ times the short leg, so it is $5\\sqrt{3}$.' },
      { q: 'A 45-45-90 triangle has hypotenuse 10. How long is each leg?', options: ['$5\\sqrt{2}$', '$10$', '$5$', '$10\\sqrt{2}$'], answer: 0, explain: 'A leg is the hypotenuse divided by $\\sqrt{2}$: $\\tfrac{10}{\\sqrt{2}} = 5\\sqrt{2}$.' },
    ],
  },
];
