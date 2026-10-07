// Data layer for the whole app.
//
// The pages call these functions exactly as before (getTasks(uid), addTask(uid, ...)),
// but the data now lives in MongoDB:
//   1. hydrate() downloads everything once after login into an in-memory cache.
//   2. Reads come from that cache, so the UI stays instant.
//   3. Every change updates the cache first, then is sent to the API in order
//      (a queue), so a quick "add then edit" never reaches the server out of order.

import { api } from "./api";
import { toLocalISO } from "./date";

const EMPTY = () => ({
  profile: null,
  subjects: [],
  tasks: [],
  sessions: [],
  exams: [],
  notes: [],
  activity: [],
  challenge: null,
  doubts: [],
});

let cache = EMPTY();

/* ---------------- Sync queue ---------------- */

let queue = Promise.resolve();

/** Runs API calls one after another; reports (but survives) failures. */
export function queueSync(job) {
  queue = queue.then(job).catch((err) => {
    console.error("Sync failed:", err);
    window.dispatchEvent(new CustomEvent("asp:syncerror", { detail: err.message }));
  });
  return queue;
}

/** Resolves when every pending change has reached the server. */
export function flushSync() {
  return queue;
}

/* ---------------- Load / clear ---------------- */

export async function hydrate(user) {
  const data = await api("/api/data/bootstrap");
  cache = {
    profile: user?.profile || null,
    subjects: data.subjects,
    tasks: data.tasks,
    sessions: data.sessions,
    exams: data.exams,
    notes: data.notes,
    activity: data.activity,
    challenge: data.challenge,
    doubts: data.doubts,
  };
}

export function clearCache() {
  cache = EMPTY();
  queue = Promise.resolve();
}

const newId = () => crypto.randomUUID();
const nowISO = () => new Date().toISOString();

/* ---------------- Profile (onboarding data) ---------------- */

export function getProfile() {
  return cache.profile;
}

export function saveProfile(_uid, profile) {
  cache.profile = profile;
  queueSync(() => api("/api/auth/me", { method: "PATCH", body: { profile } }));
}

/* ---------------- Subjects ---------------- */

export function getSubjects() {
  return cache.subjects;
}

export function saveSubjects(_uid, subjects) {
  cache.subjects = subjects;
  queueSync(() => api("/api/data/subjects", { method: "PUT", body: { items: subjects } }));
}

export function addSubject(_uid, subject) {
  const item = { id: newId(), createdAt: nowISO(), ...subject };
  cache.subjects = [...cache.subjects, item];
  queueSync(() => api("/api/data/subjects", { method: "POST", body: item }));
  return cache.subjects;
}

export function updateSubject(_uid, id, changes) {
  cache.subjects = cache.subjects.map((s) => (s.id === id ? { ...s, ...changes } : s));
  queueSync(() => api(`/api/data/subjects/${id}`, { method: "PATCH", body: changes }));
  return cache.subjects;
}

/** Deletes a subject and everything that belonged to it (the server does the same). */
export function deleteSubject(_uid, id) {
  cache.subjects = cache.subjects.filter((s) => s.id !== id);
  cache.tasks = cache.tasks.filter((t) => t.subjectId !== id);
  cache.exams = cache.exams.filter((e) => e.subjectId !== id);
  cache.notes = cache.notes.filter((n) => n.subjectId !== id);
  queueSync(() => api(`/api/data/subjects/${id}`, { method: "DELETE" }));
  return { subjects: cache.subjects, tasks: cache.tasks };
}

/* ---------------- Tasks ---------------- */

export function getTasks() {
  return cache.tasks;
}

export function saveTasks(_uid, tasks) {
  cache.tasks = tasks;
  queueSync(() => api("/api/data/tasks", { method: "PUT", body: { items: tasks } }));
}

export function addTask(_uid, task) {
  const item = { id: newId(), completed: false, createdAt: nowISO(), ...task };
  cache.tasks = [...cache.tasks, item];
  queueSync(() => api("/api/data/tasks", { method: "POST", body: item }));
  return cache.tasks;
}

export function updateTask(_uid, id, changes) {
  cache.tasks = cache.tasks.map((t) => (t.id === id ? { ...t, ...changes } : t));
  queueSync(() => api(`/api/data/tasks/${id}`, { method: "PATCH", body: changes }));
  return cache.tasks;
}

export function deleteTask(_uid, id) {
  cache.tasks = cache.tasks.filter((t) => t.id !== id);
  queueSync(() => api(`/api/data/tasks/${id}`, { method: "DELETE" }));
  return cache.tasks;
}

/** Toggles completion and, when marking complete, logs it as today's study activity. */
export function toggleTaskCompletion(uid, id) {
  const target = cache.tasks.find((t) => t.id === id);
  if (!target) return cache.tasks;
  const completed = !target.completed;
  cache.tasks = cache.tasks.map((t) => (t.id === id ? { ...t, completed } : t));
  queueSync(() => api(`/api/data/tasks/${id}`, { method: "PATCH", body: { completed } }));
  if (completed) logActivity(uid);
  return cache.tasks;
}

/* ---------------- Demo seeding (first-run sample data) ---------------- */

const DEMO_TASK_TITLES = [
  "Revise chapter notes",
  "Solve practice problem set",
  "Prepare summary sheet",
  "Watch reference lecture",
  "Attempt previous year questions",
];

/**
 * Seeds a handful of realistic tasks so the dashboard, planner and analytics
 * screens have real content immediately after onboarding.
 */
export function seedDemoTasks(uid, subjects, { priorities, difficultyBySubject } = {}) {
  if (cache.tasks.length > 0 || subjects.length === 0) return cache.tasks;

  const priorityCycle = priorities || ["High", "Medium", "Low"];
  const today = new Date();

  const tasks = subjects.flatMap((subject, sIdx) =>
    DEMO_TASK_TITLES.slice(0, 2 + (sIdx % 2)).map((title, tIdx) => {
      const deadline = new Date(today);
      deadline.setDate(today.getDate() + 2 + sIdx * 2 + tIdx * 3);
      return {
        id: newId(),
        subjectId: subject.id,
        title: `${title} — ${subject.name}`,
        deadline: toLocalISO(deadline),
        priority: priorityCycle[(sIdx + tIdx) % priorityCycle.length],
        difficulty: (difficultyBySubject && difficultyBySubject[subject.id]) || subject.difficulty,
        estimatedMinutes: [30, 45, 60, 90][(sIdx + tIdx) % 4],
        completed: tIdx === 0 && sIdx === 0,
        createdAt: nowISO(),
      };
    })
  );

  saveTasks(uid, tasks);
  return tasks;
}

/* ---------------- Activity log & streak ---------------- */
// A set of YYYY-MM-DD dates (in the user's own timezone) on which the student
// studied. The streak is derived from it, so any module that marks progress
// only needs to call logActivity().

export function getActivityLog() {
  return cache.activity;
}

export function logActivity(_uid, dateStr = toLocalISO()) {
  if (!cache.activity.includes(dateStr)) {
    cache.activity = [...cache.activity, dateStr].sort();
    queueSync(() => api("/api/data/activity", { method: "POST", body: { date: dateStr } }));
  }
  return cache.activity;
}

export function seedDemoActivity() {
  if (cache.activity.length > 0) return cache.activity;
  const dates = [];
  for (let i = 3; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(toLocalISO(d));
  }
  cache.activity = dates;
  queueSync(() => api("/api/data/activity", { method: "PUT", body: { dates } }));
  return dates;
}

export function computeStreak() {
  const log = cache.activity;
  const set = new Set(log);
  const todayStr = toLocalISO();

  // Current streak: walk backward from today (or yesterday, so missing
  // "today" doesn't zero the streak before the day is even over).
  let current = 0;
  const cursor = new Date();
  if (!set.has(todayStr)) cursor.setDate(cursor.getDate() - 1);
  while (set.has(toLocalISO(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest streak across the whole log.
  const sorted = [...log].sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of sorted) {
    if (prev) {
      const diff = (new Date(d) - new Date(prev)) / 86400000;
      run = diff === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
    prev = d;
  }

  return { current, longest: Math.max(longest, current) };
}

/* ---------------- Daily challenge ---------------- */

export function getChallengeState() {
  const todayStr = toLocalISO();
  const state = cache.challenge;
  if (!state || state.date !== todayStr) return { date: todayStr, status: "pending" };
  return state;
}

export function setChallengeState(uid, status) {
  const state = { date: toLocalISO(), status };
  cache.challenge = state;
  queueSync(() => api("/api/data/challenge", { method: "PUT", body: state }));
  if (status === "completed") logActivity(uid);
  return state;
}

/* ---------------- Doubt assistant history ---------------- */

export function getDoubtHistory() {
  return cache.doubts;
}

export function saveDoubtHistory(_uid, history) {
  cache.doubts = history;
  queueSync(() => api("/api/data/doubts", { method: "PUT", body: { entries: history } }));
}

/* ---------------- Focus sessions ---------------- */

export function getFocusSessions() {
  return cache.sessions;
}

/** Seeds a week of demo focus sessions so analytics charts aren't empty on first run. */
export function seedDemoSessions(_uid, subjects) {
  if (cache.sessions.length > 0 || subjects.length === 0) return cache.sessions;

  const sessions = [];
  for (let i = 6; i >= 0; i--) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    const sessionsThatDay = i === 6 ? 0 : 1 + ((i * 3) % 3);
    for (let s = 0; s < sessionsThatDay; s++) {
      const subject = subjects[(i + s) % subjects.length];
      sessions.push({
        id: newId(),
        taskId: null,
        subjectId: subject.id,
        durationMinutes: [25, 30, 45, 50, 60][(i + s) % 5],
        completed: true,
        completedAt: day.toISOString(),
      });
    }
  }
  cache.sessions = sessions;
  queueSync(() => api("/api/data/sessions", { method: "PUT", body: { items: sessions } }));
  return sessions;
}

export function logFocusSession(uid, session) {
  const item = { id: newId(), completedAt: nowISO(), ...session };
  cache.sessions = [...cache.sessions, item];
  queueSync(() => api("/api/data/sessions", { method: "POST", body: item }));
  logActivity(uid);
  return cache.sessions;
}

/* ---------------- Exams ---------------- */

export function getExams() {
  return cache.exams;
}

export function addExam(_uid, exam) {
  const item = { id: newId(), createdAt: nowISO(), ...exam };
  cache.exams = [...cache.exams, item];
  queueSync(() => api("/api/data/exams", { method: "POST", body: item }));
  return cache.exams;
}

export function updateExam(_uid, id, changes) {
  cache.exams = cache.exams.map((e) => (e.id === id ? { ...e, ...changes } : e));
  queueSync(() => api(`/api/data/exams/${id}`, { method: "PATCH", body: changes }));
  return cache.exams;
}

export function deleteExam(_uid, id) {
  cache.exams = cache.exams.filter((e) => e.id !== id);
  queueSync(() => api(`/api/data/exams/${id}`, { method: "DELETE" }));
  return cache.exams;
}

/* ---------------- Notes ---------------- */

export function getNotes() {
  return cache.notes;
}

export function addNote(_uid, note) {
  const item = { id: newId(), createdAt: nowISO(), updatedAt: nowISO(), ...note };
  cache.notes = [item, ...cache.notes];
  queueSync(() => api("/api/data/notes", { method: "POST", body: item }));
  return cache.notes;
}

export function updateNote(_uid, id, changes) {
  cache.notes = cache.notes.map((n) => (n.id === id ? { ...n, ...changes, updatedAt: nowISO() } : n));
  queueSync(() => api(`/api/data/notes/${id}`, { method: "PATCH", body: changes }));
  return cache.notes;
}

export function deleteNote(_uid, id) {
  cache.notes = cache.notes.filter((n) => n.id !== id);
  queueSync(() => api(`/api/data/notes/${id}`, { method: "DELETE" }));
  return cache.notes;
}

/* ---------------- Reset & export ---------------- */

/** Wipes every piece of study data for this user. Keeps the account itself. */
export function resetAllUserData() {
  const profile = null;
  cache = { ...EMPTY(), profile };
  queueSync(() => api("/api/data/reset", { method: "DELETE" }));
}

/** Everything the user owns, as one plain object (used by the Export button). */
export function exportAllData() {
  return {
    exportedAt: nowISO(),
    profile: cache.profile,
    subjects: cache.subjects,
    tasks: cache.tasks,
    focusSessions: cache.sessions,
    exams: cache.exams,
    notes: cache.notes,
    activityDates: cache.activity,
  };
}
