"use client";

import { useState } from "react";
import { EnTag } from "@/components/Tag";

export type HabitRow = {
  id: number;
  name_he: string;
  name_en: string;
  why: string | null;
  /** newest first */
  recent: boolean[];
  focus: boolean;
};

/** Read-through list for the morning of an interview: tapping a habit lights its LED. */
export function HabitList({ habits }: { habits: HabitRow[] }) {
  const [read, setRead] = useState<Set<number>>(new Set());
  const toggle = (id: number) =>
    setRead((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <div className="mt-6 flex items-center gap-3">
        <span className="flex gap-1">
          {habits.map((h) => (
            <span key={h.id} className={`led ${read.has(h.id) ? "led-on" : ""}`} />
          ))}
        </span>
        <span className="text-sm text-muted">
          {read.size === habits.length ? "עברת על כולם. בהצלחה!" : `עברת על ${read.size} מתוך ${habits.length}. לחיצה מסמנת.`}
        </span>
      </div>
      <ol className="stagger mt-4 space-y-2.5">
        {habits.map((h, i) => {
          const on = read.has(h.id);
          const kept = h.recent.filter(Boolean).length;
          return (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => toggle(h.id)}
                aria-pressed={on}
                className={`group flex w-full items-start gap-4 rounded-xl border px-4 py-4 text-start transition-all duration-200 hover:-translate-y-0.5 md:px-5 ${
                  on ? "border-accent/70 bg-accent-soft/40" : "border-line bg-surface hover:border-line-strong"
                }`}
              >
                <span
                  className={`mt-0.5 w-7 shrink-0 font-mono text-lg leading-none tabular-nums transition-colors ${
                    on ? "text-accent-2" : "text-muted group-hover:text-ink-soft"
                  }`}
                  dir="ltr"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] leading-snug">{h.name_he}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-2">
                    <EnTag>{h.name_en}</EnTag>
                    {h.focus && <span className="rounded bg-warm-soft px-1.5 py-0.5 text-[11px] text-warm">להתמקד</span>}
                  </span>
                  {h.why && <span className="mt-2 block text-sm text-ink-soft">{h.why}</span>}
                </span>
                {h.recent.length > 0 && (
                  <span className="shrink-0 text-left">
                    <span className="flex justify-end gap-1" dir="ltr">
                      {h.recent.map((k, j) => (
                        <span key={j} className={`led ${k ? "led-on" : "led-miss"}`} />
                      ))}
                    </span>
                    <span className="mt-1.5 block font-mono text-[11px] text-muted" dir="ltr">
                      {kept}/{h.recent.length}
                    </span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
