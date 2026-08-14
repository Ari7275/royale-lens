import { spawn } from "node:child_process";
import path from "node:path";

export type SyncRunResult = {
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
  | { status: "idle"; lastResult: SyncRunResult | null }
  | { status: "running"; startedAt: string };

let state: SyncState = { status: "idle", lastResult: null };
let active: Promise<SyncRunResult> | null = null;

const MAX_LOG_CHARS = 24_000;

function trimLog(value: string): string {
  if (value.length <= MAX_LOG_CHARS) return value;
  return `…(truncated)\n${value.slice(-MAX_LOG_CHARS)}`;
}

export const SYNC_DISABLED_REASON =
  "Collector sync cannot run on Vercel. Clash Royale API keys are IP-locked to your machine. Point local DATABASE_URL at Neon and run npm run sync.";

export function isCollectorSyncAvailable(): boolean {
  return process.env.VERCEL !== "1";
}

export function getSyncState(): SyncState {
  return state;
}

export function runCollectorSync(): Promise<SyncRunResult> {
  if (active) {
    return Promise.reject(new Error("A sync is already running."));
  }

  const startedAt = new Date().toISOString();
  state = { status: "running", startedAt };

  active = new Promise<SyncRunResult>((resolve) => {
    const startedMs = Date.now();
    let stdout = "";
    let stderr = "";

    const child = spawn("npx", ["tsx", "src/cli.ts", "sync"], {
      cwd: process.cwd(),
      env: process.env,
      shell: false,
    });

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });

    child.on("error", (error) => {
      const finishedAt = new Date().toISOString();
      const result: SyncRunResult = {
        ok: false,
        startedAt,
        finishedAt,
        durationMs: Date.now() - startedMs,
        exitCode: null,
        stdout: trimLog(stdout),
        stderr: trimLog(stderr),
        error: error.message,
      };
      state = { status: "idle", lastResult: result };
      active = null;
      resolve(result);
    });

    child.on("close", (code) => {
      const finishedAt = new Date().toISOString();
      const result: SyncRunResult = {
        ok: code === 0,
        startedAt,
        finishedAt,
        durationMs: Date.now() - startedMs,
        exitCode: code,
        stdout: trimLog(stdout),
        stderr: trimLog(stderr),
        error: code === 0 ? undefined : `Sync exited with code ${code ?? "unknown"}`,
      };
      state = { status: "idle", lastResult: result };
      active = null;
      resolve(result);
    });
  });

  return active;
}

/** Absolute project root helper for diagnostics. */
export function projectRoot(): string {
  return path.resolve(process.cwd());
}
