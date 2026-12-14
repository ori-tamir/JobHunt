import type { Metadata } from "next";
import { getCatalog } from "@/lib/data";
import { Shell } from "@/components/Shell";
import { NewJobForm } from "./NewJobForm";

export const metadata: Metadata = { title: "משרה חדשה" };

export default async function NewJobPage() {
  const { topics, roles } = await getCatalog();
  const learnable = topics.filter((t) => t.side !== "habit");
  const roleTopics: Record<string, string[]> = {};
  for (const r of roles) roleTopics[r.name_he] = learnable.filter((t) => t.roles.some((x) => x.id === r.id)).map((t) => t.slug);

  return (
    <Shell>
      <header className="rise">
        <p className="font-mono text-[12px] text-accent-2" dir="ltr">NEW JOB</p>
        <h1 className="mt-1 text-3xl font-extrabold md:text-[44px]">משרה חדשה</h1>
        <p className="mt-2 max-w-xl text-ink-soft">
          מדביקים את תיאור המשרה, והאתר מוצא את הנושאים שכדאי ללמוד אליה, לפי מילים שמופיעות בתיאור.
        </p>
      </header>
      <NewJobForm topics={learnable.map((t) => ({ id: t.id, slug: t.slug, name_he: t.name_he, name_en: t.name_en }))} roleTopics={roleTopics} />
    </Shell>
  );
}
