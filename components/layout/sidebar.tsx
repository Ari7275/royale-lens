"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_ITEMS, NavIcon } from "@/components/layout/nav";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "rl-sidebar-collapsed";

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    const next = stored === "1";
    setCollapsed(next);
    document.documentElement.style.setProperty(
      "--sidebar",
      next ? "var(--sidebar-collapsed)" : "var(--sidebar-expanded)",
    );
  }, []);

  function toggle() {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      document.documentElement.style.setProperty(
        "--sidebar",
        next ? "var(--sidebar-collapsed)" : "var(--sidebar-expanded)",
      );
      return next;
    });
  }

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden border-r border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur-md transition-[width] duration-200 ease-[var(--ease-out)] md:flex md:flex-col",
      )}
      style={{ width: "var(--sidebar)" }}
      aria-label="Primary"
    >
      <div
        className={cn(
          "flex h-[var(--header-h)] items-center border-b border-[var(--border)]",
          collapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        <Link
          href="/"
          className={cn(
            "flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none",
            collapsed && "justify-center",
          )}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--accent-soft)] text-[13px] font-semibold tracking-tight text-[var(--accent-text)]">
            RL
          </span>
          {!collapsed ? (
            <span className="truncate text-[15px] font-semibold tracking-tight">
              Royale<span className="text-[var(--accent-text)]">Lens</span>
            </span>
          ) : null}
        </Link>
        {!collapsed ? (
          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-faint)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text)]"
            aria-label="Collapse sidebar"
            title="Collapse"
          >
            <CollapseIcon />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-2 scrollbar-thin">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-[10px] px-2.5 py-2.5 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text)]",
              )}
            >
              <NavIcon
                name={item.icon}
                className={cn(
                  "shrink-0",
                  active ? "text-[var(--accent-text)]" : "text-[var(--text-faint)] group-hover:text-[var(--text-muted)]",
                )}
              />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>

      <div
        className={cn(
          "flex items-center gap-2 border-t border-[var(--border)] p-2",
          collapsed ? "flex-col" : "justify-between",
        )}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--border)] text-[var(--text-faint)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text)]"
            aria-label="Expand sidebar"
            title="Expand"
          >
            <ExpandIcon />
          </button>
        ) : null}
        <ThemeToggle compact />
      </div>
    </aside>
  );
}

function CollapseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 6 9 12l6 6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="m9 6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
