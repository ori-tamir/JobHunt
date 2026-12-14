"use client";

import { useTransition } from "react";
import { setTopicStatus } from "@/app/actions";

export function TopicStatusButton({ topicId, closed }: { topicId: number; closed: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => setTopicStatus(topicId, closed ? "in_progress" : "closed"))}
      className="shrink-0 rounded-full border border-line px-4 py-2 text-sm text-ink-soft transition-all duration-200 hover:border-line-strong hover:text-ink active:scale-95 disabled:opacity-50"
    >
      {closed ? "פתיחה מחדש" : "סגירת הנושא"}
    </button>
  );
}
