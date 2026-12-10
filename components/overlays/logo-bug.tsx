"use client";

import { WinterLogo } from "@/components/brand/winter-logo";
import { useOverlayPresence } from "@/hooks/use-overlay-presence";
import { frames } from "@/lib/fps";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Logo rechtsboven, alleen als de regietafel hem aanzet. Zelfde in/uit als now playing. */
export function LogoBug({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  const { phase, visible } = useOverlayPresence(
    state.logoVisible,
    true,
    frames(31),
  );

  if (!visible) return null;

  return (
    <div
      className={cn("pointer-events-none absolute top-8 right-10", className)}
    >
      <div
        className={cn(
          phase === "in" && "plate-enter-np",
          phase === "out" && "plate-leave-np",
        )}
      >
        <WinterLogo className="w-[200px]" />
      </div>
    </div>
  );
}
