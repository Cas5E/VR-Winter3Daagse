import type { TickerSpeedId } from "@/lib/ticker-speed";

export type NowPlayingSource = "manual" | "omniplayer";

export type OverlayMacroTarget =
  | "traffic"
  | "nowPlaying"
  | "nowPlayingFullscreen"
  | "schedule"
  | "lowerThird"
  | "guest"
  | "comingUp"
  | "ticker"
  | "logo"
  | "clock"
  | "live";

export type OverlayMacroRule = {
  id: string;
  word: string;
  target: OverlayMacroTarget;
  show: boolean;
};

export type ComingUpItem = {
  time: string;
  title: string;
};

export type TrafficItem = {
  id: string;
  road: string;
  from: string;
  to: string;
  delayMin: number | null;
  lengthKm: number | null;
  kind: "jam" | "radar";
  hectometer: number | null;
};

export type ScheduleSlot = {
  id: string;
  /** Optioneel YYYY-MM-DD — leeg = elke dag */
  date: string;
  from: string;
  to: string;
  /** Programmanaam / showtitel */
  title: string;
  dj: string;
  guests: string[];
};

export type OverlayState = {
  showTitle: string;
  showSubtitle: string;
  nowPlaying: {
    title: string;
    artist: string;
    extra: string;
    album: string;
    coverUrl: string;
    coverUrlBig: string;
    source: NowPlayingSource;
    titleId: string;
    /** OmniPlayer MultiMedia 4 — later visuals schakelen. */
    macro: string;
    changedAt: number;
    /** OmniPlayer mix.runtime.msec.i */
    runtimeMs: number;
    /** OmniPlayer mix.position.msec.i */
    positionMs: number;
    /** Epoch-ms waarop de plaat volgens runtime eindigt. 0 = onbekend. */
    endsAt: number;
    /**
     * Titels vast verborgen na last-20s / einde plaat.
     * Pas vrijgeven bij een nieuw OmniPlayer TitleID.
     */
    titlesHeldOff: boolean;
  };
  lowerThird: {
    visible: boolean;
    name: string;
    role: string;
    /** Seconden in beeld. 0 = blijven tot handmatig uit. */
    holdSec: number;
  };
  guest: {
    visible: boolean;
    name: string;
    role: string;
    location: string;
    holdSec: number;
  };
  comingUp: {
    visible: boolean;
    headline: string;
    items: ComingUpItem[];
    holdSec: number;
  };
  traffic: {
    visible: boolean;
    headline: string;
    items: TrafficItem[];
    status: "idle" | "ok" | "error";
    message: string;
    holdSec: number;
    /** Herhaal elke N seconden. 0 = alleen handmatig. */
    intervalSec: number;
    /** Epoch-ms waarop de overlay weer in beeld komt. 0 = geen interval. */
    nextAt: number;
    /** Epoch-ms waarop de overlay weer uit beeld gaat. 0 = blijft of is al uit. */
    hideAt: number;
  };
  schedule: {
    visible: boolean;
    slots: ScheduleSlot[];
    holdSec: number;
    /** Herhaal elke N seconden. 0 = alleen handmatig. */
    intervalSec: number;
    nextAt: number;
    hideAt: number;
    /**
     * Afwisselen Nu Live ↔ Straks (seconden per kaart).
     * 0 = alleen huidige blok, of anders het volgende.
     */
    rotateSec: number;
  };
  ticker: {
    visible: boolean;
    kicker: string;
    items: string[];
    /** Scrollsnelheid — zie TICKER_SPEEDS (50 fps frames). */
    speed: TickerSpeedId;
  };
  live: boolean;
  clockVisible: boolean;
  logoVisible: boolean;
  nowPlayingVisible: boolean;
  nowPlayingFullscreen: boolean;
  omniplayerStatus: "idle" | "ok" | "skipped" | "error";
  omniplayerMessage: string;
  /** MultiMedia 4-woorden → overlay aan/uit. */
  macroRules: OverlayMacroRule[];
  updatedAt: number;
};

export type OverlayPatch = {
  showTitle?: string;
  showSubtitle?: string;
  nowPlaying?: Partial<OverlayState["nowPlaying"]>;
  lowerThird?: Partial<OverlayState["lowerThird"]>;
  guest?: Partial<OverlayState["guest"]>;
  comingUp?: Partial<OverlayState["comingUp"]>;
  traffic?: Partial<OverlayState["traffic"]>;
  schedule?: Partial<OverlayState["schedule"]>;
  ticker?: Partial<OverlayState["ticker"]>;
  live?: boolean;
  clockVisible?: boolean;
  logoVisible?: boolean;
  nowPlayingVisible?: boolean;
  nowPlayingFullscreen?: boolean;
  macroRules?: OverlayMacroRule[];
};
