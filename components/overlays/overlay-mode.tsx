"use client";

import { useEffect } from "react";

/** OBS-browserbron: transparante pagina, geen scroll, compositor-laag. */
export function OverlayMode() {
  useEffect(() => {
    document.documentElement.classList.add("overlay-mode");
    document.body.classList.add("overlay-mode");
    return () => {
      document.documentElement.classList.remove("overlay-mode");
      document.body.classList.remove("overlay-mode");
    };
  }, []);

  return null;
}
