import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Domain, Goal, InterviewLog, Profile, Progress, Role, Task, Topic, TopicState } from "./types";
import type { ScoreContext } from "./scoring";

export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  return { id: data.claims.sub as string, email: (data.claims.email as string | undefined) ?? null };
});

export const getCatalog = cache(async () => {
  const supabase = await createClient();
  const [topicsRes, tasksRes, rolesRes, domainsRes] = await Promise.all([
    supabase
      .from("topics")
      .select(
        "id, slug, name_he, name_en, side, default_priority, all_roles, sort_order, why_it_matters, domain_id, domain:domains(name_he, sort_order), roles:topic_roles(role:roles(id, name_he))",
      )
      .order("sort_order"),
    supabase
      .from("tasks")
      .select("id, topic_id, sort_order, type, difficulty, title_he, url, note_he, languages, est_minutes, link_ok")
      .order("topic_id")
      .order("sort_order"),
    supabase.from("roles").select("id, name_he, name_en, family").order("sort_order"),
    supabase.from("domains").select("id, name_he, sort_order").order("sort_order"),
  ]);
  if (topicsRes.error) throw topicsRes.error;
  if (tasksRes.error) throw tasksRes.error;

  type RawTopic = Omit<Topic, "roles"> & { roles: { role: { id: number; name_he: string } | null }[] };
  const topics: Topic[] = (topicsRes.data as unknown as RawTopic[]).map((t) => ({
    ...t,
    roles: t.roles.flatMap((r) => (r.role ? [r.role] : [])),
  }));
  return {
    topics,
    // broken links stay out of the board until an admin fixes them
    tasks: (tasksRes.data as Task[]).filter((t) => t.link_ok !== false),
    roles: (rolesRes.data ?? []) as Role[],
    domains: (domainsRes.data ?? []) as Domain[],
  };
});

export const getMyData = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const [progressRes, statesRes, profileRes, rolesRes, goalsRes, snoozesRes, badRes] = await Promise.all([
    supabase.from("user_task_progress").select("task_id, done, result, my_notes, done_at"),
    supabase.from("user_topic_state").select("topic_id, status, priority_override, self_rating"),
    supabase.from("profiles").select("display_name, preferred_languages, daily_minutes, onboarded, is_admin").maybeSingle(),
    supabase.from("user_roles").select("role_id"),
    supabase
      .from("goals")
      .select("id, company, role_title, interview_date, stage, status, color, created_at, topics:goal_topics(topic_id, weight, reason_quote, accepted)")
      .order("created_at"),
    supabase.from("task_snoozes").select("task_id, until_day"),
    supabase.from("interview_log_topics").select("topic_id, log:interview_log(date)").eq("went_badly", true),
  ]);
  type RawBad = { topic_id: number; log: { date: string } | null };
  const badTopics = ((badRes.data ?? []) as unknown as RawBad[]).flatMap((b) =>
    b.log ? [{ topic_id: b.topic_id, date: b.log.date }] : [],
  );
  const progress = new Map<number, Progress>((progressRes.data ?? []).map((p) => [p.task_id, p as Progress]));
  const states = new Map<number, TopicState>((statesRes.data ?? []).map((s) => [s.topic_id, s as TopicState]));
  type RawGoal = Omit<Goal, "topics"> & { topics: (Goal["topics"][number] & { accepted: boolean })[] };
  const goals: Goal[] = ((goalsRes.data ?? []) as RawGoal[]).map((g) => ({ ...g, topics: g.topics.filter((t) => t.accepted) }));
  const profile: Profile = (profileRes.data as Profile | null) ?? {
    display_name: null,
    preferred_languages: [],
    daily_minutes: 60,
    onboarded: false,
    is_admin: false,
  };
  return {
    user,
    progress,
    states,
    profile,
    roleIds: (rolesRes.data ?? []).map((r) => r.role_id as number),
    goals,
    snoozes: new Map<number, string>((snoozesRes.data ?? []).map((s) => [s.task_id as number, s.until_day as string])),
    badTopics,
  };
});

type MyData = NonNullable<Awaited<ReturnType<typeof getMyData>>>;

/** The scoring context every page uses: languages, roles, open jobs and interview lessons. */
export function scoreContext(m: MyData): ScoreContext {
  return {
    preferredLanguages: m.profile.preferred_languages,
    roleIds: m.roleIds,
    goals: m.goals,
    badTopics: m.badTopics,
  };
}

export const getInterviews = cache(async (): Promise<InterviewLog[]> => {
  const user = await getUser();
  if (!user) return [];
  const supabase = await createClient();
  const [logsRes, habitsRes] = await Promise.all([
    supabase
      .from("interview_log")
      .select("id, goal_id, company_role, kind, stage, asked, went_well, went_badly, lessons, result, date, topics:interview_log_topics(topic_id, went_badly)")
      .order("date", { ascending: false }),
    supabase.from("habit_checks").select("topic_id, log_id, kept").not("log_id", "is", null),
  ]);
  if (logsRes.error) throw logsRes.error;
  const habitsByLog = new Map<string, { topic_id: number; kept: boolean }[]>();
  for (const h of habitsRes.data ?? []) {
    const list = habitsByLog.get(h.log_id as string) ?? [];
    list.push({ topic_id: h.topic_id as number, kept: h.kept as boolean });
    habitsByLog.set(h.log_id as string, list);
  }
  return ((logsRes.data ?? []) as Omit<InterviewLog, "habits">[]).map((l) => ({ ...l, habits: habitsByLog.get(l.id) ?? [] }));
});

export type Suggestion = { id: number; term: string; count: number; status: string; created_at: string };

/** Everything the admin screens need, broken tasks included. Null for non-admins. */
export async function getAdminData() {
  const mine = await getMyData();
  if (!mine?.profile.is_admin) return null;
  const supabase = await createClient();
  // pick up link check answers that arrived since the last visit
  await supabase.rpc("collect_link_check");
  const [catalog, tasksRes, sugRes, rolesRes, topicRolesRes, pendingRes] = await Promise.all([
    getCatalog(),
    supabase
      .from("tasks")
      .select("id, topic_id, sort_order, type, difficulty, title_he, url, note_he, languages, est_minutes, link_ok, link_checked_at")
      .order("topic_id")
      .order("sort_order"),
    supabase.from("topic_suggestions").select("id, term, count, status, created_at").order("count", { ascending: false }).limit(200),
    supabase.from("roles").select("id, name_he").order("sort_order"),
    supabase.from("topic_roles").select("topic_id, role_id"),
    supabase.from("link_check_requests").select("request_id", { count: "exact", head: true }),
  ]);
  if (tasksRes.error) throw tasksRes.error;
  return {
    ...catalog,
    tasks: tasksRes.data as Task[],
    suggestions: (sugRes.data ?? []) as Suggestion[],
    roles: (rolesRes.data ?? []) as { id: number; name_he: string }[],
    topicRoles: (topicRolesRes.data ?? []) as { topic_id: number; role_id: number }[],
    pendingChecks: pendingRes.count ?? 0,
  };
}
