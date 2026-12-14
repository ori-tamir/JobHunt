"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string };

function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "/";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

const ERRORS: Record<string, string> = {
  "Invalid login credentials": "האימייל או הסיסמה לא נכונים.",
  "Email not confirmed": "צריך קודם לאשר את האימייל. בדוק את תיבת הדואר.",
  "User already registered": "כבר יש חשבון עם האימייל הזה. נסה להתחבר.",
};

function translate(msg: string) {
  if (ERRORS[msg]) return ERRORS[msg];
  if (msg.toLowerCase().includes("password")) return "הסיסמה צריכה להיות באורך 6 תווים לפחות.";
  if (msg.toLowerCase().includes("rate limit")) return "יותר מדי ניסיונות. נסה שוב בעוד כמה דקות.";
  return "משהו השתבש. נסה שוב.";
}

export async function authenticate(_prev: AuthState, form: FormData): Promise<AuthState> {
  const mode = form.get("mode") === "signup" ? "signup" : "signin";
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  if (!email || !password) return { error: "צריך למלא אימייל וסיסמה." };

  const supabase = await createClient();

  if (mode === "signin") {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: translate(error.message) };
    redirect(next);
  }

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
      data: { full_name: String(form.get("name") ?? "").trim() || undefined },
    },
  });
  if (error) return { error: translate(error.message) };
  if (data.session) redirect(next);
  return { message: "שלחנו לך אימייל עם קישור לאישור. אחרי האישור תיכנס ישר לאתר." };
}
