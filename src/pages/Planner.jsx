import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  RefreshCw,
  Clock,
  ListChecks,
  Info,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import EmptyState from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Loading";
import { PriorityBadge, DifficultyBadge } from "../components/ui/Badge";
import { getSubjects, getTasks, getProfile } from "../utils/storage";
import { generateDailyPlan } from "../utils/planner";
import { formatDeadlineLabel } from "../utils/date";

export default function Planner() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [hours, setHours] = useState(3);
  const [plan, setPlan] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [generatedAt, setGeneratedAt] = useState(null);

  useEffect(() => {
    if (!user) return;
    const s = getSubjects(user.id);
    const t = getTasks(user.id);
    const profile = getProfile(user.id);
    setSubjects(s);
    setTasks(t);
    setHours(profile?.dailyHours || 3);
  }, [user]);

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const pendingCount = tasks.filter((t) => !t.completed).length;

  function runGeneration() {
    setGenerating(true);
    // Small delay makes the "AI is planning" moment legible instead of an instant flash.
    setTimeout(() => {
      setPlan(generateDailyPlan(tasks, hours));
      setGeneratedAt(new Date());
      setGenerating(false);
    }, 550);
  }

  const hasPlan = !!plan;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-up">
        <div>
          <h2 className="font-display font-semibold text-xl text-mist-100 flex items-center gap-2">
            <Sparkles size={18} className="text-violet-400" /> AI Smart Study Planner
          </h2>
          <p className="text-sm text-mist-500 mt-1">
            {pendingCount} pending task{pendingCount === 1 ? "" : "s"} across {subjects.length} subject
            {subjects.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-mist-300 shrink-0">
            <Clock size={15} className="text-mist-600" />
            <input
              type="number"
              min="1"
              max="16"
              step="0.5"
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              className="input-field w-20 py-1.5 text-center"
            />
            hrs today
          </label>
          <button onClick={runGeneration} className="btn-primary shrink-0" disabled={generating || pendingCount === 0}>
            {generating ? (
              <Spinner size={16} />
            ) : hasPlan ? (
              <>
                <RefreshCw size={16} /> Regenerate plan
              </>
            ) : (
              <>
                <Sparkles size={16} /> Generate plan
              </>
            )}
          </button>
        </div>
      </div>

      {/* How it works */}
      <div className="surface p-4 flex items-start gap-3 animate-fade-up">
        <Info size={16} className="text-signal-400 mt-0.5 shrink-0" />
        <p className="text-xs text-mist-500 leading-relaxed">
          The planner scores every pending task on <span className="text-mist-300">priority</span>,{" "}
          <span className="text-mist-300">deadline urgency</span> and{" "}
          <span className="text-mist-300">subject difficulty</span>, then fills today's available hours
          with the highest-scoring tasks first. Completed tasks are skipped, and overdue tasks are
          automatically pulled to the top so nothing gets lost.
        </p>
      </div>

      {pendingCount === 0 ? (
        <div className="surface">
          <EmptyState
            icon={ListChecks}
            title="Nothing to plan yet"
            description="Add a few tasks first, then come back here to generate today's study plan."
            action={
              <Link to="/tasks" className="btn-primary">
                Go to tasks <ArrowRight size={15} />
              </Link>
            }
          />
        </div>
      ) : !hasPlan ? (
        <div className="surface">
          <EmptyState
            icon={Sparkles}
            title="Ready when you are"
            description="Set your available hours above and generate today's prioritized study plan."
            action={
              <button onClick={runGeneration} className="btn-primary">
                <Sparkles size={15} /> Generate plan
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-display font-semibold text-mist-100">Today's schedule</h3>
              <span className="text-xs text-mist-600 font-mono">
                {generatedAt?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>

            {plan.scheduled.map(({ task, reason, score }, i) => {
              const subject = subjectMap[task.subjectId];
              const overdue = formatDeadlineLabel(task.deadline).startsWith("Overdue");
              return (
                <div key={task.id} className="surface p-4 animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                  <div className="flex items-start gap-3">
                    <div className="h-7 w-7 rounded-full bg-signal-gradient-soft border border-signal-500/20 flex items-center justify-center text-xs font-mono text-signal-400 shrink-0">
                      {i + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-mist-100">{task.title}</p>
                        <span className="text-xs font-mono text-mist-600 shrink-0">
                          {task.estimatedMinutes}m
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-xs text-mist-500 flex items-center gap-1.5 mr-1">
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: subject?.color }}
                          />
                          {subject?.name}
                        </span>
                        <PriorityBadge level={task.priority} />
                        <DifficultyBadge level={task.difficulty} />
                        {overdue && (
                          <span className="badge bg-bad-500/15 text-bad-400 border border-bad-500/25">
                            <AlertTriangle size={11} /> Rescheduled — overdue
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-mist-500 mt-2 flex items-center gap-1.5">
                        <Sparkles size={11} className="text-violet-400 shrink-0" />
                        Why this order: <span className="text-mist-300">{reason}</span>
                        <span className="text-mist-700 font-mono">· score {score}</span>
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-6">
            <div className="surface p-5">
              <h3 className="font-display font-semibold text-mist-100 mb-4">Plan summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-mist-500">Tasks scheduled</span>
                  <span className="font-mono text-mist-100">{plan.scheduled.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-mist-500">Time planned</span>
                  <span className="font-mono text-mist-100">
                    {plan.usedMinutes}m / {plan.budgetMinutes}m
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-ink-600 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-signal-gradient"
                    style={{ width: `${Math.min(100, Math.round((plan.usedMinutes / plan.budgetMinutes) * 100))}%` }}
                  />
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-mist-500">Not scheduled today</span>
                  <span className="font-mono text-mist-100">{plan.overflow.length}</span>
                </div>
              </div>
            </div>

            {plan.overflow.length > 0 && (
              <div className="surface p-5">
                <h3 className="font-display font-semibold text-mist-100 mb-3 text-sm">
                  Didn't fit today
                </h3>
                <p className="text-xs text-mist-500 mb-3">
                  These will resurface automatically — likely tomorrow or once time frees up.
                </p>
                <ul className="space-y-2">
                  {plan.overflow.slice(0, 6).map(({ task }) => (
                    <li key={task.id} className="text-xs text-mist-500 flex items-center justify-between gap-2">
                      <span className="truncate">{task.title}</span>
                      <span className="text-mist-700 shrink-0">{formatDeadlineLabel(task.deadline)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
