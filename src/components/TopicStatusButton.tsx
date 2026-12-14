"use client";

import { useTransition } from "react";
import { setTopicStatus } from "@/app/actions";

export function TopicStatusButton({ topicId, closed }: { topicId: number; closed: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => setTopicStatus(topicId, closed ? "in_progress" : "closed"))}
      className="shrink-0 rounded-lg border border-line px-4 py-2 text-sm text-ink-soft transition-all duration-200 hover:border-accent-2 hover:text-accent-2 active:scale-95 disabled:opacity-50"
    >
      {closed ? "פתיחה מחדש" : "סגירת הנושא"}
    </button>
  );
}
