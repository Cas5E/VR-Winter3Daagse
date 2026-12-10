"use client";

import { useEffect, useState } from "react";

import { frames } from "@/lib/fps";

export type OverlayPhase = "hidden" | "in" | "hold" | "out";

const IN_MS = frames(41);
export const OVERLAY_OUT_MS = frames(28);

/**
 * Overlay in beeld houden tot de uit-animatie klaar is.
 * Zonder dit unmounten lower third / gast / coming up meteen (harde cut).
 */
export function useOverlayPresence<T>(
  visible: boolean,
  data: T,
  outMs: number = OVERLAY_OUT_MS,
) {
  const [phase, setPhase] = useState<OverlayPhase>(visible ? "in" : "hidden");
  const [shown, setShown] = useState(data);

  useEffect(() => {
    if (visible) {
      setShown(data);
      setPhase("in");
      const hold = window.setTimeout(() => setPhase("hold"), IN_MS);
      return () => window.clearTimeout(hold);
    }

    setPhase((current) => (current === "hidden" ? "hidden" : "out"));
    const hide = window.setTimeout(() => setPhase("hidden"), outMs);
    return () => window.clearTimeout(hide);
    // data bewust niet in deps: tijdens uitgaan de laatste inhoud vasthouden.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    if (phase === "in" || phase === "out") return;
    setShown(data);
  }, [visible, data, phase]);

  const motionClass =
    phase === "in" ? "plate-enter" : phase === "out" ? "plate-leave" : undefined;

  return { phase, shown, motionClass, visible: phase !== "hidden" };
}
