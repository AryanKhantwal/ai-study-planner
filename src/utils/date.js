/** Formats a Date as YYYY-MM-DD in the user's own timezone (toISOString would use UTC). */
export function toLocalISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return toLocalISO();
}

export function daysUntil(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

export function formatShortDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDeadlineLabel(dateStr) {
  const diff = daysUntil(dateStr);
  if (diff < 0) return `Overdue by ${Math.abs(diff)}d`;
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  if (diff <= 7) return `Due in ${diff}d`;
  return `Due ${formatShortDate(dateStr)}`;
}

export function isoDateDaysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toLocalISO(d);
}

/** Monday of the current week (local time) as YYYY-MM-DD. */
export function startOfWeekISO(date = new Date()) {
  const d = new Date(date);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - offset);
  return toLocalISO(d);
}
