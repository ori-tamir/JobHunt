"use client";

import { useMemo, useState, useTransition } from "react";
import { createGoal } from "@/app/actions";
import { matchJobDescription } from "@/lib/jd-match";
import { WEIGHT_LABEL, type GoalWeight } from "@/lib/types";

type T = { id: number; slug: string; name_he: string; name_en: string };
type Row = { slug: string; weight: GoalWeight; quote: string | null; on: boolean; fromRole: boolean };

const WEIGHTS: GoalWeight[] = ["essential", "important", "nice"];
const STAGES = ["ראיון טלפוני", "ראיון טכני ראשון", "ראיון טכני שני", "ראיון מנהל", "ראיון HR"];

const field =
  "mt-1.5 w-full rounded-lg border border-line bg-panel px-3.5 py-2.5 outline-none transition-colors duration-200 placeholder:text-muted/60 hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]";

export function NewJobForm({ topics, roleTopics }: { topics: T[]; roleTopics: Record<string, string[]> }) {
  const bySlug = useMemo(() => new Map(topics.map((t) => [t.slug, t])), [topics]);
  const [company, setCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [date, setDate] = useState("");
  const [stage, setStage] = useState("");
  const [jd, setJd] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [adding, setAdding] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function analyze() {
    const r = matchJobDescription(jd, roleTopics);
    setRole(r.role?.name_he ?? null);
    setRows(
      r.topics
        .filter((t) => bySlug.has(t.slug))
        .map((t) => ({ slug: t.slug, weight: t.weight, quote: t.quote, on: t.source === "text" || t.slug === "behavioral-prep", fromRole: t.source === "role" })),
    );
  }

  function update(slug: string, patch: Partial<Row>) {
    setRows((rs) => rs!.map((r) => (r.slug === slug ? { ...r, ...patch } : r)));
  }

  function save() {
    setError(null);
    if (!company.trim()) return setError("צריך למלא שם חברה.");
    const chosen = (rows ?? []).filter((r) => r.on);
    start(async () => {
      try {
        await createGoal({
          company,
          roleTitle,
          interviewDate: date || null,
          stage,
          jobDescription: jd,
          topics: chosen.map((r) => ({ topicId: bySlug.get(r.slug)!.id, weight: r.weight, quote: r.quote })),
        });
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
        setError("השמירה נכשלה. נסה שוב.");
      }
    });
  }

  const missing = topics.filter((t) => !rows?.some((r) => r.slug === t.slug));

  return (
    <div className="mt-8 space-y-5">
      <section className="grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 md:p-6">
        <label className="block text-sm font-semibold">
          חברה
          <input value={company} onChange={(e) => setCompany(e.target.value)} className={field} placeholder="למשל אינטל" />
        </label>
        <label className="block text-sm font-semibold">
          תפקיד
          <input value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} className={field} placeholder="למשל סטודנט לוולידציה" />
        </label>
        <label className="block text-sm font-semibold">
          תאריך הראיון <span className="font-normal text-muted">(לא חובה)</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${field} [color-scheme:dark]`} />
        </label>
        <label className="block text-sm font-semibold">
          שלב
          <input list="stages" value={stage} onChange={(e) => setStage(e.target.value)} className={field} placeholder="למשל ראיון טכני ראשון" />
          <datalist id="stages">
            {STAGES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 md:p-6">
        <label className="block text-sm font-semibold" htmlFor="jd">
          תיאור המשרה
        </label>
        <textarea
          id="jd"
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          rows={9}
          dir="auto"
          placeholder="להדביק כאן את כל הטקסט של המודעה, כולל דרישות ויתרונות"
          className={`${field} resize-y leading-relaxed`}
        />
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={analyze}
            disabled={jd.trim().length < 20}
            className="rounded-lg border border-accent px-4 py-2 text-sm font-semibold text-accent-2 transition-all duration-200 hover:bg-accent-soft active:scale-95 disabled:opacity-40"
          >
            זיהוי נושאים
          </button>
          <span className="text-xs text-muted">הזיהוי לפי מילות מפתח. בדוק את הרשימה ותקן לפי הצורך.</span>
        </div>
      </section>

      {rows && (
        <section className="rise rounded-2xl border border-line bg-surface p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">נושאים שזוהו</h2>
            {role && <p className="text-sm text-muted">נראה כמו תפקיד: <span className="text-accent-2">{role}</span></p>}
          </div>
          {rows.length === 0 && <p className="mt-3 text-sm text-muted">לא נמצאו מילות מפתח. אפשר להוסיף נושאים ידנית למטה.</p>}
          <ul className="mt-4 divide-y divide-trace">
            {rows.map((r) => {
              const t = bySlug.get(r.slug)!;
              return (
                <li key={r.slug} className={`py-3 transition-opacity duration-200 ${r.on ? "" : "opacity-45"}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="checkbox"
                      checked={r.on}
                      onChange={(e) => update(r.slug, { on: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent)]"
                      aria-label={t.name_he}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{t.name_he}</p>
                      <p className="font-mono text-[11px] text-muted" dir="ltr">
                        {t.name_en}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      {WEIGHTS.map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => update(r.slug, { weight: w, on: true })}
                          className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                            r.weight === w ? "border-accent bg-accent-soft text-accent-2" : "border-line text-muted hover:text-ink"
                          }`}
                        >
                          {WEIGHT_LABEL[w]}
                        </button>
                      ))}
                    </div>
                  </div>
                  {r.quote ? (
                    <p className="mt-1.5 border-s-2 border-accent/50 ps-3 text-sm text-ink-soft" dir="auto">
                      {r.quote}
                    </p>
                  ) : r.fromRole ? (
                    <p className="mt-1 text-xs text-muted">{r.slug === "behavioral-prep" ? "נדרש בכל ראיון" : "נפוץ בתפקיד הזה, לא מופיע בתיאור"}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {missing.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <select
                value={adding}
                onChange={(e) => setAdding(e.target.value)}
                className="rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-accent"
              >
                <option value="">הוספת נושא...</option>
                {missing.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name_he}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!adding}
                onClick={() => {
                  setRows([...(rows ?? []), { slug: adding, weight: "important", quote: null, on: true, fromRole: false }]);
                  setAdding("");
                }}
                className="rounded-lg border border-line px-3 py-2 text-sm text-ink-soft transition-colors hover:border-accent-2 hover:text-accent-2 disabled:opacity-40"
              >
                הוספה
              </button>
            </div>
          )}
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={save}
          disabled={pending}
          className="rounded-lg bg-accent px-6 py-3 font-bold text-accent-ink transition-all duration-200 hover:bg-accent-2 hover:shadow-[0_0_20px_-2px_var(--accent)] active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? "שומר..." : "יצירת תוכנית למשרה"}
        </button>
        {!rows && <span className="text-sm text-muted">אפשר גם בלי תיאור, ולהוסיף נושאים אחר כך.</span>}
        {error && <span className="text-sm text-warm">{error}</span>}
      </div>
    </div>
  );
}
