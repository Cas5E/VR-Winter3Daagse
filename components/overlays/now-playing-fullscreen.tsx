"use client";

import { PlateLines, TitlePlate } from "@/components/brand/title-plate";
import type { NowPlayingPhase } from "@/hooks/use-now-playing-motion";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Fullscreen now playing — eigen OBS-laag, 1920×1080.
 * Zelfde 15-seconden-cyclus als de balk met plate fade in/out.
 */
export function NowPlayingFullscreen({
  phase,
  shown,
  className,
}: {
  phase: NowPlayingPhase;
  shown: OverlayState["nowPlaying"];
  className?: string;
}) {
  if (phase === "hidden") return null;

  const title = shown.title.trim();
  const artist = shown.artist.trim();
  const cover = (shown.coverUrlBig || shown.coverUrl).trim();

  if (!title) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center justify-center",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex items-stretch",
          phase === "in" && "plate-enter-np",
          phase === "out" && "plate-leave-np",
        )}
      >
        {cover ? (
          <div className="np-cover relative h-[520px] w-[520px] shrink-0 overflow-hidden bg-ol-charcoal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cover}
              alt={shown.album ? `Album: ${shown.album}` : ""}
              className="h-full w-full object-cover"
              draggable={false}
              referrerPolicy="no-referrer"
            />
          </div>
        ) : null}
        <TitlePlate tone="red" className="min-w-[640px] max-w-[980px]">
          <PlateLines
            title={title}
            subtitle={artist || undefined}
            size={72}
          />
        </TitlePlate>
      </div>
    </div>
  );
}
