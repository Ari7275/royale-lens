"use client";

import { useTheme, type ThemePreference } from "@/components/theme/theme-provider";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { preference, setPreference } = useTheme();

  if (compact) {
    const cycle: ThemePreference[] = ["system", "light", "dark"];
    const next = cycle[(cycle.indexOf(preference) + 1) % cycle.length]!;
    return (
      <button
        type="button"
        onClick={() => setPreference(next)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text)]"
        aria-label={`Theme: ${preference}. Click to switch to ${next}.`}
        title={`Theme: ${preference}`}
      >
        <ThemeGlyph preference={preference} />
      </button>
    );
  }

  return (
    <div
      className="inline-flex rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] p-0.5"
      role="group"
      aria-label="Color theme"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => setPreference(option.value)}
          className={cn(
            "rounded-[8px] px-2.5 py-1.5 text-xs font-medium transition-colors",
            preference === option.value
              ? "bg-[var(--bg-panel)] text-[var(--text)] shadow-[var(--shadow-sm)]"
              : "text-[var(--text-faint)] hover:text-[var(--text-muted)]",
          )}
          aria-pressed={preference === option.value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ThemeGlyph({ preference }: { preference: ThemePreference }) {
  if (preference === "light") {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4l1.4-1.4M17 7l1.4-1.4"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (preference === "dark") {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M16.5 13.5A7 7 0 0 1 10.5 4a7 7 0 1 0 6 9.5Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.75" />
      <path d="M12 4.5v15" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}
