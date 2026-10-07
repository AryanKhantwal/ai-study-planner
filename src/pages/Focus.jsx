import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  CheckCircle2,
  Timer as TimerIcon,
  ListChecks,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import EmptyState from "../components/ui/EmptyState";
import { getSubjects, getTasks, logFocusSession, toggleTaskCompletion } from "../utils/storage";

const DURATION_PRESETS = [5, 15, 25, 45, 60];
const RADIUS = 90;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function Focus() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(5 * 60);
  const [status, setStatus] = useState("idle"); // idle | running | paused | completed
  const [markTaskDone, setMarkTaskDone] = useState(true);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    const s = getSubjects(user.id);
    const t = getTasks(user.id).filter((task) => !task.completed);
    setSubjects(s);
    setTasks(t);
    if (t.length > 0) setSelectedTaskId(t[0].id);
  }, [user]);

  useEffect(() => {
    if (status === "running") {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            clearInterval(intervalRef.current);
            setStatus("completed");
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [status]);

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;
  const selectedSubject = selectedTask ? subjectMap[selectedTask.subjectId] : null;

  function applyDuration(minutes) {
    setDurationMinutes(minutes);
    setSecondsLeft(minutes * 60);
    setStatus("idle");
  }

  function handleStart() {
    setStatus("running");
  }

  function handlePause() {
    setStatus("paused");
  }

  function handleResume() {
    setStatus("running");
  }

  function handleReset() {
    clearInterval(intervalRef.current);
    setSecondsLeft(durationMinutes * 60);
    setStatus("idle");
  }

  function handleSkip() {
    clearInterval(intervalRef.current);
    logSession(false);
    setSecondsLeft(durationMinutes * 60);
    setStatus("idle");
  }

  function handleMarkCompleted() {
    clearInterval(intervalRef.current);
    logSession(true);
    if (markTaskDone && selectedTask) {
      toggleTaskCompletion(user.id, selectedTask.id);
      setTasks((prev) => prev.filter((t) => t.id !== selectedTask.id));
    }
    setSecondsLeft(durationMinutes * 60);
    setStatus("idle");
  }

  function logSession(completed) {
    if (!user) return;
    const elapsedMinutes = Math.max(1, durationMinutes - Math.floor(secondsLeft / 60));
    logFocusSession(user.id, {
      taskId: selectedTask?.id || null,
      subjectId: selectedTask?.subjectId || null,
      durationMinutes: completed ? durationMinutes : elapsedMinutes,
      completed,
    });
  }

  const totalSeconds = durationMinutes * 60;
  const progress = totalSeconds === 0 ? 0 : (totalSeconds - secondsLeft) / totalSeconds;
  const dashoffset = CIRCUMFERENCE * (1 - progress);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  if (subjects.length === 0) {
    return (
      <div className="surface">
        <EmptyState
          icon={ListChecks}
          title="Nothing to focus on yet"
          description="Add a subject and a task, then come back to start a distraction-free session."
          action={
            <Link to="/subjects" className="btn-primary">
              Go to subjects
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center animate-fade-up">
        <h2 className="font-display font-semibold text-xl text-mist-100 flex items-center justify-center gap-2">
          <TimerIcon size={18} className="text-signal-400" /> Focus Mode
        </h2>
        <p className="text-sm text-mist-500 mt-1">One task, one timer, zero distractions.</p>
      </div>

      {/* Task selector */}
      <div className="surface p-4 animate-fade-up">
        <label className="label-field" htmlFor="focus-task">
          Current task
        </label>
        <select
          id="focus-task"
          className="input-field"
          value={selectedTaskId}
          onChange={(e) => setSelectedTaskId(e.target.value)}
          disabled={status !== "idle"}
        >
          {tasks.length === 0 && <option value="">No pending tasks — freeform session</option>}
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title} — {subjectMap[t.subjectId]?.name}
            </option>
          ))}
        </select>
        {selectedSubject && (
          <div className="flex items-center gap-2 mt-2.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: selectedSubject.color }} />
            <span className="text-xs text-mist-500">{selectedSubject.name}</span>
          </div>
        )}
      </div>

      {/* Timer */}
      <div className="surface p-8 sm:p-10 flex flex-col items-center animate-fade-up">
        <div className="relative h-56 w-56">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="#1B2338" strokeWidth="12" />
            <circle
              cx="100"
              cy="100"
              r={RADIUS}
              fill="none"
              stroke="url(#focusGradient)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashoffset}
              className="transition-all duration-1000 ease-linear"
            />
            <defs>
              <linearGradient id="focusGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-4xl font-semibold text-mist-100 tabular-nums">
              {mm}:{ss}
            </span>
            <span className="text-xs text-mist-500 mt-1 capitalize">{status}</span>
          </div>
        </div>

        {/* Duration presets */}
        {status === "idle" && (
          <div className="flex flex-wrap justify-center gap-2 mt-7">
            {DURATION_PRESETS.map((m) => (
              <button
                key={m}
                onClick={() => applyDuration(m)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  durationMinutes === m
                    ? "border-signal-500/60 bg-signal-gradient-soft text-mist-100"
                    : "border-ink-600 text-mist-500 hover:border-ink-500"
                }`}
              >
                {m}m
              </button>
            ))}
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="1"
                max="180"
                value={durationMinutes}
                onChange={(e) => applyDuration(Math.max(1, Number(e.target.value)))}
                className="input-field w-16 py-1.5 text-center text-xs"
                aria-label="Custom duration in minutes"
              />
              <span className="text-xs text-mist-600">min</span>
            </div>
          </div>
        )}

        {status === "completed" && (
          <div className="mt-7 text-center">
            <p className="text-good-400 font-medium flex items-center justify-center gap-1.5">
              <CheckCircle2 size={16} /> Session complete!
            </p>
            {selectedTask && (
              <label className="flex items-center justify-center gap-2 text-xs text-mist-500 mt-2">
                <input
                  type="checkbox"
                  checked={markTaskDone}
                  onChange={(e) => setMarkTaskDone(e.target.checked)}
                  className="accent-signal-500"
                />
                Mark "{selectedTask.title}" as completed too
              </label>
            )}
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-3 mt-8">
          {status === "idle" && (
            <button onClick={handleStart} className="btn-primary px-6">
              <Play size={16} /> Start
            </button>
          )}
          {status === "running" && (
            <>
              <button onClick={handlePause} className="btn-secondary px-5">
                <Pause size={16} /> Pause
              </button>
              <button onClick={handleSkip} className="btn-ghost">
                <SkipForward size={16} /> Skip
              </button>
            </>
          )}
          {status === "paused" && (
            <>
              <button onClick={handleResume} className="btn-primary px-5">
                <Play size={16} /> Resume
              </button>
              <button onClick={handleReset} className="btn-ghost">
                <RotateCcw size={16} /> Reset
              </button>
              <button onClick={handleSkip} className="btn-ghost">
                <SkipForward size={16} /> Skip
              </button>
            </>
          )}
          {status === "completed" && (
            <button onClick={handleMarkCompleted} className="btn-primary px-6">
              <CheckCircle2 size={16} /> Log session &amp; reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
