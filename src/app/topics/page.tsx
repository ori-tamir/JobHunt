import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog, getMyData } from "@/lib/data";
import { summarize, type TopicSummary } from "@/lib/scoring";
import { Shell } from "@/components/Shell";
import { ProgressBar } from "@/components/ProgressBar";
import { EnTag } from "@/components/Tag";

export const metadata: Metadata = { title: "נושאים" };

export default async function TopicsPage() {
  const [{ topics, tasks }, mine] = await Promise.all([getCatalog(), getMyData()]);
  const summaries = summarize(topics, tasks, mine!.progress, mine!.states, mine!.profile.preferred_languages);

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
        <h1 className="font-display text-3xl font-bold md:text-4xl">נושאים</h1>
        <p className="mt-2 text-ink-soft">כל נושא הוא דף עבודה, עם משימות מהקל לקשה.</p>
      </header>

      <div className="stagger mt-10 space-y-10">
        {sorted.map(([domain, g]) => (
          <section key={domain}>
            <h2 className="text-sm font-semibold text-muted">{domain}</h2>
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {g.items.map((s) => (
                <TopicRow key={s.topic.id} s={s} />
              ))}
            </ul>
          </section>
        ))}

        {habits.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-muted">הרגלים לראיון</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {habits.map((s) => (
                <li
                  key={s.topic.id}
                  className="rounded-xl border border-line bg-surface px-4 py-3 text-[15px] leading-snug transition-colors duration-200 hover:border-line-strong"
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
        className="group flex items-center gap-4 px-5 py-4 transition-colors duration-200 hover:bg-paper"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className={`font-semibold ${s.status === "closed" ? "text-muted line-through decoration-1" : ""}`}>{s.topic.name_he}</p>
            {s.topic.default_priority === "high" && s.status !== "closed" && (
              <span className="h-1.5 w-1.5 rounded-full bg-warm" title="עדיפות גבוהה" />
            )}
          </div>
          <div className="mt-1">
            <EnTag>{s.topic.name_en}</EnTag>
          </div>
        </div>
        <div className="w-24 shrink-0 sm:w-32">
          {empty ? (
            <p className="text-xs text-muted">משימות בקרוב</p>
          ) : (
            <>
              <ProgressBar value={s.done / s.total} />
              <p className="mt-1.5 text-xs text-muted">
                {s.status === "closed" ? "סגור" : `${s.done} מתוך ${s.total}`}
              </p>
            </>
          )}
        </div>
        <span className="text-muted opacity-0 transition-all duration-300 group-hover:-translate-x-1 group-hover:opacity-100">←</span>
      </Link>
    </li>
  );
}
