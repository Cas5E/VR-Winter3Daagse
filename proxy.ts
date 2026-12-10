import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";

/** Paden zonder login (OBS-overlays + OmniPlayer-push). */
function isPublic(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();

  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon" ||
    pathname.startsWith("/icon")
  ) {
    return true;
  }

  if (pathname === "/login") return true;
  if (pathname.startsWith("/brand/")) return true;
  if (/\.(?:svg|png|jpe?g|webp|gif|ico|txt|woff2?)$/i.test(pathname)) {
    return true;
  }
  if (pathname === "/api/auth/login" && method === "POST") return true;

  // OmniPlayer push blijft open; log-GET vereist login.
  if (pathname === "/api/omniplayer" && method === "POST") return true;

  // OBS browserbronnen + live state reads
  if (pathname === "/overlay" || pathname.startsWith("/overlay/")) return true;
  if (method === "GET" || method === "HEAD") {
    if (
      pathname === "/api/state" ||
      pathname === "/api/events" ||
      pathname === "/api/now-playing" ||
      pathname === "/api/now-playing/stream"
    ) {
      return true;
    }
  }

  return false;
}

export function proxy(request: NextRequest) {
  if (isPublic(request)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = verifySessionToken(token);
  if (session) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });
  }

  const login = new URL("/login", request.url);
  const next = `${pathname}${request.nextUrl.search}`;
  if (next && next !== "/") {
    login.searchParams.set("next", next);
  }
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image).*)",
  ],
};
