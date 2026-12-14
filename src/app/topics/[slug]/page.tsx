import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog, getMyData, scoreContext } from "@/lib/data";
import { summarize } from "@/lib/scoring";
import { Shell } from "@/components/Shell";
import { Leds } from "@/components/Board";
import { TaskRow } from "@/components/TaskRow";
import { TopicStatusButton } from "@/components/TopicStatusButton";
import { EnTag } from "@/components/Tag";

export async function generateMetadata({ params }: PageProps<"/topics/[slug]">) {
  const { slug } = await params;
  const { topics } = await getCatalog();
  return { title: topics.find((t) => t.slug === slug)?.name_he ?? "נושא" };
}

export default async function TopicPage({ params }: PageProps<"/topics/[slug]">) {
  const { slug } = await params;
  const [{ topics, tasks }, mine] = await Promise.all([getCatalog(), getMyData()]);
  const topic = topics.find((t) => t.slug === slug);
  if (!topic) notFound();

  const [s] = summarize([topic], tasks, mine!.progress, mine!.states, scoreContext(mine!));
  const list = tasks.filter((t) => t.topic_id === topic.id).sort((a, b) => a.sort_order - b.sort_order);

  return (
    <Shell>
      <Link href="/topics" className="group inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-accent-2">
        <span className="transition-transform duration-300 group-hover:translate-x-1">→</span> נושאים
      </Link>

      <header className="rise mt-4">
        <p className="text-sm text-accent-2">{topic.domain?.name_he}</p>
        <h1 className="mt-1 text-3xl font-extrabold leading-tight md:text-[44px]">{topic.name_he}</h1>
        <div className="mt-2">
          <EnTag>{topic.name_en}</EnTag>
        </div>
        {topic.why_it_matters && <p className="mt-4 max-w-xl leading-relaxed text-ink-soft">{topic.why_it_matters}</p>}

        <div className="mt-5 flex flex-wrap gap-1.5">
          {topic.all_roles ? (
            <span className="rounded-md border border-line px-2 py-0.5 text-xs text-ink-soft">כל התפקידים</span>
          ) : (
            topic.roles.map((r) => (
              <span key={r.name_he} className="rounded-md border border-line px-2 py-0.5 text-xs text-ink-soft">
                {r.name_he}
              </span>
            ))
          )}
        </div>

        {s.total > 0 && (
          <div className="mt-6 flex items-center gap-4">
            <Leds states={s.leds} label={`${s.done} מתוך ${s.total}`} />
            <p className="text-sm text-muted">
              {s.done} מתוך {s.total} · כ־{Math.round(s.minutesLeft / 6) / 10} שעות נשארו
            </p>
          </div>
        )}
        {s.badInterviews > 0 && (
          <p className="mt-4 rounded-lg border border-warm/40 bg-warm-soft px-4 py-2.5 text-sm text-ink-soft">
            <span className="font-semibold text-warm">הלך פחות טוב בראיון.</span> הנושא עלה בסדר העדיפויות, ויחזור לרגיל
            אחרי שתעשה כאן משימה. <Link href="/interviews" className="link-grow text-accent-2">ליומן</Link>
          </p>
        )}
      </header>

      {list.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line-strong px-6 py-10 text-center text-ink-soft">
          עוד אין משימות בנושא הזה. הן יתווספו בקרוב.
        </div>
      ) : (
        <ol className="stagger mt-10 space-y-3">
          {list.map((task, i) => (
            <TaskRow
              key={task.id}
              task={task}
              index={i}
              progress={mine!.progress.get(task.id)}
              isNext={s.nextTask?.id === task.id}
              signedIn
            />
          ))}
        </ol>
      )}

      {list.length > 0 && (
        <footer className="mt-10 flex items-center justify-between border-t border-trace pt-6">
          <p className="text-sm text-muted">מרגיש שאתה שולט בנושא? אתה מחליט מתי לסגור אותו.</p>
          <TopicStatusButton topicId={topic.id} closed={s.status === "closed"} />
        </footer>
      )}
    </Shell>
  );
}
