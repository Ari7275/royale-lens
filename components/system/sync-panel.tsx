"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn, formatRelativeTime } from "@/lib/utils";

type SyncResult = {
  ok: boolean;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  exitCode: number | null;
  stdout: string;
  stderr: string;
  error?: string;
};

type SyncState =
  | { status: "idle"; lastResult: SyncResult | null }
  | { status: "running"; startedAt: string }
  | { status: "disabled"; reason: string; lastResult: null };

export function SyncPanel({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<SyncState>({ status: "idle", lastResult: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch("/api/sync", { cache: "no-store" });
      if (!res.ok) return;
      setState((await res.json()) as SyncState);
    } catch {
      // ignore polling failures
    }
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  useEffect(() => {
    if (state.status !== "running" && !busy) return;
    const id = window.setInterval(() => {
      void refreshState();
    }, 1500);
    return () => window.clearInterval(id);
  }, [state.status, busy, refreshState]);

  async function onSync() {
    setBusy(true);
    setError(null);
    setState({ status: "running", startedAt: new Date().toISOString() });

    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        result?: SyncResult;
      };

      if (res.status === 409) {
        setError("A sync is already running.");
      } else if (!res.ok || !json.ok) {
        setError(json.error ?? "Sync failed.");
      } else if (json.result) {
        setState({ status: "idle", lastResult: json.result });
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setBusy(false);
      void refreshState();
    }
  }

  const disabled = state.status === "disabled";
  const running = state.status === "running" || busy;
  const last = state.status === "idle" ? state.lastResult : null;

  if (compact) {
    if (disabled) return null;
    return (
      <button
        type="button"
        onClick={() => void onSync()}
        disabled={running}
        className={cn(
          "inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--accent)] px-3 text-sm font-medium text-white transition-opacity disabled:opacity-60",
          className,
        )}
      >
        {running ? "Syncing…" : "Sync"}
      </button>
    );
  }

  if (disabled) {
    return (
      <div className={cn("surface p-5", className)}>
        <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--text-faint)] uppercase">
          Manual sync
        </div>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{state.reason}</p>
      </div>
    );
  }

  return (
    <div className={cn("surface p-5", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-[11px] font-medium tracking-[0.14em] text-[var(--text-faint)] uppercase">
            Manual sync
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Pulls the latest official API data into PostgreSQL. No automatic schedule.
          </p>
          <div className="mt-2 text-xs text-[var(--text-faint)]">
            {running
              ? "Sync in progress…"
              : last
                ? `Last run ${formatRelativeTime(last.finishedAt)} · ${last.ok ? "ok" : "failed"}`
                : "No sync recorded in this session"}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void onSync()}
          disabled={running}
          className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[var(--accent)] px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {running ? "Running…" : "Run sync"}
        </button>
      </div>
      {error ? (
        <div className="mt-4 rounded-[10px] border border-[var(--loss)]/30 bg-[var(--loss-soft)] px-3 py-2 text-sm text-[var(--loss)]">
          {error}
        </div>
      ) : null}
      {last && !last.ok ? (
        <pre className="mt-4 max-h-40 overflow-auto rounded-[10px] bg-[var(--bg-soft)] p-3 text-xs text-[var(--text-muted)] scrollbar-thin">
          {last.stderr || last.error || "Sync failed without details."}
        </pre>
      ) : null}
    </div>
  );
}
