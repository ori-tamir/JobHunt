import type { Goal, GoalWeight, Priority, Progress, SelfRating, Task, Topic, TopicState } from "./types";

const PRIORITY_WEIGHT: Record<Priority, number> = { high: 3, medium: 2, low: 1 };
const GOAL_WEIGHT: Record<GoalWeight, number> = { essential: 3, important: 2, nice: 1 };
const RESULT_VALUE = { alone: 1, hint: 0.5, no: 0 } as const;
const RATING_WEAKNESS: Record<SelfRating, number> = { strong: 0.3, medium: 0.6, weak: 0.9, unknown: 0.7 };
const RETRY_AFTER_DAYS = 3;
/** Self-rating counts until the student has real data from this many tasks. */
const SELF_RATING_TASKS = 3;
const SELF_RATING_SHARE = 0.3;
/** Each interview question that went badly adds this much weakness, until the topic is practiced again. */
const BAD_INTERVIEW_BUMP = 0.2;

/** A task counts as finished unless it was marked "no" and the retry window has passed. */
export function isFinished(p: Progress | undefined, now = Date.now()): boolean {
  if (!p?.done) return false;
  if (p.result !== "no") return true;
  if (!p.done_at) return true;
  return now - new Date(p.done_at).getTime() < RETRY_AFTER_DAYS * 86_400_000;
}

/** Whole days from today (Israel time) until a yyyy-mm-dd date. Negative when it passed. */
export function daysUntil(date: string | null, now = new Date()): number | null {
  if (!date) return null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(now);
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
}

export function urgency(goal: Pick<Goal, "interview_date">): number {
  const d = daysUntil(goal.interview_date);
  if (d === null || d < 0) return 1;
  if (d <= 7) return 1.5;
  if (d <= 21) return 1.2;
  return 1;
}

export type ScoreContext = {
  preferredLanguages?: string[];
  roleIds?: number[];
  goals?: Goal[];
  /** score only for this goal (per-job plan view) */
  focusGoal?: Goal | null;
  /** topics that went badly in an interview, with the interview date */
  badTopics?: { topic_id: number; date: string }[];
};

export type TopicSummary = {
  topic: Topic;
  total: number;
  done: number;
  /** 0..1, share of the topic still to learn */
  weakness: number;
  relevance: number;
  score: number;
  status: TopicState["status"];
  nextTask: Task | null;
  minutesLeft: number;
  /** one entry per task in order, for the LED row */
  leds: ("on" | "miss" | "off")[];
  /** weight of this topic in the focused goal, when there is one */
  goalWeight: GoalWeight | null;
  reasonQuote: string | null;
  /** interviews where this topic went badly and that weren't practiced since */
  badInterviews: number;
};

function baseRelevance(topic: Topic, state: TopicState | undefined, roleIds: number[]): number {
  const priority = PRIORITY_WEIGHT[state?.priority_override ?? topic.default_priority];
  if (roleIds.length === 0 || topic.all_roles) return priority;
  const inMyRoles = topic.roles.some((r) => roleIds.includes(r.id));
  return inMyRoles ? priority : priority * 0.4;
}

function relevanceFor(topic: Topic, state: TopicState | undefined, ctx: ScoreContext) {
  const roleIds = ctx.roleIds ?? [];
  if (ctx.focusGoal) {
    const gt = ctx.focusGoal.topics.find((t) => t.topic_id === topic.id);
    return {
      relevance: gt ? GOAL_WEIGHT[gt.weight] * urgency(ctx.focusGoal) : 0,
      goalWeight: gt?.weight ?? null,
      reasonQuote: gt?.reason_quote ?? null,
    };
  }
  const open = (ctx.goals ?? []).filter((g) => g.status === "open");
  let best = 0;
  for (const g of open) {
    const gt = g.topics.find((t) => t.topic_id === topic.id);
    if (gt) best = Math.max(best, GOAL_WEIGHT[gt.weight] * urgency(g));
  }
  const base = baseRelevance(topic, state, roleIds);
  // with open jobs, topics they need come first; the rest still count, but less
  const relevance = open.length > 0 ? Math.max(best, base * 0.5) : base;
  return { relevance, goalWeight: null, reasonQuote: null };
}

export function summarize(
  topics: Topic[],
  tasks: Task[],
  progress: Map<number, Progress>,
  states: Map<number, TopicState>,
  ctx: ScoreContext = {},
): TopicSummary[] {
  const preferred = ctx.preferredLanguages ?? [];
  const byTopic = new Map<number, Task[]>();
  for (const t of tasks) {
    const list = byTopic.get(t.topic_id) ?? [];
    list.push(t);
    byTopic.set(t.topic_id, list);
  }
  const now = Date.now();
  const badByTopic = new Map<number, string[]>();
  for (const b of ctx.badTopics ?? []) {
    const list = badByTopic.get(b.topic_id) ?? [];
    list.push(b.date);
    badByTopic.set(b.topic_id, list);
  }

  return topics.map((topic) => {
    const list = (byTopic.get(topic.id) ?? []).sort((a, b) => a.sort_order - b.sort_order);
    const state = states.get(topic.id);
    let earned = 0;
    let done = 0;
    let minutesLeft = 0;
    let nextTask: Task | null = null;
    let lastDone = "";
    const leds: TopicSummary["leds"] = [];
    for (const task of list) {
      const p = progress.get(task.id);
      leds.push(!p?.done ? "off" : p.result === "no" ? "miss" : "on");
      if (p?.done) {
        done++;
        if (p.done_at && p.done_at.slice(0, 10) > lastDone) lastDone = p.done_at.slice(0, 10);
        earned += p.result ? RESULT_VALUE[p.result] : 1;
      }
      if (!isFinished(p, now)) {
        minutesLeft += task.est_minutes ?? 0;
        const fitsLanguage =
          preferred.length === 0 || task.languages.length === 0 || task.languages.some((l) => preferred.includes(l));
        if (!nextTask && fitsLanguage) nextTask = task;
      }
    }
    const total = list.length;
    let weakness = total === 0 ? 1 : 1 - earned / total;
    if (state?.self_rating && done < SELF_RATING_TASKS) {
      weakness = (1 - SELF_RATING_SHARE) * weakness + SELF_RATING_SHARE * RATING_WEAKNESS[state.self_rating];
    }
    // an interview that went badly counts until a task in the topic is done after it
    const badInterviews = (badByTopic.get(topic.id) ?? []).filter((d) => d >= lastDone).length;
    weakness = Math.min(1, weakness + BAD_INTERVIEW_BUMP * badInterviews);
    const status = state?.status ?? (done > 0 ? "in_progress" : "not_started");
    const { relevance, goalWeight, reasonQuote } = relevanceFor(topic, state, ctx);
    const score = status === "closed" || total === 0 ? 0 : relevance * weakness;
    return {
      topic,
      total,
      done,
      weakness,
      relevance,
      score,
      status,
      nextTask: status === "closed" ? null : nextTask,
      minutesLeft,
      leds,
      goalWeight,
      reasonQuote,
      badInterviews,
    };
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
