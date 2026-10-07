export function Spinner({ size = 20, className = "" }) {
  return (
    <svg
      className={`animate-spin text-signal-400 ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function PageLoader({ label = "Loading" }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-3">
      <Spinner size={28} />
      <p className="text-sm text-mist-500">{label}…</p>
    </div>
  );
}

export function SkeletonCard({ className = "" }) {
  return (
    <div className={`surface p-5 animate-pulse ${className}`}>
      <div className="h-3 w-1/3 bg-ink-600 rounded mb-3" />
      <div className="h-6 w-2/3 bg-ink-600 rounded mb-2" />
      <div className="h-3 w-1/2 bg-ink-600 rounded" />
    </div>
  );
}
