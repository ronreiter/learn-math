import { DEG, angleAt, circumcenter, clamp, dist, fmt, polar, polygonArea } from '../../src/viz/mathutil.js';

export default [
  {
    id: 'pythagorean-identity',
    title: 'The Pythagorean Identity',
    tutorial: `The point $P = (\\cos\\theta, \\sin\\theta)$ is at distance 1 from the origin. The right triangle under it has legs $|\\cos\\theta|$ and $|\\sin\\theta|$ and hypotenuse 1, so the Pythagorean theorem gives $$\\sin^2\\theta + \\cos^2\\theta = 1.$$ This is the most used identity in trigonometry, and it holds for every angle.`,
    tryIt: 'Drag P all the way around. The two squares trade area, and the bar on the right always fills to exactly 1.',
    viz: {
      view: { x: [-2.5, 4.2], y: [-2.1, 2.1] },
      points: {
        P: {
          x: Math.cos(0.9), y: Math.sin(0.9), color: 'purple', labelDir: [10, -14],
          constrain: (p) => polar(1, Math.atan2(p.y, p.x)),
        },
      },
      draw(g, s) {
        const O = [0, 0];
        const { x: c, y: sn } = s.P;
        const sx = c >= 0 ? 1 : -1;
        const sy = sn >= 0 ? 1 : -1;
        const F = [c, 0];
        g.axes({ step: 1, numbers: false });
        g.circle(O, 1, { color: 'muted', width: 1.5 });
        g.polygon([O, F, [c, -sy * Math.abs(c)], [0, -sy * Math.abs(c)]], { color: 'blue', fill: true, width: 2 });
        g.polygon([F, s.P, [c + sx * Math.abs(sn), sn], [c + sx * Math.abs(sn), 0]], { color: 'red', fill: true, width: 2 });
        const nx = -sn * (sx * sy);
        const ny = c * (sx * sy);
        g.polygon([O, s.P, [c + nx, sn + ny], [nx, ny]], { color: 'purple', fill: true, fillAlpha: 0.1, width: 1.5, dash: [5, 5] });
        g.polygon([O, F, s.P], { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.3 });
        if (Math.abs(c) > 0.02 && Math.abs(sn) > 0.02) g.rightAngle(O, F, s.P, { color: 'ink', size: 11 });
        if (Math.abs(c) > 0.32) g.text([c / 2, -sy * Math.abs(c) / 2], 'cos²', { color: 'blue', align: 'center', baseline: 'middle', size: 14, bold: true });
        if (Math.abs(sn) > 0.32) g.text([c + sx * Math.abs(sn) / 2, sn / 2], 'sin²', { color: 'red', align: 'center', baseline: 'middle', size: 14, bold: true });

        const bx = 2.6;
        const w = 0.6;
        const h = 2.6;
        const by = -1.3;
        const c2 = c * c;
        g.rect(bx, by, w, c2 * h, { color: 'blue', fill: true, fillAlpha: 0.5, width: 2 });
        g.rect(bx, by + c2 * h, w, (1 - c2) * h, { color: 'red', fill: true, fillAlpha: 0.5, width: 2 });
        g.text([bx + w + 0.1, by], '0', { color: 'muted', size: 13, baseline: 'middle' });
        g.text([bx + w + 0.1, by + h], '1', { color: 'muted', size: 13, baseline: 'middle' });
        g.text([bx + w / 2, by + h + 0.13], 'sin² + cos²', { color: 'ink', size: 14, align: 'center', bold: true });
      },
      readout(s) {
        const c2 = s.P.x ** 2;
        const s2 = s.P.y ** 2;
        return [
          `$\\cos^2\\theta = ${fmt(c2, 3)}$`,
          `$\\sin^2\\theta = ${fmt(s2, 3)}$`,
          `$\\text{Sum} = ${fmt(c2 + s2, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'If $\\sin\\theta = \\frac{3}{5}$ and $\\theta$ is in quadrant I, what is $\\cos\\theta$?', options: ['$\\frac{4}{5}$', '$\\frac{2}{5}$', '$\\frac{3}{5}$', '$\\frac{16}{25}$'], answer: 0, explain: '$\\cos^2\\theta = 1 - \\frac{9}{25} = \\frac{16}{25}$, and in quadrant I cosine is positive, so $\\cos\\theta = \\frac{4}{5}$.' },
      { q: 'What does $1 - \\cos^2\\theta$ simplify to?', options: ['$\\sin^2\\theta$', '$\\sin\\theta$', '$-\\sin^2\\theta$', '$1 - \\sin^2\\theta$'], answer: 0, explain: 'Rearranging $\\sin^2\\theta + \\cos^2\\theta = 1$ gives $1 - \\cos^2\\theta = \\sin^2\\theta$.' },
      { q: 'Dividing $\\sin^2\\theta + \\cos^2\\theta = 1$ by $\\cos^2\\theta$ gives which identity?', options: ['$\\tan^2\\theta + 1 = \\sec^2\\theta$', '$\\tan^2\\theta + 1 = \\csc^2\\theta$', '$\\cot^2\\theta + 1 = \\sec^2\\theta$', '$\\tan^2\\theta - 1 = \\sec^2\\theta$'], answer: 0, explain: 'Each term divides to give $\\tan^2\\theta + 1 = \\frac{1}{\\cos^2\\theta} = \\sec^2\\theta$.' },
    ],
  },
  {
    id: 'angle-addition',
    title: 'Angle Addition',
    tutorial: `Stack $\\beta$ on top of $\\alpha$ and reach out to the point $P$ on the unit circle. The triangles split the height of $P$ into two pieces, giving $$\\sin(\\alpha + \\beta) = \\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta.$$ The horizontal distance splits the same way into $\\cos(\\alpha + \\beta) = \\cos\\alpha\\cos\\beta - \\sin\\alpha\\sin\\beta$. Note that $\\sin(\\alpha + \\beta)$ is not $\\sin\\alpha + \\sin\\beta$.`,
    tryIt: 'Drag the two handles and watch the two colored pieces. Switch to cosine and watch the orange piece subtract instead of add.',
    viz: {
      view: { x: [-1, 12.2], y: [-1, 6.4] },
      params: {
        mode: { label: 'Show', type: 'select', value: 'sin', options: { sin: 'sin(α+β)', cos: 'cos(α+β)' } },
        a: { label: '$\\alpha$', min: 10, max: 60, step: 1, value: 35, format: (v) => `${v}°` },
        b: { label: '$\\beta$', min: 10, max: 30, step: 1, value: 25, format: (v) => `${v}°` },
      },
      points: {
        Ha: {
          x: 5.5 * Math.cos(35 * DEG), y: 5.5 * Math.sin(35 * DEG), color: 'blue', label: false,
          constrain: (p, s) => {
            s.a = clamp(Math.round(Math.atan2(p.y, p.x) / DEG), 10, 60);
            return polar(5.5, s.a * DEG);
          },
        },
        Hb: {
          x: 5.5 * Math.cos(60 * DEG), y: 5.5 * Math.sin(60 * DEG), color: 'purple', label: 'P', labelDir: [8, -14],
          constrain: (p, s) => {
            s.b = clamp(Math.round(Math.atan2(p.y, p.x) / DEG) - s.a, 10, 30);
            return polar(5.5, (s.a + s.b) * DEG);
          },
        },
      },
      draw(g, s) {
        const R = 5.5;
        const a = s.a * DEG;
        const b = s.b * DEG;
        const O = [0, 0];
        const A = polar(R, a);
        const P = polar(R, a + b);
        s.Ha.x = A.x; s.Ha.y = A.y;
        s.Hb.x = P.x; s.Hb.y = P.y;
        const Q = polar(R * Math.cos(b), a);
        const F = [Q.x, 0];
        const S = [Q.x, P.y];
        const OF = Math.cos(b) * Math.cos(a);
        const FQ = Math.cos(b) * Math.sin(a);
        const QS = Math.sin(b) * Math.cos(a);
        const SP = Math.sin(b) * Math.sin(a);

        g.segment([-0.5, 0], [6.3, 0], { color: 'axis', width: 1.5 });
        g.arc(O, R, 0, 95 * DEG, { color: 'faint', width: 1.5 });
        g.segment(O, A, { color: 'muted', width: 1.5 });
        g.polygon([O, Q, P], { color: 'gold', fill: true, fillAlpha: 0.14, stroke: false });
        g.segment(O, Q, { color: 'ink', width: 2 });
        g.segment(Q, P, { color: 'ink', width: 2 });
        g.segment(O, P, { color: 'purple', width: 3 });
        g.rightAngle(O, Q, P, { color: 'ink', size: 11 });
        g.rightAngle(O, F, Q, { color: 'ink', size: 10 });
        g.rightAngle(Q, S, P, { color: 'ink', size: 10 });
        g.angle([1, 0], O, A, { color: 'blue', radius: 54, label: 'α', size: 15 });
        g.angle(A, O, P, { color: 'green', radius: 78, label: 'β', size: 15 });

        g.segment(O, F, { color: s.mode === 'cos' ? 'blue' : 'faint', width: s.mode === 'cos' ? 5 : 2 });
        g.segment(F, Q, { color: s.mode === 'sin' ? 'red' : 'faint', width: s.mode === 'sin' ? 5 : 2 });
        g.segment(Q, S, { color: s.mode === 'sin' ? 'orange' : 'faint', width: s.mode === 'sin' ? 5 : 2 });
        g.segment(S, P, { color: s.mode === 'cos' ? 'orange' : 'faint', width: s.mode === 'cos' ? 5 : 2 });
        if (s.mode === 'sin') {
          g.text([F[0], FQ * R / 2], 'sin α cos β', { color: 'red', size: 13, dx: 8, baseline: 'middle', bold: true });
          g.text([S[0], Q.y + QS * R / 2], 'cos α sin β', { color: 'orange', size: 13, dx: 8, baseline: 'middle', bold: true });
        } else {
          g.text([OF * R / 2, 0], 'cos α cos β', { color: 'blue', size: 13, align: 'center', baseline: 'top', dy: 8, bold: true });
          g.text([(S[0] + P.x) / 2, P.y], 'sin α sin β', { color: 'orange', size: 13, align: 'center', baseline: 'bottom', dy: -8, bold: true });
        }
        g.point(Q, { size: 3.5 });
        g.point(O, { size: 3.5 });

        const x1 = 8.5;
        const x2 = 10;
        const w = 1;
        if (s.mode === 'sin') {
          g.rect(x1, 0, w, FQ * R, { color: 'red', fill: true, width: 2 });
          g.rect(x1, FQ * R, w, QS * R, { color: 'orange', fill: true, width: 2 });
          g.rect(x2, 0, w, P.y, { color: 'purple', fill: true, width: 2 });
          g.text([x1 + w / 2, 0], 'pieces', { color: 'muted', size: 13, align: 'center', baseline: 'top', dy: 6 });
          g.text([x2 + w / 2, 0], 'sin(α+β)', { color: 'purple', size: 13, align: 'center', baseline: 'top', dy: 6 });
        } else {
          g.rect(x1, 0, w, OF * R, { color: 'blue', fill: true, width: 2 });
          g.rect(x1, (OF - SP) * R, w, SP * R, { color: 'orange', fill: true, fillAlpha: 0.55, width: 2 });
          g.rect(x2, 0, w, P.x, { color: 'purple', fill: true, width: 2 });
          g.text([x1 + w / 2, 0], 'minus top', { color: 'muted', size: 13, align: 'center', baseline: 'top', dy: 6 });
          g.text([x2 + w / 2, 0], 'cos(α+β)', { color: 'purple', size: 13, align: 'center', baseline: 'top', dy: 6 });
        }
      },
      readout(s) {
        const a = s.a * DEG;
        const b = s.b * DEG;
        if (s.mode === 'sin') {
          return [
            `$\\sin(${s.a}^\\circ + ${s.b}^\\circ) = ${fmt(Math.sin(a + b), 3)}$`,
            `$\\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta = ${fmt(Math.sin(a) * Math.cos(b), 3)} + ${fmt(Math.cos(a) * Math.sin(b), 3)}$`,
          ];
        }
        return [
          `$\\cos(${s.a}^\\circ + ${s.b}^\\circ) = ${fmt(Math.cos(a + b), 3)}$`,
          `$\\cos\\alpha\\cos\\beta - \\sin\\alpha\\sin\\beta = ${fmt(Math.cos(a) * Math.cos(b), 3)} - ${fmt(Math.sin(a) * Math.sin(b), 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Which is the correct formula for $\\cos(\\alpha + \\beta)$?', options: ['$\\cos\\alpha\\cos\\beta - \\sin\\alpha\\sin\\beta$', '$\\cos\\alpha\\cos\\beta + \\sin\\alpha\\sin\\beta$', '$\\cos\\alpha + \\cos\\beta$', '$\\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta$'], answer: 0, explain: 'In the picture, $\\sin\\alpha\\sin\\beta$ is subtracted from the horizontal reach, so the formula has a minus sign.' },
      { q: 'What is the exact value of $\\sin 75^\\circ$?', options: ['$\\frac{\\sqrt{6} + \\sqrt{2}}{4}$', '$\\frac{\\sqrt{6} - \\sqrt{2}}{4}$', '$\\frac{\\sqrt{2} + 1}{2}$', '$\\frac{\\sqrt{3}}{2}$'], answer: 0, explain: '$\\sin(45^\\circ + 30^\\circ) = \\frac{\\sqrt{2}}{2}\\cdot\\frac{\\sqrt{3}}{2} + \\frac{\\sqrt{2}}{2}\\cdot\\frac{1}{2} = \\frac{\\sqrt{6} + \\sqrt{2}}{4}$.' },
      { q: 'Use the addition formula to simplify $\\cos(90^\\circ + \\theta)$.', options: ['$-\\sin\\theta$', '$\\sin\\theta$', '$-\\cos\\theta$', '$\\cos\\theta$'], answer: 0, explain: '$\\cos 90^\\circ\\cos\\theta - \\sin 90^\\circ\\sin\\theta = 0 - \\sin\\theta = -\\sin\\theta$.' },
    ],
  },
  {
    id: 'double-angle',
    title: 'Double Angle Formulas',
    tutorial: `Set $\\alpha = \\beta = \\theta$ in the addition formulas: $$\\sin 2\\theta = 2\\sin\\theta\\cos\\theta, \\quad \\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta.$$ The circle shows why. The angle $\\theta$ at the rim makes $2\\theta$ at the center, and the triangle on the diameter has leg $2\\cos\\theta$, whose height above the diameter is $2\\cos\\theta\\sin\\theta$. Doubling the angle does not double the sine.`,
    tryIt: 'Drag P along the top of the circle. The red and blue bars always match, while the doubled sine bar does not.',
    viz: {
      view: { x: [-3.8, 10.8], y: [-1.1, 3.9] },
      params: {
        th: { label: '$\\theta$', min: 5, max: 85, step: 1, value: 30, play: { speed: 15, loop: true }, format: (v) => `${Math.round(v)}°` },
      },
      points: {
        P: {
          x: 3 * Math.cos(60 * DEG), y: 3 * Math.sin(60 * DEG), color: 'purple', labelDir: [8, -14],
          constrain: (p, s) => {
            const ang = Math.atan2(Math.max(p.y, 0), p.x);
            s.th = clamp(Math.round(ang / DEG / 2), 5, 85);
            return polar(3, s.th * 2 * DEG);
          },
        },
      },
      draw(g, s) {
        const R = 3;
        const O = [0, 0];
        const A = [-R, 0];
        const B = [R, 0];
        const t = s.th * DEG;
        const P = polar(R, 2 * t);
        s.P.x = P.x; s.P.y = P.y;
        const F = [P.x, 0];
        g.arc(O, R, 0, Math.PI, { color: 'faint', width: 1.5 });
        g.segment(A, B, { color: 'axis', width: 1.5 });
        g.polygon([A, P, B], { color: 'gold', fill: true, fillAlpha: 0.14, width: 2.5 });
        g.rightAngle(A, P, B, { color: 'ink', size: 11 });
        g.segment(O, P, { color: 'ink', width: 2 });
        g.segment(F, P, { color: 'red', width: 5 });
        g.angle(B, A, P, { color: 'blue', radius: 40, fill: true, label: 'θ', size: 15 });
        g.arc(O, 0.62, 0, 2 * t, { color: 'green', width: 2.5 });
        g.text(polar(0.95, t), '2θ', { color: 'green', size: 14, align: 'center', baseline: 'middle', bold: true });
        g.text([F[0], P.y / 2], 'sin 2θ', { color: 'red', size: 13, dx: 8, baseline: 'middle', bold: true });
        g.text([(A[0] + P.x) / 2, P.y / 2], '2 cos θ', { color: 'blue', size: 13, align: 'right', dx: -8, dy: -8, bold: true });
        g.point(O, { size: 3.5, label: 'O', labelDir: [-4, 16], color: 'ink' });
        g.point(A, { size: 3.5, label: 'A', labelDir: [-16, 8], color: 'ink' });
        g.point(B, { size: 3.5, label: 'B', labelDir: [8, 12], color: 'ink' });

        const rows = [
          ['sin 2θ', Math.sin(2 * t), 'red', 3.05],
          ['2 sin θ cos θ', 2 * Math.sin(t) * Math.cos(t), 'blue', 1.8],
          ['2 sin θ, a common mistake', 2 * Math.sin(t), 'faint', 0.55],
        ];
        const bx = 5.5;
        const sc = 2.2;
        for (const [label, v, color, y] of rows) {
          g.text([bx, y + 0.42], label, { color: color === 'faint' ? 'muted' : color, size: 14, bold: true });
          g.rect(bx, y, v * sc, 0.32, { color, fill: true, fillAlpha: 0.45, width: 2 });
          g.text([bx + v * sc + 0.12, y + 0.16], fmt(v), { color: color === 'faint' ? 'muted' : color, size: 14, baseline: 'middle' });
        }
      },
      readout(s) {
        const t = s.th * DEG;
        const sn = Math.sin(t);
        const c = Math.cos(t);
        return [
          `$\\sin 2\\theta = ${fmt(Math.sin(2 * t), 3)}$`,
          `$2\\sin\\theta\\cos\\theta = 2(${fmt(sn, 3)})(${fmt(c, 3)}) = ${fmt(2 * sn * c, 3)}$`,
          `$\\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta = ${fmt(Math.cos(2 * t), 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Which is equal to $\\sin 2\\theta$?', options: ['$2\\sin\\theta\\cos\\theta$', '$2\\sin\\theta$', '$\\sin^2\\theta$', '$\\cos^2\\theta - \\sin^2\\theta$'], answer: 0, explain: 'Setting $\\alpha = \\beta = \\theta$ in the sine addition formula gives $2\\sin\\theta\\cos\\theta$.' },
      { q: 'If $\\sin\\theta = \\frac{3}{5}$ and $\\cos\\theta = \\frac{4}{5}$, what is $\\sin 2\\theta$?', options: ['$\\frac{24}{25}$', '$\\frac{6}{5}$', '$\\frac{7}{25}$', '$\\frac{12}{25}$'], answer: 0, explain: '$2 \\cdot \\frac{3}{5} \\cdot \\frac{4}{5} = \\frac{24}{25}$.' },
      { q: 'If $\\sin\\theta = \\frac{3}{5}$ and $\\cos\\theta = \\frac{4}{5}$, what is $\\cos 2\\theta$?', options: ['$\\frac{7}{25}$', '$\\frac{1}{5}$', '$-\\frac{7}{25}$', '$\\frac{24}{25}$'], answer: 0, explain: '$\\cos^2\\theta - \\sin^2\\theta = \\frac{16}{25} - \\frac{9}{25} = \\frac{7}{25}$.' },
    ],
  },
  {
    id: 'law-of-sines',
    title: 'The Law of Sines',
    tutorial: `In any triangle, each side divided by the sine of the opposite angle gives the same number, and that number is the diameter of the circumscribed circle: $$\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R.$$ Use it when you know two angles and a side, or to find a circle from a triangle.`,
    tryIt: 'Drag the three corners into any shape. The three bars stay exactly equal to each other and to the diameter of the circle.',
    viz: {
      view: { x: [-7, 14], y: [-5, 5] },
      points: {
        A: { x: -4, y: -2.5, color: 'blue', labelDir: [-18, 12], constrain: (p) => [clamp(p.x, -6, 6), clamp(p.y, -4, 4)] },
        B: { x: 4.5, y: -2.5, color: 'red', labelDir: [12, 12], constrain: (p) => [clamp(p.x, -6, 6), clamp(p.y, -4, 4)] },
        C: { x: 1, y: 3, color: 'green', labelDir: [10, -14], constrain: (p) => [clamp(p.x, -6, 6), clamp(p.y, -4, 4)] },
      },
      draw(g, s) {
        const { A, B, C } = s;
        g.polygon([A, B, C], { color: 'gold', fill: true, fillAlpha: 0.14, stroke: false });
        g.segment(B, C, { color: 'blue', width: 3 });
        g.segment(A, C, { color: 'red', width: 3 });
        g.segment(A, B, { color: 'green', width: 3 });
        const area = polygonArea([A, B, C]);
        const a = dist(B, C);
        const b = dist(A, C);
        const c = dist(A, B);
        const center = circumcenter(A, B, C);
        if (!center || area < 0.2 || Math.min(a, b, c) < 0.3) {
          g.text([7, 0], 'Move the corners apart', { color: 'muted', size: 15 });
          return;
        }
        const R = dist(center, A);
        g.angle(B, A, C, { color: 'blue', radius: 26, fill: true });
        g.angle(A, B, C, { color: 'red', radius: 26, fill: true });
        g.angle(A, C, B, { color: 'green', radius: 26, fill: true });
        if (R < 30) g.circle(center, R, { color: 'purple', width: 1.5 });
        if (R < 8) {
          g.segment(A, [2 * center.x - A.x, 2 * center.y - A.y], { color: 'purple', dash: [6, 5], width: 1.5 });
          g.point(center, { size: 3.5, color: 'purple' });
        }
        g.text([(B.x + C.x) / 2, (B.y + C.y) / 2], 'a', { color: 'blue', math: true, size: 17, dx: 8, dy: -8, bold: true });
        g.text([(A.x + C.x) / 2, (A.y + C.y) / 2], 'b', { color: 'red', math: true, size: 17, dx: -14, dy: -8, bold: true });
        g.text([(A.x + B.x) / 2, (A.y + B.y) / 2], 'c', { color: 'green', math: true, size: 17, dy: 18, align: 'center', bold: true });

        const bx = 8;
        const sc = 0.35;
        const len = Math.min(2 * R * sc, 5.8);
        const rows = [['a / sin A', 'blue', 2.8], ['b / sin B', 'red', 1], ['c / sin C', 'green', -0.8], ['2R, the diameter', 'purple', -2.6]];
        for (const [label, color, y] of rows) {
          g.text([bx, y + 0.6], `${label} = ${fmt(2 * R)}`, { color, size: 14, bold: true });
          g.rect(bx, y, len, 0.4, { color, fill: true, fillAlpha: 0.4, width: 2 });
        }
      },
      readout(s) {
        const { A, B, C } = s;
        const a = dist(B, C);
        const b = dist(A, C);
        const c = dist(A, B);
        if (polygonArea([A, B, C]) < 0.2 || Math.min(a, b, c) < 0.3) return ['Move the corners apart to form a triangle.'];
        const ang = (P, Q, T) => angleAt(P, Q, T);
        const sinA = Math.sin(ang(B, A, C));
        const sinB = Math.sin(ang(A, B, C));
        const sinC = Math.sin(ang(A, C, B));
        return [
          `$\\frac{a}{\\sin A} = \\frac{${fmt(a)}}{${fmt(sinA, 3)}} = ${fmt(a / sinA)}$`,
          `$\\frac{b}{\\sin B} = ${fmt(b / sinB)}$`,
          `$\\frac{c}{\\sin C} = ${fmt(c / sinC)}$`,
        ];
      },
    },
    quiz: [
      { q: 'In a triangle, $a = 8$, $A = 30^\\circ$ and $B = 45^\\circ$. What is $b$?', options: ['$8\\sqrt{2}$', '$4\\sqrt{2}$', '12', '$\\frac{8}{\\sqrt{2}}$'], answer: 0, explain: '$b = \\frac{a \\sin B}{\\sin A} = \\frac{8 \\cdot \\frac{\\sqrt{2}}{2}}{\\frac{1}{2}} = 8\\sqrt{2}$.' },
      { q: 'What does the common ratio $\\frac{a}{\\sin A}$ equal, geometrically?', options: ['The diameter of the circumscribed circle', 'The radius of the circumscribed circle', 'The perimeter of the triangle', 'The area of the triangle'], answer: 0, explain: 'The ratio equals $2R$, where $R$ is the circumradius, so it is the diameter.' },
      { q: 'In a right triangle with $A = 90^\\circ$ and hypotenuse $a = 10$, what is the circumradius $R$?', options: ['5', '10', '20', '$\\frac{5}{2}$'], answer: 0, explain: '$\\frac{a}{\\sin A} = \\frac{10}{1} = 10 = 2R$, so $R = 5$.' },
    ],
  },
  {
    id: 'law-of-cosines',
    title: 'The Law of Cosines',
    tutorial: `The **law of cosines** is the Pythagorean theorem with a correction for angles other than $90^\\circ$: $$c^2 = a^2 + b^2 - 2ab\\cos C.$$ At $C = 90^\\circ$ the correction is zero. For acute $C$ it makes $c^2$ smaller, and for obtuse $C$ it makes $c^2$ larger, because $\\cos C$ changes sign.`,
    tryIt: 'Open the angle at C past 90° and watch the correction bar flip from shrinking the total to adding to it.',
    viz: {
      view: { x: [-6, 16.5], y: [-1.5, 7] },
      params: {
        gamma: { label: '$C$', min: 10, max: 170, step: 1, value: 60, format: (v) => `${v}°` },
      },
      init(s) {
        s.a = 4;
      },
      points: {
        A: { x: 4.5, y: 0, color: 'blue', labelDir: [10, 18], constrain: (p) => [clamp(p.x, 1, 5), 0] },
        B: {
          x: 4 * Math.cos(60 * DEG), y: 4 * Math.sin(60 * DEG), color: 'red', labelDir: [10, -12],
          constrain: (p, s) => {
            s.a = clamp(Math.hypot(p.x, p.y), 1, 5);
            s.gamma = clamp(Math.round(Math.atan2(p.y, p.x) / DEG), 10, 170);
            return polar(s.a, s.gamma * DEG);
          },
        },
      },
      draw(g, s) {
        const C = [0, 0];
        const gamma = s.gamma * DEG;
        const B = polar(s.a, gamma);
        s.B.x = B.x; s.B.y = B.y;
        const A = s.A;
        const a = s.a;
        const b = A.x;
        const c2 = a * a + b * b - 2 * a * b * Math.cos(gamma);
        g.polygon([C, A, B], { color: 'gold', fill: true, fillAlpha: 0.14, stroke: false });
        g.segment(C, A, { color: 'red', width: 3 });
        g.segment(C, B, { color: 'blue', width: 3 });
        g.segment(A, B, { color: 'purple', width: 4 });
        if (Math.abs(s.gamma - 90) < 1) g.rightAngle(A, C, B, { color: 'ink', size: 14 });
        else g.angle(A, C, B, { color: 'green', radius: 32, fill: true });
        g.text([A.x / 2, 0], 'b', { color: 'red', math: true, size: 17, align: 'center', baseline: 'top', dy: 8 });
        g.text([B.x / 2, B.y / 2], 'a', { color: 'blue', math: true, size: 17, dx: -14, dy: -8 });
        g.text([(A.x + B.x) / 2, (A.y + B.y) / 2], 'c', { color: 'purple', math: true, size: 17, dx: 10, dy: -8 });
        g.point(C, { label: 'C', labelDir: [-16, 14], size: 4 });

        const bx = 7;
        const sc = 0.09;
        const aa = a * a * sc;
        const bb = b * b * sc;
        const correction = -2 * a * b * Math.cos(gamma) * sc;
        const y1 = 4.6;
        const y2 = 2.6;
        const y3 = 0.6;
        const h = 0.6;
        g.text([bx, y1 + h + 0.2], `a² + b² = ${fmt(a * a + b * b)}`, { color: 'ink', size: 14, bold: true });
        g.rect(bx, y1, aa, h, { color: 'blue', fill: true, fillAlpha: 0.45, width: 2 });
        g.rect(bx + aa, y1, bb, h, { color: 'red', fill: true, fillAlpha: 0.45, width: 2 });
        g.text([bx, y2 + h + 0.2], `correction −2ab cos C = ${fmt(c2 - a * a - b * b)}`, { color: 'orange', size: 14, bold: true });
        const endSum = bx + aa + bb;
        if (Math.abs(correction) > 0.02) g.arrow([endSum, y2 + h / 2], [endSum + correction, y2 + h / 2], { color: 'orange', width: 5 });
        g.segment([endSum, y1], [endSum, y3 + h], { color: 'faint', dash: [4, 5], width: 1 });
        g.text([bx, y3 + h + 0.2], `c² = ${fmt(c2)}`, { color: 'purple', size: 14, bold: true });
        g.rect(bx, y3, c2 * sc, h, { color: 'purple', fill: true, fillAlpha: 0.45, width: 2 });
      },
      readout(s) {
        const a = s.a;
        const b = s.A.x;
        const g = s.gamma * DEG;
        const c2 = a * a + b * b - 2 * a * b * Math.cos(g);
        return [
          `$a = ${fmt(a)},\\ b = ${fmt(b)},\\ C = ${s.gamma}^\\circ$`,
          `$c^2 = ${fmt(a * a)} + ${fmt(b * b)} - 2(${fmt(a)})(${fmt(b)})(${fmt(Math.cos(g), 3)}) = ${fmt(c2)}$`,
          `$c = ${fmt(Math.sqrt(c2))}$`,
        ];
      },
    },
    quiz: [
      { q: 'A triangle has $a = 3$, $b = 5$ and $C = 60^\\circ$. What is $c$?', options: ['$\\sqrt{19}$', '7', '$\\sqrt{34}$', '2'], answer: 0, explain: '$c^2 = 9 + 25 - 2(3)(5)\\cos 60^\\circ = 34 - 15 = 19$, so $c = \\sqrt{19}$.' },
      { q: 'To what does the law of cosines reduce when $C = 90^\\circ$?', options: ['The Pythagorean theorem', 'The law of sines', '$c = a + b$', '$c^2 = a^2 - b^2$'], answer: 0, explain: '$\\cos 90^\\circ = 0$, so the correction term vanishes and $c^2 = a^2 + b^2$.' },
      { q: 'A triangle has sides 5, 6 and 7. What is the cosine of the angle opposite the side of length 7?', options: ['$\\frac{1}{5}$', '$-\\frac{1}{5}$', '$\\frac{7}{60}$', '$\\frac{1}{2}$'], answer: 0, explain: '$49 = 25 + 36 - 60\\cos C$, so $\\cos C = \\frac{12}{60} = \\frac{1}{5}$.' },
    ],
  },
  {
    id: 'ambiguous-case',
    title: 'The Ambiguous SSA Case',
    tutorial: `Two sides and a non-included angle may not fix a triangle. Hold angle $A$ and side $b$, then swing side $a$ from the top vertex. For an acute $A$ the height is $h = b\\sin A$. If $a < h$ the side misses the base, if $a = h$ it just touches, and if $h < a < b$ it crosses twice, giving two different triangles.`,
    tryIt: 'Slide $a$ from short to long. The swinging arc gives no triangle, then one, then two, then back to one.',
    viz: {
      view: { x: [-7.5, 13.5], y: [-1.2, 6.8] },
      params: {
        a: { label: '$a$', min: 0.5, max: 7, step: 0.02, value: 4, play: { speed: 0.8, loop: true } },
      },
      points: {
        C: {
          x: 6 * Math.cos(35 * DEG), y: 6 * Math.sin(35 * DEG), color: 'purple', labelDir: [10, -14],
          constrain: (p) => polar(clamp(Math.hypot(p.x, p.y), 2, 6), clamp(Math.atan2(p.y, p.x), 15 * DEG, 150 * DEG)),
        },
      },
      draw(g, s) {
        const A = [0, 0];
        const C = s.C;
        const h = C.y;
        const a = s.a;
        const v = g.view;
        g.segment([v.xmin, 0], [v.xmax, 0], { color: 'faint', width: 1.5 });
        g.segment(A, [v.xmax, 0], { color: 'axis', width: 2.5 });
        const roots = [];
        if (Math.abs(a - h) < 0.03) roots.push(C.x);
        else if (a > h) {
          const d = Math.sqrt(a * a - h * h);
          roots.push(C.x - d, C.x + d);
        }
        const valid = roots.filter((x) => x > 0.02);
        const colors = ['blue', 'red'];
        valid.forEach((x, i) => {
          g.polygon([A, C, [x, 0]], { color: colors[i], fill: true, fillAlpha: 0.15, width: 2.5 });
          g.point([x, 0], { color: colors[i], size: 6, label: valid.length > 1 ? `B${i + 1}` : 'B', labelDir: [-6, 18] });
        });
        for (const x of roots.filter((r) => r <= 0.02)) g.point([x, 0], { color: 'muted', size: 5 });
        g.circle(C, a, { color: 'green', width: 1.5, dash: [5, 5] });
        g.segment(C, [C.x, 0], { color: 'orange', dash: [4, 5], width: 2 });
        g.rightAngle(A, [C.x, 0], C, { color: 'orange', size: 10 });
        g.text([C.x, h / 2], 'h', { color: 'orange', math: true, size: 16, dx: 8, baseline: 'middle' });
        g.segment(A, C, { color: 'ink', width: 3 });
        g.text([C.x / 2, h / 2], 'b', { color: 'ink', math: true, size: 16, dx: -12, dy: -10 });
        g.angle([1, 0], A, C, { color: 'green', radius: 30, fill: true, label: 'A', size: 15, math: true });
        g.point(A, { size: 4 });
      },
      readout(s) {
        const h = s.C.y;
        const b = Math.hypot(s.C.x, s.C.y);
        const angA = Math.atan2(s.C.y, s.C.x) / DEG;
        let count = 0;
        if (Math.abs(s.a - h) < 0.03) count = s.C.x > 0.02 ? 1 : 0;
        else if (s.a > h) {
          const d = Math.sqrt(s.a * s.a - h * h);
          count = [s.C.x - d, s.C.x + d].filter((x) => x > 0.02).length;
        }
        return [
          `$A = ${fmt(angA, 1)}^\\circ,\\ b = ${fmt(b)},\\ a = ${fmt(s.a)}$`,
          `$h = b\\sin A = ${fmt(h)}$`,
          `Triangles possible: **${count}**`,
        ];
      },
    },
    quiz: [
      { q: 'With $A = 30^\\circ$ and $b = 10$, how many triangles have $a = 4$?', options: ['0', '1', '2', 'Infinitely many'], answer: 0, explain: '$h = 10\\sin 30^\\circ = 5$, and $a = 4 < h$, so the side cannot reach the base.' },
      { q: 'With $A = 30^\\circ$ and $b = 10$, how many triangles have $a = 7$?', options: ['2', '1', '0', 'Infinitely many'], answer: 0, explain: '$h = 5$ and $5 < 7 < 10$, so the side crosses the base at two valid points.' },
      { q: 'With $A = 30^\\circ$ and $b = 10$, how many triangles have $a = 12$?', options: ['1', '2', '0', 'Infinitely many'], answer: 0, explain: 'Since $a \\ge b$, the arc crosses the ray from $A$ on the right side only once.' },
    ],
  },
];
