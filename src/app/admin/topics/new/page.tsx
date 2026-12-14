import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminData } from "@/lib/data";
import { Shell } from "@/components/Shell";
import { TopicForm } from "../TopicEditor";

export const metadata = { title: "נושא חדש" };

export default async function AdminNewTopicPage() {
  const data = await getAdminData();
  if (!data) notFound();
  return (
    <Shell>
      <Link href="/admin" className="group inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-accent-2">
        <span className="transition-transform duration-300 group-hover:translate-x-1">→</span> ניהול
      </Link>
      <header className="rise mt-4">
        <p className="font-mono text-[12px] text-accent-2" dir="ltr">NEW TOPIC</p>
        <h1 className="mt-1 text-3xl font-extrabold">נושא חדש</h1>
        <p className="mt-2 text-ink-soft">אחרי היצירה אפשר להוסיף משימות. כדי שתיאורי משרה ימצאו אותו, צריך גם מילות מפתח בקוד.</p>
      </header>
      <div className="mt-6">
        <TopicForm
          topicId={null}
          domains={data.domains}
          roles={data.roles}
          initial={{ name_he: "", name_en: "", why_it_matters: "", default_priority: "medium", side: "technical", domain_id: null, all_roles: false, role_ids: [] }}
        />
      </div>
    </Shell>
  );
}
