import type { Metadata } from "next";
import { getCatalog, getMyData } from "@/lib/data";
import { todayIL } from "@/lib/schedule";
import { Shell } from "@/components/Shell";
import { InterviewForm } from "../InterviewForm";
import { formOptions } from "../options";

export const metadata: Metadata = { title: "רישום ראיון" };

export default async function NewInterviewPage({ searchParams }: PageProps<"/interviews/new">) {
  const sp = await searchParams;
  const [{ topics }, mine] = await Promise.all([getCatalog(), getMyData()]);
  const opts = formOptions(topics, mine!.goals);
  const kind = sp.kind === "mock" ? "mock" : "real";
  const goalId = typeof sp.job === "string" && opts.goals.some((g) => g.id === sp.job) ? sp.job : null;

  return (
    <Shell>
      <header className="rise">
        <p className="font-mono text-[12px] text-accent-2" dir="ltr">NEW LOG ENTRY</p>
        <h1 className="mt-1 text-3xl font-extrabold md:text-[44px]">רישום ראיון</h1>
        <p className="mt-2 max-w-xl text-ink-soft">
          כדאי לכתוב בשעה שאחרי, כשהשאלות עוד טריות. נושא שהלך רע יקבל עדיפות בלוח שלך.
        </p>
      </header>
      <InterviewForm {...opts} today={todayIL()} defaultKind={kind} defaultGoalId={goalId} />
    </Shell>
  );
}
