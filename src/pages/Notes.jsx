import { useEffect, useMemo, useState } from "react";
import { Plus, StickyNote, Trash2, Save, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import { getSubjects, getNotes, addNote, updateNote, deleteNote } from "../utils/storage";

export default function Notes() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [filter, setFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState({ title: "", subjectId: "", content: "" });
  const [savedFlash, setSavedFlash] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setSubjects(getSubjects());
    setNotes(getNotes());
  }, [user]);

  const subjectMap = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const visible = useMemo(
    () => notes.filter((n) => filter === "All" || n.subjectId === filter),
    [notes, filter]
  );

  function select(note) {
    setSelectedId(note.id);
    setDraft({ title: note.title, subjectId: note.subjectId || "", content: note.content || "" });
  }

  function handleNew() {
    const subjectId = filter !== "All" ? filter : subjects[0]?.id || null;
    const next = addNote(user.id, { title: "Untitled note", subjectId, content: "" });
    setNotes(next);
    select(next[0]);
  }

  function handleSave() {
    if (!selectedId) return;
    const title = draft.title.trim() || "Untitled note";
    setNotes(updateNote(user.id, selectedId, { title, subjectId: draft.subjectId || null, content: draft.content }));
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1800);
  }

  function handleDelete() {
    setNotes(deleteNote(user.id, selectedId));
    setSelectedId(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between animate-fade-up">
        <div>
          <h2 className="font-display font-semibold text-xl text-mist-100">Notes</h2>
          <p className="text-sm text-mist-500 mt-1">Write revision notes per subject. You can also quiz yourself on them.</p>
        </div>
        <button onClick={handleNew} className="btn-primary">
          <Plus size={16} /> New note
        </button>
      </div>

      {notes.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={StickyNote}
            title="No notes yet"
            description="Create a note for a chapter or topic. Notes are saved to your account."
            action={<button onClick={handleNew} className="btn-primary"><Plus size={15} /> New note</button>}
          />
        </div>
      ) : (
        <div className="grid lg:grid-cols-[300px_1fr] gap-5">
          <div className="space-y-3">
            <select className="input-field" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by subject">
              <option value="All">All subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <div className="space-y-2 max-h-[60vh] overflow-y-auto">
              {visible.map((n) => (
                <button
                  key={n.id}
                  onClick={() => select(n)}
                  className={`w-full text-left surface surface-hover p-3.5 ${selectedId === n.id ? "border-signal-500/50" : ""}`}
                >
                  <p className="font-medium text-mist-100 truncate">{n.title}</p>
                  <p className="text-xs text-mist-500 mt-1 flex items-center gap-1.5">
                    {subjectMap[n.subjectId] && (
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subjectMap[n.subjectId].color }} />
                    )}
                    {subjectMap[n.subjectId]?.name || "No subject"}
                  </p>
                </button>
              ))}
              {visible.length === 0 && <p className="text-sm text-mist-500 px-1">No notes in this subject.</p>}
            </div>
          </div>

          <div className="surface p-5">
            {selectedId ? (
              <div className="space-y-4">
                <input
                  className="input-field font-display text-lg"
                  value={draft.title}
                  maxLength={120}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  aria-label="Note title"
                />
                <select className="input-field" value={draft.subjectId} onChange={(e) => setDraft((d) => ({ ...d, subjectId: e.target.value }))} aria-label="Note subject">
                  <option value="">No subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <textarea
                  className="input-field min-h-[320px]"
                  value={draft.content}
                  maxLength={20000}
                  onChange={(e) => setDraft((d) => ({ ...d, content: e.target.value }))}
                  placeholder="Write your notes here..."
                  aria-label="Note content"
                />
                <div className="flex gap-2">
                  <button onClick={handleSave} className="btn-primary">
                    {savedFlash ? <><CheckCircle2 size={16} /> Saved</> : <><Save size={16} /> Save note</>}
                  </button>
                  <button onClick={() => setConfirmOpen(true)} className="btn-danger">
                    <Trash2 size={16} /> Delete
                  </button>
                </div>
              </div>
            ) : (
              <EmptyState icon={StickyNote} title="Pick a note" description="Choose a note from the list to read or edit it." />
            )}
          </div>
        </div>
      )}

      <ConfirmDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={handleDelete} title="Delete this note?" description="This can't be undone." />
    </div>
  );
}
