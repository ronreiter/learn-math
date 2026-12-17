import { dist, angleAt, DEG, TAU, fmt, polar, clamp, rotate, unit, perp, dot, add, scale, sub, cross, project } from '../../src/viz/mathutil.js';

const O = [0, 0];
const mod = (a, m = TAU) => ((a % m) + m) % m;
const angOf = (p, c = O) => Math.atan2(p.y - c[1], p.x - c[0]);
// Keeps a handle on a circle at whole-degree positions.
const onCircle = (r, c = O) => (p) => polar(r, Math.round(angOf(p, c) / DEG) * DEG, c);

export default [
  {
    id: 'parts-of-a-circle',
    title: 'Parts of a Circle',
    tutorial: `A **circle** is every point at one fixed distance, the **radius**, from a center. A **chord** joins two points on the circle, and a **diameter** is a chord through the center. A chord splits the circle into a minor and a major **arc**. Two radii cut out a **sector**, and a chord cuts off a **segment**.`,
    tryIt: 'Pick a part and drag A and B. Then drag P across the circle and compare $OP$ with the radius.',
    viz: {
      view: { x: [-8, 8], y: [-5.5, 5.5] },
      params: {
        part: {
          label: 'Highlight', type: 'select', value: 'chord',
          options: { chord: 'Chord', diameter: 'Diameter', radius: 'Radius', minor: 'Minor arc', major: 'Major arc', sector: 'Sector', segment: 'Segment' },
        },
      },
      points: {
        A: { ...polar(4, 25 * DEG), color: 'blue', constrain: onCircle(4) },
        B: { ...polar(4, 145 * DEG), color: 'blue', labelDir: [-14, -12], constrain: onCircle(4) },
        P: {
          x: 5.8, y: -2.6, color: 'red',
          constrain: (p) => {
            const d = Math.hypot(p.x, p.y);
            if (Math.abs(d - 4) < 0.18) return polar(4, Math.atan2(p.y, p.x));
            return [clamp(p.x, -7.5, 7.5), clamp(p.y, -5.2, 5.2)];
          },
        },
      },
      draw(g, s) {
        const r = 4;
        const a0 = angOf(s.A);
        let d = angOf(s.B) - a0;
        while (d > Math.PI) d -= TAU;
        while (d <= -Math.PI) d += TAU;
        const sign = d < 0 ? -1 : 1;
        g.circle(O, r, { color: 'muted', width: 2 });
        const hi = { color: 'blue', width: 4 };
        if (s.part === 'chord') g.segment(s.A, s.B, hi);
        if (s.part === 'diameter') g.segment(s.A, scale(s.A, -1), hi);
        if (s.part === 'radius') g.segment(O, s.A, hi);
        if (s.part === 'minor') g.arc(O, r, a0, a0 + d, { color: 'red', width: 5 });
        if (s.part === 'major') g.arc(O, r, a0, a0 + d - sign * TAU, { color: 'red', width: 5 });
        if (s.part === 'sector') g.sector(O, r, a0, a0 + d, { color: 'purple', width: 2.5, fill: true, fillAlpha: 0.3 });
        if (s.part === 'segment') {
          g.curve((t) => polar(r, t), a0, a0 + d, { color: 'teal', width: 2.5, fill: true, fillAlpha: 0.35, samples: 80 });
        }
        const op = dist(s.P, O);
        g.segment(O, s.P, { color: 'red', width: 1.5, dash: true });
        g.point(O, { label: 'O', labelDir: [-16, 14] });
        g.text([0, 4.6], 'radius 4', { color: 'muted', align: 'center', size: 13 });
        if (op < 1e-6) g.text([0, -0.8], 'P is at the center', { color: 'red', align: 'center', size: 13 });
      },
      readout(s) {
        const op = dist(s.P, O);
        const where = Math.abs(op - 4) < 1e-6 ? 'on the circle' : op < 4 ? 'inside' : 'outside';
        const a0 = angOf(s.A);
        let d = Math.abs(angOf(s.B) - a0);
        if (d > Math.PI) d = TAU - d;
        const deg = d / DEG;
        const lines = [`$OP = ${fmt(op)}$ and $r = 4$, so $P$ is **${where}**.`];
        if (s.part === 'minor' || s.part === 'major' || s.part === 'sector') lines.push(`Minor arc $= ${fmt(deg, 0)}^\\circ$, major arc $= ${fmt(360 - deg, 0)}^\\circ$`);
        else lines.push(`Chord $AB = ${fmt(dist(s.A, s.B))}$, diameter $= 8$`);
        return lines;
      },
    },
    quiz: [
      { q: 'A circle has diameter 14. What is its radius?', options: ['7', '14', '28', '3.5'], answer: 0, explain: 'The diameter is two radii, so $r = 14 \\div 2 = 7$.' },
      { q: 'Which is the longest chord of a circle?', options: ['A diameter', 'A radius', 'The chord nearest the edge', 'All chords have equal length'], answer: 0, explain: 'A chord through the center reaches across the full width, $2r$. A radius is not a chord at all.' },
      { q: 'A minor arc measures $100^\\circ$. What does the major arc on the same endpoints measure?', options: ['$260^\\circ$', '$80^\\circ$', '$100^\\circ$', '$360^\\circ$'], answer: 0, explain: 'The two arcs make the whole circle: $360^\\circ - 100^\\circ = 260^\\circ$.' },
    ],
  },
  {
    id: 'circumference-and-pi',
    title: 'Circumference and Pi by Rolling',
    tutorial: `Roll a wheel exactly one turn and the distance it covers is its **circumference** $C$. Every circle covers the same multiple of its diameter, a bit more than three, and that ratio is **pi**: $$C = \\pi d = 2\\pi r$$ Pi does not depend on the size of the circle.`,
    tryIt: 'Press play. Then change the radius and notice that the wheel still needs three diameters and a small piece.',
    viz: {
      view: { x: [-2.4, 11.6], y: [-3.2, 4] },
      params: {
        r: { label: 'Radius $r$', min: 0.6, max: 1.5, step: 0.05, value: 1.2 },
        turn: { label: 'Turns', min: 0, max: 1, step: 0.005, value: 0.62, play: { speed: 0.12, loop: true } },
      },
      draw(g, s) {
        const r = s.r;
        const d = 2 * r;
        const C = TAU * r;
        const rolled = s.turn * C;
        const center = [rolled, r];
        const theta = rolled / r;
        g.line([0, 0], [1, 0], { color: 'muted', width: 2 });
        g.segment([0, 0], [rolled, 0], { color: 'red', width: 6 });
        g.circle(center, r, { color: 'ink', width: 3, fill: 'blue', fillAlpha: 0.08 });
        for (let k = 0; k < 4; k++) {
          const a = -Math.PI / 2 - theta + (k * Math.PI) / 2;
          g.segment(center, polar(r, a, center), { color: k % 2 ? 'faint' : 'blue', width: k % 2 ? 1.5 : 3 });
        }
        g.point(polar(r, -Math.PI / 2 - theta, center), { color: 'red', size: 6 });
        const y = -1.2;
        for (let i = 0; i < 3; i++) {
          g.segment([i * d, y], [(i + 1) * d, y], { color: i % 2 ? 'teal' : 'blue', width: 9 });
          g.text([(i + 0.5) * d, y - 0.5], 'd', { color: 'muted', align: 'center', baseline: 'middle', size: 15, math: true });
        }
        g.segment([3 * d, y], [C, y], { color: 'orange', width: 9 });
        g.text([C + 0.2, y], '+ 0.14 d', { color: 'orange', align: 'left', baseline: 'middle', size: 14 });
        g.segment([C, -1.5], [C, 0.3], { color: 'muted', width: 1, dash: true });
        g.text([C, 0.55], 'C', { color: 'red', align: 'center', baseline: 'middle', size: 16, math: true });
      },
      readout(s) {
        const d = 2 * s.r;
        const C = Math.PI * d;
        return [
          `Rolled $${fmt(s.turn * C)}$, which is $${fmt(s.turn * Math.PI)}$ diameters`,
          `$d = ${fmt(d)}$, one turn $C = ${fmt(C)}$`,
          `$C \\div d = ${fmt(C / d, 4)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A circle has diameter 10. What is its circumference?', options: ['$10\\pi$', '$5\\pi$', '$20\\pi$', '$100\\pi$'], answer: 0, explain: '$C = \\pi d = 10\\pi$.' },
      { q: 'What is the circumference divided by the diameter for a very large circle?', options: ['$\\pi$', '$2\\pi$', 'More than for a small circle', '$1/\\pi$'], answer: 0, explain: 'The ratio $C/d$ is the same for every circle, and that constant is $\\pi$.' },
      { q: 'A wheel of radius 0.5 m rolls through 4 full turns. How far does it travel?', options: ['$4\\pi$ m', '$2\\pi$ m', '$8\\pi$ m', '$\\pi$ m'], answer: 0, explain: 'One turn is $2\\pi(0.5) = \\pi$ m, so four turns cover $4\\pi$ m.' },
    ],
  },
  {
    id: 'area-by-slicing',
    title: 'Circle Area by Slicing',
    tutorial: `Cut a circle into thin sectors and lay them head to tail. Half the circumference runs along the bottom and half along the top, so the base is near $\\pi r$ and the height near $r$. As the slices get thinner the shape becomes a true rectangle: $$A = \\pi r \\cdot r = \\pi r^2$$`,
    tryIt: 'Slide Rearrange to 1, then raise the number of slices. The ragged edges flatten into straight lines.',
    viz: {
      view: { x: [-7.5, 7.5], y: [-2.2, 5] },
      params: {
        n: { label: 'Slices', min: 4, max: 48, step: 2, value: 12 },
        t: { label: 'Rearrange', min: 0, max: 1, step: 0.01, value: 1, play: { speed: 0.3, loop: false } },
        r: { label: 'Radius $r$', min: 1.5, max: 3, step: 0.1, value: 2.6 },
      },
      draw(g, s) {
        const n = Math.round(s.n);
        const r = s.r;
        const t = s.t;
        const delta = TAU / n;
        const w = (TAU * r) / n;
        const X0 = -(Math.PI * r) / 2 - w / 4;
        const lerp1 = (a, b) => a + (b - a) * t;
        for (let k = 0; k < n; k++) {
          const phi = (k + 0.5) * delta;
          const upper = k < n / 2;
          const j = upper ? n / 2 - 1 - k : k - n / 2;
          const tx = upper ? X0 + (j + 0.5) * w : X0 + (j + 1) * w;
          const ty = upper ? 0 : r;
          const target = upper ? Math.PI / 2 : (3 * Math.PI) / 2;
          const dir = phi + (target - phi) * t;
          const apex = [lerp1(0, tx), lerp1(1.4, ty)];
          g.sector(apex, r, dir - delta / 2, dir + delta / 2, { color: upper ? 'blue' : 'orange', width: 1.2, fill: true, fillAlpha: k % 2 ? 0.28 : 0.5 });
        }
        if (t > 0.97) {
          g.text([0, -0.55], 'base ≈ πr', { color: 'muted', align: 'center', baseline: 'middle', size: 15 });
          g.text([X0 + Math.PI * r + w / 2 + 0.3, r / 2], 'height ≈ r', { color: 'muted', align: 'left', baseline: 'middle', size: 15 });
        }
      },
      readout(s) {
        const n = Math.round(s.n);
        const flat = (n / 2) * s.r * s.r * Math.sin(TAU / n);
        return [
          `Straight-edged version: $${fmt(flat)}$`,
          `$\\pi r^2 = ${fmt(Math.PI * s.r * s.r)}$`,
          `Base $\\approx ${fmt(Math.PI * s.r)}$, height $\\approx ${fmt(s.r)}$`,
        ];
      },
    },
    quiz: [
      { q: 'What is the area of a circle of radius 5?', options: ['$25\\pi$', '$10\\pi$', '$5\\pi$', '$50\\pi$'], answer: 0, explain: '$A = \\pi r^2 = \\pi \\cdot 25 = 25\\pi$.' },
      { q: 'The rearranged slices approach a rectangle with which dimensions?', options: ['Base $\\pi r$, height $r$', 'Base $2\\pi r$, height $r$', 'Base $\\pi r$, height $2r$', 'Base $r$, height $r$'], answer: 0, explain: 'Half the circumference, $\\pi r$, forms each long side, and the slice length $r$ is the height.' },
      { q: 'A circle has diameter 8. What is its area?', options: ['$16\\pi$', '$64\\pi$', '$8\\pi$', '$32\\pi$'], answer: 0, explain: 'The radius is 4, so $A = \\pi \\cdot 4^2 = 16\\pi$. Using the diameter by mistake gives $64\\pi$.' },
    ],
  },
  {
    id: 'arc-length-sector-area',
    title: 'Arc Length and Sector Area',
    tutorial: `A central angle $\\theta$ takes the fraction $\\theta / 360^\\circ$ of the whole circle. Apply that one fraction to the circumference to get the **arc length**, and to the area to get the **sector area**. A $90^\\circ$ angle, for instance, takes exactly one quarter of each: $$s =\\frac{\\theta}{360^\\circ} \\cdot 2\\pi r, \\quad A = \\frac{\\theta}{360^\\circ} \\cdot \\pi r^2$$`,
    tryIt: 'Drag P around the circle to change the angle, or in and out to change the radius. Both bars always fill by the same fraction.',
    viz: {
      view: { x: [-7.6, 8.6], y: [-4.8, 4.8] },
      points: {
        P: {
          ...polar(3.2, 130 * DEG, [-3.2, 0]), color: 'red',
          constrain: (p) => {
            const c = [-3.2, 0];
            const r = clamp(Math.round(dist(p, c) * 10) / 10, 1.5, 4);
            const a = Math.round(mod(angOf(p, c)) / DEG);
            return polar(r, a * DEG, c);
          },
        },
      },
      draw(g, s) {
        const c = [-3.2, 0];
        const r = dist(s.P, c);
        const deg = Math.round(mod(angOf(s.P, c)) / DEG);
        const th = deg * DEG;
        const f = deg / 360;
        g.circle(c, r, { color: 'muted', width: 2 });
        if (deg > 0) {
          g.sector(c, r, 0, th, { color: 'purple', width: 2, fill: true, fillAlpha: 0.25 });
          g.arc(c, r, 0, th, { color: 'red', width: 5 });
        }
        g.segment(c, [c[0] + r, 0], { color: 'ink', width: 2.5 });
        g.segment(c, s.P, { color: 'ink', width: 2.5 });
        g.point(c, { label: 'O', labelDir: [-16, 14] });
        if (deg > 0) g.text(polar(Math.min(r * 0.5, 1.2), th / 2, c), `${deg}°`, { color: 'purple', align: 'center', baseline: 'middle', size: 15, bold: true });

        const bar = (y, color, title, value, whole) => {
          g.text([2.2, y + 0.75], title, { color: 'ink', size: 14, align: 'left', baseline: 'middle' });
          g.rect(2.2, y - 0.3, 6, 0.6, { color: 'faint', width: 1.5, fill: 'faint', fillAlpha: 0.2 });
          if (f > 0) g.rect(2.2, y - 0.3, 6 * f, 0.6, { color, width: 1.5, fill: true, fillAlpha: 0.75 });
          g.text([2.2, y - 0.75], `${fmt(value)} of ${fmt(whole)}`, { color, size: 14, align: 'left', baseline: 'middle', bold: true });
        };
        bar(2.2, 'red', 'Arc: share of circumference', f * TAU * r, TAU * r);
        bar(-2.0, 'purple', 'Sector: share of area', f * Math.PI * r * r, Math.PI * r * r);
      },
      readout(s) {
        const c = [-3.2, 0];
        const r = dist(s.P, c);
        const deg = Math.round(mod(angOf(s.P, c)) / DEG);
        const f = deg / 360;
        return [
          `$\\theta = ${deg}^\\circ$, $r = ${fmt(r, 1)}$, fraction $= ${fmt(f, 3)}$`,
          `Arc $s = ${fmt(f * TAU * r)}$`,
          `Sector $A = ${fmt(f * Math.PI * r * r)}$`,
        ];
      },
    },
    quiz: [
      { q: 'A circle has radius 6. How long is the arc cut off by a $60^\\circ$ central angle?', options: ['$2\\pi$', '$6\\pi$', '$\\pi$', '$12\\pi$'], answer: 0, explain: '$\\frac{60}{360} \\cdot 2\\pi \\cdot 6 = \\frac{1}{6} \\cdot 12\\pi = 2\\pi$.' },
      { q: 'What is the area of a $90^\\circ$ sector of a circle with radius 10?', options: ['$25\\pi$', '$50\\pi$', '$100\\pi$', '$5\\pi$'], answer: 0, explain: '$\\frac{90}{360} \\cdot \\pi \\cdot 100 = 25\\pi$.' },
      { q: 'An arc of length $5\\pi$ lies on a circle of radius 10. What is its central angle?', options: ['$90^\\circ$', '$45^\\circ$', '$180^\\circ$', '$60^\\circ$'], answer: 0, explain: 'The circumference is $20\\pi$, so the arc is $\\frac{5\\pi}{20\\pi} = \\frac14$ of the circle, and $\\frac14 \\cdot 360^\\circ = 90^\\circ$.' },
    ],
  },
  {
    id: 'central-and-inscribed-angles',
    title: 'Central and Inscribed Angles',
    tutorial: `A **central angle** has its vertex at the center. An **inscribed angle** has its vertex on the circle. When both open onto the same arc, the inscribed angle is exactly half the central one, wherever its vertex sits on the other arc: $$\\angle AVB = \\tfrac12 \\angle AOB$$`,
    tryIt: 'Drag V along the circle: the blue angle does not change. Now drag A or B, or send V past them onto the other arc.',
    viz: {
      view: { x: [-7, 7], y: [-5.4, 5.4] },
      params: {
        more: { label: 'Show more vertices', type: 'toggle', value: false },
      },
      points: {
        A: { ...polar(4, 20 * DEG), color: 'red', constrain: onCircle(4) },
        B: { ...polar(4, 112 * DEG), color: 'red', labelDir: [-14, -12], constrain: onCircle(4) },
        V: { ...polar(4, 255 * DEG), color: 'blue', labelDir: [10, 14], constrain: onCircle(4) },
      },
      draw(g, s) {
        const r = 4;
        const aA = angOf(s.A);
        const aB = angOf(s.B);
        const aV = angOf(s.V);
        const dAB = mod(aB - aA);
        const dAV = mod(aV - aA);
        const aE = dAV < dAB ? aB : aA;
        const sweep = dAV < dAB ? TAU - dAB : dAB;
        g.circle(O, r, { color: 'muted', width: 2 });
        if (sweep > 1e-6) g.arc(O, r, aE, aE + sweep, { color: 'red', width: 5 });
        if (sweep > 1e-6) g.sector(O, 1.15, aE, aE + sweep, { color: 'orange', width: 2, fill: true, fillAlpha: 0.35 });
        g.segment(O, s.A, { color: 'orange', width: 2.5 });
        g.segment(O, s.B, { color: 'orange', width: 2.5 });
        g.segment(s.V, s.A, { color: 'blue', width: 2.5 });
        g.segment(s.V, s.B, { color: 'blue', width: 2.5 });
        g.angle(s.A, s.V, s.B, { color: 'blue', radius: 34, fill: true });
        if (s.more) {
          const e0 = aE + sweep;
          const v0 = e0 + mod(aV - e0);
          const e1 = aE + TAU;
          for (const a of [(e0 + v0) / 2, (v0 + e1) / 2]) {
            const W = polar(r, a);
            g.segment(W, s.A, { color: 'teal', width: 1.5 });
            g.segment(W, s.B, { color: 'teal', width: 1.5 });
            g.angle(s.A, W, s.B, { color: 'teal', radius: 26 });
            g.point(W, { color: 'teal' });
          }
        }
        g.point(O, { label: 'O', labelDir: [10, 18] });
        g.text(polar(1.65, aE + sweep / 2), `${fmt(sweep / DEG, 0)}°`, { color: 'orange', align: 'center', baseline: 'middle', size: 15, bold: true });
      },
      readout(s) {
        const aA = angOf(s.A);
        const dAB = mod(angOf(s.B) - aA);
        const dAV = mod(angOf(s.V) - aA);
        const sweep = dAV < dAB ? TAU - dAB : dAB;
        const insc = angleAt(s.A, s.V, s.B) / DEG;
        const degenerate = dist(s.V, s.A) < 1e-6 || dist(s.V, s.B) < 1e-6 || dist(s.A, s.B) < 1e-6;
        if (degenerate) return ['Keep $A$, $B$ and $V$ apart to form an angle.'];
        return [
          `Central $\\angle AOB = ${fmt(sweep / DEG, 1)}^\\circ$`,
          `Inscribed $\\angle AVB = ${fmt(insc, 1)}^\\circ$`,
          `Half the central angle: $${fmt(sweep / DEG / 2, 1)}^\\circ$`,
        ];
      },
    },
    quiz: [
      { q: 'A central angle measures $80^\\circ$. What does an inscribed angle on the same arc measure?', options: ['$40^\\circ$', '$80^\\circ$', '$160^\\circ$', '$100^\\circ$'], answer: 0, explain: 'An inscribed angle is half the central angle on the same arc: $80^\\circ \\div 2 = 40^\\circ$.' },
      { q: 'An inscribed angle measures $35^\\circ$. What is the measure of its arc?', options: ['$70^\\circ$', '$35^\\circ$', '$17.5^\\circ$', '$145^\\circ$'], answer: 0, explain: 'The arc equals the central angle, which is twice the inscribed angle: $2 \\cdot 35^\\circ = 70^\\circ$.' },
      { q: 'Two inscribed angles stand on the same arc, with their vertices on the same side. One is $50^\\circ$. What is the other?', options: ['$50^\\circ$', '$25^\\circ$', '$100^\\circ$', '$130^\\circ$'], answer: 0, explain: 'Each is half of the same central angle, so they are equal.' },
    ],
  },
  {
    id: 'thales-theorem',
    title: "Thales' Theorem",
    tutorial: `When $AB$ is a diameter, any point $P$ on the circle makes a right angle: $\\angle APB = 90^\\circ$. The reason is two isosceles triangles sharing the radius $OP$. Their four base angles fill a triangle's $180^\\circ$, so the two at $P$ add to $90^\\circ$. Points inside make a larger angle, and points outside a smaller one.`,
    tryIt: 'Drag P inside and outside the circle and watch the angle pass through 90° only on the circle. Then turn on the proof.',
    viz: {
      view: { x: [-7.2, 7.2], y: [-5.2, 5.2] },
      params: {
        why: { label: 'Show why', type: 'toggle', value: false },
      },
      points: {
        A: { ...polar(4, 200 * DEG), color: 'blue', labelDir: [-14, 12], constrain: onCircle(4) },
        P: {
          ...polar(4, 62 * DEG), color: 'red',
          constrain: (p) => {
            const d = Math.hypot(p.x, p.y);
            if (Math.abs(d - 4) < 0.2) return polar(4, Math.atan2(p.y, p.x));
            return [clamp(p.x, -6.8, 6.8), clamp(p.y, -4.8, 4.8)];
          },
        },
      },
      draw(g, s) {
        const B = scale(s.A, -1);
        const d = dist(s.P, O);
        const on = Math.abs(d - 4) < 1e-6;
        const ang = angleAt(s.A, s.P, B) / DEG;
        const color = on ? 'green' : ang > 90 ? 'orange' : 'purple';
        g.circle(O, 4, { color: 'muted', width: 2 });
        g.polygon([s.A, s.P, B], { color, width: 3, fill: true, fillAlpha: 0.14 });
        g.segment(s.A, B, { color: 'ink', width: 3 });
        if (on) g.rightAngle(s.A, s.P, B, { color: 'green', size: 18 });
        else g.angle(s.A, s.P, B, { color, radius: 34, fill: true, label: false }); // labelled by the text below
        g.point(B, { color: 'blue', label: 'B' });
        g.point(O, { label: 'O', labelDir: [10, 16] });
        g.text(s.P, `${fmt(ang, 1)}°`, { color, dx: 16, dy: -34, size: 15, bold: true });
        if (s.why && on) {
          g.segment(O, s.P, { color: 'ink', width: 2 });
          g.ticks(O, s.A, 1, { color: 'ink' });
          g.ticks(O, B, 1, { color: 'ink' });
          g.ticks(O, s.P, 1, { color: 'ink' });
          g.angle(O, s.A, s.P, { color: 'teal', radius: 30, fill: true, label: 'α' });
          g.angle(s.A, s.P, O, { color: 'teal', radius: 44, label: 'α' });
          g.angle(O, B, s.P, { color: 'pink', radius: 30, fill: true, label: 'β' });
          g.angle(B, s.P, O, { color: 'pink', radius: 44, label: 'β' });
        }
      },
      readout(s) {
        const B = scale(s.A, -1);
        const d = dist(s.P, O);
        const on = Math.abs(d - 4) < 1e-6;
        const ang = angleAt(s.A, s.P, B) / DEG;
        const lines = [`$\\angle APB = ${fmt(ang, 1)}^\\circ$`];
        if (on) lines.push('**On the circle:** exactly a right angle.');
        else if (d < 4) lines.push('**Inside:** larger than $90^\\circ$.');
        else lines.push('**Outside:** smaller than $90^\\circ$.');
        if (s.why && on) lines.push('$2\\alpha + 2\\beta = 180^\\circ$, so $\\alpha + \\beta = 90^\\circ$.');
        else if (s.why) lines.push('Move $P$ onto the circle to see the proof.');
        return lines;
      },
    },
    quiz: [
      { q: 'Triangle $ABC$ is inscribed in a circle with $AB$ a diameter. If $\\angle A = 35^\\circ$, what is $\\angle B$?', options: ['$55^\\circ$', '$35^\\circ$', '$90^\\circ$', '$145^\\circ$'], answer: 0, explain: 'By Thales, $\\angle C = 90^\\circ$, so $\\angle B = 180^\\circ - 90^\\circ - 35^\\circ = 55^\\circ$.' },
      { q: 'A point $P$ lies strictly inside a circle with diameter $AB$. What can you say about $\\angle APB$?', options: ['It is greater than $90^\\circ$', 'It is exactly $90^\\circ$', 'It is less than $90^\\circ$', 'It equals $\\angle AOB$'], answer: 0, explain: 'The angle is $90^\\circ$ on the circle, and it grows as $P$ moves toward $AB$, up to $180^\\circ$ on the diameter.' },
      { q: 'A right triangle has legs 6 and 8. What is the radius of the circle through its three vertices?', options: ['5', '10', '7', '4'], answer: 0, explain: 'The hypotenuse is 10 and it is a diameter, by Thales, so the radius is 5.' },
    ],
  },
  {
    id: 'cyclic-quadrilaterals',
    title: 'Cyclic Quadrilaterals',
    tutorial: `A quadrilateral with all four vertices on one circle is **cyclic**. Opposite angles each stand on the two arcs that make up the whole circle, so together they are half of $360^\\circ$. $$\\angle A + \\angle C = 180^\\circ$$ Push one vertex off the circle and the balance breaks.`,
    tryIt: 'Drag the vertices. The two half-circle gauges stay exactly full. Then slide D off the circle and see one sum overflow.',
    viz: {
      view: { x: [-7, 10.6], y: [-5.2, 5.2] },
      params: {
        off: { label: 'Push $D$ off the circle', min: -1, max: 1, step: 0.05, value: 0 },
      },
      points: {
        A: { ...polar(3.6, 200 * DEG, [-2, 0]), color: 'blue', constrain: onCircle(3.6, [-2, 0]) },
        B: { ...polar(3.6, 305 * DEG, [-2, 0]), color: 'green', constrain: onCircle(3.6, [-2, 0]) },
        C: { ...polar(3.6, 30 * DEG, [-2, 0]), color: 'orange', constrain: onCircle(3.6, [-2, 0]) },
        D: { ...polar(3.6, 120 * DEG, [-2, 0]), color: 'purple', constrain: onCircle(3.6, [-2, 0]) },
      },
      draw(g, s) {
        const c = [-2, 0];
        const r = 3.6;
        const sorted = ['A', 'B', 'C', 'D'].map((n) => {
          const a = angOf(s[n], c);
          const rr = n === 'D' ? r + s.off : r;
          return { n, a: mod(a), p: polar(rr, a, c), color: { A: 'blue', B: 'green', C: 'orange', D: 'purple' }[n] };
        }).sort((u, v) => u.a - v.a);
        const interior = (i) => {
          const p = sorted[(i + 3) % 4].p;
          const v = sorted[i].p;
          const q = sorted[(i + 1) % 4].p;
          const a = angleAt(p, v, q);
          return cross(sub(v, p), sub(q, v)) >= -1e-9 ? a : TAU - a;
        };
        const angs = [0, 1, 2, 3].map(interior);
        g.circle(c, r, { color: 'muted', width: 2 });
        g.polygon(sorted.map((v) => v.p), { color: 'ink', width: 3, fill: 'gold', fillAlpha: 0.1 });
        sorted.forEach((v, i) => {
          const p = sorted[(i + 3) % 4].p;
          const q = sorted[(i + 1) % 4].p;
          if (angs[i] < Math.PI && dist(p, v.p) > 1e-6 && dist(q, v.p) > 1e-6) g.angle(p, v.p, q, { color: v.color, radius: 26, fill: true });
        });
        const D = sorted.find((v) => v.n === 'D');
        if (Math.abs(s.off) > 1e-9) {
          g.segment(s.D, D.p, { color: 'purple', width: 1.5, dash: true });
          g.point(D.p, { color: 'purple', label: "D'" });
        }
        const gauge = (cx, cy, i, j) => {
          const a1 = angs[i];
          const a2 = angs[j];
          g.arc([cx, cy], 1.9, 0, Math.PI, { color: 'faint', width: 2 });
          g.segment([cx - 1.9, cy], [cx + 1.9, cy], { color: 'faint', width: 2 });
          g.sector([cx, cy], 1.9, 0, a1, { color: sorted[i].color, fill: true, fillAlpha: 0.5, width: 1.5 });
          g.sector([cx, cy], 1.9, a1, a1 + a2, { color: sorted[j].color, fill: true, fillAlpha: 0.5, width: 1.5 });
          const [n1, n2] = [sorted[i].n, sorted[j].n].sort();
          g.text([cx, cy + 2.45], `∠${n1} + ∠${n2} = ${fmt((a1 + a2) / DEG, 1)}°`, { color: 'ink', align: 'center', baseline: 'middle', size: 15, bold: true });
        };
        gauge(7.8, 1.4, 0, 2);
        gauge(7.8, -3.2, 1, 3);
      },
      readout(s) {
        const c = [-2, 0];
        const r = 3.6;
        const names = ['A', 'B', 'C', 'D'];
        const sorted = names.map((n) => {
          const a = angOf(s[n], c);
          return { n, a: mod(a), p: polar(n === 'D' ? r + s.off : r, a, c) };
        }).sort((u, v) => u.a - v.a);
        const at = (i) => {
          const p = sorted[(i + 3) % 4].p;
          const v = sorted[i].p;
          const q = sorted[(i + 1) % 4].p;
          const a = angleAt(p, v, q) / DEG;
          return cross(sub(v, p), sub(q, v)) >= -1e-9 ? a : 360 - a;
        };
        const fmtPair = (i, j) => {
          const [n1, n2] = [sorted[i].n, sorted[j].n].sort();
          return `$\\angle ${n1} + \\angle ${n2} = ${fmt(at(i) + at(j), 1)}^\\circ$`;
        };
        return [fmtPair(0, 2), fmtPair(1, 3), Math.abs(s.off) < 1e-9 ? 'All four vertices are on the circle.' : "$D'$ is off the circle, so the sums differ from $180^\\circ$."];
      },
    },
    quiz: [
      { q: 'In a cyclic quadrilateral $ABCD$, $\\angle A = 70^\\circ$. What is $\\angle C$?', options: ['$110^\\circ$', '$70^\\circ$', '$20^\\circ$', '$90^\\circ$'], answer: 0, explain: 'Opposite angles of a cyclic quadrilateral sum to $180^\\circ$: $180^\\circ - 70^\\circ = 110^\\circ$.' },
      { q: 'In a cyclic quadrilateral, $\\angle B = 3\\angle D$. What is $\\angle D$?', options: ['$45^\\circ$', '$60^\\circ$', '$135^\\circ$', '$90^\\circ$'], answer: 0, explain: '$\\angle B + \\angle D = 180^\\circ$ gives $4\\angle D = 180^\\circ$, so $\\angle D = 45^\\circ$.' },
      { q: 'Which shape can always be inscribed in a circle?', options: ['A rectangle', 'A rhombus', 'A parallelogram', 'A trapezoid'], answer: 0, explain: 'All four angles of a rectangle are $90^\\circ$, so opposite angles sum to $180^\\circ$. The others usually have opposite angles that do not.' },
    ],
  },
  {
    id: 'tangent-perpendicular-to-radius',
    title: 'A Tangent Meets the Radius at 90°',
    tutorial: `A **tangent** touches a circle at exactly one point $T$. Tilt the line and it cuts the circle twice, because it then passes closer to the center than $r$. Only one direction keeps every point of the line at least $r$ away, and that line is perpendicular to the radius $OT$.`,
    tryIt: 'Slide the tilt to 0 and watch the two crossings merge into one. Drag T to confirm that this works anywhere on the circle.',
    viz: {
      view: { x: [-7.5, 7.5], y: [-5.4, 5.4] },
      params: {
        tilt: { label: 'Tilt', min: -70, max: 70, step: 1, value: 28, format: (v) => `${v}°` },
      },
      points: {
        T: { ...polar(4, 50 * DEG), color: 'red', labelDir: [12, -14], constrain: onCircle(4) },
      },
      draw(g, s) {
        const r = 4;
        const u = unit(rotate(perp(unit(s.T)), s.tilt * DEG));
        const t = -2 * dot(s.T, u);
        const Q = add(s.T, scale(u, t));
        const F = project(O, s.T, add(s.T, u));
        const tangent = s.tilt === 0;
        g.circle(O, r, { color: 'muted', width: 2 });
        g.line(s.T, add(s.T, u), { color: tangent ? 'green' : 'blue', width: 3 });
        g.segment(O, s.T, { color: 'ink', width: 2.5 });
        g.point(O, { label: 'O', labelDir: [-16, 14] });
        if (tangent) {
          g.rightAngle(O, s.T, add(s.T, u), { color: 'green', size: 16 });
        } else {
          g.segment(O, F, { color: 'orange', width: 2, dash: true });
          g.rightAngle(O, F, s.T, { color: 'orange', size: 12 });
          g.point(Q, { color: 'blue', label: 'Q' });
          g.point(F, { color: 'orange', label: 'F', labelDir: [10, 16] });
        }
      },
      readout(s) {
        const c = Math.cos(s.tilt * DEG) * 4;
        const lines = [`Angle between line and radius: $${90 - Math.abs(s.tilt)}^\\circ$`];
        lines.push(s.tilt === 0 ? 'One touching point: the line is **tangent**.' : `Closest point $F$ is at distance $${fmt(c)} < 4$, so there are two crossings.`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is the angle between a tangent and the radius at the point of tangency?', options: ['$90^\\circ$', '$45^\\circ$', '$180^\\circ$', 'It depends on the point'], answer: 0, explain: 'A tangent is always perpendicular to the radius drawn to its point of contact.' },
      { q: 'A circle has radius 5. A tangent from $P$ touches it at $T$ and $PT = 12$. How far is $P$ from the center?', options: ['13', '17', '7', '$\\sqrt{119}$'], answer: 0, explain: '$\\angle OTP = 90^\\circ$, so $OP = \\sqrt{5^2 + 12^2} = \\sqrt{169} = 13$.' },
      { q: 'A circle has radius 6, and $P$ is 10 from the center. How long is a tangent from $P$?', options: ['8', '4', '16', '$\\sqrt{136}$'], answer: 0, explain: 'The right angle is at $T$, so $PT = \\sqrt{10^2 - 6^2} = \\sqrt{64} = 8$.' },
    ],
  },
];
