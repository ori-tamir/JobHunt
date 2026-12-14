export function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      className={`h-[3px] overflow-hidden rounded-full bg-trace ${className}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-accent-2 shadow-[0_0_10px_var(--accent)] transition-[width] duration-700 ease-out-soft"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
