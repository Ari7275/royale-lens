"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn, formatRelativeTime } from "@/lib/utils";

type CoachContextPayload = {
  exists: boolean;
  updatedAt: string | null;
  markdown: string | null;
  byteLength: number;
  build?: { status: "idle" } | { status: "running"; startedAt: string };
  ok?: boolean;
  error?: string;
};

export function CoachContextPanel({ className }: { className?: string }) {
  const router = useRouter();
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/coach-context", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as CoachContextPayload;
      setUpdatedAt(json.updatedAt);
      setMarkdown(json.markdown);
      if (json.build?.status === "running") {
        setBusy(true);
      }
    } catch {
      // ignore polling failures
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function onGenerate() {
    setBusy(true);
    setError(null);

    try {
      const res = await fetch("/api/coach-context", { method: "POST" });
      const json = (await res.json()) as CoachContextPayload;

      if (res.status === 409) {
        setError(json.error ?? "Generation already in progress.");
      } else if (!res.ok || json.ok === false) {
        setError(json.error ?? "Failed to generate coach context.");
      } else {
        setUpdatedAt(json.updatedAt);
        setMarkdown(json.markdown);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate coach context.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={cn("surface p-5", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--text-faint)] uppercase">
            Coach context
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Rebuilds coaching markdown from PostgreSQL (no API calls). Full local sync also
            regenerates this.
          </p>
          <div className="mt-2 text-xs text-[var(--text-faint)]">
            {busy
              ? "Generating…"
              : markdown && updatedAt
                ? `Last built ${formatRelativeTime(updatedAt)}`
                : "No coach context yet"}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (!markdown) return;
              const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
              const url = URL.createObjectURL(blob);
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = "coach-context.md";
              anchor.click();
              URL.revokeObjectURL(url);
            }}
            disabled={!markdown || busy}
            className={cn(
              "inline-flex h-10 items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-4 text-sm font-medium text-[var(--text)] transition-opacity",
              !markdown || busy ? "opacity-60" : "hover:opacity-90",
            )}
          >
            Download
          </button>
          <button
            type="button"
            onClick={() => void onGenerate()}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[var(--accent)] px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy ? "Generating…" : "Generate"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-4 rounded-[10px] border border-[var(--loss)]/30 bg-[var(--loss-soft)] px-3 py-2 text-sm text-[var(--loss)]">
          {error}
        </div>
      ) : null}

      {markdown ? (
        <pre className="mt-4 max-h-80 overflow-auto rounded-[10px] bg-[var(--bg-soft)] p-3 text-xs leading-relaxed whitespace-pre-wrap text-[var(--text-muted)] scrollbar-thin">
          {markdown}
        </pre>
      ) : (
        <div className="mt-4 rounded-[10px] bg-[var(--bg-soft)] px-3 py-6 text-center text-sm text-[var(--text-faint)]">
          Generate to preview the coaching markdown here.
        </div>
      )}
    </div>
  );
}
