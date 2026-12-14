export function EnTag({ children }: { children: React.ReactNode }) {
  return (
    <span dir="ltr" className="inline-block font-mono text-[11px] leading-none tracking-tight text-muted">
      {children}
    </span>
  );
}
