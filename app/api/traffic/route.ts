import { NextResponse } from "next/server";

import { refreshTraffic, startBackgroundJobs } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

startBackgroundJobs();

export async function POST() {
  const state = await refreshTraffic();
  return NextResponse.json(state);
}
