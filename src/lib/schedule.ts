import { isFinished, type TopicSummary } from "./scoring";
import type { Goal, Progress, Task } from "./types";

export type PlannedTask = { task: Task; topicId: number; minutes: number };
export type PlanDay = {
  /** yyyy-mm-dd */
  date: string;
  offset: number;
  tasks: PlannedTask[];
  minutes: number;
  review: boolean;
};

export type Schedule = {
  days: PlanDay[];
  /** nearest open interview, if any */
  target: { goal: Goal; days: number } | null;
  /** essential topics of the nearest interview that don't fit before it */
  uncovered: { topicId: number; minutesMissing: number }[];
  totalNeeded: number;
  budget: number;
};

const DEFAULT_MINUTES = 30;

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function todayIL(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(now);
}

type Lane = { topicId: number; score: number; queue: Task[]; assigned: number };

/**
 * Builds the plan from today until the nearest interview (or just today when there is none).
 * Nothing here is stored: it is recomputed on every visit, so a missed day simply reflows.
 */
export function buildSchedule(opts: {
  summaries: TopicSummary[];
  tasks: Task[];
  progress: Map<number, Progress>;
  snoozes: Map<number, string>;
  goals: Goal[];
  dailyMinutes: number;
  preferredLanguages: string[];
  today?: string;
  /** minutes already done today; today's capacity shrinks by this */
  usedToday?: number;
  /** cap on days shown when there is no interview */
  horizonWithoutInterview?: number;
}): Schedule {
  const today = opts.today ?? todayIL();
  const daily = Math.max(10, opts.dailyMinutes || 60);
  const now = Date.now();

  // nearest open interview that hasn't passed
  let target: Schedule["target"] = null;
  for (const g of opts.goals) {
    if (g.status !== "open" || !g.interview_date) continue;
    const d = Math.round((Date.parse(g.interview_date) - Date.parse(today)) / 86_400_000);
    if (d >= 0 && (!target || d < target.days)) target = { goal: g, days: d };
  }

  // days before the interview day itself; at least today
  const dayCount = target ? Math.max(1, target.days) : (opts.horizonWithoutInterview ?? 1);
  const reviewDay = target && target.days >= 2 ? dayCount - 1 : -1;

  const prefs = opts.preferredLanguages;
  const fits = (t: Task) => prefs.length === 0 || t.languages.length === 0 || t.languages.some((l) => prefs.includes(l));

  const byTopic = new Map<number, Task[]>();
  for (const t of opts.tasks) {
    if (isFinished(opts.progress.get(t.id), now) || !fits(t)) continue;
    const list = byTopic.get(t.topic_id) ?? [];
    list.push(t);
    byTopic.set(t.topic_id, list);
  }

  const lanes: Lane[] = opts.summaries
    .filter((s) => s.score > 0 && byTopic.has(s.topic.id))
    .sort((a, b) => b.score - a.score)
    .map((s) => ({
      topicId: s.topic.id,
      score: s.score,
      queue: [...byTopic.get(s.topic.id)!].sort((a, b) => a.sort_order - b.sort_order),
      assigned: 0,
    }));

  const mins = (t: Task) => t.est_minutes ?? DEFAULT_MINUTES;
  const days: PlanDay[] = [];

  for (let offset = 0; offset < dayCount; offset++) {
    const date = addDays(today, offset);
    const day: PlanDay = { date, offset, tasks: [], minutes: 0, review: offset === reviewDay };

    if (day.review) {
      // last day before the interview: one mock interview video from the job's topics, kept light
      const goalTopics = new Set(target!.goal.topics.map((t) => t.topic_id));
      for (const lane of lanes) {
        if (!goalTopics.has(lane.topicId)) continue;
        const i = lane.queue.findIndex((t) => t.type === "mock_video");
        if (i >= 0) {
          const [t] = lane.queue.splice(i, 1);
          day.tasks.push({ task: t, topicId: lane.topicId, minutes: mins(t) });
          day.minutes += mins(t);
          break;
        }
      }
      days.push(day);
      continue;
    }

    const capacity = offset === 0 ? daily - (opts.usedToday ?? 0) : daily;
    if (capacity <= 0) {
      days.push(day);
      continue;
    }
    let lastTopic: number | null = null;
    // keep picking until the day is full; a single oversized task still fits an empty day
    for (;;) {
      const candidates = lanes.filter((l) => {
        const next = l.queue.find((t) => !opts.snoozes.get(t.id) || opts.snoozes.get(t.id)! <= date);
        return next && (day.minutes === 0 || day.minutes + mins(next) <= capacity);
      });
      if (candidates.length === 0) break;
      // prefer a different topic than the previous pick, so each day touches at least two topics
      const pool = candidates.length > 1 ? candidates.filter((l) => l.topicId !== lastTopic) : candidates;
      // higher score wins, discounted by the time already given to that topic
      pool.sort((a, b) => b.score / (1 + b.assigned / 90) - a.score / (1 + a.assigned / 90));
      const lane = pool[0];
      const idx = lane.queue.findIndex((t) => !opts.snoozes.get(t.id) || opts.snoozes.get(t.id)! <= date);
      const [t] = lane.queue.splice(idx, 1);
      day.tasks.push({ task: t, topicId: lane.topicId, minutes: mins(t) });
      day.minutes += mins(t);
      lane.assigned += mins(t);
      lastTopic = lane.topicId;
      if (day.minutes >= capacity) break;
    }
    days.push(day);
  }

  // honest coverage check for the nearest interview's essential topics
  const uncovered: Schedule["uncovered"] = [];
  let totalNeeded = 0;
  if (target) {
    for (const gt of target.goal.topics) {
      const left = (byTopic.get(gt.topic_id) ?? []).reduce((n, t) => n + mins(t), 0);
      totalNeeded += left;
      if (gt.weight !== "essential") continue;
      const lane = lanes.find((l) => l.topicId === gt.topic_id);
      const missing = lane ? lane.queue.reduce((n, t) => n + mins(t), 0) : 0;
      if (missing > 0) uncovered.push({ topicId: gt.topic_id, minutesMissing: missing });
    }
  }

  return { days, target, uncovered, totalNeeded, budget: dayCount * daily };
}
