/** Titels verdwijnen zo veel ms vóór einde runtime. */
export const NP_HIDE_BEFORE_END_MS = 20_000;

export type OmniPlayerTrack = {
  titleId: string;
  artist: string;
  title: string;
  macro: string;
};

export type OmniPlayerMixTiming = {
  runtimeMs: number;
  durationMs: number;
  positionMs: number;
  startedAt: number;
  endsAt: number;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readField(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function readMs(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.round(value));
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.max(0, Math.round(parsed));
  }
  return 0;
}

function parseStartTimeMs(iso: string): number {
  if (!iso) return 0;
  // OmniPlayer: "2026-12-08 22:21:03.841" (UTC volgens veldnaam)
  const normalized = iso.includes("T") ? iso : iso.replace(" ", "T");
  const withZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized)
    ? normalized
    : `${normalized}Z`;
  const ms = Date.parse(withZone);
  return Number.isFinite(ms) ? ms : 0;
}

function currentItem(json: unknown): Record<string, unknown> | null {
  const root = asRecord(json);
  if (!root) return null;
  const params = asRecord(root.params) ?? root;
  const current = params.current;
  if (Array.isArray(current)) {
    return asRecord(current[0]);
  }
  return asRecord(current);
}

export function computeTrackEndsAt(
  timing: Pick<
    OmniPlayerMixTiming,
    "runtimeMs" | "durationMs" | "positionMs" | "startedAt"
  >,
  now = Date.now(),
): number {
  const runtime = timing.runtimeMs || timing.durationMs;
  if (runtime <= 0) return 0;
  // Live remaining is het meest betrouwbaar (position updates mee).
  if (timing.positionMs >= 0) {
    return now + Math.max(0, runtime - timing.positionMs);
  }
  if (timing.startedAt > 0) return timing.startedAt + runtime;
  return now + runtime;
}

/** Lees mix.runtime / duration / position uit current-item. */
export function parseOmniPlayerMixTiming(
  json: unknown,
  now = Date.now(),
): OmniPlayerMixTiming | null {
  const current = currentItem(json);
  if (!current) return null;
  const mix = asRecord(current.mix);
  if (!mix) return null;

  const runtimeMs = readMs(mix, "runtime.msec.i");
  const durationMs = readMs(mix, "duration.msec.i");
  const positionMs = readMs(mix, "position.msec.i");
  if (runtimeMs <= 0 && durationMs <= 0) return null;

  const startedAt =
    parseStartTimeMs(readField(current, "startTime.utc.iso")) ||
    (positionMs > 0 ? now - positionMs : now);

  const base = { runtimeMs, durationMs, positionMs, startedAt };
  return {
    ...base,
    endsAt: computeTrackEndsAt(base, now),
  };
}

export function shouldHideTitlesNearEnd(
  endsAt: number,
  now = Date.now(),
  leadMs = NP_HIDE_BEFORE_END_MS,
): boolean {
  if (!endsAt || endsAt <= 0) return false;
  return now >= endsAt - leadMs;
}

export type OmniPlayerParseResult =
  | { ok: true; track: OmniPlayerTrack }
  | { ok: false; reason: "no-current" | "empty" };

/** Artist = MM1, titel = MM2, macro = MM4, dedup-sleutel = titleId.i */
export function parseOmniPlayerTrack(json: unknown): OmniPlayerParseResult {
  const current = currentItem(json);
  if (!current) return { ok: false, reason: "no-current" };

  // Alleen MultiMedia 1/2 — geen fallback op artistName/titleName.
  const track: OmniPlayerTrack = {
    titleId: readField(current, "titleId.i"),
    artist: readField(current, "multiMedia.1.s"),
    title: readField(current, "multiMedia.2.s"),
    macro: readField(current, "multiMedia.4.s"),
  };

  if (!track.artist && !track.title) return { ok: false, reason: "empty" };
  return { ok: true, track };
}

export function readOmniPlayerMacro(json: unknown) {
  const current = currentItem(json);
  return current ? readField(current, "multiMedia.4.s") : "";
}

export function omniplayerDedupKey(track: OmniPlayerTrack): string {
  return track.titleId || `${track.artist}\u0000${track.title}`;
}
