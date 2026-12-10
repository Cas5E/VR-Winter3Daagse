import { NextResponse } from "next/server";

import {
  createSessionToken,
  sessionCookieOptions,
} from "@/lib/auth/session";
import { authenticateUser, ensureSeedUser } from "@/lib/auth/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  ensureSeedUser();

  let body: { username?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Ongeldige JSON." }, { status: 400 });
  }

  const username = String(body.username ?? "");
  const password = String(body.password ?? "");
  const user = authenticateUser(username, password);
  if (!user) {
    return NextResponse.json(
      { error: "Onjuiste gebruikersnaam of wachtwoord." },
      { status: 401 },
    );
  }

  const token = createSessionToken(user.id, user.username);
  const cookie = sessionCookieOptions();
  const response = NextResponse.json({ user });
  response.cookies.set({
    ...cookie,
    value: token,
  });
  return response;
}
