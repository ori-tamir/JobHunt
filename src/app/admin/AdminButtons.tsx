"use client";

import { useState, useTransition } from "react";
import { adminSetSuggestion, adminStartLinkCheck } from "@/app/actions";

export function LinkCheckButton({ pending: waiting }: { pending: number }) {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState<number | null>(null);
  const [error, setError] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(false);
            try {
              setSent(await adminStartLinkCheck());
            } catch {
              setError(true);
            }
          })
        }
        className="rounded-lg border border-accent px-4 py-2 text-sm font-semibold text-accent-2 transition-all duration-200 hover:bg-accent-soft active:scale-95 disabled:opacity-40"
      >
        {pending ? "שולח..." : "בדיקה עכשיו"}
      </button>
      <span className="text-xs text-muted">
        {error
          ? "הבדיקה לא התחילה."
          : sent !== null
            ? `נשלחו ${sent} בדיקות. התוצאות ייכנסו כשתרענן את הדף בעוד דקה.`
            : waiting > 0
              ? `${waiting} בדיקות עוד מחכות לתשובה.`
              : "רצה לבד בכל יום ראשון ב־5 בבוקר."}
      </span>
    </div>
  );
}

const STATUS = [
  ["new", "חדש"],
  ["added", "טופל"],
  ["ignored", "לא רלוונטי"],
] as const;

export function SuggestionStatus({ id, status }: { id: number; status: string }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex gap-1 transition-opacity ${pending ? "opacity-50" : ""}`}>
      {STATUS.map(([s, label]) => (
        <button
          key={s}
          type="button"
          disabled={pending || s === status}
          onClick={() => start(() => adminSetSuggestion(id, s))}
          className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
            s === status ? "border-accent bg-accent-soft text-accent-2" : "border-line text-muted hover:text-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
