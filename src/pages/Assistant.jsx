import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  Eye,
  GraduationCap,
  Lightbulb,
  ListChecks,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  WifiOff,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "../context/AuthContext";
import EmptyState from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Loading";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { getDoubtHistory, getSubjects, saveDoubtHistory } from "../utils/storage";
import { getAIResponse, getAIStatus } from "../utils/aiClient";

const SUGGESTIONS = [
  { subject: "Biology", text: "Explain photosynthesis in simple words with an example" },
  { subject: "Mathematics", text: "Teach me how to solve linear equations step by step" },
  { subject: "History", text: "What were the main causes of the French Revolution?" },
  { subject: "Computer Science", text: "Explain SQL joins with a simple real-world example" },
];

const QUICK_ACTIONS = [
  { label: "Explain simpler", action: "Explain the same topic in much simpler language for a beginner.", icon: Lightbulb },
  { label: "Give an example", action: "Give a clear real-life or practical example for the same topic.", icon: BookOpen },
  { label: "Exam notes", action: "Turn the same topic into concise exam-ready revision notes.", icon: ListChecks },
  { label: "Practice questions", action: "Create five practice questions on the same topic, from easy to difficult. Do not reveal answers unless asked.", icon: GraduationCap },
];

function MarkdownContent({ children }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children: content }) => <h3 className="text-base font-semibold mt-3 mb-1.5">{content}</h3>,
        h2: ({ children: content }) => <h3 className="text-sm font-semibold mt-3 mb-1.5">{content}</h3>,
        h3: ({ children: content }) => <h4 className="text-sm font-semibold mt-2.5 mb-1">{content}</h4>,
        p: ({ children: content }) => <p className="mb-2.5 last:mb-0 leading-6">{content}</p>,
        ul: ({ children: content }) => <ul className="list-disc pl-5 space-y-1.5 mb-3">{content}</ul>,
        ol: ({ children: content }) => <ol className="list-decimal pl-5 space-y-1.5 mb-3">{content}</ol>,
        li: ({ children: content }) => <li className="pl-0.5">{content}</li>,
        strong: ({ children: content }) => <strong className="text-mist-100 font-semibold">{content}</strong>,
        blockquote: ({ children: content }) => (
          <blockquote className="border-l-2 border-signal-500 pl-3 text-mist-400 my-3">{content}</blockquote>
        ),
        table: ({ children: content }) => (
          <div className="overflow-x-auto my-3">
            <table className="w-full text-xs border-collapse">{content}</table>
          </div>
        ),
        th: ({ children: content }) => (
          <th className="text-left p-2 bg-ink-700 border border-ink-500 text-mist-100">{content}</th>
        ),
        td: ({ children: content }) => <td className="p-2 border border-ink-600 align-top">{content}</td>,
        code: ({ className, children: content }) => {
          const isBlock = Boolean(className) || String(content).includes("\n");
          return isBlock ? (
            <code className="block bg-ink-950 border border-ink-600 rounded-lg p-3 my-3 overflow-x-auto whitespace-pre text-xs font-mono text-mist-300">
              {content}
            </code>
          ) : (
            <code className="bg-ink-950 border border-ink-600 rounded px-1.5 py-0.5 text-xs font-mono text-signal-300">
              {content}
            </code>
          );
        },
      }}
    >
      {children || ""}
    </ReactMarkdown>
  );
}

export default function Assistant() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("All subjects");
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [status, setStatus] = useState({ checked: false, ok: true, aiConfigured: true });
  const scrollRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    setHistory(getDoubtHistory(user.id));
    setSubjects(getSubjects(user.id));
  }, [user]);

  useEffect(() => {
    let active = true;
    getAIStatus().then((result) => {
      if (active) setStatus({ checked: true, ...result });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [history, thinking]);

  function persist(next) {
    setHistory(next);
    if (user) saveDoubtHistory(user.id, next);
  }

  async function handleAsk(question, options = {}) {
    const q = (question ?? input).trim();
    if (!q || thinking) return;

    const historyBeforeAsk = history;
    const displayText = options.displayText || q;
    const subject = options.subject || selectedSubject;
    const userEntry = {
      id: crypto.randomUUID(),
      role: "user",
      text: displayText,
      requestText: q,
      subject,
      createdAt: new Date().toISOString(),
    };

    setInput("");
    persist([...historyBeforeAsk, userEntry]);
    setThinking(true);

    try {
      const response = await getAIResponse({
        question: q,
        subject,
        history: historyBeforeAsk,
        action: options.action || "normal explanation",
      });

      const aiEntry = {
        id: crypto.randomUUID(),
        role: "assistant",
        question: q,
        subject: response.subject,
        answer: response.answer,
        explanation: response.answer,
        keyPoints: response.keyPoints,
        solution: response.solution,
        followUps: response.followUps,
        isAcademic: response.isAcademic,
        solutionRevealed: false,
        model: response.model,
        createdAt: new Date().toISOString(),
      };

      persist([...historyBeforeAsk, userEntry, aiEntry]);
    } catch (error) {
      const aiEntry = {
        id: crypto.randomUUID(),
        role: "assistant",
        question: q,
        answer: error.message,
        explanation: error.message,
        isAcademic: true,
        error: true,
        errorCode: error.code,
        createdAt: new Date().toISOString(),
      };
      persist([...historyBeforeAsk, userEntry, aiEntry]);
      if (error.code === "AI_NOT_CONFIGURED" || error.code === "AI_SERVER_OFFLINE") {
        setStatus({ checked: true, ok: error.code !== "AI_SERVER_OFFLINE", aiConfigured: false });
      }
    } finally {
      setThinking(false);
    }
  }

  function runQuickAction(entry, quickAction) {
    handleAsk(`${quickAction.action}\n\nTopic/question: ${entry.question}`, {
      displayText: quickAction.label,
      action: quickAction.action,
      subject: entry.subject || selectedSubject,
    });
  }

  function revealSolution(id) {
    persist(history.map((entry) => (entry.id === id ? { ...entry, solutionRevealed: true } : entry)));
  }

  function handleClear() {
    persist([]);
  }

  const lastAssistantId = [...history].reverse().find((entry) => entry.role === "assistant" && !entry.error)?.id;

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100svh-8.5rem)]">
      <div className="flex flex-col gap-3 mb-4 animate-fade-up">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display font-semibold text-xl text-mist-100 flex items-center gap-2">
              <BrainCircuit size={20} className="text-signal-400" /> Academic AI Tutor
            </h2>
            <p className="text-sm text-mist-500 mt-1">
              Ask doubts from any subject or course — Science, Maths, History, Languages, BCA and more.
            </p>
          </div>
          {history.length > 0 && (
            <button onClick={() => setClearOpen(true)} className="btn-ghost text-mist-600 hover:text-bad-400 shrink-0">
              <Trash2 size={15} /> Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={selectedSubject}
              onChange={(event) => setSelectedSubject(event.target.value)}
              className="appearance-none bg-ink-800 border border-ink-600 rounded-lg pl-3 pr-9 py-2 text-xs text-mist-200 outline-none focus:border-signal-500"
              aria-label="Choose a subject context"
            >
              <option>All subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.name}>
                  {subject.name}
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-mist-600 pointer-events-none" />
          </div>
          <span className="text-[11px] text-mist-600">Subject selection adds context; it does not limit what you can ask.</span>
        </div>

        {status.checked && (!status.ok || !status.aiConfigured) && (
          <div className="rounded-lg border border-warn-500/30 bg-warn-500/10 px-3.5 py-3 flex items-start gap-2.5">
            <WifiOff size={15} className="text-warn-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-warn-300">
                {!status.ok ? "AI server is not connected" : "Gemini API key is not configured"}
              </p>
              <p className="text-[11px] text-mist-500 mt-1">
                {!status.ok
                  ? "Start the project with npm run dev so both the website and AI server run together."
                  : "Copy .env.example to .env, add GEMINI_API_KEY, then restart npm run dev."}
              </p>
            </div>
          </div>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 pr-1">
        {history.length === 0 ? (
          <div className="surface min-h-full flex flex-col">
            <EmptyState
              icon={Sparkles}
              title="What do you want to learn?"
              description="Ask a concept, numerical, assignment doubt, coding question, language question, or exam topic."
            />
            <div className="px-5 sm:px-8 pb-7 -mt-3 grid sm:grid-cols-2 gap-2.5">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion.text}
                  onClick={() => handleAsk(suggestion.text, { subject: suggestion.subject })}
                  className="text-left rounded-xl bg-ink-900/70 border border-ink-600 px-4 py-3 hover:border-signal-500/60 hover:bg-ink-700 transition-colors"
                >
                  <span className="text-[10px] uppercase tracking-wide text-signal-400 font-medium">{suggestion.subject}</span>
                  <span className="block text-xs text-mist-200 mt-1 leading-relaxed">{suggestion.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          history.map((entry) =>
            entry.role === "user" ? (
              <div key={entry.id} className="flex justify-end animate-fade-up">
                <div className="bg-signal-gradient text-white text-sm rounded-2xl rounded-br-sm px-4 py-2.5 max-w-[85%]">
                  {entry.text}
                </div>
              </div>
            ) : (
              <div key={entry.id} className="flex justify-start animate-fade-up">
                <div className={`surface px-4 sm:px-5 py-4 max-w-[94%] rounded-2xl rounded-bl-sm ${entry.error ? "border-bad-500/40" : ""}`}>
                  <div className="flex items-center gap-2 mb-3">
                    {entry.error ? (
                      <AlertCircle size={15} className="text-bad-400" />
                    ) : entry.isAcademic === false ? (
                      <AlertCircle size={15} className="text-warn-400" />
                    ) : (
                      <BrainCircuit size={15} className="text-signal-400" />
                    )}
                    <span className="text-[11px] font-medium text-mist-500">
                      {entry.error ? "AI Tutor error" : entry.subject || "Academic Tutor"}
                    </span>
                  </div>

                  <div className={`text-sm ${entry.error ? "text-bad-300" : "text-mist-300"}`}>
                    <MarkdownContent>{entry.answer || entry.explanation}</MarkdownContent>
                  </div>

                  {entry.keyPoints?.length > 0 && !entry.error && (
                    <div className="mt-4 rounded-xl bg-signal-500/5 border border-signal-500/20 p-3.5">
                      <p className="text-xs font-semibold text-signal-300 flex items-center gap-1.5 mb-2.5">
                        <CheckCircle2 size={13} /> Quick revision
                      </p>
                      <ul className="space-y-1.5">
                        {entry.keyPoints.map((point, index) => (
                          <li key={`${entry.id}-point-${index}`} className="text-xs text-mist-400 flex items-start gap-2">
                            <span className="h-1 w-1 rounded-full bg-signal-400 mt-1.5 shrink-0" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {entry.solution && !entry.error && (
                    <div className="mt-4">
                      {!entry.solutionRevealed ? (
                        <button onClick={() => revealSolution(entry.id)} className="btn-secondary text-xs py-1.5">
                          <Eye size={13} /> Show full solution
                        </button>
                      ) : (
                        <div className="mt-1 bg-ink-950 border border-ink-600 rounded-xl p-3.5 animate-fade-up">
                          <p className="text-xs text-mist-500 mb-2 font-medium uppercase tracking-wide">Full solution</p>
                          <div className="text-xs text-mist-300">
                            <MarkdownContent>{entry.solution}</MarkdownContent>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {entry.id === lastAssistantId && entry.isAcademic !== false && !entry.error && (
                    <div className="mt-4 pt-3 border-t border-ink-600/70">
                      <p className="text-[10px] uppercase tracking-wide text-mist-600 mb-2">Learn this your way</p>
                      <div className="flex flex-wrap gap-2">
                        {QUICK_ACTIONS.map((quickAction) => {
                          const Icon = quickAction.icon;
                          return (
                            <button
                              key={quickAction.label}
                              onClick={() => runQuickAction(entry, quickAction)}
                              disabled={thinking}
                              className="btn-secondary text-[11px] py-1.5 px-2.5"
                            >
                              <Icon size={12} /> {quickAction.label}
                            </button>
                          );
                        })}
                      </div>

                      {entry.followUps?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {entry.followUps.map((followUp) => (
                            <button
                              key={followUp}
                              onClick={() => handleAsk(followUp, { subject: entry.subject || selectedSubject })}
                              disabled={thinking}
                              className="text-[11px] text-mist-500 hover:text-signal-300 transition-colors text-left"
                            >
                              {followUp} →
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {entry.error && (
                    <button
                      onClick={() => handleAsk(entry.question || "Please answer my previous study question again.", { displayText: "Retry" })}
                      disabled={thinking}
                      className="btn-secondary text-xs py-1.5 mt-3"
                    >
                      <RefreshCw size={13} /> Try again
                    </button>
                  )}
                </div>
              </div>
            )
          )
        )}

        {thinking && (
          <div className="flex justify-start animate-fade-up">
            <div className="surface px-4 py-3 flex items-center gap-2 rounded-2xl rounded-bl-sm">
              <Spinner size={14} />
              <span className="text-xs text-mist-500">Building a clear explanation…</span>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          handleAsk();
        }}
        className="mt-4 pt-4 border-t border-ink-700/80"
      >
        <div className="flex items-end gap-2.5">
          <textarea
            className="input-field min-h-[44px] max-h-32 resize-y"
            placeholder="Ask anything related to your subject, course, assignment or exam…"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleAsk();
              }
            }}
            disabled={thinking}
            rows={1}
          />
          <button type="submit" className="btn-primary shrink-0 px-4 h-11" disabled={thinking || !input.trim()}>
            <Send size={16} />
          </button>
        </div>
        <p className="text-[10px] text-mist-700 mt-1.5 px-1">Press Enter to send · Shift + Enter for a new line</p>
      </form>

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={handleClear}
        title="Clear conversation?"
        description="This removes your entire AI tutor history. This can't be undone."
        confirmLabel="Clear"
      />
    </div>
  );
}
