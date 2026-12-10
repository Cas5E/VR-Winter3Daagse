"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { WinterLogo } from "@/components/brand/winter-logo";
import { DelayBadge, RoadShield } from "@/components/brand/road-shield";
import {
  Field,
  HoldSecField,
  IntervalCountdown,
  IntervalSecField,
  ToggleRow,
} from "@/components/desk/form-fields";
import { ScheduleControls } from "@/components/desk/schedule-console";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  formatTrafficDelay,
  formatTrafficMeta,
  formatTrafficRoute,
} from "@/lib/anwb";
import {
  MACRO_TARGETS,
  macroTargetDescription,
  newMacroRuleId,
} from "@/lib/macro-rules";
import {
  DEFAULT_TICKER_SPEED,
  TICKER_SPEEDS,
  normalizeTickerSpeed,
  type TickerSpeedId,
} from "@/lib/ticker-speed";
import { useBroadcastState } from "@/hooks/use-broadcast-state";
import type { OverlayMacroRule, OverlayState } from "@/lib/types";

function comingUpToText(items: OverlayState["comingUp"]["items"]) {
  return items.map((item) => `${item.time} ${item.title}`.trim()).join("\n");
}

function parseComingUp(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(\d{1,2}[:.]\d{2})\s+(.*)$/);
      if (match) {
        return { time: match[1].replace(".", ":"), title: match[2] };
      }
      return { time: "", title: line };
    });
}

export function DeskConsole() {
  const { state, connected, error, patch } = useBroadcastState();
  const [draft, setDraft] = useState<OverlayState | null>(null);
  const [comingUpText, setComingUpText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const view = useMemo(() => {
    const base = draft ?? state;
    if (!base || !state) return base;
    return {
      ...base,
      traffic: {
        ...base.traffic,
        visible: state.traffic.visible,
        nextAt: state.traffic.nextAt ?? 0,
        hideAt: state.traffic.hideAt ?? 0,
        items: state.traffic.items,
        status: state.traffic.status,
        message: state.traffic.message,
      },
    };
  }, [draft, state]);

  const statusLabel = useMemo(() => {
    if (error) return "Fout";
    if (connected) return "Live verbonden";
    return "Verbinden…";
  }, [connected, error]);

  if (!view) {
    return (
      <div className="rounded-[14px] border border-w3-lijn bg-white p-8">
        <p className="font-sans text-sm tracking-[0.2em] text-w3-donker uppercase">
          Regietafel
        </p>
        <p className="mt-2 font-kop text-3xl text-w3-nacht">
          Overlaystatus laden…
        </p>
      </div>
    );
  }

  const schedule: OverlayState["schedule"] = {
    visible: view.schedule?.visible ?? false,
    holdSec: view.schedule?.holdSec ?? 15,
    intervalSec: view.schedule?.intervalSec ?? 0,
    nextAt: view.schedule?.nextAt ?? 0,
    hideAt: view.schedule?.hideAt ?? 0,
    rotateSec: view.schedule?.rotateSec ?? 8,
    slots: view.schedule?.slots ?? [],
  };

  async function apply(partial: Parameters<typeof patch>[0], silent = false) {
    setSaving(true);
    try {
      const next = await patch(partial);
      setDraft(next);
      if (!silent) toast.success("Overlays bijgewerkt");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Opslaan mislukt");
    } finally {
      setSaving(false);
    }
  }

  async function syncTraffic() {
    if (!view) return;
    setSaving(true);
    try {
      const response = await fetch("/api/traffic", { method: "POST" });
      if (!response.ok) throw new Error("Filelijst ophalen mislukt");
      const next = (await response.json()) as OverlayState;
      setDraft(next);
      toast.success(
        next.traffic.status === "ok"
          ? next.traffic.message
          : "Filelijst-status bijgewerkt",
      );
    } catch {
      toast.error("ANWB-filelijst ophalen mislukt");
    } finally {
      setSaving(false);
    }
  }

  async function loadNieuwsTicker() {
    setSaving(true);
    try {
      const response = await fetch("/api/nieuws", { method: "POST" });
      const payload = (await response.json()) as {
        ok: boolean;
        message: string;
        state: OverlayState;
      };
      if (!response.ok || !payload.ok) {
        throw new Error(payload.message || "Nieuws ophalen mislukt");
      }
      setDraft(payload.state);
      toast.success(payload.message);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nieuws ophalen mislukt",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border border-w3-lijn bg-white p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <WinterLogo className="w-[140px]" />
              <Badge
                variant={connected ? "default" : "secondary"}
                className="rounded-full bg-w3-donker text-white"
              >
                {statusLabel}
              </Badge>
            </div>
            <p className="mt-1 font-sans text-sm text-w3-zacht">
              Wijzigingen staan direct in de OBS-browserbronnen. Geen refresh nodig.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/preview"
            className="inline-flex h-8 items-center border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            Preview
          </Link>
          <Link
            href="/omniplayer"
            className="inline-flex h-8 items-center border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            OmniPlayer-log
          </Link>
        </div>
      </div>

      {error ? (
        <div className="border border-w3-rood bg-w3-ijs px-4 py-3 font-sans text-sm text-w3-donker">
          {error}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="rounded-[14px] shadow-none">
          <CardHeader>
            <CardTitle className="font-kop text-2xl text-w3-rood">
              Now playing
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Titel">
                <Input
                  value={view.nowPlaying.title}
                  onChange={(e) =>
                    setDraft({
                      ...view,
                      nowPlaying: { ...view.nowPlaying, title: e.target.value },
                    })
                  }
                  placeholder="Titel"
                />
              </Field>
              <Field label="Artiest">
                <Input
                  value={view.nowPlaying.artist}
                  onChange={(e) =>
                    setDraft({
                      ...view,
                      nowPlaying: { ...view.nowPlaying, artist: e.target.value },
                    })
                  }
                  placeholder="Artiest"
                />
              </Field>
            </div>
            <div className="flex items-center gap-3 bg-w3-ijs px-3 py-2">
              {view.nowPlaying.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={view.nowPlaying.coverUrl}
                  alt=""
                  className="h-16 w-16 shrink-0 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-w3-nacht text-center font-cta text-[9px] leading-tight text-white">
                  GEEN
                  <br />
                  HOES
                </div>
              )}
              <div className="min-w-0">
                <p className="font-cta text-[10px] text-w3-nacht">
                  Album via Deezer
                </p>
                <p className="truncate font-sans text-sm font-semibold text-w3-nacht">
                  {view.nowPlaying.album || "Nog geen match — push de titel om te zoeken."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 font-sans text-sm">
                <Switch
                  checked={view.nowPlayingVisible}
                  onCheckedChange={(nowPlayingVisible) => {
                    setDraft({ ...view, nowPlayingVisible });
                    void apply({ nowPlayingVisible }, true);
                  }}
                />
                Balk auto (15 sec bij nieuwe titel)
              </label>
              <Button
                className="rounded-full bg-w3-donker text-w3-nacht hover:bg-w3-nacht"
                disabled={saving}
                onClick={() =>
                  void apply({
                    nowPlaying: {
                      ...view.nowPlaying,
                      source: "manual",
                      titleId: "",
                      runtimeMs: 0,
                      positionMs: 0,
                      endsAt: 0,
                      titlesHeldOff: false,
                    },
                  })
                }
              >
                Nu op de lucht
              </Button>
            </div>
            <label className="flex items-center gap-2 font-sans text-sm">
              <Switch
                checked={Boolean(view.nowPlayingFullscreen)}
                onCheckedChange={(nowPlayingFullscreen) => {
                  setDraft({ ...view, nowPlayingFullscreen });
                  void apply({ nowPlayingFullscreen }, true);
                }}
              />
              Fullscreen now playing (15 sec)
              <Link
                href="/overlay/now-playing-full"
                className="font-mono text-xs text-w3-nacht hover:text-w3-donker"
              >
                /overlay/now-playing-full
              </Link>
            </label>
            <p className="font-sans text-xs text-w3-zacht">
              OmniPlayer zet MultiMedia 1/2 op artiest/titel. Dezelfde TitleID
              achter elkaar wordt genegeerd. Bij nieuwe data komt de now-playing-balk
              15 seconden in beeld, daarna weer weg — inclusief Deezer-albumhoes.
              Dat geldt voor de balk én voor fullscreen. Klik{" "}
              <span className="font-semibold">Nu op de lucht</span> om opnieuw
              te triggeren. Eigen OBS-bron fullscreen:{" "}
              <span className="font-mono">/overlay/now-playing-full</span>
              . Bron:{" "}
              {view.nowPlaying.source === "omniplayer"
                ? `OmniPlayer${view.nowPlaying.titleId ? ` · TitleID ${view.nowPlaying.titleId}` : ""}`
                : view.nowPlaying.title.trim()
                  ? "handmatig"
                  : "nog geen titel"}
            </p>
            {view.nowPlaying.macro || view.omniplayerMessage ? (
              <p className="border-l-4 border-w3-rood pl-3 font-sans text-xs text-w3-zacht">
                {view.nowPlaying.macro
                  ? `Macro (MM4): ${view.nowPlaying.macro}`
                  : null}
                {view.nowPlaying.macro && view.omniplayerMessage ? " · " : null}
                {view.omniplayerMessage}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="rounded-[14px] shadow-none">
          <CardHeader>
            <CardTitle className="font-kop text-2xl text-w3-rood">
              Lower third
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Naam">
              <Input
                value={view.lowerThird.name}
                onChange={(e) =>
                  setDraft({
                    ...view,
                    lowerThird: { ...view.lowerThird, name: e.target.value },
                  })
                }
              />
            </Field>
            <Field label="Functie / rol">
              <Input
                value={view.lowerThird.role}
                onChange={(e) =>
                  setDraft({
                    ...view,
                    lowerThird: { ...view.lowerThird, role: e.target.value },
                  })
                }
              />
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 font-sans text-sm">
                <Switch
                  checked={view.lowerThird.visible}
                  onCheckedChange={(visible) => {
                    const lowerThird = { ...view.lowerThird, visible };
                    setDraft({ ...view, lowerThird });
                    void apply({ lowerThird }, true);
                  }}
                />
                Toon naamkaart
              </label>
              <HoldSecField
                value={view.lowerThird.holdSec}
                onChange={(holdSec) =>
                  setDraft({
                    ...view,
                    lowerThird: { ...view.lowerThird, holdSec },
                  })
                }
                onCommit={() =>
                  void apply(
                    { lowerThird: { holdSec: view.lowerThird.holdSec } },
                    true,
                  )
                }
              />
              <Button
                className="rounded-full bg-w3-donker text-white hover:bg-w3-nacht"
                onClick={() =>
                  void apply({ lowerThird: { ...view.lowerThird, visible: true } })
                }
              >
                Toon nu
              </Button>
            </div>
            <p className="font-sans text-xs text-w3-zacht">
              Timeout in seconden; 0 = blijven staan tot je hem uitzet.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] shadow-none">
          <CardHeader>
            <CardTitle className="font-kop text-2xl text-w3-rood">
              Programma & ticker
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Showtitel">
                <Input
                  value={view.showTitle}
                  onChange={(e) =>
                    setDraft({ ...view, showTitle: e.target.value })
                  }
                  onBlur={() => void apply({ showTitle: view.showTitle }, true)}
                />
              </Field>
              <Field label="Ondertitel">
                <Input
                  value={view.showSubtitle}
                  onChange={(e) =>
                    setDraft({ ...view, showSubtitle: e.target.value })
                  }
                  onBlur={() =>
                    void apply({ showSubtitle: view.showSubtitle }, true)
                  }
                />
              </Field>
            </div>
            <Field label="Ticker — eigen tekst (één regel per item)">
              <Textarea
                rows={5}
                value={view.ticker.items.join("\n")}
                onChange={(e) =>
                  setDraft({
                    ...view,
                    ticker: {
                      ...view.ticker,
                      items: e.target.value.split("\n"),
                    },
                  })
                }
                placeholder={"Typ hier eigen tickerregels…\nof haal nieuws op van de website."}
              />
            </Field>
            <Field label="Ticker-kicker">
              <Input
                value={view.ticker.kicker}
                onChange={(e) =>
                  setDraft({
                    ...view,
                    ticker: { ...view.ticker, kicker: e.target.value },
                  })
                }
                placeholder="Nieuws"
              />
            </Field>
            <div className="space-y-2">
              <p className="font-sans text-xs tracking-[0.16em] text-w3-nacht uppercase">
                Ticker-snelheid (50 fps)
              </p>
              <div className="flex flex-wrap gap-2">
                {TICKER_SPEEDS.map((speed) => {
                  const active =
                    normalizeTickerSpeed(view.ticker.speed) === speed.id;
                  return (
                    <Button
                      key={speed.id}
                      type="button"
                      variant="outline"
                      className={
                        active
                          ? "rounded-[14px] border-w3-rood bg-w3-donker text-white hover:bg-w3-nacht hover:text-white"
                          : "rounded-[14px]"
                      }
                      onClick={() => {
                        const ticker = {
                          ...view.ticker,
                          speed: speed.id as TickerSpeedId,
                        };
                        setDraft({ ...view, ticker });
                        void apply({ ticker }, true);
                      }}
                    >
                      {speed.label}
                    </Button>
                  );
                })}
              </div>
            </div>
            <p className="font-sans text-xs text-w3-zacht">
              Eigen tekst blijft bewerkbaar. De knop hieronder vult de ticker
              met recente koppen van{" "}
              <a
                href="https://www.winter3daagse.nl/"
                target="_blank"
                rel="noreferrer"
                className="text-w3-donker underline-offset-2 hover:underline"
              >
                winter3daagse.nl
              </a>
              . Standaard snelheid:{" "}
              {
                TICKER_SPEEDS.find((s) => s.id === DEFAULT_TICKER_SPEED)
                  ?.label
              }
              .
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={view.ticker.visible}
                  onCheckedChange={(visible) => {
                    const ticker = { ...view.ticker, visible };
                    setDraft({ ...view, ticker });
                    void apply({ ticker }, true);
                  }}
                />
                Ticker aan
              </label>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  className="rounded-[14px]"
                  disabled={saving}
                  onClick={() => void loadNieuwsTicker()}
                >
                  Nieuws vanaf de website
                </Button>
                <Button
                  variant="outline"
                  className="rounded-[14px]"
                  onClick={() =>
                    void apply({
                      ticker: {
                        ...view.ticker,
                        items: view.ticker.items,
                        kicker: view.ticker.kicker,
                        speed: normalizeTickerSpeed(view.ticker.speed),
                      },
                      showTitle: view.showTitle,
                      showSubtitle: view.showSubtitle,
                    })
                  }
                >
                  Ticker pushen
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] shadow-none">
          <CardHeader>
            <CardTitle className="font-kop text-2xl text-w3-rood">
              Straks & gast
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Coming-up (tijd + titel per regel, tekst na : eronder)">
              <Textarea
                rows={5}
                value={comingUpText ?? comingUpToText(view.comingUp.items)}
                onChange={(e) => {
                  const text = e.target.value;
                  setComingUpText(text);
                  setDraft({
                    ...view,
                    comingUp: {
                      ...view.comingUp,
                      items: parseComingUp(text),
                    },
                  });
                }}
                onBlur={() => setComingUpText(null)}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Gastnaam">
                <Input
                  value={view.guest.name}
                  onChange={(e) =>
                    setDraft({
                      ...view,
                      guest: { ...view.guest, name: e.target.value },
                    })
                  }
                />
              </Field>
              <Field label="Gastrol">
                <Input
                  value={view.guest.role}
                  onChange={(e) =>
                    setDraft({
                      ...view,
                      guest: { ...view.guest, role: e.target.value },
                    })
                  }
                />
              </Field>
            </div>
            <Field label="Locatie">
              <Input
                value={view.guest.location}
                onChange={(e) =>
                  setDraft({
                    ...view,
                    guest: { ...view.guest, location: e.target.value },
                  })
                }
              />
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={view.comingUp.visible}
                  onCheckedChange={(visible) => {
                    const comingUp = {
                      ...view.comingUp,
                      visible,
                      items: view.comingUp.items,
                    };
                    setDraft({ ...view, comingUp });
                    void apply({ comingUp }, true);
                  }}
                />
                Coming up
              </label>
              <HoldSecField
                value={view.comingUp.holdSec}
                onChange={(holdSec) =>
                  setDraft({
                    ...view,
                    comingUp: { ...view.comingUp, holdSec },
                  })
                }
                onCommit={() =>
                  void apply({ comingUp: { holdSec: view.comingUp.holdSec } }, true)
                }
              />
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={view.guest.visible}
                  onCheckedChange={(visible) => {
                    const guest = { ...view.guest, visible };
                    setDraft({ ...view, guest });
                    void apply({ guest }, true);
                  }}
                />
                Gastkaart
              </label>
              <HoldSecField
                value={view.guest.holdSec}
                onChange={(holdSec) =>
                  setDraft({
                    ...view,
                    guest: { ...view.guest, holdSec },
                  })
                }
                onCommit={() =>
                  void apply({ guest: { holdSec: view.guest.holdSec } }, true)
                }
              />
              <Button
                variant="outline"
                className="rounded-[14px]"
                onClick={() =>
                  void apply({
                    comingUp: view.comingUp,
                    guest: view.guest,
                  })
                }
              >
                Kaarten pushen
              </Button>
            </div>
            <p className="font-sans text-xs text-w3-zacht">
              Timeout in seconden; 0 = blijven staan tot je hem uitzet.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] shadow-none">
          <CardHeader>
            <CardTitle className="font-kop text-2xl text-w3-rood">
              File-informatie
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="font-sans text-sm text-w3-zacht">
              Zelfde layout als Coming up, gevuld vanaf de ANWB-filelijst:
              alleen files en flitsers, geen dichte wegen of werkzaamheden.
              Bij veel files scrollt de lijst automatisch. OBS:{" "}
              <Link
                href="/overlay/files"
                className="font-mono text-xs text-w3-nacht hover:text-w3-donker"
              >
                /overlay/files
              </Link>
              . Zelfde plek als Coming up — zet die uit als je files toont.
            </p>
            {view.traffic.items.length > 0 ? (
              <ul className="max-h-48 space-y-1 overflow-auto border border-w3-lijn px-3 py-2 font-sans text-sm">
                {view.traffic.items.map((item) => {
                  const meta = formatTrafficMeta(item);
                  const delay = formatTrafficDelay(item);
                  return (
                    <li key={item.id} className="flex items-start gap-3">
                      <RoadShield road={item.road} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">
                          {formatTrafficRoute(item)}
                        </span>
                        {meta ? (
                          <span className="text-xs text-w3-zacht">
                            {meta}
                          </span>
                        ) : null}
                      </span>
                      {delay ? <DelayBadge label={delay} size="sm" /> : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={Boolean(state?.traffic.visible)}
                  onCheckedChange={(visible) => {
                    void apply({ traffic: { visible } }, true).then(() => {
                      if (visible) void syncTraffic();
                    });
                  }}
                />
                In beeld
                <span
                  className={
                    state?.traffic.visible
                      ? "bg-w3-donker px-1.5 py-0.5 font-cta text-[10px] text-white"
                      : "bg-w3-ijs px-1.5 py-0.5 font-cta text-[10px] text-w3-zacht"
                  }
                >
                  {state?.traffic.visible ? "Aan" : "Uit"}
                </span>
              </label>
              <HoldSecField
                value={view.traffic.holdSec}
                onChange={(holdSec) =>
                  setDraft({
                    ...view,
                    traffic: { ...view.traffic, holdSec },
                  })
                }
                onCommit={() =>
                  void apply({ traffic: { holdSec: view.traffic.holdSec } }, true)
                }
              />
              <IntervalSecField
                value={view.traffic.intervalSec ?? 0}
                onChange={(intervalSec) =>
                  setDraft({
                    ...view,
                    traffic: { ...view.traffic, intervalSec },
                  })
                }
                onCommit={() =>
                  void apply(
                    { traffic: { intervalSec: view.traffic.intervalSec ?? 0 } },
                    true,
                  )
                }
              />
              <Button
                variant="outline"
                className="rounded-[14px]"
                disabled={saving}
                onClick={() => void syncTraffic()}
              >
                Nu ophalen
              </Button>
            </div>
            <IntervalCountdown
              onAir={Boolean(state?.traffic.visible)}
              hideAt={state?.traffic.hideAt ?? 0}
              nextAt={state?.traffic.nextAt ?? 0}
              holdSec={state?.traffic.holdSec ?? view.traffic.holdSec}
              intervalSec={state?.traffic.intervalSec ?? 0}
            />
            <p className="border-l-4 border-w3-rood pl-3 font-sans text-sm text-w3-zacht">
              {view.traffic.message}
            </p>
            <p className="font-sans text-xs text-w3-zacht">
              Timeout = hoe lang in beeld, interval = hoe vaak. Voorbeeld: 30 +
              120 = 30 seconden aan, daarna 90 seconden uit. Het schuifje volgt
              automatisch of de overlay écht in beeld is. Interval 0 = alleen
              handmatig.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] shadow-none">
          <CardHeader>
            <CardTitle className="font-kop text-2xl text-w3-rood">
              Schema
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="font-sans text-sm text-w3-zacht">
              Bediening hier · blokken bewerken op{" "}
              <Link
                href="/schema"
                className="text-w3-donker underline-offset-2 hover:underline"
              >
                /schema
              </Link>
              . OBS:{" "}
              <Link
                href="/overlay/on-air"
                className="font-mono text-xs text-w3-nacht hover:text-w3-donker"
              >
                /overlay/on-air
              </Link>
              .
            </p>
            <p className="font-sans text-xs text-w3-zacht">
              {schedule.slots.filter(
                (slot) =>
                  slot.dj.trim() ||
                  slot.title?.trim() ||
                  slot.from.trim() ||
                  slot.to.trim(),
              ).length}{" "}
              blok(ken) ingesteld
            </p>
            <ScheduleControls
              schedule={schedule}
              liveVisible={Boolean(state?.schedule?.visible)}
              hideAt={state?.schedule?.hideAt ?? 0}
              nextAt={state?.schedule?.nextAt ?? 0}
              onDraft={(next) => setDraft({ ...view, schedule: next })}
              onApply={(partial, silent) => void apply(partial, silent)}
            />
            <Link
              href="/schema"
              className="inline-flex h-8 items-center border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              Schema bewerken
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[14px] shadow-none">
        <CardHeader>
          <CardTitle className="font-kop text-2xl text-w3-rood">
            OmniPlayer-macro&apos;s
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="font-sans text-sm text-w3-zacht">
            Koppel een woord uit OmniPlayer MultiMedia 4 aan een functie.
            Komt dat woord voorbij, dan zet de macro die overlay{" "}
            <span className="font-semibold">aan</span> of{" "}
            <span className="font-semibold">uit</span>. Voorbeelden:{" "}
            <span className="font-mono text-xs">MACRO-VERKEER</span>,{" "}
            <span className="font-mono text-xs">MACRO-SCHEMA</span>,{" "}
            <span className="font-mono text-xs">MACRO-TICKER</span>.
          </p>
          <p className="border-l-4 border-w3-rood pl-3 font-sans text-sm text-w3-zacht">
            Laatste macro:{" "}
            <span className="font-mono text-xs">
              {view.nowPlaying.macro || "nog geen"}
            </span>
          </p>
          {(view.macroRules ?? []).map((rule) => (
            <div
              key={rule.id}
              className="space-y-3 border border-w3-lijn p-3"
            >
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto_auto] sm:items-end">
                <Field label="Macro-woord (MM4)">
                  <Input
                    value={rule.word}
                    placeholder="MACRO-VERKEER"
                    className="font-mono uppercase"
                    onChange={(e) => {
                      const macroRules = (view.macroRules ?? []).map((item) =>
                        item.id === rule.id
                          ? { ...item, word: e.target.value }
                          : item,
                      );
                      setDraft({ ...view, macroRules });
                    }}
                    onBlur={() =>
                      void apply({ macroRules: view.macroRules ?? [] }, true)
                    }
                  />
                </Field>
                <Field label="Functie / overlay">
                  <select
                    className="h-8 w-full border border-input bg-transparent px-2.5 text-sm"
                    value={rule.target}
                    onChange={(e) => {
                      const target = e.target
                        .value as OverlayMacroRule["target"];
                      const macroRules = (view.macroRules ?? []).map((item) =>
                        item.id === rule.id ? { ...item, target } : item,
                      );
                      setDraft({ ...view, macroRules });
                      void apply({ macroRules }, true);
                    }}
                  >
                    {MACRO_TARGETS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} — {item.description}
                      </option>
                    ))}
                  </select>
                </Field>
                <label className="flex h-8 items-center gap-2 font-sans text-sm">
                  <Switch
                    checked={rule.show}
                    onCheckedChange={(show) => {
                      const macroRules = (view.macroRules ?? []).map((item) =>
                        item.id === rule.id ? { ...item, show } : item,
                      );
                      setDraft({ ...view, macroRules });
                      void apply({ macroRules }, true);
                    }}
                  />
                  {rule.show ? "Zet AAN" : "Zet UIT"}
                </label>
                <Button
                  type="button"
                  variant="outline"
                  className="h-8 rounded-[14px]"
                  onClick={() => {
                    const macroRules = (view.macroRules ?? []).filter(
                      (item) => item.id !== rule.id,
                    );
                    setDraft({ ...view, macroRules });
                    void apply({ macroRules }, true);
                  }}
                >
                  Weg
                </Button>
              </div>
              <p className="font-sans text-xs text-w3-zacht">
                {macroTargetDescription(rule.target)}
                {rule.show
                  ? " · deze macro zet de overlay AAN"
                  : " · deze macro zet de overlay UIT"}
              </p>
            </div>
          ))}
          <Button
            variant="outline"
            className="rounded-[14px]"
            onClick={() => {
              const macroRules = [
                ...(view.macroRules ?? []),
                {
                  id: newMacroRuleId(),
                  word: "",
                  target: "traffic" as const,
                  show: true,
                },
              ];
              setDraft({ ...view, macroRules });
              void apply({ macroRules }, true);
            }}
          >
            Regel toevoegen
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-[14px] shadow-none">
        <CardHeader>
          <CardTitle className="font-kop text-2xl text-w3-nacht">
            Grafieken
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="font-sans text-sm text-w3-zacht">
            Zet losse lagen aan of uit. Handig als je in OBS per overlay werkt.
          </p>
          <ToggleRow
            label="Logo-bug"
            checked={view.logoVisible}
            onChange={(logoVisible) => {
              setDraft({ ...view, logoVisible });
              void apply({ logoVisible }, true);
            }}
          />
          <ToggleRow
            label="Klok"
            checked={view.clockVisible}
            onChange={(clockVisible) => {
              setDraft({ ...view, clockVisible });
              void apply({ clockVisible }, true);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
