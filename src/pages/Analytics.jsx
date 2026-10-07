import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Flame, CheckCircle2, Clock3, TrendingUp } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import StatCard from "../components/ui/StatCard";
import EmptyState from "../components/ui/EmptyState";
import { getSubjects, getTasks, getFocusSessions, computeStreak } from "../utils/storage";
import { toLocalISO } from "../utils/date";

const CHART_GRID = "#1B2338";
const CHART_TEXT = "#5B6478";

function TooltipCard({ active, payload, label, suffix = "" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-ink-800 border border-ink-600 rounded-lg px-3 py-2 text-xs shadow-card">
      <p className="text-mist-500 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-mist-100 font-mono">
          {p.value}
          {suffix}
        </p>
      ))}
    </div>
  );
}

export default function Analytics() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    if (!user) return;
    setSubjects(getSubjects(user.id));
    setTasks(getTasks(user.id));
    setSessions(getFocusSessions(user.id));
  }, [user]);

  const streak = useMemo(() => (user ? computeStreak(user.id) : { current: 0, longest: 0 }), [user]);

  const last7Days = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(toLocalISO(d));
    }
    return days;
  }, []);

  const dailyStudyData = useMemo(() => {
    const minutesByDay = Object.fromEntries(last7Days.map((d) => [d, 0]));
    for (const s of sessions) {
      const day = s.completedAt ? toLocalISO(new Date(s.completedAt)) : null;
      if (day in minutesByDay) minutesByDay[day] += s.durationMinutes;
    }
    return last7Days.map((d) => ({
      day: new Date(d).toLocaleDateString("en-US", { weekday: "short" }),
      minutes: minutesByDay[d],
    }));
  }, [sessions, last7Days]);

  const weeklyHours = useMemo(
    () => Math.round((dailyStudyData.reduce((sum, d) => sum + d.minutes, 0) / 60) * 10) / 10,
    [dailyStudyData]
  );

  const todayMinutes = dailyStudyData[dailyStudyData.length - 1]?.minutes || 0;

  const taskStats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    return {
      total,
      completed,
      pending: total - completed,
      pct: total === 0 ? 0 : Math.round((completed / total) * 100),
    };
  }, [tasks]);

  const completionPieData = [
    { name: "Completed", value: taskStats.completed },
    { name: "Pending", value: taskStats.pending },
  ];
  const PIE_COLORS = ["#8B5CF6", "#252F48"];

  const subjectProgress = useMemo(
    () =>
      subjects.map((s) => {
        const subjectTasks = tasks.filter((t) => t.subjectId === s.id);
        const done = subjectTasks.filter((t) => t.completed).length;
        return {
          name: s.name,
          color: s.color,
          pct: subjectTasks.length === 0 ? 0 : Math.round((done / subjectTasks.length) * 100),
          done,
          total: subjectTasks.length,
        };
      }),
    [subjects, tasks]
  );

  if (subjects.length === 0 && tasks.length === 0 && sessions.length === 0) {
    return (
      <div className="surface">
        <EmptyState
          icon={TrendingUp}
          title="No data yet"
          description="Complete a few tasks or focus sessions and your progress will show up here."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h2 className="font-display font-semibold text-xl text-mist-100">Progress &amp; Analytics</h2>
        <p className="text-sm text-mist-500 mt-1">A week-in-review of how your studying is actually going.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Clock3} label="Today's study time" value={`${todayMinutes}m`} accent="signal" />
        <StatCard icon={TrendingUp} label="This week" value={`${weeklyHours}h`} accent="violet" />
        <StatCard icon={CheckCircle2} label="Completion rate" value={`${taskStats.pct}%`} accent="good" />
        <StatCard
          icon={Flame}
          label="Study streak"
          value={`${streak.current}d`}
          sub={`Longest: ${streak.longest}d`}
          accent="warn"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Weekly study time bar chart */}
        <div className="lg:col-span-2 surface p-5 sm:p-6">
          <h3 className="font-display font-semibold text-mist-100 mb-4">Daily study time (last 7 days)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={dailyStudyData} barCategoryGap="28%">
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} vertical={false} />
              <XAxis dataKey="day" stroke={CHART_TEXT} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke={CHART_TEXT} fontSize={12} tickLine={false} axisLine={false} width={32} />
              <Tooltip content={<TooltipCard suffix=" min" />} cursor={{ fill: "rgba(99,102,241,0.08)" }} />
              <Bar dataKey="minutes" fill="#6366F1" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Completion pie chart */}
        <div className="surface p-5 sm:p-6 flex flex-col">
          <h3 className="font-display font-semibold text-mist-100 mb-2">Task completion</h3>
          {taskStats.total === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-mist-500">
              No tasks yet
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={completionPieData}
                    dataKey="value"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {completionPieData.map((entry, i) => (
                      <Cell key={entry.name} fill={PIE_COLORS[i]} />
                    ))}
                  </Pie>
                  <Tooltip content={<TooltipCard />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-5 -mt-2">
                <span className="flex items-center gap-1.5 text-xs text-mist-500">
                  <span className="h-2 w-2 rounded-full bg-violet-500" /> Completed ({taskStats.completed})
                </span>
                <span className="flex items-center gap-1.5 text-xs text-mist-500">
                  <span className="h-2 w-2 rounded-full bg-ink-600" /> Pending ({taskStats.pending})
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Subject-wise progress */}
      <div className="surface p-5 sm:p-6">
        <h3 className="font-display font-semibold text-mist-100 mb-4">Subject-wise progress</h3>
        {subjectProgress.length === 0 ? (
          <p className="text-sm text-mist-500">Add subjects to see progress broken down here.</p>
        ) : (
          <div className="space-y-4">
            {subjectProgress.map((s) => (
              <div key={s.name}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="flex items-center gap-2 text-mist-300">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.name}
                  </span>
                  <span className="text-xs text-mist-500 font-mono">
                    {s.done}/{s.total} · {s.pct}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-ink-600 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
