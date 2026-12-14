"use client";

import { useTransition } from "react";
import { snoozeTask } from "@/app/actions";

export function SnoozeButton({ taskId, until }: { taskId: number; until: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(() => snoozeTask(taskId, until))}
      disabled={pending}
      className="rounded-lg px-2.5 py-1 text-sm text-muted transition-colors hover:text-accent-2 disabled:opacity-40"
    >
      {pending ? "..." : "דחייה למחר"}
    </button>
  );
}
