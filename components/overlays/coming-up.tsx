"use client";

import { AccentBlock, TitlePlate } from "@/components/brand/title-plate";
import { useOverlayPresence } from "@/hooks/use-overlay-presence";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ComingUpCard({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  const { shown, motionClass, visible } = useOverlayPresence(
    state.comingUp.visible,
    state.comingUp,
  );

  if (!visible) return null;

  const items = shown.items.filter(
    (item) => item.title.trim() || item.time.trim(),
  );

  return (
    <div
      className={cn(
        "pointer-events-none absolute top-36 right-12 w-[520px]",
        className,
      )}
    >
      <div className={cn("flex flex-col items-stretch", motionClass)}>
        <AccentBlock className="self-start text-[13px]">
          {shown.headline || "Straks"}
        </AccentBlock>
        <TitlePlate tone="black">
          {items.length === 0 ? (
            <p className="font-sans text-base font-light">Nog geen programma-items.</p>
          ) : (
            <ul className="w-full">
              {items.map((item) => (
                <li
                  key={`${item.time}-${item.title}`}
                  className="grid grid-cols-[3.5rem_1fr] items-baseline gap-x-4 py-1.5 first:pt-0 last:pb-0"
                >
                  <span className="font-cta text-[13px] leading-[1.3] text-white">
                    {item.time}
                  </span>
                  <span className="font-kop text-[22px] leading-[1.3] text-white">
                    {item.title}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </TitlePlate>
      </div>
    </div>
  );
}
