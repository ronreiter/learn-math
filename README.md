# Learn Math

Free, open source math courses built from interactive diagrams. Live at
**[learn-math.org](https://learn-math.org)**.

Every lesson is a full-screen 2D visualization you can drag and adjust, with a short explanation
above it and an optional multiple-choice exercise. Pass the exercises to complete a course.

| Geometry | Algebra and Trigonometry | Higher Math |
| --- | --- | --- |
| Plane Geometry | Algebra | Calculus |
| Circles and Transformations | Trigonometry | Linear Algebra |
| Coordinate Geometry and Conics | | Probability and Statistics |

## How it works

The site is static HTML and plain ES modules, with no framework and no build step. Equations render
with KaTeX, and both KaTeX and the fonts are vendored in `assets/`, so the site makes no third-party
requests. Progress is kept in the browser's `localStorage`. There are no accounts and no server.

```
courses/        one folder per course, plus the catalog in index.js
src/app.js      routing, sidebar, lesson page, exercises
src/viz/        the visualization engine: canvas drawing, controls, dragging
tools/          local server, validator, browser smoke test
docs/           how to write lessons
```

## Run it locally

Requires Node 20 or newer.

```sh
npm ci
npm run dev        # http://localhost:8000
```

## Contributing

Fixes and new lessons are welcome. If you spot a wrong answer or a confusing explanation, please
open an issue. [docs/AUTHORING.md](docs/AUTHORING.md) explains the lesson format, and a lesson is a
single JavaScript object.

Before opening a pull request:

```sh
npm run validate   # logic, TeX and exercise checks, no browser needed
npm run smoke      # opens every lesson in headless Chrome
```

## License

[MIT](LICENSE). KaTeX is MIT licensed. Newsreader and Atkinson Hyperlegible are under the SIL Open
Font License.
