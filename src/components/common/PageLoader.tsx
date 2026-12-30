export function PageLoader() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-24 rounded-[20px] bg-[rgba(248,250,252,0.06)] border border-[rgba(255,255,255,0.08)]" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 rounded-[20px] bg-[rgba(248,250,252,0.06)] border border-[rgba(255,255,255,0.08)]"
          />
        ))}
      </div>
    </div>
  );
}
