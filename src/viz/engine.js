// Mounts a lesson's `viz` definition on a canvas and wires up its controls.
import { Graphics, PALETTES } from './graphics.js';
import { createState, resolveView, placePoint, isAnimated } from './state.js';
import { renderMath } from '../mathtext.js';

const HIT_PX = 22;
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export class Viz {
  constructor({ canvasHost, controls, readouts, def, label }) {
    this.def = def;
    this.host = canvasHost;
    this.controlsEl = controls;
    this.readoutsEl = readouts;
    this.canvas = document.createElement('canvas');
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'application');
    this.canvas.setAttribute('aria-label', `${label}. Interactive diagram. Press Tab to pick a point and the arrow keys to move it.`);
    canvasHost.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.g = new Graphics(this.ctx, this._palette());
    this.widgets = [];
    this.lastReadout = null;
    this.hover = null;
    this.drag = null;
    this.focusPoint = null;
    this.playing = new Set();
    this.reset();
    if (controls) this._buildControls();

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvasHost);
    this.resize();
    this._bindPointer();
    this._lastT = performance.now();
    this._tick = this._tick.bind(this);
    this._raf = requestAnimationFrame(this._tick);
    this._onTheme = () => { this.g.palette = this._palette(); this.dirty = true; };
    window.addEventListener('themechange', this._onTheme);
    const redrawWhenLoaded = () => { this.dirty = true; };
    document.fonts?.load('italic 17px KaTeX_Math').then(redrawWhenLoaded, redrawWhenLoaded);
    document.fonts?.ready.then(redrawWhenLoaded);
  }

  _palette() {
    return PALETTES[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
  }

  destroy() {
    cancelAnimationFrame(this._raf);
    this.ro.disconnect();
    window.removeEventListener('themechange', this._onTheme);
    this.canvas.remove();
    this.controlsEl?.replaceChildren();
    this.readoutsEl?.replaceChildren();
  }

  reset() {
    this.state = createState(this.def);
    this.pan = { x: 0, y: 0, zoom: 1 };
    this.playing.clear();
    this.paused = !!(this.def.animate && reducedMotion());
    this.dirty = true;
  }

  // ---- layout -------------------------------------------------------------
  resize() {
    const r = this.host.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    this.dpr = window.devicePixelRatio || 1;
    this.width = r.width;
    this.height = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    this.canvas.style.width = `${r.width}px`;
    this.canvas.style.height = `${r.height}px`;
    this._applyView();
    this.dirty = true;
  }

  _applyView() {
    const base = resolveView(this.def.view, this.width, this.height);
    const { x, y, zoom } = this.pan;
    const cx = (base.xmin + base.xmax) / 2 + x;
    const cy = (base.ymin + base.ymax) / 2 + y;
    const hx = (base.xmax - base.xmin) / 2 / zoom;
    const hy = (base.ymax - base.ymin) / 2 / zoom;
    this.g.setView({ xmin: cx - hx, xmax: cx + hx, ymin: cy - hy, ymax: cy + hy }, this.width, this.height);
  }

  // ---- render loop --------------------------------------------------------
  _tick(now) {
    const dt = Math.min(0.05, (now - this._lastT) / 1000);
    this._lastT = now;
    const s = this.state;
    if (!this.paused && isAnimated(this.def, s)) {
      s.time += dt;
      this.def.update?.(s, dt);
      this.dirty = true;
    }
    for (const key of this.playing) {
      const p = this.def.params[key];
      const range = p.max - p.min;
      let v = s[key] + (p.play?.speed ?? range / 4) * dt;
      if (v > p.max) {
        if (p.play?.loop === false) {
          v = p.max;
          this.playing.delete(key);
          this.widgets.find((w) => w.key === key)?.setPlaying?.(false);
        } else {
          v = p.min + ((v - p.min) % range);
        }
      }
      s[key] = v;
      this.dirty = true;
    }
    if (this.dirty) {
      this.dirty = false;
      this._render();
    }
    this._raf = requestAnimationFrame(this._tick);
  }

  _render() {
    if (!this.width) return;
    const { ctx, g, state: s, def } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = g.palette.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    this._applyView();
    def.draw(g, s);
    this._drawHandles();
    this._syncControls();
    this._renderReadouts();
  }

  _drawHandles() {
    const { g, ctx, state: s, def } = this;
    for (const [key, p] of Object.entries(def.points ?? {})) {
      if (p.visible && !p.visible(s)) continue;
      const [x, y] = g.toPx(s[key]);
      const active = this.drag?.key === key || this.hover === key || this.focusPoint === key;
      const color = g.color(p.color ?? 'blue');
      ctx.beginPath();
      ctx.arc(x, y, active ? 15 : 11, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = active ? 0.3 : 0.16;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = g.palette.bg;
      ctx.stroke();
      const label = p.label === undefined ? key : p.label;
      if (label) {
        const [dx, dy] = p.labelDir ?? [14, -14];
        g.textPx(x + dx, y + dy, label, { color: p.color ?? 'blue', size: 17, math: true, baseline: 'middle', align: dx < 0 ? 'right' : 'left' });
      }
    }
  }

  _renderReadouts() {
    if (!this.readoutsEl) return;
    const lines = this.def.readout?.(this.state) ?? [];
    const joined = lines.join('\u0001');
    if (joined === this.lastReadout) return;
    this.lastReadout = joined;
    this.readoutsEl.replaceChildren(...lines.map((line) => {
      const el = document.createElement('div');
      el.className = 'readout';
      el.innerHTML = renderMath(line);
      return el;
    }));
  }

  // ---- controls -----------------------------------------------------------
  _buildControls() {
    const root = this.controlsEl;
    root.replaceChildren();
    for (const [key, p] of Object.entries(this.def.params ?? {})) {
      const w = this._widget(key, p);
      root.appendChild(w.el);
      this.widgets.push(w);
    }
    if (this.def.animate) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ctl-btn';
      btn.textContent = this.paused ? 'Play' : 'Pause';
      btn.addEventListener('click', () => {
        this.paused = !this.paused;
        btn.textContent = this.paused ? 'Play' : 'Pause';
      });
      root.appendChild(btn);
      this.pauseBtn = btn;
    }
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.className = 'ctl-btn ctl-reset';
    reset.textContent = 'Reset';
    reset.addEventListener('click', () => {
      this.reset();
      if (this.pauseBtn) this.pauseBtn.textContent = this.paused ? 'Play' : 'Pause';
      this.widgets.forEach((w) => w.setPlaying?.(false));
    });
    root.appendChild(reset);
  }

  _widget(key, p) {
    const el = document.createElement('div');
    el.className = `ctl ctl-${p.type ?? 'slider'}`;
    const redraw = () => { this.dirty = true; };

    if (p.type === 'button') {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ctl-btn';
      b.innerHTML = renderMath(p.label ?? key);
      b.addEventListener('click', () => { p.onClick?.(this.state); redraw(); });
      el.appendChild(b);
      return { el, key, p, sync() {} };
    }

    if (p.type === 'toggle') {
      const label = document.createElement('label');
      label.className = 'ctl-check';
      const input = document.createElement('input');
      input.type = 'checkbox';
      const span = document.createElement('span');
      span.innerHTML = renderMath(p.label ?? key);
      label.append(input, span);
      input.addEventListener('change', () => { this.state[key] = input.checked; redraw(); });
      el.appendChild(label);
      return { el, key, p, sync: (v) => { input.checked = !!v; } };
    }

    if (p.type === 'select') {
      if (p.label) {
        const l = document.createElement('span');
        l.className = 'ctl-label';
        l.innerHTML = renderMath(p.label);
        el.appendChild(l);
      }
      const seg = document.createElement('div');
      seg.className = 'ctl-seg';
      seg.setAttribute('role', 'radiogroup');
      seg.setAttribute('aria-label', p.label ?? key);
      const buttons = Object.entries(p.options).map(([value, text]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = renderMath(text);
        b.setAttribute('role', 'radio');
        b.addEventListener('click', () => { this.state[key] = value; redraw(); });
        seg.appendChild(b);
        return [value, b];
      });
      el.appendChild(seg);
      return {
        el, key, p,
        sync: (v) => buttons.forEach(([value, b]) => {
          b.classList.toggle('on', value === v);
          b.setAttribute('aria-checked', String(value === v));
        }),
      };
    }

    // slider
    const name = document.createElement('span');
    name.className = 'ctl-label';
    name.innerHTML = renderMath(p.label ?? key);
    const input = document.createElement('input');
    input.type = 'range';
    input.min = p.min;
    input.max = p.max;
    input.step = p.step ?? 'any';
    input.setAttribute('aria-label', (p.label ?? key).replace(/[$\\]/g, ''));
    const value = document.createElement('output');
    const digits = p.step ? Math.max(0, Math.ceil(-Math.log10(p.step) - 1e-9)) : 2;
    const format = p.format ?? ((v) => (+v).toFixed(digits));
    let playBtn = null;
    const setPlaying = (on) => {
      if (!playBtn) return;
      playBtn.textContent = on ? '❚❚' : '▶';
      playBtn.setAttribute('aria-label', on ? `Pause ${key}` : `Animate ${key}`);
    };
    input.addEventListener('input', () => {
      this.state[key] = +input.value;
      this.playing.delete(key);
      setPlaying(false);
      redraw();
    });
    if (p.play) {
      playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'ctl-play';
      setPlaying(false);
      playBtn.addEventListener('click', () => {
        if (this.playing.has(key)) {
          this.playing.delete(key);
          setPlaying(false);
        } else {
          this.playing.add(key);
          setPlaying(true);
        }
      });
      el.appendChild(playBtn);
    }
    el.append(name, input, value);
    return {
      el, key, p, setPlaying,
      sync: (v) => {
        if (+input.value !== +v) input.value = v;
        const shown = format(v);
        if (value.textContent !== shown) value.textContent = shown;
        input.style.setProperty('--fill', `${((v - p.min) / (p.max - p.min)) * 100}%`);
      },
    };
  }

  _syncControls() {
    for (const w of this.widgets) {
      w.sync(this.state[w.key]);
      if (w.p.visible) w.el.hidden = !w.p.visible(this.state);
    }
  }

  // ---- pointer + keyboard -------------------------------------------------
  _pointerPos(e) {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  _visiblePoints() {
    const points = this.def.points ?? {};
    return Object.keys(points).filter((k) => !points[k].visible || points[k].visible(this.state));
  }

  _hit(px, py) {
    let best = null;
    let bestD = HIT_PX;
    for (const key of this._visiblePoints()) {
      const [x, y] = this.g.toPx(this.state[key]);
      const d = Math.hypot(x - px, y - py);
      if (d < bestD) { best = key; bestD = d; }
    }
    return best;
  }

  _bindPointer() {
    const c = this.canvas;
    const { def } = this;

    c.addEventListener('pointerdown', (e) => {
      c.focus({ preventScroll: true });
      const [px, py] = this._pointerPos(e);
      const key = this._hit(px, py);
      c.setPointerCapture(e.pointerId);
      if (key) {
        const [hx, hy] = this.g.toPx(this.state[key]);
        this.drag = { key, dx: hx - px, dy: hy - py };
        this.focusPoint = key;
      } else if (def.onDrag) {
        this.drag = { custom: true };
        def.onDrag(this.state, this.g.toWorld(px, py), 'start');
      } else if (def.view?.pan) {
        this.drag = { pan: true, px, py };
      } else {
        this.drag = { click: true, px, py };
      }
      c.classList.add('dragging');
      this.dirty = true;
    });

    c.addEventListener('pointermove', (e) => {
      const [px, py] = this._pointerPos(e);
      const d = this.drag;
      if (!d) {
        const h = this._hit(px, py);
        if (h !== this.hover) { this.hover = h; this.dirty = true; }
        c.classList.toggle('over-point', !!h);
        return;
      }
      if (d.key) {
        placePoint(def, this.state, d.key, this.g.toWorld(px + d.dx, py + d.dy), this.g.view);
      } else if (d.custom) {
        def.onDrag(this.state, this.g.toWorld(px, py), 'move');
      } else if (d.pan) {
        this.pan.x -= (px - d.px) / this.g.unitPx;
        this.pan.y += (py - d.py) / this.g.unitPy;
        d.px = px;
        d.py = py;
      }
      this.dirty = true;
    });

    c.addEventListener('pointerup', (e) => {
      const d = this.drag;
      this.drag = null;
      c.classList.remove('dragging');
      const [px, py] = this._pointerPos(e);
      if (d?.custom) def.onDrag(this.state, this.g.toWorld(px, py), 'end');
      if (d?.click && def.onClick && Math.hypot(px - d.px, py - d.py) < 6) def.onClick(this.state, this.g.toWorld(px, py));
      this.dirty = true;
    });
    c.addEventListener('pointercancel', () => { this.drag = null; c.classList.remove('dragging'); });
    c.addEventListener('pointerleave', () => { if (!this.drag && this.hover) { this.hover = null; this.dirty = true; } });

    if (def.view?.pan) {
      c.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.pan.zoom = Math.min(40, Math.max(0.1, this.pan.zoom * Math.exp(-e.deltaY * 0.0012)));
        this.dirty = true;
      }, { passive: false });
    }

    c.addEventListener('keydown', (e) => {
      const keys = this._visiblePoints();
      if (!keys.length) return;
      const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
      if (e.key === 'Tab') {
        const next = keys.indexOf(this.focusPoint) + (e.shiftKey ? -1 : 1);
        if (next < 0 || next >= keys.length) { this.focusPoint = null; this.dirty = true; return; }
        e.preventDefault();
        this.focusPoint = keys[next];
        this.dirty = true;
      } else if (dirs[e.key] && this.focusPoint) {
        e.preventDefault();
        const step = (def.points[this.focusPoint].snap ?? this.g.pxUnit * 8) * (e.shiftKey ? 4 : 1);
        const [dx, dy] = dirs[e.key];
        const p = this.state[this.focusPoint];
        placePoint(def, this.state, this.focusPoint, { x: p.x + dx * step, y: p.y + dy * step }, this.g.view);
        this.dirty = true;
      }
    });
    c.addEventListener('blur', () => { this.focusPoint = null; this.dirty = true; });
  }
}
