import { createHmac, timingSafeEqual } from "node:crypto";

import { SESSION_COOKIE, SESSION_DAYS } from "@/lib/auth/constants";
import { getAuthSecret } from "@/lib/auth/secret";

export type SessionPayload = {
  userId: string;
  username: string;
  exp: number;
};

function b64url(input: string | Buffer) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromB64url(input: string) {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/") + pad;
  return Buffer.from(normalized, "base64");
}

function sign(payloadB64: string) {
  return createHmac("sha256", getAuthSecret()).update(payloadB64).digest();
}

export function createSessionToken(
  userId: string,
  username: string,
  days = SESSION_DAYS,
): string {
  const payload: SessionPayload = {
    userId,
    username,
    exp: Date.now() + days * 24 * 60 * 60 * 1000,
  };
  const payloadB64 = b64url(JSON.stringify(payload));
  const sig = b64url(sign(payloadB64));
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const [payloadB64, sigB64] = token.split(".");
  if (!payloadB64 || !sigB64) return null;
  try {
    const expected = sign(payloadB64);
    const got = fromB64url(sigB64);
    if (got.length !== expected.length || !timingSafeEqual(got, expected)) {
      return null;
    }
    const payload = JSON.parse(fromB64url(payloadB64).toString("utf8")) as SessionPayload;
    if (!payload?.userId || !payload?.username || !payload?.exp) return null;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAgeSec = SESSION_DAYS * 24 * 60 * 60) {
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSec,
  };
}

export { SESSION_COOKIE };
