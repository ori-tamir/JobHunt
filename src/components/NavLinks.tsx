"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "דף הבית" },
  { href: "/topics", label: "נושאים" },
  { href: null, label: "היום שלי" },
  { href: null, label: "יומן ראיונות" },
  { href: null, label: "הרגלים" },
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
              <span className="text-[11px]">בקרוב</span>
            </span>
          );
        }
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`relative rounded-md px-3 py-2 text-[15px] transition-colors duration-200 ${
              active ? "bg-surface font-semibold text-ink shadow-[0_1px_0_var(--line)]" : "text-ink-soft hover:bg-line/50 hover:text-ink"
            }`}
          >
            {active && <span className="absolute inset-y-2 right-0 w-0.5 rounded-full bg-accent" />}
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
