import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  ListChecks,
  Sparkles,
  Timer,
  MessageCircleQuestion,
  BarChart3,
  Flame,
  CalendarClock,
  CalendarDays,
  StickyNote,
  Brain,
  Settings,
  GraduationCap,
  X,
} from "lucide-react";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/subjects", label: "Subjects", icon: BookOpen },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/planner", label: "AI Planner", icon: Sparkles },
  { to: "/focus", label: "Focus Mode", icon: Timer },
  { to: "/assistant", label: "AI Tutor", icon: MessageCircleQuestion },
  { to: "/exams", label: "Exams", icon: CalendarClock },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/notes", label: "Notes", icon: StickyNote },
  { to: "/quiz", label: "AI Quiz", icon: Brain },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/activities", label: "Activities", icon: Flame },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Mobile scrim */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 h-svh w-72 shrink-0 z-50 lg:z-0
        bg-ink-900/95 lg:bg-ink-900/60 border-r border-ink-700/80 backdrop-blur-xl
        flex flex-col transition-transform duration-300 ease-out
        ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-ink-700/80">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-signal-gradient flex items-center justify-center shrink-0">
              <GraduationCap size={18} className="text-white" strokeWidth={2.25} />
            </div>
            <span className="font-display font-semibold text-mist-100 tracking-tight">
              Study<span className="text-signal-400">AI</span>
            </span>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-mist-500 hover:text-mist-100 p-1"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150
                ${
                  isActive
                    ? "bg-signal-gradient-soft text-mist-100 border border-signal-500/30"
                    : "text-mist-500 hover:text-mist-100 hover:bg-ink-700/60 border border-transparent"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={18}
                    strokeWidth={2}
                    className={isActive ? "text-signal-400" : "text-mist-700 group-hover:text-mist-300"}
                  />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-ink-700/80">
          <div className="surface p-3 flex items-start gap-2.5">
            <Sparkles size={16} className="text-violet-400 mt-0.5 shrink-0" />
            <p className="text-xs text-mist-500 leading-relaxed">
              Your plan updates itself as deadlines get closer.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
