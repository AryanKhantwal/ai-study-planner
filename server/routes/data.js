import { Router } from "express";
import crypto from "node:crypto";
import User from "../models/User.js";
import { Subject, Task, FocusSession, Exam, Note, ActivityDay, Challenge, DoubtHistory } from "../models/index.js";
import { pick } from "../utils/pick.js";

const router = Router();
const ID_RE = /^[\w-]{8,64}$/;


function resourceRouter(Model, fields, { afterDelete } = {}) {
  const r = Router();

  r.get("/", async (req, res) => {
    res.json(await Model.find({ user: req.userId }).sort({ createdAt: 1 }));
  });

  r.post("/", async (req, res) => {
    const body = pick(req.body, fields);
    const id = ID_RE.test(req.body?.id || "") ? req.body.id : crypto.randomUUID();
    const doc = await Model.create({ ...body, id, user: req.userId });
    res.status(201).json(doc);
  });

  r.put("/", async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 500) : null;
    if (!items) return res.status(400).json({ error: "Send { items: [...] }." });
    const docs = items.map((item) => ({
      ...pick(item, fields),
      id: ID_RE.test(item?.id || "") ? item.id : crypto.randomUUID(),
      user: req.userId,
    }));
    await Model.deleteMany({ user: req.userId });
    const saved = docs.length ? await Model.insertMany(docs) : [];
    res.json(saved);
  });

  r.patch("/:id", async (req, res) => {
    const doc = await Model.findOneAndUpdate(
      { user: req.userId, id: req.params.id },
      { $set: pick(req.body, fields) },
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ error: "Item not found." });
    res.json(doc);
  });

  r.delete("/:id", async (req, res) => {
    const doc = await Model.findOneAndDelete({ user: req.userId, id: req.params.id });
    if (!doc) return res.status(404).json({ error: "Item not found." });
    if (afterDelete) await afterDelete(req.userId, req.params.id);
    res.json({ ok: true });
  });

  return r;
}

const SUBJECT_FIELDS = ["name", "difficulty", "color", "weeklyGoalHours"];
const TASK_FIELDS = ["subjectId", "title", "deadline", "priority", "difficulty", "estimatedMinutes", "completed"];
const SESSION_FIELDS = ["taskId", "subjectId", "durationMinutes", "completed", "completedAt"];
const EXAM_FIELDS = ["subjectId", "title", "date", "syllabus"];
const NOTE_FIELDS = ["subjectId", "title", "content"];

router.use(
  "/subjects",
  resourceRouter(Subject, SUBJECT_FIELDS, {
    afterDelete: async (userId, subjectId) => {
      await Promise.all([
        Task.deleteMany({ user: userId, subjectId }),
        Exam.deleteMany({ user: userId, subjectId }),
        Note.deleteMany({ user: userId, subjectId }),
      ]);
    },
  })
);
router.use("/tasks", resourceRouter(Task, TASK_FIELDS));
router.use("/sessions", resourceRouter(FocusSession, SESSION_FIELDS));
router.use("/exams", resourceRouter(Exam, EXAM_FIELDS));
router.use("/notes", resourceRouter(Note, NOTE_FIELDS));



const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

router.post("/activity", async (req, res) => {
  const date = String(req.body?.date || "");
  if (!DATE_RE.test(date)) return res.status(400).json({ error: "Send a date like 2026-10-06." });
  await ActivityDay.updateOne({ user: req.userId, date }, { $setOnInsert: { user: req.userId, date } }, { upsert: true });
  res.status(201).json({ date });
});

router.put("/activity", async (req, res) => {
  const dates = Array.isArray(req.body?.dates) ? req.body.dates.filter((d) => DATE_RE.test(d)).slice(0, 1000) : null;
  if (!dates) return res.status(400).json({ error: "Send { dates: [...] }." });
  await ActivityDay.deleteMany({ user: req.userId });
  if (dates.length) {
    await ActivityDay.insertMany([...new Set(dates)].map((date) => ({ user: req.userId, date })));
  }
  res.json({ dates });
});

/* ---------- Daily challenge ---------- */

router.put("/challenge", async (req, res) => {
  const date = String(req.body?.date || "");
  const status = String(req.body?.status || "");
  if (!DATE_RE.test(date)) return res.status(400).json({ error: "Send a date like 2026-10-06." });
  const doc = await Challenge.findOneAndUpdate(
    { user: req.userId },
    { $set: { date, status } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.json({ date: doc.date, status: doc.status });
});

/* ---------- AI tutor conversation history ---------- */

router.put("/doubts", async (req, res) => {
  const entries = Array.isArray(req.body?.entries) ? req.body.entries.slice(-200) : null;
  if (!entries) return res.status(400).json({ error: "Send { entries: [...] }." });
  await DoubtHistory.findOneAndUpdate({ user: req.userId }, { $set: { entries } }, { upsert: true });
  res.json({ ok: true });
});

/* ---------- Everything the app needs right after login, in one request ---------- */

router.get("/bootstrap", async (req, res) => {
  const filter = { user: req.userId };
  const [subjects, tasks, sessions, exams, notes, activity, challenge, doubts] = await Promise.all([
    Subject.find(filter).sort({ createdAt: 1 }),
    Task.find(filter).sort({ createdAt: 1 }),
    FocusSession.find(filter).sort({ completedAt: 1 }),
    Exam.find(filter).sort({ date: 1 }),
    Note.find(filter).sort({ updatedAt: -1 }),
    ActivityDay.find(filter).sort({ date: 1 }),
    Challenge.findOne(filter),
    DoubtHistory.findOne(filter),
  ]);

  res.json({
    subjects,
    tasks,
    sessions,
    exams,
    notes,
    activity: activity.map((a) => a.date),
    challenge: challenge ? { date: challenge.date, status: challenge.status } : null,
    doubts: doubts?.entries || [],
  });
});

/* ---------- Reset all study data (keeps the account) ---------- */

router.delete("/reset", async (req, res) => {
  const filter = { user: req.userId };
  await Promise.all(
    [Subject, Task, FocusSession, Exam, Note, ActivityDay, Challenge, DoubtHistory].map((M) => M.deleteMany(filter))
  );
  await User.findByIdAndUpdate(req.userId, { $set: { profile: null, onboardingComplete: false } });
  res.json({ ok: true });
});

export default router;
