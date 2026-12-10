"use client";

import { useEffect, useMemo, useState } from "react";

import { AccentBlock, PlateLines, TitlePlate } from "@/components/brand/title-plate";
import { useOverlayPresence } from "@/hooks/use-overlay-presence";
import { FRAME_MS, frames, snapMs } from "@/lib/fps";
import {
  formatGuests,
  formatSlotRange,
  pickSchedulePair,
  type SchedulePick,
} from "@/lib/schedule";
import type { OverlayState, ScheduleSlot } from "@/lib/types";
import { cn } from "@/lib/utils";

function toPick(slot: ScheduleSlot, kind: "now" | "next"): SchedulePick {
  return { slot, kind };
}

function pickKey(pick: SchedulePick | null) {
  if (!pick) return "";
  return `${pick.kind}:${pick.slot.id}`;
}

export function OnAirCard({
  state,
  className,
}: {
  state: OverlayState;
  className?: string;
}) {
  const [clock, setClock] = useState(() => new Date());
  const [focus, setFocus] = useState<"now" | "next">("now");
  const [card, setCard] = useState<SchedulePick | null>(null);
  const [cardPhase, setCardPhase] = useState<"in" | "hold" | "out">("hold");
  const [session, setSession] = useState(0);

  const schedule = state.schedule;
  const scheduleVisible = Boolean(schedule?.visible);
  const slots = schedule?.slots ?? [];
  const rotateSec = Math.max(0, schedule?.rotateSec ?? 0);
  const pair = useMemo(() => pickSchedulePair(slots, clock), [slots, clock]);

  const canRotate = Boolean(pair.now && pair.next && rotateSec > 0);
  const activePick: SchedulePick | null = canRotate
    ? focus === "now" && pair.now
      ? toPick(pair.now, "now")
      : pair.next
        ? toPick(pair.next, "next")
        : pair.now
          ? toPick(pair.now, "now")
          : null
    : pair.now
      ? toPick(pair.now, "now")
      : pair.next
        ? toPick(pair.next, "next")
        : null;

  const shell = useOverlayPresence(
    Boolean(scheduleVisible && activePick),
    true,
    frames(28),
  );

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  // Elke keer dat schema in beeld komt: altijd starten bij Nu Live.
  useEffect(() => {
    if (!scheduleVisible) return;
    setFocus("now");
    setSession((n) => n + 1);
  }, [scheduleVisible]);

  // Pas na de shell leave-animatie card/focus opruimen (anders harde cut).
  useEffect(() => {
    if (shell.phase !== "hidden") return;
    setFocus("now");
    setCard(null);
    setCardPhase("hold");
  }, [shell.phase]);

  useEffect(() => {
    if (!scheduleVisible || !canRotate) {
      if (scheduleVisible && !canRotate) {
        setFocus(pair.now ? "now" : "next");
      }
      return;
    }

    const ms = Math.max(snapMs(rotateSec * 1000), FRAME_MS * 50);
    const id = window.setInterval(() => {
      setFocus((current) => (current === "now" ? "next" : "now"));
    }, ms);
    return () => window.clearInterval(id);
  }, [scheduleVisible, canRotate, rotateSec, pair.now, pair.next, session]);

  useEffect(() => {
    // Tijdens hide: laatste card vasthouden voor plate-leave.
    if (!scheduleVisible) {
      setCardPhase("hold");
      return;
    }
    if (!activePick) return;

    if (!card) {
      setCard(activePick);
      setCardPhase("in");
      const hold = window.setTimeout(() => setCardPhase("hold"), frames(35));
      return () => window.clearTimeout(hold);
    }

    if (pickKey(card) === pickKey(activePick)) {
      setCard(activePick);
      return;
    }

    setCardPhase("out");
    const out = window.setTimeout(() => {
      setCard(activePick);
      setCardPhase("in");
      window.setTimeout(() => setCardPhase("hold"), frames(35));
    }, frames(28));
    return () => window.clearTimeout(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleVisible, pickKey(activePick), activePick, session]);

  if (!shell.visible || !card) return null;

  const dj = card.slot.dj.trim();
  const title = card.slot.title.trim();
  const guests = formatGuests(card.slot);
  const range = formatSlotRange(card.slot);
  const headline = title || dj || "Programma volgt";
  const subtitle = [
    title && dj ? dj : null,
    guests ? `Met ${guests}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // Shell leave heeft voorrang op Nu Live↔Straks wissel-animatie.
  const motionClass =
    shell.phase === "in"
      ? "rise-enter"
      : shell.phase === "out"
        ? "rise-leave"
        : cardPhase === "in"
          ? "rise-enter"
          : cardPhase === "out"
            ? "rise-leave"
            : undefined;

  return (
    <div
      className={cn(
        "pointer-events-none absolute right-10 bottom-12 z-30 w-[520px] overflow-hidden",
        className,
      )}
    >
      <div className={cn("flex flex-col items-stretch", motionClass)}>
        <AccentBlock className="self-end text-[13px]">
          {card.kind === "now" ? "Nu Live" : "Straks"}
        </AccentBlock>
        <TitlePlate tone="black" className="w-full max-w-[520px]">
          {card.slot.from.trim() || card.slot.to.trim() ? (
            <p className="mb-1 font-cta text-[13px] leading-[1.3] text-white">
              {range}
            </p>
          ) : null}
          <PlateLines
            title={headline}
            subtitle={subtitle || undefined}
            size={36}
          />
        </TitlePlate>
      </div>
    </div>
  );
}
