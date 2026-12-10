import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";

import type { OmniPlayerCapture } from "@/lib/omniplayer-types";

export type { OmniPlayerCapture } from "@/lib/omniplayer-types";

const MAX_CAPTURES = 25;

const captureGlobal = globalThis as typeof globalThis & {
  __olOmniCaptures?: OmniPlayerCapture[];
};

function getCaptures() {
  if (!captureGlobal.__olOmniCaptures) {
    captureGlobal.__olOmniCaptures = [];
  }
  return captureGlobal.__olOmniCaptures;
}

function pickHeaders(headers: Headers) {
  const interesting = [
    "content-type",
    "content-length",
    "user-agent",
    "x-forwarded-for",
    "x-real-ip",
    "host",
  ];
  const picked: Record<string, string> = {};
  for (const key of interesting) {
    const value = headers.get(key);
    if (value) picked[key] = value;
  }
  return picked;
}

async function appendRawLog(capture: OmniPlayerCapture) {
  try {
    const dir = path.join(process.cwd(), "data");
    await mkdir(dir, { recursive: true });
    const stamp = new Date(capture.receivedAt).toISOString();
    const block = [
      "",
      "===== OmniPlayer POST =====",
      stamp,
      `${capture.method} content-type=${capture.contentType || "-"}`,
      JSON.stringify(capture.headers),
      capture.raw || "(leeg)",
      "===== einde =====",
      "",
    ].join("\n");
    await appendFile(path.join(dir, "omniplayer-raw.log"), block, "utf8");
  } catch (error) {
    console.error("[omniplayer] logbestand schrijven mislukt", error);
  }
}

export function listOmniPlayerCaptures() {
  return [...getCaptures()];
}

export async function captureOmniPlayerPost(
  request: Request,
  raw: string,
): Promise<OmniPlayerCapture> {
  let json: unknown | null = null;
  let parseError: string | null = null;
  if (raw.trim()) {
    try {
      json = JSON.parse(raw) as unknown;
    } catch (error) {
      parseError = error instanceof Error ? error.message : "Ongeldige JSON";
    }
  } else {
    parseError = "Lege body";
  }

  const capture: OmniPlayerCapture = {
    receivedAt: Date.now(),
    method: request.method,
    contentType: request.headers.get("content-type") ?? "",
    headers: pickHeaders(request.headers),
    raw,
    json,
    parseError,
    apply: null,
  };

  const list = getCaptures();
  list.unshift(capture);
  if (list.length > MAX_CAPTURES) list.length = MAX_CAPTURES;

  console.log(
    `[omniplayer] ${new Date(capture.receivedAt).toISOString()} ${capture.contentType || "geen-type"} ${raw.length} bytes`,
  );
  console.log(raw || "(leeg)");

  await appendRawLog(capture);
  return capture;
}

export function jsonRpcId(json: unknown) {
  if (!json || typeof json !== "object") return 1;
  const id = (json as { id?: unknown }).id;
  return typeof id === "number" || typeof id === "string" ? id : 1;
}
