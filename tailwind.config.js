/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Base surfaces - deep navy, not pure black (feels like a late-night study desk lamp glow)
        ink: {
          950: "#080B14",
          900: "#0C1120",
          800: "#131A2C",
          700: "#1B2338",
          600: "#252F48",
          500: "#374158",
        },
        // Text
        mist: {
          100: "#F1F4FA",
          300: "#C6CDDC",
          500: "#8B93A8",
          700: "#5B6478",
        },
        // Primary accent: indigo -> violet
        signal: {
          400: "#818CF8",
          500: "#6366F1",
          600: "#5457E5",
          700: "#4338CA",
        },
        violet: {
          400: "#A78BFA",
          500: "#8B5CF6",
          600: "#7C3AED",
        },
        // Secondary accent used sparingly for "live/AI" moments
        cyan: {
          400: "#22D3EE",
          500: "#06B6D4",
        },
        // Semantic states
        good: { 400: "#34D399", 500: "#10B981" },
        warn: { 400: "#FBBF24", 500: "#F59E0B" },
        bad: { 400: "#FB7185", 500: "#F43F5E" },
      },
      fontFamily: {
        display: ["Sora", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(99,102,241,0.15), 0 8px 30px -8px rgba(99,102,241,0.35)",
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 24px -12px rgba(0,0,0,0.6)",
      },
      backgroundImage: {
        "signal-gradient": "linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)",
        "signal-gradient-soft": "linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(139,92,246,0.15) 100%)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: 0, transform: "translateY(6px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 rgba(99,102,241,0.45)" },
          "100%": { boxShadow: "0 0 0 8px rgba(99,102,241,0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.35s ease-out both",
        "pulse-ring": "pulse-ring 1.6s cubic-bezier(0.4,0,0.6,1) infinite",
      },
    },
  },
  plugins: [],
};
