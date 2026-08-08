"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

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
  | { status: "running"; startedAt: string };

export function SyncPanel({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<SyncState>({ status: "idle", lastResult: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch("/api/sync", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as SyncState;
      setState(json);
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
        state?: SyncState;
      };

      if (json.state) setState(json.state);
      if (!res.ok || !json.ok) {
        setError(json.error ?? json.result?.error ?? "Sync failed.");
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync request failed.");
      await refreshState();
    } finally {
      setBusy(false);
    }
  }

  const running = busy || state.status === "running";
  const last = state.status === "idle" ? state.lastResult : null;

  if (compact) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => void onSync()}
          disabled={running}
          className={cn(
            "w-full rounded-xl px-3 py-2.5 text-sm font-medium transition",
            running
              ? "cursor-wait bg-white/[0.04] text-[var(--text-muted)]"
              : "bg-[var(--gold-soft)] text-[var(--gold)] hover:bg-[rgba(212,165,116,0.22)]",
          )}
        >
          {running ? "Syncing…" : "Run sync"}
        </button>
        {error ? <p className="text-xs text-[var(--loss)]">{error}</p> : null}
      </div>
    );
  }

  return (
    <section className="surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <div className="text-[11px] tracking-[0.18em] text-[var(--text-faint)] uppercase">
            Sync
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
            Runs the same local collector as{" "}
            <code className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[12px] text-[var(--gold)]">
              npm run sync
            </code>
            . This calls the Clash Royale API from this machine, updates{" "}
            <code className="text-[var(--text)]">data/</code>, then refreshes the dashboard.
            Nothing runs on a schedule — only when you start it.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onSync()}
          disabled={running}
          className={cn(
            "rounded-full px-5 py-2.5 text-sm font-semibold tracking-tight transition",
            running
              ? "cursor-wait bg-white/[0.04] text-[var(--text-muted)]"
              : "bg-[var(--gold)] text-[#12110f] hover:brightness-105 active:scale-[0.98]",
          )}
        >
          {running ? "Syncing…" : "Run sync now"}
        </button>
      </div>

      <div className="mt-5 flex flex-wrap gap-3 text-xs text-[var(--text-faint)]">
        <StatusPill
          label={running ? "In progress" : "Idle"}
          tone={running ? "gold" : "muted"}
        />
        {last ? (
          <StatusPill
            label={last.ok ? `Last sync ok · ${(last.durationMs / 1000).toFixed(1)}s` : "Last sync failed"}
            tone={last.ok ? "win" : "loss"}
          />
        ) : null}
      </div>

      {error ? (
        <p className="mt-4 rounded-xl border border-[rgba(216,121,108,0.35)] bg-[var(--loss-soft)] px-3 py-2 text-sm text-[var(--loss)]">
          {error}
        </p>
      ) : null}

      {(last?.stdout || last?.stderr) && !running ? (
        <pre className="scrollbar-thin mt-5 max-h-64 overflow-auto rounded-2xl border border-[var(--border)] bg-[#0c0e13] px-4 py-3 text-xs leading-relaxed text-[var(--text-muted)]">
          {[last.stdout, last.stderr].filter(Boolean).join("\n")}
        </pre>
      ) : null}

      {running ? (
        <div className="mt-5 rounded-2xl border border-dashed border-[var(--border)] px-4 py-6 text-sm text-[var(--text-muted)]">
          Fetching player, battles, cards, context, and meta sample. This can take a minute or two…
        </div>
      ) : null}
    </section>
  );
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: "gold" | "win" | "loss" | "muted";
}) {
  const styles =
    tone === "gold"
      ? "border-[rgba(212,165,116,0.3)] bg-[var(--gold-soft)] text-[var(--gold)]"
      : tone === "win"
        ? "border-[rgba(111,191,154,0.3)] bg-[var(--win-soft)] text-[var(--win)]"
        : tone === "loss"
          ? "border-[rgba(216,121,108,0.3)] bg-[var(--loss-soft)] text-[var(--loss)]"
          : "border-[var(--border)] bg-white/[0.03] text-[var(--text-muted)]";

  return (
    <span className={cn("rounded-full border px-2.5 py-1 tracking-[0.08em] uppercase", styles)}>
      {label}
    </span>
  );
}
