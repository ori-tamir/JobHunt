/** Decorative circuit traces behind the page content. */
export function Traces() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-0 h-full w-full"
      viewBox="0 0 1200 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <g fill="none" stroke="var(--trace)" strokeWidth="2">
        <path d="M1200 140H980l-40 40H780" />
        <path className="trace-live" d="M1200 520H1010l-30-30H820" />
        <path d="M0 760h200l40-40h160" />
        <path d="M0 90h110l30 30v160" />
        <path d="M0 420h60l24 24v120l24 24h70" />
        <path d="M1200 820h-140l-30-30H900" />
      </g>
      <g fill="var(--line)">
        <circle cx="780" cy="180" r="5" />
        <circle cx="820" cy="490" r="5" />
        <circle cx="400" cy="720" r="5" />
        <circle cx="140" cy="280" r="5" />
        <circle cx="278" cy="612" r="5" />
        <circle cx="900" cy="790" r="5" />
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
