import { dist, angleAt, DEG, fmt, polar, clamp, mid, along, add, sub, scale, unit, perp, project, lineIntersect, polygonArea, round } from '../../src/viz/mathutil.js';

const collapsed = (A, B, C) => polygonArea([A, B, C]) < 0.4;
const deg1 = (rad) => round(rad / DEG, 1);
const box = (x0, x1, y0, y1) => (p) => [clamp(p.x, x0, x1), clamp(p.y, y0, y1)];
const FLAT = 'Too flat to be a triangle. Pull the points apart.';

// Keeps the part of a polygon with x >= 0.
const clipRight = (pts) => {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    if (p.x >= 0) out.push(p);
    if ((p.x >= 0) !== (q.x >= 0)) {
      const u = p.x / (p.x - q.x);
      out.push({ x: 0, y: p.y + (q.y - p.y) * u });
    }
  }
  return out;
};

export default [
  {
    id: 'triangle-inequality',
    title: 'The Triangle Inequality',
    tutorial: `Three lengths form a triangle only if each pair together is longer than the third. Otherwise the two shorter sides cannot meet. Only the two shortest sides need checking: $$a + b > c$$ where $c$ is the longest side. If $a + b = c$ exactly, the triangle collapses flat.`,
    tryIt: 'Shrink a and b until the arcs stop crossing and a gap opens. Then set a + b exactly equal to c and watch the triangle go flat.',
    viz: {
      view: { x: [-11.5, 11.5], y: [-1.5, 7.5] },
      params: {
        a: { label: '$a$', min: 1, max: 6, step: 0.5, value: 5 },
        b: { label: '$b$', min: 1, max: 6, step: 0.5, value: 4 },
        c: { label: '$c$', min: 1, max: 10, step: 0.5, value: 6 },
      },
      draw(g, s) {
        const { a, b, c } = s;
        const L = { x: -c / 2, y: 0 };
        const R = { x: c / 2, y: 0 };
        const ok = a + b > c && a + c > b && b + c > a;
        g.arc(L, a, 0, Math.PI, { color: 'blue', width: 1.5, dash: true, alpha: 0.6 });
        g.arc(R, b, 0, Math.PI, { color: 'red', width: 1.5, dash: true, alpha: 0.6 });
        g.segment(L, R, { color: 'green', width: 5 });
        g.text([0, -0.6], `c = ${fmt(c)}`, { color: 'green', size: 15, bold: true, align: 'center', baseline: 'middle' });
        if (ok) {
          const x = (a * a - b * b + c * c) / (2 * c);
          const h = Math.sqrt(Math.max(0, a * a - x * x));
          const T = { x: L.x + x, y: h };
          g.polygon([L, R, T], { color: 'gold', fill: true, fillAlpha: 0.2, stroke: false });
          g.segment(L, T, { color: 'blue', width: 4 });
          g.segment(R, T, { color: 'red', width: 4 });
          g.point(T, { color: 'ink', size: 5.5 });
          g.text(mid(L, T), `a = ${fmt(a)}`, { color: 'blue', size: 15, bold: true, dx: -38, align: 'center' });
          g.text(mid(R, T), `b = ${fmt(b)}`, { color: 'red', size: 15, bold: true, dx: 38, align: 'center' });
        } else {
          // Lay the rods along the base so the shortfall is visible.
          let a1;
          let b1;
          if (a + b <= c) { a1 = { x: L.x + a, y: 0.45 }; b1 = { x: R.x - b, y: 0.9 }; }
          else if (a >= b + c) { a1 = { x: L.x + a, y: 0.45 }; b1 = { x: R.x + b, y: 0.9 }; }
          else { a1 = { x: L.x - a, y: 0.45 }; b1 = { x: R.x - b, y: 0.9 }; }
          g.segment({ x: L.x, y: 0.45 }, a1, { color: 'blue', width: 4 });
          g.segment({ x: R.x, y: 0.9 }, b1, { color: 'red', width: 4 });
          g.text({ x: a1.x, y: 1.5 }, `a = ${fmt(a)}`, { color: 'blue', size: 14, bold: true, align: 'center' });
          g.text({ x: b1.x, y: 2.1 }, `b = ${fmt(b)}`, { color: 'red', size: 14, bold: true, align: 'center' });
        }
        g.point(L, { color: 'ink' });
        g.point(R, { color: 'ink' });
      },
      readout(s) {
        const { a, b, c } = s;
        const mark = (t) => (t ? '\\;\\checkmark' : '\\;\\times');
        const lines = [
          `$a + b = ${fmt(a + b)}$ vs $c = ${fmt(c)}$ $${mark(a + b > c)}$`,
          `$a + c = ${fmt(a + c)}$ vs $b = ${fmt(b)}$ $${mark(a + c > b)}$`,
          `$b + c = ${fmt(b + c)}$ vs $a = ${fmt(a)}$ $${mark(b + c > a)}$`,
        ];
        const flat = a + b === c || a + c === b || b + c === a;
        const ok = a + b > c && a + c > b && b + c > a;
        lines.push(ok ? 'These lengths make a triangle.' : flat ? 'Exactly flat: a degenerate triangle.' : 'The two shorter rods cannot reach.');
        return lines;
      },
    },
    quiz: [
      { q: 'Which three lengths can form a triangle?', options: ['4, 5, 8', '2, 3, 5', '1, 2, 4', '3, 3, 7'], answer: 0, explain: '$4 + 5 = 9 > 8$. In the others the two short sides fail: $2 + 3 = 5$ is not greater than 5, $1 + 2 < 4$, and $3 + 3 < 7$.' },
      { q: 'Two sides of a triangle are 5 and 9. Which describes every possible third side $x$?', options: ['$4 < x < 14$', '$5 < x < 9$', '$x < 14$', '$x > 4$'], answer: 0, explain: 'We need $5 + x > 9$, so $x > 4$, and $5 + 9 > x$, so $x < 14$.' },
      { q: 'Lengths 3, 4 and 7 are used for three rods. What happens?', options: ['They lie flat in a line', 'They form a right triangle', 'They form an obtuse triangle', 'The rods overlap with room to spare'], answer: 0, explain: '$3 + 4 = 7$ exactly, so the two short rods only just reach and the triangle has no height.' },
    ],
  },
  {
    id: 'classifying-triangles',
    title: 'Classifying Triangles',
    tutorial: `Every triangle has two names. By sides it is **scalene** with no equal sides, **isosceles** with at least two, or **equilateral** with three. By angles it is **acute**, **right**, or **obtuse**, decided by its largest angle. Some pairings cannot exist: an equilateral triangle has every angle $60^\\circ$, so it is always acute.`,
    tryIt: 'Drag the vertices and watch the highlighted cell. Try to make a right isosceles triangle. Then see why two cells never light up.',
    viz: {
      view: { x: [-9.5, 9.5], y: [-5, 5] },
      params: {
        eq: {
          label: 'Make equilateral', type: 'button',
          onClick(s) {
            s.A.x = -7.5; s.A.y = -3;
            s.B.x = -1.5; s.B.y = -3;
            s.C.x = -4.5; s.C.y = -3 + 3 * Math.sqrt(3);
          },
        },
      },
      points: {
        A: { x: -7, y: -3, color: 'blue', labelDir: [-16, 12], snap: 0.25, constrain: box(-9, 0.5, -4.5, 4.5) },
        B: { x: -1, y: -3, color: 'green', labelDir: [14, 12], snap: 0.25, constrain: box(-9, 0.5, -4.5, 4.5) },
        C: { x: -5, y: 3, color: 'red', labelDir: [12, -14], snap: 0.25, constrain: box(-9, 0.5, -4.5, 4.5) },
      },
      draw(g, s) {
        const { A, B, C } = s;
        g.grid({ step: 1 });
        const sides = ['Scalene', 'Isosceles', 'Equilateral'];
        const angles = ['Acute', 'Right', 'Obtuse'];
        const colX = [3.9, 6, 8.1];
        const rowY = [2, 0.1, -1.8];
        const tri = collapsed(A, B, C) ? null : classify(A, B, C);
        sides.forEach((t, i) => g.text([colX[i], 3.5], t, { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'middle' }));
        angles.forEach((t, j) => g.text([2, rowY[j]], t, { color: 'ink', size: 13, bold: true, align: 'center', baseline: 'middle' }));
        rowY.forEach((y, j) => colX.forEach((x, i) => {
          const impossible = i === 2 && j > 0;
          const on = tri && tri.side === i && tri.angle === j;
          g.rect(x - 1.05, y - 0.9, 2.1, 1.8, { color: on ? 'green' : 'faint', width: on ? 3 : 1, fill: on ? 'green' : false, fillAlpha: 0.3 });
          if (impossible) g.text([x, y], 'cannot exist', { color: 'muted', size: 11, align: 'center', baseline: 'middle' });
        }));
        g.polygon([A, B, C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.2 });
        if (!tri) {
          g.text([-4.2, 4.3], FLAT, { color: 'muted', align: 'center', size: 13 });
          return;
        }
        if (tri.ab) g.ticks(A, B, 1, { color: 'purple' });
        if (tri.bc) g.ticks(B, C, 1, { color: 'purple' });
        if (tri.ca) g.ticks(C, A, 1, { color: 'purple' });
        const markAngle = (p, v, q) => {
          const d = Math.round(angleAt(p, v, q) / DEG);
          if (Math.abs(angleAt(p, v, q) / DEG - 90) < 0.6) g.rightAngle(p, v, q, { color: 'teal', size: 16 });
          else g.angle(p, v, q, { color: 'teal', radius: 30, label: `${d}°`, size: 13 });
        };
        markAngle(B, A, C);
        markAngle(A, B, C);
        markAngle(A, C, B);
      },
      readout(s) {
        if (collapsed(s.A, s.B, s.C)) return ['Too flat to classify.'];
        const t = classify(s.A, s.B, s.C);
        const sideName = ['Scalene', 'Isosceles', 'Equilateral'][t.side];
        const angleName = ['acute', 'right', 'obtuse'][t.angle];
        return [`**${sideName}** and **${angleName}**`, `$AB = ${fmt(dist(s.A, s.B))},\\ BC = ${fmt(dist(s.B, s.C))},\\ CA = ${fmt(dist(s.C, s.A))}$`, `Largest angle: $${fmt(t.max, 1)}^\\circ$`];
      },
    },
    quiz: [
      { q: 'A triangle has angles $100^\\circ$, $40^\\circ$ and $40^\\circ$. What kind is it?', options: ['Obtuse isosceles', 'Acute isosceles', 'Obtuse scalene', 'Right isosceles'], answer: 0, explain: 'The $100^\\circ$ angle makes it obtuse, and two equal angles sit opposite two equal sides, so it is isosceles.' },
      { q: 'Why can no equilateral triangle be right-angled?', options: ['All its angles are $60^\\circ$', 'Its sides are too long', 'Right triangles must have a hypotenuse of 1', 'Equal sides force an angle above $90^\\circ$'], answer: 0, explain: 'Equal sides give equal angles, and three equal angles that add to $180^\\circ$ are each $60^\\circ$, never $90^\\circ$.' },
      { q: 'The largest angle of a triangle is $90^\\circ$ and its two legs are equal. What are the other two angles?', options: ['$45^\\circ$ and $45^\\circ$', '$30^\\circ$ and $60^\\circ$', '$60^\\circ$ and $60^\\circ$', '$90^\\circ$ and $0^\\circ$'], answer: 0, explain: 'The remaining two angles add to $90^\\circ$, and equal legs make them equal, so each is $45^\\circ$.' },
    ],
  },
  {
    id: 'triangle-congruence',
    title: 'Congruent Triangles',
    tutorial: `Two triangles are **congruent** when one can be moved exactly onto the other. You do not need all six measurements. Three in the right arrangement are enough: three sides (**SSS**), two sides and the angle between them (**SAS**), or two angles and the side between them (**ASA**). Two sides and a non-included angle (**SSA**) can fail.`,
    tryIt: 'Reshape the original on the left. The copy is built only from the highlighted parts, yet the rest always agrees. Try SSA for a case with two answers.',
    viz: {
      view: { x: [-10, 12.5], y: [-6.5, 6.5] },
      params: {
        mode: { label: 'Given', type: 'select', value: 'sas', options: { sss: 'SSS', sas: 'SAS', asa: 'ASA', ssa: 'SSA (not a test)' } },
        rot: { label: 'Turn copy', min: 0, max: 360, step: 1, value: 30, format: (v) => `${v}°`, play: { speed: 40, loop: true } },
        flip: { label: 'Mirror copy', type: 'toggle', value: false },
      },
      points: {
        A: { x: -8, y: -2.5, color: 'blue', labelDir: [-16, 12], constrain: box(-9.5, -3.5, -3.5, 3.5) },
        B: { x: -4, y: -3, color: 'green', labelDir: [14, 12], constrain: box(-9.5, -3.5, -3.5, 3.5) },
        C: { x: -5.5, y: 2.5, color: 'red', labelDir: [12, -14], constrain: box(-9.5, -3.5, -3.5, 3.5) },
      },
      draw(g, s) {
        const { A, B, C } = s;
        g.segment([0.5, -6], [0.5, 6], { color: 'faint', dash: true, width: 1 });
        g.text([-6.5, 5.2], 'Original', { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
        g.text([6.2, 5.8], 'Copy built from the given parts', { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
        if (collapsed(A, B, C)) {
          g.polygon([A, B, C], { color: 'ink', width: 2 });
          g.text([1.3, 0], FLAT, { color: 'muted', size: 14, align: 'center' });
          return;
        }
        const copy = buildCopy(A, B, C, s.mode);
        const place = placer(copy, s);
        const P = place(copy.P);
        const Q = place(copy.Q);
        const R = place(copy.R);
        const known = KNOWN[s.mode];
        drawParts(g, A, B, C, known);
        drawParts(g, P, Q, R, known);
        if (copy.alt) {
          const alt = place(copy.alt);
          g.polygon([P, alt, R], { color: 'orange', width: 2, dash: true, fill: true, fillAlpha: 0.12 });
          g.point(alt, { color: 'orange', label: 'B″', labelDir: [10, 14], math: false });
        }
        g.point(P, { color: 'blue', label: 'A′', labelDir: [10, 14], math: false });
        g.point(Q, { color: 'green', label: 'B′', labelDir: [10, 14], math: false });
        g.point(R, { color: 'red', label: 'C′', labelDir: [10, -14], math: false });
      },
      readout(s) {
        if (collapsed(s.A, s.B, s.C)) return ['Too flat to compare.'];
        const c = buildCopy(s.A, s.B, s.C, s.mode);
        const orig = measure(s.A, s.B, s.C);
        const made = measure(c.P, c.Q, c.R);
        const lines = UNKNOWN[s.mode].map((k) => `$${LABEL[k]}$: original $${fmt(orig[k], 1)}$, copy $${fmt(made[k], 1)}$`);
        if (s.mode === 'ssa') lines.push(c.alt ? 'A second triangle fits the same data.' : 'Here only one triangle fits.');
        return lines;
      },
    },
    quiz: [
      { q: 'Which of these is **not** a valid congruence test?', options: ['SSA', 'SSS', 'SAS', 'ASA'], answer: 0, explain: 'SSA can allow two different triangles, so matching two sides and a non-included angle does not guarantee congruence.' },
      { q: 'In triangles $ABC$ and $DEF$, $AB = DE$, $\\angle A = \\angle D$ and $AC = DF$. Which test proves them congruent?', options: ['SAS', 'SSS', 'ASA', 'SSA'], answer: 0, explain: 'The matching angle sits between the two matching sides, so this is side-angle-side.' },
      { q: 'If $\\triangle ABC \\cong \\triangle DEF$, $\\angle A = 50^\\circ$ and $\\angle E = 60^\\circ$, what is $\\angle F$?', options: ['$70^\\circ$', '$60^\\circ$', '$50^\\circ$', '$120^\\circ$'], answer: 0, explain: 'Matching letters are matching parts, so $\\angle D = 50^\\circ$. With $\\angle E = 60^\\circ$, the sum rule gives $\\angle F = 180^\\circ - 50^\\circ - 60^\\circ = 70^\\circ$.' },
    ],
  },
  {
    id: 'isosceles-triangles',
    title: 'Isosceles Triangles',
    tutorial: `An **isosceles triangle** has two equal sides. The angles opposite those sides, the **base angles**, are equal too. Fold along the line from the apex to the middle of the base: the two halves land exactly on each other, and that fold is why the base angles match.`,
    tryIt: 'Drag A onto the dashed line so AB and AC are equal, then fold. Then pull A off the line and fold again to see the halves disagree.',
    viz: {
      view: { x: [-8, 8], y: [-2.5, 6.8] },
      params: {
        t: { label: 'Fold', min: 0, max: 1, step: 0.01, value: 0.55, play: { speed: 0.4, loop: false } },
      },
      points: {
        A: {
          x: 0, y: 4.5, color: 'red', labelDir: [12, -14],
          constrain: (p) => {
            const x = clamp(p.x, -5, 5);
            return [Math.abs(x) < 0.3 ? 0 : x, clamp(p.y, 1.2, 6)];
          },
        },
        C: { x: 4, y: 0, color: 'green', labelDir: [14, 16], constrain: (p) => [clamp(p.x, 2, 6.5), 0] },
      },
      draw(g, s) {
        const { A, C } = s;
        const B = { x: -C.x, y: 0 };
        const M = { x: 0, y: 0 };
        g.segment([0, -1.8], [0, 6.5], { color: 'muted', dash: true, width: 1.5 });
        g.polygon([A, B, C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.2 });
        const onAxis = Math.abs(A.x) < 1e-9;
        const k = Math.cos(Math.PI * s.t);
        const flap = clipRight([A, B, C]).map((p) => ({ x: p.x * k, y: p.y }));
        g.polygon(flap, { color: onAxis ? 'green' : 'orange', width: 2, fill: true, fillAlpha: 0.35 });
        g.angle(A, B, C, { color: 'blue', radius: 34, fill: true, label: `${fmt(angleAt(A, B, C) / DEG, 1)}°`, size: 13 });
        g.angle(A, C, B, { color: 'blue', radius: 34, fill: true, label: `${fmt(angleAt(A, C, B) / DEG, 1)}°`, size: 13 });
        if (onAxis) {
          g.ticks(A, B, 2, { color: 'purple' });
          g.ticks(A, C, 2, { color: 'purple' });
          g.rightAngle(C, M, A, { color: 'muted', size: 14 });
        }
        g.point(B, { color: 'green', label: 'B', labelDir: [-16, 16] });
        g.point(M, { color: 'muted', label: 'M', labelDir: [8, 16] });
      },
      readout(s) {
        const B = { x: -s.C.x, y: 0 };
        const onAxis = Math.abs(s.A.x) < 1e-9;
        return [
          `$AB = ${fmt(dist(s.A, B))},\\ AC = ${fmt(dist(s.A, s.C))}$`,
          `$\\angle B = ${fmt(angleAt(s.A, B, s.C) / DEG, 1)}^\\circ,\\ \\angle C = ${fmt(angleAt(s.A, s.C, B) / DEG, 1)}^\\circ$`,
          onAxis ? 'On the fold line: both pairs match.' : 'Off the fold line: neither pair matches.',
        ];
      },
    },
    quiz: [
      { q: 'The apex angle of an isosceles triangle is $40^\\circ$. What is each base angle?', options: ['$70^\\circ$', '$40^\\circ$', '$140^\\circ$', '$80^\\circ$'], answer: 0, explain: 'The base angles share $180^\\circ - 40^\\circ = 140^\\circ$ equally, so each is $70^\\circ$.' },
      { q: 'A base angle of an isosceles triangle is $52^\\circ$. What is the apex angle?', options: ['$76^\\circ$', '$52^\\circ$', '$128^\\circ$', '$38^\\circ$'], answer: 0, explain: '$180^\\circ - 2 \\times 52^\\circ = 76^\\circ$.' },
      { q: 'In triangle $ABC$, $\\angle B = \\angle C$, $AB = 2x + 3$ and $AC = x + 8$. What is $AB$?', options: ['$13$', '$5$', '$8$', '$18$'], answer: 0, explain: 'Equal base angles give equal opposite sides: $2x + 3 = x + 8$, so $x = 5$ and $AB = 13$.' },
    ],
  },
  {
    id: 'perpendicular-bisectors',
    title: 'Perpendicular Bisectors',
    tutorial: `The **perpendicular bisector** of a segment passes through its midpoint at a right angle. Every point on it is the same distance from both endpoints, and every point that is the same distance from both endpoints lies on it. So the line divides the plane into the points closer to $A$ and the points closer to $B$.`,
    tryIt: 'Drag P around. Each colored region is closer to one endpoint. P snaps to the line when close, and only there do the two distances match.',
    viz: {
      view: { x: [-8, 8], y: [-5, 5] },
      points: {
        A: { x: -3.5, y: -1.5, color: 'blue', labelDir: [-14, 16], constrain: box(-7.5, 7.5, -4.5, 4.5) },
        B: { x: 3, y: 1.5, color: 'red', labelDir: [12, -16], constrain: box(-7.5, 7.5, -4.5, 4.5) },
        P: {
          x: 2, y: 3.5, color: 'purple',
          constrain: (p, s) => {
            const M = mid(s.A, s.B);
            const n = perp(sub(s.B, s.A));
            const foot = project(p, M, add(M, n));
            const q = dist(p, foot) < 0.3 ? foot : p;
            return [clamp(q.x, -7.5, 7.5), clamp(q.y, -4.5, 4.5)];
          },
        },
      },
      draw(g, s) {
        const { A, B, P } = s;
        const gap = dist(A, B);
        g.grid({ step: 1 });
        if (gap < 0.2) {
          g.text([0, 4.2], 'A and B coincide. Pull them apart.', { color: 'muted', align: 'center', size: 15 });
          return;
        }
        const M = mid(A, B);
        const d = unit(sub(B, A));
        const n = perp(d);
        const far = 40;
        const p1 = add(M, scale(n, far));
        const p2 = sub(M, scale(n, far));
        g.polygon([p1, p2, sub(p2, scale(d, far)), sub(p1, scale(d, far))], { color: 'blue', fill: true, fillAlpha: 0.1, stroke: false });
        g.polygon([p1, p2, add(p2, scale(d, far)), add(p1, scale(d, far))], { color: 'red', fill: true, fillAlpha: 0.1, stroke: false });
        g.line(p1, p2, { color: 'ink', width: 2.5 });
        g.segment(A, B, { color: 'ink', width: 3 });
        g.rightAngle(B, M, p1, { color: 'ink' });
        g.ticks(A, M, 1, { color: 'ink' });
        g.ticks(M, B, 1, { color: 'ink' });
        const pa = dist(P, A);
        const pb = dist(P, B);
        const eq = Math.abs(pa - pb) < 0.02;
        g.segment(P, A, { color: 'blue', width: 2, dash: true });
        g.segment(P, B, { color: 'red', width: 2, dash: true });
        if (eq) {
          g.ticks(P, A, 2, { color: 'green' });
          g.ticks(P, B, 2, { color: 'green' });
        }
        g.point(M, { color: 'ink', size: 4, label: 'M', labelDir: [10, 16] });
      },
      readout(s) {
        if (dist(s.A, s.B) < 0.2) return ['Two distinct endpoints are needed.'];
        const pa = dist(s.P, s.A);
        const pb = dist(s.P, s.B);
        const eq = Math.abs(pa - pb) < 0.02;
        return [`$PA = ${fmt(pa)},\\ PB = ${fmt(pb)}$`, eq ? '$P$ is on the bisector: equidistant.' : `$P$ is closer to $${pa < pb ? 'A' : 'B'}$.`];
      },
    },
    quiz: [
      { q: 'Point $P$ lies on the perpendicular bisector of $AB$, and $PA = 7$. What is $PB$?', options: ['$7$', '$14$', '$3.5$', 'It depends on $AB$'], answer: 0, explain: 'Every point on the perpendicular bisector is equidistant from $A$ and $B$, so $PB = PA = 7$.' },
      { q: 'If $PA = PB$, where must $P$ be?', options: ['On the perpendicular bisector of $AB$', 'On segment $AB$', 'At the midpoint of $AB$', 'On a line parallel to $AB$'], answer: 0, explain: 'The points equidistant from $A$ and $B$ are exactly the perpendicular bisector. The midpoint is only one of them.' },
      { q: 'Segment $AB$ has midpoint $M$ and length 6. Point $P$ on the perpendicular bisector has $PM = 4$. What is $PA$?', options: ['$5$', '$4$', '$7$', '$10$'], answer: 0, explain: 'Triangle $PMA$ has a right angle at $M$ with $MA = 3$ and $PM = 4$, so $PA = \\sqrt{3^2 + 4^2} = 5$.' },
    ],
  },
  {
    id: 'angle-bisectors',
    title: 'Angle Bisectors',
    tutorial: `An **angle bisector** cuts an angle into two equal halves. Any point on it is the same distance from the two sides of the angle, measured along perpendiculars. It also splits the opposite side in the ratio of the adjacent sides. All three bisectors of a triangle meet at the **incenter**, equally far from all three sides.`,
    tryIt: 'Slide P along the bisector from A and compare its two perpendicular distances. Then turn on all three bisectors and reshape the triangle.',
    viz: {
      view: { x: [-8.5, 8.5], y: [-5, 6] },
      params: {
        t: { label: 'Slide $P$', min: 0.05, max: 1, step: 0.01, value: 0.55, format: (v) => v.toFixed(2) },
        all: { label: 'All three bisectors', type: 'toggle', value: false },
      },
      points: {
        A: { x: -6, y: -3.5, color: 'blue', labelDir: [-16, 12], constrain: box(-8, 8, -4.5, 5) },
        B: { x: 6, y: -3.5, color: 'green', labelDir: [14, 12], constrain: box(-8, 8, -4.5, 5) },
        C: { x: 1.5, y: 4.5, color: 'red', labelDir: [12, -14], constrain: box(-8, 8, -4.5, 5) },
      },
      draw(g, s) {
        const { A, B, C } = s;
        g.polygon([A, B, C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.15 });
        if (collapsed(A, B, C)) {
          g.text([0, 5.5], FLAT, { color: 'muted', align: 'center', size: 15 });
          return;
        }
        const f = bisectorFacts(A, B, C, s.t);
        g.line(A, B, { color: 'faint', width: 1, dash: true });
        g.line(A, C, { color: 'faint', width: 1, dash: true });
        g.segment(A, f.D, { color: 'purple', width: 2.5 });
        const ang = angleAt(B, A, C) / DEG / 2;
        g.angle(B, A, f.D, { color: 'teal', radius: 32, label: `${fmt(ang, 1)}°`, size: 13 });
        g.angle(f.D, A, C, { color: 'orange', radius: 58, label: `${fmt(ang, 1)}°`, size: 13 });
        g.segment(f.P, f.E, { color: 'teal', width: 2.5 });
        g.segment(f.P, f.F, { color: 'orange', width: 2.5 });
        g.rightAngle(f.P, f.E, A, { color: 'teal', size: 12 });
        g.rightAngle(f.P, f.F, A, { color: 'orange', size: 12 });
        g.point(f.E, { color: 'teal', size: 3.5 });
        g.point(f.F, { color: 'orange', size: 3.5 });
        g.point(f.P, { color: 'purple', size: 6, label: 'P', labelDir: [10, -14] });
        g.point(f.D, { color: 'purple', size: 4, label: 'D', labelDir: [10, 14] });
        if (s.all) {
          const a = dist(B, C);
          const b = dist(A, C);
          const c = dist(A, B);
          const per = a + b + c;
          const I = { x: (a * A.x + b * B.x + c * C.x) / per, y: (a * A.y + b * B.y + c * C.y) / per };
          const r = (2 * polygonArea([A, B, C])) / per;
          g.segment(B, lineIntersect(B, I, A, C) ?? I, { color: 'muted', width: 1.5 });
          g.segment(C, lineIntersect(C, I, A, B) ?? I, { color: 'muted', width: 1.5 });
          g.circle(I, r, { color: 'green', width: 2, dash: true });
          g.point(I, { color: 'green', size: 5, label: 'I', labelDir: [10, 14] });
        }
      },
      readout(s) {
        if (collapsed(s.A, s.B, s.C)) return ['Too flat to bisect.'];
        const f = bisectorFacts(s.A, s.B, s.C, s.t);
        const ab = dist(s.A, s.B);
        const ac = dist(s.A, s.C);
        const bd = dist(s.B, f.D);
        const dc = dist(f.D, s.C);
        return [
          `$PE = ${fmt(dist(f.P, f.E))},\\ PF = ${fmt(dist(f.P, f.F))}$`,
          `$BD : DC = ${fmt(bd / dc)}$`,
          `$AB : AC = ${fmt(ab / ac)}$`,
        ];
      },
    },
    quiz: [
      { q: 'An angle of $64^\\circ$ is bisected. What is each half?', options: ['$32^\\circ$', '$64^\\circ$', '$128^\\circ$', '$116^\\circ$'], answer: 0, explain: 'A bisector creates two equal halves: $64^\\circ \\div 2 = 32^\\circ$.' },
      { q: 'Point $P$ is on the bisector of $\\angle A$ and is 5 units from one side of the angle. How far is it from the other side?', options: ['5 units', '10 units', '2.5 units', 'It depends on the angle'], answer: 0, explain: 'Every point on an angle bisector is equally far from the two sides, measured along perpendiculars.' },
      { q: 'In triangle $ABC$, $AB = 6$, $AC = 9$, $BC = 10$. The bisector from $A$ meets $BC$ at $D$. What is $BD$?', options: ['$4$', '$6$', '$5$', '$3$'], answer: 0, explain: 'The bisector gives $BD : DC = AB : AC = 2 : 3$. Splitting 10 in the ratio $2:3$ gives $BD = 4$ and $DC = 6$.' },
    ],
  },
];

// D is where the bisector from A meets BC; it splits BC in the ratio AB : AC.
function bisectorFacts(A, B, C, t) {
  const b = dist(A, C);
  const c = dist(A, B);
  const D = along(B, C, c / (b + c));
  const P = along(A, D, t);
  return { D, P, E: project(P, A, B), F: project(P, A, C) };
}

function classify(A, B, C) {
  const ab = dist(A, B);
  const bc = dist(B, C);
  const ca = dist(C, A);
  const tol = 0.06;
  const eqAB = Math.abs(ab - bc) < tol;
  const eqBC = Math.abs(bc - ca) < tol;
  const eqCA = Math.abs(ca - ab) < tol;
  const all = eqAB && eqBC && eqCA;
  const side = all ? 2 : eqAB || eqBC || eqCA ? 1 : 0;
  const m = Math.max(angleAt(B, A, C), angleAt(A, B, C), angleAt(A, C, B)) / DEG;
  const angle = m > 90.6 ? 2 : m >= 89.4 ? 1 : 0;
  return {
    side, angle, max: m,
    ab: all || eqAB || eqCA,
    bc: all || eqAB || eqBC,
    ca: all || eqBC || eqCA,
  };
}

const LABEL = { a: 'BC', b: 'CA', c: 'AB', A: '\\angle A', B: '\\angle B', C: '\\angle C' };
const KNOWN = {
  sss: ['a', 'b', 'c'],
  sas: ['c', 'b', 'A'],
  asa: ['A', 'c', 'B'],
  ssa: ['A', 'b', 'a'],
};
const UNKNOWN = { sss: ['A', 'B'], sas: ['a', 'B'], asa: ['b', 'C'], ssa: ['c', 'B'] };

function measure(A, B, C) {
  return {
    a: dist(B, C), b: dist(C, A), c: dist(A, B),
    A: angleAt(B, A, C) / DEG, B: angleAt(A, B, C) / DEG, C: angleAt(A, C, B) / DEG,
  };
}

// Rebuilds a triangle from only the three parts named by the test, with A' at the origin.
function buildCopy(A, B, C, mode) {
  const m = measure(A, B, C);
  const P = { x: 0, y: 0 };
  const Q = { x: m.c, y: 0 };
  const ra = m.A * DEG;
  if (mode === 'sss') {
    const cosA = clamp((m.b * m.b + m.c * m.c - m.a * m.a) / (2 * m.b * m.c), -1, 1);
    return { P, Q, R: polar(m.b, Math.acos(cosA)), alt: null };
  }
  if (mode === 'sas') return { P, Q, R: polar(m.b, ra), alt: null };
  if (mode === 'asa') {
    const R = lineIntersect(P, polar(1, ra), Q, add(Q, polar(1, Math.PI - m.B * DEG))) ?? polar(m.b, ra);
    return { P, Q, R, alt: null };
  }
  // SSA: angle A, side CA and side BC fix C, then B lies on the base line at distance BC from C.
  const R = polar(m.b, ra);
  const disc = Math.sqrt(Math.max(0, m.a * m.a - R.y * R.y));
  const x1 = R.x + disc;
  const x2 = R.x - disc;
  const chosen = Math.abs(x1 - m.c) < Math.abs(x2 - m.c) ? x1 : x2;
  const other = chosen === x1 ? x2 : x1;
  return { P, Q: { x: chosen, y: 0 }, R, alt: other > 0.15 && Math.abs(other - chosen) > 0.15 ? { x: other, y: 0 } : null };
}

// Turns a local copy-frame point into its position on the right side of the canvas.
function placer(copy, s) {
  const cx = (copy.P.x + copy.Q.x + copy.R.x) / 3;
  const cy = (copy.P.y + copy.Q.y + copy.R.y) / 3;
  const k = s.flip ? -1 : 1;
  const cs = Math.cos(s.rot * DEG);
  const sn = Math.sin(s.rot * DEG);
  return (p) => {
    const x = p.x - cx;
    const y = (p.y - cy) * k;
    return { x: 6.2 + x * cs - y * sn, y: x * sn + y * cs };
  };
}

function drawParts(g, A, B, C, known) {
  g.polygon([A, B, C], { color: 'ink', width: 1.5, fill: 'gold', fillAlpha: 0.15, stroke: false });
  const side = (p, q, key, color) => g.segment(p, q, { color: known.includes(key) ? color : 'muted', width: known.includes(key) ? 4.5 : 1.8 });
  side(B, C, 'a', 'blue');
  side(C, A, 'b', 'green');
  side(A, B, 'c', 'purple');
  const ang = (p, v, q, key) => { if (known.includes(key)) g.angle(p, v, q, { color: 'red', radius: 26, fill: true }); };
  ang(B, A, C, 'A');
  ang(A, B, C, 'B');
  ang(A, C, B, 'C');
}
