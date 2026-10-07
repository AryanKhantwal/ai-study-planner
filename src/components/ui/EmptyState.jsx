export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      {Icon && (
        <div className="h-12 w-12 rounded-xl bg-signal-gradient-soft border border-signal-500/20 flex items-center justify-center mb-4">
          <Icon size={22} className="text-signal-400" strokeWidth={1.75} />
        </div>
      )}
      <h3 className="font-display font-semibold text-mist-100">{title}</h3>
      {description && <p className="text-sm text-mist-500 mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
