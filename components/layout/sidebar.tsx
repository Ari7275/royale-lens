"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SyncPanel } from "@/components/system/sync-panel";
import { NAV_ITEMS } from "./nav";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--sidebar)] flex-col border-r border-[var(--border)] bg-[rgba(9,10,12,0.82)] px-5 py-6 backdrop-blur-xl md:flex">
      <div className="mb-10 px-2">
        <div className="text-[11px] font-medium tracking-[0.22em] text-[var(--text-faint)] uppercase">
          Local analytics
        </div>
        <div className="mt-2 font-[family-name:var(--font-sora)] text-xl font-semibold tracking-tight text-[var(--text)]">
          Royale<span className="text-[var(--gold)]">Lens</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
          Premium insight from your synced Clash Royale data.
        </p>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center justify-between rounded-xl px-3 py-2.5 transition-colors duration-150",
                active
                  ? "bg-[var(--gold-soft)] text-[var(--text)]"
                  : "text-[var(--text-muted)] hover:bg-white/[0.03] hover:text-[var(--text)]",
              )}
            >
              <span className="text-sm font-medium tracking-tight">{item.label}</span>
              <span
                className={cn(
                  "text-[11px] tracking-wide uppercase transition-opacity",
                  active ? "text-[var(--gold)] opacity-100" : "opacity-0 group-hover:opacity-60",
                )}
              >
                {item.description}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl border border-[var(--border)] bg-white/[0.02] p-4">
        <div className="text-[11px] tracking-[0.18em] text-[var(--text-faint)] uppercase">
          Sync
        </div>
        <p className="mt-2 mb-3 text-sm leading-relaxed text-[var(--text-muted)]">
          On demand only — no background jobs.
        </p>
        <SyncPanel compact />
        <Link
          href="/system"
          className="mt-3 block text-center text-[11px] tracking-[0.12em] text-[var(--text-faint)] uppercase transition hover:text-[var(--gold)]"
        >
          System details
        </Link>
      </div>
    </aside>
  );
}
