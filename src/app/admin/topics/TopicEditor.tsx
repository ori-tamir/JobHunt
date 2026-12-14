"use client";

import { useState, useTransition } from "react";
import {
  adminAddTask,
  adminCreateTopic,
  adminDeleteTask,
  adminMoveTask,
  adminSaveTask,
  adminSaveTopic,
  type AdminTaskInput,
  type AdminTopicInput,
} from "@/app/actions";
import { DIFFICULTY_LABEL, TYPE_LABEL, type Task } from "@/lib/types";

const field =
  "mt-1 w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm font-normal outline-none transition-colors duration-200 hover:border-line-strong focus:border-accent";
const LANGS = ["C", "C++", "Python"];

function isRedirect(e: unknown) {
  return Boolean(e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT"));
}

function SaveButton({ pending, dirty, label = "שמירה" }: { pending: boolean; dirty: boolean; label?: string }) {
  return (
    <button
      type="submit"
      disabled={pending || !dirty}
      className="rounded-lg bg-accent px-4 py-2 text-sm font-bold text-paper transition-all duration-200 hover:bg-accent-2 active:scale-95 disabled:opacity-40"
    >
      {pending ? "שומר..." : label}
    </button>
  );
}

export function TopicForm({
  topicId,
  initial,
  domains,
  roles,
}: {
  topicId: number | null;
  initial: AdminTopicInput;
  domains: { id: number; name_he: string }[];
  roles: { id: number; name_he: string }[];
}) {
  const [v, setV] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const set = <K extends keyof AdminTopicInput>(k: K, val: AdminTopicInput[K]) => setV((p) => ({ ...p, [k]: val }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          try {
            if (topicId) {
              await adminSaveTopic(topicId, v);
              setSaved(v);
            } else await adminCreateTopic(v);
          } catch (err) {
            if (isRedirect(err)) throw err;
            setError("השמירה נכשלה. אולי השם באנגלית כבר קיים?");
          }
        });
      }}
      className="grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 md:p-6"
    >
      <label className="block text-sm font-semibold">
        שם בעברית
        <input value={v.name_he} onChange={(e) => set("name_he", e.target.value)} className={field} required />
      </label>
      <label className="block text-sm font-semibold">
        שם באנגלית
        <input value={v.name_en} onChange={(e) => set("name_en", e.target.value)} className={field} dir="ltr" required />
      </label>
      <label className="block text-sm font-semibold sm:col-span-2">
        למה זה חשוב
        <textarea value={v.why_it_matters} onChange={(e) => set("why_it_matters", e.target.value)} rows={2} className={`${field} resize-y`} />
      </label>
      <label className="block text-sm font-semibold">
        תחום
        <select value={v.domain_id ?? ""} onChange={(e) => set("domain_id", e.target.value ? Number(e.target.value) : null)} className={field}>
          <option value="">בלי תחום</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name_he}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-semibold">
          עדיפות
          <select value={v.default_priority} onChange={(e) => set("default_priority", e.target.value as AdminTopicInput["default_priority"])} className={field}>
            <option value="high">גבוהה</option>
            <option value="medium">בינונית</option>
            <option value="low">נמוכה</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          צד
          <select value={v.side} onChange={(e) => set("side", e.target.value as AdminTopicInput["side"])} className={field}>
            <option value="technical">טכני</option>
            <option value="prep">הכנה אישית</option>
            <option value="habit">הרגל</option>
          </select>
        </label>
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={v.all_roles} onChange={(e) => set("all_roles", e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          מתאים לכל התפקידים
        </label>
        {!v.all_roles && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {roles.map((r) => {
              const on = v.role_ids.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => set("role_ids", on ? v.role_ids.filter((x) => x !== r.id) : [...v.role_ids, r.id])}
                  className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                    on ? "border-accent bg-accent-soft text-accent-2" : "border-line text-muted hover:text-ink"
                  }`}
                >
                  {r.name_he}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <SaveButton pending={pending} dirty={dirty || !topicId} label={topicId ? "שמירת הנושא" : "יצירת נושא"} />
        {error && <span className="text-sm text-warm">{error}</span>}
        {!dirty && topicId && !pending && <span className="text-xs text-muted">שמור</span>}
      </div>
    </form>
  );
}

const emptyTask: AdminTaskInput = { title_he: "", url: "", note_he: "", type: "learn", difficulty: "easy", est_minutes: null, languages: [] };

function toInput(t: Task): AdminTaskInput {
  return {
    title_he: t.title_he,
    url: t.url ?? "",
    note_he: t.note_he ?? "",
    type: t.type,
    difficulty: t.difficulty,
    est_minutes: t.est_minutes,
    languages: t.languages,
  };
}

function TaskFields({ v, set }: { v: AdminTaskInput; set: (p: Partial<AdminTaskInput>) => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-6">
      <label className="block text-xs font-semibold text-muted md:col-span-3">
        כותרת
        <input value={v.title_he} onChange={(e) => set({ title_he: e.target.value })} className={field} required />
      </label>
      <label className="block text-xs font-semibold text-muted md:col-span-3">
        קישור
        <input value={v.url} onChange={(e) => set({ url: e.target.value })} className={field} dir="ltr" type="url" placeholder="https://" />
      </label>
      <label className="block text-xs font-semibold text-muted md:col-span-6">
        הערה
        <input value={v.note_he} onChange={(e) => set({ note_he: e.target.value })} className={field} />
      </label>
      <label className="block text-xs font-semibold text-muted md:col-span-2">
        סוג
        <select value={v.type} onChange={(e) => set({ type: e.target.value as AdminTaskInput["type"] })} className={field}>
          {Object.entries(TYPE_LABEL).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-semibold text-muted">
        קושי
        <select value={v.difficulty} onChange={(e) => set({ difficulty: e.target.value as AdminTaskInput["difficulty"] })} className={field}>
          {Object.entries(DIFFICULTY_LABEL).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-semibold text-muted">
        דקות
        <input
          type="number"
          min={1}
          value={v.est_minutes ?? ""}
          onChange={(e) => set({ est_minutes: e.target.value ? Number(e.target.value) : null })}
          className={field}
          placeholder="אוטו׳"
        />
      </label>
      <div className="text-xs font-semibold text-muted md:col-span-2">
        שפות קוד
        <div className="mt-1 flex gap-1.5 py-1.5">
          {LANGS.map((l) => {
            const on = v.languages.includes(l);
            return (
              <button
                key={l}
                type="button"
                dir="ltr"
                onClick={() => set({ languages: on ? v.languages.filter((x) => x !== l) : [...v.languages, l] })}
                className={`rounded-md border px-2 py-0.5 font-mono text-xs transition-colors ${
                  on ? "border-accent bg-accent-soft text-accent-2" : "border-line text-muted hover:text-ink"
                }`}
              >
                {l}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function TaskEditor({ task, first, last }: { task: Task; first: boolean; last: boolean }) {
  const [v, setV] = useState(toInput(task));
  const [saved, setSaved] = useState(toInput(task));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const run = (fn: () => Promise<void>) =>
    start(async () => {
      setError(false);
      try {
        await fn();
      } catch {
        setError(true);
      }
    });

  return (
    <li id={`task-${task.id}`} className={`scroll-mt-24 rounded-xl border bg-surface p-4 transition-colors ${task.link_ok === false ? "border-warm/60" : "border-line"}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await adminSaveTask(task.id, v, v.url !== saved.url);
            setSaved(v);
          });
        }}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-muted" dir="ltr">
            <span>#{task.sort_order}</span>
            {task.link_ok === false && <span className="rounded bg-warm-soft px-1.5 py-0.5 text-warm">BROKEN LINK</span>}
            {task.link_ok === true && <span className="led led-on" title="קישור תקין" />}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" disabled={first || pending} onClick={() => run(() => adminMoveTask(task.id, -1))} aria-label="למעלה" className="rounded p-1 text-muted transition-colors hover:text-accent-2 disabled:opacity-30">
              ↑
            </button>
            <button type="button" disabled={last || pending} onClick={() => run(() => adminMoveTask(task.id, 1))} aria-label="למטה" className="rounded p-1 text-muted transition-colors hover:text-accent-2 disabled:opacity-30">
              ↓
            </button>
          </div>
        </div>
        <TaskFields v={v} set={(p) => setV((x) => ({ ...x, ...p }))} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <SaveButton pending={pending} dirty={dirty} />
          {confirmDelete ? (
            <span className="flex items-center gap-2 text-sm">
              <span className="text-warm">ההתקדמות וההערות של כל המשתמשים במשימה יימחקו.</span>
              <button type="button" onClick={() => run(() => adminDeleteTask(task.id))} className="font-semibold text-warm hover:underline">
                מחיקה
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="text-muted hover:text-ink">
                ביטול
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm text-muted transition-colors hover:text-warm">
              מחיקה
            </button>
          )}
          {error && <span className="text-sm text-warm">הפעולה נכשלה.</span>}
        </div>
      </form>
    </li>
  );
}

export function NewTask({ topicId }: { topicId: number }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(emptyTask);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 w-full rounded-xl border border-dashed border-line-strong px-4 py-3 text-sm text-muted transition-colors hover:border-accent hover:text-accent-2"
      >
        + משימה חדשה
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(false);
          try {
            await adminAddTask(topicId, v);
            setV(emptyTask);
            setOpen(false);
          } catch {
            setError(true);
          }
        });
      }}
      className="rise mt-3 rounded-xl border border-accent/50 bg-surface p-4"
    >
      <TaskFields v={v} set={(p) => setV((x) => ({ ...x, ...p }))} />
      <div className="mt-3 flex items-center gap-3">
        <SaveButton pending={pending} dirty={Boolean(v.title_he.trim())} label="הוספה" />
        <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted hover:text-ink">
          ביטול
        </button>
        {error && <span className="text-sm text-warm">ההוספה נכשלה.</span>}
      </div>
    </form>
  );
}
