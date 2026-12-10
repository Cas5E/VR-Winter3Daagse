"use client";

import { useEffect, useRef, type RefObject } from "react";

import { FRAME_MS } from "@/lib/fps";

/**
 * Pixel-scroll op exact 50 fps (20 ms stappen).
 * Meet één segment en loopt naadloos door met een gedupliceerde kopie.
 */
export function useFpsScroll({
  enabled,
  paused = false,
  axis,
  loopMs,
  trackRef,
  segmentRef,
  deps = [],
}: {
  enabled: boolean;
  /** Pauzeert zonder offset te resetten (bijv. tijdens enter/leave). */
  paused?: boolean;
  axis: "x" | "y";
  loopMs: number;
  trackRef: RefObject<HTMLElement | null>;
  segmentRef: RefObject<HTMLElement | null>;
  deps?: unknown[];
}) {
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const track = trackRef.current;
    const segment = segmentRef.current;
    if (!enabled || !track || !segment) return;

    let offset = 0;
    let size = 0;

    const measure = () => {
      size = axis === "x" ? segment.offsetWidth : segment.offsetHeight;
    };
    measure();

    const observer = new ResizeObserver(() => {
      measure();
      if (size > 0) offset %= size;
    });
    observer.observe(segment);

    offset = 0;
    track.style.transform = "translate3d(0,0,0)";

    let raf = 0;
    let last = performance.now();
    let carry = 0;

    const step = (now: number) => {
      const dt = now - last;
      last = now;

      if (!pausedRef.current) {
        carry += dt;
        if (carry > FRAME_MS * 3) carry = FRAME_MS;

        while (carry >= FRAME_MS) {
          carry -= FRAME_MS;
          if (size > 0) {
            const pxPerFrame = size / (loopMs / FRAME_MS);
            offset += pxPerFrame;
            if (offset >= size) offset -= size;
            track.style.transform =
              axis === "x"
                ? `translate3d(${-offset}px,0,0)`
                : `translate3d(0,${-offset}px,0)`;
          }
        }
      } else {
        carry = 0;
      }

      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, axis, loopMs, trackRef, segmentRef, ...deps]);
}
