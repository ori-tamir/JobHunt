/** Decorative circuit traces at the edges of the page. Kept faint on purpose. */
export function Traces() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-0 h-full w-full opacity-50"
      viewBox="0 0 1200 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <g fill="none" stroke="var(--trace)" strokeWidth="1.5">
        <path d="M0 90h90l30 30v140" />
        <path d="M1200 820h-140l-30-30H930" />
      </g>
      <g fill="var(--trace)">
        <circle cx="120" cy="260" r="4" />
        <circle cx="930" cy="790" r="4" />
      </g>
    </svg>
  );
}

/** One LED per task: lit when done, amber-red when it was a miss. */
export function Leds({ states, label }: { states: ("on" | "miss" | "off")[]; label?: string }) {
  return (
    <div className="flex flex-wrap gap-[5px]" role="img" aria-label={label}>
      {states.map((s, i) => (
        <span key={i} className={`led ${s === "on" ? "led-on" : s === "miss" ? "led-miss" : ""}`} />
      ))}
    </div>
  );
}
