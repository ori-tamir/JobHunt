import Link from "next/link";
import { getUser } from "@/lib/data";
import { signOut } from "@/app/actions";
import { NavLinks } from "./NavLinks";
import { MobileMenu } from "./MobileMenu";
import { Traces } from "./Board";

export async function Shell({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const nav = (
    <>
      <NavLinks />
      <div className="mt-8">
        <p className="px-3 font-mono text-[11px] text-muted">MY JOBS · המשרות שלי</p>
        <div className="mt-2 rounded-lg border border-dashed border-line-strong px-3 py-3 text-sm leading-relaxed text-muted">
          כאן יופיעו המשרות שאתה מתכונן אליהן, כל אחת עם תוכנית משלה.
          <span className="mt-1 block font-mono text-[11px] text-accent">SOON</span>
        </div>
      </div>
      {user && (
        <form action={signOut} className="mt-auto pt-8">
          <p className="truncate px-3 font-mono text-[11px] text-muted" dir="ltr">
            {user.email}
          </p>
          <button className="mt-1 rounded-md px-3 py-1.5 text-sm text-ink-soft transition-colors hover:text-accent-2">
            יציאה
          </button>
        </form>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 z-10 hidden h-screen w-60 shrink-0 flex-col border-l border-trace bg-panel px-4 py-7 md:flex">
        <Logo />
        <div className="mt-9 flex flex-1 flex-col">{nav}</div>
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Traces />
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-trace bg-panel/95 px-4 py-3 backdrop-blur md:hidden">
          <Logo />
          <MobileMenu>{nav}</MobileMenu>
        </header>
        <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-5 py-8 md:px-10 md:py-12">{children}</main>
      </div>
    </div>
  );
}

export function Logo() {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5 px-3">
      <span className="relative flex h-3 w-3 items-center justify-center rounded-full border-2 border-accent transition-all duration-300 group-hover:border-accent-2 group-hover:shadow-[0_0_10px_var(--accent)]">
        <span className="h-1 w-1 rounded-full bg-accent-2" />
      </span>
      <span className="text-xl font-extrabold tracking-tight">JobHunt</span>
    </Link>
  );
}
