"use client";

import { useActionState, useState } from "react";
import { authenticate, type AuthState } from "./actions";

export function LoginForm({ initialMode, next }: { initialMode: "signin" | "signup"; next: string }) {
  const [mode, setMode] = useState(initialMode);
  const [state, action, pending] = useActionState<AuthState, FormData>(authenticate, {});

  if (state.message) {
    return (
      <div className="rise rounded-xl border border-accent/40 bg-accent-soft px-5 py-6 text-center">
        <p className="font-semibold">כמעט שם</p>
        <p className="mt-1 text-ink-soft">{state.message}</p>
      </div>
    );
  }

  const field =
    "mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 outline-none transition-colors duration-200 placeholder:text-muted/60 hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)]";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="next" value={next} />

      <div className="grid grid-cols-2 rounded-lg border border-line bg-surface p-1 text-sm">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-md py-2 transition-all duration-300 ${mode === m ? "bg-trace text-ink" : "text-ink-soft hover:text-accent-2"}`}
          >
            {m === "signin" ? "כניסה" : "הרשמה"}
          </button>
        ))}
      </div>

      {mode === "signup" && (
        <label className="rise block text-sm font-semibold">
          שם
          <input name="name" autoComplete="given-name" className={field} placeholder="איך לקרוא לך" />
        </label>
      )}
      <label className="block text-sm font-semibold">
        אימייל
        <input name="email" type="email" required autoComplete="email" dir="ltr" className={`${field} text-left`} />
      </label>
      <label className="block text-sm font-semibold">
        סיסמה
        <input
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          dir="ltr"
          className={`${field} text-left`}
        />
      </label>

      {state.error && <p className="rise text-sm text-warm">{state.error}</p>}

      <button
        disabled={pending}
        className="w-full rounded-lg bg-accent py-3 font-bold text-accent-ink transition-all duration-200 hover:bg-accent-2 hover:shadow-[0_0_20px_-2px_var(--accent)] active:scale-[0.99] disabled:opacity-60"
      >
        {pending ? "רגע..." : mode === "signin" ? "כניסה" : "יצירת חשבון"}
      </button>
    </form>
  );
}
