import { dist, angleAt, DEG, fmt, polar, along, clamp, mid, rotate, lerp, unit, sub, add, polygonArea, cross, lineIntersect, round } from '../../src/viz/mathutil.js';

// Sets the range of t for which A + t(B - A) stays inside the box.
const clipT = (A, B, box) => {
  let lo = -20;
  let hi = 20;
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  if (Math.abs(dx) > 1e-9) {
    const a = (box.x0 - A.x) / dx;
    const b = (box.x1 - A.x) / dx;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  if (Math.abs(dy) > 1e-9) {
    const a = (box.y0 - A.y) / dy;
    const b = (box.y1 - A.y) / dy;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  }
  return [lo, hi];
};

// A handle that slides along a circle of radius r around the origin, in whole degrees.
const onArc = (r, lo, hi) => (p) => {
  let a = Math.atan2(p.y, p.x) / DEG;
  if (a < -90) a += 360;
  return polar(r, clamp(Math.round(a), lo, hi) * DEG);
};

const degOf = (p) => Math.round(Math.atan2(p.y, p.x) / DEG);

// Signed sweep from direction a0 to direction a1, taking the short way round.
const sweep = (a0, a1) => {
  let d = a1 - a0;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
};

const dir = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);

// Angles of a triangle in degrees to one decimal, adjusted so that they add up to exactly 180.
const triAngles = (A, B, C) => {
  const a = round(angleAt(B, A, C) / DEG, 1);
  const b = round(angleAt(A, B, C) / DEG, 1);
  return [a, b, round(180 - a - b, 1)];
};

const collapsed = (A, B, C) => polygonArea([A, B, C]) < 0.4;

export default [
  {
    id: 'points-lines-segments',
    title: 'Points, Lines and Rays',
    tutorial: `A **point** marks a location and has no size. Two points determine exactly one **line**, which runs on forever in both directions. A **segment** is the part between the two points, and a **ray** starts at one point and runs forever through the other.`,
    tryIt: 'Switch between the three kinds of object, then slide P past B and back behind A. Watch which objects still contain P.',
    viz: {
      view: { x: [-8, 8], y: [-5, 5] },
      params: {
        kind: { label: 'Show', type: 'select', value: 'segment', options: { line: 'Line', ray: 'Ray', segment: 'Segment' } },
        t: { label: 'Slide $P$', min: -1, max: 2, step: 0.05, value: 1.5, format: (v) => v.toFixed(2) },
      },
      points: {
        A: { x: -3, y: -1.5, color: 'blue', labelDir: [-14, 16], constrain: (p) => [clamp(p.x, -7.5, 7.5), clamp(p.y, -4.5, 4.5)] },
        B: { x: 3, y: 1.5, color: 'red', labelDir: [12, -16], constrain: (p) => [clamp(p.x, -7.5, 7.5), clamp(p.y, -4.5, 4.5)] },
      },
      draw(g, s) {
        g.grid({ step: 1 });
        if (dist(s.A, s.B) < 0.05) {
          g.text([0, 4], 'A and B coincide. Pull them apart.', { color: 'muted', align: 'center', size: 15 });
          return;
        }
        const o = { color: 'ink', width: 3 };
        if (s.kind === 'line') g.line(s.A, s.B, o);
        else if (s.kind === 'ray') g.ray(s.A, s.B, o);
        else g.segment(s.A, s.B, o);
        g.line(s.A, s.B, { color: 'faint', width: 1, dash: true });
        const [lo, hi] = clipT(s.A, s.B, { x0: -7.8, x1: 7.8, y0: -4.8, y1: 4.8 });
        const t = clamp(s.t, lo, hi);
        const inside = s.kind === 'line' || (s.kind === 'ray' ? t >= 0 : t >= 0 && t <= 1);
        g.point(along(s.A, s.B, t), { color: inside ? 'green' : 'orange', size: 6, label: 'P', labelDir: [10, -14] });
      },
      readout(s) {
        if (dist(s.A, s.B) < 0.05) return ['Two distinct points are needed to fix a line.'];
        const [lo, hi] = clipT(s.A, s.B, { x0: -7.8, x1: 7.8, y0: -4.8, y1: 4.8 });
        const t = clamp(s.t, lo, hi);
        const yes = (b) => (b ? 'yes' : 'no');
        const length = s.kind === 'segment' ? `$AB = ${fmt(dist(s.A, s.B))}$` : `$\\text{Length of the ${s.kind}: } \\infty$`;
        return [length, `$P$ on line: **yes**, on ray $AB$: **${yes(t >= 0)}**, on segment $AB$: **${yes(t >= 0 && t <= 1)}**`];
      },
    },
    quiz: [
      { q: 'How many different lines pass through two distinct points?', options: ['Exactly one', 'Exactly two', 'None', 'Infinitely many'], answer: 0, explain: 'Two distinct points determine exactly one line.' },
      { q: 'Which object has a finite, measurable length?', options: ['A segment', 'A ray', 'A line', 'None of them'], answer: 0, explain: 'A segment has two endpoints. Rays and lines continue forever.' },
      { q: 'Point $P$ is on line $AB$ but past $A$, on the side away from $B$. Which object contains $P$?', options: ['Line $AB$ only', 'Ray $AB$ and line $AB$', 'Segment $AB$ and line $AB$', 'Segment $AB$, ray $AB$ and line $AB$'], answer: 0, explain: 'Ray $AB$ starts at $A$ and heads toward $B$, so anything behind $A$ is off the ray and off the segment. It is still on the line.' },
    ],
  },
  {
    id: 'measuring-angles',
    title: 'Measuring Angles',
    tutorial: `An **angle** is the amount of turn between two rays that share a vertex. A full turn is $360^\\circ$. An angle is **acute** below $90^\\circ$, **right** at exactly $90^\\circ$, **obtuse** between $90^\\circ$ and $180^\\circ$, and **straight** at $180^\\circ$. A protractor reads the turn directly.`,
    tryIt: 'Drag P around the protractor and watch the angle change its name. Can you land on exactly 90°?',
    viz: {
      view: { x: [-6, 6], y: [-1.5, 5.5] },
      points: {
        P: {
          x: 4 * Math.cos(50 * DEG), y: 4 * Math.sin(50 * DEG), color: 'red',
          constrain: (p) => {
            const a = p.y < 0 ? (p.x < 0 ? Math.PI : 0) : Math.atan2(p.y, p.x);
            return polar(4, Math.round(a / DEG) * DEG);
          },
        },
      },
      draw(g, s) {
        const O = [0, 0];
        const X = [4, 0];
        g.arc(O, 4, 0, Math.PI, { color: 'faint', width: 1 });
        for (let d = 0; d <= 180; d += 10) {
          const inner = d % 30 === 0 ? 3.7 : 3.85;
          g.segment(polar(inner, d * DEG), polar(4, d * DEG), { color: 'muted', width: 1 });
          if (d % 30 === 0) g.text(polar(4.45, d * DEG), `${d}°`, { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
        }
        const deg = Math.round(angleAt(s.P, O, X) / DEG);
        g.segment(O, X, { color: 'ink', width: 3 });
        g.segment(O, s.P, { color: 'red', width: 3 });
        if (deg === 90) g.rightAngle(X, O, s.P, { color: 'green', size: 22 });
        else if (deg < 180) g.angle(X, O, s.P, { color: 'blue', radius: 44, fill: true });
        else g.arc(O, 1, 0, Math.PI, { color: 'blue' });
        g.point(O, { label: 'O', labelDir: [-14, 16] });
      },
      readout(s) {
        const deg = Math.round(angleAt(s.P, [0, 0], [4, 0]) / DEG);
        const name = deg === 0 ? 'zero' : deg < 90 ? 'acute' : deg === 90 ? 'right' : deg < 180 ? 'obtuse' : 'straight';
        return [`$\\theta = ${deg}^\\circ$`, `This angle is **${name}**.`];
      },
    },
    quiz: [
      { q: 'An angle measures $127^\\circ$. What type is it?', options: ['Obtuse', 'Acute', 'Right', 'Straight'], answer: 0, explain: 'It lies between $90^\\circ$ and $180^\\circ$, so it is obtuse.' },
      { q: 'How many degrees are in a straight angle?', options: ['$180^\\circ$', '$90^\\circ$', '$360^\\circ$', '$270^\\circ$'], answer: 0, explain: 'A straight angle is a half turn, which is $180^\\circ$.' },
      { q: 'How many right angles make one full turn?', options: ['4', '2', '3', '6'], answer: 0, explain: '$360^\\circ \\div 90^\\circ = 4$.' },
    ],
  },
  {
    id: 'angle-pairs',
    title: 'Angle Pairs',
    tutorial: `Two angles are **complementary** if they add to $90^\\circ$, and **supplementary** if they add to $180^\\circ$. When two lines cross, the angles opposite each other are **vertical angles**, and they are always equal. Each one and its neighbor form a straight line, so both are supplementary to the same angle.`,
    tryIt: 'Pick each kind of pair and drag P. The total never changes, and in the crossing lines the opposite angles stay matched.',
    viz: {
      view: { x: [-7, 7], y: [-6, 6] },
      params: {
        mode: { label: 'Pair', type: 'select', value: 'comp', options: { comp: 'Complementary', supp: 'Supplementary', vert: 'Vertical' } },
      },
      points: {
        C: { x: 5 * Math.cos(35 * DEG), y: 5 * Math.sin(35 * DEG), color: 'red', label: 'P', visible: (s) => s.mode === 'comp', constrain: onArc(5, 8, 82) },
        S: { x: 5 * Math.cos(65 * DEG), y: 5 * Math.sin(65 * DEG), color: 'red', label: 'P', visible: (s) => s.mode === 'supp', constrain: onArc(5, 8, 172) },
        V: { x: 5 * Math.cos(55 * DEG), y: 5 * Math.sin(55 * DEG), color: 'red', label: 'P', visible: (s) => s.mode === 'vert', constrain: onArc(5, 8, 172) },
      },
      draw(g, s) {
        const O = [0, 0];
        const wedge = (from, to, color, name) => {
          g.sector(O, 2.4, from * DEG, to * DEG, { color, fill: true, stroke: false });
          g.arc(O, 2.4, from * DEG, to * DEG, { color, width: 2 });
          g.text(polar(3.3, ((from + to) / 2) * DEG), `${name} = ${Math.round(Math.abs(to - from))}°`, { color, size: 15, bold: true, align: 'center', baseline: 'middle' });
        };
        const ink = { color: 'ink', width: 3 };
        if (s.mode === 'comp') {
          const d = degOf(s.C);
          g.segment(O, [5.5, 0], ink);
          g.segment(O, [0, 5.5], ink);
          g.segment(O, s.C, { color: 'red', width: 3 });
          wedge(0, d, 'blue', 'a');
          wedge(d, 90, 'green', 'b');
          g.rightAngle([1, 0], O, [0, 1], { color: 'ink', size: 16 });
        } else if (s.mode === 'supp') {
          const d = degOf(s.S);
          g.segment([-5.5, 0], [5.5, 0], ink);
          g.segment(O, s.S, { color: 'red', width: 3 });
          wedge(0, d, 'blue', 'a');
          wedge(d, 180, 'green', 'b');
        } else {
          const d = degOf(s.V);
          const far = polar(5.8, d * DEG);
          g.segment([-5.8, 0], [5.8, 0], ink);
          g.segment([-far.x, -far.y], far, { color: 'red', width: 3 });
          wedge(0, d, 'blue', 'a');
          wedge(d, 180, 'green', 'b');
          wedge(180, 180 + d, 'blue', 'c');
          wedge(180 + d, 360, 'green', 'd');
        }
        g.point(O, { label: 'O', labelDir: [-16, 18] });
      },
      readout(s) {
        if (s.mode === 'comp') {
          const d = degOf(s.C);
          return [`$a + b = ${d}^\\circ + ${90 - d}^\\circ = 90^\\circ$`];
        }
        if (s.mode === 'supp') {
          const d = degOf(s.S);
          return [`$a + b = ${d}^\\circ + ${180 - d}^\\circ = 180^\\circ$`];
        }
        const d = degOf(s.V);
        return [`$a = c = ${d}^\\circ$`, `$b = d = ${180 - d}^\\circ$`, `$a + b = 180^\\circ$`];
      },
    },
    quiz: [
      { q: 'What is the complement of a $34^\\circ$ angle?', options: ['$56^\\circ$', '$146^\\circ$', '$34^\\circ$', '$66^\\circ$'], answer: 0, explain: 'Complementary angles add to $90^\\circ$, and $90^\\circ - 34^\\circ = 56^\\circ$.' },
      { q: 'What is the supplement of a $112^\\circ$ angle?', options: ['$68^\\circ$', '$22^\\circ$', '$112^\\circ$', '$248^\\circ$'], answer: 0, explain: 'Supplementary angles add to $180^\\circ$, and $180^\\circ - 112^\\circ = 68^\\circ$.' },
      { q: 'Two lines cross. A pair of vertical angles measure $(3x - 20)^\\circ$ and $(x + 40)^\\circ$. What is $x$?', options: ['$30$', '$10$', '$40$', '$20$'], answer: 0, explain: 'Vertical angles are equal: $3x - 20 = x + 40$, so $2x = 60$ and $x = 30$. Both angles then measure $70^\\circ$.' },
    ],
  },
  {
    id: 'parallel-lines-transversals',
    title: 'Parallel Lines and Transversals',
    tutorial: `A **transversal** is a line that crosses two other lines. When those two lines are parallel, **corresponding** angles are equal, **alternate interior** angles are equal, and **co-interior** angles add to $180^\\circ$. If the lines are not parallel, none of these hold. That makes each one a test for parallel lines.`,
    tryIt: 'Drag the transversal and notice the pair stays matched. Then tilt the lower line away from 0° and watch the match break.',
    viz: {
      view: { x: [-8, 8], y: [-5.5, 4.5] },
      params: {
        pair: { label: 'Pair', type: 'select', value: 'alt', options: { corr: 'Corresponding', alt: 'Alternate interior', co: 'Co-interior' } },
        tilt: { label: 'Tilt lower line', min: -15, max: 15, step: 1, value: 0, format: (v) => `${v}°` },
      },
      points: {
        P: { x: 1.5, y: 2, color: 'red', labelDir: [10, -16], constrain: (p) => [clamp(p.x, -4, 4), 2] },
        Q: { x: -2, y: -4, color: 'red', labelDir: [12, 6], constrain: (p) => [clamp(p.x, -4, 4), -4] },
      },
      draw(g, s) {
        const P = s.P;
        const Q = s.Q;
        const C2 = { x: 0, y: -1.5 };
        const u = { x: Math.cos(s.tilt * DEG), y: Math.sin(s.tilt * DEG) };
        const d = unit(sub(Q, P));
        const X2 = lineIntersect(P, Q, C2, add(C2, u));
        g.line([-8, 2], [8, 2], { color: 'ink', width: 3 });
        g.line(sub(C2, u), add(C2, u), { color: s.tilt === 0 ? 'ink' : 'orange', width: 3 });
        g.line(P, Q, { color: 'muted', width: 2 });
        if (s.tilt === 0) {
          g.arrow([5.6, 2], [6.3, 2], { color: 'ink', width: 3 });
          g.arrow([5.6, -1.5], [6.3, -1.5], { color: 'ink', width: 3 });
        }
        if (!X2) return;
        const right = { x: 1, y: 0 };
        const a1 = add(P, right);
        const a2 = add(P, d);
        let b1;
        let b2;
        if (s.pair === 'corr') { b1 = add(X2, u); b2 = add(X2, d); }
        else if (s.pair === 'alt') { b1 = sub(X2, u); b2 = sub(X2, d); }
        else { b1 = add(X2, u); b2 = sub(X2, d); }
        const degA = Math.round(angleAt(a1, P, a2) / DEG);
        const degB = Math.round(angleAt(b1, X2, b2) / DEG);
        g.angle(a1, P, a2, { color: 'blue', radius: 34, fill: true, label: `${degA}°`, size: 14 });
        g.angle(b1, X2, b2, { color: 'red', radius: 34, fill: true, label: `${degB}°`, size: 14 });
      },
      readout(s) {
        const u = { x: Math.cos(s.tilt * DEG), y: Math.sin(s.tilt * DEG) };
        const C2 = { x: 0, y: -1.5 };
        const X2 = lineIntersect(s.P, s.Q, C2, add(C2, u));
        if (!X2) return ['The transversal is parallel to the lower line.'];
        const d = unit(sub(s.Q, s.P));
        let b1;
        let b2;
        if (s.pair === 'corr') { b1 = add(X2, u); b2 = add(X2, d); }
        else if (s.pair === 'alt') { b1 = sub(X2, u); b2 = sub(X2, d); }
        else { b1 = add(X2, u); b2 = sub(X2, d); }
        const degA = Math.round(angleAt(add(s.P, { x: 1, y: 0 }), s.P, add(s.P, d)) / DEG);
        const degB = Math.round(angleAt(b1, X2, b2) / DEG);
        const parallel = s.tilt === 0;
        if (s.pair === 'co') {
          return [`$${degA}^\\circ + ${degB}^\\circ = ${degA + degB}^\\circ$`, parallel ? 'Lines parallel, so the pair adds to $180^\\circ$.' : 'Not parallel, so the sum is not $180^\\circ$.'];
        }
        return [`$${degA}^\\circ$ and $${degB}^\\circ$`, parallel ? 'Lines parallel, so the pair is equal.' : 'Not parallel, so the pair differs.'];
      },
    },
    quiz: [
      { q: 'Two parallel lines are cut by a transversal. One alternate interior angle is $72^\\circ$. What is the other?', options: ['$72^\\circ$', '$108^\\circ$', '$18^\\circ$', '$144^\\circ$'], answer: 0, explain: 'Alternate interior angles between parallel lines are equal, so it is also $72^\\circ$.' },
      { q: 'Two parallel lines are cut by a transversal. One co-interior angle is $65^\\circ$. What is the other?', options: ['$115^\\circ$', '$65^\\circ$', '$25^\\circ$', '$130^\\circ$'], answer: 0, explain: 'Co-interior angles between parallel lines add to $180^\\circ$, and $180^\\circ - 65^\\circ = 115^\\circ$.' },
      { q: 'Between parallel lines, a pair of corresponding angles measure $(3x + 10)^\\circ$ and $(5x - 30)^\\circ$. What is $x$?', options: ['$20$', '$10$', '$40$', '$15$'], answer: 0, explain: 'Corresponding angles are equal: $3x + 10 = 5x - 30$, so $2x = 40$ and $x = 20$. Each angle is $70^\\circ$.' },
    ],
  },
  {
    id: 'triangle-angle-sum',
    title: 'The Triangle Angle Sum',
    tutorial: `The three angles of any triangle add to the same total, however the triangle is shaped: $$\\angle A + \\angle B + \\angle C = 180^\\circ$$ To see why, draw a line through $C$ parallel to $AB$. Alternate interior angles carry $A$ and $B$ up beside $C$, and the three together form a straight line.`,
    tryIt: 'Press play on the slider to carry the angles to C. Then reshape the triangle and repeat. They always fill a straight line.',
    viz: {
      view: { x: [-9.5, 9.5], y: [-6, 7] },
      params: {
        t: { label: 'Carry angles to $C$', min: 0, max: 1, step: 0.01, value: 0, play: { speed: 0.35, loop: false } },
      },
      points: {
        A: { x: -5, y: -3, color: 'blue', labelDir: [-16, 12], constrain: (p) => [clamp(p.x, -8, 8), clamp(p.y, -4.5, 5.5)] },
        B: { x: 5, y: -3, color: 'green', labelDir: [14, 12], constrain: (p) => [clamp(p.x, -8, 8), clamp(p.y, -4.5, 5.5)] },
        C: { x: 1, y: 3.5, color: 'red', labelDir: [14, -14], constrain: (p) => [clamp(p.x, -8, 8), clamp(p.y, -4.5, 5.5)] },
      },
      draw(g, s) {
        const { A, B, C } = s;
        g.grid({ step: 1 });
        g.polygon([A, B, C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.2 });
        if (collapsed(A, B, C)) {
          g.text([0, 6.2], 'Too flat to be a triangle. Pull the points apart.', { color: 'muted', align: 'center', size: 15 });
          return;
        }
        const r = Math.min(1.5, 0.3 * Math.min(dist(A, B), dist(B, C), dist(C, A)));
        const orient = cross(sub(B, A), sub(C, A)) > 0 ? 1 : -1;
        const [da, db, dc] = triAngles(A, B, C);
        const wedge = (V, n1, n2, about, phi, color, text) => {
          const a0 = dir(V, n1);
          const d = sweep(a0, dir(V, n2));
          const c = about ? rotate(V, phi, about) : V;
          const start = a0 + phi;
          g.sector(c, r, start, start + d, { color, fill: true, fillAlpha: 0.45, stroke: false });
          g.arc(c, r, start, start + d, { color, width: 2 });
          g.text(polar(r + 0.55, start + d / 2, c), `${text}°`, { color, size: 13, bold: true, align: 'center', baseline: 'middle' });
        };
        wedge(C, A, B, null, 0, 'red', dc);
        wedge(A, B, C, mid(A, C), -orient * Math.PI * s.t, 'blue', da);
        wedge(B, A, C, mid(B, C), orient * Math.PI * s.t, 'green', db);
        if (s.t > 0.98) {
          const d = unit(sub(B, A));
          g.line(C, add(C, d), { color: 'muted', width: 2, dash: true });
        }
      },
      readout(s) {
        if (collapsed(s.A, s.B, s.C)) return ['A flat triangle has no angles to compare.'];
        const [a, b, c] = triAngles(s.A, s.B, s.C);
        return [`$${fmt(a, 1)}^\\circ + ${fmt(b, 1)}^\\circ + ${fmt(c, 1)}^\\circ = 180^\\circ$`];
      },
    },
    quiz: [
      { q: 'Two angles of a triangle are $48^\\circ$ and $77^\\circ$. What is the third?', options: ['$55^\\circ$', '$125^\\circ$', '$65^\\circ$', '$305^\\circ$'], answer: 0, explain: '$180^\\circ - 48^\\circ - 77^\\circ = 55^\\circ$.' },
      { q: 'A triangle has angles $x$, $2x$ and $3x$. What is the largest angle?', options: ['$90^\\circ$', '$60^\\circ$', '$30^\\circ$', '$120^\\circ$'], answer: 0, explain: '$x + 2x + 3x = 180^\\circ$, so $x = 30^\\circ$ and the largest angle is $3x = 90^\\circ$.' },
      { q: 'Why can a triangle not have two right angles?', options: ['The two right angles would already use $180^\\circ$, leaving nothing for the third', 'Right angles only appear in squares', 'Two right angles would make the sides equal', 'A triangle can have two right angles'], answer: 0, explain: 'Two right angles total $180^\\circ$, so the third angle would have to be $0^\\circ$, which is impossible.' },
    ],
  },
  {
    id: 'exterior-angle-theorem',
    title: 'The Exterior Angle Theorem',
    tutorial: `Extend one side of a triangle past a vertex and you create an **exterior angle**. It equals the sum of the two angles at the other vertices, the **remote interior** angles: $$\\text{exterior} = \\angle A + \\angle B$$ The diagram moves both remote angles into the exterior angle, and they fill it exactly.`,
    tryIt: 'Press play to move the two angles over to C. Then drag A or C. The gold arc always fits the two colored wedges.',
    viz: {
      view: { x: [-8.5, 9], y: [-4, 6.5] },
      params: {
        t: { label: 'Move angles', min: 0, max: 1, step: 0.01, value: 0, play: { speed: 0.35, loop: false } },
      },
      points: {
        A: { x: -1, y: 4, color: 'blue', labelDir: [-14, -14], constrain: (p) => [clamp(p.x, -5.5, 5.5), clamp(p.y, 0.5, 5)] },
        C: { x: 1.5, y: -2, color: 'red', labelDir: [-2, 22], constrain: (p) => [clamp(p.x, -2, 3), -2] },
      },
      draw(g, s) {
        const { A, C } = s;
        const B = { x: -6, y: -2 };
        const D = { x: 8.2, y: -2 };
        g.polygon([A, B, C], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.15 });
        g.segment(C, D, { color: 'ink', width: 3, dash: true });
        g.point(B, { color: 'green', label: 'B', labelDir: [-16, 12] });
        g.point(D, { color: 'muted', label: 'D', labelDir: [-6, 20] });
        const r = Math.min(1.4, 0.3 * Math.min(dist(A, B), dist(B, C), dist(A, C)));
        const thetaB = dir(B, A);
        const thetaE = dir(C, A);
        g.arc(C, r + 0.4, 0, thetaE, { color: 'gold', width: 4 });
        const cB = { x: lerp(B.x, C.x, s.t), y: B.y };
        g.sector(cB, r, 0, thetaB, { color: 'green', fill: true, fillAlpha: 0.45, stroke: false });
        g.arc(cB, r, 0, thetaB, { color: 'green', width: 2 });
        const phi = -Math.PI * s.t;
        const cA = rotate(A, phi, mid(A, C));
        const a0 = dir(A, B);
        const d = sweep(a0, dir(A, C));
        g.sector(cA, r, a0 + phi, a0 + phi + d, { color: 'blue', fill: true, fillAlpha: 0.45, stroke: false });
        g.arc(cA, r, a0 + phi, a0 + phi + d, { color: 'blue', width: 2 });
        // Values inside the wedges so they ride along when the wedges move to C;
        // the exterior angle's value sits just outside the gold arc.
        g.angleLabel(cB, 0.6 * r, 0, thetaB, { color: 'green', gap: 0 });
        g.angleLabel(cA, 0.6 * r, a0 + phi, d, { color: 'blue', gap: 0 });
        g.angleLabel(C, r + 0.4, 0, thetaE, { color: 'gold', size: 15 });
        if (s.t > 0.98) g.line(C, add(C, sub(A, B)), { color: 'muted', width: 1.5, dash: true });
      },
      readout(s) {
        const B = { x: -6, y: -2 };
        const a = round(angleAt(B, s.A, s.C) / DEG, 1);
        const b = round(angleAt(s.A, B, s.C) / DEG, 1);
        const ext = round(a + b, 1);
        return [`$\\angle A + \\angle B = ${fmt(a, 1)}^\\circ + ${fmt(b, 1)}^\\circ$`, `Exterior angle at $C$ $= ${fmt(ext, 1)}^\\circ$`, `Interior angle at $C$ $= ${fmt(180 - ext, 1)}^\\circ$`];
      },
    },
    quiz: [
      { q: 'The remote interior angles of a triangle are $40^\\circ$ and $65^\\circ$. What is the exterior angle?', options: ['$105^\\circ$', '$75^\\circ$', '$25^\\circ$', '$180^\\circ$'], answer: 0, explain: 'The exterior angle equals the sum of the two remote interior angles: $40^\\circ + 65^\\circ = 105^\\circ$.' },
      { q: 'An exterior angle is $120^\\circ$ and one remote interior angle is $50^\\circ$. What is the other remote interior angle?', options: ['$70^\\circ$', '$60^\\circ$', '$10^\\circ$', '$130^\\circ$'], answer: 0, explain: '$120^\\circ - 50^\\circ = 70^\\circ$.' },
      { q: 'The remote interior angles are $(2x + 10)^\\circ$ and $(x + 20)^\\circ$, and the exterior angle is $120^\\circ$. What is $x$?', options: ['$30$', '$40$', '$50$', '$20$'], answer: 0, explain: '$(2x + 10) + (x + 20) = 120$, so $3x + 30 = 120$ and $x = 30$.' },
    ],
  },
];
