import { notFound } from "next/navigation";
import { getCatalog, getInterviews, getMyData } from "@/lib/data";
import { todayIL } from "@/lib/schedule";
import { Shell } from "@/components/Shell";
import { InterviewForm } from "../InterviewForm";
import { formOptions } from "../options";

export const metadata = { title: "עריכת ראיון" };

export default async function EditInterviewPage({ params }: PageProps<"/interviews/[id]">) {
  const { id } = await params;
  const [{ topics }, mine, logs] = await Promise.all([getCatalog(), getMyData(), getInterviews()]);
  const log = logs.find((l) => l.id === id);
  if (!log) notFound();

  return (
    <Shell>
      <header className="rise">
        <p className="font-mono text-[12px] text-accent-2" dir="ltr">EDIT LOG ENTRY</p>
        <h1 className="mt-1 text-3xl font-extrabold md:text-[44px]">{log.company_role ?? "ראיון"}</h1>
      </header>
      <InterviewForm {...formOptions(topics, mine!.goals, log.goal_id)} today={todayIL()} initial={log} />
    </Shell>
  );
}
