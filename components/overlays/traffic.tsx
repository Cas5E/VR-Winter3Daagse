"use client";

import { memo, useMemo, useRef } from "react";

import { AccentBlock, TitlePlate } from "@/components/brand/title-plate";
import { RoadShield } from "@/components/brand/road-shield";
import { useFpsScroll } from "@/hooks/use-fps-scroll";
import { useOverlayPresence } from "@/hooks/use-overlay-presence";
import {
  formatTrafficMeta,
  formatTrafficRoute,
} from "@/lib/anwb";
import { frames } from "@/lib/fps";
import type { OverlayState, TrafficItem } from "@/lib/types";
import { cn } from "@/lib/utils";

function TrafficRows({ items }: { items: TrafficItem[] }) {
  return (
    <>
      {items.map((item) => {
        const meta = formatTrafficMeta(item);
        return (
          <li
            key={item.id}
            className="grid grid-cols-[auto_1fr] items-start gap-x-3 py-2 first:pt-0 last:pb-0"
          >
            <RoadShield road={item.road} className="mt-0.5" />
            <span className="min-w-0">
              <span className="font-kop block text-[22px] leading-[1.3] text-white">
                {formatTrafficRoute(item)}
              </span>
              {meta ? (
                <span className="mt-0.5 block font-cta text-[12px] leading-[1.3] tracking-[0.06em] text-white/85">
                  {meta}
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </>
  );
}

const TrafficList = memo(function TrafficList({
  items,
  paused,
}: {
  items: TrafficItem[];
  paused?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const segmentRef = useRef<HTMLUListElement>(null);

  const needsScroll = items.length > 4;
  const loopMs = frames(Math.max(800, items.length * 120));

  useFpsScroll({
    enabled: needsScroll,
    paused,
    axis: "y",
    loopMs,
    trackRef,
    segmentRef,
    deps: [items],
  });

  return (
    <div
      ref={wrapRef}
      className={cn(
        "w-full overflow-hidden",
        needsScroll ? "max-h-[420px] traffic-scroll-mask" : undefined,
      )}
    >
      <div
        ref={trackRef}
        className="will-change-transform"
        style={{ transform: "translate3d(0,0,0)", backfaceVisibility: "hidden" }}
      >
        <ul ref={segmentRef} className="w-full">
          <TrafficRows items={items} />
        </ul>
        {needsScroll ? (
          <ul className="w-full" aria-hidden>
            <TrafficRows items={items} />
          </ul>
        ) : null}
      </div>
    </div>
  );
});

export function TrafficCard({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  const trafficView = useMemo(
    () => ({
      headline: state.traffic.headline,
      items: state.traffic.items,
      status: state.traffic.status,
      message: state.traffic.message,
    }),
    [
      state.traffic.headline,
      state.traffic.items,
      state.traffic.status,
      state.traffic.message,
    ],
  );
  const { shown, motionClass, visible, phase } = useOverlayPresence(
    state.traffic.visible,
    trafficView,
  );

  if (!visible) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute top-36 right-12 w-[520px]",
        className,
      )}
    >
      <div
        className={cn(
          "flex flex-col items-stretch overflow-hidden",
          motionClass,
        )}
      >
        <AccentBlock className="self-start text-[13px]">
          {shown.headline || "Files & flitsers"}
        </AccentBlock>
        <TitlePlate tone="black">
          {shown.items.length === 0 ? (
            <p className="font-sans text-base font-light">
              {shown.status === "error"
                ? shown.message || "Filelijst niet beschikbaar."
                : "Geen files of flitsers op dit moment."}
            </p>
          ) : (
            <TrafficList
              items={shown.items}
              paused={phase !== "hold"}
            />
          )}
        </TitlePlate>
      </div>
    </div>
  );
}
