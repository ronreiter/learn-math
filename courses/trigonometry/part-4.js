import { DEG, TAU, clamp, fmt, polar } from '../../src/viz/mathutil.js';

const PI = Math.PI;
const signedI = (a, b) => `${fmt(a)} ${b < 0 ? '-' : '+'} ${fmt(Math.abs(b))}i`;

// Partial sum of the square wave series with n odd harmonics.
const squareSum = (n, x) => {
  let total = 0;
  for (let k = 1; k <= n; k++) {
    const m = 2 * k - 1;
    total += Math.sin(m * x) / m;
  }
  return (4 / PI) * total;
};

export default [
  {
    id: 'triangle-area-with-sine',
    title: 'Triangle Area with Sine',
    tutorial: `If you know two sides and the angle between them, the height is $h = a\\sin C$, so $$\\text{Area} = \\frac{1}{2}ab\\sin C.$$ As $C$ grows, the height rises until $C = 90^\\circ$, where the area is largest, and then it falls again. Because $\\sin C = \\sin(180^\\circ - C)$, an angle and its supplement give equal areas.`,
    tryIt: 'Sweep the angle from 10° to 170° and watch the dot run over the sine curve on the right. Compare 60° with 120°.',
    viz: {
      view: { x: [-6, 16], y: [-1.5, 6.2] },
      params: {
        gamma: { label: '$C$', min: 10, max: 170, step: 1, value: 50, play: { speed: 25, loop: true }, format: (v) => `${Math.round(v)}°` },
      },
      init(s) {
        s.a = 4.2;
      },
      points: {
        A: { x: 5, y: 0, color: 'blue', labelDir: [10, 18], constrain: (p) => [clamp(p.x, 1, 6), 0] },
        B: {
          x: 4.2 * Math.cos(50 * DEG), y: 4.2 * Math.sin(50 * DEG), color: 'red', labelDir: [10, -12],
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
        const b = s.A.x;
        const a = s.a;
        const H = [B.x, 0];
        const area = 0.5 * a * b * Math.sin(gamma);
        g.segment([-5.6, 0], [6.4, 0], { color: 'faint', width: 1 });
        g.polygon([C, s.A, B], { color: 'gold', fill: true, fillAlpha: 0.25, stroke: false });
        if (B.x < 0) g.segment(C, H, { color: 'orange', dash: [4, 5], width: 2 });
        g.segment(H, B, { color: 'orange', dash: [5, 5], width: 3 });
        if (Math.abs(B.x) > 0.25) g.rightAngle(C, H, B, { color: 'orange', size: 10 });
        g.segment(C, s.A, { color: 'red', width: 3.5 });
        g.segment(C, B, { color: 'blue', width: 3.5 });
        g.segment(s.A, B, { color: 'ink', width: 2.5 });
        g.angle([1, 0], C, B, { color: 'green', radius: 30, fill: true, label: 'C', math: true, size: 15 });
        g.text([B.x, B.y / 2], 'h', { color: 'orange', math: true, size: 16, dx: 8, baseline: 'middle' });
        g.text([b / 2, 0], 'b', { color: 'red', math: true, size: 16, align: 'center', baseline: 'top', dy: 8 });
        g.text([B.x / 2, B.y / 2], 'a', { color: 'blue', math: true, size: 16, dx: -14, dy: -8 });

        const px = (d) => 7 + d / 22.5;
        const yScale = 0.3;
        g.segment([7, 0], [15.4, 0], { color: 'axis', width: 1.5 });
        g.segment([7, 0], [7, 5], { color: 'axis', width: 1.5 });
        for (const d of [0, 45, 90, 135, 180]) {
          g.segment([px(d), -0.08], [px(d), 0.08], { color: 'axis', width: 1.5 });
          g.text([px(d), 0], `${d}°`, { color: 'muted', size: 13, align: 'center', baseline: 'top', dy: 6 });
        }
        g.text([7, 5.05], 'Area as C changes', { color: 'ink', size: 14, bold: true });
        g.curve((d) => [px(d), 0.5 * a * b * Math.sin(d * DEG) * yScale], 0, 180, { samples: 180, color: 'blue', width: 3 });
        g.segment([px(s.gamma), 0], [px(s.gamma), area * yScale], { color: 'orange', width: 3 });
        g.point([px(s.gamma), area * yScale], { color: 'red', size: 6.5 });
        g.text([px(s.gamma), area * yScale], fmt(area), { color: 'red', size: 14, align: 'center', baseline: 'bottom', dy: -10, bold: true });
      },
      readout(s) {
        const gamma = s.gamma * DEG;
        const b = s.A.x;
        const area = 0.5 * s.a * b * Math.sin(gamma);
        return [
          `$a = ${fmt(s.a)},\\ b = ${fmt(b)},\\ C = ${Math.round(s.gamma)}^\\circ$`,
          `$h = a\\sin C = ${fmt(s.a * Math.sin(gamma))}$`,
          `$\\text{Area} = \\frac{1}{2}(${fmt(s.a)})(${fmt(b)})\\sin C = ${fmt(area)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A triangle has $a = 6$, $b = 8$ and $C = 30^\\circ$. What is its area?', options: ['12', '24', '48', '$12\\sqrt{3}$'], answer: 0, explain: '$\\frac{1}{2}(6)(8)\\sin 30^\\circ = 24 \\cdot \\frac{1}{2} = 12$.' },
      { q: 'With $a$ and $b$ fixed, which angle $C$ gives the largest area?', options: ['$90^\\circ$', '$45^\\circ$', '$60^\\circ$', '$120^\\circ$'], answer: 0, explain: 'The area is proportional to $\\sin C$, which reaches its maximum value 1 at $C = 90^\\circ$.' },
      { q: 'A triangle has $a = b = 10$ and $C = 150^\\circ$. What is its area?', options: ['25', '$25\\sqrt{3}$', '50', '$-25$'], answer: 0, explain: '$\\sin 150^\\circ = \\frac{1}{2}$, so the area is $\\frac{1}{2} \\cdot 100 \\cdot \\frac{1}{2} = 25$.' },
    ],
  },
  {
    id: 'heights-and-distances',
    title: 'Heights and Distances',
    tutorial: `Trigonometry turns angles into distances you cannot measure directly. Standing a distance $x$ from a tower, you see its top at elevation $\\alpha$, and $H = x\\tan\\alpha$. Without knowing $x$, take a second sight from $d$ farther back at angle $\\beta$. Then $$H = \\frac{d}{\\cot\\beta - \\cot\\alpha}.$$`,
    tryIt: 'Move the two observers along the ground. The formula uses only d and the two angles, and it still recovers the true height every time.',
    viz: {
      view: { x: [-2.8, 11.5], y: [-1.5, 8] },
      params: {
        H: { label: 'True height $H$', min: 1.5, max: 7, step: 0.1, value: 5 },
      },
      points: {
        N: {
          x: 6, y: 0, color: 'blue', labelDir: [-6, 22],
          constrain: (p, s) => [clamp(p.x, Math.max(3, s.F.x + 1), 8), 0],
        },
        F: {
          x: 1.5, y: 0, color: 'red', labelDir: [-6, 22],
          constrain: (p, s) => [clamp(p.x, -1.5, s.N.x - 1), 0],
        },
      },
      draw(g, s) {
        const tx = 9.5;
        const T = [tx, s.H];
        const { N, F } = s;
        g.segment([g.view.xmin, 0], [g.view.xmax, 0], { color: 'axis', width: 2 });
        g.polygon([[tx - 0.4, 0], [tx + 0.4, 0], [tx + 0.4, s.H], [tx - 0.4, s.H]], { color: 'muted', fill: true, width: 2 });
        g.point(T, { color: 'ink', size: 4.5, label: 'top', labelDir: [10, -6], math: false, labelSize: 14 });
        g.segment(N, T, { color: 'blue', width: 2 });
        g.segment(F, T, { color: 'red', width: 2 });
        g.angle([N.x + 1, 0], N, T, { color: 'blue', radius: 36, fill: true, label: 'α', size: 15 });
        g.angle([F.x + 1, 0], F, T, { color: 'red', radius: 40, fill: true, label: 'β', size: 15 });
        g.segment([F.x, -0.55], [N.x, -0.55], { color: 'green', width: 3 });
        g.segment([F.x, -0.7], [F.x, -0.4], { color: 'green', width: 2 });
        g.segment([N.x, -0.7], [N.x, -0.4], { color: 'green', width: 2 });
        g.text([(F.x + N.x) / 2, -0.55], `d = ${fmt(N.x - F.x)}`, { color: 'green', size: 14, align: 'center', baseline: 'top', dy: 6, bold: true });
        g.segment([tx, 0], T, { color: 'orange', width: 3, dash: [5, 4] });
        g.text([tx, s.H / 2], 'H', { color: 'orange', math: true, size: 16, dx: 10, baseline: 'middle' });
      },
      readout(s) {
        const tx = 9.5;
        const alpha = Math.atan2(s.H, tx - s.N.x);
        const beta = Math.atan2(s.H, tx - s.F.x);
        const d = s.N.x - s.F.x;
        const est = d / (1 / Math.tan(beta) - 1 / Math.tan(alpha));
        return [
          `$\\alpha = ${fmt(alpha / DEG, 1)}^\\circ,\\ \\beta = ${fmt(beta / DEG, 1)}^\\circ,\\ d = ${fmt(d)}$`,
          `$H = \\frac{${fmt(d)}}{\\cot\\beta - \\cot\\alpha} = ${fmt(est)}$`,
        ];
      },
    },
    quiz: [
      { q: 'You stand 30 m from a tree and see its top at $45^\\circ$ elevation. How tall is the tree?', options: ['30 m', '15 m', '$30\\sqrt{2}$ m', '$\\frac{30}{\\sqrt{2}}$ m'], answer: 0, explain: '$H = 30\\tan 45^\\circ = 30 \\cdot 1 = 30$ m.' },
      { q: 'A 5 m ladder leans against a wall at $60^\\circ$ to the ground. How high does it reach, to two decimals?', options: ['4.33 m', '2.50 m', '8.66 m', '5.00 m'], answer: 0, explain: 'Height is the side opposite the angle: $5\\sin 60^\\circ = 5(0.866) \\approx 4.33$ m.' },
      { q: 'Two observers $d = 10$ apart see a tower top at $60^\\circ$ (near) and $30^\\circ$ (far). What is the height $H$?', options: ['$5\\sqrt{3}$', '$10\\sqrt{3}$', '$\\frac{10}{\\sqrt{3}}$', '5'], answer: 0, explain: '$\\cot 30^\\circ - \\cot 60^\\circ = \\sqrt{3} - \\frac{1}{\\sqrt{3}} = \\frac{2}{\\sqrt{3}}$, so $H = \\frac{10\\sqrt{3}}{2} = 5\\sqrt{3}$.' },
    ],
  },
  {
    id: 'simple-harmonic-motion',
    title: 'Simple Harmonic Motion',
    tutorial: `**Simple harmonic motion** is the shadow of uniform circular motion. A point going around a circle of radius $A$ at angular speed $\\omega$ has height $$x(t) = A\\sin(\\omega t).$$ A mass on a spring moves the same way. The period is $\\frac{2\\pi}{\\omega}$, and the greatest speed is $A\\omega$, reached as the mass passes the center.`,
    tryIt: 'Change $A$ and $\\omega$ while it runs. The mass, the point on the circle, and the trace all share one height.',
    viz: {
      view: { x: [-8.6, 11.4], y: [-3.5, 3.5] },
      animate: true,
      params: {
        A: { label: '$A$', min: 0.5, max: 2.5, step: 0.05, value: 2 },
        w: { label: '$\\omega$', min: 0.5, max: 4, step: 0.05, value: 1.5 },
      },
      draw(g, s) {
        const t = s.time;
        const y = s.A * Math.sin(s.w * t);
        const Cc = [-6, 0];
        const P = polar(s.A, s.w * t, Cc);
        const railX = -2.8;

        g.segment([Cc[0] - 2.7, 0], [Cc[0] + 2.7, 0], { color: 'faint', width: 1 });
        g.segment([Cc[0], -2.7], [Cc[0], 2.7], { color: 'faint', width: 1 });
        g.circle(Cc, s.A, { color: 'muted', width: 1.5 });
        g.segment(Cc, P, { color: 'blue', width: 2.5 });
        g.point(P, { color: 'blue', size: 6.5 });
        g.segment(P, [railX - 0.55, y], { color: 'blue', dash: [4, 5], width: 1.5 });

        g.segment([railX, -3], [railX, 3.3], { color: 'faint', width: 1 });
        g.segment([railX - 0.8, 3.3], [railX + 0.8, 3.3], { color: 'ink', width: 3 });
        const topOfMass = y + 0.4;
        const coils = 12;
        const zig = [[railX, 3.3]];
        for (let i = 1; i < coils; i++) {
          const yy = 3.3 + ((topOfMass - 3.3) * i) / coils;
          zig.push([railX + (i % 2 ? 0.3 : -0.3), yy]);
        }
        zig.push([railX, topOfMass]);
        g.polyline(zig, { color: 'muted', width: 2 });
        g.rect(railX - 0.55, y - 0.4, 1.1, 0.8, { color: 'red', fill: true, fillAlpha: 0.5, width: 2.5 });

        g.segment([-0.2, 0], [11.2, 0], { color: 'axis', width: 1.5 });
        g.segment([0, -3.2], [0, 3.2], { color: 'axis', width: 1.5 });
        for (let i = 2; i <= 10; i += 2) {
          g.segment([i, -0.07], [i, 0.07], { color: 'axis', width: 1.5 });
          g.text([i, 0], `${i}`, { color: 'muted', size: 12, align: 'center', baseline: 'top', dy: 6 });
        }
        g.text([11.2, 3.1], 'seconds ago', { color: 'muted', size: 12, align: 'right', baseline: 'middle' });
        g.plot((u) => s.A * Math.sin(s.w * (t - u)), { from: 0, to: 11, color: 'red', width: 3 });
        g.segment([railX + 0.55, y], [0, y], { color: 'red', dash: [4, 5], width: 1.5 });
        g.point([0, y], { color: 'red', size: 6 });
      },
      readout(s) {
        const y = s.A * Math.sin(s.w * s.time);
        const v = s.A * s.w * Math.cos(s.w * s.time);
        return [
          `$x = ${fmt(y)},\\ \\text{speed now} = ${fmt(Math.abs(v))}$`,
          `$T = \\frac{2\\pi}{\\omega} = ${fmt(TAU / s.w)}$`,
          `$\\text{Max speed} = A\\omega = ${fmt(s.A * s.w)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the period of $x(t) = 3\\sin(2t)$?', options: ['$\\pi$', '$2\\pi$', '3', '$4\\pi$'], answer: 0, explain: '$T = \\frac{2\\pi}{\\omega} = \\frac{2\\pi}{2} = \\pi$.' },
      { q: 'What is the maximum speed for $x(t) = 3\\sin(2t)$?', options: ['6', '3', '2', '12'], answer: 0, explain: 'The maximum speed is $A\\omega = 3 \\times 2 = 6$.' },
      { q: 'A mass oscillates with $\\omega = 4\\pi$ rad/s. How many full cycles does it make per second?', options: ['2', '$4\\pi$', '$\\frac{1}{2}$', '4'], answer: 0, explain: 'Frequency is $\\frac{\\omega}{2\\pi} = \\frac{4\\pi}{2\\pi} = 2$ cycles per second.' },
    ],
  },
  {
    id: 'adding-waves-and-beats',
    title: 'Adding Waves and Beats',
    tutorial: `Adding two waves of nearly equal frequency makes **beats**: a swelling and fading. The identity $$\\sin A + \\sin B = 2\\sin\\frac{A+B}{2}\\cos\\frac{A-B}{2}$$ shows a fast wave inside a slow **envelope**. The beats occur at the difference of the two frequencies. At equal frequency, phase decides: in step the waves double, and half a cycle apart they cancel.`,
    tryIt: 'Set $\\omega_2$ to 6, then sweep the phase to $\\pi$ and watch the sum vanish. Then nudge $\\omega_2$ away and the beats return.',
    viz: {
      view: { x: [0, 16], y: [-4.9, 7], lockAspect: false },
      params: {
        w2: { label: '$\\omega_2$', min: 3, max: 9, step: 0.05, value: 7 },
        phi: { label: 'Phase $\\varphi$', min: 0, max: TAU, step: 0.01, value: 0, format: (v) => `${fmt(v)} rad` },
        env: { label: 'Show the envelope', type: 'toggle', value: true },
      },
      draw(g, s) {
        const w1 = 6;
        const ya = 5.4;
        const yb = 2.4;
        const yc = -1.7;
        const lineStyle = { color: 'faint', width: 1 };
        for (const y of [ya, yb, yc]) g.segment([0, y], [16, y], lineStyle);
        g.plot((x) => ya + Math.sin(w1 * x), { color: 'blue', width: 2 });
        g.plot((x) => yb + Math.sin(s.w2 * x + s.phi), { color: 'red', width: 2 });
        const envelope = (x) => 2 * Math.abs(Math.cos(((w1 - s.w2) * x - s.phi) / 2));
        if (s.env) {
          g.fillBetween((x) => yc + envelope(x), (x) => yc - envelope(x), 0, 16, { color: 'orange', alpha: 0.14 });
          g.plot((x) => yc + envelope(x), { color: 'orange', width: 2 });
          g.plot((x) => yc - envelope(x), { color: 'orange', width: 2 });
        }
        g.plot((x) => yc + Math.sin(w1 * x) + Math.sin(s.w2 * x + s.phi), { color: 'purple', width: 2.5 });
        g.text([0.25, ya + 1.2], 'wave 1', { color: 'blue', size: 14, bold: true });
        g.text([0.25, yb + 1.2], 'wave 2', { color: 'red', size: 14, bold: true });
        g.text([0.25, yc + 2.25], 'sum', { color: 'purple', size: 14, bold: true });
        for (let x = 2; x <= 14; x += 2) {
          g.segment([x, -4.35], [x, -4.15], { color: 'axis', width: 1.5 });
          g.text([x, -4.45], `${x}`, { color: 'muted', size: 12, align: 'center', baseline: 'top' });
        }
        g.segment([0, -4.25], [16, -4.25], { color: 'axis', width: 1.5 });
      },
      readout(s) {
        const dw = Math.abs(6 - s.w2);
        if (dw < 0.03) {
          return [
            '$\\omega_1 = \\omega_2 = 6$, no beats',
            `$\\text{Amplitude of the sum} = 2\\left|\\cos\\frac{\\varphi}{2}\\right| = ${fmt(2 * Math.abs(Math.cos(s.phi / 2)))}$`,
          ];
        }
        return [
          `$\\omega_1 = 6,\\ \\omega_2 = ${fmt(s.w2)}$`,
          `$\\text{Beat rate} = |\\omega_1 - \\omega_2| = ${fmt(dw)}$`,
          `$\\text{Time between beats} = \\frac{2\\pi}{${fmt(dw)}} = ${fmt(TAU / dw)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is $\\sin x + \\sin(x + \\pi)$?', options: ['0', '$2\\sin x$', '$\\sin 2x$', '$\\sin x$'], answer: 0, explain: '$\\sin(x + \\pi) = -\\sin x$, so the two waves cancel exactly.' },
      { q: 'Two tones of 440 Hz and 444 Hz sound together. How many beats per second do you hear?', options: ['4', '2', '442', '884'], answer: 0, explain: 'The beat rate is the difference of the frequencies: $444 - 440 = 4$ per second.' },
      { q: 'In $\\sin A + \\sin B = 2\\sin\\frac{A+B}{2}\\cos\\frac{A-B}{2}$, with $A$ and $B$ close together, which factor is the slow envelope?', options: ['$\\cos\\frac{A-B}{2}$', '$\\sin\\frac{A+B}{2}$', 'The factor 2', '$\\sin A$'], answer: 0, explain: 'When $A$ and $B$ are close, $\\frac{A-B}{2}$ changes slowly, so its cosine is the slow envelope.' },
    ],
  },
  {
    id: 'polar-form-and-euler',
    title: 'Polar Form and Euler',
    tutorial: `A complex number is a point in the plane. **Polar form** writes it as a length and an angle: $z = r(\\cos\\theta + i\\sin\\theta)$. Euler's formula packs that into one symbol: $$e^{i\\theta} = \\cos\\theta + i\\sin\\theta.$$ Multiplying complex numbers multiplies their lengths and adds their angles, which is the angle addition formula in disguise.`,
    tryIt: 'Drag z and w and watch the product turn by both angles. Switch to the series and slide $\\theta$ to $\\pi$ to see $e^{i\\pi} = -1$.',
    viz: {
      view: { x: [-5.8, 5.8], y: [-3.6, 3.6] },
      params: {
        mode: { label: 'Show', type: 'select', value: 'polar', options: { polar: 'Multiply', series: 'Series for e' } },
        theta: { label: '$\\theta$', min: 0, max: PI, step: 0.01, value: 2.2, play: { speed: 0.6, loop: true }, format: (v) => `${fmt(v)} rad`, visible: (s) => s.mode === 'series' },
        n: { label: 'Terms', min: 1, max: 14, step: 1, value: 5, visible: (s) => s.mode === 'series' },
      },
      points: {
        z: {
          x: 1.4 * Math.cos(0.7), y: 1.4 * Math.sin(0.7), color: 'blue', visible: (s) => s.mode === 'polar',
          constrain: (p) => polar(clamp(Math.hypot(p.x, p.y), 0.3, 1.8), Math.atan2(p.y, p.x)),
        },
        w: {
          x: 1.2 * Math.cos(1.5), y: 1.2 * Math.sin(1.5), color: 'red', visible: (s) => s.mode === 'polar',
          constrain: (p) => polar(clamp(Math.hypot(p.x, p.y), 0.3, 1.8), Math.atan2(p.y, p.x)),
        },
      },
      draw(g, s) {
        g.grid({ step: 1, minor: false });
        g.axes({ step: 1, formatY: (v) => `${v}i` });
        g.circle([0, 0], 1, { color: 'muted', width: 1.5 });
        if (s.mode === 'polar') {
          const r1 = Math.hypot(s.z.x, s.z.y);
          const r2 = Math.hypot(s.w.x, s.w.y);
          const a1 = Math.atan2(s.z.y, s.z.x);
          const a2 = Math.atan2(s.w.y, s.w.x);
          const r = r1 * r2;
          const p = polar(r, a1 + a2);
          g.arrow([0, 0], s.z, { color: 'blue', width: 2.5 });
          g.arrow([0, 0], s.w, { color: 'red', width: 2.5 });
          g.arrow([0, 0], p, { color: 'purple', width: 3.5 });
          const arcTo = (rad, a, color) => {
            if (Math.abs(a) > 0.01) g.arc([0, 0], rad, 0, a, { color, width: 2.5 });
          };
          arcTo(0.5, a1, 'blue');
          arcTo(0.72, a2, 'red');
          arcTo(0.94, a1 + a2, 'purple');
          g.point(p, { color: 'purple', size: 6.5, label: 'zw', labelDir: [10, -14] });
        } else {
          let re = 1;
          let im = 0;
          let termRe = 1;
          let termIm = 0;
          const pts = [[0, 0], [re, im]];
          for (let k = 1; k < s.n; k++) {
            const nextRe = (-termIm * s.theta) / k;
            const nextIm = (termRe * s.theta) / k;
            termRe = nextRe;
            termIm = nextIm;
            re += termRe;
            im += termIm;
            pts.push([re, im]);
          }
          const colors = ['blue', 'red', 'green', 'orange', 'purple', 'teal'];
          for (let i = 0; i + 1 < pts.length; i++) {
            g.arrow(pts[i], pts[i + 1], { color: colors[i % colors.length], width: 2.5 });
          }
          g.arc([0, 0], 0.5, 0, s.theta, { color: 'green', width: 2.5 });
          const target = polar(1, s.theta);
          g.point(target, { color: 'pink', size: 7, label: 'e^{iθ}'.replace('^{iθ}', 'ⁱᶿ'), labelDir: [10, -14], math: false, labelSize: 16 });
        }
      },
      readout(s) {
        if (s.mode === 'polar') {
          const r1 = Math.hypot(s.z.x, s.z.y);
          const r2 = Math.hypot(s.w.x, s.w.y);
          const a1 = Math.atan2(s.z.y, s.z.x) / DEG;
          const a2 = Math.atan2(s.w.y, s.w.x) / DEG;
          const sum = (((a1 + a2 + 180) % 360) + 360) % 360 - 180;
          return [
            `$z: r = ${fmt(r1)},\\ \\theta = ${fmt(a1, 1)}^\\circ$`,
            `$w: r = ${fmt(r2)},\\ \\theta = ${fmt(a2, 1)}^\\circ$`,
            `$zw: r = ${fmt(r1 * r2)},\\ \\theta = ${fmt(sum, 1)}^\\circ$`,
          ];
        }
        let re = 1;
        let im = 0;
        let termRe = 1;
        let termIm = 0;
        for (let k = 1; k < s.n; k++) {
          const nextRe = (-termIm * s.theta) / k;
          const nextIm = (termRe * s.theta) / k;
          termRe = nextRe;
          termIm = nextIm;
          re += termRe;
          im += termIm;
        }
        const tr = Math.cos(s.theta);
        const ti = Math.sin(s.theta);
        return [
          `$\\text{Sum of ${s.n} terms} = ${signedI(re, im)}$`,
          `$e^{i\\theta} = ${signedI(tr, ti)}$`,
          `$\\text{Distance} = ${fmt(Math.hypot(re - tr, im - ti), 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is $e^{i\\pi}$?', options: ['$-1$', '1', '$i$', '0'], answer: 0, explain: '$e^{i\\pi} = \\cos\\pi + i\\sin\\pi = -1 + 0i = -1$.' },
      { q: 'What is $\\left(2e^{i\\pi/3}\\right)\\left(3e^{i\\pi/6}\\right)$?', options: ['$6e^{i\\pi/2}$', '$5e^{i\\pi/2}$', '$6e^{i\\pi/18}$', '$6e^{i\\pi/6}$'], answer: 0, explain: 'Multiply the lengths, $2 \\times 3 = 6$, and add the angles, $\\frac{\\pi}{3} + \\frac{\\pi}{6} = \\frac{\\pi}{2}$.' },
      { q: 'What is the polar form of $1 + i$?', options: ['$\\sqrt{2}\\,e^{i\\pi/4}$', '$2e^{i\\pi/4}$', '$\\sqrt{2}\\,e^{i\\pi/2}$', '$e^{i\\pi/4}$'], answer: 0, explain: 'The length is $\\sqrt{1^2 + 1^2} = \\sqrt{2}$, and the point lies at $45^\\circ$, which is $\\frac{\\pi}{4}$.' },
    ],
  },
  {
    id: 'square-wave-from-sines',
    title: 'Building a Square Wave',
    tutorial: `A square wave has sharp corners, yet it is a sum of smooth sines: $$\\frac{4}{\\pi}\\left(\\sin x + \\frac{\\sin 3x}{3} + \\frac{\\sin 5x}{5} + \\cdots\\right).$$ Only odd harmonics appear. Each added term is one more rotating circle, and the corners get sharper. Near each jump the sum still overshoots by about 9 percent of the jump, however many terms you use.`,
    tryIt: 'Add terms one at a time. The tip of the chain traces the wave. Watch the corners sharpen while the small overshoot stays put.',
    viz: {
      view: { x: [-8.4, 13.8], y: [-4.3, 4.3], lockAspect: false },
      animate: true,
      params: {
        n: { label: 'Terms', min: 1, max: 10, step: 1, value: 3 },
      },
      draw(g, s) {
        const t = s.time * 0.7;
        const A = 1.4;
        const ratio = g.unitPy / g.unitPx;
        let px = -3.6;
        let py = 0;
        const colors = ['red', 'blue', 'green', 'orange', 'purple', 'teal', 'pink', 'gold', 'blue', 'green'];
        for (let k = 1; k <= s.n; k++) {
          const m = 2 * k - 1;
          const r = (A * 4) / (PI * m);
          g.ellipse([px, py], r * ratio, r, { color: colors[k - 1], width: 1.2, alpha: 0.7 });
          const nx = px + r * ratio * Math.cos(m * t);
          const ny = py + r * Math.sin(m * t);
          g.segment([px, py], [nx, ny], { color: colors[k - 1], width: 2 });
          px = nx;
          py = ny;
        }
        g.point([px, py], { color: 'ink', size: 5.5 });
        g.segment([1, -4], [1, 4], { color: 'axis', width: 1.5 });
        g.segment([1, 0], [13.8, 0], { color: 'axis', width: 1.5 });
        g.plot((x) => A * Math.sign(Math.sin(t - (x - 1))), { from: 1, to: 13.8, color: 'faint', width: 2, dash: [6, 5] });
        g.plot((x) => A * squareSum(s.n, t - (x - 1)), { from: 1, to: 13.8, color: 'blue', width: 3 });
        g.segment([px, py], [1, py], { color: 'ink', dash: [4, 5], width: 1.5 });
        g.point([1, py], { color: 'blue', size: 6 });
      },
      readout(s) {
        let peak = 0;
        for (let i = 1; i < 800; i++) peak = Math.max(peak, squareSum(s.n, (PI * i) / 800));
        return [
          `$\\text{Harmonics used: } 1, 3, \\ldots, ${2 * s.n - 1}$`,
          `$\\text{Peak height} = ${fmt(peak, 3)}$`,
          `$\\text{Overshoot above 1} = ${fmt(peak - 1, 3)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Which harmonics appear in the square wave series?', options: ['Only odd ones: 1, 3, 5, ...', 'Only even ones: 2, 4, 6, ...', 'All of them: 1, 2, 3, ...', 'Only powers of 2: 1, 2, 4, ...'], answer: 0, explain: 'The square wave series contains only odd multiples of the base frequency.' },
      { q: 'In $\\frac{4}{\\pi}\\left(\\sin x + \\frac{\\sin 3x}{3} + \\frac{\\sin 5x}{5} + \\cdots\\right)$, what is the coefficient of $\\sin 5x$?', options: ['$\\frac{4}{5\\pi}$', '$\\frac{4}{\\pi}$', '$\\frac{1}{5}$', '$\\frac{20}{\\pi}$'], answer: 0, explain: 'The term is $\\frac{4}{\\pi} \\cdot \\frac{\\sin 5x}{5}$, so the coefficient is $\\frac{4}{5\\pi}$.' },
      { q: 'What happens to the overshoot near a jump as more terms are added?', options: ['It stays near 9 percent of the jump and squeezes closer to the jump', 'It shrinks to zero', 'It grows without limit', 'It disappears after 10 terms'], answer: 0, explain: 'This is the Gibbs phenomenon. The overshoot does not shrink in height; it only gets narrower.' },
    ],
  },
];
