import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Flame,
  Check,
  SkipForward,
  Trophy,
  Users,
  MessageSquare,
  Timer,
  Lock,
  Gift,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getTodayChallenge } from "../data/challenges";
import { getChallengeState, setChallengeState } from "../utils/storage";

const FUTURE_FEATURES = [
  {
    icon: Users,
    title: "Group Study",
    description: "Study live with classmates in shared focus rooms.",
  },
  {
    icon: MessageSquare,
    title: "Community",
    description: "Ask questions and swap notes with students in your course.",
  },
  {
    icon: Trophy,
    title: "Rewards",
    description: "Earn points and badges for consistent study streaks.",
  },
];

export default function Activities() {
  const { user } = useAuth();
  const [challengeState, setChallengeStateLocal] = useState({ status: "pending" });
  const challenge = getTodayChallenge();

  useEffect(() => {
    if (user) setChallengeStateLocal(getChallengeState(user.id));
  }, [user]);

  function respond(status) {
    if (!user) return;
    setChallengeStateLocal(setChallengeState(user.id, status));
  }

  const status = challengeState.status;

  return (
    <div className="space-y-6">
      <div className="animate-fade-up">
        <h2 className="font-display font-semibold text-xl text-mist-100">Daily Activities</h2>
        <p className="text-sm text-mist-500 mt-1">Small, consistent wins compound into real progress.</p>
      </div>

      {/* Daily challenge */}
      <div className="surface p-6 sm:p-7 animate-fade-up relative overflow-hidden">
        <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-signal-500/10 blur-3xl" />
        <div className="relative flex items-start gap-4">
          <div className="h-11 w-11 rounded-xl bg-signal-gradient-soft border border-signal-500/20 flex items-center justify-center shrink-0">
            <Flame size={20} className="text-signal-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-mist-500 uppercase tracking-wide font-medium">Today's challenge</p>
            <h3 className="font-display font-semibold text-lg text-mist-100 mt-1">{challenge.title}</h3>
            <p className="text-sm text-mist-500 mt-1.5">{challenge.description}</p>

            {status === "pending" && (
              <div className="flex gap-3 mt-4">
                <button onClick={() => respond("completed")} className="btn-primary">
                  <Check size={15} /> Mark complete
                </button>
                <button onClick={() => respond("skipped")} className="btn-ghost">
                  <SkipForward size={15} /> Skip today
                </button>
              </div>
            )}
            {status === "completed" && (
              <div className="flex items-center gap-2 mt-4 text-good-400 text-sm font-medium">
                <Check size={16} /> Completed for today — nice work.
              </div>
            )}
            {status === "skipped" && (
              <div className="flex items-center gap-2 mt-4 text-mist-500 text-sm">
                <SkipForward size={16} /> Skipped for today. A new one shows up tomorrow.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rewards coming soon */}
      <div className="surface p-5 flex items-center gap-3 animate-fade-up border-dashed">
        <Gift size={18} className="text-mist-600 shrink-0" />
        <div>
          <p className="text-sm font-medium text-mist-300">Rewards – Coming Soon</p>
          <p className="text-xs text-mist-600 mt-0.5">
            Challenge streaks will start earning points and badges in a future update.
          </p>
        </div>
      </div>

      {/* Study modes */}
      <div>
        <h3 className="font-display font-semibold text-mist-100 mb-3">Study modes</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/focus"
            className="surface surface-hover p-5 flex flex-col items-start animate-fade-up"
          >
            <div className="h-10 w-10 rounded-lg bg-signal-gradient-soft border border-signal-500/20 flex items-center justify-center mb-3">
              <Timer size={18} className="text-signal-400" />
            </div>
            <p className="font-medium text-mist-100 text-sm">Individual Study</p>
            <p className="text-xs text-mist-500 mt-1">Solo focus sessions, fully active.</p>
          </Link>

          {FUTURE_FEATURES.map((f) => (
            <div
              key={f.title}
              className="surface p-5 flex flex-col items-start opacity-60 cursor-not-allowed relative animate-fade-up"
            >
              <div className="h-10 w-10 rounded-lg bg-ink-700 border border-ink-600 flex items-center justify-center mb-3">
                <f.icon size={18} className="text-mist-600" />
              </div>
              <p className="font-medium text-mist-300 text-sm flex items-center gap-1.5">
                {f.title}
                <Lock size={11} className="text-mist-700" />
              </p>
              <p className="text-xs text-mist-600 mt-1">{f.description}</p>
              <span className="badge bg-ink-700 text-mist-600 text-[10px] absolute top-3 right-3">
                Coming Soon
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
