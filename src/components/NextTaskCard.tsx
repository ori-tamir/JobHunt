import Link from "next/link";
import { DIFFICULTY_LABEL, TYPE_LABEL, type Task, type Topic } from "@/lib/types";
import { NextTaskActions } from "./NextTaskActions";

export function NextTaskCard({ task, topic, position, of }: { task: Task; topic: Topic; position: number; of: number }) {
  return (
    <section className="pins group rounded-2xl border border-line bg-surface p-6 transition-all duration-300 hover:border-accent hover:shadow-[0_0_0_1px_var(--accent),0_24px_50px_-24px_#000] md:p-8">
      <p className="text-left font-mono text-[12px] leading-relaxed text-accent-2" dir="ltr">
        NEXT · {topic.name_en} · {String(position).padStart(2, "0")}/{String(of).padStart(2, "0")}
      </p>
      <h2 className="mt-3 text-2xl font-extrabold leading-snug md:text-[28px]">{task.title_he}</h2>
      {task.note_he && <p className="mt-2 max-w-xl text-[17px] leading-relaxed text-ink-soft">{task.note_he}</p>}
      <p className="mt-3 text-sm text-muted">
        <Link href={`/topics/${topic.slug}`} className="link-grow hover:text-accent-2">
          {topic.name_he}
        </Link>
        {" · "}
        {TYPE_LABEL[task.type]} · {DIFFICULTY_LABEL[task.difficulty]}
        {task.est_minutes ? ` · כ־${task.est_minutes} דקות` : ""}
      </p>
      <NextTaskActions taskId={task.id} url={task.url} />
    </section>
  );
}
