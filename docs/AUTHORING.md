# Writing lessons

A course is a folder in `courses/` with a `course.js` that exports an array of lessons in
teaching order. Long courses split their lessons across `part-1.js`, `part-2.js`, and so on.
Register the course in `courses/index.js`. There is no build step.

`courses/plane-geometry/part-1.js` is a complete worked example.

## A lesson

```js
{
  id: 'pythagorean-theorem',          // kebab-case, unique in the course, forms the URL
  title: 'The Pythagorean Theorem',
  tutorial: `Short text, 100 words at most. **bold**, *italic*, $inline$ and $$display$$ math.`,
  tryIt: 'One concrete thing to do with the diagram.',
  viz: { /* see below */ },
  quiz: [{ q: 'Question', options: ['Right', 'Wrong', 'Wrong'], answer: 0, explain: 'Why.' }],
}
```

The tutorial sits above the diagram and must stay short: aim for 40 to 70 words and at most one
display equation. The diagram does the teaching.

Text and math rules: wrap all math in `$...$`. Backslashes must be doubled in JS strings
(`'$\\frac{a}{b}$'`). A literal dollar sign cannot be used in text, so write "dollars".

## The exercise

- At least 3 questions per lesson, each with 3 to 5 options. Options are shuffled when displayed,
  so put the correct one first with `answer: 0`, and never write "all of the above".
- Wrong options should be mistakes people really make, not filler.
- At least one question should require working something out, not just recalling a definition.
- `explain` says why the right answer is right, including the working.
- Check every answer by hand. A wrong answer on a math site is the worst possible bug.

## The visualization

```js
viz: {
  view: { x: [-8, 8], y: [-6, 6] },   // always fully visible
  params: { /* controls, shown in the bar under the diagram */ },
  points: { /* draggable handles */ },
  init(s) {},                         // optional: add derived or free-form state to s
  draw(g, s) {},                      // required: paint one frame
  readout(s) { return ['$x = 1$'] },  // optional: live values, shown beside the controls
  animate: true,                      // optional: true or (s) => boolean. Runs update() every frame
  update(s, dt) {},                   // optional: dt in seconds; s.time also advances
  onClick(s, p) {},                   // optional: click on empty canvas, p = {x, y} in math space
  onDrag(s, p, phase) {},             // optional: phase is 'start', 'move' or 'end'
}
```

`view` options: `lockAspect` (default `true`, keeps one unit square and only ever shows *more* than
the box you asked for, so circles stay round; use `false` for function plots where x and y scales
differ) and `pan: true` (drag to pan, wheel to zoom).

### Controls: `params`

Each key becomes a field on the state `s`.

```js
params: {
  a:     { label: '$a$', min: 0, max: 5, step: 0.1, value: 2 },       // slider
  t:     { label: '$t$', min: 0, max: 1, step: 0.01, value: 0, play: { speed: 0.25, loop: true } }, // slider with a play button
  show:  { label: 'Show proof', type: 'toggle', value: false },
  mode:  { label: 'Mode', type: 'select', value: 'sin', options: { sin: 'Sine', cos: 'Cosine' } },
  again: { label: 'New sample', type: 'button', onClick(s) { /* mutate s */ } },
}
```

Any param can take `visible: (s) => boolean`. Sliders can take `format: (v) => string`.

### Handles: `points`

Each key becomes `s.KEY = {x, y}`.

```js
points: {
  A: {
    x: 3, y: 0, color: 'blue',
    label: 'A',          // default is the key; false hides it
    labelDir: [14, -14], // pixels from the handle; x < 0 right-aligns
    snap: 0.5,           // optional grid snap
    constrain: (p, s) => [p.x, 0],  // optional, returns where the point may actually go
    visible: (s) => s.show,
  },
}
```

Handles are drawn automatically on top of `draw()`. Do not redraw them.

### The "Grab me" hint

Until the learner moves something, an animated arrow labelled "Grab me" points at the first
visible handle. It finds an empty spot on the canvas for its label and disappears once any
handle moves. A lesson with no handles gets a "Slide me" (or "Try me") arrow on its first
control instead, which disappears once a control is used. Two optional `viz` settings change this:

```js
hint: 'B',    // point at handle B instead of the first one
hint: false,  // no hint in this lesson
```

### Drawing: `g`

All positions are math coordinates and can be `[x, y]` or `{x, y}`.

Style options, accepted by most methods: `color`, `width` (px), `dash` (`true` or `[on, off]`),
`alpha`, and for closed shapes `fill` (`true` gives a soft tint of `color`, or name a color),
`fillAlpha`, `stroke: false`.

Colors are theme-aware names, so the diagram works in light and dark mode:
`ink muted faint blue red green orange purple teal gold pink`. Never use hex values.

| Method | Purpose |
| --- | --- |
| `g.grid({ step, xStep, yStep, minor })` | graph paper |
| `g.axes({ step, xStep, yStep, xLabel, yLabel, numbers, piX, formatX, formatY })` | axes; `piX` labels x in multiples of π/2 |
| `g.segment(p, q, o)` / `g.line(p, q, o)` / `g.ray(p, q, o)` | finite, infinite, one-sided |
| `g.arrow(p, q, o)` / `g.vector(p, q, o)` | arrow with constant-size head |
| `g.polyline(pts, o)` / `g.polygon(pts, o)` / `g.rect(x, y, w, h, o)` | open and closed shapes; rect's (x, y) is lower-left |
| `g.circle(c, r, o)` / `g.ellipse(c, rx, ry, { rotation, ...o })` | use `ellipse` when `lockAspect: false` |
| `g.arc(c, r, a0, a1, o)` / `g.sector(c, r, a0, a1, o)` | angles in radians |
| `g.angle(p, vertex, q, { radius, color, label, fill })` | marks the smaller angle and writes its measure beside it (`47.3°`); a one- or two-character `label` such as `'θ'` becomes `θ = 47.3°` (`value: false` keeps just the symbol), any other label is shown as is, and `label: false` shows nothing |
| `g.angleLabel(vertex, r, a0, sweep, { color, size, gap, label })` | writes an angle's measure for wedges drawn with `sector`/`arc`; `gap: 0` with a smaller `r` puts it inside the wedge |
| `g.rightAngle(p, vertex, q, { size, color })` | right-angle square |
| `g.ticks(p, q, n, o)` | equal-length tick marks, `n` = 1 to 3 |
| `g.plot(f, { from, to, color, width, dash })` | y = f(x); handles asymptotes and holes |
| `g.curve(t => [x, y], t0, t1, { samples, fill, ...o })` | parametric curve |
| `g.fillBetween(f, g2, a, b, { color, alpha })` | shading; `g2 = null` means the x-axis |
| `g.point(p, { color, size, label, labelDir })` | a fixed dot |
| `g.text(p, str, { color, size, align, baseline, dx, dy, math, bold, halo })` | canvas text is plain Unicode, not TeX; `math: true` sets it in italic math type |
| `g.textPx(x, y, str, o)` / `g.toPx(p)` / `g.toWorld(px, py)` | screen-space helpers |
| `g.width` / `g.height` / `g.view` / `g.pxUnit` | canvas size, visible range, math units per pixel |

Helpers are in `src/viz/mathutil.js`: `dist mid along add sub scale dot cross len unit perp rotate
polar angleAt polygonArea lineIntersect project circumcenter clamp lerp round fmt factorial choose
gcd normalPdf rng`, plus `TAU` and `DEG`. Lesson files must import only from `mathutil.js`, so they
stay runnable in the validator with no browser.

## What makes a good lesson

- The interaction *is* the concept. Moving something should reveal the idea, such as a theorem
  holding while the shape changes. A static plot with an unrelated slider is not a lesson.
- Each lesson needs its own diagram. Do not reuse one template with new labels.
- Show live numbers, in the `readout` or on the canvas, so people can check a claim themselves.
- The starting state should already look meaningful, before anyone touches it.
- Keep everything inside `view` for the whole range of every control. Set `constrain` and slider
  limits so that the diagram never runs off the canvas or degenerates into nonsense.
- Guard degenerate positions (coincident points, zero denominators), since people will try them.
- Keep canvas labels short and away from each other.

## Checking your work

```sh
node tools/validate.mjs my-course            # fast, no browser: logic, TeX, quiz shape
node tools/smoke.mjs --course my-course --shots /some/dir   # real Chrome, with screenshots
npm run dev                                  # http://localhost:8000
```

The smoke test also fails if the tutorial header overflows at 1280x800.
