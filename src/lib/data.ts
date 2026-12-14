import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { Progress, Task, Topic, TopicState } from "./types";

export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  return { id: data.claims.sub as string, email: (data.claims.email as string | undefined) ?? null };
});

export const getCatalog = cache(async () => {
  const supabase = await createClient();
  const [topicsRes, tasksRes] = await Promise.all([
    supabase
      .from("topics")
      .select(
        "id, slug, name_he, name_en, side, default_priority, all_roles, sort_order, why_it_matters, domain:domains(name_he, sort_order), roles:topic_roles(role:roles(name_he))",
      )
      .order("sort_order"),
    supabase
      .from("tasks")
      .select("id, topic_id, sort_order, type, difficulty, title_he, url, note_he, languages, est_minutes")
      .order("topic_id")
      .order("sort_order"),
  ]);
  if (topicsRes.error) throw topicsRes.error;
  if (tasksRes.error) throw tasksRes.error;

  type RawTopic = Omit<Topic, "roles"> & { roles: { role: { name_he: string } | null }[] };
  const topics: Topic[] = (topicsRes.data as unknown as RawTopic[]).map((t) => ({
    ...t,
    roles: t.roles.flatMap((r) => (r.role ? [r.role] : [])),
  }));
  return { topics, tasks: tasksRes.data as Task[] };
});

export const getMyData = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const [progressRes, statesRes, profileRes] = await Promise.all([
    supabase.from("user_task_progress").select("task_id, done, result, my_notes, done_at"),
    supabase.from("user_topic_state").select("topic_id, status, priority_override"),
    supabase.from("profiles").select("display_name, preferred_languages, daily_minutes").maybeSingle(),
  ]);
  const progress = new Map<number, Progress>((progressRes.data ?? []).map((p) => [p.task_id, p as Progress]));
  const states = new Map<number, TopicState>((statesRes.data ?? []).map((s) => [s.topic_id, s as TopicState]));
  return {
    user,
    progress,
    states,
    profile: profileRes.data ?? { display_name: null, preferred_languages: [] as string[], daily_minutes: 60 },
  };
});
