"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { TitlePlate } from "@/components/brand/title-plate";
import { MarqueeLine } from "@/components/overlays/marquee-line";
import type { NowPlayingPhase } from "@/hooks/use-now-playing-motion";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Max breedte van het rode tekstvlak (zonder cover). */
const TEXT_MAX_PX = 520;
const TITLE_SIZE = 40;
const ARTIST_SIZE = TITLE_SIZE * 0.72;

function AlbumCover({
  url,
  album,
}: {
  url: string;
  album?: string;
}) {
  return (
    <div className="np-cover relative w-[128px] shrink-0 self-stretch overflow-hidden bg-ol-charcoal">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={album ? `Album: ${album}` : ""}
        className="h-full w-full object-cover"
        draggable={false}
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

function measureWidth(el: HTMLElement | null) {
  if (!el) return 0;
  return Math.ceil(el.getBoundingClientRect().width);
}

export function NowPlayingBar({
  phase,
  shown,
  className,
}: {
  phase: NowPlayingPhase;
  shown: OverlayState["nowPlaying"];
  className?: string;
}) {
  const titleMeasureRef = useRef<HTMLSpanElement>(null);
  const artistMeasureRef = useRef<HTMLSpanElement>(null);
  const [textWidth, setTextWidth] = useState(0);
  const [titleScroll, setTitleScroll] = useState(false);
  const [artistScroll, setArtistScroll] = useState(false);

  const title = shown.title.trim();
  const artist = shown.artist.trim();
  const coverUrl = shown.coverUrl.trim();

  useLayoutEffect(() => {
    if (phase === "hidden" || !title) {
      setTextWidth(0);
      setTitleScroll(false);
      setArtistScroll(false);
      return;
    }

    let cancelled = false;

    const apply = () => {
      if (cancelled) return;
      const titleW = measureWidth(titleMeasureRef.current);
      const artistW = artist ? measureWidth(artistMeasureRef.current) : 0;
      const content = Math.max(titleW, artistW, 1);
      // Balk volgt de langste regel, tot TEXT_MAX.
      setTextWidth(Math.min(TEXT_MAX_PX, content));
      // Scrollen alleen als déze regel langer is dan de max — niet t.o.v. de andere regel.
      setTitleScroll(titleW > TEXT_MAX_PX);
      setArtistScroll(artistW > TEXT_MAX_PX);
    };

    apply();
    void document.fonts.ready.then(apply);

    const ro = new ResizeObserver(apply);
    if (titleMeasureRef.current) ro.observe(titleMeasureRef.current);
    if (artistMeasureRef.current) ro.observe(artistMeasureRef.current);

    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [phase, title, artist]);

  if (phase === "hidden") return null;
  if (!title) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute bottom-12 left-10",
        className,
      )}
    >
      <div
        className="pointer-events-none fixed top-0 left-0 -z-10 whitespace-nowrap opacity-0"
        aria-hidden
      >
        <span
          ref={titleMeasureRef}
          className="font-kop inline-block"
          style={{ fontSize: TITLE_SIZE, lineHeight: 1.05 }}
        >
          {title}
        </span>
        {artist ? (
          <span
            ref={artistMeasureRef}
            className="font-heading inline-block font-medium"
            style={{ fontSize: ARTIST_SIZE, lineHeight: 1.3 }}
          >
            {artist}
          </span>
        ) : null}
      </div>

      <div
        className={cn(
          "relative inline-flex items-stretch",
          phase === "in" && "plate-enter-np",
          phase === "out" && "plate-leave-np",
        )}
      >
        {coverUrl ? <AlbumCover url={coverUrl} album={shown.album} /> : null}
        <TitlePlate tone="red" className="min-w-0" contentClassName="box-border">
          <div
            className="flex min-w-0 flex-col items-start text-left"
            style={{ width: textWidth || undefined }}
          >
            <MarqueeLine
              text={title}
              scrolling={titleScroll}
              className="font-kop"
              style={{ fontSize: TITLE_SIZE, lineHeight: 1.05 }}
            />
            {artist ? (
              <MarqueeLine
                text={artist}
                scrolling={artistScroll}
                className="font-heading font-medium opacity-90"
                style={{ fontSize: ARTIST_SIZE, lineHeight: 1.3 }}
              />
            ) : null}
          </div>
        </TitlePlate>
      </div>
    </div>
  );
}
