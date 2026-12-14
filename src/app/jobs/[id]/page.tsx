import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog, getInterviews, getMyData, scoreContext } from "@/lib/data";
import { daysUntil, pickNext, summarize } from "@/lib/scoring";
import { WEIGHT_LABEL } from "@/lib/types";
import { Shell } from "@/components/Shell";
import { NextTaskCard } from "@/components/NextTaskCard";
import { Leds } from "@/components/Board";
import { JobControls, AddTopic, RemoveTopic } from "./JobControls";

export async function generateMetadata({ params }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const mine = await getMyData();
  return { title: mine?.goals.find((g) => g.id === id)?.company ?? "משרה" };
}

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const [{ topics, tasks }, mine, allLogs] = await Promise.all([getCatalog(), getMyData(), getInterviews()]);
  const goal = mine!.goals.find((g) => g.id === id);
  if (!goal) notFound();
  const logs = allLogs.filter((l) => l.goal_id === goal.id);

  const inGoal = new Set(goal.topics.map((t) => t.topic_id));
  const summaries = summarize(
    topics.filter((t) => inGoal.has(t.id)),
    tasks,
    mine!.progress,
    mine!.states,
    { ...scoreContext(mine!), focusGoal: goal },
  );
  const order = { essential: 0, important: 1, nice: 2 } as const;
  summaries.sort((a, b) => order[a.goalWeight!] - order[b.goalWeight!] || b.score - a.score);
  const next = pickNext(summaries);
  const done = summaries.reduce((n, s) => n + s.done, 0);
  const total = summaries.reduce((n, s) => n + s.total, 0);
  const minutesLeft = summaries.filter((s) => s.status !== "closed").reduce((n, s) => n + s.minutesLeft, 0);
  const days = daysUntil(goal.interview_date);
  const color = goal.color ?? "var(--accent-2)";
  const closed = goal.status === "closed";

  return (
    <Shell>
      <header className="rise">
        <div className="flex items-center gap-2 font-mono text-[12px]" dir="ltr" style={{ color }}>
          <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
          JOB PLAN{closed ? " · CLOSED" : ""}
        </div>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold leading-tight md:text-[44px]">{goal.company}</h1>
            <p className="mt-1 text-ink-soft">
              {[goal.role_title, goal.stage].filter(Boolean).join(" · ") || "בלי תפקיד ושלב"}
            </p>
          </div>
          {days !== null && days >= 0 && (
            <div className="text-left">
              <p className="font-mono text-5xl leading-none tabular-nums" style={{ color }}>
                {days}
              </p>
              <p className="mt-1 text-sm text-muted">{days === 0 ? "הראיון היום" : days === 1 ? "יום לראיון" : "ימים לראיון"}</p>
            </div>
          )}
        </div>
        <div className="mt-4 h-px" style={{ background: `linear-gradient(to left, ${color}, transparent)` }} />
        <p className="mt-3 text-sm text-muted">
          {done} מתוך {total} משימות · כ־{Math.round(minutesLeft / 60)} שעות עבודה נשארו
          {days !== null && days > 0 && mine!.profile.daily_minutes
            ? ` · יש לך כ־${Math.round((days * mine!.profile.daily_minutes) / 60)} שעות עד הראיון`
            : ""}
        </p>
      </header>

      <div className="mt-8">
        {next?.nextTask && !closed ? (
          <NextTaskCard task={next.nextTask} topic={next.topic} position={next.done + 1} of={next.total} />
        ) : (
          <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center text-ink-soft">
            {closed ? "המשרה סגורה. ההתקדמות נשמרה בכל האתר." : summaries.length === 0 ? "עוד אין נושאים במשרה הזו. אפשר להוסיף למטה." : "כל המשימות של המשרה הזו בוצעו."}
          </div>
        )}
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold">הנושאים של המשרה</h2>
        <p className="mt-1 text-sm text-muted">סימון משימה כאן מתעדכן בכל האתר.</p>
        <ul className="stagger mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {summaries.map((s) => (
            <li key={s.topic.id} className="group relative px-5 py-4 transition-colors duration-200 hover:bg-trace/40">
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/topics/${s.topic.slug}`} className="font-semibold transition-colors hover:text-accent-2">
                      {s.topic.name_he}
                    </Link>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[11px] ${
                        s.goalWeight === "essential" ? "bg-accent-soft text-accent-2" : "border border-line text-muted"
                      }`}
                    >
                      {WEIGHT_LABEL[s.goalWeight!]}
                    </span>
                  </div>
                  {s.reasonQuote && (
                    <p className="mt-1.5 border-s-2 ps-3 text-sm text-ink-soft" dir="auto" style={{ borderColor: color }}>
                      {s.reasonQuote}
                    </p>
                  )}
                </div>
                <div className="shrink-0">
                  {s.total ? (
                    <>
                      <Leds states={s.leds} label={`${s.done} מתוך ${s.total}`} />
                      <p className="mt-1.5 font-mono text-[11px] text-muted" dir="ltr">
                        {s.done}/{s.total}
                      </p>
                    </>
                  ) : (
                    <p className="font-mono text-[11px] text-muted">SOON</p>
                  )}
                </div>
                <RemoveTopic goalId={goal.id} topicId={s.topic.id} />
              </div>
            </li>
          ))}
        </ul>
        <AddTopic
          goalId={goal.id}
          options={topics.filter((t) => t.side !== "habit" && !inGoal.has(t.id)).map((t) => ({ id: t.id, name_he: t.name_he }))}
        />
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-extrabold">ראיונות במשרה הזו</h2>
          <Link href={`/interviews/new?job=${goal.id}`} className="link-grow text-sm text-accent-2">
            + רישום ראיון
          </Link>
        </div>
        {logs.length === 0 ? (
          <p className="mt-2 text-sm text-muted">אחרי הראיון, רושמים כאן מה שאלו. נושא שהלך רע יקבל עדיפות.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {logs.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/interviews#log-${l.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3 transition-colors duration-200 hover:border-line-strong"
                >
                  <span className="min-w-0 truncate">
                    {l.stage ?? "ראיון"}
                    {l.lessons && <span className="text-muted"> · {l.lessons.split("\n")[0]}</span>}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-muted" dir="ltr">
                    {l.date.split("-").reverse().join(".")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <JobControls goalId={goal.id} closed={closed} interviewDate={goal.interview_date} stage={goal.stage} />
    </Shell>
  );
}
