import Link from "next/link";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  actionHref = "/system",
  actionLabel = "Go to System",
  className,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "surface flex flex-col items-start gap-4 px-6 py-10 sm:px-8",
        className,
      )}
    >
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-[var(--text-muted)]">
          {description}
        </p>
      </div>
      <Link
        href={actionHref}
        className="inline-flex h-9 items-center rounded-[10px] bg-[var(--accent)] px-3.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        {actionLabel}
      </Link>
    </div>
  );
}
