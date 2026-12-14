"use client";

import { useEffect, useOptimistic, useState, useTransition } from "react";
import { saveTaskNote, setTaskResult } from "@/app/actions";
import { DIFFICULTY_LABEL, RESULT_LABEL, TYPE_LABEL, type Progress, type Task, type TaskResult } from "@/lib/types";
import { EnTag } from "./Tag";

const RESULTS: TaskResult[] = ["alone", "hint", "no"];

export function TaskRow({
  task,
  index,
  progress,
  isNext,
  signedIn,
  extra,
}: {
  task: Task;
  index: number;
  progress: Progress | undefined;
  isNext: boolean;
  signedIn: boolean;
  /** extra controls shown next to the result buttons */
  extra?: React.ReactNode;
}) {
  const [result, setOptimisticResult] = useOptimistic<TaskResult | null>(progress?.result ?? (progress?.done ? "alone" : null));
  const [pending, startTransition] = useTransition();
  const [awaiting, setAwaiting] = useState(false);
  const [asking, setAsking] = useState(false);
  const [notesOpen, setNotesOpen] = useState(Boolean(progress?.my_notes));
  const [note, setNote] = useState(progress?.my_notes ?? "");
  const [savedNote, setSavedNote] = useState(progress?.my_notes ?? "");

  // After the student opens the link and comes back to this tab, ask how it went.
  useEffect(() => {
    if (!awaiting) return;
    const onFocus = () => {
      setAsking(true);
      setAwaiting(false);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [awaiting]);

  function choose(r: TaskResult) {
    const next = result === r ? null : r;
    setAsking(false);
    startTransition(async () => {
      setOptimisticResult(next);
      await setTaskResult(task.id, next);
    });
  }

  const done = result !== null && result !== "no";

  return (
    <li
      className={`group relative rounded-xl border bg-surface px-4 py-4 transition-all duration-300 ease-out-soft hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_14px_30px_-18px_#000] sm:px-5 ${
        isNext ? "pins border-accent/70" : "border-line"
      } ${asking ? "ring-1 ring-accent-2/60" : ""}`}
    >
      <div className="flex gap-4">
        <div
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors duration-300 ${
            done
              ? "border-accent-2 bg-accent-2 text-accent-ink shadow-[0_0_12px_var(--accent)]"
              : result === "no"
                ? "border-warm/70 text-warm"
                : "border-line-strong font-mono text-muted"
          }`}
        >
          {done ? (
            <svg key="check" width="14" height="14" viewBox="0 0 14 14" className="pop" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path className="check-path" d="M3 7.5l2.5 2.5L11 4.5" />
            </svg>
          ) : (
            index + 1
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span>{TYPE_LABEL[task.type]}</span>
            <span aria-hidden>·</span>
            <span>{DIFFICULTY_LABEL[task.difficulty]}</span>
            {task.est_minutes && (
              <>
                <span aria-hidden>·</span>
                <span>כ־{task.est_minutes} דק׳</span>
              </>
            )}
            {task.languages.map((l) => (
              <EnTag key={l}>{l}</EnTag>
            ))}
            {isNext && <span className="rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[11px] text-accent-2">NEXT</span>}
          </div>

          {task.url ? (
            <a
              href={task.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => signedIn && setAwaiting(true)}
              className={`mt-1.5 inline-flex items-start gap-1.5 text-[17px] font-semibold leading-snug ${done ? "text-ink-soft" : "text-ink"} hover:text-accent-2 transition-colors`}
            >
              <span className="link-grow">{task.title_he}</span>
              <svg width="12" height="12" viewBox="0 0 12 12" className="mt-1.5 shrink-0 text-muted transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                <path d="M9 3L3 9M9 3H4.5M9 3v4.5" />
              </svg>
            </a>
          ) : (
            <p className="mt-1.5 text-[17px] font-semibold leading-snug">{task.title_he}</p>
          )}

          {task.note_he && <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{task.note_he}</p>}

          {signedIn && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {asking && <span className="ml-1 text-sm font-semibold text-accent-2 rise">איך הלך?</span>}
              {RESULTS.map((r) => {
                const selected = result === r;
                return (
                  <button
                    key={r}
                    onClick={() => choose(r)}
                    disabled={pending}
                    aria-pressed={selected}
                    className={`rounded-lg border px-3 py-1 text-sm transition-all duration-200 active:scale-95 ${
                      selected
                        ? r === "no"
                          ? "border-warm/60 bg-warm-soft text-warm"
                          : "border-accent bg-accent text-accent-ink"
                        : "border-line text-ink-soft hover:border-accent-2 hover:text-accent-2"
                    }`}
                  >
                    {RESULT_LABEL[r]}
                  </button>
                );
              })}
              {extra}
              <button
                onClick={() => setNotesOpen((o) => !o)}
                className="mr-auto rounded-lg px-2.5 py-1 text-sm text-muted transition-colors hover:text-accent-2"
              >
                {notesOpen ? "הסתרת הערות" : savedNote ? "ההערות שלי" : "+ הערה"}
              </button>
            </div>
          )}

          {signedIn && notesOpen && (
            <div className="rise mt-3">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onBlur={() => {
                  if (note === savedNote) return;
                  setSavedNote(note);
                  startTransition(() => saveTaskNote(task.id, note));
                }}
                rows={2}
                placeholder="מה למדתי, איפה נתקעתי, מה לזכור לראיון"
                className="w-full resize-y rounded-lg border border-line bg-panel px-3 py-2 text-[15px] leading-relaxed outline-none transition-colors placeholder:text-muted/70 focus:border-accent/60"
              />
              <p className="mt-1 text-xs text-muted">{note !== savedNote ? "נשמר כשיוצאים מהשדה" : savedNote ? "נשמר" : ""}</p>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
