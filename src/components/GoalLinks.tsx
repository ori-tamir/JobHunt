"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type G = { id: string; company: string; role_title: string | null; color: string | null; days: number | null };

export function GoalLinks({ goals }: { goals: G[] }) {
  const path = usePathname();
  return (
    <nav className="mt-2 flex flex-col gap-0.5">
      {goals.map((g) => {
        const active = path === `/jobs/${g.id}`;
        const color = g.color ?? "var(--accent-2)";
        return (
          <Link
            key={g.id}
            href={`/jobs/${g.id}`}
            className={`group flex items-center gap-2.5 rounded-md px-3 py-2 text-[15px] transition-colors duration-200 ${
              active ? "bg-trace text-ink" : "text-ink-soft hover:bg-trace/50 hover:text-ink"
            }`}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full transition-shadow duration-300 group-hover:shadow-[0_0_8px_currentColor]"
              style={{ background: color, color }}
            />
            <span className="min-w-0 flex-1 truncate">
              {g.company}
              {g.role_title && <span className="text-muted"> · {g.role_title}</span>}
            </span>
            {g.days !== null && g.days >= 0 && (
              <span className="font-mono text-[11px]" style={{ color }} dir="ltr">
                {g.days}d
              </span>
            )}
          </Link>
        );
      })}
      <Link
        href="/jobs/new"
        className={`mt-1 rounded-md border border-dashed px-3 py-2 text-sm transition-colors duration-200 ${
          path === "/jobs/new" ? "border-accent text-accent-2" : "border-line-strong text-muted hover:border-accent hover:text-accent-2"
        }`}
      >
        + הוספת משרה
      </Link>
    </nav>
  );
}
