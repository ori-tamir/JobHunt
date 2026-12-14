import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Domain, Goal, Profile, Progress, Role, Task, Topic, TopicState } from "./types";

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
        "id, slug, name_he, name_en, side, default_priority, all_roles, sort_order, why_it_matters, domain:domains(name_he, sort_order), roles:topic_roles(role:roles(id, name_he))",
      )
      .order("sort_order"),
    supabase
      .from("tasks")
      .select("id, topic_id, sort_order, type, difficulty, title_he, url, note_he, languages, est_minutes")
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
    tasks: tasksRes.data as Task[],
    roles: (rolesRes.data ?? []) as Role[],
    domains: (domainsRes.data ?? []) as Domain[],
  };
});

export const getMyData = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const [progressRes, statesRes, profileRes, rolesRes, goalsRes, snoozesRes] = await Promise.all([
    supabase.from("user_task_progress").select("task_id, done, result, my_notes, done_at"),
    supabase.from("user_topic_state").select("topic_id, status, priority_override, self_rating"),
    supabase.from("profiles").select("display_name, preferred_languages, daily_minutes, onboarded, is_admin").maybeSingle(),
    supabase.from("user_roles").select("role_id"),
    supabase
      .from("goals")
      .select("id, company, role_title, interview_date, stage, status, color, created_at, topics:goal_topics(topic_id, weight, reason_quote, accepted)")
      .order("created_at"),
    supabase.from("task_snoozes").select("task_id, until_day"),
  ]);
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
  };
});
