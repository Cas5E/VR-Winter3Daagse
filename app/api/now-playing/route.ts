import { NextResponse } from "next/server";

import { ensureCurrentCover, getState, patchStateWithCover, startBackgroundJobs } from "@/lib/store";
import type { OverlayPatch } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

startBackgroundJobs();

export async function GET() {
  startBackgroundJobs();
  await ensureCurrentCover();
  return NextResponse.json(getState());
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OverlayPatch;
    return NextResponse.json(await patchStateWithCover(body ?? {}));
  } catch {
    return NextResponse.json(
      { error: "Ongeldige JSON in het verzoek." },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  return POST(request);
}
