const DIFFICULTY_STYLES = {
  Easy: "bg-good-500/15 text-good-400 border-good-500/20",
  Medium: "bg-warn-500/15 text-warn-400 border-warn-500/20",
  Hard: "bg-bad-500/15 text-bad-400 border-bad-500/20",
};

const PRIORITY_STYLES = {
  Low: "bg-ink-600 text-mist-300 border-ink-500",
  Medium: "bg-signal-500/15 text-signal-400 border-signal-500/25",
  High: "bg-bad-500/15 text-bad-400 border-bad-500/25",
};

export function DifficultyBadge({ level }) {
  return (
    <span className={`badge border ${DIFFICULTY_STYLES[level] || DIFFICULTY_STYLES.Medium}`}>
      {level}
    </span>
  );
}

export function PriorityBadge({ level }) {
  return (
    <span className={`badge border ${PRIORITY_STYLES[level] || PRIORITY_STYLES.Medium}`}>
      {level} priority
    </span>
  );
}
