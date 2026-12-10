"use client";

import { WinterLogo } from "@/components/brand/winter-logo";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Logo linksboven op wit, met vrije ruimte. Geen schaduw of vervorming. */
export function LogoBug({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  if (!state.logoVisible) return null;

  return (
    <div
      className={cn("pointer-events-none absolute top-8 left-8", className)}
    >
      <div className="bg-white px-4 py-3">
        <WinterLogo className="w-[200px]" />
      </div>
    </div>
  );
}
