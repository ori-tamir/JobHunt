import Link from "next/link";
import { DIFFICULTY_LABEL, TYPE_LABEL, type Task, type Topic } from "@/lib/types";
import { NextTaskActions } from "./NextTaskActions";

export function NextTaskCard({ task, topic, position, of }: { task: Task; topic: Topic; position: number; of: number }) {
  return (
    <section className="group relative overflow-hidden rounded-2xl border border-line bg-surface p-6 transition-shadow duration-500 hover:shadow-[0_20px_50px_-30px_rgba(0,0,0,0.35)] md:p-8">
      <div className="absolute inset-y-0 right-0 w-1 bg-accent transition-all duration-500 ease-out-soft group-hover:w-1.5" />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        <span className="font-semibold text-accent">המשימה הבאה</span>
        <span aria-hidden>·</span>
        <Link href={`/topics/${topic.slug}`} className="link-grow hover:text-ink">
          {topic.name_he}
        </Link>
        <span aria-hidden>·</span>
        <span>
          {position} מתוך {of}
        </span>
      </div>
      <h2 className="mt-3 font-display text-2xl font-bold leading-snug md:text-[28px]">{task.title_he}</h2>
      {task.note_he && <p className="mt-2 max-w-xl text-[17px] leading-relaxed text-ink-soft">{task.note_he}</p>}
      <p className="mt-3 text-sm text-muted">
        {TYPE_LABEL[task.type]} · {DIFFICULTY_LABEL[task.difficulty]}
        {task.est_minutes ? ` · כ־${task.est_minutes} דקות` : ""}
      </p>
      <NextTaskActions taskId={task.id} url={task.url} />
    </section>
  );
}
