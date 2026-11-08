// The course catalog. `lessons` is the lesson count, shown before a course loads;
// tools/validate.mjs checks that it matches the course module.
export const COURSES = [
  { id: 'plane-geometry', title: 'Plane Geometry', group: 'Geometry', lessons: 24, blurb: 'Points, angles, triangles, and why they behave.', load: () => import('./plane-geometry/course.js') },
  { id: 'circles-transformations', title: 'Circles and Transformations', group: 'Geometry', lessons: 24, blurb: 'Circle theorems, constructions, and the moves that keep shapes intact.', load: () => import('./circles-transformations/course.js') },
  { id: 'coordinate-geometry', title: 'Coordinate Geometry and Conics', group: 'Geometry', lessons: 24, blurb: 'Turn shapes into equations, from straight lines to orbits.', load: () => import('./coordinate-geometry/course.js') },
  { id: 'algebra', title: 'Algebra', group: 'Algebra and Trigonometry', lessons: 24, blurb: 'Unknowns, equations, and the graphs they draw.', load: () => import('./algebra/course.js') },
  { id: 'trigonometry', title: 'Trigonometry', group: 'Algebra and Trigonometry', lessons: 24, blurb: 'Triangles, circles, and waves are one subject.', load: () => import('./trigonometry/course.js') },
  { id: 'calculus', title: 'Calculus', group: 'Higher Math', lessons: 24, blurb: 'Rates of change, accumulated area, and how they connect.', load: () => import('./calculus/course.js') },
  { id: 'linear-algebra', title: 'Linear Algebra', group: 'Higher Math', lessons: 24, blurb: 'Matrices as motions of the plane.', load: () => import('./linear-algebra/course.js') },
  { id: 'probability-statistics', title: 'Probability and Statistics', group: 'Higher Math', lessons: 24, blurb: 'Reason about chance, then learn from data.', load: () => import('./probability-statistics/course.js') },
];
