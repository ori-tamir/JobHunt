import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog, getInterviews, getMyData, scoreContext } from "@/lib/data";
import { summarize } from "@/lib/scoring";
import { INTERVIEW_RESULT_LABEL, type InterviewLog } from "@/lib/types";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = { title: "יומן ראיונות" };

function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}.${m}.${y}`;
}

const button =
  "rounded-lg border px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-95";

export default async function InterviewsPage() {
  const [{ topics, tasks }, mine, logs] = await Promise.all([getCatalog(), getMyData(), getInterviews()]);
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const goalById = new Map(mine!.goals.map((g) => [g.id, g]));
  const summaries = summarize(topics, tasks, mine!.progress, mine!.states, scoreContext(mine!));
  const stillOpen = summaries.filter((s) => s.badInterviews > 0).sort((a, b) => b.badInterviews - a.badInterviews);
  const lessons = logs.filter((l) => l.lessons).slice(0, 3);
  const real = logs.filter((l) => l.kind !== "mock").length;

  return (
    <Shell>
      <header className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] text-accent-2" dir="ltr">INTERVIEW LOG</p>
          <h1 className="mt-1 text-3xl font-extrabold md:text-[44px]">יומן ראיונות</h1>
          <p className="mt-2 text-ink-soft">
            {logs.length
              ? `${real} ראיונות אמיתיים ו־${logs.length - real} ראיונות דמה. כל ראיון מלמד משהו.`
              : "אחרי כל ראיון, אמיתי או דמה, רושמים מה שאלו ומה הלך. נושא שהלך רע עולה בלוח שלך."}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/interviews/new" className={`${button} border-accent bg-accent text-paper hover:bg-accent-2 hover:shadow-[0_0_18px_var(--accent-soft)]`}>
            + רישום ראיון
          </Link>
          <Link href="/interviews/new?kind=mock" className={`${button} border-line text-ink-soft hover:border-accent-2 hover:text-accent-2`}>
            ראיון דמה
          </Link>
        </div>
      </header>

      {(stillOpen.length > 0 || lessons.length > 0) && (
        <div className="stagger mt-8 grid gap-4 md:grid-cols-2">
          {stillOpen.length > 0 && (
            <section className="rounded-2xl border border-warm/40 bg-surface p-5">
              <h2 className="font-bold text-warm">נושאים שחוזרים ללוח</h2>
              <p className="mt-1 text-xs text-muted">הלכו רע בראיון. יורדים מהרשימה אחרי שתתרגל אותם שוב.</p>
              <ul className="mt-3 space-y-2">
                {stillOpen.map((s) => (
                  <li key={s.topic.id} className="flex items-center justify-between gap-3">
                    <Link href={`/topics/${s.topic.slug}`} className="link-grow text-[15px] hover:text-accent-2">
                      {s.topic.name_he}
                    </Link>
                    <span className="shrink-0 font-mono text-[11px] text-warm" dir="ltr">
                      ×{s.badInterviews}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {lessons.length > 0 && (
            <section className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="font-bold">לקחים אחרונים</h2>
              <ul className="mt-3 space-y-3">
                {lessons.map((l) => (
                  <li key={l.id}>
                    <p className="border-s-2 border-accent/60 ps-3 text-[15px] leading-relaxed whitespace-pre-line" dir="auto">
                      {l.lessons}
                    </p>
                    <p className="mt-1 ps-3.5 font-mono text-[11px] text-muted">
                      {formatDate(l.date)} · {l.company_role ?? (l.kind === "mock" ? "ראיון דמה" : "ראיון")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {logs.length === 0 ? (
        <div className="rise mt-10 rounded-2xl border border-dashed border-line-strong p-8 text-center">
          <p className="text-lg font-semibold">היומן ריק</p>
          <p className="mt-1 text-ink-soft">
            עוד לא היה ראיון? אפשר להתחיל מ<Link href="/interviews/new?kind=mock" className="link-grow text-accent-2">ראיון דמה</Link>{" "}
            עם חבר, ולסמן איך היה עם <Link href="/habits" className="link-grow text-accent-2">ההרגלים</Link>.
          </p>
        </div>
      ) : (
        <ol className="stagger relative mt-10 space-y-4 border-trace md:border-s md:ps-6">
          {logs.map((l) => (
            <LogCard
              key={l.id}
              log={l}
              topicName={(id) => topicById.get(id)?.name_he ?? ""}
              goalColor={l.goal_id ? goalById.get(l.goal_id)?.color ?? null : null}
            />
          ))}
        </ol>
      )}
    </Shell>
  );
}

function LogCard({
  log,
  topicName,
  goalColor,
}: {
  log: InterviewLog;
  topicName: (id: number) => string;
  goalColor: string | null;
}) {
  const mock = log.kind === "mock";
  const kept = log.habits.filter((h) => h.kept).length;
  const notes = [
    { label: "הלך טוב", text: log.went_well },
    { label: "הלך פחות טוב", text: log.went_badly },
    { label: "לקחים", text: log.lessons },
  ].filter((n) => n.text);

  return (
    <li id={`log-${log.id}`} className="group relative scroll-mt-24">
      <span
        className="absolute top-6 -right-[29px] h-2.5 w-2.5 rounded-full border-2 border-paper max-md:hidden"
        style={{ background: goalColor ?? (mock ? "var(--muted)" : "var(--accent-2)") }}
      />
      <article className="rounded-2xl border border-line bg-surface p-5 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-line-strong md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px]" dir="ltr">
              <span className="text-muted">{formatDate(log.date)}</span>
              <span className={`rounded px-1.5 py-0.5 ${mock ? "border border-line text-muted" : "bg-accent-soft text-accent-2"}`}>
                {mock ? "MOCK" : "REAL"}
              </span>
            </div>
            <h3 className="mt-1.5 text-lg font-bold">{log.company_role ?? (mock ? "ראיון דמה" : "ראיון")}</h3>
            {log.stage && <p className="text-sm text-ink-soft">{log.stage}</p>}
          </div>
          <div className="flex items-center gap-3">
            {log.result && (
              <span
                className={`rounded-md px-2 py-0.5 text-xs ${
                  log.result === "passed"
                    ? "bg-accent-soft text-accent-2"
                    : log.result === "failed"
                      ? "bg-warm-soft text-warm"
                      : "border border-line text-muted"
                }`}
              >
                {INTERVIEW_RESULT_LABEL[log.result]}
              </span>
            )}
            <Link href={`/interviews/${log.id}`} className="text-sm text-muted transition-colors hover:text-accent-2">
              עריכה
            </Link>
          </div>
        </div>

        {log.asked && (
          <div className="mt-4">
            <p className="text-xs font-semibold text-muted">מה שאלו</p>
            <p className="mt-1 text-[15px] leading-relaxed whitespace-pre-line" dir="auto">
              {log.asked}
            </p>
          </div>
        )}

        {log.topics.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {log.topics.map((t) => (
              <span
                key={t.topic_id}
                className={`rounded-md px-2 py-0.5 text-xs ${t.went_badly ? "bg-warm-soft text-warm" : "border border-line text-ink-soft"}`}
              >
                {topicName(t.topic_id)}
              </span>
            ))}
          </div>
        )}

        {notes.length > 0 && (
          <div className="mt-4 grid gap-4 border-t border-trace pt-4 md:grid-cols-3">
            {notes.map((n) => (
              <div key={n.label}>
                <p className="text-xs font-semibold text-muted">{n.label}</p>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-ink-soft" dir="auto">
                  {n.text}
                </p>
              </div>
            ))}
          </div>
        )}

        {log.habits.length > 0 && (
          <div className="mt-4 flex items-center gap-2">
            <span className="flex gap-1">
              {log.habits.map((h) => (
                <span key={h.topic_id} className={`led ${h.kept ? "led-on" : "led-miss"}`} />
              ))}
            </span>
            <span className="text-xs text-muted">
              הרגלים: {kept} מתוך {log.habits.length}
            </span>
          </div>
        )}
      </article>
    </li>
  );
}
