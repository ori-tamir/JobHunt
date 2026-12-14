export function EnTag({ children }: { children: React.ReactNode }) {
  return (
    <span dir="ltr" className="inline-block rounded bg-line/60 px-1.5 py-0.5 font-sans text-[11px] leading-none tracking-wide text-muted">
      {children}
    </span>
  );
}
