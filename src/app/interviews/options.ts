import type { Goal, Topic } from "@/lib/types";

export function formOptions(topics: Topic[], goals: Goal[], keepGoalId?: string | null) {
  return {
    topics: topics.filter((t) => t.side !== "habit").map((t) => ({ id: t.id, name_he: t.name_he })),
    habits: topics.filter((t) => t.side === "habit").map((t) => ({ id: t.id, name_he: t.name_he })),
    goals: goals
      .filter((g) => g.status === "open" || g.id === keepGoalId)
      .map((g) => ({ id: g.id, label: [g.company, g.role_title].filter(Boolean).join(", ") })),
  };
}
