import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Clock, Sun, Save, LogOut, Trash2, CheckCircle2, Lock, Download, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import FormField from "../components/ui/FormField";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { PREFERRED_STUDY_TIMES } from "../data/constants";
import {
  getProfile,
  saveProfile,
  resetAllUserData,
  exportAllData,
  getTasks,
  getSubjects,
  getFocusSessions,
} from "../utils/storage";
import { downloadFile, toCSV } from "../utils/download";
import { toLocalISO } from "../utils/date";

export default function Settings() {
  const { user, updateUser, logout, changePassword, deleteAccount } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [dailyHours, setDailyHours] = useState(3);
  const [preferredTime, setPreferredTime] = useState(PREFERRED_STUDY_TIMES[1].value);
  const [saved, setSaved] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [errors, setErrors] = useState({});

  const [pwForm, setPwForm] = useState({ current: "", next: "" });
  const [pwMessage, setPwMessage] = useState(null); // { ok, text }
  const [pwBusy, setPwBusy] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const profile = getProfile(user.id);
    if (profile) {
      setDailyHours(profile.dailyHours || 3);
      setPreferredTime(profile.preferredTime || PREFERRED_STUDY_TIMES[1].value);
    }
  }, [user]);

  function handleSave(e) {
    e.preventDefault();
    if (!name.trim()) {
      setErrors({ name: "Name can't be empty." });
      return;
    }
    setErrors({});
    updateUser({ name: name.trim() });
    const existingProfile = getProfile(user.id) || {};
    saveProfile(user.id, { ...existingProfile, dailyHours: Number(dailyHours), preferredTime });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleReset() {
    resetAllUserData(user.id);
    updateUser({ onboardingComplete: false });
    navigate("/onboarding", { replace: true });
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (pwForm.next.length < 6) {
      setPwMessage({ ok: false, text: "New password must be at least 6 characters." });
      return;
    }
    setPwBusy(true);
    const result = await changePassword(pwForm.current, pwForm.next);
    setPwBusy(false);
    if (result.ok) {
      setPwForm({ current: "", next: "" });
      setPwMessage({ ok: true, text: "Password updated." });
    } else {
      setPwMessage({ ok: false, text: result.error });
    }
  }

  async function handleDeleteAccount(e) {
    e.preventDefault();
    setDeleteBusy(true);
    setDeleteError("");
    const result = await deleteAccount(deletePassword);
    setDeleteBusy(false);
    if (result.ok) {
      navigate("/signup", { replace: true });
    } else {
      setDeleteError(result.error);
    }
  }

  function handleExportJSON() {
    downloadFile(`study-data-${toLocalISO()}.json`, JSON.stringify(exportAllData(), null, 2));
  }

  function handleExportCSV() {
    const subjectName = Object.fromEntries(getSubjects().map((s) => [s.id, s.name]));
    const rows = getTasks().map((t) => ({ ...t, subject: subjectName[t.subjectId] || "" }));
    downloadFile(
      `tasks-${toLocalISO()}.csv`,
      toCSV(rows, ["title", "subject", "deadline", "priority", "difficulty", "estimatedMinutes", "completed"]),
      "text/csv"
    );
  }

  function handleExportSessionsCSV() {
    const subjectName = Object.fromEntries(getSubjects().map((s) => [s.id, s.name]));
    const rows = getFocusSessions().map((x) => ({ ...x, subject: subjectName[x.subjectId] || "" }));
    downloadFile(
      `focus-sessions-${toLocalISO()}.csv`,
      toCSV(rows, ["completedAt", "subject", "durationMinutes", "completed"]),
      "text/csv"
    );
  }

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="animate-fade-up">
        <h2 className="font-display font-semibold text-xl text-mist-100">Settings</h2>
        <p className="text-sm text-mist-500 mt-1">Manage your profile, study preferences and data.</p>
      </div>

      {/* Profile */}
      <form onSubmit={handleSave} className="surface p-6 space-y-5 animate-fade-up" noValidate>
        <h3 className="font-display font-semibold text-mist-100">Profile</h3>

        <FormField
          id="settings-name"
          label="Full name"
          icon={User}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />

        <div>
          <label className="label-field">Email</label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-700" />
            <input className="input-field pl-10 opacity-60 cursor-not-allowed" value={user?.email || ""} disabled />
          </div>
          <p className="text-xs text-mist-700 mt-1.5">Your email is your login, so it can't be changed.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="label-field" htmlFor="settings-hours">
              Daily study hours
            </label>
            <div className="relative">
              <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-700 pointer-events-none" />
              <input
                id="settings-hours"
                type="number"
                min="1"
                max="16"
                step="0.5"
                className="input-field pl-10"
                value={dailyHours}
                onChange={(e) => setDailyHours(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label-field" htmlFor="settings-time">
              Preferred study time
            </label>
            <div className="relative">
              <Sun size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mist-700 pointer-events-none" />
              <select
                id="settings-time"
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

        <button type="submit" className="btn-primary">
          {saved ? (
            <>
              <CheckCircle2 size={16} /> Saved
            </>
          ) : (
            <>
              <Save size={16} /> Save changes
            </>
          )}
        </button>
      </form>

      {/* Password */}
      <form onSubmit={handleChangePassword} className="surface p-6 space-y-4 animate-fade-up" noValidate>
        <h3 className="font-display font-semibold text-mist-100">Change password</h3>
        <FormField
          id="pw-current"
          type="password"
          label="Current password"
          icon={Lock}
          value={pwForm.current}
          onChange={(e) => setPwForm((f) => ({ ...f, current: e.target.value }))}
          autoComplete="current-password"
        />
        <FormField
          id="pw-new"
          type="password"
          label="New password"
          icon={Lock}
          placeholder="At least 6 characters"
          value={pwForm.next}
          onChange={(e) => setPwForm((f) => ({ ...f, next: e.target.value }))}
          autoComplete="new-password"
        />
        {pwMessage && (
          <p className={`text-sm ${pwMessage.ok ? "text-good-400" : "text-bad-400"}`}>{pwMessage.text}</p>
        )}
        <button type="submit" className="btn-primary" disabled={pwBusy || !pwForm.current || !pwForm.next}>
          Update password
        </button>
      </form>

      {/* Export */}
      <div className="surface p-6 space-y-4 animate-fade-up">
        <div>
          <h3 className="font-display font-semibold text-mist-100">Export your data</h3>
          <p className="text-sm text-mist-500 mt-1">Download a copy of everything you've saved here.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleExportJSON} className="btn-secondary">
            <Download size={16} /> All data (JSON)
          </button>
          <button onClick={handleExportCSV} className="btn-secondary">
            <Download size={16} /> Tasks (CSV)
          </button>
          <button onClick={handleExportSessionsCSV} className="btn-secondary">
            <Download size={16} /> Focus sessions (CSV)
          </button>
        </div>
      </div>

      {/* Account actions */}
      <div className="surface p-6 space-y-4 animate-fade-up">
        <h3 className="font-display font-semibold text-mist-100">Account</h3>

        <button onClick={handleLogout} className="btn-secondary w-full justify-start">
          <LogOut size={16} /> Log out
        </button>
      </div>

      {/* Danger zone */}
      <div className="surface p-6 border-bad-500/20 animate-fade-up">
        <h3 className="font-display font-semibold text-bad-400">Danger zone</h3>
        <p className="text-sm text-mist-500 mt-1.5 mb-4">
          Permanently deletes your subjects, tasks, sessions and history. Your account stays — you'll be
          taken back through onboarding.
        </p>
        <button onClick={() => setResetOpen(true)} className="btn-danger">
          <Trash2 size={16} /> Reset application data
        </button>

        <div className="border-t border-bad-500/20 mt-6 pt-5">
          <p className="text-sm text-mist-500 mb-4">
            Deleting your account removes it and all of its data for good.
          </p>
          <button onClick={() => setDeleteOpen(true)} className="btn-danger">
            <Trash2 size={16} /> Delete my account
          </button>
        </div>
      </div>

      {deleteOpen && (
        <form onSubmit={handleDeleteAccount} className="surface p-6 space-y-4 border-bad-500/30 animate-fade-up" noValidate>
          <h3 className="font-display font-semibold text-bad-400">Confirm account deletion</h3>
          <FormField
            id="delete-password"
            type="password"
            label="Enter your password to confirm"
            icon={Lock}
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            autoComplete="current-password"
          />
          {deleteError && (
            <p className="flex items-center gap-2 text-sm text-bad-400">
              <AlertCircle size={16} /> {deleteError}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" className="btn-danger" disabled={deleteBusy || !deletePassword}>
              Delete account permanently
            </button>
            <button type="button" className="btn-secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
        title="Reset all application data?"
        description="This deletes every subject, task, session and doubt-assistant conversation. This can't be undone."
        confirmLabel="Reset everything"
      />
    </div>
  );
}
