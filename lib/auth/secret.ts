import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";

function secretPath() {
  return path.join(process.cwd(), "data", "auth-secret.txt");
}

let cached: string | null = null;

export function getAuthSecret(): string {
  if (process.env.AUTH_SECRET?.trim()) {
    return process.env.AUTH_SECRET.trim();
  }
  if (cached) return cached;

  try {
    const fromDisk = readFileSync(secretPath(), "utf8").trim();
    if (fromDisk) {
      cached = fromDisk;
      return fromDisk;
    }
  } catch {
    // create below
  }

  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  const secret = randomBytes(32).toString("hex");
  writeFileSync(secretPath(), `${secret}\n`, "utf8");
  cached = secret;
  return secret;
}
