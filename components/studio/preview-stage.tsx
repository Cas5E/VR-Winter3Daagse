"use client";

import { useEffect, useRef, useState } from "react";

import { OverlayPack } from "@/components/overlays/overlay-pack";

export function PreviewStage() {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const update = () => {
      setScale(frame.clientWidth / 1920);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={frameRef}
      className="relative w-full overflow-hidden bg-black"
      style={{ aspectRatio: "16 / 9" }}
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(120deg, #1a1a1a 0%, #2a2222 42%, #213a8f 100%)",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,transparent_0%,rgba(0,0,0,0.45)_70%)]" />
      <p className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-kop text-4xl text-white/20 md:text-6xl">
        Camerabeeld
      </p>
      <div
        className="absolute top-0 left-0"
        style={{
          width: 1920,
          height: 1080,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <OverlayPack pack="full" />
      </div>
    </div>
  );
}
