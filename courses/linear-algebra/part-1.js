import { add, cross, fmt, len, scale, sub, DEG } from '../../src/viz/mathutil.js';
import { arr, box, nonzero, fromCols, pair, tint, warpGrid, inView } from './helpers.js';

export default [
  {
    id: 'vectors-as-arrows',
    title: 'Vectors as Arrows',
    tutorial: `A **vector** is an arrow with a length and a direction. It does not care where it starts: any copy with the same length and direction is the same vector. We describe it by its **components**, how far it moves across and up, written $v = (x, y)$.`,
    tryIt: 'Drag the tip $v$ to change the vector, then drag the point $P$. The copy moves around, but its components stay the same.',
    viz: {
      view: { x: [-8, 8], y: [-6, 6] },
      points: {
        v: { x: 3, y: 2, color: 'blue', snap: 0.5, constrain: box(4, 3) },
        P: { x: -4, y: -3, color: 'purple', snap: 0.5, labelDir: [-14, 14], constrain: box(4, 3) },
      },
      draw(g, s) {
        const v = arr(s.v);
        const P = arr(s.P);
        const tip = add(P, v);
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        const legs = (o) => {
          const corner = [o[0] + v[0], o[1]];
          g.segment(o, corner, { color: 'red', width: 2, dash: true });
          g.segment(corner, add(o, v), { color: 'green', width: 2, dash: true });
          if (Math.abs(v[0]) > 0.4) g.text([o[0] + v[0] / 2, o[1]], fmt(v[0]), { color: 'red', size: 13, align: 'center', dy: v[1] >= 0 ? 16 : -8 });
          if (Math.abs(v[1]) > 0.4) g.text([corner[0], o[1] + v[1] / 2], fmt(v[1]), { color: 'green', size: 13, dx: v[0] >= 0 ? 8 : -8, align: v[0] >= 0 ? 'left' : 'right', baseline: 'middle' });
        };
        legs([0, 0]);
        legs(P);
        g.arrow([0, 0], v, { color: 'blue', width: 3 });
        g.arrow(P, tip, { color: 'purple', width: 3 });
        // The direction, measured from the positive x-axis like the readout.
        if (Math.hypot(v[0], v[1]) > 0.3) g.angle([1, 0], [0, 0], v, { color: 'blue', radius: 34, label: `${fmt(Math.atan2(v[1], v[0]) / DEG, 1)}°` });
      },
      readout(s) {
        const l = len(s.v);
        const out = [`$v = ${pair(s.v)}$`, `$|v| = ${fmt(l)}$`];
        out.push(l < 1e-9 ? 'The zero vector has no direction.' : `$\\text{direction } ${fmt(Math.atan2(s.v.y, s.v.x) / DEG, 1)}^\\circ$`);
        return out;
      },
    },
    quiz: [
      { q: 'A vector goes from the point $(1, 2)$ to the point $(4, 6)$. What are its components?', options: ['$(3, 4)$', '$(5, 8)$', '$(4, 6)$', '$(-3, -4)$'], answer: 0, explain: 'Subtract start from end: $(4 - 1,\\ 6 - 2) = (3, 4)$.' },
      { q: 'What is the length of $v = (3, 4)$?', options: ['$5$', '$7$', '$25$', '$\\sqrt{7}$'], answer: 0, explain: '$\\sqrt{3^2 + 4^2} = \\sqrt{25} = 5$.' },
      { q: 'Two arrows start at different points but have the same length and direction. How are they related?', options: ['They are the same vector', 'They are opposite vectors', 'They are different vectors', 'They are equal only if both start at the origin'], answer: 0, explain: 'A vector is defined by its length and direction, so where it is drawn does not matter.' },
    ],
  },
  {
    id: 'adding-vectors',
    title: 'Adding Vectors',
    tutorial: `To **add** two vectors, put the tail of the second at the tip of the first. The sum is the arrow from the start to the final tip. In components you just add: $$(a, b) + (c, d) = (a + c,\\ b + d)$$ Either order lands on the same tip, which is why a parallelogram appears.`,
    tryIt: 'Press play on the walk, or slide it by hand. The two dots take opposite routes around the parallelogram and meet at $u + v$.',
    viz: {
      view: { x: [-9, 9], y: [-7, 7] },
      params: {
        walk: { label: 'Walk', min: 0, max: 2, step: 0.01, value: 1.4, play: { speed: 0.5, loop: true } },
        diff: { label: 'Show u − v', type: 'toggle', value: false },
      },
      points: {
        u: { x: 3.5, y: 1, color: 'blue', snap: 0.5, constrain: box(4, 3) },
        v: { x: 1, y: 3, color: 'red', snap: 0.5, constrain: box(4, 3) },
      },
      draw(g, s) {
        const u = arr(s.u);
        const v = arr(s.v);
        const sum = arr(add(u, v));
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        g.polygon([[0, 0], u, sum, v], { color: 'green', fill: true, stroke: false, fillAlpha: 0.1 });
        g.arrow(u, sum, { color: 'red', width: 2, dash: true });
        g.arrow(v, sum, { color: 'blue', width: 2, dash: true });
        g.arrow([0, 0], u, { color: 'blue', width: 3 });
        g.arrow([0, 0], v, { color: 'red', width: 3 });
        g.arrow([0, 0], sum, { color: 'green', width: 3.5 });
        g.point(sum, { color: 'green', label: 'u + v', labelDir: [10, -12] });
        const route = (a, b) => (s.walk <= 1 ? scale(a, s.walk) : add(a, scale(b, s.walk - 1)));
        g.point(route(u, v), { color: 'blue', size: 6 });
        g.point(route(v, u), { color: 'red', size: 6 });
        if (s.diff) g.arrow(v, u, { color: 'purple', width: 3 });
      },
      readout(s) {
        const out = [`$u + v = ${pair(add(s.u, s.v))}$`];
        if (s.diff) out.push(`$u - v = ${pair(sub(s.u, s.v))}$`);
        return out;
      },
    },
    quiz: [
      { q: 'What is $(2, -1) + (3, 4)$?', options: ['$(5, 3)$', '$(6, -4)$', '$(5, 5)$', '$(-1, -5)$'], answer: 0, explain: 'Add each component: $(2 + 3,\\ -1 + 4) = (5, 3)$.' },
      { q: 'How does $u + v$ compare with $v + u$?', options: ['They are always the same vector', 'They have the same length but different directions', 'They are opposite vectors', 'They are equal only when $u$ and $v$ are perpendicular'], answer: 0, explain: 'Both routes around the parallelogram end at the same tip, so vector addition is commutative.' },
      { q: 'What is $(1, 5) - (4, 2)$?', options: ['$(-3, 3)$', '$(3, -3)$', '$(5, 7)$', '$(-3, 7)$'], answer: 0, explain: 'Subtract each component: $(1 - 4,\\ 5 - 2) = (-3, 3)$.' },
    ],
  },
  {
    id: 'scalar-multiples',
    title: 'Scalar Multiples',
    tutorial: `Multiplying a vector by a number $c$ is called **scaling**. Each component is multiplied by $c$, so the arrow gets $|c|$ times as long and stays on the same line through the origin. A negative $c$ flips it to point the other way, and $c = 0$ gives the zero vector.`,
    tryIt: 'Slide $c$ through 0 and watch the arrow shrink, vanish and flip. Then drag $v$ and notice that $cv$ never leaves the dashed line.',
    viz: {
      view: { x: [-10, 10], y: [-7, 7] },
      params: {
        c: { label: '$c$', min: -2.5, max: 2.5, step: 0.05, value: 1.5, play: { speed: 0.9, loop: true } },
      },
      points: {
        v: { x: 2.5, y: 1.5, color: 'blue', snap: 0.5, labelDir: [12, -14], constrain: nonzero(box(3, 2.5)) },
      },
      draw(g, s) {
        const v = arr(s.v);
        const cv = arr(scale(v, s.c));
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        g.line([0, 0], v, { color: 'muted', width: 1.5, dash: true });
        for (const k of [-2, -1, 2]) g.text(scale(v, k), `${k}v`, { color: 'muted', size: 13, dx: 8, dy: 14 });
        for (const k of [-2, -1, 0, 1, 2]) g.point(scale(v, k), { color: 'muted', size: 3 });
        g.arrow([0, 0], cv, { color: s.c < 0 ? 'orange' : 'green', width: 4 });
        g.arrow([0, 0], v, { color: 'blue', width: 2 });
        if (Math.abs(s.c) > 0.05) g.text(cv, 'cv', { color: s.c < 0 ? 'orange' : 'green', size: 16, math: true, dx: 10, dy: -8 });
      },
      readout(s) {
        return [
          `$cv = ${fmt(s.c)}\\,${pair(s.v)} = ${pair(scale(s.v, s.c))}$`,
          `$|cv| = |c|\\,|v| = ${fmt(Math.abs(s.c))} \\times ${fmt(len(s.v))} = ${fmt(Math.abs(s.c) * len(s.v))}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is $-2 \\cdot (3, -1)$?', options: ['$(-6, 2)$', '$(6, -2)$', '$(1, -3)$', '$(-6, -2)$'], answer: 0, explain: 'Multiply each component by $-2$: $(-2 \\cdot 3,\\ -2 \\cdot (-1)) = (-6, 2)$.' },
      { q: 'If $|v| = 5$, what is the length of $3v$?', options: ['$15$', '$8$', '$125$', '$\\frac{5}{3}$'], answer: 0, explain: 'Scaling by $c$ multiplies length by $|c|$: $3 \\times 5 = 15$.' },
      { q: 'Which vector is parallel to $(2, -4)$?', options: ['$(-1, 2)$', '$(2, 4)$', '$(4, 2)$', '$(-2, -4)$'], answer: 0, explain: '$(-1, 2) = -\\frac{1}{2}(2, -4)$, so it is a scalar multiple. The others are not.' },
    ],
  },
  {
    id: 'linear-combinations-span',
    title: 'Linear Combinations and Span',
    tutorial: `A **linear combination** of $u$ and $v$ is $au + bv$: scale each, then add. The set of everything you can reach this way is the **span**. Two nonzero vectors that are not parallel span the whole plane. Two parallel vectors span only a line.`,
    tryIt: 'Move the sliders until the green arrow reaches the target $T$. Then drag $v$ until it is parallel to $u$ and see which targets become impossible.',
    viz: {
      view: { x: [-11, 11], y: [-7, 7] },
      params: {
        a: { label: '$a$', min: -1.5, max: 1.5, step: 0.05, value: 0.5 },
        b: { label: '$b$', min: -1.5, max: 1.5, step: 0.05, value: 0.5 },
        reveal: { label: 'Show weights needed', type: 'toggle', value: false },
      },
      points: {
        u: { x: 2, y: 0.5, color: 'blue', snap: 0.5, labelDir: [12, 14], constrain: box(2.5, 2) },
        v: { x: 0.5, y: 2, color: 'red', snap: 0.5, labelDir: [12, -14], constrain: box(2.5, 2) },
        T: { x: 3.5, y: 2.75, color: 'gold', snap: 0.25, constrain: box(7, 6) },
      },
      draw(g, s) {
        const u = arr(s.u);
        const v = arr(s.v);
        const d = cross(u, v);
        const first = arr(scale(u, s.a));
        const sum = arr(add(first, scale(v, s.b)));
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        if (Math.abs(d) > 1e-9) {
          tint(g, 'green');
          for (let i = -4; i <= 4; i++) {
            for (let j = -4; j <= 4; j++) {
              const p = arr(add(scale(u, i), scale(v, j)));
              if (inView(g, p)) g.point(p, { color: 'faint', size: 2.5 });
            }
          }
        } else {
          const dir = len(u) > 1e-9 ? u : v;
          if (len(dir) > 1e-9) g.line([0, 0], dir, { color: 'green', width: 7, alpha: 0.3 });
        }
        g.arrow([0, 0], u, { color: 'blue', width: 2 });
        g.arrow([0, 0], v, { color: 'red', width: 2 });
        g.arrow([0, 0], first, { color: 'blue', width: 2, dash: [3, 4] });
        g.arrow(first, sum, { color: 'red', width: 2, dash: [3, 4] });
        g.arrow([0, 0], sum, { color: 'green', width: 3.5 });
        g.point(sum, { color: 'green', size: 5 });
      },
      readout(s) {
        const u = arr(s.u);
        const v = arr(s.v);
        const T = arr(s.T);
        const d = cross(u, v);
        const sum = add(scale(u, s.a), scale(v, s.b));
        const out = [`$au + bv = ${pair(sum)}$`, `$\\text{distance to } T = ${fmt(len(sub(T, sum)))}$`];
        if (Math.abs(d) > 1e-9) {
          out.push('Span: the whole plane');
          if (s.reveal) out.push(`$T$ needs $a = ${fmt(cross(T, v) / d)},\\ b = ${fmt(cross(u, T) / d)}$`);
        } else if (len(u) < 1e-9 && len(v) < 1e-9) {
          out.push('Span: just the origin');
        } else {
          const dir = len(u) > 1e-9 ? u : v;
          out.push(`Span: a line. $T$ is ${Math.abs(cross(dir, T)) < 1e-9 ? 'on it' : 'off it, so unreachable'}.`);
        }
        return out;
      },
    },
    quiz: [
      { q: 'If $u = (1, 2)$ and $v = (3, -1)$, what is $2u - v$?', options: ['$(-1, 5)$', '$(5, 3)$', '$(-1, 3)$', '$(7, 0)$'], answer: 0, explain: '$2u = (2, 4)$, and $(2, 4) - (3, -1) = (-1, 5)$.' },
      { q: 'What is the span of $(1, 2)$ and $(2, 4)$?', options: ['A line through the origin', 'The whole plane', 'Just the origin', 'Two separate lines'], answer: 0, explain: '$(2, 4) = 2(1, 2)$, so every combination is a multiple of $(1, 2)$. Those fill one line.' },
      { q: 'How can $(5, -1)$ be written using $(1, 0)$ and $(0, 1)$?', options: ['$5(1, 0) - 1(0, 1)$', '$-1(1, 0) + 5(0, 1)$', '$5(1, 0) + 1(0, 1)$', 'It cannot, because weights must be positive'], answer: 0, explain: '$5(1, 0) - (0, 1) = (5, -1)$. Weights can be any real number.' },
    ],
  },
  {
    id: 'linear-independence',
    title: 'Linear Independence',
    tutorial: `Vectors are **linearly independent** when none of them is a combination of the others. Equivalently, the only way to make $au + bv + cw = 0$ is with all weights zero. In the plane, two non-parallel vectors are independent, but three vectors never are: the third is always redundant.`,
    tryIt: 'With two vectors, drag $v$ onto the dashed line through $u$. Then switch to three vectors and watch the weighted arrows close into a loop back to the origin.',
    viz: {
      view: { x: [-9, 9], y: [-7, 7] },
      params: {
        count: { label: 'Vectors', type: 'select', value: 'two', options: { two: 'Two', three: 'Three' } },
      },
      points: {
        u: { x: 3, y: 1, color: 'blue', snap: 0.5, constrain: nonzero(box(4, 3)) },
        v: { x: 1, y: 2.5, color: 'red', snap: 0.5, constrain: box(4, 3) },
        w: { x: -2.5, y: 1.5, color: 'purple', snap: 0.5, visible: (s) => s.count === 'three', constrain: box(4, 3) },
      },
      draw(g, s) {
        const u = arr(s.u);
        const v = arr(s.v);
        const w = arr(s.w);
        const d = cross(u, v);
        const indep = Math.abs(d) > 1e-9;
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        if (indep) tint(g, 'green', 0.08);
        g.line([0, 0], u, { color: 'muted', width: 1.5, dash: true });
        g.arrow([0, 0], u, { color: 'blue', width: 3 });
        g.arrow([0, 0], v, { color: 'red', width: 3 });
        if (s.count === 'three') {
          g.arrow([0, 0], w, { color: 'purple', width: 3 });
          if (indep) {
            const alpha = cross(w, v) / d;
            const beta = cross(u, w) / d;
            const p1 = arr(scale(u, alpha));
            if (Math.max(Math.abs(alpha), Math.abs(beta)) <= 4) {
              g.arrow([0, 0], p1, { color: 'blue', width: 2, dash: [4, 4] });
              g.arrow(p1, w, { color: 'red', width: 2, dash: [4, 4] });
              g.polygon([[0, 0], p1, w], { color: 'purple', fill: true, stroke: false, fillAlpha: 0.14 });
            } else {
              g.text([0, 0], 'u and v are nearly parallel: the weights are huge', { color: 'muted', size: 14, dy: 60, align: 'center' });
            }
          }
        }
      },
      readout(s) {
        const u = arr(s.u);
        const v = arr(s.v);
        const w = arr(s.w);
        const d = cross(u, v);
        const indep = Math.abs(d) > 1e-9;
        if (s.count === 'two') {
          if (indep) return [`$u_xv_y - u_yv_x = ${fmt(d)}$`, 'Independent: not parallel'];
          const k = v[0] * u[0] + v[1] * u[1];
          return [`$v = ${fmt(k / (u[0] * u[0] + u[1] * u[1]))}\\,u$`, 'Dependent: $v$ is a multiple of $u$'];
        }
        if (indep) {
          const alpha = cross(w, v) / d;
          const beta = cross(u, w) / d;
          return [`$w = ${fmt(alpha)}\\,u + ${fmt(beta)}\\,v$`, 'Three vectors: dependent'];
        }
        return ['$u$ and $v$ are parallel, so these are dependent'];
      },
    },
    quiz: [
      { q: 'Are $(1, 3)$ and $(2, 6)$ linearly independent?', options: ['No, because $(2, 6) = 2(1, 3)$', 'Yes, because their entries are different', 'Yes, because neither one is zero', 'No, because they are in the same quadrant'], answer: 0, explain: 'One is a multiple of the other, so they lie on one line and are dependent.' },
      { q: 'What is the largest number of linearly independent vectors in the plane?', options: ['$2$', '$3$', '$1$', 'There is no limit'], answer: 0, explain: 'The plane is 2-dimensional. A third vector can always be written using two independent ones.' },
      { q: 'Let $u = (1, 0)$, $v = (0, 1)$, $w = (2, 3)$. Which relation holds?', options: ['$2u + 3v - w = 0$', '$2u + 3v + w = 0$', '$3u + 2v - w = 0$', '$u + v - w = 0$'], answer: 0, explain: '$2(1, 0) + 3(0, 1) = (2, 3) = w$, so $2u + 3v - w = 0$.' },
    ],
  },
  {
    id: 'basis-coordinates',
    title: 'Basis and Coordinates',
    tutorial: `A **basis** is a set of independent vectors that spans the space, so every point has exactly one recipe. If $b_1, b_2$ is a basis and $P = c_1 b_1 + c_2 b_2$, then $(c_1, c_2)$ are the **coordinates** of $P$ in that basis. A different basis gives different coordinates for the same point.`,
    tryIt: 'Hold $P$ still and drag $b_1$ and $b_2$. The skewed grid changes and so do the coordinates, while $P$ itself never moves.',
    viz: {
      view: { x: [-9, 9], y: [-7, 7] },
      points: {
        b1: { x: 2, y: 0.5, color: 'blue', snap: 0.5, label: 'b₁', constrain: box(3.5, 3) },
        b2: { x: -0.5, y: 1.5, color: 'red', snap: 0.5, label: 'b₂', labelDir: [-14, -14], constrain: box(3.5, 3) },
        P: { x: 3, y: 4, color: 'gold', snap: 0.5, constrain: box(7, 5.5) },
      },
      draw(g, s) {
        const b1 = arr(s.b1);
        const b2 = arr(s.b2);
        const P = arr(s.P);
        const d = cross(b1, b2);
        g.grid({ step: 1 });
        g.axes({ step: 1 });
        if (Math.abs(d) > 1e-9) {
          warpGrid(g, fromCols(b1, b2), { color: 'purple', alpha: 0.4, n: 20 });
          const c1 = cross(P, b2) / d;
          const c2 = cross(b1, P) / d;
          if (Math.max(Math.abs(c1), Math.abs(c2)) <= 8) {
            const corner = arr(scale(b1, c1));
            g.arrow([0, 0], corner, { color: 'blue', width: 3 });
            g.arrow(corner, P, { color: 'red', width: 3 });
          }
        }
        g.arrow([0, 0], b1, { color: 'blue', width: 3 });
        g.arrow([0, 0], b2, { color: 'red', width: 3 });
      },
      readout(s) {
        const d = cross(s.b1, s.b2);
        if (Math.abs(d) <= 1e-9) return [`$P = ${pair(s.P)}$`, 'These vectors are parallel, so they are not a basis.'];
        return [`$\\text{standard: } ${pair(s.P)}$`, `$\\text{in this basis: } ${pair([cross(s.P, s.b2) / d, cross(s.b1, s.P) / d])}$`];
      },
    },
    quiz: [
      { q: 'With basis $b_1 = (1, 1)$, $b_2 = (1, -1)$, what are the coordinates of $P = (3, 1)$?', options: ['$(2, 1)$', '$(1, 2)$', '$(3, 1)$', '$(4, 2)$'], answer: 0, explain: 'Solve $c_1 + c_2 = 3$ and $c_1 - c_2 = 1$, giving $c_1 = 2$, $c_2 = 1$. Check: $2(1, 1) + (1, -1) = (3, 1)$.' },
      { q: 'Which pair is a basis of the plane?', options: ['$(1, 2)$ and $(2, 1)$', '$(1, 2)$ and $(2, 4)$', '$(0, 0)$ and $(1, 0)$', '$(3, -3)$ and $(-1, 1)$'], answer: 0, explain: 'Only $(1, 2)$ and $(2, 1)$ are not parallel. The others contain a zero vector or a multiple.' },
      { q: 'In a given basis, how many coordinate pairs does a point have?', options: ['Exactly one', 'Exactly two', 'Infinitely many', 'It depends on the point'], answer: 0, explain: 'Spanning gives at least one recipe, and independence means at most one, so there is exactly one.' },
    ],
  },
];
