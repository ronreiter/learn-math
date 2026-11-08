import { dist, angleAt, DEG, fmt, polar } from '../../src/viz/mathutil.js';

export default [
  {
    id: 'points-lines-segments',
    title: 'Points, Lines and Rays',
    tutorial: `A **point** marks a location and has no size. Two points determine exactly one **line**, which runs on forever in both directions. A **segment** is the part between the two points, and a **ray** starts at one point and runs forever through the other.`,
    tryIt: 'Switch between the three kinds of object, then drag A and B. Only the segment has a length you can measure.',
    viz: {
      view: { x: [-8, 8], y: [-5, 5] },
      params: {
        kind: { label: 'Show', type: 'select', value: 'segment', options: { line: 'Line', ray: 'Ray', segment: 'Segment' } },
      },
      points: {
        A: { x: -3, y: -1.5, color: 'blue' },
        B: { x: 3, y: 1.5, color: 'red' },
      },
      draw(g, s) {
        g.grid({ step: 1 });
        const o = { color: 'ink', width: 3 };
        if (s.kind === 'line') g.line(s.A, s.B, o);
        else if (s.kind === 'ray') g.ray(s.A, s.B, o);
        else g.segment(s.A, s.B, o);
      },
      readout(s) {
        if (s.kind === 'segment') return [`$AB = ${fmt(dist(s.A, s.B))}$`];
        return [`$\\text{Length of the ${s.kind}: } \\infty$`];
      },
    },
    quiz: [
      { q: 'How many different lines pass through two distinct points?', options: ['Exactly one', 'Exactly two', 'None', 'Infinitely many'], answer: 0, explain: 'Two distinct points determine exactly one line.' },
      { q: 'Which object has a finite, measurable length?', options: ['A segment', 'A ray', 'A line', 'None of them'], answer: 0, explain: 'A segment has two endpoints. Rays and lines continue forever.' },
      { q: 'A ray has how many endpoints?', options: ['One', 'Zero', 'Two', 'Three'], answer: 0, explain: 'A ray starts at one endpoint and continues without end in one direction.' },
    ],
  },
  {
    id: 'measuring-angles',
    title: 'Measuring Angles',
    tutorial: `An **angle** is the amount of turn between two rays that share a vertex. A full turn is $360^\\circ$. An angle is **acute** below $90^\\circ$, **right** at exactly $90^\\circ$, **obtuse** between $90^\\circ$ and $180^\\circ$, and **straight** at $180^\\circ$.`,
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
    id: 'pythagorean-theorem',
    title: 'The Pythagorean Theorem',
    tutorial: `In a right triangle with legs $a$, $b$ and hypotenuse $c$, the squares on the sides balance: $$a^2 + b^2 = c^2$$ The hypotenuse is always the side opposite the right angle, and it is always the longest side.`,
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
];
