"use client";

import { useEffect, useState } from "react";

import {
  NP_HIDE_BEFORE_END_MS,
  shouldHideTitlesNearEnd,
} from "@/lib/omniplayer-parse";

/**
 * Verberg now-playing-titels in de laatste 20s van de runtime.
 * Blijft verborgen tot er een ander TitleID binnenkomt (geen revival na einde plaat).
 */
export function useNowPlayingEndHide(
  endsAt: number,
  titleId: string,
  titlesHeldOff = false,
) {
  const [sticky, setSticky] = useState(
    () => titlesHeldOff || shouldHideTitlesNearEnd(endsAt, Date.now()),
  );

  // Nieuw TitleID → opnieuw mogen tonen
  useEffect(() => {
    setSticky(false);
  }, [titleId]);

  useEffect(() => {
    if (titlesHeldOff) {
      setSticky(true);
      return;
    }

    if (!endsAt || endsAt <= 0) {
      return;
    }

    const tick = () => {
      if (shouldHideTitlesNearEnd(endsAt, Date.now())) {
        setSticky(true);
      }
    };
    tick();

    const hideAt = endsAt - NP_HIDE_BEFORE_END_MS;
    const delay = hideAt - Date.now();
    if (delay <= 0) return;

    const timer = window.setTimeout(tick, delay + 16);
    return () => window.clearTimeout(timer);
  }, [endsAt, titlesHeldOff]);

  return sticky || titlesHeldOff;
}
