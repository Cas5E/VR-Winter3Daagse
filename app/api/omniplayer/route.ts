import { NextResponse } from "next/server";

import {
  captureOmniPlayerPost,
  jsonRpcId,
  listOmniPlayerCaptures,
} from "@/lib/omniplayer-capture";
import { applyOmniPlayerJson, startBackgroundJobs } from "@/lib/store";

startBackgroundJobs();

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const captures = listOmniPlayerCaptures();
  return NextResponse.json({
    ok: true,
    hint: "OmniPlayer: HTTP JSON POST naar /api/omniplayer",
    count: captures.length,
    captures,
  });
}

export async function POST(request: Request) {
  const raw = await request.text();
  const capture = await captureOmniPlayerPost(request, raw);

  if (capture.json && !capture.parseError) {
    capture.apply = await applyOmniPlayerJson(capture.json);
  }

  return NextResponse.json({
    jsonrpc: "2.0",
    id: jsonRpcId(capture.json),
    result: {
      ok: true,
      logged: true,
      bytes: raw.length,
      receivedAt: capture.receivedAt,
      applied: capture.apply?.applied ?? false,
      duplicate: capture.apply?.duplicate ?? false,
      titleId: capture.apply?.titleId ?? "",
      artist: capture.apply?.artist ?? "",
      title: capture.apply?.title ?? "",
      macro: capture.apply?.macro ?? "",
    },
  });
}
