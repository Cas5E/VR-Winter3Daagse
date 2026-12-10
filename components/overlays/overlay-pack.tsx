"use client";

import { ClockBadge } from "@/components/overlays/clock";
import { ComingUpCard } from "@/components/overlays/coming-up";
import { GuestCard } from "@/components/overlays/guest-card";
import { LiveBadge } from "@/components/overlays/live-badge";
import { LogoBug } from "@/components/overlays/logo-bug";
import { LowerThird } from "@/components/overlays/lower-third";
import { NowPlayingBar } from "@/components/overlays/now-playing-bar";
import { NowPlayingFullscreen } from "@/components/overlays/now-playing-fullscreen";
import { OnAirCard } from "@/components/overlays/on-air";
import { OverlayRoot } from "@/components/overlays/overlay-root";
import { Ticker } from "@/components/overlays/ticker";
import { TrafficCard } from "@/components/overlays/traffic";
import { useBroadcastState } from "@/hooks/use-broadcast-state";
import { useNowPlayingEndHide } from "@/hooks/use-now-playing-end-hide";
import { useNowPlayingMotion } from "@/hooks/use-now-playing-motion";
import { useOverlayPresence } from "@/hooks/use-overlay-presence";
import { DEFAULT_STATE } from "@/lib/defaults";

export type OverlayPackId =
  | "full"
  | "nowplaying"
  | "nowplaying-full"
  | "lower-third"
  | "logo"
  | "ticker"
  | "live"
  | "clock"
  | "coming-up"
  | "files"
  | "guest"
  | "on-air";

export function OverlayPack({ pack }: { pack: OverlayPackId }) {
  const { state, error } = useBroadcastState();
  const fullscreenPack = pack === "full" || pack === "nowplaying-full";
  const barPack = pack === "full" || pack === "nowplaying";
  // End-hide alleen voor OmniPlayer-POST; panel/manual altijd tonen.
  const omniTitles = state?.nowPlaying.source === "omniplayer";
  const hideNearEnd = useNowPlayingEndHide(
    omniTitles ? (state?.nowPlaying.endsAt ?? 0) : 0,
    omniTitles ? (state?.nowPlaying.titleId ?? "") : "",
    omniTitles && (state?.nowPlaying.titlesHeldOff ?? false),
  );
  const titlesAllowed = !hideNearEnd;
  const fsMotion = useNowPlayingMotion(
    Boolean(state?.nowPlayingFullscreen) && fullscreenPack && titlesAllowed,
    state?.nowPlaying ?? DEFAULT_STATE.nowPlaying,
  );
  const barMotion = useNowPlayingMotion(
    Boolean(state?.nowPlayingVisible) &&
      barPack &&
      !state?.nowPlayingFullscreen &&
      titlesAllowed,
    state?.nowPlaying ?? DEFAULT_STATE.nowPlaying,
  );
  const fullscreenUp = fsMotion.phase !== "hidden";
  const barUp = barMotion.phase !== "hidden";
  const nowPlayingProminent = fullscreenUp || barUp;
  const filesSlot = useOverlayPresence(
    Boolean(
      state &&
        (pack === "full" || pack === "files") &&
        state.traffic.visible &&
        !fullscreenUp,
    ),
    true,
  );

  if (!state) {
    return (
      <OverlayRoot>
        <div className="absolute bottom-24 left-12">
          <div className="bg-ol-rood px-7 py-5 text-white">
            <p className="font-cta text-[12px]">Overlay</p>
            <p className="mt-1 font-kop text-3xl">Verbinden met de regietafel.</p>
          </div>
        </div>
      </OverlayRoot>
    );
  }

  const show = {
    logo: pack === "full" || pack === "logo" || pack === "nowplaying-full",
    live: pack === "live",
    clock: pack === "full" || pack === "clock" || pack === "nowplaying-full",
    nowplaying: pack === "full" || pack === "nowplaying",
    nowplayingFull: pack === "nowplaying-full" || pack === "full",
    lower: pack === "full" || pack === "lower-third",
    ticker: pack === "full" || pack === "ticker",
    coming: pack === "full" || pack === "coming-up",
    files: pack === "full" || pack === "files",
    guest: pack === "full" || pack === "guest",
    onAir: pack === "full" || pack === "on-air",
  };

  // Ticker blijft bij files/schema; bij fullscreen now-playing schuift die weg.
  const bottomBar =
    show.ticker && state.ticker.visible && !fullscreenUp;

  return (
    <OverlayRoot>
      {error ? (
        <div className="absolute top-28 left-12 bg-ol-rood px-4 py-2 font-sans text-sm text-white">
          {error}
        </div>
      ) : null}
      {show.logo ? <LogoBug state={state} /> : null}
      {show.live ? <LiveBadge state={state} /> : null}
      {show.clock && !show.ticker ? <ClockBadge state={state} /> : null}
      {show.nowplayingFull ? (
        <NowPlayingFullscreen phase={fsMotion.phase} shown={fsMotion.shown} />
      ) : null}
      {show.nowplaying && !state.nowPlayingFullscreen ? (
        <NowPlayingBar
          phase={barMotion.phase}
          shown={barMotion.shown}
          className={
            bottomBar ? "bottom-[calc(3rem+80px+8px)]" : "bottom-12"
          }
        />
      ) : null}
      {show.onAir && !fullscreenUp && !state.nowPlayingFullscreen ? (
        <OnAirCard
          state={state}
          className={bottomBar ? "bottom-[calc(3rem+80px)]" : undefined}
        />
      ) : null}
      {show.lower && !fullscreenUp ? <LowerThird state={state} /> : null}
      {show.ticker ? (
        <Ticker
          ticker={state.ticker}
          nowPlaying={state.nowPlaying}
          nowPlayingProminent={nowPlayingProminent || hideNearEnd}
          active={!fullscreenUp}
          showClock={state.clockVisible && !fullscreenUp}
        />
      ) : null}
      {show.coming && !fullscreenUp && !filesSlot.visible ? (
        <ComingUpCard
          state={state}
          className={bottomBar ? "bottom-[calc(3rem+80px)]" : undefined}
        />
      ) : null}
      {show.files && !fullscreenUp ? (
        <TrafficCard
          state={state}
          className={bottomBar ? "bottom-[calc(3rem+80px)]" : undefined}
        />
      ) : null}
      {show.guest && !fullscreenUp ? <GuestCard state={state} /> : null}
    </OverlayRoot>
  );
}
