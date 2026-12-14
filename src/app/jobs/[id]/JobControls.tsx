"use client";

import { useState, useTransition } from "react";
import { addGoalTopic, removeGoalTopic, setGoalStatus, updateGoalDetails } from "@/app/actions";

export function RemoveTopic({ goalId, topicId }: { goalId: string; topicId: number }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(() => removeGoalTopic(goalId, topicId))}
      disabled={pending}
      aria-label="הסרה מהמשרה"
      title="הסרה מהמשרה"
      className="rounded-md p-1 text-muted opacity-0 transition-all duration-200 group-hover:opacity-100 hover:text-warm focus:opacity-100 disabled:opacity-30"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" />
      </svg>
    </button>
  );
}

export function AddTopic({ goalId, options }: { goalId: string; options: { id: number; name_he: string }[] }) {
  const [value, setValue] = useState("");
  const [pending, start] = useTransition();
  if (!options.length) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <select
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-accent"
      >
        <option value="">הוספת נושא למשרה...</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name_he}
          </option>
        ))}
      </select>
      <button
        disabled={!value || pending}
        onClick={() => start(async () => {
          await addGoalTopic(goalId, Number(value), "important");
          setValue("");
        })}
        className="rounded-lg border border-line px-3 py-2 text-sm text-ink-soft transition-colors hover:border-accent-2 hover:text-accent-2 disabled:opacity-40"
      >
        הוספה
      </button>
    </div>
  );
}

export function JobControls({
  goalId,
  closed,
  interviewDate,
  stage,
}: {
  goalId: string;
  closed: boolean;
  interviewDate: string | null;
  stage: string | null;
}) {
  const [date, setDate] = useState(interviewDate ?? "");
  const [st, setSt] = useState(stage ?? "");
  const [pending, start] = useTransition();
  const dirty = date !== (interviewDate ?? "") || st !== (stage ?? "");
  const input =
    "mt-1 w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none transition-colors focus:border-accent";

  return (
    <footer className="mt-12 border-t border-trace pt-6">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-sm text-muted">
          תאריך הראיון
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${input} [color-scheme:dark]`} />
        </label>
        <label className="text-sm text-muted">
          שלב
          <input value={st} onChange={(e) => setSt(e.target.value)} className={input} placeholder="למשל ראיון טכני שני" />
        </label>
        <button
          disabled={!dirty || pending}
          onClick={() => start(() => updateGoalDetails(goalId, { interviewDate: date || null, stage: st }))}
          className="rounded-lg border border-accent px-4 py-2 text-sm text-accent-2 transition-all hover:bg-accent-soft active:scale-95 disabled:border-line disabled:text-muted disabled:opacity-60"
        >
          עדכון
        </button>
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-sm text-muted">{closed ? "המשרה סגורה ולא משפיעה על המשימה הבאה." : "הראיון נגמר? סוגרים את המשרה, וההתקדמות נשארת."}</p>
        <button
          disabled={pending}
          onClick={() => start(() => setGoalStatus(goalId, closed ? "open" : "closed"))}
          className="shrink-0 rounded-lg border border-line px-4 py-2 text-sm text-ink-soft transition-all hover:border-accent-2 hover:text-accent-2 active:scale-95"
        >
          {closed ? "פתיחה מחדש" : "סגירת המשרה"}
        </button>
      </div>
    </footer>
  );
}
