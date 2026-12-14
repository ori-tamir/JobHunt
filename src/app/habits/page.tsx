import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog, getInterviews } from "@/lib/data";
import { Shell } from "@/components/Shell";
import { HabitList, type HabitRow } from "./HabitList";

export const metadata: Metadata = { title: "הרגלים" };

const RECENT = 6;

export default async function HabitsPage() {
  const [{ topics }, logs] = await Promise.all([getCatalog(), getInterviews()]);
  const habits = topics.filter((t) => t.side === "habit");

  // logs come newest first, so each habit's list is newest first too
  const checks = new Map<number, boolean[]>();
  for (const l of logs) for (const h of l.habits) checks.set(h.topic_id, [...(checks.get(h.topic_id) ?? []), h.kept]);

  const rows: HabitRow[] = habits.map((h) => {
    const recent = (checks.get(h.id) ?? []).slice(0, RECENT);
    const rate = recent.length ? recent.filter(Boolean).length / recent.length : 1;
    return { id: h.id, name_he: h.name_he, name_en: h.name_en, why: h.why_it_matters, recent, focus: recent.length >= 2 && rate < 0.5 };
  });
  const mocks = logs.filter((l) => l.habits.length > 0).length;

  return (
    <Shell>
      <header className="rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] text-accent-2" dir="ltr">INTERVIEW HABITS</p>
          <h1 className="mt-1 text-3xl font-extrabold md:text-[44px]">הרגלים</h1>
          <p className="mt-2 max-w-xl text-ink-soft">
            {habits.length} הרגלים לבוקר של ראיון. קוראים פעם אחת לפני שנכנסים, ואחרי כל ראיון דמה מסמנים מה עשית ומה שכחת.
          </p>
        </div>
        <Link
          href="/interviews/new?kind=mock"
          className="rounded-lg border border-accent px-4 py-2 text-sm font-semibold text-accent-2 transition-all duration-200 hover:bg-accent-soft active:scale-95"
        >
          סימון אחרי ראיון דמה
        </Link>
      </header>
      <HabitList habits={rows} />
      <p className="mt-6 text-sm text-muted">
        {mocks
          ? `הנורות ליד כל הרגל הן ${RECENT} הראיונות האחרונים שבהם סימנת אותו, מהחדש לישן.`
          : "אחרי ראיון דמה ראשון יופיעו כאן נורות לכל הרגל: דולקת כשעשית, כתומה כששכחת."}
      </p>
    </Shell>
  );
}
