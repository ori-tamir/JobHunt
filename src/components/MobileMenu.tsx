"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

export function MobileMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => setMounted(true), []);

  // Close when the route changes.
  useEffect(() => setOpen(false), [pathname]);

  // Lock page scroll while open, close on Escape.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Rendered into <body>: the header uses backdrop-blur, which would otherwise
  // make this fixed panel position relative to the header instead of the screen.
  const panel = (
    <div
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) setOpen(false);
      }}
      className={`fixed inset-x-0 top-[57px] bottom-0 z-40 flex flex-col overflow-y-auto overscroll-contain bg-panel px-4 py-6 transition-all duration-300 ease-out-soft md:hidden ${
        open ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-2 opacity-0"
      }`}
    >
      {children}
    </div>
  );

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="תפריט"
        className="rounded-md p-2 text-ink-soft transition-colors hover:bg-trace"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d={open ? "M5 5l10 10M15 5L5 15" : "M3 6h14M3 10h14M3 14h14"} />
        </svg>
      </button>
      {mounted && createPortal(panel, document.body)}
    </>
  );
}
