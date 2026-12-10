/** PAL/broadcast overlay: 50 fps, 20 ms per frame. */
export const OVERLAY_FPS = 50;
export const FRAME_MS = 1000 / OVERLAY_FPS;

export function frames(count: number) {
  return count * FRAME_MS;
}

export function snapMs(ms: number) {
  return Math.max(FRAME_MS, Math.round(ms / FRAME_MS) * FRAME_MS);
}

export function snapSec(seconds: number) {
  return snapMs(seconds * 1000) / 1000;
}
