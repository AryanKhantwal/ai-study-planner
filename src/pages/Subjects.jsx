import { useEffect, useMemo, useState } from "react";
import { Plus, BookOpen, Pencil, Trash2, ListChecks } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import { DifficultyBadge } from "../components/ui/Badge";
import FormField from "../components/ui/FormField";
import SUBJECT_COLORS, { colorForIndex } from "../data/subjectColors";
import { DIFFICULTIES } from "../data/constants";
import { getSubjects, getTasks, getFocusSessions, addSubject, updateSubject, deleteSubject } from "../utils/storage";
import { startOfWeekISO, toLocalISO } from "../utils/date";

const emptyForm = { name: "", difficulty: "Medium", color: SUBJECT_COLORS[0].value, weeklyGoalHours: 0 };

export default function Subjects() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  function refresh() {
    if (!user) return;
    setSubjects(getSubjects(user.id));
    setTasks(getTasks(user.id));
  }

  useEffect(refresh, [user]);

  const taskCountBySubject = useMemo(() => {
    const map = {};
    for (const t of tasks) {
      if (!map[t.subjectId]) map[t.subjectId] = { total: 0, completed: 0 };
      map[t.subjectId].total += 1;
      if (t.completed) map[t.subjectId].completed += 1;
    }
    return map;
  }, [tasks]);

  // Minutes studied this week (Monday to now) per subject, from completed focus sessions.
  const weekMinutes = useMemo(() => {
    const weekStart = startOfWeekISO();
    const map = {};
    for (const f of getFocusSessions()) {
      if (!f.subjectId || !f.completedAt) continue;
      if (toLocalISO(new Date(f.completedAt)) >= weekStart) {
        map[f.subjectId] = (map[f.subjectId] || 0) + (f.durationMinutes || 0);
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjects]);

  function openAddModal() {
    setEditingId(null);
    setForm({ ...emptyForm, color: colorForIndex(subjects.length) });
    setError("");
    setModalOpen(true);
  }

  function openEditModal(subject) {
    setEditingId(subject.id);
    setForm({
      name: subject.name,
      difficulty: subject.difficulty,
      color: subject.color,
      weeklyGoalHours: subject.weeklyGoalHours || 0,
    });
    setError("");
    setModalOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    const trimmed = form.name.trim();
    if (!trimmed) {
      setError("Subject name is required.");
      return;
    }
    const duplicate = subjects.some(
      (s) => s.name.toLowerCase() === trimmed.toLowerCase() && s.id !== editingId
    );
    if (duplicate) {
      setError("You already have a subject with this name.");
      return;
    }

    if (editingId) {
      updateSubject(user.id, editingId, { ...form, name: trimmed });
    } else {
      addSubject(user.id, { ...form, name: trimmed });
    }
    setModalOpen(false);
    refresh();
  }

  function handleDelete() {
    if (!deleteTarget) return;
    deleteSubject(user.id, deleteTarget.id);
    refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between animate-fade-up">
        <div>
          <h2 className="font-display font-semibold text-xl text-mist-100">Your subjects</h2>
          <p className="text-sm text-mist-500 mt-1">
            {subjects.length} subject{subjects.length === 1 ? "" : "s"} tracked
          </p>
        </div>
        <button onClick={openAddModal} className="btn-primary">
          <Plus size={16} /> Add subject
        </button>
      </div>

      {subjects.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={BookOpen}
            title="No subjects yet"
            description="Add your first subject to start organizing tasks and generating study plans."
            action={
              <button onClick={openAddModal} className="btn-primary">
                <Plus size={15} /> Add subject
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((s) => {
            const counts = taskCountBySubject[s.id] || { total: 0, completed: 0 };
            const progress = counts.total === 0 ? 0 : Math.round((counts.completed / counts.total) * 100);
            return (
              <div key={s.id} className="surface surface-hover p-5 animate-fade-up">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <h3 className="font-display font-semibold text-mist-100 truncate">{s.name}</h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEditModal(s)}
                      className="text-mist-600 hover:text-mist-100 p-1.5 rounded-md hover:bg-ink-700"
                      aria-label={`Edit ${s.name}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(s)}
                      className="text-mist-600 hover:text-bad-400 p-1.5 rounded-md hover:bg-bad-500/10"
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-3">
                  <DifficultyBadge level={s.difficulty} />
                </div>

                {s.weeklyGoalHours > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-mist-500 mb-1.5">
                      <span>This week</span>
                      <span className="font-mono">
                        {((weekMinutes[s.id] || 0) / 60).toFixed(1)} / {s.weeklyGoalHours}h
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-ink-600 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, ((weekMinutes[s.id] || 0) / 60 / s.weeklyGoalHours) * 100)}%`,
                          backgroundColor: s.color,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-mist-500 mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <ListChecks size={12} /> {counts.completed}/{counts.total} tasks
                    </span>
                    <span className="font-mono">{progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-ink-600 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${progress}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit subject" : "Add subject"}>
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <FormField
            id="subject-name"
            label="Subject name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={error}
            placeholder="e.g. Operating Systems"
            autoFocus
          />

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

          <FormField
            id="subject-goal"
            type="number"
            min="0"
            max="100"
            step="0.5"
            label="Weekly study goal (hours, 0 = no goal)"
            value={form.weeklyGoalHours}
            onChange={(e) => setForm((f) => ({ ...f, weeklyGoalHours: Number(e.target.value) }))}
          />

          <div>
            <label className="label-field">Color</label>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((c) => (
                <button
                  type="button"
                  key={c.value}
                  onClick={() => setForm((f) => ({ ...f, color: c.value }))}
                  className="h-8 w-8 rounded-full flex items-center justify-center transition-transform hover:scale-110"
                  style={{
                    backgroundColor: c.value,
                    outline: form.color === c.value ? "2px solid white" : "none",
                    outlineOffset: 2,
                  }}
                  aria-label={c.name}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" className="btn-primary flex-1">
              {editingId ? "Save changes" : "Add subject"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete ${deleteTarget?.name}?`}
        description="This also removes every task linked to this subject. This can't be undone."
      />
    </div>
  );
}
