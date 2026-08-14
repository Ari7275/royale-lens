import { NextRequest, NextResponse } from "next/server";
import {
  getCoachContextBuildState,
  readCoachContextFile,
  runCoachContextBuild,
} from "@/lib/coach-context/runner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  try {
    const file = await readCoachContextFile();
    const download = request.nextUrl.searchParams.get("download") === "1";

    if (download) {
      if (!file.exists || file.markdown == null) {
        return NextResponse.json(
          { ok: false, error: "Coach context file not found. Generate it first." },
          { status: 404 },
        );
      }
      return new NextResponse(file.markdown, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": 'attachment; filename="coach-context.md"',
        },
      });
    }

    return NextResponse.json({
      ...file,
      build: getCoachContextBuildState(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST() {
  const current = getCoachContextBuildState();
  if (current.status === "running") {
    return NextResponse.json(
      { ok: false, error: "Coach context generation is already running.", build: current },
      { status: 409 },
    );
  }

  try {
    const file = await runCoachContextBuild();
    return NextResponse.json({
      ok: true,
      updatedAt: file.updatedAt,
      markdown: file.markdown,
      byteLength: file.byteLength,
      exists: file.exists,
      build: getCoachContextBuildState(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const conflict =
      message.includes("already running") || message.includes("Wait for it to finish");
    const clientError =
      message.includes("No player") ||
      message.includes("Missing player") ||
      message.includes("No battles");

    return NextResponse.json(
      { ok: false, error: message, build: getCoachContextBuildState() },
      { status: conflict ? 409 : clientError ? 400 : 500 },
    );
  }
}
