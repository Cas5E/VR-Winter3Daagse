"use client";

import { useEffect, useState } from "react";

import { winter } from "@/lib/brand";
import { frames } from "@/lib/fps";
import type { OverlayState } from "@/lib/types";

export type NowPlayingPhase = "hidden" | "in" | "hold" | "out";

const HOLD_MS = winter.nowPlayingHoldMs;
const IN_MS = frames(62);
const OUT_MS = frames(55);

type NowPlaying = OverlayState["nowPlaying"];

/** Gedeelde 15s-cyclus voor balk en fullscreen, met fade in/out. */
export function useNowPlayingMotion(enabled: boolean, nowPlaying: NowPlaying) {
  const [phase, setPhase] = useState<NowPlayingPhase>("hidden");
  const [shown, setShown] = useState(nowPlaying);

  const stamp =
    nowPlaying.changedAt ?? `${nowPlaying.title}|${nowPlaying.artist}`;
  const hasTitle = Boolean(nowPlaying.title.trim());

  useEffect(() => {
    if (!enabled || !hasTitle) {
      setPhase((current) => (current === "hidden" ? "hidden" : "out"));
      const hide = window.setTimeout(() => setPhase("hidden"), OUT_MS);
      return () => window.clearTimeout(hide);
    }

    setShown(nowPlaying);
    setPhase("in");
    const toHold = window.setTimeout(() => setPhase("hold"), IN_MS);
    const toOut = window.setTimeout(() => setPhase("out"), HOLD_MS);
    const toHide = window.setTimeout(() => setPhase("hidden"), HOLD_MS + OUT_MS);
    return () => {
      window.clearTimeout(toHold);
      window.clearTimeout(toOut);
      window.clearTimeout(toHide);
    };
    // Alleen opnieuw bij nieuwe now-playing-data of aan/uit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, enabled, hasTitle]);

  useEffect(() => {
    setShown((prev) => {
      if (prev.title !== nowPlaying.title || prev.artist !== nowPlaying.artist) {
        return prev;
      }
      if (
        prev.coverUrl === nowPlaying.coverUrl &&
        prev.coverUrlBig === nowPlaying.coverUrlBig &&
        prev.album === nowPlaying.album
      ) {
        return prev;
      }
      return {
        ...prev,
        coverUrl: nowPlaying.coverUrl,
        coverUrlBig: nowPlaying.coverUrlBig,
        album: nowPlaying.album,
      };
    });
  }, [
    nowPlaying.album,
    nowPlaying.artist,
    nowPlaying.coverUrl,
    nowPlaying.coverUrlBig,
    nowPlaying.title,
  ]);

  return { phase, shown };
}
