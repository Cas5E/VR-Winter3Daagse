"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";

import { TickerClock } from "@/components/overlays/clock";
import { OL } from "@/lib/brand";
import { FRAME_MS, frames } from "@/lib/fps";
import {
  normalizeTickerSpeed,
  tickerLoopMs,
  type TickerSpeedId,
} from "@/lib/ticker-speed";
import type { OverlayState } from "@/lib/types";
import { cn } from "@/lib/utils";

type TickerSlice = OverlayState["ticker"];
type NowPlaying = OverlayState["nowPlaying"];

const COVER_PX = 80;
const ARTIST_SIZE = 15;
const TITLE_SIZE = 22;

function tickerFingerprint(ticker: TickerSlice) {
  const items = ticker.items.map((item) => item.trim()).filter(Boolean);
  return [
    ticker.visible ? "1" : "0",
    normalizeTickerSpeed(ticker.speed),
    ticker.kicker.trim(),
    items.join("\u0001"),
  ].join("\u0002");
}

function cleanItems(ticker: TickerSlice) {
  return ticker.items.map((item) => item.trim()).filter(Boolean);
}

type TickerTrackProps = {
  items: string[];
  speed: TickerSpeedId;
};

const TickerTrack = memo(
  function TickerTrack({ items, speed }: TickerTrackProps) {
    const trackRef = useRef<HTMLDivElement>(null);
    const segmentRef = useRef<HTMLDivElement>(null);
    const offsetRef = useRef(0);
    const widthRef = useRef(0);
    const loopMs = tickerLoopMs(speed);
    const contentKey = items.join("\u0001");

    // Scroll-loop: niet herstarten bij nieuwe items (voorkomt glitch/jump).
    useEffect(() => {
      const track = trackRef.current;
      const segment = segmentRef.current;
      if (!track || !segment) return;

      const measure = () => {
        widthRef.current = segment.offsetWidth;
        if (widthRef.current > 0) {
          offsetRef.current %= widthRef.current;
        }
      };
      measure();

      const observer = new ResizeObserver(measure);
      observer.observe(segment);

      let raf = 0;
      let last = performance.now();
      let carry = 0;

      const step = (now: number) => {
        carry += now - last;
        last = now;
        if (carry > FRAME_MS * 3) carry = FRAME_MS;

        while (carry >= FRAME_MS) {
          carry -= FRAME_MS;
          const width = widthRef.current;
          if (width > 0) {
            const pxPerFrame = width / (loopMs / FRAME_MS);
            offsetRef.current += pxPerFrame;
            if (offsetRef.current >= width) {
              offsetRef.current -= width;
            }
            track.style.transform = `translate3d(${-offsetRef.current}px,0,0)`;
          }
        }

        raf = window.requestAnimationFrame(step);
      };

      raf = window.requestAnimationFrame(step);

      return () => {
        window.cancelAnimationFrame(raf);
        observer.disconnect();
      };
    }, [speed, loopMs]);

    // Nieuwe tekst: alleen hermeten, scrollpositie behouden
    useLayoutEffect(() => {
      const segment = segmentRef.current;
      if (!segment) return;
      widthRef.current = segment.offsetWidth;
      if (widthRef.current > 0) {
        offsetRef.current %= widthRef.current;
      }
      const track = trackRef.current;
      if (track) {
        track.style.transform = `translate3d(${-offsetRef.current}px,0,0)`;
      }
    }, [contentKey]);

    return (
      <div
        ref={trackRef}
        className="ticker-track flex w-max items-center whitespace-nowrap will-change-transform"
        style={{ transform: "translate3d(0,0,0)", backfaceVisibility: "hidden" }}
      >
        <div
          ref={segmentRef}
          className="flex items-center gap-16 px-10 font-sans text-[24px] leading-none font-bold tracking-[0.02em] text-white"
        >
          {items.map((item, index) => (
            <span key={`a-${index}`} className="flex items-center gap-16">
              {item}
              <span
                className="inline-block h-3 w-3 shrink-0"
                style={{ backgroundColor: OL.wit }}
              />
            </span>
          ))}
        </div>
        <div
          aria-hidden
          className="flex items-center gap-16 px-10 font-sans text-[24px] leading-none font-bold tracking-[0.02em] text-white"
        >
          {items.map((item, index) => (
            <span key={`b-${index}`} className="flex items-center gap-16">
              {item}
              <span
                className="inline-block h-3 w-3 shrink-0"
                style={{ backgroundColor: OL.wit }}
              />
            </span>
          ))}
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.speed === next.speed &&
    prev.items.length === next.items.length &&
    prev.items.every((item, i) => item === next.items[i]),
);

function npFingerprint(np: NowPlaying) {
  return [np.title, np.artist, np.coverUrl]
    .map((part) => part.trim())
    .join("\u0001");
}

function NowPlayingBadgeInner({ nowPlaying }: { nowPlaying: NowPlaying }) {
  const title = nowPlaying.title.trim();
  const artist = nowPlaying.artist.trim();
  const cover = nowPlaying.coverUrl.trim();

  return (
    <div className="flex h-full w-max max-w-none items-stretch bg-ol-rood text-white">
      {cover ? (
        <div
          className="relative h-full shrink-0 self-stretch overflow-hidden bg-ol-charcoal"
          style={{ width: COVER_PX }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cover}
            alt={nowPlaying.album ? `Album: ${nowPlaying.album}` : ""}
            className="h-full w-full object-cover"
            draggable={false}
            referrerPolicy="no-referrer"
          />
        </div>
      ) : null}
      <div className="flex w-max flex-col justify-center gap-1 px-4 py-2">
        {artist ? (
          <p
            className="font-heading w-max whitespace-nowrap font-semibold tracking-[0.02em] text-white/90 uppercase"
            style={{ fontSize: ARTIST_SIZE, lineHeight: 1.2 }}
          >
            {artist}
          </p>
        ) : null}
        <p
          className="font-kop w-max whitespace-nowrap text-white"
          style={{ fontSize: TITLE_SIZE, lineHeight: 1.2 }}
        >
          {title || "Now playing"}
        </p>
      </div>
    </div>
  );
}

/**
 * Alleen now-playing als rode plaat (geen kicker).
 * Breedte 0 ↔ NP zodat de zwarte ticker rechts aansluit.
 */
function TickerLeadingSlot({
  showBadge,
  nowPlaying,
}: {
  showBadge: boolean;
  nowPlaying: NowPlaying;
}) {
  const npMeterRef = useRef<HTMLDivElement>(null);
  const prevShowRef = useRef(showBadge);
  const animatingRef = useRef(false);
  const frozenKeyRef = useRef(npFingerprint(nowPlaying));

  const [frozenNp, setFrozenNp] = useState(nowPlaying);
  const [layerOn, setLayerOn] = useState(showBadge);
  const [leaving, setLeaving] = useState(false);
  const [entering, setEntering] = useState(showBadge);
  const [widthTween, setWidthTween] = useState(false);
  const [slotWidth, setSlotWidth] = useState(showBadge ? 1 : 0);

  const readNpWidth = () =>
    Math.max(1, Math.ceil(npMeterRef.current?.getBoundingClientRect().width ?? 0));

  useEffect(() => {
    if (!showBadge || leaving) return;
    const key = npFingerprint(nowPlaying);
    if (key === frozenKeyRef.current) return;
    frozenKeyRef.current = key;
    setFrozenNp(nowPlaying);
  }, [showBadge, nowPlaying, leaving]);

  useLayoutEffect(() => {
    const was = prevShowRef.current;
    prevShowRef.current = showBadge;
    if (showBadge === was) return;

    animatingRef.current = true;
    setWidthTween(true);
    const clearAnim = window.setTimeout(() => {
      animatingRef.current = false;
      setWidthTween(false);
    }, frames(38));

    if (showBadge) {
      frozenKeyRef.current = npFingerprint(nowPlaying);
      setFrozenNp(nowPlaying);
      setLeaving(false);
      setEntering(true);
      setLayerOn(true);
      setSlotWidth(0);

      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setSlotWidth(readNpWidth());
        });
      });
      const endEnter = window.setTimeout(() => setEntering(false), frames(36));
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
        window.clearTimeout(clearAnim);
        window.clearTimeout(endEnter);
      };
    }

    setLeaving(true);
    setEntering(false);
    setLayerOn(true);
    setSlotWidth(Math.max(slotWidth, readNpWidth()));

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setSlotWidth(0);
      });
    });

    const done = window.setTimeout(() => {
      setLeaving(false);
      setLayerOn(false);
    }, frames(36));

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(done);
      window.clearTimeout(clearAnim);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBadge]);

  // Breedte bij echte trackwissel: zonder tween (geen micro-glitch)
  useLayoutEffect(() => {
    if (!showBadge || leaving || !layerOn || animatingRef.current) return;
    const next = readNpWidth();
    if (next > 1 && next !== slotWidth) setSlotWidth(next);
  }, [frozenNp, showBadge, leaving, layerOn, slotWidth]);

  if (!layerOn && slotWidth <= 0) return null;

  const w = Math.max(0, slotWidth);

  return (
    <>
      <div
        className="pointer-events-none fixed top-0 left-0 -z-50 whitespace-nowrap opacity-0"
        aria-hidden
      >
        <div ref={npMeterRef}>
          <NowPlayingBadgeInner nowPlaying={frozenNp} />
        </div>
      </div>

      <div
        className={cn(
          "relative z-20 h-full min-w-0 shrink-0 overflow-hidden bg-ol-rood",
          widthTween && "ticker-np-width",
        )}
        style={{ width: w, minWidth: w, maxWidth: w }}
      >
        {layerOn ? (
          <div
            className={cn(
              "relative z-10 h-full w-max",
              leaving && "ticker-np-leave",
              entering && "ticker-np-enter",
            )}
          >
            <NowPlayingBadgeInner nowPlaying={frozenNp} />
          </div>
        ) : null}
      </div>
    </>
  );
}

/**
 * Rode klok rechts. Breedte 0 ↔ klok, zelfde schuif als now playing,
 * zodat de tickertekst mee beweegt.
 */
function TickerClockSlot({ show }: { show: boolean }) {
  const meterRef = useRef<HTMLDivElement>(null);
  const prevShowRef = useRef(show);
  const animatingRef = useRef(false);

  const [layerOn, setLayerOn] = useState(show);
  const [leaving, setLeaving] = useState(false);
  const [entering, setEntering] = useState(show);
  const [widthTween, setWidthTween] = useState(false);
  const [slotWidth, setSlotWidth] = useState(show ? 1 : 0);

  const readWidth = () =>
    Math.max(1, Math.ceil(meterRef.current?.getBoundingClientRect().width ?? 0));

  useLayoutEffect(() => {
    const was = prevShowRef.current;
    prevShowRef.current = show;
    if (show === was) return;

    animatingRef.current = true;
    setWidthTween(true);
    const clearAnim = window.setTimeout(() => {
      animatingRef.current = false;
      setWidthTween(false);
    }, frames(38));

    if (show) {
      setLeaving(false);
      setEntering(true);
      setLayerOn(true);
      setSlotWidth(0);

      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setSlotWidth(readWidth());
        });
      });
      const endEnter = window.setTimeout(() => setEntering(false), frames(36));
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
        window.clearTimeout(clearAnim);
        window.clearTimeout(endEnter);
      };
    }

    setLeaving(true);
    setEntering(false);
    setLayerOn(true);
    setSlotWidth(Math.max(slotWidth, readWidth()));

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setSlotWidth(0);
      });
    });

    const done = window.setTimeout(() => {
      setLeaving(false);
      setLayerOn(false);
    }, frames(36));

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(done);
      window.clearTimeout(clearAnim);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  useLayoutEffect(() => {
    if (!show || leaving || !layerOn || animatingRef.current) return;
    const next = readWidth();
    if (next > 1 && next !== slotWidth) setSlotWidth(next);
  }, [show, leaving, layerOn, slotWidth]);

  if (!layerOn && slotWidth <= 0) return null;

  const w = Math.max(0, slotWidth);

  return (
    <>
      <div
        className="pointer-events-none fixed top-0 left-0 -z-50 whitespace-nowrap opacity-0"
        aria-hidden
      >
        <div ref={meterRef}>
          <TickerClock />
        </div>
      </div>

      <div
        className={cn(
          "relative z-20 h-full shrink-0 overflow-hidden bg-ol-rood",
          widthTween && "ticker-np-width",
        )}
        style={{ width: w, minWidth: w, maxWidth: w }}
      >
        {layerOn ? (
          <div
            className={cn(
              "relative z-10 h-full w-max",
              leaving && "ticker-np-leave",
              entering && "ticker-np-enter",
            )}
          >
            <TickerClock />
          </div>
        ) : null}
      </div>
    </>
  );
}

/**
 * Eigen presence: ticker.visible (+ optioneel active, bv. niet bij fullscreen).
 * Andere overlays (files/schema/…) mogen scroll/animatie niet resetten.
 */
function useIndependentTicker(ticker: TickerSlice, active: boolean) {
  const fingerprint = tickerFingerprint(ticker);
  const visibleWanted = Boolean(ticker.visible) && active;

  const [phase, setPhase] = useState<"hidden" | "in" | "hold" | "out">(
    visibleWanted ? "in" : "hidden",
  );
  const [snapshot, setSnapshot] = useState(() => ({
    fingerprint,
    items: cleanItems(ticker),
    kicker: ticker.kicker,
    speed: normalizeTickerSpeed(ticker.speed),
  }));

  const fingerprintRef = useRef(fingerprint);
  fingerprintRef.current = fingerprint;

  useEffect(() => {
    if (visibleWanted) {
      setSnapshot({
        fingerprint: fingerprintRef.current,
        items: cleanItems(ticker),
        kicker: ticker.kicker,
        speed: normalizeTickerSpeed(ticker.speed),
      });
      setPhase("in");
      const hold = window.setTimeout(() => setPhase("hold"), frames(36));
      return () => window.clearTimeout(hold);
    }

    setPhase((current) => (current === "hidden" ? "hidden" : "out"));
    const hide = window.setTimeout(() => setPhase("hidden"), frames(30));
    return () => window.clearTimeout(hide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleWanted]);

  useEffect(() => {
    if (!visibleWanted) return;
    if (phase === "out" || phase === "hidden") return;
    if (snapshot.fingerprint === fingerprint) return;
    setSnapshot({
      fingerprint,
      items: cleanItems(ticker),
      kicker: ticker.kicker,
      speed: normalizeTickerSpeed(ticker.speed),
    });
  }, [fingerprint, visibleWanted, phase, snapshot.fingerprint, ticker]);

  return {
    phase,
    visible: phase !== "hidden",
    items: snapshot.items,
    kicker: snapshot.kicker,
    speed: snapshot.speed,
  };
}

export function Ticker({
  ticker,
  nowPlaying,
  nowPlayingProminent,
  active = true,
  showClock = false,
  className,
}: {
  ticker: TickerSlice;
  nowPlaying: NowPlaying;
  /** True zolang de grote now-playing-balk in beeld is (badge dan verbergen). */
  nowPlayingProminent: boolean;
  /** False bij fullscreen now-playing → hele ticker schuift weg. */
  active?: boolean;
  /** Rode klokcel rechts, even hoog als de balk. */
  showClock?: boolean;
  className?: string;
}) {
  const { phase, visible, items, speed } = useIndependentTicker(
    ticker,
    active,
  );

  const hasNowPlaying = Boolean(nowPlaying.title.trim());
  const showNowPlayingBadge = hasNowPlaying && !nowPlayingProminent;

  // Badge-inhoud: alleen bij echte wijziging (voorkomt glitch op object-refresh).
  const [badgeShown, setBadgeShown] = useState(nowPlaying);
  const badgeKeyRef = useRef(npFingerprint(nowPlaying));
  useEffect(() => {
    if (!hasNowPlaying) return;
    const key = npFingerprint(nowPlaying);
    if (key === badgeKeyRef.current) return;
    badgeKeyRef.current = key;
    setBadgeShown(nowPlaying);
  }, [nowPlaying, hasNowPlaying]);

  if (!visible) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute right-10 bottom-12 left-10 z-40 flex h-[80px] items-stretch",
        className,
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1 items-stretch overflow-visible",
          phase === "in" && "ticker-enter",
          phase === "out" && "ticker-leave",
        )}
      >
        <TickerLeadingSlot
          showBadge={showNowPlayingBadge}
          nowPlaying={badgeShown}
        />
        <div
          className="relative z-10 flex min-w-0 flex-1 items-center overflow-hidden text-white"
          style={{ backgroundColor: OL.zwart }}
        >
          {items.length === 0 ? (
            <p className="px-8 font-sans text-[24px] leading-none font-bold text-white">
              Geen tickertekst — vul regels in via de regietafel.
            </p>
          ) : (
            <TickerTrack items={items} speed={speed} />
          )}
        </div>
        <TickerClockSlot show={showClock} />
      </div>
    </div>
  );
}
