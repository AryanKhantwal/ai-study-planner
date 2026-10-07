import { useEffect, useState } from "react";
import { Brain, CheckCircle2, XCircle, RotateCcw, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/ui/Loading";
import { getSubjects, getNotes, logActivity } from "../utils/storage";
import { getQuiz } from "../utils/aiClient";

export default function Quiz() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [notes, setNotes] = useState([]);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [noteId, setNoteId] = useState("");
  const [count, setCount] = useState(5);

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSubjects(getSubjects());
    setNotes(getNotes());
  }, [user]);

  async function handleGenerate(e) {
    e.preventDefault();
    const note = notes.find((n) => n.id === noteId);
    if (!topic.trim() && !note) {
      setError("Type a topic or pick one of your notes.");
      return;
    }
    setError("");
    setLoading(true);
    setSubmitted(false);
    setAnswers({});
    try {
      const subjectName = subjects.find((s) => s.id === subject)?.name || "";
      const result = await getQuiz({ topic: topic.trim(), subject: subjectName, material: note?.content || "", count });
      setQuestions(result);
    } catch (err) {
      setQuestions([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit() {
    setSubmitted(true);
    logActivity(user.id);
  }

  const score = questions.filter((q, i) => answers[i] === q.answerIndex).length;
  const allAnswered = questions.length > 0 && Object.keys(answers).length === questions.length;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="animate-fade-up">
        <h2 className="font-display font-semibold text-xl text-mist-100">AI Quiz</h2>
        <p className="text-sm text-mist-500 mt-1">Practise a topic, or turn one of your notes into a quiz.</p>
      </div>

      <form onSubmit={handleGenerate} className="surface p-5 space-y-4" noValidate>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label-field" htmlFor="quiz-subject">Subject</label>
            <select id="quiz-subject" className="input-field" value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">Any subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field" htmlFor="quiz-count">Questions</label>
            <select id="quiz-count" className="input-field" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[3, 5, 8, 10].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label-field" htmlFor="quiz-topic">Topic</label>
          <input id="quiz-topic" className="input-field" value={topic} maxLength={200} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Normalization in DBMS" />
        </div>
        {notes.length > 0 && (
          <div>
            <label className="label-field" htmlFor="quiz-note">Or use a note</label>
            <select id="quiz-note" className="input-field" value={noteId} onChange={(e) => setNoteId(e.target.value)}>
              <option value="">Don't use a note</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>{n.title}</option>
              ))}
            </select>
          </div>
        )}
        {error && (
          <p className="flex items-center gap-2 text-sm text-bad-400">
            <AlertCircle size={16} /> {error}
          </p>
        )}
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <Spinner size={16} /> : <><Brain size={16} /> Generate quiz</>}
        </button>
      </form>

      {questions.length > 0 && (
        <div className="space-y-4">
          {submitted && (
            <div className="surface p-5 flex items-center justify-between">
              <p className="font-display font-semibold text-mist-100">
                You scored {score} out of {questions.length}
              </p>
              <button onClick={() => { setSubmitted(false); setAnswers({}); }} className="btn-secondary">
                <RotateCcw size={16} /> Try again
              </button>
            </div>
          )}

          {questions.map((q, qi) => (
            <div key={qi} className="surface p-5 space-y-3">
              <p className="text-mist-100 font-medium">{qi + 1}. {q.question}</p>
              <div className="space-y-2">
                {q.options.map((opt, oi) => {
                  const picked = answers[qi] === oi;
                  const correct = q.answerIndex === oi;
                  let style = "border-ink-600 hover:border-ink-500 text-mist-300";
                  if (submitted && correct) style = "border-good-500/60 bg-good-500/10 text-mist-100";
                  else if (submitted && picked) style = "border-bad-500/60 bg-bad-500/10 text-mist-100";
                  else if (picked) style = "border-signal-500/60 bg-signal-gradient-soft text-mist-100";
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                      className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-sm flex items-center gap-2.5 transition-colors ${style}`}
                    >
                      {submitted && correct && <CheckCircle2 size={16} className="text-good-400 shrink-0" />}
                      {submitted && picked && !correct && <XCircle size={16} className="text-bad-400 shrink-0" />}
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
              {submitted && q.explanation && <p className="text-sm text-mist-500">{q.explanation}</p>}
            </div>
          ))}

          {!submitted && (
            <button onClick={handleSubmit} className="btn-primary" disabled={!allAnswered}>
              Check answers
            </button>
          )}
        </div>
      )}
    </div>
  );
}
