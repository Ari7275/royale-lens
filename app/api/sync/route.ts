import { NextResponse } from "next/server";
import { getSyncState, runCollectorSync } from "@/lib/sync/runner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Local sync can take a few minutes when sampling meta players. */
export const maxDuration = 300;

export async function GET() {
  return NextResponse.json(getSyncState());
}

export async function POST() {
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
