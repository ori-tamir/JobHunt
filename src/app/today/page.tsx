import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog, getMyData, scoreContext } from "@/lib/data";
import { summarize } from "@/lib/scoring";
import { addDays, buildSchedule, todayIL } from "@/lib/schedule";
import { Shell } from "@/components/Shell";
import { TaskRow } from "@/components/TaskRow";
import { SnoozeButton } from "@/components/SnoozeButton";
import { ProgressBar } from "@/components/ProgressBar";

export const metadata: Metadata = { title: "היום שלי" };

const WEEKDAY = new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" });
const SHORT = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "numeric", timeZone: "UTC" });
const dayName = (d: string) => WEEKDAY.format(new Date(d + "T12:00:00Z"));
const dayShort = (d: string) => SHORT.format(new Date(d + "T12:00:00Z"));

function hours(min: number) {
  if (min < 60) return `${min} דק׳`;
  const h = Math.round((min / 60) * 10) / 10;
  return h === 1 ? "שעה" : `${h} שעות`;
}

export default async function TodayPage() {
  const [{ topics, tasks }, mine] = await Promise.all([getCatalog(), getMyData()]);
  const m = mine!;
  const today = todayIL();
  const summaries = summarize(topics, tasks, m.progress, m.states, scoreContext(m));
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const doneToday = [...m.progress.values()]
    .filter((p) => p.done && p.done_at && todayIL(new Date(p.done_at)) === today)
    .map((p) => taskById.get(p.task_id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const doneMinutes = doneToday.reduce((n, t) => n + (t.est_minutes ?? 0), 0);

  const plan = buildSchedule({
    summaries,
    tasks,
    progress: m.progress,
    snoozes: m.snoozes,
    goals: m.goals,
    dailyMinutes: m.profile.daily_minutes,
    preferredLanguages: m.profile.preferred_languages,
    today,
    usedToday: doneMinutes,
  });

  const todayPlan = plan.days[0];
  const interviewToday = plan.target?.days === 0;
  const daily = m.profile.daily_minutes;
  const tomorrow = addDays(today, 1);
  const habits = topics.filter((t) => t.side === "habit");

  return (
    <Shell>
      <header className="rise">
        <p className="font-mono text-[12px] text-accent-2" dir="ltr">
          TODAY · {today.split("-").reverse().join(".")}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold md:text-[44px]">היום שלי</h1>
        <p className="mt-2 text-ink-soft">
          {plan.target
            ? interviewToday
              ? `היום הראיון ב${plan.target.goal.company}.`
              : `${dayName(today)}. עוד ${plan.target.days} ימים לראיון ב${plan.target.goal.company}, ${hours(daily)} ביום.`
            : `${dayName(today)}. אין ראיון עם תאריך, אז רק ${hours(daily)} להיום, בלי ספירה לאחור.`}
        </p>
      </header>

      {interviewToday ? (
        <section className="rise mt-8 rounded-2xl border border-accent/60 bg-surface p-6">
          <p className="text-xl font-extrabold">בהצלחה! היום לא לומדים חומר חדש.</p>
          <p className="mt-1 text-ink-soft">עוברים פעם אחת על ההרגלים, ונכנסים רגועים. אחרי הראיון, <Link href="/interviews/new" className="link-grow text-accent-2">רושמים ביומן</Link> מה שאלו.</p>
          <ul className="mt-4 space-y-2">
            {habits.map((h) => (
              <li key={h.id} className="flex gap-3 text-[15px]">
                <span className="led led-on mt-2 shrink-0" />
                {h.name_he}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          {plan.uncovered.length > 0 && (
            <section className="rise mt-8 rounded-xl border border-warm/50 bg-warm-soft px-5 py-4">
              <p className="font-semibold text-warm">הזמן עד הראיון לא מספיק לכל הנושאים החיוניים</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                חסרות בערך {hours(plan.uncovered.reduce((n, u) => n + u.minutesMissing, 0))} כדי לסיים את:{" "}
                {plan.uncovered.map((u) => topicById.get(u.topicId)?.name_he).join(", ")}. הלוח נותן להם עדיפות, אבל
                כדאי להוסיף זמן ביום ב<Link href="/onboarding" className="link-grow text-accent-2">העדפות</Link>, או להתמקד
                בתחילת כל נושא.
              </p>
            </section>
          )}

          <section className="mt-8">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xl font-extrabold">{todayPlan?.review ? "היום: חזרה קלה וראיון דמה" : "המשימות להיום"}</h2>
              <p className="font-mono text-sm text-muted" dir="ltr">
                {doneMinutes + (todayPlan?.minutes ?? 0)}/{daily} min
              </p>
            </div>
            <ProgressBar value={(doneMinutes) / Math.max(1, doneMinutes + (todayPlan?.minutes ?? 0))} className="mt-3" />
            {todayPlan?.review && (
              <p className="mt-3 text-sm text-ink-soft">
                מחר הראיון. ראיון דמה אחד, מעבר על ההערות שלך בנושאים החיוניים, ו<Link href="/habits" className="link-grow text-accent-2">דף ההרגלים</Link>. בלי חומר חדש.
              </p>
            )}

            {doneToday.length > 0 && (
              <ul className="mt-4 space-y-1.5">
                {doneToday.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] text-muted">
                    <span className="led led-on shrink-0" />
                    <span className="line-through decoration-1">{t.title_he}</span>
                    <span className="mr-auto shrink-0 text-xs">{topicById.get(t.topic_id)?.name_he}</span>
                  </li>
                ))}
              </ul>
            )}

            {todayPlan && todayPlan.tasks.length > 0 ? (
              <div className="stagger mt-4 space-y-3">
                {todayPlan.tasks.map((pt, i) => (
                  <div key={pt.task.id}>
                    <p className="mb-1.5 text-xs text-muted">
                      <Link href={`/topics/${topicById.get(pt.topicId)?.slug}`} className="link-grow hover:text-accent-2">
                        {topicById.get(pt.topicId)?.name_he}
                      </Link>
                    </p>
                    <ul>
                      <TaskRow
                        task={pt.task}
                        index={i}
                        progress={m.progress.get(pt.task.id)}
                        isNext={i === 0}
                        signedIn
                        extra={<SnoozeButton taskId={pt.task.id} until={tomorrow} />}
                      />
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-line-strong px-6 py-8 text-center text-ink-soft">
                {doneToday.length > 0 ? "סיימת את המשימות של היום. כל הכבוד." : "אין משימות פתוחות להיום."}
              </div>
            )}
          </section>
        </>
      )}

      {plan.days.length > 1 && (
        <section className="mt-12">
          <h2 className="text-xl font-extrabold">עד הראיון</h2>
          <p className="mt-1 text-sm text-muted">הלוח מחושב מחדש בכל כניסה. יום שפספסת פשוט מתפזר על הימים הבאים.</p>
          <ol className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {plan.days.slice(1).map((d) => {
              const names = [...new Set(d.tasks.map((t) => topicById.get(t.topicId)?.name_he))].filter(Boolean);
              return (
                <li key={d.date} className="flex items-center gap-4 px-5 py-3 transition-colors duration-200 hover:bg-trace/40">
                  <div className="w-20 shrink-0">
                    <p className="text-[15px] font-semibold">{dayName(d.date)}</p>
                    <p className="font-mono text-[11px] text-muted" dir="ltr">
                      {dayShort(d.date)}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1 text-sm text-ink-soft">
                    {d.review ? (
                      <span className="text-accent-2">חזרה קלה, ראיון דמה ודף ההרגלים</span>
                    ) : names.length ? (
                      names.join(" · ")
                    ) : (
                      <span className="text-muted">יום פנוי</span>
                    )}
                  </div>
                  <p className="shrink-0 font-mono text-[12px] text-muted" dir="ltr">
                    {d.minutes > 0 ? `${d.minutes} min` : ""}
                  </p>
                </li>
              );
            })}
            {plan.target && (
              <li className="flex items-center gap-4 bg-accent-soft px-5 py-3">
                <div className="w-20 shrink-0">
                  <p className="text-[15px] font-semibold text-accent-2">{dayName(plan.target.goal.interview_date!)}</p>
                  <p className="font-mono text-[11px] text-muted" dir="ltr">
                    {dayShort(plan.target.goal.interview_date!)}
                  </p>
                </div>
                <p className="flex-1 text-sm font-semibold text-accent-2">הראיון ב{plan.target.goal.company}</p>
              </li>
            )}
          </ol>
        </section>
      )}
    </Shell>
  );
}
