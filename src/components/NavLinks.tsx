"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "דף הבית" },
  { href: "/topics", label: "נושאים" },
  { href: "/today", label: "היום שלי" },
  { href: "/interviews", label: "יומן ראיונות" },
  { href: "/habits", label: "הרגלים" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {LINKS.map((l) => {
        if (!l.href) {
          return (
            <span key={l.label} className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-muted/70">
              {l.label}
              <span className="font-mono text-[10px]">SOON</span>
            </span>
          );
        }
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`relative rounded-md px-3 py-2 text-[15px] transition-colors duration-200 ${
              active ? "bg-trace font-semibold text-ink" : "text-ink-soft hover:bg-trace/50 hover:text-accent-2"
            }`}
          >
            {active && <span className="absolute top-1/2 -left-[21px] max-md:hidden h-2 w-2 -translate-y-1/2 rounded-full bg-accent-2 shadow-[0_0_8px_var(--accent)]" />}
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
