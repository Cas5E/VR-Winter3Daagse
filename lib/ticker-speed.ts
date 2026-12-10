import { frames } from "@/lib/fps";

/** Zes scroll-snelheden, allemaal in hele 50 fps-frames. */
export const TICKER_SPEEDS = [
  { id: "very-fast", label: "Zeer snel", loopFrames: 1600 },
  { id: "fast", label: "Snel", loopFrames: 2400 },
  { id: "normal", label: "Normaal", loopFrames: 3600 },
  { id: "slow", label: "Langzaam", loopFrames: 4800 },
  { id: "very-slow", label: "Zeer langzaam", loopFrames: 7200 },
  { id: "crawl", label: "Kruipen", loopFrames: 9600 },
] as const;

export type TickerSpeedId = (typeof TICKER_SPEEDS)[number]["id"];

export const DEFAULT_TICKER_SPEED: TickerSpeedId = "slow";

export function isTickerSpeedId(value: unknown): value is TickerSpeedId {
  return TICKER_SPEEDS.some((speed) => speed.id === value);
}

export function normalizeTickerSpeed(value: unknown): TickerSpeedId {
  return isTickerSpeedId(value) ? value : DEFAULT_TICKER_SPEED;
}

export function tickerLoopMs(speed: TickerSpeedId = DEFAULT_TICKER_SPEED) {
  const entry =
    TICKER_SPEEDS.find((item) => item.id === speed) ??
    TICKER_SPEEDS.find((item) => item.id === DEFAULT_TICKER_SPEED)!;
  return frames(entry.loopFrames);
}
