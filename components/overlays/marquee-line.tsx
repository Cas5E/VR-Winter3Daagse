"use client";

import { useEffect, useRef } from "react";

import { FRAME_MS, frames } from "@/lib/fps";
import { cn } from "@/lib/utils";

/** Stilstand aan begin/eind — ~2,5 s @ 50 fps. */
const DEFAULT_HOLD_MS = frames(125);

/**
 * Enkele tekstregel in een vaste viewport-breedte.
 * Te lang → naar het eind scrollen, wachten, terugscrollen (ping-pong).
 */
export function MarqueeLine({
  text,
  scrolling,
  className,
  style,
  pxPerSecond = 48,
  holdMs = DEFAULT_HOLD_MS,
}: {
  text: string;
  scrolling: boolean;
  className?: string;
  style?: React.CSSProperties;
  pxPerSecond?: number;
  /** Wachttijd stil aan begin en eind. */
  holdMs?: number;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const line = textRef.current;
    if (!scrolling || !viewport || !line) return;

    let offset = 0;
    let maxOffset = 0;
    let direction: 1 | -1 = 1;
    let holdLeft = holdMs;

    const measure = () => {
      maxOffset = Math.max(0, line.scrollWidth - viewport.clientWidth);
      if (offset > maxOffset) offset = maxOffset;
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(line);

    offset = 0;
    line.style.transform = "translate3d(0,0,0)";

    let raf = 0;
    let last = performance.now();
    let carry = 0;
    const pxPerFrame = pxPerSecond / (1000 / FRAME_MS);

    const step = (now: number) => {
      const dt = now - last;
      last = now;

      if (maxOffset <= 0) {
        raf = window.requestAnimationFrame(step);
        return;
      }

      if (holdLeft > 0) {
        holdLeft -= dt;
        carry = 0;
        raf = window.requestAnimationFrame(step);
        return;
      }

      carry += dt;
      if (carry > FRAME_MS * 3) carry = FRAME_MS;

      while (carry >= FRAME_MS) {
        carry -= FRAME_MS;
        offset += pxPerFrame * direction;

        if (direction === 1 && offset >= maxOffset) {
          offset = maxOffset;
          direction = -1;
          holdLeft = holdMs;
          line.style.transform = `translate3d(${-offset}px,0,0)`;
          break;
        }
        if (direction === -1 && offset <= 0) {
          offset = 0;
          direction = 1;
          holdLeft = holdMs;
          line.style.transform = "translate3d(0,0,0)";
          break;
        }

        line.style.transform = `translate3d(${-offset}px,0,0)`;
      }

      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [scrolling, text, pxPerSecond, holdMs]);

  return (
    <div
      ref={viewportRef}
      className={cn("w-full min-w-0 overflow-hidden", className)}
    >
      <p
        ref={textRef}
        className="w-max max-w-none whitespace-nowrap will-change-transform"
        style={style}
      >
        {text}
      </p>
    </div>
  );
}
