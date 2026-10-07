const CHALLENGES = [
  { title: "Two-task sprint", description: "Complete any 2 pending tasks before the day ends." },
  { title: "Focused 25", description: "Run one 25-minute focus session, start to finish, no phone." },
  { title: "Hard subject check-in", description: "Spend 15 minutes reviewing your toughest subject." },
  { title: "Clear the oldest task", description: "Finish the task that's been sitting longest on your list." },
  { title: "Doubt-free day", description: "Ask the Academic AI Tutor one question you've been putting off." },
  { title: "Plan tomorrow", description: "Generate tomorrow's study plan before you sleep tonight." },
  { title: "Deep work block", description: "Complete two back-to-back focus sessions on the same subject." },
];

/** Deterministic per-day pick so the challenge doesn't change on refresh. */
export function getTodayChallenge() {
  const dayIndex = Math.floor(Date.now() / 86400000);
  return CHALLENGES[dayIndex % CHALLENGES.length];
}

export default CHALLENGES;
