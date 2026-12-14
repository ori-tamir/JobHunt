import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminData } from "@/lib/data";
import { Shell } from "@/components/Shell";
import { NewTask, TaskEditor, TopicForm } from "../TopicEditor";

export const metadata = { title: "עריכת נושא" };

export default async function AdminTopicPage({ params }: PageProps<"/admin/topics/[id]">) {
  const { id } = await params;
  const data = await getAdminData();
  if (!data) notFound();
  const topic = data.topics.find((t) => t.id === Number(id));
  if (!topic) notFound();
  const tasks = data.tasks.filter((t) => t.topic_id === topic.id).sort((a, b) => a.sort_order - b.sort_order);

  return (
    <Shell>
      <Link href="/admin" className="group inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-accent-2">
        <span className="transition-transform duration-300 group-hover:translate-x-1">→</span> ניהול
      </Link>
      <header className="rise mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[12px] text-accent-2" dir="ltr">EDIT TOPIC · {topic.slug}</p>
          <h1 className="mt-1 text-3xl font-extrabold">{topic.name_he}</h1>
        </div>
        <Link href={`/topics/${topic.slug}`} className="link-grow text-sm text-accent-2">
          לדף הנושא
        </Link>
      </header>

      <div className="mt-6">
        <TopicForm
          topicId={topic.id}
          domains={data.domains}
          roles={data.roles}
          initial={{
            name_he: topic.name_he,
            name_en: topic.name_en,
            why_it_matters: topic.why_it_matters ?? "",
            default_priority: topic.default_priority,
            side: topic.side,
            domain_id: topic.domain_id ?? null,
            all_roles: topic.all_roles,
            role_ids: data.topicRoles.filter((r) => r.topic_id === topic.id).map((r) => r.role_id),
          }}
        />
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold">משימות</h2>
        <p className="mt-1 text-sm text-muted">מהקלה לקשה. זמן ריק מחושב לפי סוג וקושי.</p>
        <ol className="mt-4 space-y-3">
          {tasks.map((t, i) => (
            <TaskEditor key={t.id} task={t} first={i === 0} last={i === tasks.length - 1} />
          ))}
        </ol>
        <NewTask topicId={topic.id} />
      </section>
    </Shell>
  );
}
