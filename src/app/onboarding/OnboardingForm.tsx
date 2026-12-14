"use client";

import { useState, useTransition } from "react";
import { saveOnboarding } from "@/app/actions";
import { RATING_LABEL, type Role, type SelfRating } from "@/lib/types";

const LANGS = ["C", "C++", "Python"];
const MINUTES = [30, 45, 60, 90, 120, 180];
const RATINGS: SelfRating[] = ["strong", "medium", "weak", "unknown"];

const FAMILY_LABEL: Record<string, string> = {
  software: "תוכנה",
  algorithms: "אלגוריתמים",
  chip: "שבבים",
  hardware: "חומרה",
  manufacturing: "ייצור",
};

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-lg border px-3 py-1.5 text-sm transition-all duration-200 active:scale-95 ${
        on ? "border-accent bg-accent-soft text-accent-2" : "border-line text-ink-soft hover:border-accent-2 hover:text-accent-2"
      }`}
    >
      {children}
    </button>
  );
}

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 md:p-6">
      <p className="font-mono text-[11px] text-accent-2" dir="ltr">
        {String(n).padStart(2, "0")}
      </p>
      <h2 className="mt-1 text-lg font-bold">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function OnboardingForm({
  roles,
  domains,
  initial,
}: {
  roles: Role[];
  domains: { name_he: string; topicIds: number[] }[];
  initial: { roleIds: number[]; languages: string[]; dailyMinutes: number; ratings: Record<string, string> };
}) {
  const [roleIds, setRoleIds] = useState<number[]>(initial.roleIds);
  const [langs, setLangs] = useState<string[]>(initial.languages);
  const [minutes, setMinutes] = useState(initial.dailyMinutes);
  const [ratings, setRatings] = useState<Record<string, SelfRating>>(initial.ratings as Record<string, SelfRating>);
  const [pending, start] = useTransition();

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const families = [...new Set(roles.map((r) => r.family ?? "other"))];

  function submit() {
    const byTopic: Record<number, SelfRating> = {};
    for (const d of domains) {
      const r = ratings[d.name_he];
      if (r) d.topicIds.forEach((id) => (byTopic[id] = r));
    }
    start(() => saveOnboarding({ roleIds, languages: langs, dailyMinutes: minutes, ratings: byTopic }));
  }

  return (
    <div className="stagger mt-8 space-y-4">
      <Step n={1} title="לאילו תפקידים אתה מכוון?" hint="אפשר לבחור כמה. הנושאים של התפקידים האלה יקבלו עדיפות.">
        <div className="space-y-3">
          {families.map((f) => (
            <div key={f}>
              <p className="mb-1.5 text-xs text-muted">{FAMILY_LABEL[f] ?? f}</p>
              <div className="flex flex-wrap gap-1.5">
                {roles
                  .filter((r) => (r.family ?? "other") === f)
                  .map((r) => (
                    <Chip key={r.id} on={roleIds.includes(r.id)} onClick={() => setRoleIds(toggle(roleIds, r.id))}>
                      {r.name_he}
                    </Chip>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </Step>

      <Step n={2} title="באילו שפות אתה מתכנת בראיון?" hint="משימות קוד בשפות אחרות ידולגו.">
        <div className="flex flex-wrap gap-1.5" dir="ltr">
          {LANGS.map((l) => (
            <Chip key={l} on={langs.includes(l)} onClick={() => setLangs(toggle(langs, l))}>
              <span className="font-mono">{l}</span>
            </Chip>
          ))}
        </div>
      </Step>

      <Step n={3} title="כמה זמן ביום יש לך להכנה?">
        <div className="flex flex-wrap gap-1.5">
          {MINUTES.map((m) => (
            <Chip key={m} on={minutes === m} onClick={() => setMinutes(m)}>
              {m < 60 ? `${m} דק׳` : m === 60 ? "שעה" : m === 90 ? "שעה וחצי" : `${m / 60} שעות`}
            </Chip>
          ))}
        </div>
      </Step>

      <Step n={4} title="איך אתה מרגיש בכל תחום?" hint="רק נקודת פתיחה. אחרי כמה משימות, ההתקדמות האמיתית שלך קובעת.">
        <div className="divide-y divide-trace">
          {domains.map((d) => (
            <div key={d.name_he} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-[15px]">{d.name_he}</span>
              <div className="flex flex-wrap gap-1">
                {RATINGS.map((r) => (
                  <Chip
                    key={r}
                    on={ratings[d.name_he] === r}
                    onClick={() => setRatings({ ...ratings, [d.name_he]: ratings[d.name_he] === r ? (undefined as never) : r })}
                  >
                    {RATING_LABEL[r]}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Step>

      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={submit}
          disabled={pending}
          className="rounded-lg bg-accent px-6 py-3 font-bold text-accent-ink transition-all duration-200 hover:bg-accent-2 hover:shadow-[0_0_20px_-2px_var(--accent)] active:scale-[0.98] disabled:opacity-60"
        >
          {pending ? "שומר..." : "שמירה והמשך"}
        </button>
        <span className="text-sm text-muted">אפשר לשנות כל תשובה אחר כך.</span>
      </div>
    </div>
  );
}
