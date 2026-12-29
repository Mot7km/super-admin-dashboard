export function PageLoader() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-20 rounded-2xl bg-[var(--card)] border border-[var(--color-border)]" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl bg-[var(--card)] border border-[var(--color-border)]"
          />
        ))}
      </div>
    </div>
  );
}
