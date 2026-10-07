import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ListChecks, Pencil, Trash2, Check, BookOpen } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import FormField from "../components/ui/FormField";
import { DifficultyBadge, PriorityBadge } from "../components/ui/Badge";
import { DIFFICULTIES, PRIORITIES } from "../data/constants";
import { formatDeadlineLabel, isoDateDaysFromNow, todayISO } from "../utils/date";
import {
  getSubjects,
  getTasks,
  addTask,
  updateTask,
  deleteTask,
  toggleTaskCompletion,
} from "../utils/storage";

function makeEmptyForm(subjects) {
  return {
    title: "",
    subjectId: subjects[0]?.id || "",
    deadline: isoDateDaysFromNow(3),
    priority: "Medium",
    difficulty: subjects[0]?.difficulty || "Medium",
    estimatedMinutes: 45,
  };
}

const FILTERS = ["All", "Pending", "Completed"];

export default function Tasks() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(makeEmptyForm([]));
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [statusFilter, setStatusFilter] = useState("All");
  const [subjectFilter, setSubjectFilter] = useState("All");

  function refresh() {
    if (!user) return;
    setSubjects(getSubjects(user.id));
    setTasks(getTasks(user.id));
  }

  useEffect(refresh, [user]);

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => {
        if (statusFilter === "Pending") return !t.completed;
        if (statusFilter === "Completed") return t.completed;
        return true;
      })
      .filter((t) => subjectFilter === "All" || t.subjectId === subjectFilter)
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return new Date(a.deadline) - new Date(b.deadline);
      });
  }, [tasks, statusFilter, subjectFilter]);

  function openAddModal() {
    setEditingId(null);
    setForm(makeEmptyForm(subjects));
    setErrors({});
    setModalOpen(true);
  }

  function openEditModal(task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      subjectId: task.subjectId,
      deadline: task.deadline,
      priority: task.priority,
      difficulty: task.difficulty,
      estimatedMinutes: task.estimatedMinutes,
    });
    setErrors({});
    setModalOpen(true);
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = "Give the task a title.";
    if (!form.subjectId) e.subjectId = "Select a subject.";
    if (!form.deadline) e.deadline = "Pick a deadline.";
    if (!form.estimatedMinutes || form.estimatedMinutes < 5) {
      e.estimatedMinutes = "Estimate at least 5 minutes.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSave(e) {
    e.preventDefault();
    if (!validate()) return;
    const payload = { ...form, estimatedMinutes: Number(form.estimatedMinutes) };
    if (editingId) {
      updateTask(user.id, editingId, payload);
    } else {
      addTask(user.id, payload);
    }
    setModalOpen(false);
    refresh();
  }

  function handleDelete() {
    if (!deleteTarget) return;
    deleteTask(user.id, deleteTarget.id);
    refresh();
  }

  function handleToggle(id) {
    toggleTaskCompletion(user.id, id);
    refresh();
  }

  if (subjects.length === 0) {
    return (
      <div className="surface">
        <EmptyState
          icon={BookOpen}
          title="Add a subject first"
          description="Tasks belong to a subject, so create at least one subject before adding tasks."
          action={
            <Link to="/subjects" className="btn-primary">
              <Plus size={15} /> Go to subjects
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-up">
        <div>
          <h2 className="font-display font-semibold text-xl text-mist-100">Tasks</h2>
          <p className="text-sm text-mist-500 mt-1">
            {tasks.filter((t) => !t.completed).length} pending · {tasks.filter((t) => t.completed).length} completed
          </p>
        </div>
        <button onClick={openAddModal} className="btn-primary shrink-0">
          <Plus size={16} /> Add task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 animate-fade-up">
        <div className="flex gap-1 surface p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                statusFilter === f ? "bg-signal-gradient text-white" : "text-mist-500 hover:text-mist-100"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="input-field w-auto py-1.5 text-xs"
        >
          <option value="All">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={ListChecks}
            title="No tasks here"
            description="Try a different filter, or add a new task to get started."
          />
        </div>
      ) : (
        <ul className="space-y-2.5">
          {filteredTasks.map((t) => {
            const subject = subjectMap[t.subjectId];
            return (
              <li
                key={t.id}
                className={`surface flex items-start sm:items-center gap-3 sm:gap-4 p-4 flex-col sm:flex-row ${
                  t.completed ? "opacity-60" : ""
                }`}
              >
                <button
                  onClick={() => handleToggle(t.id)}
                  className={`h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                    t.completed
                      ? "bg-good-500 border-good-500 text-ink-950"
                      : "border-ink-500 hover:border-signal-400"
                  }`}
                  aria-label={t.completed ? "Mark incomplete" : "Mark complete"}
                >
                  {t.completed && <Check size={14} strokeWidth={3} />}
                </button>

                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium text-mist-100 ${t.completed ? "line-through" : ""}`}>
                    {t.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
                    <span className="text-xs text-mist-500 flex items-center gap-1.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: subject?.color }}
                      />
                      {subject?.name}
                    </span>
                    <PriorityBadge level={t.priority} />
                    <DifficultyBadge level={t.difficulty} />
                    <span className="text-xs text-mist-600 font-mono">{t.estimatedMinutes}m</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <span
                    className={`badge text-[11px] ${
                      !t.completed && formatDeadlineLabel(t.deadline).startsWith("Overdue")
                        ? "bg-bad-500/15 text-bad-400"
                        : "bg-ink-700 text-mist-300"
                    }`}
                  >
                    {formatDeadlineLabel(t.deadline)}
                  </span>
                  <button
                    onClick={() => openEditModal(t)}
                    className="text-mist-600 hover:text-mist-100 p-1.5 rounded-md hover:bg-ink-700"
                    aria-label={`Edit ${t.title}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(t)}
                    className="text-mist-600 hover:text-bad-400 p-1.5 rounded-md hover:bg-bad-500/10"
                    aria-label={`Delete ${t.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit task" : "Add task"}>
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <FormField
            id="task-title"
            label="Task title"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            error={errors.title}
            placeholder="e.g. Revise Unit 3 notes"
            autoFocus
          />

          <div>
            <label className="label-field" htmlFor="task-subject">
              Subject
            </label>
            <select
              id="task-subject"
              className="input-field"
              value={form.subjectId}
              onChange={(e) => {
                const subject = subjects.find((s) => s.id === e.target.value);
                setForm((f) => ({
                  ...f,
                  subjectId: e.target.value,
                  difficulty: subject?.difficulty || f.difficulty,
                }));
              }}
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {errors.subjectId && <p className="text-xs text-bad-400 mt-1.5">{errors.subjectId}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              id="task-deadline"
              type="date"
              label="Deadline"
              min={todayISO()}
              value={form.deadline}
              onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
              error={errors.deadline}
            />
            <FormField
              id="task-duration"
              type="number"
              label="Est. duration (min)"
              min="5"
              step="5"
              value={form.estimatedMinutes}
              onChange={(e) => setForm((f) => ({ ...f, estimatedMinutes: e.target.value }))}
              error={errors.estimatedMinutes}
            />
          </div>

          <div>
            <label className="label-field">Priority</label>
            <div className="flex gap-2">
              {PRIORITIES.map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setForm((f) => ({ ...f, priority: p }))}
                  className={`flex-1 rounded-lg border py-2 text-sm font-medium transition-colors ${
                    form.priority === p
                      ? "border-signal-500/60 bg-signal-gradient-soft text-mist-100"
                      : "border-ink-600 text-mist-500 hover:border-ink-500"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label-field">Difficulty</label>
            <div className="flex gap-2">
              {DIFFICULTIES.map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setForm((f) => ({ ...f, difficulty: d }))}
                  className={`flex-1 rounded-lg border py-2 text-sm font-medium transition-colors ${
                    form.difficulty === d
                      ? "border-signal-500/60 bg-signal-gradient-soft text-mist-100"
                      : "border-ink-600 text-mist-500 hover:border-ink-500"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1">
              {editingId ? "Save changes" : "Add task"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete "${deleteTarget?.title}"?`}
        description="This can't be undone."
      />
    </div>
  );
}
