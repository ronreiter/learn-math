// Drawing primitives for lesson visualizations. Every coordinate passed to a
// Graphics method is in math space (y up) unless the method name ends in `Px`.
// A point may be given as [x, y] or {x, y}.

export const PALETTES = {
  light: {
    bg: '#fbf8f1', ink: '#1d2327', muted: '#6c7176', faint: '#b9b6ab',
    grid: '#efeadd', gridMajor: '#dfd9c9', axis: '#54595d', halo: '#fbf8f1',
    blue: '#1f62ad', red: '#c63d2c', green: '#25803c', orange: '#cf7417',
    purple: '#7446b3', teal: '#0f7f8a', gold: '#a57c00', pink: '#c23a7f',
  },
  dark: {
    bg: '#14201f', ink: '#f0ede3', muted: '#9da8a4', faint: '#5d6b68',
    grid: '#1c2b29', gridMajor: '#2a3c39', axis: '#a9b5b1', halo: '#14201f',
    blue: '#7fb9ff', red: '#ff8d78', green: '#7edb8c', orange: '#ffb561',
    purple: '#c7a8ff', teal: '#5dd6dc', gold: '#f1d163', pink: '#ff94c6',
  },
};

const TAU = Math.PI * 2;

// "47.3°", or "90°" when it is a whole number of degrees to display precision.
export function degLabel(rad) {
  const deg = (rad * 180) / Math.PI;
  const r = Math.round(deg);
  return `${Math.abs(deg - r) < 0.05 ? r : deg.toFixed(1)}°`;
}
const xy = (p) => (Array.isArray(p) ? p : [p.x, p.y]);

function niceStep(rough) {
  const pow = 10 ** Math.floor(Math.log10(rough));
  const f = rough / pow;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * pow;
}

function fmtTick(v, step) {
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return (+v.toFixed(d + 1)).toString().replace('-', '−');
}

function piLabel(v, step) {
  const n = Math.round(v / step);
  const denom = Math.round(Math.PI / step);
  const g = (a, b) => (b ? g(b, a % b) : a);
  const d = g(Math.abs(n), denom) || 1;
  const top = n / d;
  const bot = denom / d;
  const s = top < 0 ? '−' : '';
  const a = Math.abs(top);
  const num = `${s}${a === 1 ? '' : a}π`;
  return bot === 1 ? num : `${num}/${bot}`;
}

export class Graphics {
  constructor(ctx, palette = PALETTES.light) {
    this.ctx = ctx;
    this.palette = palette;
    this.width = 800;
    this.height = 600;
    this.view = { xmin: -5, xmax: 5, ymin: -5, ymax: 5 };
  }

  setView(view, width, height) {
    this.view = view;
    this.width = width;
    this.height = height;
  }

  // ---- coordinates --------------------------------------------------------
  X(x) { const v = this.view; return ((x - v.xmin) / (v.xmax - v.xmin)) * this.width; }
  Y(y) { const v = this.view; return this.height - ((y - v.ymin) / (v.ymax - v.ymin)) * this.height; }
  toPx(p) { const [x, y] = xy(p); return [this.X(x), this.Y(y)]; }
  toWorld(px, py) {
    const v = this.view;
    return {
      x: v.xmin + (px / this.width) * (v.xmax - v.xmin),
      y: v.ymin + ((this.height - py) / this.height) * (v.ymax - v.ymin),
    };
  }
  get unitPx() { return this.width / (this.view.xmax - this.view.xmin); }
  get unitPy() { return this.height / (this.view.ymax - this.view.ymin); }
  get pxUnit() { return 1 / this.unitPx; }

  // ---- style --------------------------------------------------------------
  color(c, fallback = 'ink') {
    if (c === undefined || c === null || c === true) return this.palette[fallback];
    return this.palette[c] ?? c;
  }

  _stroke(o = {}) {
    const c = this.ctx;
    c.strokeStyle = this.color(o.color);
    c.lineWidth = o.width ?? 2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.setLineDash(o.dash === true ? [6, 6] : o.dash || []);
    c.globalAlpha = o.alpha ?? 1;
  }

  _fillStroke(o = {}) {
    const c = this.ctx;
    if (o.fill) {
      c.fillStyle = this.color(o.fill === true ? o.color : o.fill);
      c.globalAlpha = o.fillAlpha ?? (o.fill === true ? 0.18 : 1);
      c.fill();
    }
    if (o.stroke !== false) {
      this._stroke(o);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.setLineDash([]);
  }

  // ---- background ---------------------------------------------------------
  // grid({ step, xStep, yStep, minor })
  grid(o = {}) {
    const c = this.ctx;
    const v = this.view;
    const each = (min, max, s, draw) => {
      for (let i = Math.ceil(min / s); i <= Math.floor(max / s); i++) draw(i * s);
    };
    const xs = o.xStep ?? o.step ?? this._autoStep('x');
    const ys = o.yStep ?? o.step ?? this._autoStep('y');
    const vLine = (x) => { const px = Math.round(this.X(x)) + 0.5; c.moveTo(px, 0); c.lineTo(px, this.height); };
    const hLine = (y) => { const py = Math.round(this.Y(y)) + 0.5; c.moveTo(0, py); c.lineTo(this.width, py); };
    c.lineWidth = 1;
    c.setLineDash([]);
    c.globalAlpha = 1;
    if (o.minor !== false) {
      c.strokeStyle = this.palette.grid;
      c.beginPath();
      if ((xs / 5) * this.unitPx > 7) each(v.xmin, v.xmax, xs / 5, vLine);
      if ((ys / 5) * this.unitPy > 7) each(v.ymin, v.ymax, ys / 5, hLine);
      c.stroke();
    }
    c.strokeStyle = this.palette.gridMajor;
    c.beginPath();
    each(v.xmin, v.xmax, xs, vLine);
    each(v.ymin, v.ymax, ys, hLine);
    c.stroke();
  }

  _autoStep(axis) {
    return niceStep(70 / (axis === 'x' ? this.unitPx : this.unitPy));
  }

  // axes({ step, xStep, yStep, xLabel, yLabel, numbers, piX, formatX, formatY })
  axes(o = {}) {
    const c = this.ctx;
    const v = this.view;
    const ox = Math.min(Math.max(0, v.xmin), v.xmax);
    const oy = Math.min(Math.max(0, v.ymin), v.ymax);
    const px0 = Math.round(this.X(ox)) + 0.5;
    const py0 = Math.round(this.Y(oy)) + 0.5;
    c.strokeStyle = this.palette.axis;
    c.lineWidth = 1.5;
    c.setLineDash([]);
    c.globalAlpha = 1;
    c.beginPath();
    c.moveTo(0, py0); c.lineTo(this.width, py0);
    c.moveTo(px0, 0); c.lineTo(px0, this.height);
    c.stroke();

    if (o.numbers !== false) {
      const xs = o.xStep ?? (o.piX ? Math.PI / 2 : o.step ?? this._autoStep('x'));
      const ys = o.yStep ?? o.step ?? this._autoStep('y');
      const fx = o.piX ? (x) => piLabel(x, xs) : o.formatX || ((x) => fmtTick(x, xs));
      const fy = o.formatY || ((y) => fmtTick(y, ys));
      for (let i = Math.ceil(v.xmin / xs); i <= Math.floor(v.xmax / xs); i++) {
        if (i === 0) continue;
        const px = this.X(i * xs);
        if (px < 14 || px > this.width - 14) continue;
        c.beginPath(); c.moveTo(px, py0 - 4); c.lineTo(px, py0 + 4); c.stroke();
        this.textPx(px, py0 + 8, fx(i * xs), { color: 'muted', size: 12, align: 'center', baseline: 'top' });
      }
      for (let i = Math.ceil(v.ymin / ys); i <= Math.floor(v.ymax / ys); i++) {
        if (i === 0) continue;
        const py = this.Y(i * ys);
        if (py < 14 || py > this.height - 14) continue;
        c.beginPath(); c.moveTo(px0 - 4, py); c.lineTo(px0 + 4, py); c.stroke();
        this.textPx(px0 - 8, py, fy(i * ys), { color: 'muted', size: 12, align: 'right', baseline: 'middle' });
      }
    }
    if (o.xLabel) this.textPx(this.width - 8, py0 - 8, o.xLabel, { color: 'axis', size: 15, align: 'right', baseline: 'bottom', math: true });
    if (o.yLabel) this.textPx(px0 + 8, 8, o.yLabel, { color: 'axis', size: 15, align: 'left', baseline: 'top', math: true });
  }

  // ---- straight things ----------------------------------------------------
  segment(p, q, o) {
    const [a, b] = this.toPx(p);
    const [d, e] = this.toPx(q);
    const c = this.ctx;
    c.beginPath(); c.moveTo(a, b); c.lineTo(d, e);
    this._stroke(o); c.stroke();
    c.globalAlpha = 1; c.setLineDash([]);
  }

  _farScale(x1, y1, dx, dy) {
    const v = this.view;
    return (Math.hypot(v.xmax - v.xmin, v.ymax - v.ymin) + Math.hypot(x1 - v.xmin, y1 - v.ymin) + 1) / Math.hypot(dx, dy);
  }

  // Infinite line through p and q, clipped to the view.
  line(p, q, o) {
    const [x1, y1] = xy(p);
    const [x2, y2] = xy(q);
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (Math.hypot(dx, dy) < 1e-12) return;
    const k = this._farScale(x1, y1, dx, dy);
    this.segment([x1 - dx * k, y1 - dy * k], [x1 + dx * k, y1 + dy * k], o);
  }

  // Ray from p through q.
  ray(p, q, o) {
    const [x1, y1] = xy(p);
    const [x2, y2] = xy(q);
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (Math.hypot(dx, dy) < 1e-12) return;
    const k = this._farScale(x1, y1, dx, dy);
    this.segment([x1, y1], [x1 + dx * k, y1 + dy * k], o);
  }

  // Arrow from p to q, with a head that keeps a constant pixel size.
  arrow(p, q, o = {}) {
    const [a, b] = this.toPx(p);
    const [d, e] = this.toPx(q);
    const len = Math.hypot(d - a, e - b);
    if (len < 0.5) return;
    const head = Math.min(o.head ?? 11, len * 0.6);
    const ux = (d - a) / len;
    const uy = (e - b) / len;
    const c = this.ctx;
    this._stroke(o);
    c.beginPath(); c.moveTo(a, b); c.lineTo(d - ux * head * 0.7, e - uy * head * 0.7); c.stroke();
    c.setLineDash([]);
    c.fillStyle = this.color(o.color);
    c.beginPath();
    c.moveTo(d, e);
    c.lineTo(d - ux * head - uy * head * 0.45, e - uy * head + ux * head * 0.45);
    c.lineTo(d - ux * head + uy * head * 0.45, e - uy * head - ux * head * 0.45);
    c.closePath();
    c.fill();
    c.globalAlpha = 1;
  }

  vector(p, q, o) { this.arrow(p, q, o); }

  // Equal-length tick marks across the middle of segment pq; n = 1, 2 or 3.
  ticks(p, q, n = 1, o = {}) {
    const [a, b] = this.toPx(p);
    const [d, e] = this.toPx(q);
    const len = Math.hypot(d - a, e - b);
    if (len < 1) return;
    const ux = (d - a) / len;
    const uy = (e - b) / len;
    const mx = (a + d) / 2;
    const my = (b + e) / 2;
    const c = this.ctx;
    this._stroke({ width: 2, ...o });
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 6;
      const cx = mx + ux * off;
      const cy = my + uy * off;
      c.moveTo(cx - uy * 7, cy + ux * 7);
      c.lineTo(cx + uy * 7, cy - ux * 7);
    }
    c.stroke();
    c.globalAlpha = 1; c.setLineDash([]);
  }

  // Open polyline.
  polyline(points, o) {
    if (points.length < 2) return;
    const c = this.ctx;
    c.beginPath();
    points.forEach((p, i) => {
      const [x, y] = this.toPx(p);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    });
    this._stroke(o); c.stroke();
    c.globalAlpha = 1; c.setLineDash([]);
  }

  // Closed polygon. Use { fill: true } for a soft tint of `color`.
  polygon(points, o = {}) {
    if (points.length < 2) return;
    const c = this.ctx;
    c.beginPath();
    points.forEach((p, i) => {
      const [x, y] = this.toPx(p);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    });
    c.closePath();
    this._fillStroke(o);
  }

  // rect(x, y, w, h, o): (x, y) is the lower-left corner in math space.
  rect(x, y, w, h, o) {
    this.polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o);
  }

  // ---- round things -------------------------------------------------------
  // In views with lockAspect: false, prefer ellipse(); circle() uses x scale.
  circle(center, r, o) {
    const [x, y] = this.toPx(center);
    const c = this.ctx;
    c.beginPath();
    c.arc(x, y, Math.max(0, r) * this.unitPx, 0, TAU);
    this._fillStroke(o);
  }

  // ellipse(center, rx, ry, { rotation, ...style })
  ellipse(center, rx, ry, o = {}) {
    const rot = o.rotation ?? 0;
    const [cx, cy] = xy(center);
    const pts = [];
    for (let i = 0; i <= 160; i++) {
      const t = (i / 160) * TAU;
      const ex = rx * Math.cos(t);
      const ey = ry * Math.sin(t);
      pts.push([cx + ex * Math.cos(rot) - ey * Math.sin(rot), cy + ex * Math.sin(rot) + ey * Math.cos(rot)]);
    }
    this.polygon(pts, o);
  }

  // Arc from angle a0 to a1 in radians, counter-clockwise when a1 > a0.
  arc(center, r, a0, a1, o) {
    this.polyline(this._arcPts(center, r, a0, a1), o);
  }

  // Pie slice from a0 to a1, closed through the center.
  sector(center, r, a0, a1, o = {}) {
    const [cx, cy] = xy(center);
    this.polygon([[cx, cy], ...this._arcPts(center, r, a0, a1)], o);
  }

  _arcPts(center, r, a0, a1) {
    const [cx, cy] = xy(center);
    const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * 40));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
    return pts;
  }

  // Mark the smaller angle p-vertex-q with an arc.
  // angle(p, vertex, q, { radius (px), color, label, fill, math })
  angle(p, vertex, q, o = {}) {
    const [vx, vy] = xy(vertex);
    const [px, py] = xy(p);
    const [qx, qy] = xy(q);
    const a0 = Math.atan2(py - vy, px - vx);
    let d = Math.atan2(qy - vy, qx - vx) - a0;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    if (Math.abs(d) < 1e-9) return;
    const r = (o.radius ?? 26) * this.pxUnit;
    if (o.fill) this.sector(vertex, r, a0, a0 + d, { color: o.color, fill: o.fill, stroke: false });
    this.arc(vertex, r, a0, a0 + d, { color: o.color, width: o.width ?? 2 });
    // With no label given, show the angle's measure so it can be read off the
    // diagram itself; `label: false` turns that off.
    // A bare symbol such as 'θ' becomes 'θ = 35°'; `value: false` keeps just the symbol.
    const symbol = typeof o.label === 'string' && o.label.length <= 2 && !/[\d°]/.test(o.label);
    const label = o.label === undefined ? degLabel(Math.abs(d))
      : symbol && o.value !== false ? `${o.label} = ${degLabel(Math.abs(d))}` : o.label;
    if (label) {
      const short = label.length <= 2;
      this._bisectorText(vertex, r, a0 + d / 2, label, {
        color: o.color, size: o.size ?? (short ? 15 : 13), math: o.math ?? false, bold: !short,
      }, short ? 16 : 7, !short);
    }
  }

  // Labels an angle drawn some other way (e.g. with sector/arc) with its measure,
  // just outside radius r (world units) on the bisector from a0 sweeping d radians.
  // With `gap: 0` and a smaller r it sits centered inside the wedge instead.
  angleLabel(vertex, r, a0, d, o = {}) {
    const gap = o.gap ?? 7;
    this._bisectorText(vertex, r, a0 + d / 2, o.label ?? degLabel(Math.abs(d)), {
      color: o.color, size: o.size ?? 13, bold: true,
    }, gap, gap > 0);
  }

  // Text on the bisector at angle m, gapPx beyond radius r. When anchored, the
  // text grows away from the vertex (left-aligned if the bisector points right,
  // and so on), so a wide label doesn't fall back across the angle's rays.
  _bisectorText(vertex, r, m, label, o, gapPx, anchored) {
    const [vx, vy] = xy(vertex);
    const c = Math.cos(m);
    const s = Math.sin(m);
    const lr = r + gapPx * this.pxUnit;
    this.text([vx + lr * c, vy + lr * s], label, {
      ...o,
      align: !anchored || Math.abs(c) < 0.35 ? 'center' : c > 0 ? 'left' : 'right',
      baseline: !anchored || Math.abs(s) < 0.35 ? 'middle' : s > 0 ? 'bottom' : 'top',
    });
  }

  // Square right-angle marker at vertex between the rays to p and q.
  rightAngle(p, vertex, q, o = {}) {
    const [a, b] = this.toPx(vertex);
    const [c, d] = this.toPx(p);
    const [e, f] = this.toPx(q);
    const s = o.size ?? 14;
    const l1 = Math.hypot(c - a, d - b);
    const l2 = Math.hypot(e - a, f - b);
    if (l1 < 1 || l2 < 1) return;
    const ux = ((c - a) / l1) * s;
    const uy = ((d - b) / l1) * s;
    const vx = ((e - a) / l2) * s;
    const vy = ((f - b) / l2) * s;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(a + ux, b + uy);
    ctx.lineTo(a + ux + vx, b + uy + vy);
    ctx.lineTo(a + vx, b + vy);
    this._stroke({ width: 1.5, ...o });
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // ---- functions and curves -----------------------------------------------
  // plot(f, { from, to, color, width, dash }). Breaks at holes and asymptotes.
  plot(f, o = {}) {
    const v = this.view;
    const from = Math.max(o.from ?? v.xmin, v.xmin);
    const to = Math.min(o.to ?? v.xmax, v.xmax);
    if (!(to > from)) return;
    const n = Math.min(2400, Math.ceil(((to - from) * this.unitPx) / 1.25));
    const c = this.ctx;
    c.beginPath();
    let pen = false;
    let lastY = 0;
    for (let i = 0; i <= n; i++) {
      const x = from + ((to - from) * i) / n;
      const y = f(x);
      if (!Number.isFinite(y)) { pen = false; continue; }
      const py = this.Y(y);
      if (pen && Math.abs(py - lastY) > this.height * 1.2) pen = false;
      const clamped = Math.max(-this.height * 2, Math.min(this.height * 3, py));
      if (pen) c.lineTo(this.X(x), clamped); else c.moveTo(this.X(x), clamped);
      pen = true;
      lastY = py;
    }
    this._stroke({ width: 2.5, ...o });
    c.stroke();
    c.globalAlpha = 1; c.setLineDash([]);
  }

  // Parametric curve: curve(t => [x, y], t0, t1, { samples, fill, ...style }).
  curve(fn, t0, t1, o = {}) {
    const n = o.samples ?? 400;
    const c = this.ctx;
    c.beginPath();
    let pen = false;
    for (let i = 0; i <= n; i++) {
      const [x, y] = xy(fn(t0 + ((t1 - t0) * i) / n));
      if (!Number.isFinite(x) || !Number.isFinite(y)) { pen = false; continue; }
      const [a, b] = this.toPx([x, y]);
      if (pen) c.lineTo(a, b); else c.moveTo(a, b);
      pen = true;
    }
    if (o.fill) {
      c.closePath();
      this._fillStroke({ width: 2.5, ...o });
      return;
    }
    this._stroke({ width: 2.5, ...o });
    c.stroke();
    c.globalAlpha = 1; c.setLineDash([]);
  }

  // Shade between f and g (null g means the x-axis) on [a, b].
  fillBetween(f, g, a, b, o = {}) {
    const low = g || (() => 0);
    const n = Math.max(2, Math.min(800, Math.ceil((Math.abs(b - a) * this.unitPx) / 2)));
    const top = [];
    const bottom = [];
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n;
      const y1 = f(x);
      const y2 = low(x);
      if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
      top.push([x, y1]);
      bottom.push([x, y2]);
    }
    if (top.length < 2) return;
    this.polygon([...top, ...bottom.reverse()], { color: o.color ?? 'blue', fill: true, stroke: false, fillAlpha: o.alpha ?? 0.22 });
  }

  // ---- marks and labels ---------------------------------------------------
  // point(p, { color, size, label, labelDir: [dx, dy] px })
  point(p, o = {}) {
    const [x, y] = this.toPx(p);
    const c = this.ctx;
    c.beginPath();
    c.arc(x, y, o.size ?? 4.5, 0, TAU);
    c.fillStyle = this.color(o.color);
    c.globalAlpha = o.alpha ?? 1;
    c.fill();
    c.globalAlpha = 1;
    if (o.label) {
      const [dx, dy] = o.labelDir ?? [10, -12];
      this.textPx(x + dx, y + dy, o.label, { color: o.labelColor ?? o.color, size: o.labelSize ?? 16, align: dx < 0 ? 'right' : 'left', baseline: 'middle', math: o.math ?? true });
    }
  }

  // text(p, str, { color, size, align, baseline, dx, dy, math, bold, halo })
  text(p, str, o = {}) {
    const [x, y] = this.toPx(p);
    this.textPx(x + (o.dx ?? 0), y + (o.dy ?? 0), str, o);
  }

  textPx(x, y, str, o = {}) {
    const c = this.ctx;
    const size = o.size ?? 14;
    c.font = o.math
      ? `italic ${size}px KaTeX_Math, "Times New Roman", serif`
      : `${o.bold ? '700 ' : ''}${size}px "Atkinson Hyperlegible", system-ui, sans-serif`;
    c.textAlign = o.align ?? 'left';
    c.textBaseline = o.baseline ?? 'alphabetic';
    c.globalAlpha = o.alpha ?? 1;
    if (o.halo !== false) {
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.strokeStyle = this.palette.halo;
      c.setLineDash([]);
      c.strokeText(String(str), x, y);
    }
    c.fillStyle = this.color(o.color);
    c.fillText(String(str), x, y);
    c.globalAlpha = 1;
  }
}
