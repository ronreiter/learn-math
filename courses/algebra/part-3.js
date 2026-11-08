import { clamp, fmt, lerp, rotate } from '../../src/viz/mathutil.js';

// ---- helpers for the rotating strip pieces ----------------------------------
function rotatedRect(center, w, h, angle) {
  const c = center;
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([dx, dy]) => {
    const p = rotate([dx, dy], angle);
    return [c[0] + p.x, c[1] + p.y];
  });
}

const TRINOMIALS = {
  a: { b: 5, c: 6, label: 'x² + 5x + 6' },
  b: { b: 7, c: 12, label: 'x² + 7x + 12' },
  c: { b: 6, c: 8, label: 'x² + 6x + 8' },
  d: { b: 8, c: 15, label: 'x² + 8x + 15' },
  e: { b: 9, c: 14, label: 'x² + 9x + 14' },
  f: { b: 6, c: 9, label: 'x² + 6x + 9' },
};

function factorPairs(c) {
  const out = [];
  for (let d = 1; d * d <= c; d++) if (c % d === 0) out.push([d, c / d]);
  return out;
}

function polyTex(a, b, c) {
  let t = '';
  if (a === 1) t += 'x^2';
  else if (a === -1) t += '-x^2';
  else t += `${fmt(a)}x^2`;
  if (Math.abs(b) > 1e-9) t += `${b > 0 ? ' + ' : ' - '}${Math.abs(b) === 1 ? '' : fmt(Math.abs(b))}x`;
  if (Math.abs(c) > 1e-9) t += `${c > 0 ? ' + ' : ' - '}${fmt(Math.abs(c))}`;
  return t;
}

// (x - h) written for TeX, handling the sign of h.
const shiftTex = (h) => (Math.abs(h) < 1e-9 ? 'x' : h > 0 ? `x - ${fmt(h)}` : `x + ${fmt(-h)}`);

export default [
  {
    id: 'binomial-area-model',
    title: 'Multiplying Binomials with Area',
    tutorial: `A product of two sums is the area of a rectangle with those sides. Cut the rectangle along each added piece and you get four smaller rectangles, one for each pair of terms. $$(x+a)(x+b) = x^2 + (a+b)x + ab$$ The two middle pieces are the like terms that combine.`,
    tryIt: 'Drag the corner to change $a$ and $b$. The two middle pieces always add up to the coefficient $(a+b)$ of $x$.',
    viz: {
      view: { x: [-1.5, 10.5], y: [-1.5, 10.5] },
      params: {
        x: { label: '$x$', min: 1, max: 5, step: 0.5, value: 4 },
      },
      points: {
        K: {
          x: 7, y: 6, color: 'red', label: false, snap: 0.5,
          constrain: (p, s) => [clamp(p.x, s.x + 0.5, s.x + 4), clamp(p.y, s.x + 0.5, s.x + 4)],
        },
      },
      draw(g, s) {
        const x = s.x;
        const a = clamp(s.K.x - x, 0.5, 4);
        const b = clamp(s.K.y - x, 0.5, 4);
        s.K.x = x + a;
        s.K.y = x + b;
        const lab = (px, py, str, color) => g.text([px, py], str, { color, size: 16, align: 'center', baseline: 'middle', bold: true, halo: false });
        g.rect(0, 0, x, x, { color: 'blue', fill: true, width: 2 });
        lab(x / 2, x / 2, 'x²', 'blue');
        g.rect(x, 0, a, x, { color: 'orange', fill: true, width: 2 });
        lab(x + a / 2, x / 2, `${fmt(a)}x`, 'orange');
        g.rect(0, x, x, b, { color: 'green', fill: true, width: 2 });
        lab(x / 2, x + b / 2, `${fmt(b)}x`, 'green');
        g.rect(x, x, a, b, { color: 'red', fill: true, width: 2 });
        lab(x + a / 2, x + b / 2, fmt(a * b), 'red');
        const side = (px, py, str) => g.text([px, py], str, { color: 'ink', size: 15, align: 'center', baseline: 'middle' });
        side(x / 2, -0.5, 'x');
        side(x + a / 2, -0.5, fmt(a));
        side(-0.55, x / 2, 'x');
        side(-0.55, x + b / 2, fmt(b));
      },
      readout(s) {
        const x = s.x;
        const a = clamp(s.K.x - x, 0.5, 4);
        const b = clamp(s.K.y - x, 0.5, 4);
        return [
          `$(x + ${fmt(a)})(x + ${fmt(b)}) = ${polyTex(1, a + b, a * b)}$`,
          `At $x = ${fmt(x)}$: $${fmt(x + a)} \\times ${fmt(x + b)} = ${fmt((x + a) * (x + b))}$`,
          `Pieces: $${fmt(x * x)} + ${fmt(a * x)} + ${fmt(b * x)} + ${fmt(a * b)} = ${fmt((x + a) * (x + b))}$`,
        ];
      },
    },
    quiz: [
      { q: 'Expand $(x + 3)(x + 5)$.', options: ['$x^2 + 8x + 15$', '$x^2 + 15$', '$x^2 + 15x + 8$', '$x^2 + 8x + 8$'], answer: 0, explain: 'The four pieces are $x^2$, $5x$, $3x$, and $15$. Combining gives $x^2 + 8x + 15$.' },
      { q: 'In the area model of $(x + 4)(x + 7)$, what is the area of the corner piece with no $x$?', options: ['$28$', '$11$', '$4x$', '$7x$'], answer: 0, explain: 'The corner has sides 4 and 7, so its area is $4 \\times 7 = 28$.' },
      { q: 'Expand $(x - 2)(x + 6)$.', options: ['$x^2 + 4x - 12$', '$x^2 - 4x - 12$', '$x^2 + 4x + 12$', '$x^2 - 12$'], answer: 0, explain: '$x^2 + 6x - 2x - 12 = x^2 + 4x - 12$.' },
    ],
  },
  {
    id: 'factoring-trinomials',
    title: 'Factoring Trinomials',
    tutorial: `To factor $x^2 + bx + c$, find two numbers that add to $b$ and multiply to $c$. With tiles, split the $b$ strips into two groups, $p$ on the right and $q$ on top. The corner then has room for exactly $pq$ unit squares, so the rectangle closes only when $pq$ equals $c$.`,
    tryIt: 'Slide $p$ until the corner fills perfectly and the leftover pile is gone. Try the perfect-square trinomial too.',
    viz: {
      view: { x: [-1, 19], y: [-1.2, 13.5] },
      params: {
        tri: {
          label: 'Trinomial', type: 'select', value: 'a',
          options: { a: 'x²+5x+6', b: 'x²+7x+12', c: 'x²+6x+8', d: 'x²+8x+15', e: 'x²+9x+14', f: 'x²+6x+9' },
        },
        p: { label: '$p$ strips on the right', min: 0, max: 9, step: 1, value: 1 },
      },
      draw(g, s) {
        const t = TRINOMIALS[s.tri];
        const L = 3;
        const p = clamp(Math.round(s.p), 0, t.b);
        const q = t.b - p;
        const need = p * q;
        const fits = need === t.c;
        g.rect(0, 0, L, L, { color: 'blue', fill: true, width: 2 });
        g.text([L / 2, L / 2], 'x²', { color: 'blue', size: 20, align: 'center', baseline: 'middle', bold: true, halo: false });
        for (let i = 0; i < p; i++) g.rect(L + i, 0, 1, L, { color: 'orange', fill: true, width: 1.5 });
        for (let j = 0; j < q; j++) g.rect(0, L + j, L, 1, { color: 'green', fill: true, width: 1.5 });
        let placed = 0;
        for (let j = 0; j < q; j++) {
          for (let i = 0; i < p; i++) {
            const filled = placed < t.c;
            g.rect(L + i, L + j, 1, 1, { color: filled ? 'gold' : 'faint', fill: filled ? true : false, width: 1.5, dash: filled ? undefined : [4, 4] });
            if (filled) placed++;
          }
        }
        const loose = Math.max(0, t.c - need);
        const lx = 13.2;
        g.text([lx, 12.8], `Pairs for ${t.c}`, { color: 'ink', size: 15, baseline: 'middle', bold: true });
        factorPairs(t.c).forEach(([u, v], idx) => {
          const hit = u + v === t.b;
          g.text([lx, 12 - idx * 0.8], `${u} × ${v}, sum ${u + v}`, { color: hit ? 'green' : 'muted', size: 14, baseline: 'middle', bold: hit });
        });
        if (loose > 0) {
          g.text([lx, 7.7], `${loose} tiles loose`, { color: 'red', size: 14, baseline: 'middle', bold: true });
          for (let i = 0; i < loose; i++) {
            const col = i % 5;
            const row = Math.floor(i / 5);
            g.rect(lx + col * 0.85, 6.5 - row * 0.85, 0.75, 0.75, { color: 'gold', fill: true, width: 1.5 });
          }
        } else if (need > t.c) {
          g.text([lx, 7.7], `${need - t.c} empty corner slots`, { color: 'red', size: 14, baseline: 'middle', bold: true });
        }
        g.text([9, -0.75], fits ? `Fits exactly: (x + ${p})(x + ${q})` : `Corner holds ${need}, there are ${t.c} tiles`, { color: fits ? 'green' : 'ink', size: 17, align: 'center', baseline: 'middle', bold: true });
      },
      readout(s) {
        const t = TRINOMIALS[s.tri];
        const p = clamp(Math.round(s.p), 0, t.b);
        const q = t.b - p;
        const lines = [`$p = ${p}, \\; q = ${q}$`, `$p + q = ${p + q}$, $pq = ${p * q}$`];
        lines.push(p * q === t.c ? `$${polyTex(1, t.b, t.c)} = (x + ${p})(x + ${q})$` : `Need $pq = ${t.c}$.`);
        return lines;
      },
    },
    quiz: [
      { q: 'Factor $x^2 + 7x + 10$.', options: ['$(x + 2)(x + 5)$', '$(x + 1)(x + 10)$', '$(x + 3)(x + 4)$', '$(x + 7)(x + 10)$'], answer: 0, explain: '$2 + 5 = 7$ and $2 \\times 5 = 10$.' },
      { q: 'Factor $x^2 - x - 6$.', options: ['$(x - 3)(x + 2)$', '$(x + 3)(x - 2)$', '$(x - 1)(x - 6)$', '$(x - 6)(x + 1)$'], answer: 0, explain: 'We need numbers with sum $-1$ and product $-6$: those are $-3$ and $2$.' },
      { q: 'Factor $x^2 - 9x + 20$.', options: ['$(x - 4)(x - 5)$', '$(x + 4)(x + 5)$', '$(x - 10)(x - 2)$', '$(x - 1)(x - 20)$'], answer: 0, explain: 'We need numbers with sum $-9$ and product $20$: those are $-4$ and $-5$.' },
    ],
  },
  {
    id: 'difference-of-squares',
    title: 'Difference of Squares',
    tutorial: `Cut a small square of side $b$ from the corner of a large square of side $a$. What remains has area $a^2 - b^2$. Slide the strip around and it becomes one rectangle $a + b$ tall and $a - b$ wide. $$a^2 - b^2 = (a + b)(a - b)$$ So any difference of two squares factors.`,
    tryIt: 'Press play on the slide. The total area never changes, so both expressions must be equal.',
    viz: {
      view: { x: [-1.5, 9], y: [-1, 11.5] },
      params: {
        a: { label: '$a$', min: 2, max: 6, step: 0.5, value: 5 },
        b: { label: '$b$', min: 0.5, max: 4, step: 0.5, value: 2 },
        t: { label: 'Slide', min: 0, max: 1, step: 0.01, value: 0, play: { speed: 0.3, loop: true } },
      },
      draw(g, s) {
        const a = s.a;
        const b = Math.min(s.b, a - 0.5);
        const w = a - b;
        g.rect(a - b, a - b, b, b, { color: 'faint', width: 1.5, dash: true });
        g.rect(0, 0, w, a, { color: 'blue', fill: true, width: 2 });
        const c = [lerp(w + b / 2, w / 2, s.t), lerp(w / 2, a + b / 2, s.t)];
        const pts = rotatedRect(c, b, w, (s.t * Math.PI) / 2);
        g.polygon(pts, { color: 'red', fill: true, width: 2 });
        const label = (p, str) => g.text(p, str, { color: 'ink', size: 15, align: 'center', baseline: 'middle', bold: true });
        if (s.t < 0.5) {
          label([a / 2, -0.5], `a = ${fmt(a)}`);
          label([a - b / 2, a + 0.4], `b = ${fmt(b)}`);
        } else {
          label([w / 2, -0.5], `a − b = ${fmt(w)}`);
          label([-1.05, a / 2], `a + b = ${fmt(a + b)}`);
        }
      },
      readout(s) {
        const a = s.a;
        const b = Math.min(s.b, a - 0.5);
        return [
          `$a^2 - b^2 = ${fmt(a * a)} - ${fmt(b * b)} = ${fmt(a * a - b * b)}$`,
          `$(a + b)(a - b) = ${fmt(a + b)} \\times ${fmt(a - b)} = ${fmt((a + b) * (a - b))}$`,
        ];
      },
    },
    quiz: [
      { q: 'Factor $x^2 - 49$.', options: ['$(x + 7)(x - 7)$', '$(x - 7)^2$', '$(x + 7)^2$', '$(x + 49)(x - 1)$'], answer: 0, explain: 'It is a difference of squares with $a = x$ and $b = 7$.' },
      { q: 'What is $101^2 - 99^2$?', options: ['$400$', '$4$', '$2$', '$200$'], answer: 0, explain: '$(101 + 99)(101 - 99) = 200 \\times 2 = 400$.' },
      { q: 'Which of these is not a difference of two squares?', options: ['$x^2 + 16$', '$x^2 - 16$', '$4x^2 - 1$', '$x^2 - 100$'], answer: 0, explain: '$x^2 + 16$ is a sum of squares, and it does not factor over the real numbers.' },
    ],
  },
  {
    id: 'completing-the-square',
    title: 'Completing the Square',
    tutorial: `The expression $x^2 + bx$ is a square plus a strip of width $b$. Cut the strip in half and move one half to the top. The shape is now almost a square, missing a corner of side $b/2$. Adding that corner, worth $(b/2)^2$, makes a true square of side $x + b/2$.`,
    tryIt: 'Slide the strip halfway and watch it swing into place. Then turn on the corner to complete the square.',
    viz: {
      view: { x: [-1.5, 13.5], y: [-1.5, 11] },
      params: {
        x: { label: '$x$', min: 1, max: 6, step: 0.5, value: 4 },
        b: { label: '$b$', min: 1, max: 6, step: 0.5, value: 4 },
        t: { label: 'Move half', min: 0, max: 1, step: 0.01, value: 1, play: { speed: 0.35, loop: true } },
        corner: { label: 'Add the corner', type: 'toggle', value: false },
      },
      draw(g, s) {
        const x = s.x;
        const b = s.b;
        const half = b / 2;
        g.rect(0, 0, x, x, { color: 'blue', fill: true, width: 2 });
        g.text([x / 2, x / 2], 'x²', { color: 'blue', size: 20, align: 'center', baseline: 'middle', bold: true, halo: false });
        g.rect(x, 0, half, x, { color: 'orange', fill: true, width: 2 });
        const c = [lerp(x + (3 * b) / 4, x / 2, s.t), lerp(x / 2, x + b / 4, s.t)];
        g.polygon(rotatedRect(c, half, x, (s.t * Math.PI) / 2), { color: 'green', fill: true, width: 2 });
        const filled = s.corner && s.t > 0.98;
        g.rect(x, x, half, half, { color: filled ? 'red' : 'faint', fill: filled ? 'red' : false, fillAlpha: filled ? 0.25 : 0, width: filled ? 2 : 1.5, dash: filled ? undefined : true });
        if (filled) g.text([x + half / 2, x + half / 2], fmt(half * half), { color: 'red', size: 15, align: 'center', baseline: 'middle', bold: true, halo: false });
        const lab = (p, str) => g.text(p, str, { color: 'ink', size: 15, align: 'center', baseline: 'middle' });
        lab([x / 2, -0.55], 'x');
        lab([x + half / 2, -0.55], `b/2 = ${fmt(half)}`);
        lab([-0.6, x / 2], 'x');
        if (s.t > 0.5) lab([-0.6, x + half / 2], `${fmt(half)}`);
      },
      readout(s) {
        const x = s.x;
        const b = s.b;
        const half = b / 2;
        return [
          `$x^2 + ${fmt(b)}x = ${fmt(x * x + b * x)}$`,
          `Corner: $(\\tfrac{${fmt(b)}}{2})^2 = ${fmt(half * half)}$`,
          `$(x + ${fmt(half)})^2 = ${fmt((x + half) ** 2)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What number completes the square for $x^2 + 10x$?', options: ['$25$', '$100$', '$10$', '$5$'], answer: 0, explain: 'Add $(10/2)^2 = 25$.' },
      { q: 'What is $x^2 + 6x + 9$ as a square?', options: ['$(x + 3)^2$', '$(x + 9)^2$', '$(x + 6)^2$', '$(x + 3)(x + 6)$'], answer: 0, explain: 'Half of 6 is 3, and $(x + 3)^2 = x^2 + 6x + 9$.' },
      { q: 'Solve $x^2 + 6x = 16$ by completing the square.', options: ['$x = 2$ or $x = -8$', '$x = -2$ or $x = 8$', '$x = 2$ only', '$x = 5$ or $x = -5$'], answer: 0, explain: 'Add 9: $(x + 3)^2 = 25$, so $x + 3 = \\pm 5$, giving $x = 2$ or $x = -8$.' },
    ],
  },
  {
    id: 'parabolas-vertex-form',
    title: 'Parabolas and Vertex Form',
    tutorial: `Every parabola can be written in **vertex form** $y = a(x - h)^2 + k$. The vertex $(h, k)$ is the turning point, and $a$ controls the opening: above zero it opens up, below zero down, and a larger $|a|$ makes it narrower. Moving $h$ and $k$ slides the same curve without changing its shape.`,
    tryIt: 'Drag V around the plane. Then change $a$ and flip it downward, watching the expanded form update.',
    viz: {
      view: { x: [-8, 8], y: [-8, 8] },
      params: {
        a: { label: '$|a|$', min: 0.25, max: 3, step: 0.25, value: 1 },
        down: { label: 'Open downward', type: 'toggle', value: false },
      },
      points: {
        V: { x: 1, y: -2, color: 'red', labelDir: [12, 20], snap: 0.5, constrain: (p) => [clamp(p.x, -6, 6), clamp(p.y, -6, 6)] },
      },
      draw(g, s) {
        g.grid({ step: 1 });
        g.axes({ step: 1, xLabel: 'x', yLabel: 'y' });
        const A = s.down ? -s.a : s.a;
        const h = s.V.x;
        const k = s.V.y;
        g.line([h, -8], [h, 8], { color: 'faint', dash: true, width: 1.5 });
        g.plot((x) => A * (x - h) ** 2 + k, { color: 'blue', width: 3 });
        g.polyline([[h, k], [h + 1, k], [h + 1, k + A]], { color: 'teal', width: 2.5 });
        g.polyline([[h, k], [h - 1, k], [h - 1, k + A]], { color: 'teal', width: 2.5 });
        g.text([h + 1, k + A / 2], `${fmt(A)}`, { color: 'teal', size: 13, dx: 6, baseline: 'middle', bold: true });
      },
      readout(s) {
        const A = s.down ? -s.a : s.a;
        const h = s.V.x;
        const k = s.V.y;
        return [
          `$y = ${A === 1 ? '' : A === -1 ? '-' : fmt(A)}(${shiftTex(h)})^2 ${k >= 0 ? '+' : '-'} ${fmt(Math.abs(k))}$`,
          `$y = ${polyTex(A, -2 * A * h, A * h * h + k)}$`,
          `Vertex: $(${fmt(h)}, ${fmt(k)})$, opens ${A > 0 ? 'up' : 'down'}.`,
        ];
      },
    },
    quiz: [
      { q: 'What is the vertex of $y = 2(x - 3)^2 + 5$?', options: ['$(3, 5)$', '$(-3, 5)$', '$(5, 3)$', '$(3, -5)$'], answer: 0, explain: 'The form $a(x - h)^2 + k$ has vertex $(h, k) = (3, 5)$.' },
      { q: 'Which is the vertex form of $y = x^2 - 4x + 7$?', options: ['$y = (x - 2)^2 + 3$', '$y = (x + 2)^2 + 3$', '$y = (x - 4)^2 + 7$', '$y = (x - 2)^2 + 7$'], answer: 0, explain: '$x^2 - 4x + 4 = (x - 2)^2$, and $7 - 4 = 3$.' },
      { q: 'Describe $y = -\\frac{1}{2}(x + 1)^2 + 4$.', options: ['Opens down with maximum value $4$', 'Opens up with minimum value $4$', 'Opens down with maximum value $-4$', 'Opens up with minimum value $-1$'], answer: 0, explain: 'A negative $a$ opens downward, and the vertex $(-1, 4)$ gives the maximum value $4$.' },
    ],
  },
  {
    id: 'quadratic-formula',
    title: 'The Quadratic Formula',
    tutorial: `Completing the square on $ax^2 + bx + c = 0$ gives a formula for both solutions: $$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$ The first part, $-b/(2a)$, is the center of the parabola. The square root part is how far each root sits from that center, one on each side, so the two roots are symmetric about it.`,
    tryIt: 'Slide $b$ to move the center, then slide $c$ and watch the two roots spread out from it or vanish.',
    viz: {
      view: { x: [-10, 10], y: [-13, 13], lockAspect: false },
      params: {
        a: { label: '$|a|$', min: 0.5, max: 3, step: 0.25, value: 1 },
        down: { label: 'Open downward', type: 'toggle', value: false },
        b: { label: '$b$', min: -4, max: 4, step: 0.5, value: -2 },
        c: { label: '$c$', min: -4, max: 4, step: 0.5, value: -3 },
      },
      draw(g, s) {
        const A = s.down ? -s.a : s.a;
        const b = s.b;
        const c = s.c;
        const D = b * b - 4 * A * c;
        const xc = -b / (2 * A);
        g.grid({ step: 2 });
        g.axes({ xStep: 2, yStep: 2, xLabel: 'x', yLabel: 'y' });
        g.line([xc, -13], [xc, 13], { color: 'purple', width: 2, dash: true });
        g.plot((x) => A * x * x + b * x + c, { color: 'blue', width: 3 });
        g.text([xc, 11.5], `center ${fmt(xc)}`, { color: 'purple', size: 14, align: 'center', baseline: 'middle', bold: true });
        if (D >= 0) {
          const half = Math.sqrt(D) / (2 * s.a);
          const r1 = xc - half;
          const r2 = xc + half;
          g.arrow([xc, 0], [r1, 0], { color: 'red', width: 3 });
          g.arrow([xc, 0], [r2, 0], { color: 'red', width: 3 });
          g.point([r1, 0], { color: 'red', size: 6 });
          g.point([r2, 0], { color: 'red', size: 6 });
          g.text([(xc + r2) / 2, 0], `± ${fmt(half)}`, { color: 'red', size: 14, align: 'center', dy: -16, baseline: 'middle', bold: true });
        } else {
          g.text([0, -11.5], 'Square root of a negative: no real roots', { color: 'red', size: 15, align: 'center', baseline: 'middle', bold: true });
        }
      },
      readout(s) {
        const A = s.down ? -s.a : s.a;
        const b = s.b;
        const c = s.c;
        const D = b * b - 4 * A * c;
        const xc = -b / (2 * A);
        const lines = [`$a = ${fmt(A)},\\; b = ${fmt(b)},\\; c = ${fmt(c)}$`, `$b^2 - 4ac = ${fmt(D)}$`];
        if (D >= 0) {
          const half = Math.sqrt(D) / (2 * Math.abs(A));
          lines.push(`$x = ${fmt(xc)} \\pm ${fmt(half)}$`, `$x = ${fmt(xc - half)}$ or $x = ${fmt(xc + half)}$`);
        } else {
          lines.push('No real solutions.');
        }
        return lines;
      },
    },
    quiz: [
      { q: 'Solve $x^2 - 5x + 6 = 0$.', options: ['$x = 2$ or $x = 3$', '$x = -2$ or $x = -3$', '$x = 1$ or $x = 6$', '$x = -1$ or $x = 6$'], answer: 0, explain: '$b^2 - 4ac = 25 - 24 = 1$, so $x = \\frac{5 \\pm 1}{2}$, giving 2 and 3.' },
      { q: 'In $2x^2 + 3x - 1 = 0$, what is $b^2 - 4ac$?', options: ['$17$', '$1$', '$13$', '$-1$'], answer: 0, explain: '$3^2 - 4(2)(-1) = 9 + 8 = 17$.' },
      { q: 'Solve $x^2 + 2x - 1 = 0$.', options: ['$x = -1 \\pm \\sqrt{2}$', '$x = 1 \\pm \\sqrt{2}$', '$x = -2 \\pm \\sqrt{2}$', '$x = -1 \\pm 2$'], answer: 0, explain: '$x = \\frac{-2 \\pm \\sqrt{4 + 4}}{2} = \\frac{-2 \\pm 2\\sqrt{2}}{2} = -1 \\pm \\sqrt{2}$.' },
    ],
  },
];
