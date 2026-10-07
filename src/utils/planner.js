import { DIFFICULTY_WEIGHT, PRIORITY_WEIGHT } from "../data/constants";
import { daysUntil, formatDeadlineLabel } from "./date";

// Tunable weights: how much each factor contributes to a task's urgency score.
const WEIGHTS = { priority: 3, difficulty: 2, deadline: 2.5 };

function urgencyFromDeadline(dateStr) {
  const diff = daysUntil(dateStr);
  if (diff < 0) return 10; // overdue — maximum urgency
  if (diff > 10) return 0.5; // far out — barely factors in yet
  return Math.max(0, 10 - diff); // closer deadline -> higher score, caps at 10 (today)
}

/**
 * Computes a 0–~40 priority score for a single task plus a human-readable
 * explanation of what drove that score. Exported so Dashboard, Tasks and
 * Planner all reason about priority identically.
 */
export function scoreTask(task) {
  const priorityPart = (PRIORITY_WEIGHT[task.priority] || 1) * WEIGHTS.priority;
  const difficultyPart = (DIFFICULTY_WEIGHT[task.difficulty] || 1) * WEIGHTS.difficulty;
  const urgency = urgencyFromDeadline(task.deadline);
  const deadlinePart = urgency * WEIGHTS.deadline;
  const score = priorityPart + difficultyPart + deadlinePart;

  const reasons = [];
  if (task.priority === "High") reasons.push("high priority");
  const diff = daysUntil(task.deadline);
  if (diff < 0) reasons.push("overdue");
  else if (diff <= 2) reasons.push("deadline is close");
  if (task.difficulty === "Hard") reasons.push("difficult subject needs more time");
  if (reasons.length === 0) {
    if (task.priority === "Medium") reasons.push("medium priority");
    if (diff <= 7) reasons.push(formatDeadlineLabel(task.deadline).toLowerCase());
  }

  return {
    score: Math.round(score * 10) / 10,
    reason: reasons.length ? capitalize(reasons.join(", ")) : "Scheduled to keep steady progress",
  };
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Builds a single day's study schedule from the pending task pool, greedily
 * filling the student's available time budget with the highest-scoring
 * tasks first. Completed tasks are excluded; overdue tasks are treated as
 * automatically-rescheduled (they simply resurface with max urgency).
 */
export function generateDailyPlan(tasks, dailyHours = 3) {
  const budgetMinutes = Math.round(dailyHours * 60);

  const ranked = tasks
    .filter((t) => !t.completed)
    .map((t) => ({ task: t, ...scoreTask(t) }))
    .sort((a, b) => b.score - a.score);

  const scheduled = [];
  let used = 0;
  for (const entry of ranked) {
    const duration = entry.task.estimatedMinutes || 30;
    if (used + duration > budgetMinutes && scheduled.length > 0) continue;
    scheduled.push(entry);
    used += duration;
    if (used >= budgetMinutes) break;
  }

  const overflow = ranked.filter((r) => !scheduled.includes(r));

  return {
    scheduled,
    overflow,
    usedMinutes: used,
    budgetMinutes,
  };
}
