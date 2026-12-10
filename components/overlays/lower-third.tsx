"use client";

import { AccentBlock, PlateLines, TitlePlate } from "@/components/brand/title-plate";
import { useOverlayPresence } from "@/hooks/use-overlay-presence";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Titelbalk persoon — rode TitlePlate + zwarte accentregel voor de rol. */
export function LowerThird({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  const { shown, motionClass, visible } = useOverlayPresence(
    state.lowerThird.visible,
    state.lowerThird,
  );

  if (!visible) return null;

  const empty = !shown.name.trim();

  return (
    <div
      className={cn(
        "pointer-events-none absolute bottom-44 left-12 max-w-[760px]",
        className,
      )}
    >
      <div className={cn("inline-flex flex-col items-start", motionClass)}>
        <TitlePlate tone="red" className="min-w-[420px]">
          <PlateLines
            title={empty ? "Naam volgt" : shown.name}
            size={42}
          />
        </TitlePlate>
        {shown.role.trim() ? (
          <AccentBlock className="self-end bg-ol-zwart text-[15px]">
            {shown.role}
          </AccentBlock>
        ) : null}
      </div>
    </div>
  );
}
