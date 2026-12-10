import { NextResponse } from "next/server";

import { refreshTickerFromNieuws, startBackgroundJobs } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

startBackgroundJobs();

export async function POST() {
  const result = await refreshTickerFromNieuws();
  return NextResponse.json(
    {
      ok: result.ok,
      message: result.message,
      state: result.state,
    },
    { status: result.ok ? 200 : 502 },
  );
}
