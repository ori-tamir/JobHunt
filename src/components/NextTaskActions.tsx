"use client";

import { useEffect, useState, useTransition } from "react";
import { setTaskResult } from "@/app/actions";
import { RESULT_LABEL, type TaskResult } from "@/lib/types";

export function NextTaskActions({ taskId, url }: { taskId: number; url: string | null }) {
  const [opened, setOpened] = useState(false);
  const [back, setBack] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!opened) return;
    const onFocus = () => setBack(true);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [opened]);

  const mark = (r: TaskResult) => start(() => setTaskResult(taskId, r));

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setOpened(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 font-bold text-accent-ink transition-all duration-200 hover:gap-3 hover:bg-accent-2 hover:shadow-[0_0_18px_-2px_var(--accent)] active:scale-[0.98]"
        >
          פתיחת המשימה <span aria-hidden>↗</span>
        </a>
      )}
      <div className={`flex flex-wrap items-center gap-1.5 transition-opacity duration-300 ${pending ? "opacity-50" : ""}`}>
        {back && <span className="rise ml-1 text-sm font-semibold text-accent-2">איך הלך?</span>}
        {(["alone", "hint", "no"] as TaskResult[]).map((r) => (
          <button
            key={r}
            disabled={pending}
            onClick={() => mark(r)}
            className="rounded-lg border border-line px-3.5 py-2 text-sm text-ink-soft transition-all duration-200 hover:border-accent-2 hover:text-accent-2 active:scale-95"
          >
            {RESULT_LABEL[r]}
          </button>
        ))}
      </div>
    </div>
  );
}
