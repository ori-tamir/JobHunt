"use client";

import { useState, useTransition } from "react";
import { deleteInterview, saveInterview } from "@/app/actions";
import {
  INTERVIEW_RESULT_LABEL,
  KIND_LABEL,
  type InterviewKind,
  type InterviewLog,
  type InterviewResult,
} from "@/lib/types";

const field =
  "mt-1.5 w-full rounded-lg border border-line bg-panel px-3.5 py-2.5 font-normal outline-none transition-colors duration-200 placeholder:text-muted/60 hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]";
const chip = (on: boolean, tone: "accent" | "warm" = "accent") =>
  `rounded-md border px-2.5 py-1 text-xs transition-all duration-200 active:scale-95 ${
    on
      ? tone === "warm"
        ? "border-warm bg-warm-soft text-warm"
        : "border-accent bg-accent-soft text-accent-2"
      : "border-line text-muted hover:border-line-strong hover:text-ink"
  }`;

type Option = { id: number; name_he: string };
type GoalOption = { id: string; label: string };

function isRedirect(e: unknown) {
  return Boolean(e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT"));
}

export function InterviewForm({
  topics,
  habits,
  goals,
  initial,
  today,
  defaultKind = "real",
  defaultGoalId = null,
}: {
  topics: Option[];
  habits: Option[];
  goals: GoalOption[];
  initial?: InterviewLog;
  today: string;
  defaultKind?: InterviewKind;
  defaultGoalId?: string | null;
}) {
  const [kind, setKind] = useState<InterviewKind>(initial?.kind ?? defaultKind);
  const [goalId, setGoalId] = useState(initial ? initial.goal_id ?? "" : defaultGoalId ?? "");
  const [companyRole, setCompanyRole] = useState(
    initial?.company_role ?? goals.find((g) => g.id === defaultGoalId)?.label ?? "",
  );
  const [stage, setStage] = useState(initial?.stage ?? "");
  const [date, setDate] = useState(initial?.date ?? today);
  const [asked, setAsked] = useState(initial?.asked ?? "");
  const [wentWell, setWentWell] = useState(initial?.went_well ?? "");
  const [wentBadly, setWentBadly] = useState(initial?.went_badly ?? "");
  const [lessons, setLessons] = useState(initial?.lessons ?? "");
  const [result, setResult] = useState<InterviewResult | null>(initial?.result ?? (initial ? null : "pending"));
  const [linked, setLinked] = useState<{ topicId: number; wentBadly: boolean }[]>(
    initial?.topics.map((t) => ({ topicId: t.topic_id, wentBadly: t.went_badly })) ?? [],
  );
  const [habitMarks, setHabitMarks] = useState<Map<number, boolean>>(
    new Map(initial?.habits.map((h) => [h.topic_id, h.kept]) ?? []),
  );
  const [adding, setAdding] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const topicName = new Map(topics.map((t) => [t.id, t.name_he]));
  const available = topics.filter((t) => !linked.some((l) => l.topicId === t.id));

  function pickGoal(id: string) {
    setGoalId(id);
    const g = goals.find((x) => x.id === id);
    if (g && !companyRole.trim()) setCompanyRole(g.label);
  }

  function markHabit(id: number, kept: boolean) {
    setHabitMarks((prev) => {
      const next = new Map(prev);
      if (next.get(id) === kept) next.delete(id);
      else next.set(id, kept);
      return next;
    });
  }

  function submit() {
    setError(null);
    if (!date) return setError("חסר תאריך.");
    start(async () => {
      try {
        await saveInterview({
          id: initial?.id,
          goalId: goalId || null,
          companyRole,
          kind,
          stage,
          date,
          asked,
          wentWell,
          wentBadly,
          lessons,
          result: kind === "mock" ? null : result,
          topics: linked,
          habits: [...habitMarks.entries()].map(([topicId, kept]) => ({ topicId, kept })),
        });
      } catch (e) {
        if (isRedirect(e)) throw e;
        setError("השמירה נכשלה. נסה שוב.");
      }
    });
  }

  function remove() {
    if (!initial) return;
    start(async () => {
      try {
        await deleteInterview(initial.id);
      } catch (e) {
        if (isRedirect(e)) throw e;
        setError("המחיקה נכשלה.");
      }
    });
  }

  return (
    <div className="mt-8 space-y-5">
      <section className="grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 md:p-6">
        <div className="sm:col-span-2">
          <p className="text-sm font-semibold">סוג</p>
          <div className="mt-2 flex gap-2">
            {(["real", "mock"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setKind(k)} className={chip(kind === k)}>
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
        </div>
        <label className="block text-sm font-semibold">
          תאריך
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${field} [color-scheme:dark]`} />
        </label>
        {goals.length > 0 && (
          <label className="block text-sm font-semibold">
            משרה <span className="font-normal text-muted">(לא חובה)</span>
            <select value={goalId} onChange={(e) => pickGoal(e.target.value)} className={field}>
              <option value="">בלי משרה</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-sm font-semibold">
          חברה ותפקיד
          <input
            value={companyRole}
            onChange={(e) => setCompanyRole(e.target.value)}
            className={field}
            placeholder={kind === "mock" ? "למשל ראיון דמה עם חבר" : "למשל אינטל, סטודנט לוולידציה"}
          />
        </label>
        <label className="block text-sm font-semibold">
          שלב
          <input
            list="interview-stages"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className={field}
            placeholder="למשל ראיון טכני ראשון"
          />
          <datalist id="interview-stages">
            <option value="שיחת טלפון" />
            <option value="ראיון טכני ראשון" />
            <option value="ראיון טכני שני" />
            <option value="ראיון עם מנהל" />
            <option value="משאבי אנוש" />
          </datalist>
        </label>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 md:p-6">
        <label className="block text-sm font-semibold">
          מה שאלו
          <textarea
            value={asked}
            onChange={(e) => setAsked(e.target.value)}
            rows={5}
            dir="auto"
            className={`${field} resize-y leading-relaxed`}
            placeholder="כל שאלה בשורה. גם שאלות אישיות ושאלות על פרויקטים."
          />
        </label>

        <div className="mt-5">
          <p className="text-sm font-semibold">באילו נושאים השאלות נגעו?</p>
          <p className="mt-0.5 text-xs text-muted">נושא שסימנת שהלך רע עולה בסדר העדיפויות, עד שתתרגל אותו שוב.</p>
          {linked.length > 0 && (
            <ul className="mt-3 divide-y divide-trace">
              {linked.map((l) => (
                <li key={l.topicId} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1 text-[15px]">{topicName.get(l.topicId)}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setLinked((xs) => xs.map((x) => (x.topicId === l.topicId ? { ...x, wentBadly: false } : x)))}
                      className={chip(!l.wentBadly)}
                    >
                      הלך טוב
                    </button>
                    <button
                      type="button"
                      onClick={() => setLinked((xs) => xs.map((x) => (x.topicId === l.topicId ? { ...x, wentBadly: true } : x)))}
                      className={chip(l.wentBadly, "warm")}
                    >
                      הלך רע
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="הסרה"
                    onClick={() => setLinked((xs) => xs.filter((x) => x.topicId !== l.topicId))}
                    className="rounded-md p-1 text-muted transition-colors hover:text-warm"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                      <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {available.length > 0 && (
            <select
              value={adding}
              onChange={(e) => {
                const id = Number(e.target.value);
                if (id) setLinked((xs) => [...xs, { topicId: id, wentBadly: false }]);
                setAdding("");
              }}
              className="mt-3 rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none transition-colors hover:border-line-strong focus:border-accent"
            >
              <option value="">+ קישור לנושא...</option>
              {available.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name_he}
                </option>
              ))}
            </select>
          )}
        </div>
      </section>

      <section className="grid gap-4 rounded-2xl border border-line bg-surface p-5 md:grid-cols-3 md:p-6">
        <label className="block text-sm font-semibold">
          מה הלך טוב
          <textarea value={wentWell} onChange={(e) => setWentWell(e.target.value)} rows={4} dir="auto" className={`${field} resize-y`} />
        </label>
        <label className="block text-sm font-semibold">
          מה הלך פחות טוב
          <textarea value={wentBadly} onChange={(e) => setWentBadly(e.target.value)} rows={4} dir="auto" className={`${field} resize-y`} />
        </label>
        <label className="block text-sm font-semibold">
          לקחים לפעם הבאה
          <textarea
            value={lessons}
            onChange={(e) => setLessons(e.target.value)}
            rows={4}
            dir="auto"
            className={`${field} resize-y`}
            placeholder="משפט אחד שתרצה לקרוא לפני הראיון הבא"
          />
        </label>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 md:p-6">
        <p className="text-sm font-semibold">איך היה עם ההרגלים?</p>
        <p className="mt-0.5 text-xs text-muted">מה שלא תסמן לא נספר.</p>
        <ul className="mt-3 divide-y divide-trace">
          {habits.map((h) => {
            const mark = habitMarks.get(h.id);
            return (
              <li key={h.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1 text-[15px] leading-snug">{h.name_he}</span>
                <div className="flex gap-1">
                  <button type="button" onClick={() => markHabit(h.id, true)} className={chip(mark === true)}>
                    עשיתי
                  </button>
                  <button type="button" onClick={() => markHabit(h.id, false)} className={chip(mark === false, "warm")}>
                    שכחתי
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {kind === "real" && (
        <section className="rounded-2xl border border-line bg-surface p-5 md:p-6">
          <p className="text-sm font-semibold">תוצאה</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["pending", "passed", "failed"] as const).map((r) => (
              <button key={r} type="button" onClick={() => setResult(r)} className={chip(result === r)}>
                {INTERVIEW_RESULT_LABEL[r]}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-bold text-paper transition-all duration-200 hover:bg-accent-2 hover:shadow-[0_0_18px_var(--accent-soft)] active:scale-95 disabled:opacity-50"
        >
          {pending ? "שומר..." : initial ? "שמירת שינויים" : "שמירה ביומן"}
        </button>
        {initial && (
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:text-warm disabled:opacity-50"
          >
            מחיקת הרשומה
          </button>
        )}
        {error && <p className="text-sm text-warm">{error}</p>}
      </div>
    </div>
  );
}
