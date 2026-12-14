"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TaskResult, TopicStatus } from "@/lib/types";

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
