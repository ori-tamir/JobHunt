export type TopicSide = "technical" | "prep" | "habit";
export type Priority = "high" | "medium" | "low";
export type TaskType = "learn" | "exercise" | "mock_video" | "personal";
export type Difficulty = "easy" | "medium" | "hard";
export type TaskResult = "alone" | "hint" | "no";
export type TopicStatus = "not_started" | "in_progress" | "closed";

export type Topic = {
  id: number;
  slug: string;
  name_he: string;
  name_en: string;
  side: TopicSide;
  default_priority: Priority;
  all_roles: boolean;
  sort_order: number;
  why_it_matters: string | null;
  domain: { name_he: string; sort_order: number } | null;
  roles: { name_he: string }[];
};

export type Task = {
  id: number;
  topic_id: number;
  sort_order: number;
  type: TaskType;
  difficulty: Difficulty;
  title_he: string;
  url: string | null;
  note_he: string | null;
  languages: string[];
  est_minutes: number | null;
};

export type Progress = {
  task_id: number;
  done: boolean;
  result: TaskResult | null;
  my_notes: string | null;
  done_at: string | null;
};

export type TopicState = {
  topic_id: number;
  status: TopicStatus;
  priority_override: Priority | null;
};

export const TYPE_LABEL: Record<TaskType, string> = {
  learn: "לימוד",
  exercise: "תרגיל",
  mock_video: "ראיון דמה בסרטון",
  personal: "משימה אישית",
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "קל",
  medium: "בינוני",
  hard: "קשה",
};

export const RESULT_LABEL: Record<TaskResult, string> = {
  alone: "הצלחתי לבד",
  hint: "עם רמז",
  no: "לא הצלחתי",
};
