// Curated palette (not raw Tailwind defaults) so subject colors stay legible on the dark theme.
const SUBJECT_COLORS = [
  { name: "Indigo", value: "#6366F1" },
  { name: "Violet", value: "#8B5CF6" },
  { name: "Cyan", value: "#22D3EE" },
  { name: "Emerald", value: "#34D399" },
  { name: "Amber", value: "#FBBF24" },
  { name: "Rose", value: "#FB7185" },
  { name: "Sky", value: "#38BDF8" },
  { name: "Fuchsia", value: "#E879F9" },
];

export default SUBJECT_COLORS;

export function colorForIndex(index) {
  return SUBJECT_COLORS[index % SUBJECT_COLORS.length].value;
}
