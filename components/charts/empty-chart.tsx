export function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-white/[0.015] px-6 text-center text-sm text-[var(--text-muted)]">
      {message}
    </div>
  );
}
