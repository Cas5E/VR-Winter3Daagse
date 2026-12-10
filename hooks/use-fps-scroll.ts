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
    let fontsReady = document.fonts?.status === "loaded";

    const apply = () => {
      track.style.transform =
        axis === "x"
          ? `translate3d(${-offset}px,0,0)`
          : `translate3d(0,${-offset}px,0)`;
    };

    const measure = () => {
      const next = axis === "x" ? segment.offsetWidth : segment.offsetHeight;
      if (next === size) return;
      if (size > 0 && next > 0 && offset > 0) {
        offset = (offset / size) * next;
      }
      size = next;
      if (size > 0) offset %= size;
      apply();
    };
    measure();

    const observer = new ResizeObserver(() => {
      measure();
    });
    observer.observe(segment);

    let raf = 0;
    let last = performance.now();
    let carry = 0;

    const step = (now: number) => {
      const dt = now - last;
      last = now;

      if (!pausedRef.current && fontsReady && size > 0) {
        carry += dt;
        // Geen inhaal-sprong als het tabblad of de animatie even stil lag.
        if (carry > FRAME_MS) carry = FRAME_MS;

        if (carry >= FRAME_MS) {
          carry -= FRAME_MS;
          const pxPerFrame = size / (loopMs / FRAME_MS);
          offset += pxPerFrame;
          if (offset >= size) offset -= size;
          apply();
        }
      } else {
        carry = 0;
        last = now;
      }

      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);

    let cancelled = false;
    if (!fontsReady && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (cancelled) return;
        fontsReady = true;
        measure();
      });
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, axis, loopMs, trackRef, segmentRef, ...deps]);
}
