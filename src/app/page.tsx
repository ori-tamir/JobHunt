import Link from "next/link";
import { getCatalog, getInterviews, getMyData, getUser, scoreContext } from "@/lib/data";
import { daysUntil, pickNext, summarize } from "@/lib/scoring";
import { Shell, Logo } from "@/components/Shell";
import { ProgressBar } from "@/components/ProgressBar";
import { NextTaskCard } from "@/components/NextTaskCard";
import { EnTag } from "@/components/Tag";
import { Leds, Traces } from "@/components/Board";

export default async function Home() {
  const user = await getUser();
  if (!user) return <Landing />;

  const [{ topics, tasks }, mine, logs] = await Promise.all([getCatalog(), getMyData(), getInterviews()]);
  const summaries = summarize(topics, tasks, mine!.progress, mine!.states, scoreContext(mine!));
  const learnable = summaries.filter((s) => s.total > 0);
  const next = pickNext(learnable);
  const done = learnable.reduce((n, s) => n + s.done, 0);
  const total = learnable.reduce((n, s) => n + s.total, 0);
  const minutesLeft = learnable.filter((s) => s.status !== "closed").reduce((n, s) => n + s.minutesLeft, 0);
  const weakest = [...learnable].filter((s) => s.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
  const name = mine!.profile.display_name?.split(" ")[0];
  const openGoals = mine!.goals.filter((g) => g.status === "open");
  // an interview that happened in the last two weeks and isn't in the log yet
  const toLog = openGoals.find((g) => {
    const d = daysUntil(g.interview_date);
    return d !== null && d < 0 && d >= -14 && !logs.some((l) => l.goal_id === g.id && l.date >= g.interview_date!);
  });

  return (
    <Shell>
      <div className="stagger space-y-10">
        <header>
          <p className="text-sm text-muted">{greeting()}{name ? `, ${name}` : ""}</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight md:text-[44px]">מה עושים עכשיו</h1>
        </header>

        {!mine!.profile.onboarded && (
          <Link
            href="/onboarding"
            className="group flex items-center justify-between gap-4 rounded-xl border border-accent/50 bg-accent-soft px-5 py-4 transition-all duration-300 hover:border-accent"
          >
            <div>
              <p className="font-semibold text-accent-2">ארבע שאלות קצרות, ונתאים לך את הסדר</p>
              <p className="mt-0.5 text-sm text-ink-soft">תפקידים, שפות, זמן ביום, ואיך אתה מרגיש בכל תחום.</p>
            </div>
            <span className="text-accent-2 transition-transform duration-300 group-hover:-translate-x-1">←</span>
          </Link>
        )}

        {toLog && (
          <Link
            href={`/interviews/new?job=${toLog.id}`}
            className="group flex items-center justify-between gap-4 rounded-xl border border-accent/50 bg-accent-soft px-5 py-4 transition-all duration-300 hover:border-accent"
          >
            <div>
              <p className="font-semibold text-accent-2">איך היה הראיון ב{toLog.company}?</p>
              <p className="mt-0.5 text-sm text-ink-soft">שתי דקות ביומן, כל עוד השאלות טריות. מה שהלך רע יקבל עדיפות בלוח.</p>
            </div>
            <span className="text-accent-2 transition-transform duration-300 group-hover:-translate-x-1">←</span>
          </Link>
        )}

        {next?.nextTask ? (
          <NextTaskCard task={next.nextTask} topic={next.topic} position={next.done + 1} of={next.total} />
        ) : (
          <div className="rounded-2xl border border-line bg-surface p-8 text-center">
            <p className="text-2xl font-extrabold">סיימת את כל המשימות הפתוחות</p>
            <p className="mt-2 text-ink-soft">אפשר לפתוח מחדש נושא שסגרת, או לחכות לנושאים חדשים.</p>
          </div>
        )}

        {openGoals.length > 0 && (
          <section>
            <h2 className="text-xl font-extrabold">המשרות שלי</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {openGoals.map((g) => {
                const color = g.color ?? "var(--accent-2)";
                const d = daysUntil(g.interview_date);
                return (
                  <li key={g.id}>
                    <Link
                      href={`/jobs/${g.id}`}
                      className="group block rounded-xl border border-line bg-surface px-5 py-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-line-strong"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{g.company}</p>
                          <p className="truncate text-sm text-muted">{g.role_title ?? g.stage ?? ""}</p>
                        </div>
                        {d !== null && d >= 0 && (
                          <p className="shrink-0 font-mono text-2xl leading-none" style={{ color }}>
                            {d}
                            <span className="text-xs text-muted">d</span>
                          </p>
                        )}
                      </div>
                      <div className="mt-3 h-[3px] rounded-full" style={{ background: color, opacity: 0.6 }} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
          <Stat label="התקדמות כללית" value={`${total ? Math.round((done / total) * 100) : 0}%`}>
            <ProgressBar value={total ? done / total : 0} className="mt-3" />
          </Stat>
          <Stat label="משימות שבוצעו" value={`${done}`} sub={`מתוך ${total}`} />
          <Stat label="זמן שנשאר" value={`${Math.round(minutesLeft / 60)}`} sub="שעות בערך" />
        </section>

        {weakest.length > 0 && (
          <section>
            <div className="flex items-baseline justify-between">
              <h2 className="text-xl font-extrabold">איפה כדאי להשקיע</h2>
              <Link href="/topics" className="link-grow text-sm text-ink-soft hover:text-accent-2">
                כל הנושאים
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {weakest.map((s) => (
                <li key={s.topic.id}>
                  <Link
                    href={`/topics/${s.topic.slug}`}
                    className="group flex items-center gap-4 px-5 py-4 transition-colors duration-200 hover:bg-trace/40"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold transition-colors group-hover:text-accent-2">{s.topic.name_he}</p>
                      <div className="mt-1">
                        <EnTag>{s.topic.name_en}</EnTag>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <Leds states={s.leds} label={`${s.done} מתוך ${s.total}`} />
                      <p className="mt-1.5 font-mono text-[11px] text-muted" dir="ltr">
                        {s.done}/{s.total}
                      </p>
                    </div>
                    <span className="text-muted transition-all duration-300 group-hover:-translate-x-1 group-hover:text-accent-2">←</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Shell>
  );
}

function Stat({ label, value, sub, children }: { label: string; value: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="bg-surface px-4 py-4 sm:px-5">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-mono text-2xl tabular-nums text-accent-2 sm:text-3xl">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
      {children}
    </div>
  );
}

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jerusalem" }).format(new Date()));
  if (h < 5) return "לילה טוב";
  if (h < 12) return "בוקר טוב";
  if (h < 17) return "צהריים טובים";
  if (h < 21) return "ערב טוב";
  return "לילה טוב";
}

async function Landing() {
  const { topics, tasks } = await getCatalog();
  const technical = topics.filter((t) => t.side === "technical");
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Traces />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-3xl flex-col px-6 py-8">
      <header className="flex items-center justify-between">
        <Logo />
        <Link href="/login" className="rounded-lg border border-line px-4 py-2 text-sm text-ink-soft transition-colors hover:border-accent-2 hover:text-accent-2">
          כניסה
        </Link>
      </header>
      <main className="stagger flex flex-1 flex-col justify-center py-16">
        <p className="font-mono text-[12px] text-accent-2" dir="ltr">INTERVIEW PREP · EE / CE / CS</p>
        <h1 className="mt-3 max-w-xl text-4xl font-extrabold leading-[1.08] md:text-[52px]">
          צעד אחד ברור בכל יום, עד הראיון.
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">
          לסטודנטים להנדסת חשמל, מחשבים ומדעי המחשב. {technical.length} נושאים ו־{tasks.length} משימות מהקל לקשה, עם קישורים לחומר
          שנבדק, והאתר אומר לך מה הדבר הבא לפי הנושאים שבהם אתה הכי חלש.
        </p>
        <div className="mt-8">
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-3 font-bold text-accent-ink transition-all duration-200 hover:gap-3 hover:bg-accent-2 hover:shadow-[0_0_22px_-2px_var(--accent)] active:scale-[0.98]"
          >
            להתחיל בחינם <span aria-hidden>←</span>
          </Link>
        </div>
        <ul className="mt-14 flex flex-wrap gap-2">
          {technical.slice(0, 10).map((t) => (
            <li key={t.id} className="rounded-lg border border-line bg-surface/70 px-3 py-1 text-sm text-ink-soft transition-colors hover:border-accent hover:text-accent-2">
              {t.name_he}
            </li>
          ))}
          <li className="px-2 py-1 text-sm text-muted">ועוד</li>
        </ul>
      </main>
      </div>
    </div>
  );
}
