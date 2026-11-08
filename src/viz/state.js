// DOM-free visualization state. Shared by the browser engine and tools/validate.mjs.

export function resolveView(view = {}, width = 800, height = 600) {
  const [xmin, xmax] = view.x ?? [-8, 8];
  const [ymin, ymax] = view.y ?? [-6, 6];
  if (view.lockAspect === false) return { xmin, xmax, ymin, ymax };
  // Expand whichever axis has slack so one unit is square and the requested
  // box stays fully visible.
  const scale = Math.min(width / (xmax - xmin), height / (ymax - ymin));
  const halfX = width / scale / 2;
  const halfY = height / scale / 2;
  const cx = (xmin + xmax) / 2;
  const cy = (ymin + ymax) / 2;
  return { xmin: cx - halfX, xmax: cx + halfX, ymin: cy - halfY, ymax: cy + halfY };
}

export function createState(def) {
  const s = { time: 0 };
  for (const [key, p] of Object.entries(def.params ?? {})) {
    if (p.type === 'button') continue;
    s[key] = p.value ?? (p.type === 'toggle' ? false : p.type === 'select' ? Object.keys(p.options)[0] : p.min ?? 0);
  }
  for (const [key, p] of Object.entries(def.points ?? {})) {
    s[key] = { x: p.x, y: p.y };
  }
  def.init?.(s);
  return s;
}

// Applies clamping, snapping and the lesson's constraint to a proposed position.
export function placePoint(def, s, key, pos, view) {
  const cfg = def.points[key];
  let { x, y } = pos;
  if (view) {
    x = Math.min(view.xmax, Math.max(view.xmin, x));
    y = Math.min(view.ymax, Math.max(view.ymin, y));
  }
  if (cfg.snap) {
    x = Math.round(x / cfg.snap) * cfg.snap;
    y = Math.round(y / cfg.snap) * cfg.snap;
  }
  if (cfg.constrain) {
    const r = cfg.constrain({ x, y }, s);
    if (r) {
      x = Array.isArray(r) ? r[0] : r.x;
      y = Array.isArray(r) ? r[1] : r.y;
    }
  }
  s[key].x = x;
  s[key].y = y;
}

export function isAnimated(def, s) {
  return typeof def.animate === 'function' ? !!def.animate(s) : !!def.animate;
}
