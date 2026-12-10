"use client";

import { AccentBlock, TitlePlate } from "@/components/brand/title-plate";
import { useOverlayPresence } from "@/hooks/use-overlay-presence";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

function splitComingTitle(title: string) {
  const index = title.indexOf(":");
  if (index === -1) return { title: title.trim(), subtitle: "" };
  return {
    title: title.slice(0, index).trim(),
    subtitle: title.slice(index + 1).trim(),
  };
}

function TimeChip({ time }: { time: string }) {
  return (
    <span
      className="inline-flex h-10 min-w-[5.5rem] shrink-0 items-center justify-center border-2 border-white bg-w3-ijs px-2.5 font-kop text-[20px] leading-none tracking-normal text-w3-nacht tabular-nums"
      style={{ borderRadius: 4 }}
    >
      {time}
    </span>
  );
}

export function ComingUpCard({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  const { shown, phase, visible } = useOverlayPresence(
    state.comingUp.visible,
    state.comingUp,
  );
  const motionClass =
    phase === "in" ? "rise-enter" : phase === "out" ? "rise-leave" : undefined;

  if (!visible) return null;

  const items = shown.items.filter(
    (item) => item.title.trim() || item.time.trim(),
  );

  return (
    <div
      className={cn(
        "pointer-events-none absolute right-10 bottom-12 z-30 w-[520px] overflow-hidden",
        className,
      )}
    >
      <div className={cn("flex flex-col items-stretch", motionClass)}>
        <AccentBlock className="self-end text-[13px]">
          {shown.headline || "Straks"}
        </AccentBlock>
        <TitlePlate tone="black">
          {items.length === 0 ? (
            <p className="font-sans text-base font-light">Nog geen programma-items.</p>
          ) : (
            <ul className="w-full">
              {items.map((item) => {
                const { title, subtitle } = splitComingTitle(item.title);
                return (
                  <li
                    key={`${item.time}-${item.title}`}
                    className="flex items-center gap-3 py-1.5 first:pt-0 last:pb-0"
                  >
                    {item.time.trim() ? <TimeChip time={item.time} /> : null}
                    <span className="min-w-0">
                      {title ? (
                        <span className="font-kop block text-[22px] leading-[1.15] text-white">
                          {title}
                        </span>
                      ) : null}
                      {subtitle ? (
                        <span className="mt-0.5 block font-sans text-[15px] leading-[1.3] font-medium text-white/85">
                          {subtitle}
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </TitlePlate>
      </div>
    </div>
  );
}
