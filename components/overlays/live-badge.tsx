"use client";

import { TitlePlate } from "@/components/brand/title-plate";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function LiveBadge({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  if (!state.live) return null;

  return (
    <div className={cn("pointer-events-none absolute top-8 left-[300px]", className)}>
      <TitlePlate tone="red" className="plate-enter min-w-[132px]" contentClassName="flex-row items-center px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="live-dot h-2.5 w-2.5 shrink-0 bg-white" />
          <span className="font-cta text-xl leading-none">Live</span>
        </div>
      </TitlePlate>
    </div>
  );
}
