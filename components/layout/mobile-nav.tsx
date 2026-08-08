"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();

  return (
    <div className="sticky top-0 z-40 border-b border-[var(--border)] bg-[rgba(9,10,12,0.9)] backdrop-blur-xl md:hidden">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="text-base font-semibold tracking-tight">
          Royale<span className="text-[var(--gold)]">Lens</span>
        </div>
      </div>
      <div className="scrollbar-thin flex gap-1 overflow-x-auto px-3 pb-3">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-[var(--gold-soft)] text-[var(--gold)]"
                  : "bg-white/[0.03] text-[var(--text-muted)]",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
