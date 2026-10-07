export const DIFFICULTIES = ["Easy", "Medium", "Hard"];

export const PRIORITIES = ["Low", "Medium", "High"];

// Numeric weights the AI planner uses — kept alongside the labels so every
// module that scores difficulty/priority reads from one source of truth.
export const DIFFICULTY_WEIGHT = { Easy: 1, Medium: 2, Hard: 3 };
export const PRIORITY_WEIGHT = { Low: 1, Medium: 2, High: 3 };

export const PREFERRED_STUDY_TIMES = [
  { value: "early_morning", label: "Early morning (5–8 AM)" },
  { value: "morning", label: "Morning (8–12 PM)" },
  { value: "afternoon", label: "Afternoon (12–5 PM)" },
  { value: "evening", label: "Evening (5–9 PM)" },
  { value: "night", label: "Night (9 PM–1 AM)" },
];

export const STUDY_GOALS = [
  { value: "exam_prep", label: "Ace upcoming exams" },
  { value: "consistency", label: "Build a daily study habit" },
  { value: "backlog", label: "Clear pending backlog" },
  { value: "deep_mastery", label: "Deeply master core subjects" },
  { value: "balance", label: "Balance studies with other commitments" },
];

export const COURSES = [
  "BCA",
  "B.Tech (CSE)",
  "B.Tech (Other)",
  "B.Sc (Computer Science)",
  "BBA",
  "B.Com",
  "MCA",
  "Class 12 (Science)",
  "Other",
];
