"use client";

import { useEffect, useState } from "react";

import { TitlePlate } from "@/components/brand/title-plate";
import { snapMs } from "@/lib/fps";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ClockBadge({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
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

  if (!state.clockVisible) return null;

  const time = new Intl.DateTimeFormat("nl-NL", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Amsterdam",
  }).format(now);

  return (
    <div
      className={cn(
        "pointer-events-none absolute top-8 right-10",
        className,
      )}
    >
      <TitlePlate tone="black" className="plate-enter" contentClassName="flex-row items-center px-5 py-3">
        <p className="font-cta text-xl leading-none tracking-[0.12em]">{time}</p>
      </TitlePlate>
    </div>
  );
}
