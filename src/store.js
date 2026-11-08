// All learner state lives in this browser's localStorage, under one key.
const KEY = 'learn-math:v1';
const empty = () => ({ lessons: {}, last: null, theme: null });

let data = load();

function load() {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return empty();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private windows and full quotas: progress just lasts for this visit.
  }
}

const k = (course, lesson) => `${course}/${lesson}`;

export const store = {
  lesson: (course, lesson) => data.lessons[k(course, lesson)] ?? null,

  visit(course, lesson) {
    const key = k(course, lesson);
    data.lessons[key] = { ...data.lessons[key], visited: Date.now() };
    data.last = key;
    save();
  },

  recordQuiz(course, lesson, score, total, passed) {
    const key = k(course, lesson);
    const prev = data.lessons[key] ?? {};
    data.lessons[key] = {
      ...prev,
      attempts: (prev.attempts ?? 0) + 1,
      best: Math.max(prev.best ?? 0, score),
      total,
      passed: !!(prev.passed || passed),
    };
    save();
  },

  // Number of passed lessons in a course, without needing its lesson list.
  passedInCourse(course) {
    const prefix = `${course}/`;
    return Object.entries(data.lessons).filter(([key, v]) => key.startsWith(prefix) && v.passed).length;
  },

  get last() { return data.last; },
  get theme() { return data.theme; },
  set theme(value) { data.theme = value; save(); },

  reset() {
    data = { ...empty(), theme: data.theme };
    save();
  },
};
