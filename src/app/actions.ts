"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  GOAL_COLORS,
  type GoalWeight,
  type InterviewKind,
  type InterviewResult,
  type SelfRating,
  type TaskResult,
  type TopicStatus,
} from "@/lib/types";

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub as string | undefined;
  if (!userId) throw new Error("not signed in");
  return { supabase, userId };
}

export async function setTaskResult(taskId: number, result: TaskResult | null) {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("user_task_progress").upsert(
    {
      user_id: userId,
      task_id: taskId,
      done: result !== null,
      result,
      done_at: result ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,task_id" },
  );
  if (error) throw error;
  revalidatePath("/", "layout");
}

export async function saveTaskNote(taskId: number, note: string) {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("user_task_progress")
    .upsert(
      { user_id: userId, task_id: taskId, my_notes: note.trim() || null, updated_at: new Date().toISOString() },
      { onConflict: "user_id,task_id" },
    );
  if (error) throw error;
}

export async function setTopicStatus(topicId: number, status: TopicStatus) {
  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("user_topic_state")
    .upsert({ user_id: userId, topic_id: topicId, status, updated_at: new Date().toISOString() }, { onConflict: "user_id,topic_id" });
  if (error) throw error;
  revalidatePath("/", "layout");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}

export type OnboardingInput = {
  roleIds: number[];
  languages: string[];
  dailyMinutes: number;
  /** topic id -> rating, derived from per-domain answers */
  ratings: Record<number, SelfRating>;
};

export async function saveOnboarding(input: OnboardingInput) {
  const { supabase, userId } = await requireUser();
  const minutes = Math.min(600, Math.max(10, Math.round(input.dailyMinutes || 60)));
  const languages = input.languages.filter((l) => ["C", "C++", "Python"].includes(l));

  const { error: pErr } = await supabase
    .from("profiles")
    .update({ preferred_languages: languages, daily_minutes: minutes, onboarded: true })
    .eq("user_id", userId);
  if (pErr) throw pErr;

  const { error: dErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
  if (dErr) throw dErr;
  if (input.roleIds.length) {
    const { error } = await supabase.from("user_roles").insert(input.roleIds.map((role_id) => ({ user_id: userId, role_id })));
    if (error) throw error;
  }

  const ratingRows = Object.entries(input.ratings).map(([topicId, rating]) => ({
    user_id: userId,
    topic_id: Number(topicId),
    self_rating: rating,
    updated_at: new Date().toISOString(),
  }));
  if (ratingRows.length) {
    const { error } = await supabase.from("user_topic_state").upsert(ratingRows, { onConflict: "user_id,topic_id" });
    if (error) throw error;
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export type NewGoalInput = {
  company: string;
  roleTitle: string;
  interviewDate: string | null;
  stage: string;
  jobDescription: string;
  topics: { topicId: number; weight: GoalWeight; quote: string | null }[];
};

export async function createGoal(input: NewGoalInput) {
  const { supabase, userId } = await requireUser();
  const company = input.company.trim();
  if (!company) throw new Error("company is required");

  const { count } = await supabase.from("goals").select("id", { count: "exact", head: true });
  const color = GOAL_COLORS[(count ?? 0) % GOAL_COLORS.length];

  const { data: goal, error } = await supabase
    .from("goals")
    .insert({
      user_id: userId,
      company,
      role_title: input.roleTitle.trim() || null,
      interview_date: input.interviewDate || null,
      stage: input.stage.trim() || null,
      job_description: input.jobDescription.slice(0, 20000) || null,
      color,
    })
    .select("id")
    .single();
  if (error) throw error;

  if (input.topics.length) {
    const { error: tErr } = await supabase.from("goal_topics").insert(
      input.topics.map((t) => ({ goal_id: goal.id, topic_id: t.topicId, weight: t.weight, reason_quote: t.quote, accepted: true })),
    );
    if (tErr) throw tErr;
  }
  revalidatePath("/", "layout");
  redirect(`/jobs/${goal.id}`);
}

export async function setGoalStatus(goalId: string, status: "open" | "closed") {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("goals").update({ status }).eq("id", goalId);
  if (error) throw error;
  revalidatePath("/", "layout");
}

export async function updateGoalDetails(goalId: string, fields: { interviewDate: string | null; stage: string }) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("goals")
    .update({ interview_date: fields.interviewDate || null, stage: fields.stage.trim() || null })
    .eq("id", goalId);
  if (error) throw error;
  revalidatePath("/", "layout");
}

export async function removeGoalTopic(goalId: string, topicId: number) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("goal_topics").update({ accepted: false }).eq("goal_id", goalId).eq("topic_id", topicId);
  if (error) throw error;
  revalidatePath("/", "layout");
}

export async function addGoalTopic(goalId: string, topicId: number, weight: GoalWeight) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("goal_topics")
    .upsert({ goal_id: goalId, topic_id: topicId, weight, accepted: true }, { onConflict: "goal_id,topic_id" });
  if (error) throw error;
  revalidatePath("/", "layout");
}

export async function snoozeTask(taskId: number, untilDay: string | null) {
  if (untilDay !== null && !/^\d{4}-\d{2}-\d{2}$/.test(untilDay)) throw new Error("bad date");
  const { supabase, userId } = await requireUser();
  const { error } = untilDay
    ? await supabase.from("task_snoozes").upsert({ user_id: userId, task_id: taskId, until_day: untilDay }, { onConflict: "user_id,task_id" })
    : await supabase.from("task_snoozes").delete().eq("task_id", taskId);
  if (error) throw error;
  revalidatePath("/", "layout");
}

export type InterviewInput = {
  id?: string;
  goalId: string | null;
  companyRole: string;
  kind: InterviewKind;
  stage: string;
  date: string;
  asked: string;
  wentWell: string;
  wentBadly: string;
  lessons: string;
  result: InterviewResult | null;
  topics: { topicId: number; wentBadly: boolean }[];
  habits: { topicId: number; kept: boolean }[];
};

const clean = (v: string) => v.trim() || null;

export async function saveInterview(input: InterviewInput) {
  const { supabase, userId } = await requireUser();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("bad date");
  if (input.kind !== "real" && input.kind !== "mock") throw new Error("bad kind");
  if (input.result && !["pending", "passed", "failed"].includes(input.result)) throw new Error("bad result");
  if (input.goalId) {
    // RLS only returns the user's own goals
    const { data } = await supabase.from("goals").select("id").eq("id", input.goalId).maybeSingle();
    if (!data) throw new Error("unknown job");
  }
  const row = {
    user_id: userId,
    goal_id: input.goalId,
    company_role: clean(input.companyRole),
    kind: input.kind,
    stage: clean(input.stage),
    date: input.date,
    asked: clean(input.asked),
    went_well: clean(input.wentWell),
    went_badly: clean(input.wentBadly),
    lessons: clean(input.lessons),
    result: input.result,
  };
  let logId = input.id;
  if (logId) {
    const { error } = await supabase.from("interview_log").update(row).eq("id", logId);
    if (error) throw error;
  } else {
    const { data, error } = await supabase.from("interview_log").insert(row).select("id").single();
    if (error) throw error;
    logId = data.id as string;
  }

  // topics and habits are replaced as a whole on every save
  const del1 = await supabase.from("interview_log_topics").delete().eq("log_id", logId);
  if (del1.error) throw del1.error;
  const topics = [...new Map(input.topics.map((t) => [t.topicId, t])).values()];
  if (topics.length) {
    const { error } = await supabase
      .from("interview_log_topics")
      .insert(topics.map((t) => ({ log_id: logId, topic_id: t.topicId, went_badly: t.wentBadly })));
    if (error) throw error;
  }
  const del2 = await supabase.from("habit_checks").delete().eq("log_id", logId);
  if (del2.error) throw del2.error;
  const habits = [...new Map(input.habits.map((h) => [h.topicId, h])).values()];
  if (habits.length) {
    const { error } = await supabase
      .from("habit_checks")
      .insert(habits.map((h) => ({ user_id: userId, log_id: logId, topic_id: h.topicId, kept: h.kept })));
    if (error) throw error;
  }
  revalidatePath("/", "layout");
  redirect(`/interviews#log-${logId}`);
}

export async function deleteInterview(id: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("interview_log").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/", "layout");
  redirect("/interviews");
}
