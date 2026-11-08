import { clamp, fmt, gcd } from '../../src/viz/mathutil.js';

const minus = (v) => fmt(v).replace('-', '−');

// Reduces n/d and renders it as TeX (or a plain integer when d divides n).
function fracTex(n, d) {
  const g = gcd(Math.abs(n), Math.abs(d)) || 1;
  const a = n / g;
  const b = d / g;
  return b === 1 ? `${a}` : `\\frac{${a}}{${b}}`;
}

const intOf = (v, lo, hi) => clamp(Math.round(v), lo, hi);

// ---- order of operations: expression trees ------------------------------
const node = (o, l, r, p = false) => ({ o, l, r, p });
const EXPRESSIONS = {
  a: { tree: node('+', 2, node('*', 3, 4)), straight: 20 },
  b: { tree: node('*', node('+', 2, 3, true), 4), straight: 20 },
  c: { tree: node('+', node('*', 2, node('^', 3, 2)), 4), straight: 40 },
  d: { tree: node('-', 20, node('*', 2, node('+', 3, 1, true))), straight: 55 },
  e: { tree: node('*', node('/', 12, 2), 3), straight: 18 },
  f: { tree: node('+', node('-', 8, 3), 2), straight: 7 },
};
const OP_CHAR = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };
const OP_TEX = { '+': '+', '-': '-', '*': '\\times', '/': '\\div', '^': '^' };
const applyOp = (o, a, b) => (o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : o === '/' ? a / b : a ** b);
const isLeaf = (n) => typeof n === 'number';

function postOrder(n, out = []) {
  if (isLeaf(n)) return out;
  postOrder(n.l, out);
  postOrder(n.r, out);
  out.push(n);
  return out;
}

function valueOf(n) {
  return isLeaf(n) ? n : applyOp(n.o, valueOf(n.l), valueOf(n.r));
}

function exprString(n, done, tex) {
  if (isLeaf(n)) return String(n);
  if (done.has(n)) return String(valueOf(n));
  const l = exprString(n.l, done, tex);
  const r = exprString(n.r, done, tex);
  let body;
  if (n.o === '^') body = tex ? `${l}^{${r}}` : `${l}${r === '2' ? '²' : `^${r}`}`;
  else body = `${l} ${tex ? OP_TEX[n.o] : OP_CHAR[n.o]} ${r}`;
  return n.p ? `(${body})` : body;
}

function layoutTree(root) {
  const pos = new Map();
  let i = 0;
  const walk = (n, depth) => {
    if (isLeaf(n)) {
      const p = { x: 1 + i * 2.3, depth };
      i++;
      return p;
    }
    const a = walk(n.l, depth + 1);
    const b = walk(n.r, depth + 1);
    const p = { x: (a.x + b.x) / 2, depth, a, b };
    pos.set(n, p);
    return p;
  };
  const top = walk(root, 0);
  return { pos, top };
}

function currentStep(s, ops) {
  return clamp(Math.round(s.step ?? 0), 0, ops.length);
}

// ---- variables: equivalent expressions as bars ---------------------------
const rod = { kind: 'x' };
const units = (n) => ({ kind: 'u', n });
const square = { kind: 'xx' };
const PAIRS = {
  dist: { A: '2(x + 3)', B: '2x + 6', always: true, a: [rod, units(3), rod, units(3)], b: [rod, rod, units(6)], f: (x) => 2 * (x + 3), h: (x) => 2 * x + 6 },
  like: { A: '3x + 2 + x', B: '4x + 2', always: true, a: [rod, rod, rod, units(2), rod], b: [rod, rod, rod, rod, units(2)], f: (x) => 3 * x + 2 + x, h: (x) => 4 * x + 2 },
  square: { A: 'x + x', B: 'x²', always: false, a: [rod, rod], b: [square], f: (x) => x + x, h: (x) => x * x },
  never: { A: '2x + 3', B: '2(x + 3)', always: false, a: [rod, rod, units(3)], b: [rod, units(3), rod, units(3)], f: (x) => 2 * x + 3, h: (x) => 2 * (x + 3) },
};

function drawBar(g, pieces, x, y0, label) {
  let at = 0.5;
  for (const p of pieces) {
    if (p.kind === 'u') {
      for (let i = 0; i < p.n; i++) {
        g.rect(at, y0, 1, 1, { color: 'orange', fill: true, width: 1.5 });
        at += 1;
      }
    } else {
      const w = p.kind === 'x' ? x : x * x;
      if (w > 0.01) {
        g.rect(at, y0, w, 1, { color: p.kind === 'x' ? 'blue' : 'purple', fill: true, width: 1.5 });
        if (w > 0.7) g.text([at + w / 2, y0 + 0.5], p.kind === 'x' ? 'x' : 'x²', { color: p.kind === 'x' ? 'blue' : 'purple', size: 15, align: 'center', baseline: 'middle', math: true, halo: false });
      }
      at += w;
    }
  }
  g.text([0.5, y0 + 1.5], label, { color: 'ink', size: 17, baseline: 'middle', bold: true });
  return at;
}

// ---- balance scale -------------------------------------------------------
function balanceCounts(s) {
  const x = intOf(s.x, 1, 6);
  const a = intOf(s.a, 1, 5);
  const key = `${x}/${a}`;
  if (s.key !== key) {
    s.key = key;
    s.outL = 0;
    s.outR = 0;
  }
  return { x, a, left: a - s.outL, right: x + a - s.outR };
}

function drawPan(g, end, sign) {
  const px = end[0];
  const py = end[1] - 3.2;
  g.segment(end, [px - 2.7, py], { color: 'muted', width: 1.5 });
  g.segment(end, [px + 2.7, py], { color: 'muted', width: 1.5 });
  g.rect(px - 2.8, py - 0.25, 5.6, 0.25, { color: 'ink', fill: 'muted', fillAlpha: 0.5, width: 1.5 });
  return { px, py, sign };
}

function drawUnit(g, x, y) {
  g.rect(x, y, 0.7, 0.7, { color: 'gold', fill: true, width: 1.5 });
  g.text([x + 0.35, y + 0.35], '1', { color: 'gold', size: 13, align: 'center', baseline: 'middle', bold: true, halo: false });
}

export default [
  {
    id: 'number-line-moves',
    title: 'Integers as Moves on a Line',
    tutorial: `Think of the number line as a track and every sum as a walk. Adding means facing right, and subtracting means turning to face left. A positive number walks forward and a negative number walks backward, so subtracting a negative number ends up moving right.`,
    tryIt: 'Set the operation to subtract and drag $b$ below zero. The walker still faces left, but backs up to the right. Drag the blue dot to change the start.',
    viz: {
      view: { x: [-14, 14], y: [-3.5, 5.5] },
      params: {
        op: { label: 'Operation', type: 'select', value: 'add', options: { add: 'Add', sub: 'Subtract' } },
        b: { label: '$b$', min: -6, max: 6, step: 1, value: 5 },
        t: { label: 'Walk', min: 0, max: 1, step: 0.01, value: 1, play: { speed: 0.35, loop: true } },
      },
      points: {
        A: { x: -3, y: 0, color: 'blue', label: false, snap: 1, constrain: (p) => [clamp(p.x, -6, 6), 0] },
      },
      draw(g, s) {
        const a = s.A.x;
        const delta = s.op === 'add' ? s.b : -s.b;
        const dir = s.op === 'add' ? 1 : -1;
        g.segment([-13.5, 0], [13.5, 0], { color: 'ink', width: 2 });
        for (let i = -13; i <= 13; i++) {
          g.segment([i, -0.15], [i, 0.15], { color: 'muted', width: 1 });
          g.text([i, -0.45], minus(i), { color: i === 0 ? 'ink' : 'muted', size: 12, align: 'center', baseline: 'top', bold: i === 0 });
        }
        const h = clamp(0.6 + Math.abs(delta) * 0.35, 0.8, 3);
        const pos = (u) => [a + delta * u, h * Math.sin(Math.PI * u)];
        if (delta !== 0 && s.t > 0) {
          g.curve(pos, 0, s.t, { color: 'red', width: 3, samples: 60 });
          if (s.t > 0.03) g.arrow(pos(s.t - 0.03), pos(s.t), { color: 'red', width: 3 });
        }
        const xw = a + delta * s.t;
        g.arrow([xw, -1.7], [xw + dir * 1.5, -1.7], { color: 'teal', width: 3 });
        g.point([xw, 0], { color: 'red', size: 7 });
        const facing = dir > 0 ? 'right' : 'left';
        const walk = s.b > 0 ? 'walks forward' : s.b < 0 ? 'walks backward' : 'stands still';
        g.text([0, 4.7], `${minus(a)} ${s.op === 'add' ? '+' : '−'} ${s.b < 0 ? `(${minus(s.b)})` : minus(s.b)} = ${minus(a + delta)}`, { color: 'ink', size: 24, align: 'center', baseline: 'middle', bold: true });
        g.text([0, 3.9], `faces ${facing}, ${walk}`, { color: 'muted', size: 15, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const a = s.A.x;
        const delta = s.op === 'add' ? s.b : -s.b;
        return [
          `$${fmt(a)} ${s.op === 'add' ? '+' : '-'} ${s.b < 0 ? `(${fmt(s.b)})` : fmt(s.b)} = ${fmt(a + delta)}$`,
          `Net move: **${delta > 0 ? `${fmt(delta)} right` : delta < 0 ? `${fmt(-delta)} left` : 'none'}**.`,
        ];
      },
    },
    quiz: [
      { q: 'What is $-4 + 7$?', options: ['$3$', '$-11$', '$11$', '$-3$'], answer: 0, explain: 'Start at $-4$ and walk 7 steps right. You land on $3$.' },
      { q: 'What is $2 - (-5)$?', options: ['$7$', '$-3$', '$3$', '$-7$'], answer: 0, explain: 'Subtracting a negative walks backward while facing left, so you move right: $2 + 5 = 7$.' },
      { q: 'Which expression means "start at 3, face left, then walk backward 4 steps"?', options: ['$3 - (-4)$', '$3 - 4$', '$3 + (-4)$', '$-3 + 4$'], answer: 0, explain: 'Facing left is subtraction and walking backward is a negative number. The walk ends at $3 - (-4) = 7$.' },
    ],
  },
  {
    id: 'fractions-as-areas',
    title: 'Fractions as Areas',
    tutorial: `A fraction is a part of a unit square. Cut the square into equal columns and shade some of them. Cut it the other way into rows and the overlap counts a product. To add, recut both squares on one shared grid so the pieces match, then count pieces.`,
    tryIt: 'In Multiply, count the purple cells and compare with the formula. In Add, watch how both squares get the same grid before anything is counted.',
    viz: {
      view: { x: [-1, 13], y: [-2.5, 7.5] },
      params: {
        mode: { label: 'Show', type: 'select', value: 'times', options: { times: 'Multiply', plus: 'Add', same: 'Equal fractions' } },
        a: { label: '$a$ (top)', min: 0, max: 6, step: 1, value: 3 },
        b: { label: '$b$ (bottom)', min: 1, max: 6, step: 1, value: 4 },
        c: { label: '$c$ (top)', min: 0, max: 6, step: 1, value: 2, visible: (s) => s.mode !== 'same' },
        d: { label: '$d$ (rows)', min: 1, max: 6, step: 1, value: 3 },
      },
      draw(g, s) {
        const b = intOf(s.b, 1, 6);
        const d = intOf(s.d, 1, 6);
        const a = intOf(s.a, 0, b);
        const c = intOf(s.c, 0, d);
        const gridLines = (x0, y0, size, nx, ny) => {
          for (let i = 1; i < nx; i++) g.segment([x0 + (i * size) / nx, y0], [x0 + (i * size) / nx, y0 + size], { color: 'muted', width: 1 });
          for (let j = 1; j < ny; j++) g.segment([x0, y0 + (j * size) / ny], [x0 + size, y0 + (j * size) / ny], { color: 'muted', width: 1 });
          g.rect(x0, y0, size, size, { color: 'ink', width: 2 });
        };
        if (s.mode === 'plus') {
          const size = 5;
          g.rect(0, 1.5, (a / b) * size, size, { color: 'blue', fill: true, stroke: false, fillAlpha: 0.35 });
          g.rect(7, 1.5, size, (c / d) * size, { color: 'red', fill: true, stroke: false, fillAlpha: 0.35 });
          gridLines(0, 1.5, size, b, d);
          gridLines(7, 1.5, size, b, d);
          g.text([size / 2, 0.95], `${a * d} of ${b * d}`, { color: 'blue', size: 15, align: 'center', baseline: 'middle', bold: true });
          g.text([7 + size / 2, 0.95], `${c * b} of ${b * d}`, { color: 'red', size: 15, align: 'center', baseline: 'middle', bold: true });
          g.text([6, 4], '+', { color: 'ink', size: 28, align: 'center', baseline: 'middle', bold: true });
          const n = b * d;
          const cellW = 6 / n;
          const blue = a * d;
          const red = c * b;
          g.rect(0, -1.4, blue * cellW, 0.9, { color: 'blue', fill: 'blue', fillAlpha: 0.35, stroke: false });
          g.rect(blue * cellW, -1.4, red * cellW, 0.9, { color: 'red', fill: 'red', fillAlpha: 0.35, stroke: false });
          g.rect(0, -1.4, 12, 0.9, { color: 'ink', width: 1.5 });
          g.segment([6, -1.55], [6, -0.35], { color: 'ink', width: 2 });
          g.text([6, -1.95], '1 whole', { color: 'muted', size: 12, align: 'center', baseline: 'middle' });
          g.text([0, -1.95], `${blue + red} pieces of size 1/${n}`, { color: 'ink', size: 13, baseline: 'middle' });
          return;
        }
        const size = 6;
        const x0 = 3;
        const y0 = 0;
        const cw = size / b;
        const rh = size / d;
        g.rect(x0, y0, a * cw, size, { color: 'blue', fill: true, stroke: false, fillAlpha: 0.32 });
        if (s.mode === 'times') {
          g.rect(x0, y0, size, c * rh, { color: 'red', fill: true, stroke: false, fillAlpha: 0.28 });
          g.rect(x0, y0, a * cw, c * rh, { color: 'purple', fill: 'purple', fillAlpha: 0.5, stroke: false });
        }
        gridLines(x0, y0, size, b, d);
        const text = s.mode === 'times'
          ? `${a}/${b} × ${c}/${d} = ${a * c}/${b * d}`
          : `${a}/${b} = ${a * d}/${b * d}`;
        g.text([x0 + size / 2, 7], text, { color: 'ink', size: 20, align: 'center', baseline: 'middle', bold: true });
        g.text([x0 + size / 2, -0.7], s.mode === 'times' ? `${a * c} purple of ${b * d} cells` : `${a * d} shaded of ${b * d} cells`, { color: 'muted', size: 14, align: 'center', baseline: 'middle' });
      },
      readout(s) {
        const b = intOf(s.b, 1, 6);
        const d = intOf(s.d, 1, 6);
        const a = intOf(s.a, 0, b);
        const c = intOf(s.c, 0, d);
        if (s.mode === 'plus') {
          return [
            `$\\frac{${a}}{${b}} + \\frac{${c}}{${d}} = \\frac{${a * d}}{${b * d}} + \\frac{${c * b}}{${b * d}} = ${fracTex(a * d + c * b, b * d)}$`,
          ];
        }
        if (s.mode === 'same') return [`$\\frac{${a}}{${b}} = \\frac{${a * d}}{${b * d}}$`, 'The shaded area does not change when more cuts are added.'];
        return [`$\\frac{${a}}{${b}} \\times \\frac{${c}}{${d}} = ${fracTex(a * c, b * d)}$`, `Purple cells: $${a} \\times ${c} = ${a * c}$ of $${b * d}$.`];
      },
    },
    quiz: [
      { q: 'What is $\\frac{1}{2} \\times \\frac{2}{3}$?', options: ['$\\frac{1}{3}$', '$\\frac{3}{5}$', '$\\frac{2}{5}$', '$\\frac{4}{3}$'], answer: 0, explain: 'Multiply tops and bottoms: $\\frac{2}{6} = \\frac{1}{3}$.' },
      { q: 'What is $\\frac{1}{3} + \\frac{1}{2}$?', options: ['$\\frac{5}{6}$', '$\\frac{2}{5}$', '$\\frac{1}{6}$', '$\\frac{2}{6}$'], answer: 0, explain: 'On a grid of sixths: $\\frac{2}{6} + \\frac{3}{6} = \\frac{5}{6}$.' },
      { q: 'A square is cut into 4 columns and 3 rows. Three columns and two rows are shaded. What fraction is the overlap?', options: ['$\\frac{1}{2}$', '$\\frac{5}{12}$', '$\\frac{5}{7}$', '$\\frac{6}{7}$'], answer: 0, explain: 'The overlap is $\\frac{3}{4} \\times \\frac{2}{3} = \\frac{6}{12} = \\frac{1}{2}$.' },
    ],
  },
  {
    id: 'order-of-operations',
    title: 'Order of Operations',
    tutorial: `Expressions are worked out in a fixed order: parentheses first, then exponents, then multiplication and division from left to right, then addition and subtraction from left to right. A tree shows the rule directly, because an operation can only fire once the branches below it have become plain numbers.`,
    tryIt: 'Pick an expression and press Next step. Compare the final value with the wrong answer from reading straight across.',
    viz: {
      view: { x: [-0.5, 12], y: [-1, 8] },
      params: {
        expr: {
          label: 'Expression', type: 'select', value: 'c',
          options: { a: '2 + 3 × 4', b: '(2 + 3) × 4', c: '2 × 3² + 4', d: '20 − 2 × (3 + 1)', e: '12 ÷ 2 × 3', f: '8 − 3 + 2' },
        },
        next: { label: 'Next step', type: 'button', onClick(s) { s.step = (s.step ?? 0) + 1; } },
        reset: { label: 'Start over', type: 'button', onClick(s) { s.step = 0; } },
      },
      init(s) { s.step = 0; },
      draw(g, s) {
        const { tree } = EXPRESSIONS[s.expr];
        const ops = postOrder(tree);
        const step = currentStep(s, ops);
        const done = new Set(ops.slice(0, step));
        const { pos, top } = layoutTree(tree);
        const next = ops[step];
        const cy = (depth) => 5.6 - depth * 1.7;
        const drawNode = (n, p, parent) => {
          const py = cy(p.depth);
          if (parent) g.segment([parent.x, cy(parent.depth)], [p.x, py], { color: 'muted', width: 2 });
          if (isLeaf(n) || done.has(n)) {
            const isDone = !isLeaf(n);
            g.circle([p.x, py], 0.55, { color: isDone ? 'green' : 'ink', fill: isDone ? 'green' : 'bg', fillAlpha: isDone ? 0.28 : 1, width: 2 });
            g.text([p.x, py], minus(valueOf(n)), { color: isDone ? 'green' : 'ink', size: 17, align: 'center', baseline: 'middle', bold: true, halo: false });
            return;
          }
          const q = pos.get(n);
          drawNode(n.l, q.a, q);
          drawNode(n.r, q.b, q);
          const active = n === next;
          g.circle([q.x, py], 0.55, { color: active ? 'orange' : 'blue', fill: active ? 'orange' : 'blue', fillAlpha: active ? 0.4 : 0.16, width: active ? 3 : 2 });
          g.text([q.x, py], OP_CHAR[n.o], { color: active ? 'orange' : 'blue', size: 20, align: 'center', baseline: 'middle', bold: true, halo: false });
        };
        drawNode(tree, top, null);
        g.text([5.75, 7.3], exprString(tree, done, false), { color: 'ink', size: 22, align: 'center', baseline: 'middle', bold: true });
      },
      readout(s) {
        const { tree, straight } = EXPRESSIONS[s.expr];
        const ops = postOrder(tree);
        const step = currentStep(s, ops);
        const done = new Set(ops.slice(0, step));
        const lines = [`$${exprString(tree, done, true)}$`];
        lines.push(step < ops.length ? `Next operation: **${OP_CHAR[ops[step].o]}**` : `Answer: **${valueOf(tree)}**`);
        lines.push(`Reading straight left to right gives $${straight}$.`);
        return lines;
      },
    },
    quiz: [
      { q: 'What is $5 + 2 \\times 6$?', options: ['$17$', '$42$', '$13$', '$30$'], answer: 0, explain: 'Multiply first: $2 \\times 6 = 12$, then $5 + 12 = 17$.' },
      { q: 'What is $(1 + 3)^2$?', options: ['$16$', '$10$', '$8$', '$7$'], answer: 0, explain: 'Parentheses first: $4^2 = 16$. Writing $1 + 3^2 = 10$ ignores the parentheses.' },
      { q: 'What is $12 \\div 3 \\times 2$?', options: ['$8$', '$2$', '$6$', '$24$'], answer: 0, explain: 'Multiplication and division go left to right: $12 \\div 3 = 4$, then $4 \\times 2 = 8$.' },
    ],
  },
  {
    id: 'variables-and-expressions',
    title: 'Variables and Expressions',
    tutorial: `A **variable** is a letter standing for a number, and an expression is a recipe that uses it. Two expressions are **equivalent** when they agree for every value of $x$, not just one. Only like terms combine, such as rods with rods and unit blocks with unit blocks.`,
    tryIt: 'Pick the pair $x+x$ and $x^2$, then slide $x$. They match at $x=2$ but nowhere else except zero, so they are not equivalent.',
    viz: {
      view: { x: [0, 17.5], y: [-1, 7.5] },
      params: {
        pair: { label: 'Compare', type: 'select', value: 'dist', options: { dist: '2(x+3) and 2x+6', like: '3x+2+x and 4x+2', square: 'x+x and x²', never: '2x+3 and 2(x+3)' } },
        x: { label: '$x$', min: 0, max: 3.5, step: 0.25, value: 2 },
      },
      draw(g, s) {
        const p = PAIRS[s.pair];
        const endA = drawBar(g, p.a, s.x, 4.2, `${p.A} = ${minus(p.f(s.x))}`);
        const endB = drawBar(g, p.b, s.x, 1.2, `${p.B} = ${minus(p.h(s.x))}`);
        g.segment([endA, 3.9], [endA, 5.5], { color: 'teal', width: 2, dash: true });
        g.segment([endB, 0.9], [endB, 2.5], { color: 'teal', width: 2, dash: true });
        const equal = Math.abs(p.f(s.x) - p.h(s.x)) < 1e-6;
        g.text([8.75, 0.2], equal ? (p.always ? 'Same length here, and for every x' : 'Same length at this x only') : `Off by ${minus(Math.abs(p.f(s.x) - p.h(s.x)))}`, { color: equal ? 'green' : 'red', size: 18, align: 'center', baseline: 'middle', bold: true });
      },
      readout(s) {
        const p = PAIRS[s.pair];
        const tex = (t) => t.replace('²', '^2');
        return [
          `$x = ${fmt(s.x)}$`,
          `$${tex(p.A)} = ${fmt(p.f(s.x))}$`,
          `$${tex(p.B)} = ${fmt(p.h(s.x))}$`,
          p.always ? 'Equivalent for every $x$.' : 'Not equivalent.',
        ];
      },
    },
    quiz: [
      { q: 'What is the value of $3x + 2$ when $x = 4$?', options: ['$14$', '$9$', '$36$', '$34$'], answer: 0, explain: '$3(4) + 2 = 12 + 2 = 14$.' },
      { q: 'Simplify $4x + 2 + x$.', options: ['$5x + 2$', '$4x^2 + 2$', '$7x$', '$6x + 1$'], answer: 0, explain: 'Combine the like terms $4x + x = 5x$. The constant 2 stays.' },
      { q: 'Which pair is equivalent for every value of $x$?', options: ['$3(x + 2)$ and $3x + 6$', '$3(x + 2)$ and $3x + 2$', '$x^2$ and $2x$', '$x + 3$ and $3x$'], answer: 0, explain: 'Distributing gives $3(x + 2) = 3x + 6$. The other pairs agree at most at a few values.' },
    ],
  },
  {
    id: 'equations-balance',
    title: 'Equations as a Balance Scale',
    tutorial: `An equation says two amounts are equal, like a scale sitting level. A mystery bag $x$ and some unit weights sit on the left, with matching weights on the right. Removing the same weight from both sides keeps it level. Removing from only one side tips it, and the equation stops being true.`,
    tryIt: 'Press Take 1 off both sides until the bag is alone on the left. Then try Take 1 off left only and see the scale tip.',
    viz: {
      view: { x: [-10.5, 10.5], y: [-8.5, 7.5] },
      params: {
        x: { label: 'Mystery bag $x$', min: 1, max: 6, step: 1, value: 4 },
        a: { label: 'Weights on left', min: 1, max: 5, step: 1, value: 3 },
        both: {
          label: 'Take 1 off both sides', type: 'button',
          onClick(s) { const c = balanceCounts(s); if (c.left > 0 && c.right > 0) { s.outL++; s.outR++; } },
        },
        left: {
          label: 'Take 1 off left only', type: 'button',
          onClick(s) { const c = balanceCounts(s); if (c.left > 0) s.outL++; },
        },
        right: {
          label: 'Add 1 to right only', type: 'button',
          onClick(s) { const c = balanceCounts(s); if (c.right < 12) s.outR--; },
        },
        reset: { label: 'Start over', type: 'button', onClick(s) { s.outL = 0; s.outR = 0; } },
      },
      draw(g, s) {
        const { x, left, right } = balanceCounts(s);
        const diff = x + left - right;
        const th = clamp(diff * 0.07, -0.3, 0.3);
        const c = Math.cos(th);
        const sn = Math.sin(th);
        const L = [-7 * c, -7 * sn];
        const R = [7 * c, 7 * sn];
        g.polygon([[0, 0], [-1.2, -7.5], [1.2, -7.5]], { color: 'muted', fill: true });
        g.segment(L, R, { color: 'ink', width: 5 });
        g.point([0, 0], { color: 'ink', size: 6 });

        const panL = drawPan(g, L, -1);
        const panR = drawPan(g, R, 1);

        g.rect(panL.px - 2.55, panL.py, 1.3, 1.3, { color: 'blue', fill: true, width: 2 });
        g.text([panL.px - 1.9, panL.py + 0.65], 'x', { color: 'blue', size: 20, align: 'center', baseline: 'middle', math: true, halo: false });
        for (let i = 0; i < left; i++) drawUnit(g, panL.px - 1.1 + i * 0.75, panL.py + 0.05);
        const perRow = 6;
        for (let i = 0; i < right; i++) {
          const col = i % perRow;
          const row = Math.floor(i / perRow);
          drawUnit(g, panR.px - 2.4 + col * 0.8, panR.py + 0.05 + row * 0.75);
        }

        const balanced = diff === 0;
        const solved = balanced && left === 0;
        const leftTxt = left === 0 ? 'x' : `x + ${left}`;
        g.text([0, 6.6], `${leftTxt} ${balanced ? '=' : '≠'} ${right}`, { color: 'ink', size: 24, align: 'center', baseline: 'middle', bold: true });
        g.text([0, 5.5], solved ? `Solved: x = ${right}` : balanced ? 'Level: both sides equal' : 'Tipped: the two sides are no longer equal', { color: balanced ? 'green' : 'red', size: 15, align: 'center', baseline: 'middle', bold: true });
      },
      readout(s) {
        const { x, left, right } = balanceCounts(s);
        const balanced = x + left === right;
        return [
          `$${left === 0 ? 'x' : `x + ${left}`} = ${right}$`,
          `Left weighs $${x + left}$, right weighs $${right}$.`,
          balanced && left === 0 ? `Solved: $x = ${right}$` : balanced ? 'Still balanced.' : 'Not balanced.',
        ];
      },
    },
    quiz: [
      { q: 'Solve $x + 5 = 12$.', options: ['$x = 7$', '$x = 17$', '$x = 12$', '$x = 60$'], answer: 0, explain: 'Subtract 5 from both sides: $x = 12 - 5 = 7$.' },
      { q: 'Why must the same amount be removed from both sides?', options: ['It keeps the two sides equal', 'Subtraction only works on the right', 'It makes the numbers smaller', 'It forces $x$ to be positive'], answer: 0, explain: 'An equation stays true only if both sides change by the same amount, just like a balance stays level.' },
      { q: 'A balanced scale holds $x + 9$ on the left and $20$ on the right. What is $x$?', options: ['$11$', '$29$', '$20$', '$180$'], answer: 0, explain: '$x = 20 - 9 = 11$.' },
    ],
  },
  {
    id: 'two-step-equations',
    title: 'Two-Step Equations',
    tutorial: `An equation like $3x + 2 = 14$ did two things to $x$: multiply by 3, then add 2. To solve it, **undo the last thing first**. Subtract 2 to get $3x = 12$, then divide by 3. The bar shows why: remove the extra piece, then split what remains into equal chunks.`,
    tryIt: 'Press play on the step slider, then change $a$ or $b$ and step through again.',
    viz: {
      view: { x: [-1, 25], y: [-1, 11] },
      params: {
        a: { label: '$a$', min: 2, max: 5, step: 1, value: 3 },
        b: { label: '$b$', min: 1, max: 6, step: 1, value: 2 },
        c: { label: '$c$', min: 8, max: 24, step: 1, value: 14 },
        step: { label: 'Step', min: 0, max: 2, step: 1, value: 0, play: { speed: 0.5, loop: true } },
      },
      draw(g, s) {
        const a = intOf(s.a, 2, 5);
        const b = s.b;
        const c = s.c;
        const step = intOf(s.step, 0, 2);
        const x = (c - b) / a;
        const barY = 6.5;
        const tot = c - b;
        for (let i = 0; i < a; i++) {
          const chosen = step === 2 && i === 0;
          g.rect(i * x, barY, x, 1, { color: chosen ? 'gold' : 'blue', fill: true, fillAlpha: chosen ? 0.45 : 0.2, width: chosen ? 3 : 1.5 });
          if (x > 0.7) g.text([i * x + x / 2, barY + 0.5], 'x', { color: chosen ? 'gold' : 'blue', size: 15, align: 'center', baseline: 'middle', math: true, halo: false });
        }
        if (step === 0) {
          g.rect(tot, barY, b, 1, { color: 'orange', fill: true, width: 1.5 });
          g.text([tot + b / 2, barY + 0.5], fmt(b), { color: 'orange', size: 15, align: 'center', baseline: 'middle', bold: true, halo: false });
        } else {
          g.rect(tot, barY + 1.5, b, 1, { color: 'red', fill: 'red', fillAlpha: 0.1, width: 1.5, dash: true });
          g.text([tot + b / 2, barY + 2], `−${fmt(b)}`, { color: 'red', size: 15, align: 'center', baseline: 'middle', bold: true, halo: false });
        }
        g.text([0, barY - 0.5], step === 2 ? `each chunk is x = ${fmt(x)}` : `total ${step === 0 ? fmt(c) : fmt(tot)}`, { color: 'ink', size: 14, baseline: 'middle' });
        const eqn = step === 0 ? `${a}x + ${fmt(b)} = ${fmt(c)}` : step === 1 ? `${a}x = ${fmt(tot)}` : `x = ${fmt(x)}`;
        g.text([12, 10.2], eqn, { color: 'ink', size: 22, align: 'center', baseline: 'middle', bold: true });

        // Forward and backward flow.
        const nodes = [[3, 2.5], [12, 2.5], [21, 2.5]];
        const known = [step === 2, step >= 1, true];
        const vals = [fmt(x), fmt(tot), fmt(c)];
        const labels = ['x', `${a}x`, 'result'];
        nodes.forEach((p, i) => {
          g.rect(p[0] - 1.5, p[1] - 0.7, 3, 1.4, { color: 'ink', fill: 'bg', fillAlpha: 1, width: 2 });
          g.text([p[0], p[1] + 0.25], labels[i], { color: 'muted', size: 14, align: 'center', baseline: 'middle', math: i < 2, halo: false });
          g.text([p[0], p[1] - 0.28], known[i] ? vals[i] : '?', { color: known[i] ? 'ink' : 'muted', size: 15, align: 'center', baseline: 'middle', bold: true, halo: false });
        });
        const arrow = (from, to, y, label, color) => {
          g.arrow([from + 1.7, y], [to - 1.7, y], { color, width: 2.5 });
          g.text([(from + to) / 2, y + 0.4], label, { color, size: 14, align: 'center', baseline: 'middle', bold: true });
        };
        arrow(3, 12, 3.6, `× ${a}`, 'blue');
        arrow(12, 21, 3.6, `+ ${fmt(b)}`, 'blue');
        const back = (from, to, y, label) => {
          g.arrow([from - 1.7, y], [to + 1.7, y], { color: 'red', width: 2.5 });
          g.text([(from + to) / 2, y - 0.4], label, { color: 'red', size: 14, align: 'center', baseline: 'middle', bold: true });
        };
        if (step >= 1) back(21, 12, 1.4, `− ${fmt(b)}`);
        if (step >= 2) back(12, 3, 1.4, `÷ ${a}`);
      },
      readout(s) {
        const a = intOf(s.a, 2, 5);
        const x = (s.c - s.b) / a;
        return [
          `$${a}x + ${fmt(s.b)} = ${fmt(s.c)}$`,
          `$${a}x = ${fmt(s.c - s.b)}$`,
          `$x = \\frac{${fmt(s.c - s.b)}}{${a}} = ${fmt(x)}$`,
        ];
      },
    },
    quiz: [
      { q: 'Solve $2x + 3 = 11$.', options: ['$x = 4$', '$x = 7$', '$x = 5.5$', '$x = 8$'], answer: 0, explain: 'Subtract 3: $2x = 8$. Divide by 2: $x = 4$.' },
      { q: 'To solve $5x - 4 = 16$, which first step undoes the last thing done to $x$?', options: ['Add 4 to both sides', 'Subtract 4 from both sides', 'Divide both sides by 16', 'Multiply both sides by 5'], answer: 0, explain: 'The last operation was subtracting 4, so undo it first by adding 4. That gives $5x = 20$.' },
      { q: 'Solve $\\frac{x}{3} + 2 = 6$.', options: ['$x = 12$', '$x = 4$', '$x = 16$', '$x = \\frac{8}{3}$'], answer: 0, explain: 'Subtract 2: $\\frac{x}{3} = 4$. Multiply by 3: $x = 12$.' },
    ],
  },
];
