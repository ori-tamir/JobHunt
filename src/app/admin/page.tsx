import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminData } from "@/lib/data";
import { Shell } from "@/components/Shell";
import { LinkCheckButton, SuggestionStatus } from "./AdminButtons";

export const metadata: Metadata = { title: "ניהול" };

function when(iso: string | null | undefined) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export default async function AdminPage() {
  const data = await getAdminData();
  if (!data) notFound();
  const { topics, tasks, suggestions, pendingChecks } = data;
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const broken = tasks.filter((t) => t.link_ok === false);
  const withLinks = tasks.filter((t) => t.url);
  const checked = withLinks.filter((t) => t.link_checked_at);
  const lastCheck = checked.map((t) => t.link_checked_at!).sort().at(-1);
  const taskCount = new Map<number, number>();
  for (const t of tasks) taskCount.set(t.topic_id, (taskCount.get(t.topic_id) ?? 0) + 1);
  const openSuggestions = suggestions.filter((s) => s.status === "new");
  const doneSuggestions = suggestions.filter((s) => s.status !== "new");

  return (
    <Shell>
      <header className="rise">
        <p className="font-mono text-[12px] text-accent-2" dir="ltr">ADMIN</p>
        <h1 className="mt-1 text-3xl font-extrabold md:text-[44px]">ניהול</h1>
        <p className="mt-2 text-ink-soft">
          {topics.length} נושאים, {tasks.length} משימות. השינויים כאן משפיעים על כל המשתמשים.
        </p>
      </header>

      <section className="rise mt-8 rounded-2xl border border-line bg-surface p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold">בדיקת קישורים</h2>
          <p className="font-mono text-[12px] text-muted" dir="ltr">
            {checked.length}/{withLinks.length} checked · last {when(lastCheck)}
          </p>
        </div>
        <p className="mt-1 text-sm text-muted">משימה עם קישור שבור יורדת מהלוח של הסטודנטים עד שמתקנים אותה.</p>
        <div className="mt-4">
          <LinkCheckButton pending={pendingChecks} />
        </div>
        {broken.length > 0 ? (
          <ul className="mt-5 divide-y divide-trace">
            {broken.map((t) => {
              const topic = topicById.get(t.topic_id);
              return (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      <span className="led led-miss me-2 inline-block align-middle" />
                      {t.title_he}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-muted" dir="ltr">
                      {t.url}
                    </p>
                  </div>
                  <Link href={`/admin/topics/${t.topic_id}#task-${t.id}`} className="link-grow shrink-0 text-sm text-accent-2">
                    תיקון ב{topic?.name_he ?? "נושא"}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-5 text-sm text-ink-soft">{checked.length ? "כל הקישורים שנבדקו תקינים." : "עוד לא רצה בדיקה."}</p>
        )}
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold">נושאים ומשימות</h2>
          <Link href="/admin/topics/new" className="link-grow text-sm text-accent-2">
            + נושא חדש
          </Link>
        </div>
        <ul className="stagger mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {topics.map((t) => (
            <li key={t.id}>
              <Link
                href={`/admin/topics/${t.id}`}
                className="flex items-center justify-between gap-3 px-5 py-3 transition-colors duration-200 hover:bg-trace/40"
              >
                <span className="min-w-0">
                  <span className="block truncate">{t.name_he}</span>
                  <span className="text-xs text-muted">
                    {t.domain?.name_he ?? "בלי תחום"}
                    {t.side === "habit" ? " · הרגל" : ""}
                  </span>
                </span>
                <span className={`shrink-0 font-mono text-[12px] ${taskCount.get(t.id) ? "text-muted" : "text-warm"}`} dir="ltr">
                  {taskCount.get(t.id) ?? 0} tasks
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold">הצעות מתיאורי משרה</h2>
        <p className="mt-1 text-sm text-muted">
          מונחים שהופיעו בתיאורי משרה ולא התאימו לאף נושא. מונח שחוזר הרבה שווה נושא חדש, או מילת מפתח ב־
          <span className="font-mono text-[12px]" dir="ltr">src/lib/keywords.ts</span>.
        </p>
        {openSuggestions.length === 0 ? (
          <p className="mt-4 text-sm text-ink-soft">אין הצעות חדשות.</p>
        ) : (
          <ul className="mt-4 divide-y divide-trace rounded-xl border border-line bg-surface px-5">
            {openSuggestions.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="font-mono text-sm" dir="ltr">
                  {s.term} <span className="text-muted">×{s.count}</span>
                </span>
                <SuggestionStatus id={s.id} status={s.status} />
              </li>
            ))}
          </ul>
        )}
        {doneSuggestions.length > 0 && (
          <details className="mt-3 text-sm text-muted">
            <summary className="cursor-pointer hover:text-ink">טופלו או נדחו ({doneSuggestions.length})</summary>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {doneSuggestions.map((s) => (
                <li key={s.id} className="rounded border border-line px-2 py-0.5 font-mono text-[12px]" dir="ltr">
                  {s.term}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </Shell>
  );
}
