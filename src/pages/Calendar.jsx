import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ListChecks, CalendarClock } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getSubjects, getTasks, getExams } from "../utils/storage";
import { toLocalISO, todayISO } from "../utils/date";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function Calendar() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [exams, setExams] = useState([]);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState(todayISO());

  useEffect(() => {
    setSubjects(getSubjects());
    setTasks(getTasks());
    setExams(getExams());
  }, [user]);

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  // date -> { tasks: [], exams: [] }
  const byDate = useMemo(() => {
    const map = {};
    for (const t of tasks) (map[t.deadline] ||= { tasks: [], exams: [] }).tasks.push(t);
    for (const e of exams) (map[e.date] ||= { tasks: [], exams: [] }).exams.push(e);
    return map;
  }, [tasks, exams]);

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7; // Monday-first grid
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const list = Array(lead).fill(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(toLocalISO(new Date(month.getFullYear(), month.getMonth(), d)));
    return list;
  }, [month]);

  const today = todayISO();
  const selectedItems = byDate[selected] || { tasks: [], exams: [] };

  function shift(delta) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between animate-fade-up">
        <div>
          <h2 className="font-display font-semibold text-xl text-mist-100">Calendar</h2>
          <p className="text-sm text-mist-500 mt-1">Task deadlines and exams in one place.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => shift(-1)} className="btn-secondary px-2.5" aria-label="Previous month"><ChevronLeft size={16} /></button>
          <span className="font-display font-semibold text-mist-100 w-40 text-center">
            {month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </span>
          <button onClick={() => shift(1)} className="btn-secondary px-2.5" aria-label="Next month"><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-5">
        <div className="surface p-4">
          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((d) => (
              <div key={d} className="text-center text-xs text-mist-600 py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((date, i) => {
              if (!date) return <div key={`blank-${i}`} />;
              const info = byDate[date];
              const isSelected = date === selected;
              return (
                <button
                  key={date}
                  onClick={() => setSelected(date)}
                  className={`aspect-square rounded-lg border p-1.5 flex flex-col items-start justify-between text-left transition-colors ${
                    isSelected ? "border-signal-500/60 bg-signal-gradient-soft" : "border-ink-700 hover:border-ink-500"
                  }`}
                  aria-label={date}
                >
                  <span className={`text-xs font-mono ${date === today ? "text-signal-400 font-semibold" : "text-mist-300"}`}>
                    {Number(date.slice(8))}
                  </span>
                  <span className="flex gap-0.5 flex-wrap">
                    {info?.exams.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-bad-400" />}
                    {info?.tasks.slice(0, 3).map((t) => (
                      <span key={t.id} className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: subjectMap[t.subjectId]?.color || "#94a3b8", opacity: t.completed ? 0.35 : 1 }} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-mist-600 mt-3 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-bad-400" /> Exam
            <span className="h-2 w-2 rounded-full bg-mist-500 ml-3" /> Task deadline (subject colour)
          </p>
        </div>

        <div className="surface p-5 space-y-4 h-fit">
          <h3 className="font-display font-semibold text-mist-100">
            {new Date(selected + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
          </h3>
          {selectedItems.exams.length === 0 && selectedItems.tasks.length === 0 && (
            <p className="text-sm text-mist-500">Nothing due this day.</p>
          )}
          {selectedItems.exams.map((e) => (
            <div key={e.id} className="flex items-start gap-2.5">
              <CalendarClock size={16} className="text-bad-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm text-mist-100">{e.title}</p>
                <p className="text-xs text-mist-500">{subjectMap[e.subjectId]?.name || "Exam"}</p>
              </div>
            </div>
          ))}
          {selectedItems.tasks.map((t) => (
            <div key={t.id} className="flex items-start gap-2.5">
              <ListChecks size={16} className="text-signal-400 mt-0.5 shrink-0" />
              <div>
                <p className={`text-sm ${t.completed ? "text-mist-600 line-through" : "text-mist-100"}`}>{t.title}</p>
                <p className="text-xs text-mist-500">{subjectMap[t.subjectId]?.name} · {t.priority} priority</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
