import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog, getMyData } from "@/lib/data";
import { summarize, type TopicSummary } from "@/lib/scoring";
import { Shell } from "@/components/Shell";
import { EnTag } from "@/components/Tag";
import { Leds } from "@/components/Board";

export const metadata: Metadata = { title: "נושאים" };

export default async function TopicsPage() {
  const [{ topics, tasks }, mine] = await Promise.all([getCatalog(), getMyData()]);
  const summaries = summarize(topics, tasks, mine!.progress, mine!.states, { preferredLanguages: mine!.profile.preferred_languages, roleIds: mine!.roleIds, goals: mine!.goals });

  const learnable = summaries.filter((s) => s.topic.side !== "habit");
  const habits = summaries.filter((s) => s.topic.side === "habit");

  const groups = new Map<string, { order: number; items: TopicSummary[] }>();
  for (const s of learnable) {
    const key = s.topic.domain?.name_he ?? "אחר";
    const g = groups.get(key) ?? { order: s.topic.domain?.sort_order ?? 99, items: [] };
    g.items.push(s);
    groups.set(key, g);
  }
  const sorted = [...groups.entries()].sort((a, b) => a[1].order - b[1].order);

  return (
    <Shell>
      <header className="rise">
        <h1 className="text-3xl font-extrabold md:text-[44px]">נושאים</h1>
        <p className="mt-2 text-ink-soft">כל נושא הוא דף עבודה, עם משימות מהקל לקשה.</p>
      </header>

      <div className="stagger mt-10 space-y-10">
        {sorted.map(([domain, g]) => (
          <section key={domain}>
            <h2 className="text-sm font-semibold text-accent-2">{domain}</h2>
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {g.items.map((s) => (
                <TopicRow key={s.topic.id} s={s} />
              ))}
            </ul>
          </section>
        ))}

        {habits.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-accent-2">הרגלים לראיון</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {habits.map((s) => (
                <li
                  key={s.topic.id}
                  className="rounded-xl border border-line bg-surface px-4 py-3 text-[15px] leading-snug transition-colors duration-200 hover:border-accent/60"
                >
                  {s.topic.name_he}
                  <div className="mt-1.5">
                    <EnTag>{s.topic.name_en}</EnTag>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Shell>
  );
}

function TopicRow({ s }: { s: TopicSummary }) {
  const empty = s.total === 0;
  return (
    <li>
      <Link
        href={`/topics/${s.topic.slug}`}
        className="group flex items-center gap-4 px-5 py-4 transition-colors duration-200 hover:bg-trace/40"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className={`font-semibold transition-colors group-hover:text-accent-2 ${s.status === "closed" ? "text-muted line-through decoration-1" : ""}`}>{s.topic.name_he}</p>
            {s.topic.default_priority === "high" && s.status !== "closed" && (
              <span className="font-mono text-[10px] text-accent" title="עדיפות גבוהה">HI</span>
            )}
          </div>
          <div className="mt-1">
            <EnTag>{s.topic.name_en}</EnTag>
          </div>
        </div>
        <div className="shrink-0">
          {empty ? (
            <p className="font-mono text-[11px] text-muted">SOON</p>
          ) : (
            <>
              <Leds states={s.leds} label={`${s.done} מתוך ${s.total}`} />
              <p className="mt-1.5 font-mono text-[11px] text-muted" dir="ltr">
                {s.status === "closed" ? "CLOSED" : `${s.done}/${s.total}`}
              </p>
            </>
          )}
        </div>
        <span className="text-accent-2 opacity-0 transition-all duration-300 group-hover:-translate-x-1 group-hover:opacity-100">←</span>
      </Link>
    </li>
  );
}
