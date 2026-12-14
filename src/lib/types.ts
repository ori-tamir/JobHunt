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
  domain_id?: number | null;
  domain: { name_he: string; sort_order: number } | null;
  roles: { id: number; name_he: string }[];
};

export type Role = { id: number; name_he: string; name_en: string | null; family: string | null };
export type Domain = { id: number; name_he: string; sort_order: number };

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
  /** false when the weekly check found the link broken; such tasks are hidden from students */
  link_ok?: boolean | null;
  link_checked_at?: string | null;
};

export type Progress = {
  task_id: number;
  done: boolean;
  result: TaskResult | null;
  my_notes: string | null;
  done_at: string | null;
};

export type SelfRating = "strong" | "medium" | "weak" | "unknown";
export type GoalWeight = "essential" | "important" | "nice";

export type TopicState = {
  topic_id: number;
  status: TopicStatus;
  priority_override: Priority | null;
  self_rating: SelfRating | null;
};

export type Goal = {
  id: string;
  company: string;
  role_title: string | null;
  interview_date: string | null;
  stage: string | null;
  status: "open" | "closed";
  color: string | null;
  created_at: string;
  topics: { topic_id: number; weight: GoalWeight; reason_quote: string | null }[];
};

export type Profile = {
  display_name: string | null;
  preferred_languages: string[];
  daily_minutes: number;
  onboarded: boolean;
  is_admin: boolean;
};

export const WEIGHT_LABEL: Record<GoalWeight, string> = {
  essential: "חיוני",
  important: "חשוב",
  nice: "נחמד לדעת",
};

export const RATING_LABEL: Record<SelfRating, string> = {
  strong: "חזק",
  medium: "בינוני",
  weak: "חלש",
  unknown: "לא יודע",
};

export const GOAL_COLORS = ["#f2c27e", "#6fd3c1", "#f08a6c", "#b9a3f0", "#c8e07a"];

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

export type InterviewKind = "real" | "mock";
export type InterviewResult = "pending" | "passed" | "failed";

export type InterviewLog = {
  id: string;
  goal_id: string | null;
  company_role: string | null;
  kind: InterviewKind | null;
  stage: string | null;
  asked: string | null;
  went_well: string | null;
  went_badly: string | null;
  lessons: string | null;
  result: InterviewResult | null;
  date: string;
  topics: { topic_id: number; went_badly: boolean }[];
  habits: { topic_id: number; kept: boolean }[];
};

export const KIND_LABEL: Record<InterviewKind, string> = { real: "ראיון אמיתי", mock: "ראיון דמה" };
export const INTERVIEW_RESULT_LABEL: Record<InterviewResult, string> = {
  pending: "מחכה לתשובה",
  passed: "עברתי",
  failed: "לא עברתי",
};
