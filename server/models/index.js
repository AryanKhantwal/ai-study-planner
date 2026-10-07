import mongoose from "mongoose";
import { makeModel } from "./makeModel.js";

const DIFFICULTY = ["Easy", "Medium", "Hard"];
const PRIORITY = ["Low", "Medium", "High"];
const dateString = { type: String, match: /^\d{4}-\d{2}-\d{2}$/ };

export const Subject = makeModel("Subject", {
  name: { type: String, required: true, trim: true, maxlength: 80 },
  difficulty: { type: String, enum: DIFFICULTY, default: "Medium" },
  color: { type: String, default: "#6366f1", maxlength: 20 },
  weeklyGoalHours: { type: Number, default: 0, min: 0, max: 100 },
});

export const Task = makeModel("Task", {
  subjectId: { type: String, required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  deadline: { ...dateString, required: true },
  priority: { type: String, enum: PRIORITY, default: "Medium" },
  difficulty: { type: String, enum: DIFFICULTY, default: "Medium" },
  estimatedMinutes: { type: Number, required: true, min: 5, max: 1440 },
  completed: { type: Boolean, default: false },
});

export const FocusSession = makeModel("FocusSession", {
  taskId: { type: String, default: null },
  subjectId: { type: String, default: null },
  durationMinutes: { type: Number, required: true, min: 1, max: 600 },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: Date.now },
});

export const Exam = makeModel("Exam", {
  subjectId: { type: String, default: null },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  date: { ...dateString, required: true },
  syllabus: { type: String, default: "", maxlength: 2000 },
});

export const Note = makeModel("Note", {
  subjectId: { type: String, default: null },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  content: { type: String, default: "", maxlength: 20000 },
});


const activitySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { ...dateString, required: true },
});
activitySchema.index({ user: 1, date: 1 }, { unique: true });
export const ActivityDay = mongoose.model("ActivityDay", activitySchema);

const challengeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  date: { ...dateString, required: true },
  status: { type: String, enum: ["pending", "completed", "skipped"], default: "pending" },
});
export const Challenge = mongoose.model("Challenge", challengeSchema);

const doubtSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  entries: { type: [mongoose.Schema.Types.Mixed], default: [] },
});
export const DoubtHistory = mongoose.model("DoubtHistory", doubtSchema);
