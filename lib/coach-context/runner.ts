import { promises as fs } from "node:fs";
import { buildCoachContext } from "@/src/context/coach-context";
import { DATA_FILES } from "@/src/utils/paths";
import { getSyncState } from "@/lib/sync/runner";

export type CoachContextFile = {
  exists: boolean;
  updatedAt: string | null;
  markdown: string | null;
  byteLength: number;
};

type BuildState =
  | { status: "idle" }
  | { status: "running"; startedAt: string };

let buildState: BuildState = { status: "idle" };
let active: Promise<CoachContextFile> | null = null;

export function getCoachContextBuildState(): BuildState {
  return buildState;
}

export async function readCoachContextFile(): Promise<CoachContextFile> {
  try {
    const stat = await fs.stat(DATA_FILES.coachContext);
    const markdown = await fs.readFile(DATA_FILES.coachContext, "utf8");
    return {
      exists: true,
      updatedAt: stat.mtime.toISOString(),
      markdown,
      byteLength: Buffer.byteLength(markdown, "utf8"),
    };
  } catch (error) {
    if (isMissingArtifact(error)) {
      return { exists: false, updatedAt: null, markdown: null, byteLength: 0 };
    }
    throw error;
  }
}

export function runCoachContextBuild(): Promise<CoachContextFile> {
  if (active) {
    return Promise.reject(new Error("Coach context generation is already running."));
  }

  const sync = getSyncState();
  if (sync.status === "running") {
    return Promise.reject(new Error("A sync is already running. Wait for it to finish."));
  }

  const startedAt = new Date().toISOString();
  buildState = { status: "running", startedAt };

  active = (async () => {
    try {
      const built = await buildCoachContext();
      const file = await readCoachContextFile();
      if (file.exists && file.markdown) return file;
      return {
        exists: true,
        updatedAt: new Date().toISOString(),
        markdown: built.markdown,
        byteLength: Buffer.byteLength(built.markdown, "utf8"),
      };
    } finally {
      buildState = { status: "idle" };
      active = null;
    }
  })();

  return active;
}

function isMissingArtifact(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) return false;
  const code = (error as { code?: string }).code;
  return code === "ENOENT" || code === "EROFS" || code === "EACCES" || code === "EPERM";
}
