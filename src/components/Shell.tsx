import Link from "next/link";
import { getUser } from "@/lib/data";
import { signOut } from "@/app/actions";
import { NavLinks } from "./NavLinks";
import { MobileMenu } from "./MobileMenu";

export async function Shell({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const nav = (
    <>
      <NavLinks />
      <div className="mt-8">
        <p className="px-3 text-xs font-semibold tracking-wide text-muted">המשרות שלי</p>
        <div className="mt-2 rounded-lg border border-dashed border-line-strong px-3 py-3 text-sm text-muted">
          כאן יופיעו המשרות שאתה מתכונן אליהן, כל אחת עם תוכנית משלה.
          <span className="mt-1 block text-xs">בקרוב</span>
        </div>
      </div>
      {user && (
        <form action={signOut} className="mt-auto pt-8">
          <p className="truncate px-3 text-xs text-muted" dir="ltr">
            {user.email}
          </p>
          <button className="mt-1 rounded-md px-3 py-1.5 text-sm text-ink-soft transition-colors hover:bg-line/60 hover:text-ink">
            יציאה
          </button>
        </form>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-l border-line px-4 py-6 md:flex">
        <Logo />
        <div className="mt-8 flex flex-1 flex-col">{nav}</div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur md:hidden">
          <Logo />
          <MobileMenu>{nav}</MobileMenu>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8 md:px-10 md:py-12">{children}</main>
      </div>
    </div>
  );
}

export function Logo() {
  return (
    <Link href="/" className="group inline-flex items-baseline gap-1.5 px-3">
      <span className="font-display text-xl font-bold tracking-tight">JobHunt</span>
      <span className="h-1.5 w-1.5 rounded-full bg-accent transition-transform duration-300 group-hover:scale-150" />
    </Link>
  );
}
