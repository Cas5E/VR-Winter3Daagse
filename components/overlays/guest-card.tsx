"use client";

import { AccentBlock, PlateLines, TitlePlate } from "@/components/brand/title-plate";
import { useOverlayPresence } from "@/hooks/use-overlay-presence";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GuestCard({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  const { shown, motionClass, visible } = useOverlayPresence(
    state.guest.visible,
    state.guest,
  );

  if (!visible) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute top-1/2 right-12 w-[440px] -translate-y-1/2",
        className,
      )}
    >
      <div className={cn("inline-flex flex-col items-start", motionClass)}>
        <TitlePlate tone="red">
          <PlateLines
            title={shown.name || "Gast volgt"}
            size={40}
          />
        </TitlePlate>
        {shown.role.trim() || shown.location.trim() ? (
          <AccentBlock className="self-end bg-ol-zwart text-[14px]">
            {shown.role}
            {shown.location ? ` · ${shown.location}` : ""}
          </AccentBlock>
        ) : null}
      </div>
    </div>
  );
}
