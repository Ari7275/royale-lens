import { NextResponse } from "next/server";
import {
  getSyncState,
  isCollectorSyncAvailable,
  runCollectorSync,
  SYNC_DISABLED_REASON,
} from "@/lib/sync/runner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Local sync can take a few minutes when sampling meta players. */
export const maxDuration = 300;

export async function GET() {
  if (!isCollectorSyncAvailable()) {
    return NextResponse.json({
      status: "disabled",
      reason: SYNC_DISABLED_REASON,
      lastResult: null,
    });
  }
  return NextResponse.json(getSyncState());
}

export async function POST() {
  if (!isCollectorSyncAvailable()) {
    return NextResponse.json(
      {
        ok: false,
        error: SYNC_DISABLED_REASON,
        state: { status: "disabled", reason: SYNC_DISABLED_REASON, lastResult: null },
      },
      { status: 403 },
    );
  }

  const current = getSyncState();
  if (current.status === "running") {
    return NextResponse.json(
      { ok: false, error: "A sync is already running.", state: current },
      { status: 409 },
    );
  }

  try {
    const result = await runCollectorSync();
    return NextResponse.json({
      ok: result.ok,
      result,
      state: getSyncState(),
    }, { status: result.ok ? 200 : 500 });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { ok: false, error: message, state: getSyncState() },
      { status: 500 },
    );
  }
}
