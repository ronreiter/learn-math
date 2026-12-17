import { DEG, TAU, clamp, fmt, polar, round } from '../../src/viz/mathutil.js';

const norm = (a) => ((a % TAU) + TAU) % TAU;
const sgn = (v) => (round(v, 6) < 0 ? '-' : '+');

export default [
  {
    id: 'right-triangle-ratios',
    title: 'Right-Triangle Ratios',
    tutorial: `Pick an acute angle $\\theta$ in a right triangle and name the sides from its point of view: **opposite**, **adjacent**, **hypotenuse**. The ratios $$\\sin\\theta = \\frac{\\text{opp}}{\\text{hyp}},\\quad \\cos\\theta = \\frac{\\text{adj}}{\\text{hyp}},\\quad \\tan\\theta = \\frac{\\text{opp}}{\\text{adj}}$$ depend only on the angle, never on the size of the triangle. SOH-CAH-TOA is the memory aid.`,
    tryIt: 'Drag B to change the angle, then move the copy slider. The copy has very different sides but exactly the same ratio.',
    viz: {
      view: { x: [-1, 15], y: [-1.2, 7.2] },
      params: {
        ratio: { label: 'Ratio', type: 'select', value: 'sin', options: { sin: 'sine', cos: 'cosine', tan: 'tangent' } },
        k: { label: 'Copy size', min: 0.3, max: 1.1, step: 0.05, value: 0.6 },
      },
      points: {
        B: {
          x: 5 * Math.cos(35 * DEG), y: 5 * Math.sin(35 * DEG), color: 'purple', labelDir: [10, -14],
          constrain: (p) => polar(clamp(Math.hypot(p.x, p.y), 2, 6), clamp(Math.atan2(p.y, p.x), 10 * DEG, 80 * DEG)),
        },
      },
      draw(g, s) {
        const h = Math.hypot(s.B.x, s.B.y);
        const a = Math.atan2(s.B.y, s.B.x);
        const used = { sin: ['opp', 'hyp'], cos: ['adj', 'hyp'], tan: ['opp', 'adj'] }[s.ratio];
        const tri = (ox, hyp, name) => {
          const O = [ox, 0];
          const C = [ox + hyp * Math.cos(a), 0];
          const B = [C[0], hyp * Math.sin(a)];
          const side = (p, q, key, color) => g.segment(p, q, { color, width: used.includes(key) ? 5 : 2, alpha: used.includes(key) ? 1 : 0.45 });
          g.polygon([O, C, B], { color: 'gold', fill: true, fillAlpha: 0.12, stroke: false });
          side(O, C, 'adj', 'blue');
          side(C, B, 'opp', 'red');
          side(O, B, 'hyp', 'purple');
          g.rightAngle(O, C, B, { color: 'ink', size: 11 });
          g.angle(C, O, B, { color: 'green', radius: 34, fill: true, label: 'θ', size: 15 });
          g.text([(O[0] + C[0]) / 2, 0], `adj ${fmt(hyp * Math.cos(a))}`, { color: 'blue', align: 'center', baseline: 'top', dy: 8, size: 13 });
          g.text([C[0], B[1] / 2], `opp ${fmt(hyp * Math.sin(a))}`, { color: 'red', align: 'left', baseline: 'middle', dx: 9, size: 13 });
          g.text([(O[0] + B[0]) / 2, B[1] / 2], `hyp ${fmt(hyp)}`, { color: 'purple', align: 'right', baseline: 'bottom', dx: -8, dy: -6, size: 13 });
          // A pixel offset, not a world one, so the caption clears the adj label at any zoom.
          if (name) g.text([ox, 0], name, { color: 'muted', align: 'left', baseline: 'top', dy: 30, size: 13 });
        };
        tri(0, h, 'Drag B');
        tri(7.5, h * s.k, `Copy, ${fmt(s.k)} times as big`);
      },
      readout(s) {
        const h = Math.hypot(s.B.x, s.B.y);
        const a = Math.atan2(s.B.y, s.B.x);
        const name = { sin: '\\sin', cos: '\\cos', tan: '\\tan' }[s.ratio];
        const top = s.ratio === 'cos' ? h * Math.cos(a) : h * Math.sin(a);
        const bot = s.ratio === 'tan' ? h * Math.cos(a) : h;
        const label = { sin: '\\text{opp}/\\text{hyp}', cos: '\\text{adj}/\\text{hyp}', tan: '\\text{opp}/\\text{adj}' }[s.ratio];
        return [
          `$\\theta = ${fmt(a / DEG, 1)}^\\circ$`,
          `$${name}\\theta = ${label} = ${fmt(top)} / ${fmt(bot)} = ${fmt(top / bot, 3)}$`,
          `$\\text{Copy: } ${fmt(top * s.k)} / ${fmt(bot * s.k)} = ${fmt(top / bot, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A right triangle has opposite side 5 and hypotenuse 13 for the angle $\\theta$. What is $\\sin\\theta$?', options: ['$\\frac{5}{13}$', '$\\frac{13}{5}$', '$\\frac{12}{13}$', '$\\frac{5}{12}$'], answer: 0, explain: 'Sine is opposite over hypotenuse, so $\\sin\\theta = \\frac{5}{13}$.' },
      { q: 'The side opposite $\\theta$ is 3 and the side adjacent to it is 4. What is $\\tan\\theta$?', options: ['$\\frac{3}{4}$', '$\\frac{4}{3}$', '$\\frac{3}{5}$', '$\\frac{4}{5}$'], answer: 0, explain: 'Tangent is opposite over adjacent, so $\\tan\\theta = \\frac{3}{4}$. The hypotenuse is not used.' },
      { q: 'Every side of a right triangle is doubled and the angles stay the same. What happens to $\\sin\\theta$?', options: ['It does not change', 'It doubles', 'It halves', 'It becomes four times as large'], answer: 0, explain: 'Opposite and hypotenuse both double, so their ratio is unchanged.' },
    ],
  },
  {
    id: 'radians',
    title: 'Radians',
    tutorial: `A **radian** measures an angle by arc length: an angle of $\\theta$ radians cuts off an arc $\\theta$ radii long. The whole circumference is $2\\pi r$, so a full turn is $2\\pi$ radians and $180^\\circ = \\pi$. The radius cancels in $$\\theta = \\frac{s}{r},$$ so the measure does not depend on the size of the circle.`,
    tryIt: 'Press play, or drag P. Then change the radius and watch the bar on the right: the arc measured in radii stays the same.',
    viz: {
      view: { x: [-5.2, 13], y: [-5.2, 5.2] },
      params: {
        theta: { label: '$\\theta$', min: 0, max: TAU, step: 0.01, value: 2.4, play: { speed: 0.7, loop: true }, format: (v) => `${fmt(v)} rad` },
        r: { label: '$r$', min: 1, max: 4, step: 0.1, value: 3 },
      },
      points: {
        P: {
          x: 3 * Math.cos(2.4), y: 3 * Math.sin(2.4), color: 'red', labelDir: [12, -16],
          constrain: (p, s) => {
            s.theta = norm(Math.atan2(p.y, p.x));
            return polar(s.r, s.theta);
          },
        },
      },
      draw(g, s) {
        const P = polar(s.r, s.theta);
        s.P.x = P.x; s.P.y = P.y;
        const O = [0, 0];
        g.circle(O, s.r, { color: 'faint', width: 1.5 });
        g.sector(O, s.r, 0, s.theta, { color: 'blue', fill: true, fillAlpha: 0.1, stroke: false });
        const colors = ['blue', 'teal'];
        for (let i = 0; i < 7 && i < s.theta; i++) {
          g.arc(O, s.r, i, Math.min(i + 1, s.theta), { color: colors[i % 2], width: 5 });
        }
        for (let i = 1; i <= 6; i++) {
          const q = polar(s.r, i);
          g.segment(polar(s.r - 0.12, i), polar(s.r + 0.12, i), { color: 'ink', width: 2 });
          g.text(polar(s.r + 0.48, i), `${i}`, { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          if (i <= s.theta) g.point(q, { size: 2.5, color: 'ink' });
        }
        g.segment(O, [s.r, 0], { color: 'green', width: 3 });
        g.text([s.r / 2, 0], 'r', { color: 'green', math: true, size: 16, dy: 12, align: 'center' });
        g.segment(O, P, { color: 'red', width: 3 });
        g.point(O, { size: 3.5 });

        const bx = 6;
        const by = 0;
        const sc = 1;
        g.text([bx, by + 1.3], 'The same arc, in radii', { color: 'ink', size: 15, bold: true });
        g.segment([bx, by], [bx + TAU * sc, by], { color: 'faint', width: 6 });
        for (let i = 0; i < 7 && i < s.theta; i++) {
          g.segment([bx + i * sc, by], [bx + Math.min(i + 1, s.theta) * sc, by], { color: colors[i % 2], width: 6 });
        }
        for (let i = 0; i <= 6; i++) {
          g.segment([bx + i * sc, by - 0.16], [bx + i * sc, by + 0.16], { color: 'ink', width: 1.5 });
          g.text([bx + i * sc, by - 0.32], `${i}`, { color: 'muted', size: 13, align: 'center', baseline: 'top' });
        }
        g.segment([bx + TAU * sc, by - 0.32], [bx + TAU * sc, by + 0.32], { color: 'purple', width: 2 });
        g.text([bx + TAU * sc, by + 0.42], '2π', { color: 'purple', size: 14, align: 'center', math: true, baseline: 'bottom' });
        g.point([bx + s.theta * sc, by], { color: 'red', size: 6 });
      },
      readout(s) {
        return [
          `$\\theta = ${fmt(s.theta)} \\text{ rad} = ${fmt(s.theta / DEG, 1)}^\\circ$`,
          `$s = r\\theta = ${fmt(s.r)} \\times ${fmt(s.theta)} = ${fmt(s.r * s.theta)}$`,
          `$s / r = ${fmt(s.theta)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Convert $90^\\circ$ to radians.', options: ['$\\frac{\\pi}{2}$', '$\\frac{\\pi}{4}$', '$\\pi$', '$2\\pi$'], answer: 0, explain: '$180^\\circ = \\pi$, so $90^\\circ$ is half of that: $\\frac{\\pi}{2}$.' },
      { q: 'A circle has radius 3. How long is the arc cut off by an angle of 2 radians?', options: ['6', '1.5', '$\\frac{2}{3}$', '9'], answer: 0, explain: '$s = r\\theta = 3 \\times 2 = 6$.' },
      { q: 'One radian is roughly how many degrees?', options: ['$57^\\circ$', '$1^\\circ$', '$90^\\circ$', '$3.14^\\circ$'], answer: 0, explain: '$1 \\text{ rad} = \\frac{180^\\circ}{\\pi} \\approx 57.3^\\circ$.' },
    ],
  },
  {
    id: 'unit-circle',
    title: 'The Unit Circle',
    tutorial: `On the **unit circle**, radius 1 centered at the origin, turn counterclockwise by $\\theta$ from the positive $x$-axis and land on a point $P$. Then $$P = (\\cos\\theta, \\sin\\theta).$$ This extends sine and cosine past $90^\\circ$ to every angle, and it agrees with SOH-CAH-TOA whenever a right triangle exists.`,
    tryIt: 'Drag P past the top of the circle. The cosine shadow goes negative while the sine stays positive.',
    viz: {
      view: { x: [-1.8, 3], y: [-2.1, 1.5] },
      params: {
        show: { label: 'Show the triangle', type: 'toggle', value: true },
      },
      points: {
        P: {
          x: Math.cos(1), y: Math.sin(1), color: 'purple', labelDir: [12, -16],
          constrain: (p) => polar(1, Math.atan2(p.y, p.x)),
        },
      },
      draw(g, s) {
        const O = [0, 0];
        const t = norm(Math.atan2(s.P.y, s.P.x));
        const { x: c, y: sn } = s.P;
        g.grid({ step: 0.5, minor: false });
        g.axes({ step: 1, numbers: false });
        g.circle(O, 1, { color: 'muted', width: 1.5 });
        if (t > 0.001) g.sector(O, 0.26, 0, t, { color: 'green', fill: true, stroke: true, width: 1.5 });
        g.text(polar(0.42, t / 2), 'θ', { color: 'green', size: 15, align: 'center', baseline: 'middle', math: true });
        g.segment(O, s.P, { color: 'ink', width: 2 });

        const shadowY = -1.6;
        const shadowX = 2.1;
        if (s.show) {
          g.segment(O, [c, 0], { color: 'blue', width: 5 });
          g.segment([c, 0], s.P, { color: 'red', width: 5 });
        }
        g.segment(s.P, [c, shadowY], { color: 'blue', dash: [4, 5], width: 1.5 });
        g.segment(s.P, [shadowX, sn], { color: 'red', dash: [4, 5], width: 1.5 });

        g.segment([-1, shadowY], [1, shadowY], { color: 'faint', width: 5 });
        g.segment([0, shadowY], [c, shadowY], { color: 'blue', width: 5 });
        for (const v of [-1, 0, 1]) {
          g.segment([v, shadowY - 0.06], [v, shadowY + 0.06], { color: 'ink', width: 1.5 });
          g.text([v, shadowY - 0.12], `${v}`.replace('-', '−'), { color: 'muted', size: 12, align: 'center', baseline: 'top' });
        }
        g.text([1.2, shadowY], `cos θ = ${fmt(c)}`, { color: 'blue', size: 15, baseline: 'middle', bold: true });

        g.segment([shadowX, -1], [shadowX, 1], { color: 'faint', width: 5 });
        g.segment([shadowX, 0], [shadowX, sn], { color: 'red', width: 5 });
        for (const v of [-1, 0, 1]) {
          g.segment([shadowX - 0.06, v], [shadowX + 0.06, v], { color: 'ink', width: 1.5 });
          g.text([shadowX + 0.12, v], `${v}`.replace('-', '−'), { color: 'muted', size: 12, baseline: 'middle' });
        }
        g.text([shadowX, 1.2], `sin θ = ${fmt(sn)}`, { color: 'red', size: 15, align: 'center', bold: true });
        g.point([c, shadowY], { color: 'blue', size: 5 });
        g.point([shadowX, sn], { color: 'red', size: 5 });
      },
      readout(s) {
        const t = norm(Math.atan2(s.P.y, s.P.x));
        return [
          `$\\theta = ${fmt(t / DEG, 1)}^\\circ = ${fmt(t)} \\text{ rad}$`,
          `$P = (${fmt(s.P.x)},\\ ${fmt(s.P.y)})$`,
        ];
      },
    },
    quiz: [
      { q: 'On the unit circle, what does the $y$-coordinate of the point at angle $\\theta$ equal?', options: ['$\\sin\\theta$', '$\\cos\\theta$', '$\\tan\\theta$', '$\\theta$'], answer: 0, explain: 'The point at angle $\\theta$ is $(\\cos\\theta, \\sin\\theta)$, so $y = \\sin\\theta$.' },
      { q: 'The point $P = (0.6, 0.8)$ is on the unit circle at angle $\\theta$. What is $\\cos\\theta$?', options: ['0.6', '0.8', '0.75', '1.33'], answer: 0, explain: 'Cosine is the $x$-coordinate, which is $0.6$.' },
      { q: 'What is $\\sin 270^\\circ$?', options: ['$-1$', '0', '1', '$-\\frac{1}{2}$'], answer: 0, explain: 'The angle $270^\\circ$ lands on $(0, -1)$, the bottom of the circle, so the $y$-coordinate is $-1$.' },
    ],
  },
  {
    id: 'special-angles',
    title: 'Special Angles',
    tutorial: `Two shapes give exact values. Cut a square along its diagonal to get a $45^\\circ$ triangle with legs 1 and hypotenuse $\\sqrt{2}$. Cut an equilateral triangle of side 2 in half to get a $30^\\circ$-$60^\\circ$ triangle with sides 1, $\\sqrt{3}$ and 2. The sines of $0^\\circ, 30^\\circ, 45^\\circ, 60^\\circ, 90^\\circ$ are then $\\sqrt{n}/2$ for $n = 0, 1, 2, 3, 4$.`,
    tryIt: 'Slide the cut open for each shape, read the sides of the right triangle, and find its sine in the bar chart.',
    viz: {
      view: { x: [-5.6, 13.2], y: [-1.5, 5] },
      params: {
        shape: { label: 'Cut', type: 'select', value: 'square', options: { square: 'Square', equi: 'Equilateral triangle' } },
        cut: { label: 'Open the cut', min: 0, max: 1, step: 0.01, value: 0.7, play: { speed: 0.4, loop: true } },
      },
      draw(g, s) {
        g.segment([-5.6, 0], [4.6, 0], { color: 'faint', width: 1 });
        const shift = s.cut * 3.2;
        if (s.shape === 'square') {
          const B = [3, 0];
          const C = [3, 3];
          g.polygon([[-shift, 0], [3 - shift, 3], [-shift, 3]], { color: 'muted', fill: true, width: 1.5, dash: [4, 4] });
          g.polygon([[0, 0], B, C], { color: 'blue', fill: true, width: 3 });
          g.rightAngle([0, 0], B, C, { color: 'ink' });
          g.angle(B, [0, 0], C, { color: 'red', radius: 34, fill: true, label: '45°', size: 13 });
          g.text([1.5, 0], '1', { color: 'blue', size: 16, align: 'center', baseline: 'top', dy: 7, bold: true });
          g.text([3, 1.5], '1', { color: 'blue', size: 16, baseline: 'middle', dx: 9, bold: true });
          g.text([1.5, 1.5], '√2', { color: 'purple', size: 16, align: 'right', dx: -10, dy: -8, bold: true });
        } else {
          const A = [0, 0];
          const R = [2, 0];
          const T = [0, 2 * Math.sqrt(3)];
          g.polygon([[-shift, 0], [-2 - shift, 0], [-shift, T[1]]], { color: 'muted', fill: true, width: 1.5, dash: [4, 4] });
          g.polygon([A, R, T], { color: 'blue', fill: true, width: 3 });
          g.rightAngle(R, A, T, { color: 'ink' });
          g.angle(A, R, T, { color: 'red', radius: 30, fill: true, label: '60°', size: 13 });
          g.angle(A, T, R, { color: 'green', radius: 40, fill: true, label: '30°', size: 13 });
          g.text([1, 0], '1', { color: 'blue', size: 16, align: 'center', baseline: 'top', dy: 7, bold: true });
          g.text([0, T[1] / 2], '√3', { color: 'blue', size: 16, align: 'right', dx: -8, baseline: 'middle', bold: true });
          g.text([1, T[1] / 2], '2', { color: 'purple', size: 16, dx: 10, dy: -6, bold: true });
        }

        const bars = [['0°', 0], ['30°', 1], ['45°', 2], ['60°', 3], ['90°', 4]];
        const bx = 6;
        const lit = s.shape === 'square' ? [2] : [1, 3];
        g.text([bx - 0.3, 4.75], 'sin of each angle', { color: 'ink', size: 15, bold: true });
        g.segment([bx - 0.6, 0], [bx + 7, 0], { color: 'axis', width: 1.5 });
        bars.forEach(([lab, n], i) => {
          const x = bx + 0.2 + i * 1.5;
          const h = (Math.sqrt(n) / 2) * 4;
          g.rect(x, 0, 0.9, h, { color: lit.includes(i) ? 'red' : 'blue', fill: true, width: lit.includes(i) ? 3 : 1.5 });
          g.text([x + 0.45, h], `√${n}/2`, { color: lit.includes(i) ? 'red' : 'muted', size: 14, align: 'center', baseline: 'bottom', dy: -4, bold: lit.includes(i) });
          g.text([x + 0.45, 0], lab, { color: lit.includes(i) ? 'red' : 'muted', size: 13, align: 'center', baseline: 'top', dy: 6 });
        });
      },
      readout(s) {
        if (s.shape === 'square') {
          return ['$\\sin 45^\\circ = \\cos 45^\\circ = \\frac{1}{\\sqrt{2}} \\approx 0.71$', '$\\tan 45^\\circ = \\frac{1}{1} = 1$'];
        }
        return [
          '$\\sin 30^\\circ = \\cos 60^\\circ = \\frac{1}{2}$',
          '$\\sin 60^\\circ = \\cos 30^\\circ = \\frac{\\sqrt{3}}{2} \\approx 0.87$',
          '$\\tan 30^\\circ = \\frac{1}{\\sqrt{3}} \\approx 0.58,\\ \\tan 60^\\circ = \\sqrt{3} \\approx 1.73$',
        ];
      },
    },
    quiz: [
      { q: 'What is the exact value of $\\sin 60^\\circ$?', options: ['$\\frac{\\sqrt{3}}{2}$', '$\\frac{1}{2}$', '$\\frac{\\sqrt{2}}{2}$', '$\\frac{1}{\\sqrt{3}}$'], answer: 0, explain: 'In the triangle with sides 1, $\\sqrt{3}$, 2, the side opposite $60^\\circ$ is $\\sqrt{3}$, so $\\sin 60^\\circ = \\frac{\\sqrt{3}}{2}$.' },
      { q: 'What is $\\tan 45^\\circ$?', options: ['1', '$\\frac{\\sqrt{2}}{2}$', '$\\sqrt{3}$', '0'], answer: 0, explain: 'In the 45 degree triangle both legs are equal, so opposite over adjacent is 1.' },
      { q: 'What is $\\sin 30^\\circ + \\cos 60^\\circ$?', options: ['1', '$\\frac{1 + \\sqrt{3}}{2}$', '$\\sqrt{3}$', '$\\frac{1}{4}$'], answer: 0, explain: 'Both are $\\frac{1}{2}$, and $\\frac{1}{2} + \\frac{1}{2} = 1$.' },
    ],
  },
  {
    id: 'signs-and-reference-angles',
    title: 'Signs and Reference Angles',
    tutorial: `Every angle has a **reference angle** $\\alpha$, the acute angle its terminal side makes with the $x$-axis. The size of each ratio comes from $\\alpha$, and the sign comes from the quadrant, because $x$ is cosine and $y$ is sine. All are positive in quadrant I, only sine in II, only tangent in III, and only cosine in IV.`,
    tryIt: 'Drag P around the circle. The dashed triangle in quadrant I never changes shape as the real one flips across the axes.',
    viz: {
      view: { x: [-3, 3], y: [-1.6, 1.6] },
      params: {
        deg: { label: '$\\theta$', min: 0, max: 360, step: 1, value: 150, play: { speed: 40, loop: true }, format: (v) => `${Math.round(v)}°` },
      },
      points: {
        P: {
          x: Math.cos(150 * DEG), y: Math.sin(150 * DEG), color: 'purple', label: 'P', labelDir: [12, -14],
          constrain: (p, s) => {
            s.deg = Math.round(norm(Math.atan2(p.y, p.x)) / DEG);
            return polar(1, s.deg * DEG);
          },
        },
      },
      draw(g, s) {
        const O = [0, 0];
        const t = s.deg * DEG;
        const P = polar(1, t);
        s.P.x = P.x; s.P.y = P.y;
        const x = round(P.x, 6);
        const y = round(P.y, 6);
        const quadrant = x > 0 && y > 0 ? 1 : x < 0 && y > 0 ? 2 : x < 0 && y < 0 ? 3 : x > 0 && y < 0 ? 4 : 0;
        const boxes = [
          { q: 1, sx: 1, sy: 1, tx: 1.75, ty: 1.15, text: 'I: all positive' },
          { q: 2, sx: -1, sy: 1, tx: -1.75, ty: 1.15, text: 'II: sine positive' },
          { q: 3, sx: -1, sy: -1, tx: -1.75, ty: -1.15, text: 'III: tangent positive' },
          { q: 4, sx: 1, sy: -1, tx: 1.75, ty: -1.15, text: 'IV: cosine positive' },
        ];
        const v = g.view;
        for (const b of boxes) {
          const on = b.q === quadrant;
          const qx = b.sx > 0 ? v.xmax : v.xmin;
          const qy = b.sy > 0 ? v.ymax : v.ymin;
          if (on) g.polygon([[0, 0], [qx, 0], [qx, qy], [0, qy]], { color: 'gold', fill: true, fillAlpha: 0.16, stroke: false });
          g.text([b.tx, b.ty], b.text, { color: on ? 'ink' : 'muted', size: on ? 16 : 14, bold: on, align: 'center', baseline: 'middle' });
        }
        g.axes({ step: 1, numbers: false });
        g.circle(O, 1, { color: 'muted', width: 1.5 });
        if (t > 0) g.sector(O, 0.16, 0, t, { color: 'green', fill: true, width: 1.5 });
        const ghostX = Math.abs(x);
        const ghostY = Math.abs(y);
        if (quadrant > 1) g.polygon([O, [ghostX, 0], [ghostX, ghostY]], { color: 'orange', dash: [5, 5], width: 2, fill: true, fillAlpha: 0.1 });
        if (quadrant > 0) {
          g.polygon([O, [x, 0], [x, y]], { color: 'blue', fill: true, width: 2.5 });
          g.angle([Math.sign(x), 0], O, [x, y], { color: 'red', radius: 46, label: 'α', size: 15 });
        } else {
          g.segment(O, [x, y], { color: 'blue', width: 2.5 });
        }
      },
      readout(s) {
        const t = s.deg * DEG;
        const sn = Math.sin(t);
        const c = Math.cos(t);
        const m = s.deg % 180;
        const alpha = Math.min(m, 180 - m);
        const undef = s.deg === 90 || s.deg === 270;
        return [
          `$\\text{Reference angle } \\alpha = ${alpha}^\\circ$`,
          `$\\sin ${s.deg}^\\circ = ${sgn(sn)}\\sin ${alpha}^\\circ = ${fmt(sn)}$`,
          `$\\cos ${s.deg}^\\circ = ${sgn(c)}\\cos ${alpha}^\\circ = ${fmt(c)}$`,
          undef ? `$\\tan ${s.deg}^\\circ \\text{ has no value}$` : `$\\tan ${s.deg}^\\circ = ${sgn(sn * c)}\\tan ${alpha}^\\circ = ${fmt(sn / c)}$`,
        ];
      },
    },
    quiz: [
      { q: 'In which quadrant is sine positive and cosine negative?', options: ['II', 'I', 'III', 'IV'], answer: 0, explain: 'In quadrant II, $y > 0$ and $x < 0$, so sine is positive and cosine negative.' },
      { q: 'What is the reference angle of $210^\\circ$?', options: ['$30^\\circ$', '$60^\\circ$', '$150^\\circ$', '$210^\\circ$'], answer: 0, explain: '$210^\\circ$ is in quadrant III, so $\\alpha = 210^\\circ - 180^\\circ = 30^\\circ$.' },
      { q: 'What is the value of $\\cos 300^\\circ$?', options: ['$\\frac{1}{2}$', '$-\\frac{1}{2}$', '$\\frac{\\sqrt{3}}{2}$', '$-\\frac{\\sqrt{3}}{2}$'], answer: 0, explain: '$300^\\circ$ is in quadrant IV where cosine is positive, with reference angle $60^\\circ$, so $\\cos 300^\\circ = \\cos 60^\\circ = \\frac{1}{2}$.' },
    ],
  },
  {
    id: 'sine-graph',
    title: 'The Sine Graph',
    tutorial: `Walk around the unit circle at unit speed. The height of your point is $\\sin\\theta$. Plot that height against the distance walked and you unroll the circle into the **sine curve**. It starts at 0, peaks at 1, falls to $-1$, and repeats every $2\\pi$, which is exactly the length of one lap.`,
    tryIt: 'Press play. The blue arc on the circle and the blue length on the axis are always equal, because one is the other, unrolled.',
    viz: {
      view: { x: [-4, 7.4], y: [-1.75, 1.75] },
      params: {
        theta: { label: '$\\theta$', min: 0, max: TAU, step: 0.01, value: 2.2, play: { speed: 0.9, loop: true }, format: (v) => `${fmt(v)} rad` },
      },
      points: {
        P: {
          x: -2.6 + Math.cos(2.2), y: Math.sin(2.2), color: 'purple', labelDir: [-20, -14],
          constrain: (p, s) => {
            s.theta = norm(Math.atan2(p.y, p.x + 2.6));
            return polar(1, s.theta, [-2.6, 0]);
          },
        },
      },
      draw(g, s) {
        const C = [-2.6, 0];
        const P = polar(1, s.theta, C);
        s.P.x = P.x; s.P.y = P.y;
        const sn = Math.sin(s.theta);
        g.segment([-0.15, 0], [7.2, 0], { color: 'axis', width: 1.5 });
        g.segment([0, -1.4], [0, 1.4], { color: 'axis', width: 1.5 });
        const ticks = [[Math.PI / 2, 'π/2'], [Math.PI, 'π'], [3 * Math.PI / 2, '3π/2'], [TAU, '2π']];
        for (const [x, lab] of ticks) {
          g.segment([x, -0.05], [x, 0.05], { color: 'axis', width: 1.5 });
          g.text([x, 0], lab, { color: 'muted', size: 13, align: 'center', baseline: 'top', dy: 7 });
        }
        for (const v of [-1, 1]) {
          g.segment([-0.06, v], [0.06, v], { color: 'axis', width: 1.5 });
          g.text([0, v], `${v}`.replace('-', '−'), { color: 'muted', size: 13, align: 'right', baseline: 'middle', dx: -8 });
        }
        g.plot(Math.sin, { from: 0, to: TAU, color: 'faint', width: 1.5, dash: [5, 5] });

        g.segment([C[0] - 1.25, 0], [C[0] + 1.25, 0], { color: 'axis', width: 1.5 });
        g.segment([C[0], -1.25], [C[0], 1.25], { color: 'axis', width: 1.5 });
        g.circle(C, 1, { color: 'muted', width: 1.5 });
        if (s.theta > 0) g.arc(C, 1, 0, s.theta, { color: 'blue', width: 5 });
        if (s.theta > 0) g.segment([0, 0], [s.theta, 0], { color: 'blue', width: 5 });
        g.segment(C, P, { color: 'ink', width: 2 });
        g.segment([P.x, 0], P, { color: 'red', width: 4 });

        g.segment(P, [s.theta, sn], { color: 'red', dash: [4, 5], width: 1.5 });
        g.segment([s.theta, 0], [s.theta, sn], { color: 'red', width: 4 });
        if (s.theta > 0) g.plot(Math.sin, { from: 0, to: s.theta, color: 'red', width: 3.5 });
        g.point([s.theta, sn], { color: 'red', size: 6 });
      },
      readout(s) {
        return [
          `$\\theta = ${fmt(s.theta)} \\text{ rad} = ${fmt(s.theta / DEG, 1)}^\\circ$`,
          `$\\sin\\theta = ${fmt(Math.sin(s.theta))}$`,
        ];
      },
    },
    quiz: [
      { q: 'Where on $[0, 2\\pi]$ does $\\sin\\theta$ reach its minimum?', options: ['$\\frac{3\\pi}{2}$', '$\\pi$', '$\\frac{\\pi}{2}$', '$2\\pi$'], answer: 0, explain: 'The lowest point of the circle is at $\\frac{3\\pi}{2}$, where $\\sin\\theta = -1$.' },
      { q: 'Where does the sine curve cross zero while going from positive to negative?', options: ['$\\pi$', '$0$', '$\\frac{\\pi}{2}$', '$\\frac{3\\pi}{2}$'], answer: 0, explain: 'After its peak at $\\frac{\\pi}{2}$, the curve falls and crosses zero at $\\pi$.' },
      { q: 'What is $\\sin\\frac{5\\pi}{6}$?', options: ['$\\frac{1}{2}$', '$-\\frac{1}{2}$', '$\\frac{\\sqrt{3}}{2}$', '$-\\frac{\\sqrt{3}}{2}$'], answer: 0, explain: '$\\frac{5\\pi}{6}$ is $150^\\circ$, in quadrant II where sine is positive, with reference angle $30^\\circ$. So the value is $\\sin 30^\\circ = \\frac{1}{2}$.' },
    ],
  },
];
