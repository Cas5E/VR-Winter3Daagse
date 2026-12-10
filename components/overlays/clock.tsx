"use client";

import { useEffect, useState } from "react";

import { snapMs } from "@/lib/fps";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function useAmsterdamClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timeout = 0;
    const waitToNextMinute = (from = Date.now()) => {
      const remain = 60_000 - (from % 60_000);
      return snapMs(remain === 0 ? 60_000 : remain);
    };
    const tick = () => {
      const next = new Date();
      setNow(next);
      timeout = window.setTimeout(tick, waitToNextMinute(next.getTime()));
    };
    timeout = window.setTimeout(tick, waitToNextMinute());
    return () => window.clearTimeout(timeout);
  }, []);

  return new Intl.DateTimeFormat("nl-NL", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Amsterdam",
  }).format(now);
}

/** Rode klokcel, even hoog als de ticker (80px). */
export function TickerClock({ className }: { className?: string }) {
  const time = useAmsterdamClock();

  return (
    <div
      className={cn(
        "flex h-full shrink-0 items-center bg-ol-rood px-6 text-white",
        className,
      )}
    >
      <p className="font-kop text-[36px] leading-none tracking-[0.04em] tabular-nums">
        {time}
      </p>
    </div>
  );
}

/** Losse kloklaag: zelfde plek en hoogte als de rechtercel van de ticker. */
export function ClockBadge({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  if (!state.clockVisible) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute right-10 bottom-12 z-40 h-[80px]",
        className,
      )}
    >
      <TickerClock className="plate-enter" />
    </div>
  );
}
