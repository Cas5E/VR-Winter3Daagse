import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/request";
import { ensureSeedUser } from "@/lib/auth/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  ensureSeedUser();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });
  }
  return NextResponse.json({ user });
}
