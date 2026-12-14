import type { Priority, Progress, Task, Topic, TopicState } from "./types";

const PRIORITY_WEIGHT: Record<Priority, number> = { high: 3, medium: 2, low: 1 };
const RESULT_VALUE = { alone: 1, hint: 0.5, no: 0 } as const;
const RETRY_AFTER_DAYS = 3;

/** A task counts as finished unless it was marked "no" and the retry window has passed. */
export function isFinished(p: Progress | undefined, now = Date.now()): boolean {
  if (!p?.done) return false;
  if (p.result !== "no") return true;
  if (!p.done_at) return true;
  return now - new Date(p.done_at).getTime() < RETRY_AFTER_DAYS * 86_400_000;
}

export type TopicSummary = {
  topic: Topic;
  total: number;
  done: number;
  /** 0..1, share of the topic still to learn */
  weakness: number;
  score: number;
  status: TopicState["status"];
  nextTask: Task | null;
  minutesLeft: number;
  /** one entry per task in order, for the LED row */
  leds: ("on" | "miss" | "off")[];
};

export function summarize(
  topics: Topic[],
  tasks: Task[],
  progress: Map<number, Progress>,
  states: Map<number, TopicState>,
  preferredLanguages: string[] = [],
): TopicSummary[] {
  const byTopic = new Map<number, Task[]>();
  for (const t of tasks) {
    const list = byTopic.get(t.topic_id) ?? [];
    list.push(t);
    byTopic.set(t.topic_id, list);
  }
  const now = Date.now();

  return topics.map((topic) => {
    const list = (byTopic.get(topic.id) ?? []).sort((a, b) => a.sort_order - b.sort_order);
    const state = states.get(topic.id);
    let earned = 0;
    let done = 0;
    let minutesLeft = 0;
    let nextTask: Task | null = null;
    const leds: TopicSummary["leds"] = [];
    for (const task of list) {
      const p = progress.get(task.id);
      leds.push(!p?.done ? "off" : p.result === "no" ? "miss" : "on");
      if (p?.done) {
        done++;
        earned += p.result ? RESULT_VALUE[p.result] : 1;
      }
      if (!isFinished(p, now)) {
        minutesLeft += task.est_minutes ?? 0;
        const fitsLanguage =
          preferredLanguages.length === 0 ||
          task.languages.length === 0 ||
          task.languages.some((l) => preferredLanguages.includes(l));
        if (!nextTask && fitsLanguage) nextTask = task;
      }
    }
    const total = list.length;
    const weakness = total === 0 ? 1 : 1 - earned / total;
    const status = state?.status ?? (done > 0 ? "in_progress" : "not_started");
    const priority = state?.priority_override ?? topic.default_priority;
    const score = status === "closed" || total === 0 ? 0 : PRIORITY_WEIGHT[priority] * weakness;
    return { topic, total, done, weakness, score, status, nextTask: status === "closed" ? null : nextTask, minutesLeft, leds };
  });
}

/** The single next thing to do: first open task in the highest-scoring topic. */
export function pickNext(summaries: TopicSummary[]): TopicSummary | null {
  return (
    summaries
      .filter((s) => s.nextTask && s.score > 0)
      .sort((a, b) => b.score - a.score || a.topic.sort_order - b.topic.sort_order)[0] ?? null
  );
}
