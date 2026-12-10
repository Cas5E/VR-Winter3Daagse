"use client";

import { useEffect, useRef, useState } from "react";

import { useBroadcastState } from "@/hooks/use-broadcast-state";
import { MACRO_TARGETS, overlayTargetPatch } from "@/lib/macro-rules";
import type { OverlayMacroTarget, OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

type FireMode = "momentary" | "latch";

function isTargetOn(state: OverlayState, target: OverlayMacroTarget) {
  switch (target) {
    case "traffic":
      return state.traffic.visible;
    case "schedule":
      return Boolean(state.schedule?.visible);
    case "ticker":
      return state.ticker.visible;
    case "nowPlaying":
      return state.nowPlayingVisible;
    case "nowPlayingFullscreen":
      return state.nowPlayingFullscreen;
    case "lowerThird":
      return state.lowerThird.visible;
    case "guest":
      return state.guest.visible;
    case "comingUp":
      return state.comingUp.visible;
    case "logo":
      return state.logoVisible;
    case "clock":
      return state.clockVisible;
    case "live":
      return state.live;
  }
}

export function FirePad() {
  const { state, connected, error, patch } = useBroadcastState();
  const [mode, setMode] = useState<FireMode>("latch");
  const [pressed, setPressed] = useState<OverlayMacroTarget | null>(null);
  const held = useRef<OverlayMacroTarget | null>(null);
  const modeRef = useRef(mode);
  const visibleRef = useRef(new Map<OverlayMacroTarget, boolean>());
  modeRef.current = mode;

  useEffect(() => {
    if (!state) return;
    for (const item of MACRO_TARGETS) {
      visibleRef.current.set(item.id, isTargetOn(state, item.id));
    }
  }, [state]);

  async function setTarget(target: OverlayMacroTarget, show: boolean) {
    await patch(overlayTargetPatch(target, show));
  }

  function press(target: OverlayMacroTarget) {
    held.current = target;
    setPressed(target);
    void setTarget(target, true);
  }

  function release(target: OverlayMacroTarget) {
    if (held.current !== target) return;
    held.current = null;
    setPressed(null);
    void setTarget(target, false);
  }

  if (!state) {
    return (
      <div className="rounded-[14px] border border-w3-lijn bg-white p-8">
        <p className="font-sans text-sm tracking-[0.2em] text-w3-donker uppercase">
          Knoppen
        </p>
        <p className="mt-2 font-kop text-3xl text-w3-nacht">Laden…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="font-sans text-sm text-w3-zacht">
          {connected ? "Live verbonden" : "Verbinden…"}
          {error ? ` · ${error}` : ""}
        </p>
        <div className="flex gap-3">
          <ModeButton
            active={mode === "momentary"}
            label="Momentary"
            hint="Vasthouden"
            onClick={() => setMode("momentary")}
          />
          <ModeButton
            active={mode === "latch"}
            label="AAN/UIT"
            hint="Eén tik"
            onClick={() => setMode("latch")}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {MACRO_TARGETS.map((item) => {
          const on = isTargetOn(state, item.id);
          const down = pressed === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={mode === "latch" ? on : down}
              onPointerDown={(event) => {
                if (modeRef.current !== "momentary") return;
                if (event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                press(item.id);
              }}
              onPointerUp={() => {
                if (modeRef.current !== "momentary" && held.current !== item.id) return;
                release(item.id);
              }}
              onPointerCancel={() => release(item.id)}
              onKeyDown={(event) => {
                if (modeRef.current !== "momentary") return;
                if (event.key !== " " && event.key !== "Enter") return;
                if (event.repeat) return;
                event.preventDefault();
                press(item.id);
              }}
              onKeyUp={(event) => {
                if (event.key !== " " && event.key !== "Enter") return;
                if (held.current !== item.id) return;
                event.preventDefault();
                release(item.id);
              }}
              onClick={() => {
                if (modeRef.current !== "latch") return;
                const next = !visibleRef.current.get(item.id);
                visibleRef.current.set(item.id, next);
                void setTarget(item.id, next);
              }}
              className={cn(
                "flex aspect-square flex-col items-start justify-between p-4 text-left",
                "font-kop text-xl leading-[1.05] tracking-[-0.015em]",
                on || down
                  ? "bg-w3-rood text-white"
                  : "border border-w3-lijn bg-white text-w3-nacht hover:bg-w3-ijs",
              )}
            >
              <span className="font-cta text-[11px] tracking-[0.14em]">
                {on || down ? "AAN" : "UIT"}
              </span>
              <span>
                {item.label}
                <span
                  className={cn(
                    "mt-1 block font-sans text-[13px] font-semibold leading-snug tracking-normal",
                    on || down ? "text-white/85" : "text-w3-zacht",
                  )}
                >
                  {item.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ModeButton({
  active,
  label,
  hint,
  onClick,
}: {
  active: boolean;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex h-24 w-24 flex-col items-start justify-between p-3 text-left",
        "font-kop text-[15px] leading-[1.05]",
        active
          ? "bg-w3-nacht text-white"
          : "border border-w3-lijn bg-white text-w3-nacht hover:bg-w3-ijs",
      )}
    >
      <span className="font-cta text-[10px] tracking-[0.12em]">{hint}</span>
      <span>{label}</span>
    </button>
  );
}
