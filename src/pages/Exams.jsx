import { useEffect, useMemo, useState } from "react";
import { Plus, CalendarClock, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/ui/Modal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import FormField from "../components/ui/FormField";
import { getSubjects, getExams, addExam, updateExam, deleteExam } from "../utils/storage";
import { daysUntil, formatShortDate, todayISO } from "../utils/date";

const emptyForm = () => ({ title: "", subjectId: "", date: todayISO(), syllabus: "" });

function countdown(days) {
  if (days < 0) return { text: `${Math.abs(days)}d ago`, tone: "text-mist-600" };
  if (days === 0) return { text: "Today", tone: "text-bad-400" };
  if (days === 1) return { text: "Tomorrow", tone: "text-bad-400" };
  if (days <= 7) return { text: `${days} days left`, tone: "text-bad-400" };
  if (days <= 21) return { text: `${days} days left`, tone: "text-warn-400" };
  return { text: `${days} days left`, tone: "text-good-400" };
}

export default function Exams() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  function refresh() {
    setSubjects(getSubjects());
    setExams(getExams());
  }
  useEffect(refresh, [user]);

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);

  const { upcoming, past } = useMemo(() => {
    const sorted = [...exams].sort((a, b) => a.date.localeCompare(b.date));
    return {
      upcoming: sorted.filter((e) => daysUntil(e.date) >= 0),
      past: sorted.filter((e) => daysUntil(e.date) < 0).reverse(),
    };
  }, [exams]);

  function openAdd() {
    setEditingId(null);
    setForm({ ...emptyForm(), subjectId: subjects[0]?.id || "" });
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(exam) {
    setEditingId(exam.id);
    setForm({ title: exam.title, subjectId: exam.subjectId || "", date: exam.date, syllabus: exam.syllabus || "" });
    setErrors({});
    setModalOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = "Give the exam a name.";
    if (!form.date) next.date = "Pick the exam date.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload = { ...form, title: form.title.trim(), subjectId: form.subjectId || null };
    if (editingId) updateExam(user.id, editingId, payload);
    else addExam(user.id, payload);
    setModalOpen(false);
    refresh();
  }

  function handleDelete() {
    if (!deleteTarget) return;
    deleteExam(user.id, deleteTarget.id);
    refresh();
  }

  function ExamCard({ exam, muted }) {
    const subject = subjectMap[exam.subjectId];
    const { text, tone } = countdown(daysUntil(exam.date));
    return (
      <div className={`surface surface-hover p-5 ${muted ? "opacity-70" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display font-semibold text-mist-100 truncate">{exam.title}</h3>
            <p className="text-xs text-mist-500 mt-1 flex items-center gap-1.5">
              {subject && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subject.color }} />}
              {subject ? subject.name : "No subject"} · {formatShortDate(exam.date)}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button onClick={() => openEdit(exam)} className="text-mist-600 hover:text-mist-100 p-1.5 rounded-md hover:bg-ink-700" aria-label={`Edit ${exam.title}`}>
              <Pencil size={14} />
            </button>
            <button onClick={() => setDeleteTarget(exam)} className="text-mist-600 hover:text-bad-400 p-1.5 rounded-md hover:bg-bad-500/10" aria-label={`Delete ${exam.title}`}>
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        <p className={`font-display font-semibold text-lg mt-3 ${tone}`}>{text}</p>
        {exam.syllabus && <p className="text-sm text-mist-500 mt-2 whitespace-pre-line line-clamp-3">{exam.syllabus}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between animate-fade-up">
        <div>
          <h2 className="font-display font-semibold text-xl text-mist-100">Exams</h2>
          <p className="text-sm text-mist-500 mt-1">Countdowns turn red when an exam is a week away.</p>
        </div>
        <button onClick={openAdd} className="btn-primary">
          <Plus size={16} /> Add exam
        </button>
      </div>

      {exams.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={CalendarClock}
            title="No exams yet"
            description="Add an exam date and keep an eye on how many days you have left."
            action={
              <button onClick={openAdd} className="btn-primary">
                <Plus size={15} /> Add exam
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcoming.map((e) => (
              <ExamCard key={e.id} exam={e} />
            ))}
          </div>
          {past.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-display font-semibold text-mist-300">Past exams</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {past.map((e) => (
                  <ExamCard key={e.id} exam={e} muted />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit exam" : "Add exam"}>
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <FormField
            id="exam-title"
            label="Exam name"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            error={errors.title}
            placeholder="e.g. DBMS mid-semester"
            autoFocus
          />
          <div>
            <label className="label-field" htmlFor="exam-subject">Subject</label>
            <select id="exam-subject" className="input-field" value={form.subjectId} onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value }))}>
              <option value="">No subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <FormField
            id="exam-date"
            type="date"
            label="Exam date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            error={errors.date}
          />
          <div>
            <label className="label-field" htmlFor="exam-syllabus">Syllabus / notes</label>
            <textarea id="exam-syllabus" rows={4} maxLength={2000} className="input-field" value={form.syllabus} onChange={(e) => setForm((f) => ({ ...f, syllabus: e.target.value }))} placeholder="Units or chapters to cover" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1">{editingId ? "Save changes" : "Add exam"}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete ${deleteTarget?.title}?`}
        description="This can't be undone."
      />
    </div>
  );
}
