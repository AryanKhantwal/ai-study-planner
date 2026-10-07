import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ListChecks,
  CheckCircle2,
  Clock3,
  Flame,
  Sparkles,
  Plus,
  Timer,
  MessageCircleQuestion,
  ArrowRight,
  CalendarClock,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import StatCard from "../components/ui/StatCard";
import EmptyState from "../components/ui/EmptyState";
import { getSubjects, getTasks, getProfile, computeStreak } from "../utils/storage";
import { generateDailyPlan } from "../utils/planner";
import { formatDeadlineLabel } from "../utils/date";

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Burning the midnight oil";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
}

export default function Dashboard() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (!user) return;
    setSubjects(getSubjects(user.id));
    setTasks(getTasks(user.id));
    setProfile(getProfile(user.id));
  }, [user]);

  const subjectMap = useMemo(
    () => Object.fromEntries(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, pending, progress };
  }, [tasks]);

  const streak = useMemo(
    () => (user ? computeStreak(user.id) : { current: 0, longest: 0 }),
    // Recompute whenever tasks change too, since completing a task can extend today's streak.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, tasks]
  );

  const dailyHours = profile?.dailyHours || 3;
  const plan = useMemo(() => generateDailyPlan(tasks, dailyHours), [tasks, dailyHours]);

  const upcoming = useMemo(
    () =>
      tasks
        .filter((t) => !t.completed)
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        .slice(0, 5),
    [tasks]
  );

  const firstName = (user?.name || "there").split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-up">
        <div>
          <h2 className="font-display font-semibold text-2xl text-mist-100">
            {greeting()}, {firstName}
          </h2>
          <p className="text-sm text-mist-500 mt-1">
            {stats.pending > 0
              ? `You have ${stats.pending} task${stats.pending === 1 ? "" : "s"} pending. Let's make progress today.`
              : "You're all caught up. Add a task or explore your subjects."}
          </p>
        </div>
        <Link to="/planner" className="btn-primary shrink-0">
          <Sparkles size={16} /> Generate today's plan
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ListChecks} label="Total tasks" value={stats.total} accent="signal" />
        <StatCard icon={CheckCircle2} label="Completed" value={stats.completed} accent="good" />
        <StatCard icon={Clock3} label="Pending" value={stats.pending} accent="warn" />
        <StatCard
          icon={Flame}
          label="Study streak"
          value={`${streak.current}d`}
          sub={`Longest: ${streak.longest}d`}
          accent="violet"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Today's plan */}
        <div className="lg:col-span-2 surface p-5 sm:p-6 animate-fade-up">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-violet-400" />
              <h3 className="font-display font-semibold text-mist-100">Today's study plan</h3>
            </div>
            <span className="text-xs text-mist-500 font-mono">
              {Math.round(plan.usedMinutes)}m / {plan.budgetMinutes}m
            </span>
          </div>

          {plan.scheduled.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="No plan yet"
              description="Add a few tasks and generate a plan to see your prioritized study list here."
              action={
                <Link to="/tasks" className="btn-secondary">
                  <Plus size={15} /> Add a task
                </Link>
              }
            />
          ) : (
            <ul className="space-y-2.5">
              {plan.scheduled.map(({ task, reason }) => {
                const subject = subjectMap[task.subjectId];
                return (
                  <li
                    key={task.id}
                    className="flex items-start gap-3 rounded-lg border border-ink-600/60 bg-ink-900/50 px-3.5 py-3"
                  >
                    <span
                      className="h-2 w-2 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: subject?.color || "#6366F1" }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-mist-100 truncate">{task.title}</p>
                      <p className="text-xs text-mist-500 mt-0.5">
                        {subject?.name || "General"} · {task.estimatedMinutes}m ·{" "}
                        <span className="text-mist-300">{reason}</span>
                      </p>
                    </div>
                    <span className="badge bg-ink-700 text-mist-300 text-[11px] shrink-0">
                      {formatDeadlineLabel(task.deadline)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          <Link
            to="/planner"
            className="inline-flex items-center gap-1.5 text-sm text-signal-400 hover:text-signal-300 font-medium mt-4"
          >
            View full planner <ArrowRight size={14} />
          </Link>
        </div>

        {/* Side column: upcoming + quick actions */}
        <div className="space-y-6">
          <div className="surface p-5 sm:p-6 animate-fade-up">
            <div className="flex items-center gap-2 mb-4">
              <CalendarClock size={17} className="text-signal-400" />
              <h3 className="font-display font-semibold text-mist-100">Upcoming sessions</h3>
            </div>
            {upcoming.length === 0 ? (
              <p className="text-sm text-mist-500">Nothing on the horizon. Nice and clear.</p>
            ) : (
              <ul className="space-y-3">
                {upcoming.map((t) => {
                  const subject = subjectMap[t.subjectId];
                  return (
                    <li key={t.id} className="flex items-center gap-2.5 text-sm">
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: subject?.color || "#6366F1" }}
                      />
                      <span className="text-mist-300 truncate flex-1">{t.title}</span>
                      <span className="text-xs text-mist-600 shrink-0">
                        {formatDeadlineLabel(t.deadline)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="surface p-5 sm:p-6 animate-fade-up">
            <h3 className="font-display font-semibold text-mist-100 mb-4">Quick actions</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/tasks" className="btn-secondary justify-start">
                <Plus size={15} /> Add task
              </Link>
              <Link to="/focus" className="btn-secondary justify-start">
                <Timer size={15} /> Focus mode
              </Link>
              <Link to="/assistant" className="btn-secondary justify-start col-span-2">
                <MessageCircleQuestion size={15} /> Ask a doubt
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
