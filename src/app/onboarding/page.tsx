import type { Metadata } from "next";
import { getCatalog, getMyData } from "@/lib/data";
import { Shell } from "@/components/Shell";
import { OnboardingForm } from "./OnboardingForm";

export const metadata: Metadata = { title: "שאלון פתיחה" };

export default async function OnboardingPage() {
  const [{ topics, roles, domains }, mine] = await Promise.all([getCatalog(), getMyData()]);
  const technical = topics.filter((t) => t.side === "technical");
  const domainList = domains
    .map((d) => ({ name_he: d.name_he, topicIds: technical.filter((t) => t.domain?.name_he === d.name_he).map((t) => t.id) }))
    .filter((d) => d.topicIds.length > 0);

  // current answers, so the form can be reopened and edited
  const currentRating: Record<string, string> = {};
  for (const d of domainList) {
    const r = d.topicIds.map((id) => mine!.states.get(id)?.self_rating).find(Boolean);
    if (r) currentRating[d.name_he] = r;
  }

  return (
    <Shell>
      <header className="rise">
        <p className="font-mono text-[12px] text-accent-2" dir="ltr">SETUP</p>
        <h1 className="mt-1 text-3xl font-extrabold md:text-[44px]">כמה שאלות קצרות</h1>
        <p className="mt-2 max-w-xl text-ink-soft">
          כדי שהמשימה הבאה תתאים לך. אפשר לדלג על כל שאלה ולחזור לכאן מתי שרוצים.
        </p>
      </header>
      <OnboardingForm
        roles={roles}
        domains={domainList}
        initial={{
          roleIds: mine!.roleIds,
          languages: mine!.profile.preferred_languages,
          dailyMinutes: mine!.profile.daily_minutes,
          ratings: currentRating,
        }}
      />
    </Shell>
  );
}
