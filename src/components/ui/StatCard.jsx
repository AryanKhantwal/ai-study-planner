export default function StatCard({ icon: Icon, label, value, sub, accent = "signal" }) {
  const accentClasses = {
    signal: "bg-signal-gradient-soft text-signal-400 border-signal-500/20",
    good: "bg-good-500/15 text-good-400 border-good-500/20",
    warn: "bg-warn-500/15 text-warn-400 border-warn-500/20",
    bad: "bg-bad-500/15 text-bad-400 border-bad-500/20",
    violet: "bg-violet-500/15 text-violet-400 border-violet-500/20",
  };

  return (
    <div className="surface surface-hover p-5 animate-fade-up">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-mist-500 font-medium uppercase tracking-wide">{label}</p>
          <p className="font-mono text-2xl font-semibold text-mist-100 mt-2">{value}</p>
          {sub && <p className="text-xs text-mist-500 mt-1">{sub}</p>}
        </div>
        {Icon && (
          <div className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 ${accentClasses[accent]}`}>
            <Icon size={16} strokeWidth={2} />
          </div>
        )}
      </div>
    </div>
  );
}
