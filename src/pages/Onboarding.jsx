import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  GraduationCap,
  Plus,
  X,
  Clock,
  Sun,
  Target,
  ArrowRight,
  ArrowLeft,
  Check,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import FormField from "../components/ui/FormField";
import { Spinner } from "../components/ui/Loading";
import { colorForIndex } from "../data/subjectColors";
import { COURSES, PREFERRED_STUDY_TIMES, STUDY_GOALS, DIFFICULTIES } from "../data/constants";
import {
  saveProfile,
  saveSubjects,
  seedDemoTasks,
  seedDemoActivity,
  seedDemoSessions,
} from "../utils/storage";

const STEPS = ["About you", "Subjects", "Study time", "Goal"];

export default function Onboarding() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const [name, setName] = useState(user?.name || "");
  const [course, setCourse] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [subjectInput, setSubjectInput] = useState("");
  const [subjectDifficulty, setSubjectDifficulty] = useState("Medium");
  const [dailyHours, setDailyHours] = useState(3);
  const [preferredTime, setPreferredTime] = useState(PREFERRED_STUDY_TIMES[1].value);
  const [goal, setGoal] = useState(STUDY_GOALS[0].value);

  function addSubject() {
    const trimmed = subjectInput.trim();
    if (!trimmed) return;
    if (subjects.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setErrors((e) => ({ ...e, subject: "That subject is already added." }));
      return;
    }
    setSubjects((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: trimmed,
        difficulty: subjectDifficulty,
        color: colorForIndex(prev.length),
        createdAt: new Date().toISOString(),
      },
    ]);
    setSubjectInput("");
    setErrors((e) => ({ ...e, subject: undefined }));
  }

  function removeSubject(id) {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  }

  function validateStep(current) {
    const next = {};
    if (current === 0) {
      if (!name.trim()) next.name = "Enter your name.";
      if (!course) next.course = "Select your course.";
    }
    if (current === 1) {
      if (subjects.length === 0) next.subjects = "Add at least one subject to continue.";
    }
    if (current === 2) {
      if (!dailyHours || dailyHours < 1 || dailyHours > 16) {
        next.dailyHours = "Enter a realistic number of hours (1–16).";
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
  }

  function handleFinish() {
    if (!validateStep(3) || !goal) return;
    setSubmitting(true);

    saveSubjects(user.id, subjects);
    saveProfile(user.id, { course, dailyHours: Number(dailyHours), preferredTime, goal });
    seedDemoTasks(user.id, subjects);
    seedDemoActivity(user.id);
    seedDemoSessions(user.id, subjects);
    updateUser({ name: name.trim(), onboardingComplete: true });
    setSubmitting(false);
    navigate("/dashboard", { replace: true });
  }

  return (
    <div>
      <h2 className="text-xl font-semibold">Let's set up your study space</h2>
      <p className="text-sm text-mist-500 mt-1 mb-6">
        A few quick details so your AI plan actually fits your life.
      </p>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-7">
        {STEPS.map((label, i) => (
          <div key={label} className="flex-1">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                i <= step ? "bg-signal-gradient" : "bg-ink-600"
              }`}
            />
            <p
              className={`text-[11px] mt-1.5 hidden sm:block ${
                i === step ? "text-mist-300 font-medium" : "text-mist-700"
              }`}
            >
              {label}
            </p>
          </div>
        ))}
      </div>

      {/* Step 0: About you */}
      {step === 0 && (
        <div className="space-y-4 animate-fade-up">
          <FormField
            id="ob-name"
            label="Your name"
            icon={User}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            placeholder="Ananya Sharma"
          />
          <div>
            <label className="label-field" htmlFor="ob-course">
              Course
            </label>
            <div className="relative">
              <GraduationCap
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-700 pointer-events-none"
              />
              <select
                id="ob-course"
                className={`input-field pl-10 appearance-none ${
                  errors.course ? "border-bad-500/60" : ""
                }`}
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              >
                <option value="" disabled>
                  Select your course
                </option>
                {COURSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            {errors.course && <p className="text-xs text-bad-400 mt-1.5">{errors.course}</p>}
          </div>
        </div>
      )}

      {/* Step 1: Subjects */}
      {step === 1 && (
        <div className="animate-fade-up">
          <label className="label-field">Add your subjects</label>
          <div className="flex gap-2">
            <input
              className="input-field"
              placeholder="e.g. Data Structures"
              value={subjectInput}
              onChange={(e) => setSubjectInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSubject();
                }
              }}
            />
            <select
              className="input-field w-32 shrink-0"
              value={subjectDifficulty}
              onChange={(e) => setSubjectDifficulty(e.target.value)}
            >
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <button type="button" onClick={addSubject} className="btn-secondary shrink-0 px-3">
              <Plus size={16} />
            </button>
          </div>
          {errors.subject && <p className="text-xs text-bad-400 mt-1.5">{errors.subject}</p>}
          {errors.subjects && <p className="text-xs text-bad-400 mt-1.5">{errors.subjects}</p>}

          <div className="flex flex-wrap gap-2 mt-4 min-h-[2.5rem]">
            {subjects.map((s) => (
              <span
                key={s.id}
                className="badge bg-ink-700 border border-ink-500 text-mist-100 pl-2.5"
              >
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                {s.name}
                <span className="text-mist-500 text-[10px]">({s.difficulty})</span>
                <button
                  type="button"
                  onClick={() => removeSubject(s.id)}
                  className="text-mist-700 hover:text-bad-400 ml-0.5"
                  aria-label={`Remove ${s.name}`}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
            {subjects.length === 0 && (
              <p className="text-xs text-mist-700">No subjects added yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Step 2: Study time */}
      {step === 2 && (
        <div className="space-y-5 animate-fade-up">
          <div>
            <label className="label-field" htmlFor="ob-hours">
              Daily available study hours
            </label>
            <div className="flex items-center gap-4">
              <Clock size={16} className="text-mist-700 shrink-0" />
              <input
                id="ob-hours"
                type="range"
                min="1"
                max="12"
                step="0.5"
                value={dailyHours}
                onChange={(e) => setDailyHours(e.target.value)}
                className="w-full accent-signal-500"
              />
              <span className="font-mono text-sm text-mist-100 w-14 text-right shrink-0">
                {dailyHours} hrs
              </span>
            </div>
            {errors.dailyHours && (
              <p className="text-xs text-bad-400 mt-1.5">{errors.dailyHours}</p>
            )}
          </div>

          <div>
            <label className="label-field" htmlFor="ob-time">
              Preferred study time
            </label>
            <div className="relative">
              <Sun
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-700 pointer-events-none"
              />
              <select
                id="ob-time"
                className="input-field pl-10 appearance-none"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
              >
                {PREFERRED_STUDY_TIMES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Goal */}
      {step === 3 && (
        <div className="animate-fade-up">
          <label className="label-field">What's your main study goal?</label>
          <div className="space-y-2">
            {STUDY_GOALS.map((g) => (
              <button
                type="button"
                key={g.value}
                onClick={() => setGoal(g.value)}
                className={`w-full flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm text-left transition-colors
                  ${
                    goal === g.value
                      ? "border-signal-500/60 bg-signal-gradient-soft text-mist-100"
                      : "border-ink-600 text-mist-300 hover:border-ink-500 hover:bg-ink-700/40"
                  }`}
              >
                <span className="flex items-center gap-2.5">
                  <Target
                    size={15}
                    className={goal === g.value ? "text-signal-400" : "text-mist-700"}
                  />
                  {g.label}
                </span>
                {goal === g.value && <Check size={16} className="text-signal-400 shrink-0" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8">
        <button
          type="button"
          onClick={goBack}
          disabled={step === 0}
          className="btn-ghost disabled:opacity-0"
        >
          <ArrowLeft size={15} /> Back
        </button>

        {step < STEPS.length - 1 ? (
          <button type="button" onClick={goNext} className="btn-primary">
            Continue <ArrowRight size={15} />
          </button>
        ) : (
          <button type="button" onClick={handleFinish} className="btn-primary" disabled={submitting}>
            {submitting ? <Spinner size={16} /> : <>Finish setup <Check size={15} /></>}
          </button>
        )}
      </div>
    </div>
  );
}
