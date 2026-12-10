import { NextResponse } from "next/server";

import { getSession } from "@/lib/auth/request";
import { createUser, listUsers } from "@/lib/auth/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });
  }
  return NextResponse.json({ users: listUsers() });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });
  }

  let body: { username?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Ongeldige JSON." }, { status: 400 });
  }

  try {
    const user = createUser(String(body.username ?? ""), String(body.password ?? ""));
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Aanmaken mislukt." },
      { status: 400 },
    );
  }
}
