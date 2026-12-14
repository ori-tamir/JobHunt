import type { Metadata } from "next";
import { Logo } from "@/components/Shell";
import { LoginForm } from "./LoginForm";
import { Traces } from "@/components/Board";

export const metadata: Metadata = { title: "כניסה" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const mode = sp.mode === "signup" ? "signup" : "signin";
  const next = typeof sp.next === "string" ? sp.next : "/";
  const failed = sp.error === "confirm";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-12">
      <Traces />
      <div className="rise pins relative z-10 w-full max-w-sm rounded-2xl border border-line bg-surface p-7">
        <div className="mb-10 text-center">
          <Logo />
          <p className="mt-3 text-ink-soft">צעד אחד ברור בכל יום, עד הראיון.</p>
        </div>
        {failed && <p className="mb-4 text-center text-sm text-warm">הקישור לאישור פג או כבר שומש. נסה להתחבר.</p>}
        <LoginForm initialMode={mode} next={next} />
      </div>
    </div>
  );
}
